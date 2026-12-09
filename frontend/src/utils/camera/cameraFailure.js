export function cameraFailureMessage(error, secure = true, supported = true) {
  if (!secure) return "Open ShelfLife over HTTPS to use the camera, or enter details manually.";
  if (!supported) return "This browser cannot access a camera. Try another browser or enter details manually.";
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera permission is blocked. Allow access in browser settings, then choose Try Again.";
    case "NotFoundError":
      return "No camera found. Connect a camera or enter details manually.";
    case "NotReadableError":
      return "The camera may be in use. Close other camera apps, then choose Try Again.";
    default:
      return "The camera could not start. Try Again or enter details manually.";
  }
}
