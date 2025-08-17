import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import multer from "multer";
import fs from "fs";
import fetch from "node-fetch";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const upload = multer({ dest: "uploads/" });

// ✅ Route: Summarize transcript with Groq
app.post("/summarize", upload.single("file"), async (req, res) => {
  try {
    const transcript = fs.readFileSync(req.file.path, "utf8");
    const customPrompt = req.body.prompt;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        messages: [
          { role: "system", content: "You are a meeting summarizer AI." },
          { role: "user", content: `${customPrompt}\n\nTranscript:\n${transcript}` }
        ],
      }),
    });

    const data = await response.json();

    fs.unlinkSync(req.file.path); // remove file after reading

    res.json({ summary: data.choices[0].message.content });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Route: Send email
app.post("/send-email", async (req, res) => {
  try {
    const { emails, summary } = req.body;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: emails,
      subject: "Meeting Summary",
      text: summary,
    });

    res.json({ success: true, message: "Email sent successfully!" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(process.env.PORT, () =>
  console.log(`🚀 Backend running on http://localhost:${process.env.PORT}`)
);
