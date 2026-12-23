const MAX_FILE_BYTES = 12 * 1024 * 1024;
const OUTPUT_SIZE = 512;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be opened. Try a JPG, PNG or WebP file.'));
    image.src = url;
  });
}

/**
 * Crops an uploaded image to a square portrait and compresses it so many
 * photos can be kept in local storage.
 */
export async function fileToPortrait(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That image is larger than 12 MB. Please choose a smaller one.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error('That image looks empty. Please choose another one.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser cannot prepare this image.');

    context.fillStyle = '#efe7d8';
    context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const scale = Math.max(OUTPUT_SIZE / image.naturalWidth, OUTPUT_SIZE / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.drawImage(
      image,
      (OUTPUT_SIZE - drawWidth) / 2,
      (OUTPUT_SIZE - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );

    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
