const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;

export const MAX_AVATAR_DATA_URL_LENGTH = 150000;
export const COMPACT_AVATAR_DATA_URL_LENGTH = 1950;

/**
 * Validates that the selected file is a supported image within size bounds.
 */
export function validateAvatarFile(file) {
  if (!file) {
    return "Please choose an image file.";
  }
  const hasImageMime = typeof file.type === "string" && file.type.startsWith("image/");
  const hasImageExt = typeof file.name === "string" && ALLOWED_EXTENSIONS.test(file.name);
  if (!hasImageMime && !hasImageExt) {
    return "Please select a valid image file (PNG, JPG, WebP, or GIF).";
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return "Please choose an image smaller than 5 MB.";
  }
  return null;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read the selected image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode the selected image."));
    img.src = src;
  });
}

function renderSquareDataUrl(image, size, quality) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas image processing is not available in this browser.");
  }

  const side = Math.min(image.naturalWidth || image.width, image.naturalHeight || image.height);
  const sx = Math.max(0, Math.floor(((image.naturalWidth || image.width) - side) / 2));
  const sy = Math.max(0, Math.floor(((image.naturalHeight || image.height) - side) / 2));

  // Fill background with white so transparent PNGs render cleanly as JPEG/WebP
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);

  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) {
    return webp;
  }
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Center-crops and compresses an image file into:
 * - `primaryDataUrl`: crisp 224x224 avatar (~10-35 KB) for standard Firestore storage
 * - `compactDataUrl`: fallback <= 1950 chars for legacy 2048-char Firestore rules
 */
export async function processAvatarFile(file) {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(rawDataUrl);

  let primaryDataUrl = renderSquareDataUrl(image, 224, 0.82);
  if (primaryDataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) {
    primaryDataUrl = renderSquareDataUrl(image, 160, 0.72);
  }
  if (primaryDataUrl.length > MAX_AVATAR_DATA_URL_LENGTH) {
    primaryDataUrl = renderSquareDataUrl(image, 128, 0.65);
  }

  // Build a compact fallback under 2048 chars in case deployed Firestore rules
  // still enforce the legacy photoURL length cap.
  let compactDataUrl = "";
  const compactAttempts = [
    [64, 0.55],
    [56, 0.5],
    [48, 0.45],
    [40, 0.4],
    [32, 0.35],
  ];
  for (const [size, quality] of compactAttempts) {
    const candidate = renderSquareDataUrl(image, size, quality);
    if (candidate.length <= COMPACT_AVATAR_DATA_URL_LENGTH) {
      compactDataUrl = candidate;
      break;
    }
  }

  return {
    primaryDataUrl,
    compactDataUrl: compactDataUrl || primaryDataUrl,
  };
}
