"use strict";

const http = require("node:http");
const crypto = require("node:crypto");
const { WebSocketServer, WebSocket } = require("ws");

const PORT = Number(process.env.PORT || 8080);
const MAX_MESSAGE_BYTES = 16 * 1024;
const MAX_CONNECTIONS = 100;
const MAX_MESSAGES_PER_WINDOW = 30;
const RATE_WINDOW_MS = 10_000;

const rooms = new Map();
const clientState = new WeakMap();
let connections = 0;

const server = http.createServer((req, res) => {
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    "Content-Security-Policy":
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    "Referrer-Policy": "no-referrer"
  };

  if (req.url === "/health") {
    res.writeHead(200, headers);
    res.end("ok\n");
    return;
  }

  res.writeHead(404, headers);
  res.end("not found\n");
});

const wss = new WebSocketServer({
  noServer: true,
  maxPayload: MAX_MESSAGE_BYTES,
  perMessageDeflate: false
});

server.on("upgrade", (req, socket, head) => {
  const origin = req.headers.origin;
  const expectedOrigin = process.env.ALLOWED_ORIGIN;

  // В локальной разработке Origin может быть localhost.
  // В production задайте ALLOWED_ORIGIN и используйте HTTPS/WSS через reverse proxy.
  if (expectedOrigin && origin !== expectedOrigin) {
    socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
    socket.destroy();
    return;
  }

  if (connections >= MAX_CONNECTIONS) {
    socket.write("HTTP/1.1 503 Service Unavailable\r\n\r\n");
    socket.destroy();
    return;
  }

  if (req.url !== "/ws") {
    socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit("connection", ws, req);
  });
});

wss.on("connection", (ws) => {
  connections++;

  clientState.set(ws, {
    room: null,
    user: null,
    windowStarted: Date.now(),
    messageCount: 0
  });

  ws.on("message", (raw, isBinary) => {
    if (isBinary) {
      ws.close(1003, "Text frames only");
      return;
    }

    const state = clientState.get(ws);
    if (!state) return;

    const now = Date.now();
    if (now - state.windowStarted >= RATE_WINDOW_MS) {
      state.windowStarted = now;
      state.messageCount = 0;
    }

    state.messageCount++;
    if (state.messageCount > MAX_MESSAGES_PER_WINDOW) {
      ws.close(1008, "Rate limit exceeded");
      return;
    }

    let data;
    try {
      data = JSON.parse(raw.toString("utf8"));
    } catch {
      sendError(ws, "Некорректный формат сообщения");
      return;
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      sendError(ws, "Некорректное сообщение");
      return;
    }

    if (data.type === "join") {
      joinRoom(ws, data);
      return;
    }

    if (data.type === "message") {
      relayMessage(ws, data);
      return;
    }

    sendError(ws, "Неизвестный тип сообщения");
  });

  ws.on("close", () => {
    connections--;
    leaveRoom(ws);
  });

  ws.on("error", () => {
    leaveRoom(ws);
  });
});

function joinRoom(ws, data) {
  const roomName = cleanString(data.room, 40);
  const userName = cleanString(data.user, 32);

  if (!/^[a-zA-Z0-9_-]{3,40}$/.test(roomName || "")) {
    sendError(ws, "ID комнаты: 3–40 символов (латиница, цифры, _ или -)");
    return;
  }

  if (!userName) {
    sendError(ws, "Укажите имя пользователя");
    return;
  }

  leaveRoom(ws);

  const state = clientState.get(ws);
  state.room = roomName;
  state.user = userName;

  if (!rooms.has(roomName)) rooms.set(roomName, new Set());
  rooms.get(roomName).add(ws);

  ws.send(JSON.stringify({
    type: "joined",
    room: roomName,
    user: userName,
    clientId: crypto.randomUUID()
  }));

  broadcast(roomName, {
    type: "system",
    text: `${userName} подключился`,
    time: new Date().toISOString()
  }, ws);
}

function relayMessage(ws, data) {
  const state = clientState.get(ws);
  if (!state?.room || !state.user) {
    sendError(ws, "Сначала подключитесь к комнате");
    return;
  }

  const text = cleanString(data.text, 2000);
  if (!text) {
    sendError(ws, "Пустое сообщение");
    return;
  }

  // Внимание: текст сообщения передаётся серверу открытым текстом.
  // Это демонстрационная ретрансляция, не E2EE.
  broadcast(state.room, {
    type: "message",
    id: crypto.randomUUID(),
    user: state.user,
    text,
    time: new Date().toISOString()
  });
}

function leaveRoom(ws) {
  const state = clientState.get(ws);
  if (!state?.room) return;

  const roomName = state.room;
  const userName = state.user;
  const members = rooms.get(roomName);

  if (members) {
    members.delete(ws);
    if (members.size === 0) rooms.delete(roomName);
  }

  state.room = null;
  state.user = null;

  if (members && userName) {
    broadcast(roomName, {
      type: "system",
      text: `${userName} отключился`,
      time: new Date().toISOString()
    });
  }
}

function broadcast(roomName, message, except) {
  const members = rooms.get(roomName);
  if (!members) return;

  const encoded = JSON.stringify(message);
  for (const client of members) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(encoded);
    }
  }
}

function sendError(ws, message) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: "error", text: message }));
  }
}

function cleanString(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

server.listen(PORT, "0.0.0.0", () => {
  console.log(`NeoChat prototype listening on http://localhost:${PORT}`);
});
