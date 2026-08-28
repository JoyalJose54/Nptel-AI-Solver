// background.js - Service worker

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "ASK_GEMINI") {
    handleGeminiRequest(request.questions)
      .then(answers => sendResponse({ success: true, answers: answers }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
});

async function handleGeminiRequest(questions) {
  const result = await chrome.storage.local.get(['geminiApiKey', 'selectedModel']);
  const apiKey = result.geminiApiKey;
  const modelName = result.selectedModel || "gemini-1.5-flash"; // default fallback
  
  if (!apiKey) {
    throw new Error("Gemini API key missing. Please set it in the extension popup.");
  }

  // Define the strict structured prompt
  const prompt = `
You are an expert academic tutor. Your task is to accurately solve multiple-choice assignment questions.

You are provided with a JSON array of questions and sometimes images if the question or options are image-based. 
Each question has:
- 'id': The assigned question ID.
- 'questionText': The text of the question (if available).
- 'options': The available options. Each option has an 'optionIndex' (integer) and 'text' (string).

If images are provided in this prompt, they contain the visual representations of the questions and/or the options (e.g. math equations, diagrams) that pair with the JSON data below.

INSTRUCTIONS:
1. Carefully read 'questionText' AND evaluate any provided images to understand the question fully.
2. Evaluate every option provided in the JSON 'options' array. Compare the 'text' of the option or its visual content in the images to the correct scientific truth.
3. Formulate step-by-step reasoning. Do not guess blindly. Systematically prove why the right answer is correct by eliminating incorrect options.
4. BE AWARE: The options might NOT have letters (like a, b, c, d) in front of them, or they might. Focus strictly on the actual ANSWER CONTENT of the option (what the option is asserting) rather than the letter label. 
5. Once you deduce the correct option(s), return its EXACT 'optionIndex'. The 'optionIndex' is a 0-based integer representing its sequential position (0 is the topmost option, 1 is the second option, etc.).
6. CRITICAL: Output ONLY the integer index inside 'correctIndices'. Do NOT output option letters. Do NOT assume the last option is correct.

OUTPUT FORMAT:
Provide your output as a strict JSON array of objects. DO NOT wrap JSON in code blocks like \`\`\`json.
[
  {
    "questionId": "the_id_string_here",
    "reasoning": "detailed explanation eliminating wrong answers and proving why the specific option is correct",
    "correctIndices": [integer_index_of_the_chosen_option_here]
  }
]

JSON DATA TO SOLVE:
${JSON.stringify(questions.map(q => ({ id: q.id, questionText: q.questionText, options: q.options })), null, 2)}
`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  console.log("--- NPTEL AUTOMATOR: SENDING PROMPT TO GEMINI ---");
  console.log("Model:", modelName);
  
  // Construct parts array for Gemini API
  const parts = [];
  parts.push({ text: prompt });

  // Add all base64 images to the parts array
  let imageCount = 0;
  questions.forEach(q => {
      if (q.images && q.images.length > 0) {
          q.images.forEach(imgBase64 => {
              // Extract mime type and base64 data from the data URI
              // Format usually: data:image/png;base64,iVBORw0K...
              const matches = imgBase64.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
              if (matches && matches.length === 3) {
                  parts.push({
                      inlineData: {
                          mimeType: matches[1],
                          data: matches[2]
                      }
                  });
                  imageCount++;
              }
          });
      }
  });

  console.log(`Sending ${questions.length} questions and ${imageCount} images to Gemini.`);
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{
        parts: parts
      }],
      generationConfig: {
        temperature: 0.1, // Low temperature for deterministic, factual outputs
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
     const errorBody = await response.text();
     throw new Error(`API returned ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
  
  if (!data.candidates || data.candidates.length === 0) {
      throw new Error("Gemini returned an empty response.");
  }

  let text = data.candidates[0].content.parts[0].text.trim();
  
  console.log("--- NPTEL AUTOMATOR: RECEIVED RESPONSE FROM GEMINI ---");
  console.log("Raw LLM Response Text:", text);

  // Clean markdown block markings if the AI still outputs them despite instructions
  text = text.replace(/^```json/i, '').replace(/^```/i, '').replace(/```$/i, '').trim();

  let answers;
  try {
      answers = JSON.parse(text);
  } catch (err) {
      console.error("Failed to parse AI response as JSON. Raw text:", text);
      throw new Error("AI did not return valid JSON. Please try again.");
  }

  return answers;
}
