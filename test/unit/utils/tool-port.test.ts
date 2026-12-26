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

  it("sees a server that listens on the IPv6 loopback only, as Vite does for localhost", async (test) => {
    const server = createServer();
    const listening = await new Promise<boolean>((resolve) => {
      server.once("error", () => resolve(false));
      server.listen(0, "::1", () => resolve(true));
    });
    if (!listening) return test.skip();
    const { port } = server.address() as { port: number };
    expect(await probePort(port)).toBe(true);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    expect(await probePort(port)).toBe(false);
  });

  it("still answers when an address family is unavailable", async () => {
    expect(await probePort(1, 200, ["256.0.0.1", "127.0.0.1"])).toBe(false);
  });
});
