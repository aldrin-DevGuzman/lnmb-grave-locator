import { del, get, put } from "@vercel/blob";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024; // Vercel caps request bodies at 4.5 MB

/** Reads the type from the file's own bytes; the browser's claim isn't trusted. */
export function sniffImage(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

const hasBlobStore = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const localPath = (name: string) => `.data/uploads/${name.replace(/[^a-z0-9-]/gi, "_")}`;

export async function savePhoto(name: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
  if (hasBlobStore()) {
    await put(name, new Blob([bytes]), { access: "private", contentType });
    return;
  }
  if (process.env.VERCEL) throw new Error("No Blob store is connected");
  await mkdir(".data/uploads", { recursive: true });
  await writeFile(localPath(name), bytes);
}

export async function openPhoto(name: string): Promise<BodyInit | null> {
  if (hasBlobStore()) {
    const result = await get(name, { access: "private" });
    return result?.statusCode === 200 ? result.stream : null;
  }
  return readFile(localPath(name)).then((b) => new Uint8Array(b), () => null);
}

export async function removePhoto(name: string) {
  if (hasBlobStore()) await del(name);
  else await rm(localPath(name), { force: true });
}
