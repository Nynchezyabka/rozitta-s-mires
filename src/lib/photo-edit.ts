/** Moves the chosen photo to the first place: the first photo is the cover. */
export function makeCover<T>(list: T[], index: number): T[] {
  const chosen = list[index];
  return chosen === undefined || index === 0 ? list : [chosen, ...list.filter((_, i) => i !== index)];
}

/** Turns a photo a quarter clockwise and returns it as a new JPEG data URL. Works for data: URLs and signed storage links. */
export async function rotatePhoto(src: string): Promise<string> {
  const blob = await (await fetch(src)).blob();
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.height;
  canvas.height = bitmap.width;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Не удалось открыть фото");
  context.translate(canvas.width, 0);
  context.rotate(Math.PI / 2);
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}
