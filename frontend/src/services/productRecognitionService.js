import {
  scanProductTextWithOcr,
} from "./expiryOcrService";

import {
  analyzeProductImage,
} from "./visionService";


// =====================================
// CONFIGURATION
// =====================================

const PRODUCT_TIMEOUT = 5000;

const OCR_TIMEOUT = 700;

const MAX_IMAGE_DIMENSION = 1280;

const TARGET_IMAGE_BYTES = 200 * 1024;

const MAX_OCR_LENGTH = 2500;

let ocrInProgress = false;


// =====================================
// 1. CALCULATE IMAGE SIZE
// =====================================

const getImageBytes = (dataUrl) => {

  const base64 =
    dataUrl.split(",")[1] || "";

  return Math.ceil(
    base64.length * 0.75
  );
};


// =====================================
// 2. LOAD IMAGE
// =====================================

const loadImage = (source) => {

  return new Promise((resolve, reject) => {

    const image = new Image();

    image.onload = () => {

      resolve(image);
    };

    image.onerror = () => {

      reject(
        new Error("Could not load product image")
      );
    };

    image.src = source;
  });
};


// =====================================
// 3. CONVERT CANVAS TO JPEG
// =====================================

const canvasToJpeg = (canvas, quality) => {

  return new Promise((resolve, reject) => {

    canvas.toBlob((blob) => {

      if (!blob) {

        reject(
          new Error("Image compression failed")
        );

        return;
      }

      const reader = new FileReader();

      reader.onload = () => {

        resolve(reader.result);
      };

      reader.onerror = () => {

        reject(
          new Error("Could not read compressed image")
        );
      };

      reader.readAsDataURL(blob);

    }, "image/jpeg", quality);
  });
};


// =====================================
// 4. OPTIMIZE PRODUCT IMAGE
// =====================================

export const optimizeProductImage =
  async (imageSource) => {

    const startTime = performance.now();

    const originalBytes =
      getImageBytes(imageSource);

    const image =
      await loadImage(imageSource);

    const width = image.naturalWidth;

    const height = image.naturalHeight;


    if (!width || !height) {

      throw new Error(
        "Invalid product image"
      );
    }


    // SKIP UNNECESSARY COMPRESSION

    if (
      width <= MAX_IMAGE_DIMENSION &&
      height <= MAX_IMAGE_DIMENSION &&
      originalBytes <= TARGET_IMAGE_BYTES &&
      imageSource.startsWith("data:image/jpeg;")
    ) {

      console.log(
        "Product image already optimized"
      );

      return imageSource;
    }


    // RESIZE WITHOUT DISTORTION

    const scale = Math.min(

      1,

      MAX_IMAGE_DIMENSION / width,

      MAX_IMAGE_DIMENSION / height
    );


    const canvas =
      document.createElement("canvas");

    canvas.width = Math.max(

      1,

      Math.round(width * scale)
    );

    canvas.height = Math.max(

      1,

      Math.round(height * scale)
    );


    const context =
      canvas.getContext("2d");

    if (!context) {

      throw new Error(
        "Image processing unavailable"
      );
    }


    context.fillStyle = "#ffffff";

    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.imageSmoothingEnabled = true;

    context.imageSmoothingQuality = "high";


    context.drawImage(

      image,

      0,
      0,

      canvas.width,
      canvas.height
    );


    // FIRST COMPRESSION ATTEMPT

    let optimizedImage =
      await canvasToJpeg(canvas, 0.85);


    // SECOND COMPRESSION IF REQUIRED

    if (
      getImageBytes(optimizedImage) >
      TARGET_IMAGE_BYTES
    ) {

      optimizedImage =
        await canvasToJpeg(canvas, 0.75);
    }


    console.log(
      "Product image optimization:",
      {

        originalKB: Math.round(
          originalBytes / 1024
        ),

        optimizedKB: Math.round(
          getImageBytes(optimizedImage) / 1024
        ),

        width: canvas.width,

        height: canvas.height,

        duration: Math.round(
          performance.now() - startTime
        ),
      }
    );


    return optimizedImage;
  };


// =====================================
// 5. CLEAN OCR TEXT
// =====================================

const cleanOcrText = (text) => {

  if (typeof text !== "string") {

    return "";
  }

  return text

    .replace(/\s+/g, " ")

    .trim()

    .slice(0, MAX_OCR_LENGTH);
};


// =====================================
// 6. FAST PADDLEOCR RECOGNITION
// =====================================

const readProductText = async (
  imageSource,
  signal
) => {

  if (
    !imageSource ||
    signal.aborted ||
    ocrInProgress
  ) {

    return "";
  }

  ocrInProgress = true;

  const startTime = performance.now();

  let timer;


  // START LOCAL OCR

  const ocrTask = Promise.resolve()

    .then(() => {

      return scanProductTextWithOcr(
        imageSource
      );
    })

    .then((result) => {

      const text = cleanOcrText(
        result?.text
      );

      console.log(

        "Product OCR completed:",

        Math.round(
          performance.now() - startTime
        ),

        "ms"
      );

      return text;
    })

    .catch((error) => {

      console.warn(
        "Product OCR failed:",
        error.message
      );

      return "";
    })

    .finally(() => {

      ocrInProgress = false;
    });


  // LIMIT OCR WAITING TIME

  const timeout = new Promise((resolve) => {

    timer = setTimeout(() => {

      console.log(
        "OCR waiting budget exceeded. Continuing with Gemini."
      );

      resolve("");

    }, OCR_TIMEOUT);
  });


  try {

    const text = await Promise.race([

      ocrTask,

      timeout,
    ]);

    return signal.aborted ? "" : text;

  } finally {

    clearTimeout(timer);
  }
};


// =====================================
// 7. VALIDATE PRODUCT RESULT
// =====================================

const validateProductResult = (product) => {

  if (
    !product ||
    typeof product !== "object" ||
    Array.isArray(product)
  ) {

    throw new Error(
      "Invalid product recognition response"
    );
  }


  const name = product.productName ?? product.name;
  const productName = typeof name === "string" ? name.trim() : "";


  const recognized =

    (product.recognized ?? product.found) === true &&

    Boolean(productName) &&

    !/^(unknown|unreadable|n\/a)$/i.test(
      productName
    );


  const confidence = Number(
    product.productConfidence ?? (Number(product.confidence) * 100)
  );


  return {

    ...product,

    recognized,

    suggestedStorageLocation:
      product.suggestedStorageLocation ?? product.storageLocation ?? product.storage,

    productName:
      recognized ? productName : "",

    productConfidence:
      Number.isFinite(confidence)

        ? Math.min(
            100,
            Math.max(0, confidence)
          )

        : 0,

    needsConfirmation: true,
  };
};


// =====================================
// 8. COMPLETE PRODUCT RECOGNITION
// FIVE-SECOND TOTAL DEADLINE
// =====================================

export const recognizeProductFast =
  async (

    originalImage,

    croppedImage = null,

    externalSignal = null

  ) => {

    const startTime = performance.now();

    const controller =
      new AbortController();


    if (!originalImage) {

      throw new Error(
        "Product image is required"
      );
    }


    if (externalSignal?.aborted) {

      throw new Error(
        "Product scan cancelled"
      );
    }


    let timedOut = false;


    const cancelRequest = () => {

      controller.abort();
    };


    externalSignal?.addEventListener(

      "abort",

      cancelRequest,

      { once: true }
    );


    // FIVE-SECOND TIMER

    const timer = setTimeout(() => {

      timedOut = true;

      controller.abort();

    }, PRODUCT_TIMEOUT);


    // CREATE DEADLINE PROMISE

    const deadline = new Promise(
      (_, reject) => {

        controller.signal.addEventListener(

          "abort",

          () => {

            reject(

              new Error(

                timedOut

                  ? "Product analysis exceeded 5 seconds. Please retake the photo or add the food manually."

                  : "Product scan cancelled"
              )
            );
          },

          { once: true }
        );
      }
    );


    try {

      const operation = async () => {


        // ===============================
        // PREPARE IMAGE AND OCR
        // CONCURRENTLY
        // ===============================

        const [

          optimizedImage,

          ocrText,

        ] = await Promise.all([

          optimizeProductImage(
            originalImage
          ),

          readProductText(

            croppedImage || originalImage,

            controller.signal
          ),
        ]);


        if (controller.signal.aborted) {

          throw new Error(
            "Product scan cancelled"
          );
        }


        // CHECK REMAINING TIME

        const elapsed =
          performance.now() - startTime;

        const remaining =
          PRODUCT_TIMEOUT - elapsed;


        if (remaining <= 0) {

          throw new Error(
            "Product analysis exceeded 5 seconds"
          );
        }


        console.log(

          "Product recognition time remaining:",

          Math.round(remaining),

          "ms"
        );


        // ===============================
        // GEMINI PRODUCT RECOGNITION
        // ===============================

        console.log(

          ocrText

            ? "Starting Gemini with image and OCR"

            : "Starting Gemini with image only"
        );


        const data =

          await analyzeProductImage(

            optimizedImage,

            ocrText,

            {
              signal: controller.signal,
            }
          );


        if (
          controller.signal.aborted ||
          performance.now() - startTime >=
            PRODUCT_TIMEOUT
        ) {

          throw new Error(
            "Product analysis exceeded 5 seconds or was cancelled"
          );
        }


        // ===============================
        // VALIDATE RECOGNITION RESPONSE
        // ===============================

        const product =
          validateProductResult(
            data?.product
          );


        const duration = Math.round(

          performance.now() - startTime
        );


        console.log(
          "Total product recognition time:",
          duration,
          "ms"
        );


        return {

          ...product,

          detectedText: ocrText,

          recognitionSource:

            ocrText

              ? "paddleocr-gemini"

              : "gemini",

          duration,

          needsConfirmation: true,
        };
      };


      return await Promise.race([

        operation(),

        deadline,
      ]);

    } finally {

      clearTimeout(timer);

      externalSignal?.removeEventListener(

        "abort",

        cancelRequest
      );
    }
  };
