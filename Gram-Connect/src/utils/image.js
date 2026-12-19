import { MAX_IMAGE_BYTES } from './constants.js';

/** Validates an image file. Returns an i18n error key or null. */
export function validateImage(file) {
  if (!file.type.startsWith('image/')) return 'toast.invalidImage';
  if (file.size > MAX_IMAGE_BYTES) return 'toast.imageTooBig';
  return null;
}

/** Reads a file as a data URL (used for previews). */
export function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/** Downscales an image so mock storage (localStorage) stays small. */
export async function compressImage(file, maxSize = 900, quality = 0.8) {
  const src = await readAsDataURL(file);
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}
