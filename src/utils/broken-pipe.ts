interface PipeStream {
  on(event: "error", listener: (error: Error) => void): unknown;
}

/**
 * A reader that closes early (`harnix tasks | head -1`) is a normal end, not a crash: leave quietly with the exit code
 * already set. Any other stream error is still thrown.
 */
export function exitOnBrokenPipe(
  stream: PipeStream,
  exit: (code: number) => void = (code) => process.exit(code),
): void {
  stream.on("error", (error) => {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "EPIPE" && code !== "EOF") throw error;
    exit(typeof process.exitCode === "number" ? process.exitCode : 0);
  });
}
