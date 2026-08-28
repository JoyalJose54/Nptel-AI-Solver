// content.js - Injected into the NPTEL assignment webpage

// Helper to convert image URL to base64
async function getBase64FromUrl(url) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.error("Failed to load image:", url, e);
    return null;
  }
}

// Function to scrape questions from the page structure
async function scrapeQuestions() {
  const inputs = Array.from(document.querySelectorAll('input[type="radio"], input[type="checkbox"]'));
  // Group inputs by 'name' attribute which groups the options for a single question
  const names = [...new Set(inputs.map(i => i.name))].filter(n => n);

  const questions = [];
  for (const name of names) {
    const groupInputs = document.querySelectorAll(`input[name="${name}"]`);
    if (groupInputs.length > 0) {
      const firstInput = groupInputs[0];
      
      // Traverse up to find the container holding both the question text and the options
      // NPTEL often wraps the whole question block in specific generic wrapper divs.
      let container = firstInput.closest('.gcb-question-row') || 
                      firstInput.closest('.qt-question-box') || 
                      firstInput.closest('.form-group') ||
                      firstInput.closest('.question-container') ||
                      firstInput.closest('div[style*="border"], li');
      
      // Fallback: Just go up a few levels
      if (!container) {
          container = firstInput.parentElement;
          for(let i=0; i<4; i++) {
              if (container.parentElement && container.parentElement.tagName !== 'BODY') {
                  container = container.parentElement;
              }
          }
      }

      // Collect Options
      const options = [];
      groupInputs.forEach((input, index) => {
         // The label is usually explicitly associated or wraps the input
         let label = document.querySelector(`label[for="${input.id}"]`);
         let text = "";
         if (label) {
             text = label.textContent.replace(/\s+/g, ' ').trim();
         } else {
             // Fallback to checking the parent element or the next sibling node
             // NPTEL sometimes just puts text right after the input tag
             if (input.nextSibling && input.nextSibling.nodeType === Node.TEXT_NODE && input.nextSibling.textContent.trim().length > 1) {
                 text = input.nextSibling.textContent.trim();
             } else if (input.parentElement) {
                 text = input.parentElement.textContent.replace(/\s+/g, ' ').trim();
             } else {
                 text = input.value;
             }
         }

         options.push({
           optionIndex: index,
           text: text
         });
      });

      // Attempt to isolate the question text from the options text to avoid duplication
      // NPTEL often puts the actual question in a div with class qt-question or gcb-question
      let qTextNode = container.querySelector('.qt-question, .gcb-question, .question-text, .m-b-1, p, .question-title, h4, h3');
      let questionText = "";
      if (qTextNode) {
         // Some NPTEL courses put the question inside a <p> or <div> element. 
         // We get itsinnerText but remove option text to be safe
         questionText = qTextNode.innerText.replace(/\s+/g, ' ').trim();
      } 
      
      // If still empty or too short, grab ALL text in container and subtract options and points
      if (questionText.length < 10) {
         questionText = container.innerText.replace(/\s+/g, ' ').trim();
      }

      // Remove the option text from the question text so the AI doesn't get confused
      options.forEach(opt => {
          if (opt.text.length > 1) {
             questionText = questionText.replace(opt.text, '');
          }
      });

      // Clean up the generic "1 point" stuff if it accidentally grabs the header
      questionText = questionText.replace(/^(?:\d+\.)?\s*\d+\s+points?\s*[A-D\.\s]*/i, '').trim();

      // NEW: Extract all images in this container
      const imgTags = Array.from(container.querySelectorAll('img'));
      const imagesBase64 = [];
      
      for (const img of imgTags) {
         if (img.src) {
             const base64 = await getBase64FromUrl(img.src);
             if (base64) {
                 imagesBase64.push(base64);
             }
         }
      }

      questions.push({
        id: name,
        questionText: questionText,
        options: options,
        images: imagesBase64 // Append images to the question payload
      });
    }
  }

  return questions;
}

// Function to automatically click the correct options determined by AI
function fillAnswers(answers) {
   // answers structure: [{ questionId: "nameAttr", correctIndices: [0] }]
   answers.forEach(ans => {
     if (ans.correctIndices && ans.correctIndices.length > 0) {
        ans.correctIndices.forEach(idx => {
           const query = `input[name="${ans.questionId}"]`;
           const inputs = document.querySelectorAll(query);
           const input = inputs[idx];
           if (input && !input.checked) {
               input.click(); // trigger click to run page's reactive scripts
           }
        });
     }
   });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "SOLVE_QUESTIONS") {
    console.log("NPTEL Automator: Scraping questions...");
    
    // Scrape questions is now async due to image fetching
    scrapeQuestions().then(questions => {
        if (questions.length === 0) {
          sendResponse({ success: false, error: "No assignment questions found on this page." });
          return;
        }

        console.log(`Found \${questions.length} questions. Requesting AI answers...`);

        // Communicate with background.js to hit the Gemini API without CORS issues
        chrome.runtime.sendMessage({ action: "ASK_GEMINI", questions: questions }, (response) => {
           if (response && response.success) {
               console.log("Answers received. Filling options...");
               fillAnswers(response.answers);
               sendResponse({ success: true });
           } else {
               console.error("AI Error:", response ? response.error : "Unknown");
               sendResponse({ success: false, error: response ? response.error : "Unknown background error" });
           }
        });
    });

    return true; // Keep message channel open for async response
  }
});
