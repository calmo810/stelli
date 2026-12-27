/** Long side of a stored portfolio photo: sharp full screen, a fraction of a camera original. */
export const PORTFOLIO_EDGE = 2000;
/** The round portrait is never shown large. */
export const PORTRAIT_EDGE = 1000;

/**
 * A lighter JPEG of a picked photo, resized in the browser before it uploads.
 * Hands back the original when the browser cannot read it, or when the copy
 * would not be smaller.
 */
export async function shrinkImage(file, edge) {
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    // JPEG has no transparency, and see-through pixels would turn black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  } finally {
    bitmap?.close();
  }
}
