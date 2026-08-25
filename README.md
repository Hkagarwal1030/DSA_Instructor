# DSA-GPT

A lightweight Node.js web app that acts like a Data Structures and Algorithms tutor using the Gemini API. The app serves a chat interface in the browser and sends user questions to the selected Gemini model for DSA-focused answers.

## Features

- DSA-focused chatbot experience
- Simple browser-based frontend
- Server-side API endpoint for chat requests
- Support for Gemini model selection
- Conversation history stored in browser local storage
- Browser-based login, signup, and logout controls
- Hosted deployments can accept a user's Gemini API key from the UI
- Clean, lightweight setup for learning and experimentation

## Tech Stack

- Node.js
- Express-style custom HTTP server (no extra framework required)
- Google GenAI SDK
- Vanilla JavaScript frontend
- HTML and CSS

## Project Structure

```bash
DSA-GPT/
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## Prerequisites

- Node.js 18 or higher
- npm
- A Google Gemini API key

## Installation

1. Clone the repository:

```bash
git clone <your-repository-url>
cd DSA-GPT
```

2. Install dependencies:

```bash
npm install
```

3. Create your environment file:

```bash
copy .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

4. Update the `.env` file with your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

## Run the App

Start the server:

```bash
npm start
```

Then open:

```text
http://localhost:3000
```

## How It Works

- The frontend sends chat messages to `/api/chat`.
- On `localhost`, the server uses `GEMINI_API_KEY` from `.env` and does not send the browser key.
- On a hosted deployment, the API-key field is stored in the browser and sent with chat requests.
- Login and signup are demo-only browser localStorage flows; replace them with a real authentication provider before production.
- The server validates the request and selects a supported Gemini model.
- The selected model responds using a system instruction focused on DSA coaching.
- The response is returned to the browser and displayed in the chat UI.

## Notes

- The app is intentionally restricted to Data Structures and Algorithms questions.
- For unrelated questions, the assistant is configured to respond in a more direct or rude manner as defined in the system prompt.
- Make sure `.env` is not committed to Git. It is already ignored by the project setup.

## Scripts

```bash
npm start
```

Runs the application.

## License

This project is licensed under the ISC License.
