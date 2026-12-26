import sharp from "sharp";
for (const [file, size] of [["public/icon-192.png", 192], ["public/icon-512.png", 512], ["src/app/apple-icon.png", 180], ["src/app/icon.png", 48]])
  await sharp("scripts/icon.svg", { density: 300 }).resize(size).png().toFile(file);
