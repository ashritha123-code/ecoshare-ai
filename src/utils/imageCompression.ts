/**
 * Compresses and resizes an image File client-side using an HTML5 Canvas so it
 * fits safely inside a Cloud Firestore document (< 200 KB Base64 data URL)
 * without requiring Firebase Storage (Spark plan friendly).
 */
export async function compressImageToBase64(
  file: File,
  maxWidth = 600,
  initialQuality = 0.7,
  maxBytes = 195 * 1024
): Promise<string> {
  if (typeof window === 'undefined') {
    throw new Error('Image compression can only run in the browser.');
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const renderAt = (targetMaxWidth: number, quality: number): string => {
    const scale = image.width > targetMaxWidth ? targetMaxWidth / image.width : 1;
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize HTML5 Canvas context.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    return canvas.toDataURL('image/jpeg', quality);
  };

  let quality = initialQuality;
  let widthLimit = maxWidth;
  let dataUrl = renderAt(widthLimit, quality);

  // Step down JPEG quality if still >= 200 KB
  while (dataUrl.length > maxBytes && quality > 0.3) {
    quality = Math.max(0.3, Number((quality - 0.1).toFixed(2)));
    dataUrl = renderAt(widthLimit, quality);
  }

  // Step down dimensions if still >= 200 KB
  while (dataUrl.length > maxBytes && widthLimit > 280) {
    widthLimit = Math.round(widthLimit * 0.75);
    dataUrl = renderAt(widthLimit, quality);
  }

  if (dataUrl.length > maxBytes) {
    throw new Error('Compressed image still exceeds 200 KB. Please pick a smaller image.');
  }

  return dataUrl;
}
