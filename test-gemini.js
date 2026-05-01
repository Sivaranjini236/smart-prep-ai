require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function checkModels() {
  const possibleModels = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro', 'gemini-1.0-pro'];
  
  console.log("Testing Models:");
  
  for (const mod of possibleModels) {
    try {
      const model = genAI.getGenerativeModel({ model: mod });
      const result = await model.generateContent("Hello");
      console.log(`✅ [${mod}] worked! Response: ${result.response.text().trim()}`);
    } catch (err) {
      console.log(`❌ [${mod}] failed: ${err.message.substring(0, 100)}`);
    }
  }
}

checkModels();
