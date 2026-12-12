import { createServer } from "node:net";
import { describe, expect, it } from "vitest";

import { probePort } from "src/utils/tool-port.js";

describe("probePort", () => {
  it("sees an open local port and a closed one, on loopback only", async () => {
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as { port: number };
    expect(await probePort(port)).toBe(true);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    expect(await probePort(port)).toBe(false);
  });
});
