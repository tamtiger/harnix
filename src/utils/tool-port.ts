import { createConnection } from "node:net";

/** Both loopback addresses: a server told to listen on `localhost` may bind only the IPv6 one (Vite does). */
const LOOPBACK = ["127.0.0.1", "::1"] as const;

function accepts(port: number, timeoutMs: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host });
    const finish = (open: boolean): void => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(timeoutMs, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

/** Whether something accepts a TCP connection on this port of the local machine; never any other host. */
export async function probePort(port: number, timeoutMs = 400, hosts: readonly string[] = LOOPBACK): Promise<boolean> {
  return (await Promise.all(hosts.map((host) => accepts(port, timeoutMs, host)))).includes(true);
}
