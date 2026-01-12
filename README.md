# 🖍️ Smart Web Annotator – Chrome Extension

Smart Web Annotator is a powerful productivity-focused Chrome extension that helps users highlight, annotate, and deeply focus on web content.  
Built using Vanilla JavaScript and Chrome Extension APIs, this tool allows you to save notes persistently, listen to highlighted text, and export annotations as a clean PDF.

---

## 🌟 Key Features

### 📝 Annotation Tools
- Multi-Color Highlighting  
  Select any text and choose from 5 different highlight colors.
- Notes & Tags  
  Add custom notes and organize highlights using tags such as Important, Doubt, Idea, and Done.
- Smart Persistence  
  Highlights and notes remain saved even after page reloads or browser restarts.

---

### 🧠 Productivity Boosters
- 🔦 Focus Mode (Spotlight)  
  Dims the entire webpage (up to 90%) and makes highlighted text glow with a neon effect, enabling distraction-free reading.
- 🔊 Text-to-Speech (Audio Reading)  
  Listen to highlighted text using the browser’s built-in Speech Synthesis API.  
  Supports Play, Pause, and Resume.
- 🗺️ Minimap Navigation  
  A visual minimap on the right side of the page that allows quick navigation between highlights on long webpages.

---

### 📂 Management & Export
- Sidebar Manager  
  View, search, and manage all annotations on the current webpage from a dedicated sidebar.
- 📄 PDF Export  
  Export all highlights and notes as a clean, printable PDF document.
- 📋 Copy All Notes  
  Instantly copy all annotations to the clipboard for quick sharing or backup.
- 📊 Global Dashboard  
  View and manage annotations collected across multiple websites in one place.

---

## 🚀 Installation (Local Setup)

Since this is a custom Chrome extension, it needs to be loaded manually:

1. Clone this repository or download it as a ZIP file.
2. Open Google Chrome and navigate to: chrome://extensions/
3. Enable Developer mode (toggle in the top-right corner).
4. Click Load unpacked.
5. Select the project folder.
6. The extension is now installed and ready to use.

---

## 🎮 How to Use

1. Highlight Text  
   Select any text on a webpage. A popup menu will appear — choose a color or click Add Note.
2. Open Sidebar  
   Click the “NOTES” button on the right side of the screen or press Alt + S.
3. Focus Mode  
   Open the sidebar and click Focus Mode to dim the webpage.
4. Audio Reading  
   Click the Speaker icon on a highlight or inside the sidebar to listen to the text.
5. Export Notes  
   Use the sidebar to export notes as a PDF or copy them to the clipboard.

---

## 🛠️ Tech Stack

- Vanilla JavaScript (ES6+)  
  Core logic, DOM manipulation, Chrome APIs, and Text-to-Speech functionality.
- Chrome Extension APIs (Manifest V3)  
  Context menus, content scripts, background scripts, and storage.
- Chrome Storage API  
  Persistent local storage for highlights, notes, and tags.
- HTML5 & CSS3  
  UI structure, styling, animations, spotlight overlay, and neon glow effects.

---

## 📂 Project Structure

web-annotator/
- manifest.json        – Chrome extension configuration
- contentScript.js     – Core logic (highlighting, notes, audio, focus mode, persistence)
- background.js        – Context menu and background tasks
- service_worker.js    – Manifest V3 service worker
- popup.html           – Extension popup UI
- popup.js             – Popup logic (color selection, export)
- pageStyles.css       – Styles for highlights, sidebar, minimap
- dashboard.html       – Global annotations dashboard
- dashboard.js         – Dashboard logic (search, filter, export)
- README.md            – Project documentation

---

## 🎯 Use Cases

- Studying from online articles
- Research and note-taking
- Distraction-free focused reading
- Revising content using audio playback
- Exporting annotations for offline use

---

## 🔮 Future Enhancements

- Cloud sync across devices
- AI-based summarization of highlights
- Multi-language text-to-speech
- Mobile Chrome support

---

## 👩‍💻 Author

Jarupla Gouri  
GitHub: https://github.com/jaruplagouri5-beep

---


