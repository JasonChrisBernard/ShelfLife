import { useCallback, useEffect, useRef, useState } from "react";
import AutoCaptureDiagnostic from "../components/AutoCaptureDiagnostic.jsx";
import { cameraFailureMessage } from "../utils/camera/cameraFailure.js";
import { readAutoScan, saveAutoScan, friendlyScanError, barcodeDetectionAge } from "../utils/camera/scannerExperience.js";
import "./ScannerExperience.css";
import "./ScannerResults.css";
import { Icon } from "../components/ui";
import ScanGuides from "../components/scanner/ScanGuides";
import ManualMenu from "../components/scanner/ManualMenu";
import AutomaticScanner from "../components/AutomaticScanner.jsx";
import { createScanAttempt, createBarcodeConsensus } from "../utils/camera/scanAttempt.js";
import { lookupCatalogueProduct } from "../services/productCatalogueService.js";
import useFoodDraft from "../hooks/useFoodDraft.js";
import FoodDraftSummary from "../components/FoodDraftSummary";
import FoodDraftEditor from "../components/FoodDraftEditor";
import { getScannerSwitchDecision } from "../utils/foodDraftWorkflow.js";
import { buildFoodRegistration } from "../utils/foodRegistration.js";
import { registerFoodDraft } from "../services/foodRegistrationService.js";
import { readRegistrationRecovery, saveRegistrationRecovery } from "../utils/registrationRecovery.js";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

import AddFoodScanner from "../components/AddFoodScanner";
import CatalogueBarcodeConfirmation from "../components/CatalogueBarcodeConfirmation";
import LiveBarcodeOverlay from "../components/LiveBarcodeOverlay";

import SmartProductConfirmation from "../components/SmartProductConfirmation";
import SmartExpiryConfirmation from "../components/SmartExpiryConfirmation";
import { captureExpiryPhoto, recognizeSmartExpiryPhoto } from "../services/smartExpiryPhotoService";
import { readSmartExpiryWithAI } from "../services/smartExpiryAiService";

import {
  captureBarcodeFrame,
  readBarcodeWithAI,
} from "../services/barcodeAiService";

import { recognizeSmartProductPhoto } from "../services/smartProductPhotoService";

import { isValidGTIN } from "../utils/barcodeUtils";



// =====================================
// CONFIGURATION
// =====================================

const DETECTION_MAX_AGE = 1500;


// =====================================
// SCANNER COMPONENT
// =====================================

function ScanFood() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const recoveryKey = `shelflife:registration:${user?._id || user?.id}`;
  const [recovery] = useState(() => readRegistrationRecovery(sessionStorage, recoveryKey));


  // ===================================
  // REFERENCES
  // ===================================

  const videoRef = useRef(null);
  const [autoAttempt] = useState(createScanAttempt);
  const [barcodeConsensus] = useState(createBarcodeConsensus);
  const [autoPaused, setAutoPaused] = useState(false);
  const diagnosticMode = import.meta.env.DEV && new URLSearchParams(window.location.search).get("autoCapture") === "1";
  const manualTestMode = import.meta.env.DEV && new URLSearchParams(window.location.search).get("manualScan") === "1";
  const customerFlow = !diagnosticMode && !manualTestMode;
  const [autoEnabled, setAutoEnabled] = useState(readAutoScan);
  const autoEnabledRef = useRef(autoEnabled);
  const automatic = customerFlow && autoEnabled;
  const automaticDetectionRef = useRef(null);
  const canvasRef = useRef(null);
  const uploadPickerOpen = useRef(false);
  const [uploadReady, setUploadReady] = useState(false);
  const resultPanel = useRef(null);
  const streamRef = useRef(null);
  const activeScanRef = useRef(null);
  const productAbortRef = useRef(null);
  const barcodeFreshnessTimerRef = useRef(null);


  // ===================================
  // STATES
  // ===================================

  const [selectedMode, setSelectedMode] =
    useState("product");

  const [cameraFacing, setCameraFacing] =
    useState("environment");

  const [cameraError, setCameraError] =
    useState("");

  const [cameraReady, setCameraReady] =
    useState(false);

  const [cameraRetry, setCameraRetry] =
    useState(0);

  const [capturedImage, setCapturedImage] =
    useState(null);

  const [scanImage, setScanImage] =
    useState(null);

  const [analyzing, setAnalyzing] =
    useState(false);

  const [productResult, setProductResult] =
    useState(null);

  const [expiryResult, setExpiryResult] =
    useState(null);

  const [barcodeResult, setBarcodeResult] =
    useState(null);

  const [analysisError, setAnalysisError] =
    useState("");

  const [liveBarcodeDetection, setLiveBarcodeDetection] =
    useState(null);

  const [capturedBarcode, setCapturedBarcode] =
    useState(null);

  const [barcodeEvidence, setBarcodeEvidence] =
    useState(null);

  const [barcodeRevision, setBarcodeRevision] =
    useState(0);

  const [manualEntryOpen, setManualEntryOpen] =
    useState(false);

  const [manualBarcode, setManualBarcode] =
    useState("");

  const [manualError, setManualError] =
    useState("");

  const [expiryRevision, setExpiryRevision] = useState(0);
  const [productRevision, setProductRevision] = useState(0);
  const [barcodeLookupBusy, setBarcodeLookupBusy] = useState(false);
  const [editingFoodDraft, setEditingFoodDraft] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [pendingRegistration, setPendingRegistration] = useState(Boolean(recovery?.pending));
  const [savedFood, setSavedFood] = useState(null);
  const registrationAttemptRef = useRef(recovery ? { key: recovery.key, payload: recovery.payload, editable: !recovery.pending } : null);
  const registrationBusyRef = useRef(false);
  const {
    foodDraft, confirmedProduct, confirmedExpiry, confirmedBarcodeProduct,
    setConfirmedProduct, setConfirmedExpiry, setConfirmedBarcodeProduct,
    clearPreview, resetDraft, hasFoodDraft,
    editFoodDraft, linkBarcode, clearDraftEdits,
  } = useFoodDraft(recovery?.draft);




  // ===================================
  // BARCODE READINESS
  // ===================================

  const handleBarcodeDetection = useCallback(detection => {
    automaticDetectionRef.current?.(detection);
    clearTimeout(barcodeFreshnessTimerRef.current);
    const age = Number.isFinite(detection?.capturedAt) ? barcodeDetectionAge(detection) : Infinity;
    if (age < 0 || age > DETECTION_MAX_AGE) { setLiveBarcodeDetection(null); return; }
    setLiveBarcodeDetection(detection);
    barcodeFreshnessTimerRef.current = setTimeout(() => {
      setLiveBarcodeDetection(current => current === detection ? null : current);
    }, DETECTION_MAX_AGE - age);
  }, []);
  useEffect(() => () => clearTimeout(barcodeFreshnessTimerRef.current), []);

  const barcodeReady =
    liveBarcodeDetection?.found === true &&
    liveBarcodeDetection?.verified === true &&
    liveBarcodeDetection?.boxes?.length === 1 &&
    (customerFlow || Boolean(liveBarcodeDetection?.frameImage)) &&
    Number.isFinite(liveBarcodeDetection?.capturedAt) &&
    isValidGTIN(liveBarcodeDetection?.barcode);

  const hasProductResult = selectedMode === "product" && Boolean(productResult);
  const hasExpiryResult = selectedMode === "expiry" && Boolean(expiryResult);
  const hasRecognitionResult = hasProductResult || hasExpiryResult;

  const hasBarcode =
    selectedMode === "barcode" &&
    Boolean(barcodeResult?.found);

  const greenCapture =
    selectedMode === "barcode" &&
    barcodeReady;

  const activeConfirmation = selectedMode === "product" ? confirmedProduct
    : selectedMode === "expiry" ? confirmedExpiry : confirmedBarcodeProduct;
  const hasPendingScan = manualEntryOpen || (!activeConfirmation &&
    Boolean(capturedImage || hasBarcode || hasRecognitionResult));
  const registrationLocked = registering || pendingRegistration;
  const canContinueDraft = !analyzing && !barcodeLookupBusy && !editingFoodDraft && !registrationLocked;


  // ===================================
  // CAMERA LIFECYCLE
  // ===================================

  useEffect(() => {
    let cancelled = false;
    let currentStream = null;
    const ended = () => {
      if (cancelled) return;
      setCameraError("Camera disconnected. Reconnect it and choose Try Again, or enter details manually.");
      setCameraReady(false);
    };

    const openCamera = async () => {
      setCameraError("");
      setCameraReady(false);
      setLiveBarcodeDetection(null);

      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          setCameraError(cameraFailureMessage(null, window.isSecureContext, false));
          return;
        }
        const stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: {
                ideal: cameraFacing,
              },
              width: {
                ideal: 1920,
              },
              height: {
                ideal: 1080,
              },
            },

            audio: false,
          });

        if (cancelled) {
          stream.getTracks().forEach(
            (track) => track.stop()
          );

          return;
        }

        currentStream = stream;
        stream.getVideoTracks().forEach(track => track.addEventListener("ended", ended));
        streamRef.current = stream;

        const video = videoRef.current;

        if (!video) {
          throw new Error("Camera preview unavailable");
        }

        video.srcObject = stream;

        await video.play();

        if (!cancelled) {
          if (stream.getVideoTracks().some(track => track.readyState === "ended")) { ended(); return; }
          setCameraReady(true);

          console.log(
            "Camera resolution:",
            video.videoWidth,
            video.videoHeight
          );
        }

      } catch (error) {
        currentStream?.getTracks().forEach(
          (track) => track.stop()
        );

        if (streamRef.current === currentStream) {
          streamRef.current = null;
        }

        if (cancelled) return;

        console.error("Camera error:", error);

        setCameraError(cameraFailureMessage(error));

        setCameraReady(false);
      }
    };

    // Strict Mode discards the first setup before requesting permission.
    queueMicrotask(() => { if (!cancelled) void openCamera(); });

    return () => {
      cancelled = true;
      currentStream?.getVideoTracks().forEach(track => track.removeEventListener("ended", ended));

      currentStream?.getTracks().forEach(
        (track) => track.stop()
      );

      if (streamRef.current === currentStream) {
        streamRef.current = null;
      }
    };

  }, [cameraFacing, cameraRetry]);


  // ===================================
  // CANCEL REQUESTS ON UNMOUNT
  // ===================================

  useEffect(() => {
    return () => {
      activeScanRef.current?.controller?.abort();
      productAbortRef.current?.abort();

      activeScanRef.current = null;
    };
  }, []);


  // ===================================
  // CLEAR SCANNER RESULTS
  // ===================================

  const clearScan = () => {
    uploadPickerOpen.current = false;
    autoAttempt.reset(); barcodeConsensus.reset(); setAutoPaused(false);
    productAbortRef.current?.abort();
    clearPreview();
    setCapturedImage(null);
    setScanImage(null);

    setProductResult(null);
    setExpiryResult(null);
    setBarcodeResult(null);

    setCapturedBarcode(null);
    setBarcodeEvidence(null);

    setLiveBarcodeDetection(null);

    setAnalysisError("");

    setManualEntryOpen(false);
    setManualBarcode("");
    setManualError("");

  };


  // ===================================
  // RETAKE PHOTO
  // ===================================

  const handleRetake = () => {
    if (activeScanRef.current || !canContinueDraft) return;

    clearScan();
  };


  // ===================================
  // SWITCH CAMERA
  // ===================================

  const switchCamera = () => {
    if (activeScanRef.current || !canContinueDraft) return;
    if (hasPendingScan && !window.confirm("Switching cameras will discard the current unconfirmed scan. Continue?")) return;

    clearScan();

    setCameraReady(false);

    setCameraFacing((current) =>
      current === "user"
        ? "environment"
        : "user"
    );
  };


  // ===================================
  // CHANGE SCANNER MODE
  // ===================================

  const handleModeChange = (mode) => {
    const decision = getScannerSwitchDecision(mode, {
      selectedMode, busy: Boolean(activeScanRef.current) || !canContinueDraft, hasPendingScan,
    });
    if (decision === "blocked") return;
    if (decision === "confirm" && !window.confirm(
      "This scan has not been confirmed. Switching scanners will discard the current unconfirmed result, " +
      "but your previously confirmed food details will be preserved. Continue?"
    )) return;

    clearScan();

    setSelectedMode(mode);
  };


  // ===================================
  // CLOSE SCANNER
  // ===================================

  const handleStartNewFood = () => {
    if (activeScanRef.current || !canContinueDraft) return;
    if ((hasFoodDraft || hasPendingScan) && !window.confirm("Discard the current food registration and start a new food?")) return;
    clearScan();
    resetDraft();
    setSavedFood(null);
    setRegistrationError("");
    registrationAttemptRef.current = null;
    saveRegistrationRecovery(sessionStorage, recoveryKey, null);
    setSelectedMode("product");
  };

  const handleEditFoodDraft = () => {
    if (activeScanRef.current || !canContinueDraft) return;
    if (hasPendingScan && !window.confirm(
      "Your current scan is not confirmed. Opening the food editor will discard that preview, " +
      "but your previously confirmed details will remain. Continue?"
    )) return;
    clearScan();
    setEditingFoodDraft(true);
  };

  const handleSaveFoodDraft = patch => {
    editFoodDraft(patch);
    setEditingFoodDraft(false);
  };

  const handleRestoreScannerDetails = () => {
    clearDraftEdits();
    setEditingFoodDraft(false);
  };

  const handleUnknownBarcode = ({ barcode, quantity }) => {
    if (activeScanRef.current || !canContinueDraft) return;
    if (!window.confirm(`Confirm that barcode ${barcode} belongs to the same food you are registering. Continue to the Product Scanner?`)) return;
    linkBarcode(barcode, quantity);
    clearScan();
    setSelectedMode("product");
  };

  const handleRegisterFood = async () => {
    if (registrationBusyRef.current || analyzing || barcodeLookupBusy || editingFoodDraft || hasPendingScan) return;
    try {
      if (!registrationAttemptRef.current || registrationAttemptRef.current.editable) {
        registrationAttemptRef.current = { key: registrationAttemptRef.current?.key || crypto.randomUUID(), payload: buildFoodRegistration(foodDraft) };
        saveRegistrationRecovery(sessionStorage, recoveryKey, { key: registrationAttemptRef.current.key, draft: foodDraft });
      }
      registrationBusyRef.current = true;
      setRegistering(true); setPendingRegistration(true); setRegistrationError("");
      clearScan();
      const { key, payload } = registrationAttemptRef.current;
      const food = await registerFoodDraft(payload, key);
      setSavedFood(food);
      resetDraft(); clearScan(); setSelectedMode("product");
      registrationAttemptRef.current = null; setPendingRegistration(false);
      saveRegistrationRecovery(sessionStorage, recoveryKey, null);
    } catch (error) {
      setRegistrationError(error.message);
      if (error.definitive && registrationAttemptRef.current) {
        // Validation/auth rejection made no writes. Keep recovery and its key, but allow corrections.
        registrationAttemptRef.current.editable = true;
        setPendingRegistration(false);
        saveRegistrationRecovery(sessionStorage, recoveryKey, { key: registrationAttemptRef.current.key, draft: foodDraft, pending: false });
      } else if (!registrationAttemptRef.current) {
        setPendingRegistration(false);
      }
    } finally { registrationBusyRef.current = false; setRegistering(false); }
  };

  const handleClose = () => {
    if (registrationLocked) return;
    autoAttempt.cancel();
    productAbortRef.current?.abort();
    activeScanRef.current?.controller?.abort();

    activeScanRef.current = null;

    streamRef.current?.getTracks().forEach(
      (track) => track.stop()
    );

    streamRef.current = null;

    navigate(-1);
  };


  // ===================================
  // BARCODE CAPTURE
  // GREEN LOCAL OR DIFFICULT AI
  // ===================================

  const captureBarcode = (forceAI = false) => {
    if (
      !cameraReady ||
      cameraError ||
      activeScanRef.current
    ) {
      return;
    }

    const detection = liveBarcodeDetection;

    const detectionFresh =
      Number.isFinite(detection?.capturedAt) &&
      barcodeDetectionAge(detection)
        <= DETECTION_MAX_AGE;

    const verified =
      detectionFresh &&
      detection?.verified === true &&
      detection?.boxes?.length === 1 &&
      Boolean(detection?.frameImage) &&
      isValidGTIN(detection?.barcode);


    // NORMAL CAPTURE MUST BE GREEN

    if (!forceAI && !verified) {
      setAnalysisError(
        "Hold the barcode steady until the outline turns green."
      );

      return;
    }


    // USE EXACT FRAME AND MATCHING COORDINATES

    const hasLocalizedFrame =
      detectionFresh &&
      detection?.frameImage &&
      detection?.boxes?.length === 1;

    const image = hasLocalizedFrame
      ? detection.frameImage
      : captureBarcodeFrame(videoRef.current);

    const box = hasLocalizedFrame
      ? detection.boxes[0]
      : null;

    if (!image) {
      setAnalysisError("Could not capture barcode photo.");

      return;
    }


    // RESET PREVIOUS RESULTS

    setProductResult(null);
    setExpiryResult(null);
    setBarcodeResult(null);
    setAnalysisError("");

    setManualEntryOpen(false);
    setManualBarcode("");
    setManualError("");

    setScanImage(null);


    // PRESERVE PHOTO AND COORDINATES

    setBarcodeEvidence({
      image,
      box,
    });


    // =================================
    // NORMAL LOCAL BARCODE
    // =================================

    if (verified && !forceAI) {
      setCapturedBarcode({
        found: true,
        barcode: detection.barcode,
        source: "quagga2",
        needsConfirmation: true,
        duration: detection.duration,
      });

      console.log(
        "Verified barcode captured:",
        detection.barcode
      );

    } else {
      setCapturedBarcode(null);

      console.log(
        "Difficult barcode captured for Gemini"
      );
    }

    setCapturedImage(image);
    if (customerFlow) void runBarcodeAI(image, box);
  };


  // ===================================
  // PRODUCT / EXPIRY PHOTO CAPTURE
  // ===================================

  const captureSmartExpiry = () => {
    if (!cameraReady || cameraError || activeScanRef.current) return;
    const frame = captureExpiryPhoto(videoRef.current, 1920);
    if (!frame?.frameImage) {
      setAnalysisError("Could not capture expiry photograph.");
      return;
    }
    setExpiryResult(null);
    setProductResult(null);
    setBarcodeResult(null);
    setConfirmedExpiry(null);
    setAnalysisError("");
    setScanImage(null);
    setCapturedImage(frame.frameImage);
  };

  const runSmartExpiryAI = async () => {
    if (!capturedImage || activeScanRef.current) return;
    const token = { controller: new AbortController() };
    activeScanRef.current = token;
    const isCurrent = () => activeScanRef.current === token;
    setAnalyzing(true);
    setAnalysisError("");
    setConfirmedExpiry(null);
    try {
      const result = await readSmartExpiryWithAI(capturedImage, {
        signal: token.controller.signal,
      });
      if (!isCurrent()) return;
      setExpiryResult(result);
      setExpiryRevision(n => n + 1);
    } catch (error) {
      if (!isCurrent()) return;
      setAnalysisError(friendlyScanError(error, "expiry"));
      setExpiryResult(previous => previous || { found: false, status: "review", source: "manual",
        reason: "AI recognition failed. Enter the date manually." });
      setExpiryRevision(n => n + 1);
    } finally {
      if (isCurrent()) { activeScanRef.current = null; setAnalyzing(false); }
    }
  };

  const capturePhoto = () => {
    if (registrationLocked) return;
    if (customerFlow) {
      if (!cameraReady || cameraError || activeScanRef.current || !canContinueDraft) return;
      if (selectedMode === "barcode") {
        const age = barcodeDetectionAge(liveBarcodeDetection);
        if (barcodeReady && age >= 0 && age <= DETECTION_MAX_AGE) void acceptBarcode(liveBarcodeDetection.barcode, "quagga2");
        return;
      }
      const token = autoAttempt.claim();
      if (!token) return;
      const frame = captureExpiryPhoto(videoRef.current, Infinity);
      if (!frame?.frameImage) { autoAttempt.reset(); setAnalysisError("Could not capture. Try again."); return; }
      setCapturedImage(frame.frameImage); setScanImage(null);
      void handleUsePhoto(frame.frameImage, token);
      return;
    }
    if (selectedMode === "expiry") { captureSmartExpiry(); return; }
    if (selectedMode === "barcode") {
      captureBarcode(false);
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (
      !video ||
      !canvas ||
      !cameraReady ||
      cameraError ||
      activeScanRef.current ||
      video.readyState < 2
    ) {
      return;
    }

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    if (!videoWidth || !videoHeight) return;

    const scale = Math.min(
      1,
      1280 / videoWidth,
      1280 / videoHeight
    );

    canvas.width = Math.round(videoWidth * scale);
    canvas.height = Math.round(videoHeight * scale);

    const context = canvas.getContext("2d");

    if (!context) return;

    setScanImage(null);
    setProductResult(null);
    setExpiryResult(null);
    setBarcodeResult(null);
    setAnalysisError("");

    context.save();

    if (cameraFacing === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }

    context.drawImage(
      video,
      0,
      0,
      canvas.width,
      canvas.height
    );

    context.restore();

    const fullImage = canvas.toDataURL(
      "image/jpeg",
      0.75
    );


    // CREATE OCR IMAGE CROP

    const cropCanvas = document.createElement("canvas");

    const cropContext = cropCanvas.getContext("2d");

    if (cropContext) {
      const cropWidth = videoWidth * 0.8;
      const cropHeight = videoHeight * 0.8;

      const cropX = (videoWidth - cropWidth) / 2;
      const cropY = (videoHeight - cropHeight) / 2;

      const cropScale = Math.min(
        1,
        1024 / cropWidth,
        1024 / cropHeight
      );

      cropCanvas.width = Math.round(
        cropWidth * cropScale
      );

      cropCanvas.height = Math.round(
        cropHeight * cropScale
      );

      cropContext.drawImage(
        video,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height
      );

      setScanImage(
        cropCanvas.toDataURL("image/jpeg", 0.75)
      );
    }

    setCapturedImage(fullImage);
  };


  // ===================================
  // GEMINI BARCODE RECOGNITION
  // ===================================

  const runBarcodeAI = async (providedImage, providedBox) => {
    const image = typeof providedImage === "string" ? providedImage : capturedImage;
    if (
      !image ||
      activeScanRef.current
    ) {
      return;
    }

    const controller = new AbortController();

    const token = { controller };

    activeScanRef.current = token;

    const isCurrent = () =>
      activeScanRef.current === token;

    setAnalyzing(true);
    setAnalysisError("");
    setManualEntryOpen(false);

    try {
      const result = await readBarcodeWithAI(
        image,
        typeof providedImage === "string" ? providedBox : barcodeEvidence?.box || null,
        controller.signal
      );

      if (!isCurrent()) return;


      // DISPLAY NEW BARCODE
      // REQUIRE CUSTOMER CONFIRMATION AGAIN

      if (customerFlow && result.found && isValidGTIN(result.barcode)) {
        let lookup;
        try { lookup = await lookupCatalogueProduct(result.barcode, { signal: controller.signal }); }
        catch (error) { lookup = { status: "unavailable", error: friendlyScanError(error, "barcode") }; }
        if (!isCurrent()) return;
        setBarcodeResult({ ...result, lookup });
      } else setBarcodeResult(result);

      setCapturedBarcode(null);

      setBarcodeRevision(
        (current) => current + 1
      );

      console.log(
        "Gemini barcode detected:",
        result.barcode
      );

    } catch (error) {
      if (!isCurrent()) return;

      console.warn(
        "AI recognition failed:",
        error.message
      );

      setAnalysisError(
        friendlyScanError(error, "barcode")
      );


      // OFFER MANUAL ENTRY IF AI FAILS

      if (!barcodeResult?.found) {
        setManualEntryOpen(true);
      }

    } finally {
      if (isCurrent()) {
        activeScanRef.current = null;

        setAnalyzing(false);
      }
    }
  };


  // ===================================
  // USE PHOTO
  // ===================================

  const handleUsePhoto = async (providedImage, attemptToken) => {
    const image = typeof providedImage === "string" ? providedImage : capturedImage;
    if (
      !image ||
      activeScanRef.current
    ) {
      return;
    }


    if (selectedMode === "expiry") {
      const controller = attemptToken?.controller || new AbortController();
      const token = attemptToken || { controller };
      activeScanRef.current = token;
      const isCurrent = () => activeScanRef.current === token;
      setAnalyzing(true);
      setAnalysisError("");
      setConfirmedExpiry(null);
      try {
        const result = await recognizeSmartExpiryPhoto(image, { signal: controller.signal });
        if (!isCurrent()) return;
        setExpiryResult(result);
        setExpiryRevision(current => current + 1);
      } catch (error) {
        if (!isCurrent()) return;
        setAnalysisError(friendlyScanError(error, "expiry"));
        setExpiryResult({ found: false, status: "review", source: "manual",
          reason: "Could not confirm expiry date. Retry with AI or enter manually." });
        setExpiryRevision(current => current + 1);
      } finally {
        if (isCurrent()) {
          activeScanRef.current = null;
          setAnalyzing(false);
        }
      }
      return;
    }

    // =================================
    // 1. BARCODE SCANNING
    // =================================

    if (selectedMode === "barcode") {
      if (
        capturedBarcode?.found &&
        isValidGTIN(capturedBarcode.barcode)
      ) {
        const startTime = performance.now();

        setAnalysisError("");

        setBarcodeResult(capturedBarcode);

        setBarcodeRevision(
          (current) => current + 1
        );

        console.log(
          "Reusing verified Quagga2 barcode:",
          capturedBarcode.barcode
        );

        console.log(
          "Gemini request skipped"
        );

        console.log(
          "Barcode result processing:",
          Math.round(performance.now() - startTime),
          "ms"
        );

        return;
      }


      // DIFFICULT BARCODE

      await runBarcodeAI();

      return;
    }


    // =================================
    // PRODUCT AND EXPIRY RECOGNITION
    // =================================

    const scanToken = attemptToken || { controller: new AbortController() };

    activeScanRef.current = scanToken;

    const isCurrent = () =>
      activeScanRef.current === scanToken;

    setAnalyzing(true);

    setAnalysisError("");

    setProductResult(null);
    setExpiryResult(null);

    try {


      // =================================
      // PRODUCT SCANNING
      // DIRECT GEMINI PRODUCT RECOGNITION
      // =================================

      if (selectedMode === "product") {
        const productAbort = scanToken.controller;
        productAbortRef.current = productAbort;
        setConfirmedProduct(null);
        try {
          const result = await recognizeSmartProductPhoto(attemptToken ? image : scanImage || image, {
            signal: productAbort.signal,
            prepare: customerFlow || Boolean(attemptToken),
          });
          if (!isCurrent() || productAbort.signal.aborted) return;
          setProductResult(result);
          setProductRevision(value => value + 1);
        } catch (error) {
          if (!isCurrent() || productAbort.signal.aborted) return;
          setProductResult({
            status: "review", recognized: false, foodType: "unknown",
            productName: "", alternatives: [], source: "manual",
            notes: friendlyScanError(error),
          });
          setProductRevision(value => value + 1);
        } finally {
          if (productAbortRef.current === productAbort) productAbortRef.current = null;
        }
        return;
      }

      // =================================
      // 3. EXPIRY SCANNING
      // =================================


    } catch (error) {
      if (!isCurrent()) return;

      setAnalysisError(
        friendlyScanError(error)
      );

    } finally {
      if (isCurrent()) {
        activeScanRef.current = null;

        setAnalyzing(false);
      }
    }
  };


  // ===================================
  // MANUAL BARCODE ENTRY
  // ===================================

  const handleManualBarcode = (event) => {
    event.preventDefault();

    if (activeScanRef.current) return;

    const barcode = manualBarcode
      .trim()
      .replace(/\s/g, "");

    if (!isValidGTIN(barcode) || /^0+$/.test(barcode)) {
      setManualError(
        "Invalid barcode. Check the number and try again."
      );

      return;
    }

    if (customerFlow) {
      setManualError(""); setManualEntryOpen(false);
      void acceptBarcode(barcode, "manual");
      return;
    }
    setManualError("");

    setAnalysisError("");

    setCapturedBarcode(null);

    setLiveBarcodeDetection(null);

    setBarcodeResult({
      found: true,
      barcode,
      source: "manual",
      needsConfirmation: true,
    });

    setBarcodeRevision(
      (current) => current + 1
    );

    setManualEntryOpen(false);

    console.log(
      "Manually entered barcode:",
      barcode
    );
  };


  // ===================================
  // SCANNER HELP TEXT
  // ===================================

  const autoAvailable = automatic && cameraReady && !cameraError && !autoPaused && !document.hidden &&
    canContinueDraft && !capturedImage && !hasRecognitionResult && !hasBarcode && !manualEntryOpen && !savedFood && !analysisError;

  const acceptAutomaticPhoto = ({ frameImage }) => {
    if (uploadPickerOpen.current || !autoEnabledRef.current || !autoAvailable || document.hidden || activeScanRef.current || !frameImage) return;
    const token = autoAttempt.claim();
    if (!token) return;
    setCapturedImage(frameImage); setScanImage(null);
    void handleUsePhoto(frameImage, token);
  };

  const acceptBarcode = async (barcode, source) => {
    if (activeScanRef.current || registrationLocked || !isValidGTIN(barcode)) return;
    const token = autoAttempt.claim();
    if (!token) return;
    activeScanRef.current = token;
    setAnalyzing(true); setAnalysisError("");
    try {
      const lookup = await lookupCatalogueProduct(barcode, { signal: token.controller.signal });
      if (!autoAttempt.current(token) || activeScanRef.current !== token) return;
      setBarcodeResult({ found: true, barcode, source, lookup });
      setBarcodeRevision(n => n + 1);
    } catch (error) {
      if (!autoAttempt.current(token) || activeScanRef.current !== token) return;
      setBarcodeResult({ found: true, barcode, source, lookup: { status: "unavailable", error: friendlyScanError(error, "barcode") } });
      setBarcodeRevision(n => n + 1);
    } finally {
      if (activeScanRef.current === token) { activeScanRef.current = null; setAnalyzing(false); }
    }
  };
  useEffect(() => {
    automaticDetectionRef.current = detection => {
      if (!autoEnabledRef.current || !autoAvailable || document.hidden || selectedMode !== "barcode" || activeScanRef.current) { barcodeConsensus.reset(); return; }
      if (barcodeConsensus.accept(detection, performance.now())) void acceptBarcode(detection.barcode, "quagga2");
    };
  });
  const toggleAutoScan = () => {
    if (!canContinueDraft || activeScanRef.current) return;
    const next = !autoEnabledRef.current;
    autoEnabledRef.current = next; setAutoEnabled(next); saveAutoScan(next);
    barcodeConsensus.reset();
    // Review retains its attempt lock. Idle changes invalidate queued captures synchronously.
    if (!capturedImage && !hasRecognitionResult && !hasBarcode) autoAttempt.reset();
  };

  useEffect(() => {
    if (!customerFlow) return;
    autoAttempt.reset();
    let mounted = true;
    // Strict Mode replays mount effects before the upload control can own a request.
    queueMicrotask(() => { if (mounted) setUploadReady(true); });
    return () => { mounted = false; autoAttempt.cancel(); barcodeConsensus.reset(); };
  }, [customerFlow, autoAttempt, barcodeConsensus]);

  useEffect(() => {
    if (!customerFlow) return;
    const video = videoRef.current;
    const pause = () => {
      autoAttempt.cancel(); barcodeConsensus.reset();
      activeScanRef.current?.controller?.abort(); activeScanRef.current = null;
      productAbortRef.current?.abort();
      setAnalyzing(false); setAutoPaused(true);
    };
    const hidden = () => { if (document.hidden) pause(); };
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", hidden);
    video?.addEventListener("pause", pause);
    video?.addEventListener("ended", pause);
    const tracks = video?.srcObject?.getVideoTracks() || [];
    tracks.forEach(track => track.addEventListener("ended", pause));
    return () => {
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", hidden);
      video?.removeEventListener("pause", pause); video?.removeEventListener("ended", pause);
      tracks.forEach(track => track.removeEventListener("ended", pause));
    };
  }, [customerFlow, autoAttempt, barcodeConsensus, cameraReady]);

  useEffect(() => {
    if (!customerFlow || analyzing || !(hasRecognitionResult || hasBarcode)) return;
    const heading = resultPanel.current?.querySelector("section h2, section h3");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: false });
    }
  }, [customerFlow, analyzing, hasRecognitionResult, hasBarcode]);

  const analyzeUpload = event => {
    uploadPickerOpen.current = false;
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || activeScanRef.current || !canContinueDraft || capturedImage || hasRecognitionResult) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
      input.value = "";
      setAnalysisError("Choose a JPEG, PNG or WebP photo up to 10 MB.");
      return;
    }
    // An explicit upload is a fresh attempt, including when camera access was interrupted.
    autoAttempt.reset();
    const token = autoAttempt.claim();
    activeScanRef.current = token;
    setAnalyzing(true);
    setAnalysisError("");
    const reader = new FileReader();
    const signal = token.controller.signal;
    const releaseReader = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      reader.onloadend = null;
      input.value = "";
    };
    const cancel = () => {
      releaseReader();
      reader.abort();
    };
    const failed = () => {
      if (activeScanRef.current !== token) return;
      activeScanRef.current = null;
      autoAttempt.reset();
      setAnalyzing(false);
      setAnalysisError("Could not open that photo. Choose another image.");
    };
    const timer = setTimeout(failed, 5000);
    token.controller.signal.addEventListener("abort", cancel, { once: true });
    reader.onloadend = () => {
      releaseReader();
      if (!autoAttempt.current(token) || activeScanRef.current !== token) return;
      if (typeof reader.result !== "string" || reader.error) {
        failed();
        return;
      }
      activeScanRef.current = null;
      setCapturedImage(reader.result);
      setScanImage(null);
      void handleUsePhoto(reader.result, token);
    };
    try { reader.readAsDataURL(file); } catch { failed(); }
  };

  const getHelpText = () => {
    if (automatic && analyzing) return selectedMode === "barcode" ? "Finding product…" : selectedMode === "expiry" ? "Reading dates…" : "Analyzing product…";
    if (selectedMode === "expiry") {
      return "Place both printed manufacturing and expiry dates near the centre of the camera.";
    }

    if (selectedMode === "barcode") {
      return automatic ? "Point at the barcode and hold steady." : barcodeReady
        ? "Barcode verified. Tap the green capture button."
        : "Point at the barcode or use Scan with AI.";
    }

    return "Point the camera at the food or packaging.";
  };


  // ===================================
  // SHARED BUTTON STYLE
  // ===================================

  const actionButtonStyle = {
    padding: "12px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
    border: "1px solid #555",
    background: "#222",
    color: "#fff",
  };


  // ===================================
  // USER INTERFACE
  // ===================================

  // Scanner controls, defined once and placed differently by the camera layout and the diagnostic layout.
  const captureButton = (
    <button
      className="capture-button"
      onClick={capturePhoto}
      disabled={
        !cameraReady ||
        Boolean(cameraError) ||
        analyzing ||
        manualEntryOpen ||
        !canContinueDraft ||
        (
          selectedMode === "barcode" &&
          !barcodeReady
        )
      }
      style={{
        borderColor: greenCapture
          ? "#22c55e"
          : undefined,

        opacity:
          selectedMode === "barcode" &&
          !barcodeReady
            ? 0.4
            : 1,
      }}
      type="button"
      aria-label={customerFlow && selectedMode === "barcode" ? "Use detected barcode" : "Capture image"}
    >
      <span
        style={{
          background: greenCapture
            ? "#22c55e"
            : undefined,
        }}
      />
    </button>
  );
  const helpText = (
    !customerFlow && <p
      className="scanner-help-text"
      style={{
        color: greenCapture
          ? "#22c55e"
          : undefined,
      }}
    >
      {getHelpText()}
    </p>
  );
  const expiryManualButton = (
    selectedMode === "expiry" && !analyzing && (
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, margin: 16 }}>
        <button type="button" disabled={!canContinueDraft} onClick={() => {
          setConfirmedExpiry(null);
          setExpiryResult({ found: false, status: "review", source: "manual" });
          setExpiryRevision(n => n + 1);
        }}>Enter Date Manually</button>
      </div>
    )
  );
  const barcodeAiButton = (
    selectedMode === "barcode" && (
      <button
        type="button"
        disabled={
          !cameraReady ||
          Boolean(cameraError) ||
          analyzing ||
          manualEntryOpen
          || registrationLocked
        }
        onClick={() => captureBarcode(true)}
        style={{
          ...actionButtonStyle,
          borderColor: "#d97706",
          color: "#fbbf24",
          margin: "10px",
        }}
      >
        Scan with AI
      </button>
    )
  );
  const uploadControl = (
    customerFlow && uploadReady && selectedMode !== "barcode" && !capturedImage && !hasRecognitionResult && !savedFood && (
      <label className="scanner-upload" title="Analyze a photo from your device" style={analyzing ? { display: "none" } : undefined}>
        <Icon name="image" size={24} />
        <span className="scanner-sr-only">Analyze a photo from your device</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={!canContinueDraft}
          onClick={() => { uploadPickerOpen.current = true; }}
          onCancel={() => { uploadPickerOpen.current = false; }} onChange={analyzeUpload} />
      </label>
    )
  );
  const registerManualButton = (
    selectedMode === "product" && !hasProductResult && !analyzing && (
      <button
        type="button"
        disabled={!canContinueDraft}
        style={{ ...actionButtonStyle, margin: "10px" }}
        onClick={() => {
          if (activeScanRef.current) return;
          setAnalysisError("");
          setConfirmedProduct(null);
          setProductResult({
            status: "review", recognized: false, source: "manual",
            productName: "", foodType: "unknown", alternatives: [],
          });
          setProductRevision(value => value + 1);
        }}
      >
        Register Manually
      </button>
    )
  );
  const previewActions = (
    capturedImage && !hasBarcode && !hasRecognitionResult && !analyzing && (
      <div className="capture-actions">

        <button
          className="retake-button"
          onClick={handleRetake}
          disabled={analyzing}
          type="button"
        >
          Retake
        </button>

        <button
          className="use-photo-button"
          onClick={handleUsePhoto}
          disabled={analyzing}
          type="button"
        >
          {analyzing
            ? "Analyzing..."
            : selectedMode === "barcode" &&
                !capturedBarcode?.found
              ? (customerFlow ? "Retry Analysis" : "Use Photo — AI")
              : (customerFlow ? "Retry Analysis" : "Use Photo")}
        </button>

      </div>
    )
  );
  const errorMessage = (
    analysisError && (
      <p
        className="scanner-help-text"
        role="alert"
        style={{ color: "#f87171", padding: "12px", textAlign: "center" }}
      >
        {analysisError}
      </p>
    )
  );
  const barcodeManualButton = (
    selectedMode === "barcode" &&
      !hasBarcode &&
      !analyzing &&
      !manualEntryOpen && (

        <button
          type="button"
          disabled={!canContinueDraft}
          onClick={() => {
            setManualEntryOpen(true);
            setManualError("");
          }}
          style={{
            ...actionButtonStyle,
            margin: "10px",
          }}
        >
          Enter Barcode Manually
        </button>

      )
  );
  const detailsManualButton = (
    !hasFoodDraft && !hasPendingScan && !savedFood && (
      <button type="button" style={{ ...actionButtonStyle, margin: "12px" }}
        disabled={!canContinueDraft} onClick={handleEditFoodDraft}>
        Enter Food Details Manually
      </button>
    )
  );
  const privacyNote = (
    selectedMode === "barcode" &&
      !analyzing && (
        <p
          className="scanner-help-text"
          style={{
            fontSize: "12px",
            opacity: 0.75,
          }}
        >
          Local scans stay on your device.
          AI scanning sends a barcode photograph
          to Gemini.
        </p>
      )
  );

  return (
    <main
      className={`scan-page${customerFlow ? " scanner-experience" : ""}`}
      data-phase={!customerFlow ? undefined
        : ((hasRecognitionResult || hasBarcode || (selectedMode === "barcode" && manualEntryOpen)) && !analyzing) || savedFood ? "review"
        : hasFoodDraft || hasPendingScan ? "draft" : "camera"}
    >


      {/* TOP BAR */}

      <div className="scan-topbar">

        <button
          className="scan-close-button"
          onClick={handleClose}
          disabled={registrationLocked}
          type="button"
          aria-label="Close scanner"
          title="Close scanner"
        >
          <Icon name="x" size={22} />
        </button>

        <h1>{customerFlow ? "Scan Food" : "Add Food"}</h1>

        {customerFlow ? (
        <button type="button" role="switch" aria-checked={autoEnabled} aria-label="Auto Scan"
          className="scanner-auto-switch" disabled={!canContinueDraft} onClick={toggleAutoScan}>
          <span>Auto Scan <strong>{autoEnabled ? (autoPaused ? "PAUSED" : "ON") : "OFF"}</strong></span><span aria-hidden="true" className="scanner-switch-track" />
        </button>
        ) : (
          <div className="scan-topbar-space" />
        )}

      </div>


      {/* CAMERA AREA */}

      <div
        className="scanner-camera"
        style={{ position: "relative" }}
      >

        <video
          ref={videoRef}
          style={{
            objectPosition: selectedMode === "expiry" ? "center" : undefined,
            display: capturedImage
              ? "none"
              : undefined,
          }}
          className={
            cameraFacing === "user"
              ? "scanner-video selfie-camera"
              : "scanner-video"
          }


          autoPlay
          playsInline
          muted


        />


        {/* LIVE BARCODE TRACKING */}

        <LiveBarcodeOverlay
          videoRef={videoRef}
          enabled={
            selectedMode === "barcode" &&
            cameraReady &&
            !cameraError &&
            !capturedImage &&
            !hasBarcode &&
            !analyzing &&
            !manualEntryOpen && !registrationLocked && !autoPaused && !editingFoodDraft && !savedFood
          }
          mirrored={cameraFacing === "user"}
          showStatus={!customerFlow}
          onDetectionChange={handleBarcodeDetection}
        />

        {/* CAPTURED PHOTO */}

        {capturedImage && (
          <img
            src={capturedImage}
            alt="Captured food"
            className="captured-image scanner-capture-feedback"
          />
        )}


        {/* ANALYSIS LOADING */}

        {analyzing && (
          <div
            className="scanner-analyzing"
            role="status"
          >
            <div className="scanner-spinner" />

            <p>{selectedMode === "barcode" ? "Finding product…" : selectedMode === "expiry" ? "Reading expiry dates…" : "Analyzing product…"}</p>
          </div>
        )}


        {/* SWITCH CAMERA */}

        {!capturedImage &&
          !cameraError &&
          cameraReady &&
          !hasBarcode && (
            <button
              className="switch-camera-button"
              onClick={switchCamera}
              disabled={!canContinueDraft}
              type="button"
              aria-label="Switch camera"
              title="Switch camera"
            >
              <Icon name="refresh" size={22} />
            </button>
          )}


        {/* CAMERA ERROR */}

        {cameraError && (
          <div className="camera-error">

            <h2>Camera unavailable</h2>

            <p>{cameraError}</p>

            <button
              type="button"
              disabled={!canContinueDraft}
              onClick={() => { setAutoPaused(false); setCameraRetry(current => current + 1); }}
            >
              Try Again
            </button>

          </div>
        )}


        {/* CAMERA LOADING */}

        {!cameraReady &&
          !cameraError &&
          !capturedImage && (
            <div className="camera-loading" role="status">
              Starting camera...
            </div>
          )}


        {/* PRODUCT FRAME */}

        {customerFlow && (
          <ScanGuides videoRef={videoRef} mode={selectedMode} hidden={Boolean(cameraError || capturedImage)}
            review={Boolean((((hasRecognitionResult || hasBarcode) && !analyzing) || savedFood))} />
        )}

        {!customerFlow && !cameraError &&
          selectedMode === "product" && (
            <div className="scanner-frame">

              <span className="corner top-left" />
              <span className="corner top-right" />
              <span className="corner bottom-left" />
              <span className="corner bottom-right" />

              {!capturedImage && (
                <div className="scanner-mode-title">

                  <span aria-hidden="true">◎</span>

                  <h2>
                    {selectedMode === "expiry"
                      ? "Scan Expiry Date"
                      : "Scan Product"}
                  </h2>

                </div>
              )}

            </div>
          )}

      </div>


      {/* HIDDEN CANVAS */}

      <canvas
        ref={canvasRef}
        style={{ display: "none" }}
      />


      {customerFlow && <div className="scanner-guidance-area">
        {autoAvailable && selectedMode !== "barcode" ? <AutomaticScanner key={`${selectedMode}-${cameraFacing}`}
          videoRef={videoRef} mode={selectedMode} cameraFacing={cameraFacing} onCapture={acceptAutomaticPhoto} />
          : !analyzing && !capturedImage && !hasRecognitionResult && !hasBarcode && !cameraError && cameraReady && <p role="status">
            {autoPaused ? "Scanning paused." : editingFoodDraft ? "Scanning paused while you edit." : selectedMode === "barcode"
              ? barcodeReady ? "Barcode detected. Use it when ready." : "Position the barcode inside the scanning area."
              : `Auto Scan is off. Position the ${selectedMode === "expiry" ? "printed dates" : "product"} and press the shutter.`}
          </p>}
        {autoPaused && <button type="button" disabled={!canContinueDraft} onClick={handleRetake}>Resume scanning</button>}
      </div>}

      {customerFlow && <div className="scanner-controls">
        {errorMessage}
        {previewActions}
        {(hasFoodDraft || hasPendingScan) && !hasRecognitionResult && !hasBarcode && (
          <button type="button" className="scanner-draft-chip" onClick={() => resultPanel.current?.scrollIntoView({ block: "start" })}>
            View food draft
          </button>
        )}
        <div className="scanner-toolbar">
          <AddFoodScanner selectedMode={selectedMode} onSelectMode={handleModeChange} disabled={!canContinueDraft} />
        </div>
        <div className="scanner-shutter-row">
          <div className="scanner-shutter-row__side">
            {!capturedImage && !hasBarcode && !hasRecognitionResult && (selectedMode === "barcode" ? barcodeAiButton : uploadControl)}
          </div>
          {!capturedImage && !hasBarcode && !hasRecognitionResult ? captureButton : <span />}
          <div className="scanner-shutter-row__side">
            <ManualMenu key={selectedMode}>
              {!capturedImage && !hasBarcode && !hasRecognitionResult && expiryManualButton}
              {barcodeManualButton}
              {registerManualButton}
              {detailsManualButton}
            </ManualMenu>
          </div>
        </div>
        {privacyNote}
      </div>}

      {/* BOTTOM PANEL */}

      <div className="scanner-bottom-panel" ref={resultPanel}>

        {/* =================================== */}
          {/* PRODUCT RECOGNITION RESULT */}
          {/* =================================== */}

          {hasProductResult && !analyzing && (

            <SmartProductConfirmation
              key={productRevision}
              retryLabel={customerFlow ? "Retry Analysis" : undefined}
              result={productResult}
              busy={analyzing}
              confirmedResult={confirmedProduct}
              initialQuantity={foodDraft.quantity}
              onConfirm={setConfirmedProduct}
              onInvalidate={() => setConfirmedProduct(null)}
              onReadAI={handleUsePhoto}
              canReadAI={Boolean(capturedImage)}
              onScanAgain={handleRetake}
            />

          )}


          {/* =================================== */}
          {/* EXPIRY RECOGNITION RESULT */}
          {/* =================================== */}

          {hasExpiryResult && !analyzing && (

            <SmartExpiryConfirmation
              key={expiryRevision}
              retryLabel={customerFlow ? "Retry Analysis" : undefined}
              result={expiryResult}
              canReadAI={Boolean(capturedImage)}
              busy={analyzing}
              onReadAI={runSmartExpiryAI}
              onScanAgain={handleRetake}
              onConfirm={setConfirmedExpiry}
              confirmedResult={confirmedExpiry}
            />

          )}


        {/* DIAGNOSTIC LAYOUT CONTROLS */}

        {!customerFlow && !capturedImage && !hasBarcode && !hasRecognitionResult && (
          <>
            <AddFoodScanner
              selectedMode={selectedMode}
              onSelectMode={handleModeChange}
              disabled={!canContinueDraft}
            />
            {captureButton}
            {helpText}
            {expiryManualButton}
            {barcodeAiButton}
          </>
        )}
        {!customerFlow && registerManualButton}
        {!customerFlow && previewActions}
        {!customerFlow && errorMessage}

        {/* BARCODE CONFIRMATION */}

        {hasBarcode && !analyzing && (
          <>

            <CatalogueBarcodeConfirmation
              key={
                `${barcodeResult.source}-${barcodeResult.barcode}-${barcodeRevision}`
              }
              streamlined={customerFlow}
              barcodeResult={barcodeResult}
              initialQuantity={foodDraft.quantity}
              onScanAgain={handleRetake}
              onBusyChange={setBarcodeLookupBusy}
              onUseProductScanner={handleUnknownBarcode}
              onConfirm={setConfirmedBarcodeProduct}
              confirmedProduct={confirmedBarcodeProduct}
              onInvalidate={() => setConfirmedBarcodeProduct(null)}
              onReadAI={capturedImage ? runBarcodeAI : undefined}
            />

          </>
        )}


        {!customerFlow && barcodeManualButton}

        {/* MANUAL ENTRY FORM */}

        {selectedMode === "barcode" &&
          manualEntryOpen &&
          !analyzing && (

            <form
              onSubmit={handleManualBarcode}
              style={{
                padding: "20px",
                margin: "12px",
                background: "#202020",
                color: "#fff",
                borderRadius: "14px",
                border: "1px solid #444",
              }}
            >

              <h3>Enter Barcode Number</h3>

              <p>
                Type the numbers printed below the barcode.
              </p>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                aria-label="Barcode number"
                value={manualBarcode}
                maxLength={20}
                onChange={(event) => {
                  setManualBarcode(event.target.value);

                  setManualError("");
                }}
                placeholder="Enter barcode"
                style={{
                  boxSizing: "border-box",
                  width: "100%",
                  padding: "12px",
                  fontSize: "20px",
                  margin: "12px 0",
                  borderRadius: "8px",
                  border: "1px solid #777",
                  background: "#171717",
                  color: "#fff",
                }}
              />

              {manualError && (
                <p
                  role="alert"
                  style={{ color: "#f87171" }}
                >
                  {manualError}
                </p>
              )}

              <button
                type="submit"
                style={{
                  ...actionButtonStyle,
                  background: "#15803d",
                }}
              >
                Continue
              </button>

              <button
                type="button"
                onClick={() => {
                  setManualEntryOpen(false);
                  setManualError("");
                }}
                style={{
                  ...actionButtonStyle,
                  marginLeft: "10px",
                }}
              >
                Cancel
              </button>

            </form>

          )}


        {(hasFoodDraft || hasPendingScan) && (
          <FoodDraftSummary
            draft={foodDraft}
            selectedMode={selectedMode}
            onSelectMode={handleModeChange}
            onNewFood={handleStartNewFood}
            onEditDraft={handleEditFoodDraft}
            canContinue={canContinueDraft}
            hasPendingScan={hasPendingScan}
            onRegister={handleRegisterFood}
            registering={registering}
            registrationError={registrationError}
            retryRegistration={pendingRegistration}
          />
        )}

        {savedFood && <section className="food-draft" aria-label="Registration success">
          <h2>Food added to your pantry</h2>
          <p role="status">{savedFood.name} was saved successfully. Quantity: {savedFood.quantity}.</p>
          <button type="button" className="food-draft__next" onClick={() => navigate("/")}>View Pantry</button>
          <button type="button" className="food-draft__reset" onClick={handleStartNewFood}>Start New Food</button>
        </section>}
        {!customerFlow && detailsManualButton}

        {diagnosticMode &&
          selectedMode !== "barcode" && cameraReady && !cameraError && !capturedImage && !hasRecognitionResult && !manualEntryOpen && canContinueDraft && !hasFoodDraft && (
          <AutoCaptureDiagnostic key={`${selectedMode}-${cameraFacing}`} videoRef={videoRef} mode={selectedMode} cameraFacing={cameraFacing} enabled
            onCapture={({ frameImage }) => { setScanImage(null); setAnalysisError(""); setCapturedImage(frameImage); }} />
        )}

        {!customerFlow && privacyNote}

      </div>

      {editingFoodDraft && (
        <FoodDraftEditor draft={foodDraft} onSave={handleSaveFoodDraft}
          onCancel={() => setEditingFoodDraft(false)} onRestore={handleRestoreScannerDetails} />
      )}
    </main>
  );
}

export default ScanFood;
