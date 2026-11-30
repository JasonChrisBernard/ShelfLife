import { classifyExpiry, numericPairForReview } from "./smartExpiry.js";

export function classifyGeminiEvidence(evidenceLines) {
  if (!Array.isArray(evidenceLines) || evidenceLines.length > 100 ||
      evidenceLines.some(line => typeof line !== "string" || line.length > 1000)) {
    throw new Error("AI returned invalid date evidence.");
  }
  const classification = classifyExpiry(evidenceLines.map(text => ({ text, score: 0 })),
    { source: "gemini" });
  const result = numericPairForReview(classification) || classification;
  return { ...result, source: "gemini", reliable: false, status: "review",
    needsConfirmation: true, recognitionMethod: "Gemini image recognition",
    geminiRequests: 1, localOcrOperations: 0 };
}
