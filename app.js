require('dotenv').config();
const cors = require('cors');
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(express.json({ limit: '1mb' }));


const allowedOrigins = [
  'http://localhost:3000',
  'https://chatbot-public.vercel.app'
];

app.use(cors({
  origin: allowedOrigins
}));


const PORT = process.env.PORT;

if (!process.env.GOOGLE_API_KEY) {
  console.error("GOOGLE_API_KEY is not set in .env");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

app.listen(PORT, () => {
  console.log(`Server Listening on PORT: ${PORT}`);
});

app.post("/chat", async (req, res) => {
  try {
    const { chat, history = [] } = req.body;

    if (typeof chat !== 'string' || !Array.isArray(history)) {
      return res.status(400).json({ error: "Invalid input format" });
    }

    const session = model.startChat({ history });
    const result = await session.sendMessage(chat);
    const response = await result.response;
    const text = response.text();

    res.setHeader('Content-Type', 'application/json');
    res.status(200).json({ text });
  } catch (err) {
    console.error("Error in /chat:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/stream", async (req, res) => {
  try {
    const { chat, history = [] } = req.body;

    if (typeof chat !== 'string' || !Array.isArray(history)) {
      return res.status(400).send("Invalid input format");
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    const session = model.startChat({ history });
    const result = await session.sendMessageStream(chat);

    for await (const chunk of result.stream) {
      res.write(chunk.text());
    }

    res.end();
  } catch (err) {
    console.error("Error in /stream:", err);
    res.status(500).send("Internal server error");
  }
});
