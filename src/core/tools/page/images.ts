import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { relative } from "node:path";

import { escapeHtml } from "src/core/tools/page/markdown.js";
import { resolveInsideCwd } from "src/core/tools/safety.js";
import { ToolUsageError } from "src/core/tools/types.js";

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_IMAGES = 6;
const USAGE = "harnix tool review-page --image <file.png> [--image <file.png>]";

export type PictureType = "image/png" | "image/jpeg" | "image/webp";

const starts = (bytes: Buffer, signature: readonly number[], at = 0): boolean =>
  signature.every((value, index) => bytes[at + index] === value);

/** Told by content: the name of a file says nothing about what a browser would do with it. */
function pictureType(bytes: Buffer): PictureType | undefined {
  if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (starts(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return undefined;
}

export const pictureSource = (type: PictureType, bytes: Buffer): string =>
  `data:${type};base64,${bytes.toString("base64")}`;

/** Reads a file below the working directory; `type` is undefined when it is not a picture a page can embed. */
export function readPicture(
  cwd: string,
  file: string,
  usage: string,
): { path: string; bytes: Buffer; type: PictureType | undefined } {
  const path = resolveInsideCwd(cwd, file);
  let bytes: Buffer;
  try {
    const stats = statSync(path);
    if (!stats.isFile()) throw new Error("not a file");
    if (stats.size > MAX_IMAGE_BYTES)
      throw new ToolUsageError(`${file} is larger than 3 MiB.`, "save a smaller picture");
    bytes = readFileSync(path);
  } catch (error: unknown) {
    if (error instanceof ToolUsageError) throw error;
    throw new ToolUsageError(`File not found: ${file}.`, usage);
  }
  return { path, bytes, type: pictureType(bytes) };
}

export interface ReviewImage {
  id: string;
  /** Path below the working directory: what the copied comment names. */
  name: string;
  source: string;
  /** Changes with the content, so a pin of an older screenshot is not drawn on the new one. */
  mark: string;
}

export function readReviewImages(cwd: string, files: readonly string[]): ReviewImage[] {
  const images = new Map<string, ReviewImage>();
  let total = 0;
  for (const file of files) {
    const { path, bytes, type } = readPicture(cwd, file, USAGE);
    if (type === undefined)
      throw new ToolUsageError(`${file} is not a PNG, JPEG or WebP picture.`, "save it again as .png, .jpg or .webp");
    const name = relative(cwd, path).replaceAll("\\", "/");
    if (images.has(name)) continue;
    if (images.size === MAX_IMAGES)
      throw new ToolUsageError(`review-page shows at most ${MAX_IMAGES} pictures.`, "leave some out");
    total += bytes.length;
    if (total > MAX_IMAGE_BYTES)
      throw new ToolUsageError("The pictures are larger than 3 MiB together.", "leave some out or save smaller ones");
    images.set(name, {
      id: `i-${images.size + 1}`,
      name,
      source: pictureSource(type, bytes),
      mark: createHash("sha256").update(bytes).digest("hex").slice(0, 12),
    });
  }
  return [...images.values()];
}

export function imagesHtml(images: readonly ReviewImage[]): string {
  const figures = images.map((image) => {
    const name = escapeHtml(image.name);
    return `<figure class="shot" id="${image.id}"><figcaption><code>${name}</code> <button type="button" data-ref="${name}">Góp ý cả ảnh</button></figcaption>
<div class="frame" data-image="${name}" data-mark="${image.mark}" tabindex="0" role="group" aria-label="${name}: bấm vào chỗ cần góp ý, hoặc dùng phím mũi tên rồi Enter"><img src="${image.source}" alt="${name}"></div></figure>`;
  });
  return `<p class="soft">Bấm vào chỗ cần góp ý trên ảnh để đặt ghim. Bằng bàn phím: chọn ảnh, dùng phím mũi tên rồi Enter. Chữ trong ảnh không được che, nên xem lại ảnh trước khi gửi trang này cho người khác.</p>
${figures.join("\n")}`;
}
