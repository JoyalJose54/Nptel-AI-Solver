document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const saveBtn = document.getElementById('saveBtn');
  const keyStatus = document.getElementById('keyStatus');
  const solveBtn = document.getElementById('solveBtn');
  const solveStatus = document.getElementById('solveStatus');
  const modelSelect = document.getElementById('modelSelect');

  // Load existing key
  chrome.storage.local.get(['geminiApiKey', 'selectedModel'], (result) => {
    if (result.geminiApiKey) {
      apiKeyInput.value = result.geminiApiKey;
      loadModels(result.geminiApiKey, result.selectedModel);
    }
  });

  async function loadModels(key, selectedModel) {
     try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
        const data = await response.json();
        
        if (data.models) {
            modelSelect.innerHTML = '';
            let validModels = data.models.filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes("generateContent"));
            
            validModels.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m.name.replace('models/', ''); // Store just the model short name
                opt.textContent = `${m.displayName} (${opt.value})`;
                
                if (opt.value === selectedModel) {
                    opt.selected = true;
                }
                modelSelect.appendChild(opt);
            });
            
            if (!selectedModel && validModels.length > 0) {
               chrome.storage.local.set({ selectedModel: modelSelect.value });
            }
        } else {
            keyStatus.textContent = "Could not load models.";
            keyStatus.className = "status-msg error";
        }
     } catch(e) {
        console.error("Error loading models:", e);
     }
  }

  modelSelect.addEventListener('change', () => {
     chrome.storage.local.set({ selectedModel: modelSelect.value });
  });

  saveBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
      chrome.storage.local.set({ geminiApiKey: key }, () => {
        keyStatus.textContent = "Key saved! Loading models...";
        keyStatus.className = "status-msg info";
        
        loadModels(key).then(() => {
           keyStatus.textContent = "Key & Models loaded!";
           keyStatus.className = "status-msg success";
           setTimeout(() => { keyStatus.textContent = ""; }, 3000);
        });
      });
    } else {
      keyStatus.textContent = "Please enter a key.";
      keyStatus.className = "status-msg error";
    }
  });

  solveBtn.addEventListener('click', async () => {
    solveBtn.disabled = true;
    solveStatus.textContent = "Reading page and solving... Please wait.";
    solveStatus.className = "status-msg info";

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || (!tab.url.includes("nptel.ac.in") && !tab.url.includes("swayam.gov.in"))) {
        solveStatus.textContent = "Not an NPTEL/Swayam page.";
        solveStatus.className = "status-msg error";
        solveBtn.disabled = false;
        return;
      }

      chrome.tabs.sendMessage(tab.id, { action: "SOLVE_QUESTIONS" }, (response) => {
        if (chrome.runtime.lastError) {
          solveStatus.textContent = "Error: Please refresh the assignment page and try again.";
          solveStatus.className = "status-msg error";
        } else if (response && response.success) {
          solveStatus.textContent = "Successfully solved and filled!";
          solveStatus.className = "status-msg success";
        } else {
          solveStatus.textContent = "Error: " + (response ? response.error : "Unknown error");
          solveStatus.className = "status-msg error";
        }
        solveBtn.disabled = false;
      });
    } catch (err) {
       solveStatus.textContent = "Error starting process.";
       solveStatus.className = "status-msg error";
       solveBtn.disabled = false;
    }
  });
});
