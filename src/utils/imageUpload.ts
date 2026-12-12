export function compressImageFileToDataUrl(
  file: File,
  maxWidth = 600,
  quality = 0.78,
  maxChars = 320000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let currentWidth = img.width > maxWidth ? maxWidth : img.width;
        let currentQuality = quality;
        let dataUrl = '';

        for (let attempt = 0; attempt < 12; attempt++) {
          const scale = currentWidth / img.width;
          const targetWidth = Math.max(32, Math.round(img.width * scale));
          const targetHeight = Math.max(32, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            const raw = String(reader.result);
            if (raw.length <= maxChars) {
              resolve(raw);
            } else {
              reject(new Error('Image exceeds maximum allowed size'));
            }
            return;
          }

          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
          if (dataUrl.length <= maxChars) {
            resolve(dataUrl);
            return;
          }
          currentQuality = Math.max(0.25, currentQuality - 0.1);
          currentWidth = Math.max(32, Math.round(currentWidth * 0.68));
        }

        if (dataUrl.length <= maxChars) {
          resolve(dataUrl);
        } else {
          reject(new Error('Image exceeds maximum allowed size'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
