/// <reference types="node" />
import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo, Socket } from "node:net";

const FAVORITES_PATH = "/users/user-1/favorites";

interface Request {
  r: number;
  a: string;
  b: { p: string; d?: unknown; h?: string };
}

/**
 * A local server for the real SDK. It speaks the part of the Realtime Database
 * protocol that the favorites of user-1 need.
 */
export async function startDatabaseServer(...nannyIds: string[]) {
  const favorites = new Set(nannyIds);
  const sockets = new Set<Socket>();
  let held: (() => void)[] | undefined;
  let areWritesDenied = false;
  let http: Server;
  let port = 0;

  function answer(socket: Socket, { r, a, b }: Request) {
    const reply = (s: string) => send(socket, "d", { r, b: { s, d: "" } });
    const report = () =>
      send(socket, "d", {
        a: "d",
        b: {
          p: FAVORITES_PATH.slice(1),
          d: Object.fromEntries([...favorites].map((id) => [id, true])),
        },
      });

    if (a === "q") report();
    if (a === "p") {
      if (areWritesDenied) return reply("permission_denied");
      const nannyId = b.p.slice(FAVORITES_PATH.length + 1);
      // A transaction sends the hash of the value that it expects.
      if (b.h !== undefined && b.h !== hashOf(favorites.has(nannyId))) {
        return reply("datastale");
      }
      if (b.d === true) favorites.add(nannyId);
      else favorites.delete(nannyId);
      report();
    }
    reply("ok");
  }

  function accept(socket: Socket, key: string) {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    const digest = createHash("sha1")
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n" +
        `Connection: Upgrade\r\nSec-WebSocket-Accept: ${digest}\r\n\r\n`,
    );
    const host = `127.0.0.1:${port}`;
    send(socket, "c", {
      t: "h",
      d: { ts: Date.now(), v: "5", h: host, s: "" },
    });
    readMessages(socket, (text) => {
      const message = JSON.parse(text);
      if (message.t !== "d") return;
      const respond = () => answer(socket, message.d);
      if (held) held.push(respond);
      else respond();
    });
  }

  async function start() {
    http = createServer();
    http.on("upgrade", (request, socket) =>
      accept(socket as Socket, request.headers["sec-websocket-key"]!),
    );
    await new Promise<void>((resolve) =>
      http.listen(port, "127.0.0.1", resolve),
    );
    port = (http.address() as AddressInfo).port;
  }

  await start();

  return {
    /** The stored favorites. A test changes them like another device. */
    favorites,
    url: `http://127.0.0.1:${port}?ns=test`,
    start,
    denyWrites() {
      areWritesDenied = true;
    },
    /** Loses the connections, and the requests that wait for an answer. */
    async stop() {
      held = undefined;
      const closed = new Promise((resolve) => http.close(resolve));
      sockets.forEach((socket) => socket.destroy());
      await closed;
    },
    /** Keeps the connections, but leaves the requests waiting. */
    hold() {
      held = [];
    },
    /** Answers the waiting requests. */
    release() {
      const waiting = held ?? [];
      held = undefined;
      waiting.forEach((respond) => respond());
    },
    heldRequests: () => held?.length ?? 0,
  };
}

/** The SDK's hash of a stored `true` or of a missing value. */
function hashOf(isFavorite: boolean) {
  return isFavorite
    ? createHash("sha1").update("boolean:true").digest("base64")
    : "";
}

function send(socket: Socket, type: "c" | "d", data: object) {
  const body = Buffer.from(JSON.stringify({ t: type, d: data }));
  const header = Buffer.from([0x81, 126, body.length >> 8, body.length & 255]);
  if (body.length < 126) header[1] = body.length;
  socket.write(
    Buffer.concat([header.subarray(0, header[1] === 126 ? 4 : 2), body]),
  );
}

/** Reads the text frames of a client; they are masked and below 64 KB. */
function readMessages(socket: Socket, onMessage: (text: string) => void) {
  let buffer = Buffer.alloc(0);
  socket.on("data", (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const isLong = (buffer[1]! & 127) === 126;
      const start = isLong ? 8 : 6;
      if (buffer.length < start) return;
      const length = isLong ? buffer.readUInt16BE(2) : buffer[1]! & 127;
      if (buffer.length < start + length) return;
      const mask = buffer.subarray(start - 4, start);
      const body = buffer
        .subarray(start, start + length)
        .map((byte, index) => byte ^ mask[index % 4]!);
      const isText = (buffer[0]! & 15) === 1;
      buffer = buffer.subarray(start + length);
      if (isText) onMessage(Buffer.from(body).toString());
    }
  });
}
