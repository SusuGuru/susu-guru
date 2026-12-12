import sharp from "sharp";
for (const size of [180, 192, 512]) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#282924"/><g fill="none" stroke="#e1c590"><circle cx="256" cy="256" r="177" stroke-width="3"/><path stroke-width="17" d="M323 171 C284 103 163 143 196 213 C216 250 323 242 319 315 C316 384 209 387 178 330"/><path stroke-width="5" d="M348 222 A94 94 0 1 0 340 316 L340 267 H280"/></g><path fill="#fff7de" d="M256 57L264 87 294 95 264 103 256 133 248 103 218 95 248 87Z"/></svg>';
  await sharp(Buffer.from(svg))
    .resize(size)
    .png()
    .toFile("public/icon-" + size + ".png");
}
