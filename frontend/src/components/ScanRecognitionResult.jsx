import { useEffect, useRef } from "react";
import "./ScanRecognitionResult.css";


// =====================================
// FORMAT EXPIRY DATE
// =====================================

const formatDate = (value) => {
  if (!value) return "Not detected";

  const date = new Date(
    `${value}T00:00:00Z`
  );

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(
    "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(date);
};


// =====================================
// FORMAT CONFIDENCE
// =====================================

const formatConfidence = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "Not measured";
  }

  return `${Number(value).toFixed(0)}%`;
};


// =====================================
// FORMAT ANALYSIS DURATION
// =====================================

const formatDuration = (duration) => {
  if (
    !Number.isFinite(duration) ||
    duration < 0
  ) {
    return "Not measured";
  }

  return `${(duration / 1000).toFixed(2)} seconds`;
};


// =====================================
// PRODUCT RECOGNITION SOURCE
// =====================================

const getProductSource = (result) => {
  if (
    result.recognitionSource ===
    "paddleocr-gemini"
  ) {
    return "PaddleOCR + Gemini";
  }

  if (
    result.recognitionSource === "gemini"
  ) {
    return "Gemini Vision AI";
  }

  return result.detectedText
    ? "PaddleOCR + Gemini"
    : "Gemini Vision AI";
};


// =====================================
// EXPIRY RECOGNITION SOURCE
// =====================================

const getExpirySource = (result) => {
  if (result.source === "local-ocr") {
    return "PaddleOCR — Local Recognition";
  }

  if (
    result.source === "gemini-fallback" ||
    result.source === "gemini"
  ) {
    return "Gemini Vision AI";
  }

  return "Unknown";
};


// =====================================
// DATE TYPE
// =====================================

const getDateType = (type) => {
  switch (type) {
    case "best-before":
      return "Best Before";

    case "use-by":
      return "Use By";

    default:
      return "Expiry Date";
  }
};


// =====================================
// REUSABLE RESULT ROW
// =====================================

function ResultRow({ label, value }) {
  return (
    <p className="sl-result-row">

      <strong>{label}:</strong>{" "}

      <span>
        {value ?? "Not detected"}
      </span>

    </p>
  );
}


// =====================================
// MAIN RESULT COMPONENT
// =====================================

function ScanRecognitionResult({
  mode,
  result,
  onScanAgain,
}) {
  const resultRef = useRef(null);


  // AUTOMATICALLY SCROLL TO RESULTS

  useEffect(() => {
    if (!result) return;

    resultRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });

  }, [result]);


  if (
    !result ||
    !["product", "expiry"].includes(mode)
  ) {
    return null;
  }


  const isProduct =
    mode === "product";

  const success = isProduct
    ? result.recognized === true
    : result.found === true;


  // ===================================
  // RECOGNITION FAILED
  // ===================================

  if (!success) {
    return (
      <section
        ref={resultRef}
        className="sl-recognition-wrapper"
      >

        <div
          className="sl-recognition-card sl-result-failed"
          role="status"
        >

          <h2 className="sl-result-title">

            {isProduct
              ? "Product Not Found"
              : "Expiry Date Not Found"}

          </h2>

          <p>
            {
              result.reason ||
              "The image could not be recognized clearly."
            }
          </p>

          <p>
            Move closer to the packaging,
            improve the lighting and try again.
          </p>

        </div>

        <button
          type="button"
          className="sl-scan-again-button"
          onClick={onScanAgain}
        >
          Scan Again
        </button>

      </section>
    );
  }


  // ===================================
  // RECOGNITION SUCCESS
  // ===================================

  return (
    <section
      ref={resultRef}
      className="sl-recognition-wrapper"
      aria-live="polite"
    >

      <div
        className="sl-recognition-card sl-result-success"
      >

        <h2 className="sl-result-title">

          {isProduct
            ? "Product Found"
            : "Expiry Date Found"}

        </h2>


        {/* ============================ */}
        {/* PRODUCT RECOGNITION RESULTS */}
        {/* ============================ */}

        {isProduct && (
          <>

            <ResultRow
              label="Name"
              value={result.productName}
            />

            <ResultRow
              label="Brand"
              value={result.brand}
            />

            <ResultRow
              label="Category"
              value={result.category}
            />

            {result.packageSize && (

              <ResultRow
                label="Package Size"
                value={result.packageSize}
              />

            )}

            <ResultRow
              label="Storage"
              value={
                result.suggestedStorageLocation
              }
            />

            <ResultRow
              label="Expiry Date"
              value={
                result.expiryDateFound
                  ? formatDate(result.expiryDate)
                  : "Not visible"
              }
            />

            <ResultRow
              label="Confidence"
              value={
                formatConfidence(
                  result.productConfidence
                )
              }
            />

            <ResultRow
              label="Source"
              value={
                getProductSource(result)
              }
            />

            <ResultRow
              label="Analysis Time"
              value={
                formatDuration(result.duration)
              }
            />

            {result.notes && (

              <p className="sl-result-notes">
                {result.notes}
              </p>

            )}

          </>
        )}


        {/* ============================ */}
        {/* EXPIRY RECOGNITION RESULTS */}
        {/* ============================ */}

        {!isProduct && (
          <>

            <div className="sl-expiry-date">

              {formatDate(result.expiryDate)}

            </div>

            <ResultRow
              label="Expiry Date"
              value={result.expiryDate}
            />

            <ResultRow
              label="Detected Text"
              value={result.originalText}
            />

            <ResultRow
              label="Date Type"
              value={
                getDateType(result.dateType)
              }
            />

            <ResultRow
              label="Source"
              value={
                getExpirySource(result)
              }
            />

            <ResultRow
              label="Confidence"
              value={
                formatConfidence(
                  result.confidence
                )
              }
            />

            <ResultRow
              label="Analysis Time"
              value={
                formatDuration(result.duration)
              }
            />

          </>
        )}


        {/* USER VERIFICATION MESSAGE */}

        <p className="sl-result-warning">

          Please verify the recognized information
          against your product packaging.

        </p>

      </div>


      {/* SCAN AGAIN BUTTON */}

      <button
        type="button"
        className="sl-scan-again-button"
        onClick={onScanAgain}
      >
        Scan Again
      </button>

    </section>
  );
}

export default ScanRecognitionResult;