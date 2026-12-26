/** fetch for this app's API: returns JSON, or throws with a message fit to show. */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
      headers: body === undefined || form ? undefined : { "Content-Type": "application/json" },
    });
  } catch {
    throw new Error("You're offline. Connect and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "Something went wrong. Try again.");
  return data as T;
}
export const message = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Try again.");

/** Shrinks a photo before upload. Re-encoding also drops its EXIF data, including GPS. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => { throw new Error("That file isn't a photo this browser can read."); });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare that photo."))), "image/jpeg", 0.82));
}
