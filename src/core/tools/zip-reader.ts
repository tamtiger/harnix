import { inflateRawSync } from "node:zlib";

export class ZipError extends Error {}

export interface ZipLimits {
  maxEntries: number;
  /** Largest size one entry may inflate to. */
  maxEntryBytes: number;
  /** Largest total of every entry that is actually read. */
  maxTotalBytes: number;
}

export const DEFAULT_ZIP_LIMITS: ZipLimits = {
  maxEntries: 5000,
  maxEntryBytes: 20 * 1024 * 1024,
  maxTotalBytes: 50 * 1024 * 1024,
};

interface Entry {
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  offset: number;
}

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

/** A zip held in memory: lists its entries and reads one at a time under size limits; no file is ever extracted to disk. */
export class ZipArchive {
  private readonly entries = new Map<string, Entry>();
  private total = 0;

  constructor(
    private readonly buffer: Buffer,
    private readonly limits: ZipLimits = DEFAULT_ZIP_LIMITS,
  ) {
    this.readDirectory();
  }

  names(): string[] {
    return [...this.entries.keys()];
  }

  has(name: string): boolean {
    return this.entries.has(name);
  }

  /** The inflated content of one entry; refuses an entry or a running total over the limits (zip bomb). */
  read(name: string): Buffer {
    const entry = this.entries.get(name);
    if (entry === undefined) throw new ZipError(`The archive has no entry ${name}.`);
    if (entry.size > this.limits.maxEntryBytes) throw new ZipError(`Entry ${name} is larger than the allowed size.`);
    if (this.total + entry.size > this.limits.maxTotalBytes)
      throw new ZipError("The archive is larger than the allowed total size.");
    if (this.buffer.readUInt32LE(entry.offset) !== LOCAL) throw new ZipError("The archive is damaged (local header).");
    const start =
      entry.offset + 30 + this.buffer.readUInt16LE(entry.offset + 26) + this.buffer.readUInt16LE(entry.offset + 28);
    const raw = this.buffer.subarray(start, start + entry.compressedSize);
    let data: Buffer;
    if (entry.method === 0) data = Buffer.from(raw);
    else if (entry.method === 8) {
      try {
        data = inflateRawSync(raw, { maxOutputLength: this.limits.maxEntryBytes });
      } catch {
        throw new ZipError(`Entry ${name} is damaged or inflates past the allowed size.`);
      }
    } else throw new ZipError(`Entry ${name} uses an unsupported compression method.`);
    this.total += data.length;
    if (this.total > this.limits.maxTotalBytes)
      throw new ZipError("The archive is larger than the allowed total size.");
    return data;
  }

  private readDirectory(): void {
    const { buffer } = this;
    let eocd = -1;
    for (let at = buffer.length - 22; at >= Math.max(0, buffer.length - 22 - 65535); at -= 1) {
      if (buffer.readUInt32LE(at) === EOCD) {
        eocd = at;
        break;
      }
    }
    if (eocd < 0) throw new ZipError("This is not a zip archive.");
    const count = buffer.readUInt16LE(eocd + 10);
    let at = buffer.readUInt32LE(eocd + 16);
    if (count === 0xffff || at === 0xffffffff) throw new ZipError("Zip64 archives are not supported.");
    if (count > this.limits.maxEntries) throw new ZipError("The archive has more entries than allowed.");
    for (let index = 0; index < count; index += 1) {
      if (at + 46 > buffer.length || buffer.readUInt32LE(at) !== CENTRAL)
        throw new ZipError("The archive is damaged (central directory).");
      const nameLength = buffer.readUInt16LE(at + 28);
      const name = buffer.toString("utf8", at + 46, at + 46 + nameLength);
      if (name.startsWith("/") || name.includes("\\") || name.split("/").includes(".."))
        throw new ZipError("The archive has an unsafe entry name.");
      this.entries.set(name, {
        name,
        method: buffer.readUInt16LE(at + 10),
        compressedSize: buffer.readUInt32LE(at + 20),
        size: buffer.readUInt32LE(at + 24),
        offset: buffer.readUInt32LE(at + 42),
      });
      at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
    }
  }
}
