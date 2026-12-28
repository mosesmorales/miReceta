const MAX_SIDE = 2000;
/** The API accepts 4 MB, and Vercel rejects the whole request above 4.5 MB. */
const MAX_BYTES = 4 * 1024 * 1024;
const QUALITIES = [0.85, 0.7, 0.5];

/** The browser cannot open the file as a photo. */
export class UnreadablePhotoError extends Error {}

/** Size of a photo whose longest side fits the limit. It never makes a photo bigger. */
export function fitInside(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Step 1 of the path of a photo (docs/PLAN.md, section 9): a JPEG of up to 2000 px and 4 MB. */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  // It also turns the photo the way the camera was held.
  const photo = await createImageBitmap(file).catch(() => {
    throw new UnreadablePhotoError();
  });

  try {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, fitInside(photo.width, photo.height));
    const context = canvas.getContext('2d');
    if (!context) {
      throw new UnreadablePhotoError();
    }
    // JPEG has no transparency, and without this the empty parts come out black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);

    for (const quality of QUALITIES) {
      const jpeg = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality),
      );
      if (jpeg && jpeg.size <= MAX_BYTES) {
        return jpeg;
      }
    }
    throw new UnreadablePhotoError();
  } finally {
    photo.close();
  }
}
