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

        for (let attempt = 0; attempt < 5; attempt++) {
          const scale = currentWidth / img.width;
          const targetWidth = Math.max(48, Math.round(img.width * scale));
          const targetHeight = Math.max(48, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result));
            return;
          }

          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          dataUrl = canvas.toDataURL('image/jpeg', currentQuality);
          if (dataUrl.length <= maxChars) {
            resolve(dataUrl);
            return;
          }
          currentQuality = Math.max(0.42, currentQuality - 0.1);
          currentWidth = Math.max(120, Math.round(currentWidth * 0.75));
        }

        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
