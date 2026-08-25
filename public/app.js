const messages = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const form = document.querySelector("#chatForm");
const input = document.querySelector("#messageInput");
const sendButton = document.querySelector("#sendButton");
const modelSelect = document.querySelector("#modelSelect");
const sidebar = document.querySelector("#sidebar");
const scrim = document.querySelector("#scrim");
const conversationTitle = document.querySelector(".breadcrumb strong");
const apiKeyInput = document.querySelector("#apiKeyInput");
const apiKeyField = document.querySelector("#apiKeyField");
const localKeyNote = document.querySelector("#localKeyNote");
const profileButton = document.querySelector("#profileButton");
const profileModal = document.querySelector("#profileModal");
const authForm = document.querySelector("#authForm");
const authNameLabel = document.querySelector("#authNameLabel");
const authName = document.querySelector("#authName");
const authEmail = document.querySelector("#authEmail");
const authPassword = document.querySelector("#authPassword");
const confirmPasswordLabel = document.querySelector("#confirmPasswordLabel");
const authError = document.querySelector("#authError");
const authTitle = document.querySelector("#authTitle");
const authCopy = document.querySelector("#authCopy");
const authSubmit = document.querySelector("#authSubmit");
const authSwitch = document.querySelector("#authSwitch");
const logoutButton = document.querySelector("#logoutButton");
let isSignUp = false;
const loggedInUser = JSON.parse(localStorage.getItem("algo-user") || "null");
const notesKey = loggedInUser ? `algo-notes-${loggedInUser.email}` : null;
let conversation = loggedInUser ? JSON.parse(localStorage.getItem(`${notesKey}-conversation`) || "[]") : [];
let currentChatId = loggedInUser ? localStorage.getItem(`${notesKey}-current-chat`) || crypto.randomUUID() : crypto.randomUUID();
const storedChats = loggedInUser ? JSON.parse(localStorage.getItem(notesKey) || "[]") : [];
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
savedChats = savedChats.filter((chat, index, chats) => chats.findIndex((item) => item.title === chat.title && JSON.stringify(item.messages) === JSON.stringify(chat.messages)) === index);
savedChats = savedChats.filter((chat, index, chats) => chats.findIndex((item) => chat.title === item.title && JSON.stringify(chat.messages) === JSON.stringify(item.messages)) === index);
savedChats = savedChats.filter((chat, index, chats) => {
  const firstQuestion = chat.messages?.find((message) => message.role === "user")?.content;
  const hasFullDuplicate = chat.messages?.length === 1 && firstQuestion && chats.some((item, itemIndex) => itemIndex !== index && item.messages?.length > 1 && item.messages[0]?.content === firstQuestion);
  return !hasFullDuplicate;
});
if (notesKey) localStorage.setItem(notesKey, JSON.stringify(savedChats));

lucide.createIcons();

function renderHistory() {}

function saveCurrentChat() {
  if (!conversation.length) return;
  const firstUserMessage = conversation.find((message) => message.role === "user");
  const title = firstUserMessage?.content.slice(0, 42) || "New conversation";
  const chat = { id: currentChatId, title, messages: conversation, updatedAt: Date.now() };
  savedChats = [...savedChats.filter((item) => item.id !== currentChatId), chat];
  if (notesKey) localStorage.setItem(notesKey, JSON.stringify(savedChats));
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
  if (notesKey) { localStorage.setItem(`${notesKey}-current-chat`, currentChatId); localStorage.setItem(`${notesKey}-conversation`, JSON.stringify(conversation)); }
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
  if (notesKey) { localStorage.removeItem(`${notesKey}-conversation`); localStorage.setItem(`${notesKey}-current-chat`, currentChatId); }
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
    const requestBody = { messages: conversation, model: modelSelect.value };
    if (!isLocalhost() && apiKeyInput.value.trim()) requestBody.apiKey = apiKeyInput.value.trim();
    const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(requestBody) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to reach Algo.");
    typing.remove();
    conversation.push({ role: "assistant", content: data.text });
    addMessage("assistant", data.text);
    saveCurrentChat();
    if (notesKey) { localStorage.setItem(`${notesKey}-conversation`, JSON.stringify(conversation)); localStorage.setItem(`${notesKey}-current-chat`, currentChatId); }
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

function isLocalhost() {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

function updateAuthUi() {
  const user = JSON.parse(localStorage.getItem("algo-user") || "null");
  const profileName = document.querySelector("#profileName");
  const profileStatus = document.querySelector("#profileStatus");
  const profileAvatar = document.querySelector("#profileAvatar");
  profileName.textContent = user?.name || "Guest";
  profileStatus.textContent = user ? user.email : "Log in to save your workspace";
  profileAvatar.textContent = user ? user.name.slice(0, 2).toUpperCase() : "?";
  authForm.hidden = Boolean(user);
  authSwitch.hidden = Boolean(user);
  logoutButton.hidden = !user;
  authTitle.textContent = user ? "Your profile" : (isSignUp ? "Create your account" : "Welcome back");
  authCopy.textContent = user ? `Signed in as ${user.email}.` : "Log in to keep your DSA conversations connected to your workspace.";
  authNameLabel.hidden = !isSignUp || Boolean(user);
  confirmPasswordLabel.hidden = !isSignUp || Boolean(user);
  authSubmit.textContent = isSignUp ? "Sign up" : "Log in";
}

function openProfile() { updateAuthUi(); profileModal.hidden = false; profileModal.classList.add("open"); }
function closeProfile() { profileModal.classList.remove("open"); profileModal.hidden = true; }

apiKeyInput.value = localStorage.getItem("algo-gemini-key") || "";
apiKeyInput.addEventListener("input", () => localStorage.setItem("algo-gemini-key", apiKeyInput.value));
if (isLocalhost()) { apiKeyField.classList.add("local"); localKeyNote.textContent = "server key used on localhost"; apiKeyInput.placeholder = "Optional local override"; }
profileButton.addEventListener("click", openProfile);
document.querySelector("#closeProfile").addEventListener("click", closeProfile);
profileModal.addEventListener("click", (event) => { if (event.target === profileModal) closeProfile(); });
authSwitch.addEventListener("click", () => { isSignUp = !isSignUp; authError.textContent = ""; updateAuthUi(); });
authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const users = JSON.parse(localStorage.getItem("algo-users") || "[]");
  const email = authEmail.value.trim().toLowerCase();
  const password = authPassword.value;
  const confirmPassword = document.querySelector("#confirmPassword").value;
  const existing = users.find((user) => user.email === email);
  if (isSignUp) {
    if (!authName.value.trim()) { authError.textContent = "Enter your name."; return; }
    if (password !== confirmPassword) { authError.textContent = "Passwords do not match."; return; }
    if (existing) { authError.textContent = "An account with this email already exists."; return; }
    const user = { name: authName.value.trim(), email, password };
    localStorage.setItem("algo-users", JSON.stringify([...users, user]));
    localStorage.setItem("algo-user", JSON.stringify(user));
  } else {
    if (!existing || existing.password !== password) { authError.textContent = "Invalid email or password."; return; }
    localStorage.setItem("algo-user", JSON.stringify(existing));
  }
  authForm.reset(); authError.textContent = ""; closeProfile(); window.location.reload();
});
logoutButton.addEventListener("click", () => { localStorage.removeItem("algo-user"); window.location.reload(); });
window.addEventListener("beforeunload", () => { if (!loggedInUser) { conversation = []; savedChats = []; } });
updateAuthUi();
const requestedChatId = new URLSearchParams(window.location.search).get("chat");
if (requestedChatId && loggedInUser) loadChat(requestedChatId);
if (conversation.length) {
  conversation.forEach((message) => addMessage(message.role, message.content));
  updateConversationTitle(savedChats.find((chat) => chat.id === currentChatId)?.title || conversation.find((message) => message.role === "user")?.content.slice(0, 42) || "Current conversation");
}
