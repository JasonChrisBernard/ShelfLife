import { isValidGTIN } from "../utils/barcodeUtils";
import { analyzeBarcodeImage } from "./visionService";


// =====================================
// CONFIGURATION
// =====================================

const ANALYSIS_TIMEOUT = 5000;
const MAX_IMAGE_SIZE = 1280;
const TARGET_IMAGE_BYTES = 150 * 1024;


// =====================================
// LOAD IMAGE
// =====================================

const loadImage = (source) => {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);

    image.onerror = () =>
      reject(new Error("Could not load barcode image"));

    image.src = source;
  });
};


// =====================================
// ESTIMATE IMAGE SIZE
// =====================================

const imageBytes = (dataUrl) => {
  const base64 = dataUrl.split(",")[1] || "";

  return Math.ceil(base64.length * 0.75);
};


// =====================================
// CAPTURE CURRENT CAMERA FRAME
// =====================================

export const captureBarcodeFrame = (video) => {
  if (
    !video ||
    video.readyState < 2 ||
    !video.videoWidth ||
    !video.videoHeight
  ) {
    return null;
  }

  const canvas = document.createElement("canvas");

  const scale = Math.min(
    1,
    1920 / video.videoWidth,
    1920 / video.videoHeight
  );

  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);

  const context = canvas.getContext("2d");

  if (!context) return null;

  context.drawImage(
    video,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return canvas.toDataURL("image/jpeg", 0.95);
};


// =====================================
// AUTOMATIC BARCODE CROPPING
// =====================================

export const optimizeBarcodeImage = async (
  imageSource,
  box = null
) => {
  const image = await loadImage(imageSource);

  const imageWidth = image.naturalWidth;
  const imageHeight = image.naturalHeight;

  let left = 0;
  let top = 0;
  let width = imageWidth;
  let height = imageHeight;




  // VALIDATE BARCODE COORDINATES

  const validBox =
    Array.isArray(box) &&
    box.length === 4 &&
    box.every(
      (point) =>
        Number.isFinite(point?.x) &&
        Number.isFinite(point?.y)
    );


  if (validBox) {
    const points = box.map((point) => ({
      x: point.x * imageWidth,
      y: point.y * imageHeight,
    }));

    const minX = Math.min(
      ...points.map((point) => point.x)
    );

    const maxX = Math.max(
      ...points.map((point) => point.x)
    );

    const minY = Math.min(
      ...points.map((point) => point.y)
    );

    const maxY = Math.max(
      ...points.map((point) => point.y)
    );

    const barcodeWidth = maxX - minX;
    const barcodeHeight = maxY - minY;


    // PRESERVE BARCODE MARGINS
    // AND PRINTED NUMBERS

    const paddingX = Math.max(
      20,
      barcodeWidth * 0.25
    );

    const paddingY = Math.max(
      25,
      barcodeHeight * 0.45
    );

    const cropLeft = Math.max(
      0,
      Math.floor(minX - paddingX)
    );

    const cropTop = Math.max(
      0,
      Math.floor(minY - paddingY)
    );

    const cropRight = Math.min(
      imageWidth,
      Math.ceil(maxX + paddingX)
    );

    const cropBottom = Math.min(
      imageHeight,
      Math.ceil(maxY + paddingY)
    );

    if (
      barcodeWidth >= 10 &&
      barcodeHeight >= 10 &&
      cropRight - cropLeft >= 20 &&
      cropBottom - cropTop >= 20
    ) {
      left = cropLeft;
      top = cropTop;
      width = cropRight - cropLeft;
      height = cropBottom - cropTop;


    }
  }


  // ===================================
  // RESIZE WITHOUT UNNECESSARY UPSCALING
  // ===================================

  const scale = Math.min(
    1,
    MAX_IMAGE_SIZE / width,
    MAX_IMAGE_SIZE / height
  );

  const canvas = document.createElement("canvas");

  canvas.width = Math.max(
    1,
    Math.round(width * scale)
  );

  canvas.height = Math.max(
    1,
    Math.round(height * scale)
  );

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Image processing unavailable");
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  context.drawImage(
    image,
    left,
    top,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height
  );


  // ===================================
  // JPEG COMPRESSION
  // ===================================

  let optimizedImage = canvas.toDataURL(
    "image/jpeg",
    0.9
  );

  if (imageBytes(optimizedImage) > TARGET_IMAGE_BYTES) {
    optimizedImage = canvas.toDataURL(
      "image/jpeg",
      0.78
    );
  }



  return optimizedImage;
};


// =====================================
// SINGLE AI RECOGNITION REQUEST
// FIVE-SECOND TOTAL DEADLINE
// =====================================

export const readBarcodeWithAI = async (
  imageSource,
  box = null,
  externalSignal = null
) => {
  const startTime = performance.now();

  const controller = new AbortController();

  let timedOut = false;

  const abortRequest = () => controller.abort();

  if (externalSignal?.aborted) {
    throw new Error("Scan cancelled");
  }

  externalSignal?.addEventListener(
    "abort",
    abortRequest,
    { once: true }
  );


  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ANALYSIS_TIMEOUT);


  const deadline = new Promise((_, reject) => {
    controller.signal.addEventListener(
      "abort",
      () => {
        reject(
          new Error(
            timedOut
              ? "Analysis exceeded 5 seconds. Retake or enter the barcode manually."
              : "Scan cancelled"
          )
        );
      },
      { once: true }
    );
  });


  try {
    const operation = async () => {
      const image = await optimizeBarcodeImage(
        imageSource,
        box
      );

      if (controller.signal.aborted) {
        throw new Error("Scan cancelled");
      }

      if (performance.now() - startTime >= ANALYSIS_TIMEOUT) {
        throw new Error("Analysis exceeded 5 seconds.");
      }

      const data = await analyzeBarcodeImage(
        image,
        { signal: controller.signal }
      );

      if (
        performance.now() - startTime >=
        ANALYSIS_TIMEOUT
      ) {
        throw new Error(
          "Analysis exceeded 5 seconds."
        );
      }

      const result = data?.barcode;

      if (
        result?.found !== true ||
        !isValidGTIN(result.barcode)
      ) {
        throw new Error(
          "AI could not read a valid barcode. Retake or enter it manually."
        );
      }

      const duration = Math.round(
        performance.now() - startTime
      );

      console.log("AI recognition time:", duration, "ms");

      return {
        ...result,
        found: true,
        source: "gemini",
        needsConfirmation: true,
        duration,
      };
    };

    return await Promise.race([
      deadline,
      operation(),
    ]);

  } finally {
    clearTimeout(timer);

    externalSignal?.removeEventListener(
      "abort",
      abortRequest
    );
  }
};