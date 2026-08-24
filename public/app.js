const messages = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const form = document.querySelector("#chatForm");
const input = document.querySelector("#messageInput");
const sendButton = document.querySelector("#sendButton");
const modelSelect = document.querySelector("#modelSelect");
const historyList = document.querySelector("#historyList");
const sidebar = document.querySelector("#sidebar");
const scrim = document.querySelector("#scrim");
const conversationTitle = document.querySelector(".breadcrumb strong");
let conversation = JSON.parse(localStorage.getItem("algo-conversation") || "[]");
let currentChatId = localStorage.getItem("algo-current-chat") || crypto.randomUUID();
const storedChats = JSON.parse(localStorage.getItem("algo-history") || "[]");
let savedChats = storedChats.map((chat) => (
  typeof chat === "string"
    ? { id: crypto.randomUUID(), title: chat, messages: [{ role: "user", content: chat }] }
    : chat
));
const models = [
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash Lite" },
  { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite" },
  { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite" },
  { id: "gemini-embedding-1", label: "Gemini Embedding 1 (not for chat)", chat: false },
  { id: "gemini-embedding-2", label: "Gemini Embedding 2 (not for chat)", chat: false },
];
const selectedModel = localStorage.getItem("algo-model") || models[0].id;
modelSelect.innerHTML = models.map((model) => `<option value="${model.id}"${model.chat === false ? " disabled" : ""}>${model.label}</option>`).join("");
modelSelect.value = models.some((model) => model.id === selectedModel && model.chat !== false) ? selectedModel : models[0].id;
modelSelect.addEventListener("change", () => localStorage.setItem("algo-model", modelSelect.value));
if (conversation.length && storedChats.some((chat) => typeof chat === "string")) {
  const firstUserMessage = conversation.find((message) => message.role === "user");
  savedChats = [{ id: currentChatId, title: firstUserMessage?.content.slice(0, 42) || "Current conversation", messages: conversation, updatedAt: Date.now() }];
  localStorage.setItem("algo-history", JSON.stringify(savedChats));
}
savedChats = savedChats.filter((chat, index, chats) => chats.findIndex((item) => item.title === chat.title && JSON.stringify(item.messages) === JSON.stringify(chat.messages)) === index);
savedChats = savedChats.filter((chat, index, chats) => chats.findIndex((item) => chat.title === item.title && JSON.stringify(chat.messages) === JSON.stringify(item.messages)) === index);
savedChats = savedChats.filter((chat, index, chats) => {
  const firstQuestion = chat.messages?.find((message) => message.role === "user")?.content;
  const hasFullDuplicate = chat.messages?.length === 1 && firstQuestion && chats.some((item, itemIndex) => itemIndex !== index && item.messages?.length > 1 && item.messages[0]?.content === firstQuestion);
  return !hasFullDuplicate;
});
localStorage.setItem("algo-history", JSON.stringify(savedChats));

lucide.createIcons();

function renderHistory() {
  historyList.innerHTML = savedChats.slice(-30).reverse().map((chat) => `<button class="history-item${chat.id === currentChatId ? " active" : ""}" data-chat-id="${chat.id}">${escapeHtml(chat.title)}</button>`).join("");
  historyList.querySelectorAll("[data-chat-id]").forEach((button) => button.addEventListener("click", () => loadChat(button.dataset.chatId)));
}

function saveCurrentChat() {
  if (!conversation.length) return;
  const firstUserMessage = conversation.find((message) => message.role === "user");
  const title = firstUserMessage?.content.slice(0, 42) || "New conversation";
  const chat = { id: currentChatId, title, messages: conversation, updatedAt: Date.now() };
  savedChats = [...savedChats.filter((item) => item.id !== currentChatId), chat];
  localStorage.setItem("algo-history", JSON.stringify(savedChats));
}

function updateConversationTitle(title) {
  conversationTitle.textContent = title;
  renderHistory();
}

function loadChat(chatId) {
  saveCurrentChat();
  const chat = savedChats.find((item) => item.id === chatId);
  if (!chat) return;
  currentChatId = chat.id;
  conversation = chat.messages || [];
  messages.innerHTML = "";
  welcome.hidden = true;
  conversation.forEach((message) => addMessage(message.role, message.content));
  localStorage.setItem("algo-current-chat", currentChatId);
  localStorage.setItem("algo-conversation", JSON.stringify(conversation));
  updateConversationTitle(chat.title);
  closeMenu();
}

function escapeHtml(text) {
  return text.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));
}

function formatAssistantContent(content) {
  const codeBlocks = [];
  let formatted = escapeHtml(content).replace(/```(?:[\w#+.-]+)?\n?([\s\S]*?)```/g, (_, code) => {
    const token = `__ALGO_CODE_${codeBlocks.length}__`;
    codeBlocks.push(`<pre>${code.trimEnd()}</pre>`);
    return token;
  });

  formatted = formatted.split(/\n{2,}/).map((paragraph) => paragraph.split("\n").map((line) => {
    if (/^### /.test(line)) return `<h3>${line.slice(4)}</h3>`;
    if (/^## /.test(line)) return `<h2>${line.slice(3)}</h2>`;
    if (/^---+$/.test(line.trim())) return "<hr>";
    if (/^[-*] /.test(line)) return `<li>${line.slice(2)}</li>`;
    return line;
  }).join("<br>")).join("<br><br>");

  return formatted
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(/__ALGO_CODE_(\d+)__/g, (_, index) => codeBlocks[index]);
}

function addMessage(role, content, temporary = false) {
  welcome.hidden = true;
  const message = document.createElement("div");
  message.className = `message ${role}${temporary ? " temporary" : ""}`;
  if (role === "user") {
    message.innerHTML = `<div class="message-body">${escapeHtml(content)}</div>`;
  } else {
    message.innerHTML = `<div class="message-avatar">A</div><div class="message-body"><span class="message-label">Algo / DSA instructor</span><div class="assistant-content">${formatAssistantContent(content)}</div></div>`;
  }
  messages.append(message);
  message.scrollIntoView({ behavior: "smooth", block: "end" });
  return message;
}

function resetChat() {
  saveCurrentChat();
  currentChatId = crypto.randomUUID();
  conversation = [];
  messages.innerHTML = "";
  welcome.hidden = false;
  input.value = "";
  input.focus();
  localStorage.removeItem("algo-conversation");
  localStorage.setItem("algo-current-chat", currentChatId);
  updateConversationTitle("New conversation");
  closeMenu();
}

async function sendMessage(event) {
  event.preventDefault();
  const content = input.value.trim();
  if (!content || sendButton.disabled) return;
  conversation.push({ role: "user", content });
  addMessage("user", content);
  input.value = "";
  input.style.height = "auto";
  sendButton.disabled = true;
  const typing = addMessage("assistant", "Thinking", true);
  typing.querySelector(".message-body").innerHTML = `<span class="typing">Thinking</span>`;

  try {
    const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: conversation, model: modelSelect.value }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to reach Algo.");
    typing.remove();
    conversation.push({ role: "assistant", content: data.text });
    addMessage("assistant", data.text);
    saveCurrentChat();
    localStorage.setItem("algo-conversation", JSON.stringify(conversation));
    localStorage.setItem("algo-current-chat", currentChatId);
    updateConversationTitle(savedChats.find((chat) => chat.id === currentChatId)?.title || "New conversation");
  } catch (error) {
    typing.remove();
    addMessage("assistant", `I could not answer that right now. ${error.message}`);
  } finally {
    sendButton.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", sendMessage);
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = `${Math.min(input.scrollHeight, 140)}px`; });
input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); } });
document.querySelectorAll("[data-prompt]").forEach((button) => button.addEventListener("click", () => { input.value = button.dataset.prompt; input.dispatchEvent(new Event("input")); input.focus(); }));
document.querySelector("#newChat").addEventListener("click", resetChat);
document.querySelector("#menuButton").addEventListener("click", () => { sidebar.classList.add("open"); scrim.classList.add("open"); });
scrim.addEventListener("click", closeMenu);
function closeMenu() { sidebar.classList.remove("open"); scrim.classList.remove("open"); }

renderHistory();
if (conversation.length) {
  conversation.forEach((message) => addMessage(message.role, message.content));
  updateConversationTitle(savedChats.find((chat) => chat.id === currentChatId)?.title || conversation.find((message) => message.role === "user")?.content.slice(0, 42) || "Current conversation");
}
