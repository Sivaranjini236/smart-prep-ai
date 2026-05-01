const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const PORT = 3000;

// Initialize Gemini Client
// We ensure the API key comes from the environment variable (which you just saved in .env)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// Endpoint to generate an interview question
app.post('/api/question', async (req, res) => {
  try {
    const { difficulty, previousQuestion, previousAnswer } = req.body;
    
    let prompt = `You are an expert HR Interviewer conducting a tech and behavioral interview. Provide exactly ONE single interview question. The difficulty must be: ${difficulty}. Direct text only, no conversational filler.`;
    
    if (previousQuestion && previousAnswer) {
      prompt += `\nThe candidate answered a previous question ("${previousQuestion}") with: "${previousAnswer}". Contextualize your next question based on their performance or experience mentioned, pushing them deeper if they did well, or pivoting if they struggled. Provide the question text directly.`;
    }

    const result = await model.generateContent(prompt);
    let question = result.response.text().trim();
    
    // Clean up markdown or quotes if Gemini adds them
    question = question.replace(/^["']|["']$/g, '');

    res.json({ question });
  } catch (error) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: "Failed to fetch question from Gemini API." });
  }
});

// Endpoint to evaluate an answer
app.post('/api/evaluate', async (req, res) => {
  try {
    const { question, answer } = req.body;
    
    const prompt = `You are evaluating an interview candidate.
Question asked: "${question}"
Candidate's answer: "${answer || "[No answer provided]"}"

Evaluate the candidate's answer based on relevance, detail, and quality. If it's too short, score it poorly. If they missed the mark, give constructive feedback on what they should have said.

You MUST respond strictly in the following JSON format without any markdown wrappers or extra text:
{
  "score": <number from 0 to 5, where 5 is excellent>,
  "feedback": "<string: concise, 1-2 sentence real constructive feedback on their answer>",
  "tone": "<confident or nervous>"
}`;

    const result = await model.generateContent(prompt);
    let responseText = result.response.text().trim();
    
    // Clean up backticks if Gemini returns a codeblock
    if (responseText.startsWith('```json')) responseText = responseText.replace(/```json/g, '');
    if (responseText.includes('```')) responseText = responseText.replace(/```/g, '');
    responseText = responseText.trim();

    const evaluation = JSON.parse(responseText);
    
    // Sanitize in case JSON parsing returns undefined properties
    res.json({
        score: evaluation.score || 0,
        feedback: evaluation.feedback || "Unable to generate feedback.",
        tone: evaluation.tone || "neutral"
    });
  } catch (error) {
    console.error("Gemini Error:", error);
    res.status(500).json({ error: "Failed to evaluate answer." });
  }
});

app.listen(PORT, () => {
  console.log(`Server running with deep Gemini AI intelligence on http://localhost:${PORT}`);
});
