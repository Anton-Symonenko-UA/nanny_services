/// <reference types="node" />
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

/**
 * A local server for the REST requests of the Realtime Database. Like the
 * rules, it only creates appointments and never changes them.
 */
export async function startAppointmentsServer() {
  const appointments = new Map<string, unknown>();
  let mode: "answer" | "deny" | "break" | "loseAnswers" | "hold" = "answer";
  const held: (() => void)[] = [];

  function store(id: string, body: string, response: ServerResponse) {
    const isDenied = mode === "deny" || appointments.has(id);
    if (!isDenied && mode !== "break") appointments.set(id, JSON.parse(body));
    if (mode === "loseAnswers") return;
    const status = isDenied ? 401 : mode === "break" ? 503 : 200;
    response.writeHead(status).end("{}");
  }

  const http = createServer((request, response) => {
    const url = new URL(request.url!, "http://localhost");
    const id = /^\/appointments\/([^/]+)\.json$/.exec(url.pathname)?.[1];
    // The SDK also tries to connect here.
    if (!id || request.method !== "PUT" || url.searchParams.get("ns") !== "t") {
      response.writeHead(404).end();
      return;
    }
    let body = "";
    request.on("data", (chunk: Buffer) => (body += chunk.toString()));
    request.on("end", () => {
      if (mode === "hold") held.push(() => store(id, body, response));
      else store(id, body, response);
    });
  });
  await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
  const { port } = http.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${port}?ns=t`,
    /** The stored records, in the order of their creation. */
    records: () => [...appointments.values()],
    setMode(newMode: typeof mode) {
      mode = newMode;
    },
    /** Handles the held requests in the current mode. */
    release() {
      held.splice(0).forEach((respond) => respond());
    },
    async stop() {
      const closed = new Promise((resolve) => http.close(resolve));
      http.closeAllConnections();
      await closed;
    },
  };
}
