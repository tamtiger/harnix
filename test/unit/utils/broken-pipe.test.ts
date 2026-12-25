import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";

import { exitOnBrokenPipe } from "src/utils/broken-pipe.js";

const originalExitCode = process.exitCode;
afterEach(() => {
  process.exitCode = originalExitCode;
});

const failure = (code: string): Error => Object.assign(new Error(code), { code });

describe("exitOnBrokenPipe", () => {
  it("leaves quietly with the exit code already set when the reader closed the pipe", () => {
    const stream = new EventEmitter();
    const exit = vi.fn();
    exitOnBrokenPipe(stream, exit);
    process.exitCode = 3;
    stream.emit("error", failure("EPIPE"));
    process.exitCode = undefined;
    stream.emit("error", failure("EOF"));
    expect(exit.mock.calls).toEqual([[3], [0]]);
  });

  it("does not hide another stream error", () => {
    const stream = new EventEmitter();
    exitOnBrokenPipe(stream, vi.fn());
    expect(() => stream.emit("error", failure("EIO"))).toThrow("EIO");
  });
});
