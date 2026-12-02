"use strict";

const connectForm = document.querySelector("#connect-form");
const messageForm = document.querySelector("#message-form");
const userInput = document.querySelector("#user");
const roomInput = document.querySelector("#room");
const messageInput = document.querySelector("#message");
const sendButton = document.querySelector("#send-button");
const messages = document.querySelector("#messages");
const emptyState = document.querySelector("#empty-state");
const roomTitle = document.querySelector("#room-title");
const connectionLabel = document.querySelector("#connection-label");
const connectionIndicator = document.querySelector("#connection-indicator");

let socket = null;
let connected = false;

connectForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const user = userInput.value.trim();
  const room = roomInput.value.trim();

  if (!user || !room) return;
  if (socket && socket.readyState <= WebSocket.OPEN) socket.close();

  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  socket = new WebSocket(`${protocol}//${location.host}/ws`);

  setConnection("Подключение…", "pending");

  socket.addEventListener("open", () => {
    socket.send(JSON.stringify({ type: "join", user, room }));
  });

  socket.addEventListener("message", (event) => {
    let data;
    try {
      data = JSON.parse(event.data);
    } catch {
      addSystemMessage("Получено некорректное сообщение от сервера");
      return;
    }

    handleServerMessage(data);
  });

  socket.addEventListener("close", () => {
    connected = false;
    updateComposer();
    setConnection("Соединение закрыто", "offline");
  });

  socket.addEventListener("error", () => {
    setConnection("Ошибка соединения", "offline");
  });
});

messageForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();
  if (!connected || !socket || socket.readyState !== WebSocket.OPEN || !text) return;

  socket.send(JSON.stringify({ type: "message", text }));
  messageInput.value = "";
  messageInput.focus();
});

function handleServerMessage(data) {
  if (!data || typeof data !== "object") return;

  if (data.type === "joined") {
    connected = true;
    roomTitle.textContent = `# ${data.room}`;
    setConnection(`Подключено как ${data.user}`, "online");
    updateComposer();
    addSystemMessage(`Вы подключились к комнате «${data.room}»`);
    return;
  }

  if (data.type === "message") {
    addMessage(data);
    return;
  }

  if (data.type === "system") {
    addSystemMessage(data.text);
    return;
  }

  if (data.type === "error") {
    addSystemMessage(data.text || "Ошибка сервера");
  }
}

function addMessage(data) {
  removeEmptyState();

  const item = document.createElement("li");
  item.className = "message-item";

  const card = document.createElement("article");
  card.className = "message-card";

  const header = document.createElement("div");
  header.className = "message-meta";

  const author = document.createElement("strong");
  author.textContent = typeof data.user === "string" ? data.user : "Пользователь";

  const time = document.createElement("time");
  const parsedDate = new Date(data.time);
  time.dateTime = Number.isNaN(parsedDate.getTime()) ? "" : parsedDate.toISOString();
  time.textContent = Number.isNaN(parsedDate.getTime())
    ? ""
    : parsedDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const text = document.createElement("p");
  text.className = "message-text";
  text.textContent = typeof data.text === "string" ? data.text : "";

  header.append(author, time);
  card.append(header, text);
  item.append(card);
  messages.append(item);
  scrollToLatest();
}

function addSystemMessage(text) {
  removeEmptyState();

  const item = document.createElement("li");
  item.className = "system-message";
  item.textContent = String(text || "");
  messages.append(item);
  scrollToLatest();
}

function removeEmptyState() {
  if (emptyState?.isConnected) emptyState.remove();
}

function scrollToLatest() {
  messages.scrollTop = messages.scrollHeight;
}

function setConnection(label, state) {
  connectionLabel.textContent = label;
  connectionIndicator.className = `status-dot ${state}`;
}

function updateComposer() {
  messageInput.disabled = !connected;
  sendButton.disabled = !connected;
  messageInput.placeholder = connected
    ? "Напишите сообщение…"
    : "Сначала подключитесь к комнате…";
}
