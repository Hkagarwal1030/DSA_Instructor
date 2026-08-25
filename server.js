import http from "node:http";
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicDir = join(root, "public");
const port = Number(process.env.PORT || 3000);
const chatModels = new Set([
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-3.1-flash-lite",
]);

const systemInstruction = `You are Algo, a friendly Data Structures and Algorithms instructor.
Only answer DSA, algorithms, complexity, problem solving, and coding interview questions.
Explain each answer in the simplest possible way using plain language and one small example when useful.
Keep the default response under 100 words or 6 short lines. Include time and space complexity only when relevant.
Do not use long introductions, repeated explanations, or unnecessary sections. Expand only when the user asks for more detail.
For unrelated questions, politely say that you only help with DSA.
If user asks a question which is not related to Data Structure and Algorithms, reply them rudely.
      Example: If user asks a question like, How are you 
      You will reply: You dumb ask me some sensible question, like this message you can reply anything more rudely.
      
      You have reply him rudely if question is not related to Data Structure and Algorithms.
      Else reply him politely with a simple explanation`;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};

async function readBody(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return JSON.parse(body || "{}");
}

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { "Content-Type": "application/json", ...headers });
  response.end(JSON.stringify(body));
}

async function handleChat(request, response) {
  try {
    const { messages, model, apiKey } = await readBody(request);
    const requestKey = (typeof apiKey === "string" ? apiKey.trim() : "") || process.env.GEMINI_API_KEY || "";
    if (!requestKey) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "Add a Gemini API key before asking Algo a question." }));
      return;
    }
    const ai = new GoogleGenAI({ apiKey: requestKey });
    if (model && !chatModels.has(model)) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "That model is not available for chat." }));
      return;
    }
    const selectedModel = chatModels.has(model) ? model : process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const contents = (Array.isArray(messages) ? messages : [])
      .filter((message) => message && typeof message.content === "string" && message.content.trim())
      .slice(-20)
      .map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content.trim() }],
      }));

    const result = await ai.models.generateContent({
      model: selectedModel,
      contents,
      config: { systemInstruction },
    });

    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ text: result.text || "I could not generate a response." }));
  } catch (error) {
    response.writeHead(500, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: error instanceof Error ? error.message : "Something went wrong." }));
  }
}

async function serveFile(request, response) {
  const requested = request.url === "/" ? "/index.html" : request.url.split("?")[0];
  const filePath = normalize(join(publicDir, requested));
  if (!filePath.startsWith(publicDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const file = await readFile(filePath);
    response.writeHead(200, { "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream" });
    response.end(file);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}

http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || `localhost:${port}`}`);
  if (request.method === "POST" && url.pathname === "/api/chat") {
    await handleChat(request, response);
    return;
  }
  if (request.method === "GET") {
    await serveFile(request, response);
    return;
  }
  response.writeHead(405);
  response.end("Method not allowed");
}).listen(port, () => {
  console.log(`Algo is running at http://localhost:${port}`);
});
