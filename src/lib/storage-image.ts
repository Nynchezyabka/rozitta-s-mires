/** Storage copy only: recognition retains its higher-resolution input. */
export async function storageImage(source: string): Promise<string> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Не удалось сжать фото")); image.src = source; });
  const canvas = document.createElement("canvas");
  let size = 1000;
  let result = source;
  for (let attempt = 0; attempt < 5; attempt++) {
    const scale = Math.min(1, size / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Не удалось сжать фото");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL("image/jpeg", 0.7 - attempt * 0.07);
    if (result.length * 0.75 <= 100 * 1024) return result;
    size = Math.round(size * 0.8);
  }
  return result;
}