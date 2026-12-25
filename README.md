<div align="center">

# 🎓 NPTEL Automator - AI Solver

> **Automated, Multimodal AI Assignment Solver for NPTEL & Swayam platform powered by Google Gemini Vision.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue.svg?style=for-the-badge&logo=googlechrome)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Google Gemini API](https://img.shields.io/badge/Google%20Gemini-API%20Vision-4285F4?style=for-the-badge&logo=google)](https://aistudio.google.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

---

</div>

## 🌟 Overview

**NPTEL Automator** is a lightweight, high-performance Chrome Extension (Manifest V3) designed to assist students and learners on the **NPTEL / Swayam** online course platforms. It automatically scrapes assignment questions—including mathematical equations, diagrams, and options embedded in images—sends them to **Google Gemini AI**, and automatically selects the correct choices directly on the page.

---

## ✨ Key Features

- 🧠 **Multimodal AI Solver:** Seamlessly processes both text-based questions and visual data (diagrams, math formulas, image options) using Gemini Vision models.
- ⚡ **Automated DOM Scraping:** Intelligently extracts question text, associated option elements, radio buttons, and checkboxes from NPTEL page structures.
- 🎯 **One-Click Auto Fill:** Automatically selects the correct options on the assignment page upon receiving AI responses.
- 🔄 **Model Switcher:** Loads the Gemini models your API key can use, so you can pick another one if you hit a rate limit.
- 🔒 **No Extra Server:** The extension talks directly to Google's Gemini API. There is no backend and no analytics.

---

## 🏗 System Architecture

```mermaid
flowchart TD
    A[Assignment Webpage] -->|1. Scrape Questions & Base64 Images| B[content.js]
    B -->|2. Send Payload| C[background.js Service Worker]
    C -->|3. Get API Key & Selected Model| D[(chrome.storage.local)]
    C -->|4. HTTP POST Payload| E[Google Gemini Vision API]
    E -->|5. Structured JSON Answer & Reasoning| C
    C -->|6. Relay Answers| B
    B -->|7. Auto-click Radio / Checkbox inputs| A
```

---

## 🚀 Getting Started

### Prerequisites
- Google Chrome, Microsoft Edge, Brave, or any Chromium-based browser.
- A **Google Gemini API Key** (Free to obtain from [Google AI Studio](https://aistudio.google.com/)).

---

### 📥 Installation Guide

1. **Clone or Download the Repository:**
   ```bash
   git clone https://github.com/JoyalJose54/Nptel-AI-Solver.git
   ```
   *(Or download the repository ZIP file and extract it).*

2. **Open Extensions Page in Chrome:**
   - Navigate to `chrome://extensions` in your browser address bar.

3. **Enable Developer Mode:**
   - Toggle the **Developer mode** switch in the top-right corner of the Extensions page.

4. **Load the Extension:**
   - Click the **Load unpacked** button in the top-left corner.
   - Select the folder containing this project's code.

---

## 💻 How to Use

1. **Get Your Free API Key:**
   - Visit [Google AI Studio](https://aistudio.google.com/) and generate an API key.

2. **Configure Extension Popup:**
   - Click the extension icon in your Chrome toolbar.
   - Paste your Gemini API key in the input field.
   - Click **Save Key & Load Models**.
   - *(Optional)* Choose your preferred AI model from the dropdown menu from the list. If the default model is no longer offered, choose a newer one.

3. **Solve Assignments:**
   - Open an **NPTEL assignment page** on `onlinecourses.nptel.ac.in`. Other Swayam sites are not supported yet.
   - Open the extension popup and click **Solve Assignment**.
   - Sit back while the extension extracts questions, queries Gemini, and selects the right choices!

---

## 📁 Repository Structure

```
├── manifest.json      # Extension Manifest V3 configuration
├── background.js      # Background Service Worker handling Gemini API fetch
├── content.js         # Content script injected into NPTEL page to scrape & fill
├── popup.html         # User Interface for configuration & execution
├── popup.js           # Popup logic for model selection & API key management
├── popup.css          # Styled UI components
├── icon16.png         # Extension Icon (16x16)
├── icon48.png         # Extension Icon (48x48)
├── icon128.png        # Extension Icon (128x128)
├── .gitignore         # Version control exclusion rules
└── README.md          # Project documentation
```

---

## 🔒 Security & Privacy

> [!IMPORTANT]
> - **API key:** stored unencrypted in the browser's extension storage (`chrome.storage.local`). Use a key made only for this extension, set a usage limit on it, and delete it when you are done.
> - **What is sent:** question text, options and images from the assignment page go to Google.
> - **Direct Connection:** Communication is routed directly between your browser and `generativelanguage.googleapis.com`.
> - **No tracking:** the extension itself collects nothing.

---

## ❓ Troubleshooting

| Issue | Solution |
| :--- | :--- |
| **"Gemini API key missing"** | Enter your API key in the extension popup and click "Save Key & Load Models". |
| **"Error: Please refresh the assignment page"** | Refresh the NPTEL assignment tab and click "Solve Assignment" again. |
| **Model returns 429 / Rate Limit** | Select a different model from the model dropdown from the list loaded for your key. |

---

## ⚠️ Limitations

- AI answers can be wrong, and the extension does not show the model's reasoning. Check every answer.
- It depends on the NPTEL page layout and may stop working if the site changes.

---

## 📜 Disclaimer

This extension is built purely for **educational and research purposes**. Users are advised to review the answers provided by AI and adhere to their institution's academic integrity policies.

---

<div align="center">

Made for students & learners. If you find this project helpful, please consider giving it a ⭐ on GitHub!

</div>
