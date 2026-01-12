// ==========================================
// 1. CONFIGURATION & SETUP
// ==========================================
const STORE_KEY = "web_annotator_store_v6"; // Updated Version Key
let annotations = [];
let popupMenu = null;
let noteBubble = null;
let sidebarOpen = false;
let debounceTimer = null;

// Audio Variables
let currentUtterance = null;
let activeAudioBtn = null; // Track which button is active

const POPUP_COLORS = ["#ffeb3b", "#a5d6a7", "#90caf9", "#f8bbd0", "#ffcc80"];
const TAGS_OPTS = ["Important", "Doubt", "Idea", "Done"];

// ==========================================
// 2. AUDIO LOGIC (PLAY / PAUSE / RESUME)
// ==========================================
function handleAudio(text, btnElement) {
    const synth = window.speechSynthesis;

    // 1. If speaking the SAME text, toggle Pause/Resume
    if (currentUtterance && currentUtterance.text === text && !synth.paused && synth.speaking) {
        synth.pause();
        updateAudioBtn(btnElement, "paused");
        return;
    }

    // 2. If Paused on SAME text, Resume
    if (currentUtterance && currentUtterance.text === text && synth.paused) {
        synth.resume();
        updateAudioBtn(btnElement, "playing");
        return;
    }

    // 3. New Text: Cancel old, Start new
    synth.cancel();
    resetAllAudioBtns(); // Reset icons of other buttons
    
    currentUtterance = new SpeechSynthesisUtterance(text);
    activeAudioBtn = btnElement;

    currentUtterance.onend = () => {
        updateAudioBtn(btnElement, "stopped");
        currentUtterance = null;
        activeAudioBtn = null;
    };
    
    currentUtterance.onerror = () => {
        updateAudioBtn(btnElement, "stopped");
        currentUtterance = null;
        activeAudioBtn = null;
    };

    synth.speak(currentUtterance);
    updateAudioBtn(btnElement, "playing");
}

function updateAudioBtn(btn, state) {
    if (!btn) return;
    if (state === "playing") {
        btn.innerHTML = "⏸"; // Pause Icon
        btn.title = "Pause";
        btn.style.opacity = "1";
    } else if (state === "paused") {
        btn.innerHTML = "▶️"; // Play Icon
        btn.title = "Resume";
    } else {
        btn.innerHTML = "🔊"; // Speaker Icon
        btn.title = "Read Aloud";
        btn.style.opacity = "0.6";
    }
}

function resetAllAudioBtns() {
    if (activeAudioBtn) updateAudioBtn(activeAudioBtn, "stopped");
    const allBtns = document.querySelectorAll(".wa-btn-speak, .wa-card-speak");
    allBtns.forEach(btn => updateAudioBtn(btn, "stopped"));
}

// ==========================================
// 3. PERSISTENCE & ANCHORING HELPERS
// ==========================================
function getElementXPath(element) {
    if (element.id && !/\d/.test(element.id)) return `//*[@id="${element.id}"]`;
    if (element === document.body) return '/html/body';
    let siblingIndex = 1;
    let sibling = element.previousElementSibling;
    while (sibling) {
        if (sibling.nodeName === element.nodeName) siblingIndex++;
        sibling = sibling.previousElementSibling;
    }
    return `${getElementXPath(element.parentElement)}/${element.nodeName.toLowerCase()}[${siblingIndex}]`;
}

function getElementByXPath(path) {
    try {
        return document.evaluate(path, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    } catch (e) { return null; }
}

function getGlobalOffset(container, node, offsetInNode) {
    const range = document.createRange();
    range.selectNodeContents(container);
    range.setEnd(node, offsetInNode);
    return range.toString().length;
}

function createRangeFromGlobalOffset(container, startOffset, endOffset) {
    const range = document.createRange();
    let currentOffset = 0;
    let startFound = false, endFound = false;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        const nodeLength = node.textContent.length;
        if (!startFound && startOffset >= currentOffset && startOffset < currentOffset + nodeLength) {
            range.setStart(node, startOffset - currentOffset);
            startFound = true;
        }
        if (!endFound && endOffset >= currentOffset && endOffset <= currentOffset + nodeLength) {
            range.setEnd(node, endOffset - currentOffset);
            endFound = true;
            break;
        }
        currentOffset += nodeLength;
    }
    if (startFound && endFound) return range;
    return null;
}

// ==========================================
// 4. PDF GENERATOR
// ==========================================
function downloadPDF() {
    if (annotations.length === 0) {
        alert("No notes to save!");
        return;
    }
    let contentHtml = `
        <html>
        <head>
            <title>Notes - ${document.title}</title>
            <style>
                body { font-family: 'Helvetica', sans-serif; padding: 40px; color: #333; line-height: 1.6; }
                h1 { border-bottom: 3px solid #333; padding-bottom: 10px; font-size: 24px; }
                .meta { color: #666; font-size: 14px; margin-bottom: 30px; }
                .note-item { margin-bottom: 25px; padding: 15px; background: #f9f9f9; border-left: 6px solid #ccc; break-inside: avoid; border-radius: 4px; }
                .highlight { font-weight: bold; font-size: 16px; margin-bottom: 8px; display: block; color: #000; }
                .user-note { margin-top: 10px; font-style: italic; color: #444; background: #fff; padding: 8px; border: 1px solid #eee; }
                .tags { font-size: 11px; color: #fff; margin-top: 8px; }
                .tag { background: #555; padding: 2px 6px; border-radius: 4px; margin-right: 4px; display: inline-block; }
            </style>
        </head>
        <body>
            <h1>Web Annotator Notes</h1>
            <div class="meta">
                <strong>Page:</strong> ${document.title}<br>
                <strong>URL:</strong> ${window.location.href}<br>
                <strong>Date:</strong> ${new Date().toLocaleString()}
            </div>
    `;
    annotations.forEach(ann => {
        contentHtml += `
            <div class="note-item" style="border-left-color: ${ann.color}">
                <span class="highlight">"${ann.text}"</span>
                ${ann.note ? `<div class="user-note">📝 ${ann.note}</div>` : ""}
                ${ann.tags && ann.tags.length ? `<div class="tags">${ann.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>` : ""}
            </div>
        `;
    });
    contentHtml += `</body></html>`;
    const printWin = window.open('', '', 'width=800,height=600');
    printWin.document.write(contentHtml);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
        printWin.print();
        printWin.close();
    }, 500);
}

// ==========================================
// 5. INITIALIZATION
// ==========================================
window.addEventListener("load", async () => {
  await loadAnnotations();
  tryRestoreAll();
  
  // Retry mechanism for dynamic pages
  let attempts = 0;
  const retryInterval = setInterval(() => {
      attempts++;
      tryRestoreAll();
      if (attempts > 8) clearInterval(retryInterval);
  }, 1000);

  createMinimapContainer();
  createSidebarElements(); // Includes CSS Injection

  // Observer for dynamic content
  const observer = new MutationObserver((mutations) => {
    let shouldCheck = false;
    for (const m of mutations) {
      if (m.addedNodes.length > 0 && !m.target.classList.contains("wa-highlight")) {
        shouldCheck = true;
        break;
      }
    }
    if (shouldCheck) {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => tryRestoreAll(), 2000);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.altKey && e.key.toLowerCase() === "s") toggleSidebar();
  });

  window.addEventListener("resize", () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(updateMinimap, 500);
  });
});

// ==========================================
// 6. STORAGE & DATA LOGIC
// ==========================================
function getPageKey() { return window.location.origin + window.location.pathname; }

async function loadAnnotations() {
  const key = getPageKey();
  try {
    const { [STORE_KEY]: store = {} } = await chrome.storage.local.get(STORE_KEY);
    annotations = store[key] || [];
    updateSidebar();
  } catch (e) { console.error(e); }
}

async function saveAnnotations() {
  const key = getPageKey();
  try {
    const { [STORE_KEY]: store = {} } = await chrome.storage.local.get(STORE_KEY);
    store[key] = annotations;
    await chrome.storage.local.set({ [STORE_KEY]: store });
    updateSidebar();
    updateMinimap();
  } catch (e) { console.error(e); }
}

async function getDefaultColor() {
  const { defaultColor = "#ffeb3b" } = await chrome.storage.sync.get("defaultColor");
  return defaultColor;
}

function tryRestoreAll() {
  if (annotations.length === 0) return;
  annotations.forEach((ann) => {
    if (document.querySelector(`.wa-highlight[data-ann-id="${ann.id}"]`)) return;
    try {
        const container = getElementByXPath(ann.containerPath);
        if (!container) return;
        const range = createRangeFromGlobalOffset(container, ann.startGlobalOffset, ann.endGlobalOffset);
        if (range && !range.collapsed) {
             const foundText = range.toString().replace(/\s+/g, ' ').trim();
             const savedText = ann.text.replace(/\s+/g, ' ').trim();
             if (foundText.includes(savedText) || savedText.includes(foundText) || foundText.length > 0) {
                 createHighlightElement(range, ann.color, ann.id);
             }
        }
    } catch (e) {}
  });
  updateMinimap();
}

function createHighlightElement(range, color, id) {
  if (!range || range.collapsed) return null;
  const span = document.createElement("span");
  span.className = "wa-highlight";
  span.style.backgroundColor = color;
  span.dataset.annId = id;
  span.title = "Click to edit";
  try { range.surroundContents(span); } 
  catch (e) { 
      try { span.appendChild(range.extractContents()); range.insertNode(span); } 
      catch (err) { return null; }
  }
  span.addEventListener("click", (e) => {
    e.stopPropagation(); e.preventDefault();
    openNoteBubble(span);
  });
  return span;
}

async function addAnnotation(range, noteText = "", specificColor = null) {
  const color = specificColor || (await getDefaultColor());
  const text = range.toString();
  const id = `ann_${Date.now()}`;
  
  let container = range.commonAncestorContainer;
  while (container && container.nodeType !== Node.ELEMENT_NODE) container = container.parentNode;
  
  const containerPath = getElementXPath(container);
  const startGlobalOffset = getGlobalOffset(container, range.startContainer, range.startOffset);
  const endGlobalOffset = getGlobalOffset(container, range.endContainer, range.endOffset);

  const span = createHighlightElement(range, color, id);
  if (span) {
    annotations.push({
      id: id, color: color, text: text, 
      containerPath: containerPath, startGlobalOffset: startGlobalOffset, endGlobalOffset: endGlobalOffset,
      note: noteText, tags: [], date: new Date().toLocaleString()
    });
    await saveAnnotations();
    return id;
  }
  return null;
}

// ==========================================
// 7. UI: POPUP MENU
// ==========================================
document.addEventListener("mouseup", (e) => {
  if (e.target.closest(".wa-popup-menu") || e.target.closest(".wa-note-bubble") || 
      e.target.closest(".wa-sidebar") || e.target.closest(".wa-sidebar-toggle")) return;
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.toString().trim().length === 0) {
    if (popupMenu) popupMenu.remove();
    return;
  }
  showPopupMenu(sel.getRangeAt(0));
});

function showPopupMenu(range) {
  if (popupMenu) popupMenu.remove();
  popupMenu = document.createElement("div");
  popupMenu.className = "wa-popup-menu";
  
  POPUP_COLORS.forEach((color) => {
    const btn = document.createElement("div");
    btn.className = "wa-color-btn";
    btn.style.backgroundColor = color;
    btn.onclick = async () => {
      await addAnnotation(range, "", color);
      window.getSelection().removeAllRanges();
      popupMenu.remove();
    };
    popupMenu.appendChild(btn);
  });

  const btnNote = document.createElement("button");
  btnNote.className = "wa-note-btn";
  btnNote.textContent = "Add Note";
  btnNote.onclick = async () => {
    const id = await addAnnotation(range);
    window.getSelection().removeAllRanges();
    popupMenu.remove();
    const span = document.querySelector(`.wa-highlight[data-ann-id="${id}"]`);
    if (span) openNoteBubble(span);
  };
  popupMenu.appendChild(btnNote);
  document.body.appendChild(popupMenu);

  const rect = range.getBoundingClientRect();
  popupMenu.style.top = `${window.scrollY + rect.top - 50}px`;
  popupMenu.style.left = `${window.scrollX + rect.left}px`;
}

// ==========================================
// 8. UI: NOTE BUBBLE (WITH PAUSE/RESUME)
// ==========================================
function openNoteBubble(spanEl) {
  if (noteBubble) noteBubble.remove();
  const id = spanEl.dataset.annId;
  const ann = annotations.find((a) => a.id === id);
  if (!ann) return;
  if (!ann.tags) ann.tags = [];

  noteBubble = document.createElement("div");
  noteBubble.className = "wa-note-bubble";

  let tagsHtml = '<div class="wa-tags-container" style="display:flex; gap:5px; margin-bottom:8px; flex-wrap:wrap;">';
  TAGS_OPTS.forEach((tag) => {
    const isActive = ann.tags.includes(tag);
    tagsHtml += `<span class="wa-tag-pill ${isActive ? "active" : ""}" style="font-size:11px; padding:3px 8px; border-radius:12px; cursor:pointer; border:1px solid #ccc; background:${isActive ? "#e3f2fd" : "#fff"}; color:${isActive ? "#1976d2" : "#666"}; user-select:none;">${tag}</span>`;
  });
  tagsHtml += "</div>";

  noteBubble.innerHTML = `
    ${tagsHtml}
    <div style="display:flex; align-items:center; gap:5px; margin-bottom:5px;">
        <button class="wa-btn-speak" title="Read/Pause" style="background:none; border:none; cursor:pointer; font-size:16px;">🔊</button>
        <span style="font-size:10px; color:#999;">Read Aloud</span>
    </div>
    <textarea placeholder="Write a note ...">${ann.note || ""}</textarea>
    <div class="wa-note-buttons">
      <button class="wa-btn-delete">Delete</button>
      <button class="wa-btn-save">Save</button>
    </div>
  `;
  noteBubble.addEventListener("mouseup", (e) => e.stopPropagation());

  // Audio Handler (Pause/Resume)
  const speakBtn = noteBubble.querySelector(".wa-btn-speak");
  speakBtn.onclick = () => handleAudio(ann.text, speakBtn);

  // Tag Handlers
  const pills = noteBubble.querySelectorAll(".wa-tag-pill");
  pills.forEach((pill, idx) => {
    pill.onclick = async () => {
      const tag = TAGS_OPTS[idx];
      if (ann.tags.includes(tag)) {
        ann.tags = ann.tags.filter(t => t !== tag);
        pill.style.background = "#fff";
        pill.style.color = "#666";
      } else {
        ann.tags.push(tag);
        pill.style.background = "#e3f2fd";
        pill.style.color = "#1976d2";
      }
      await saveAnnotations();
    };
  });

  noteBubble.querySelector(".wa-btn-save").onclick = async () => {
    ann.note = noteBubble.querySelector("textarea").value;
    await saveAnnotations();
    noteBubble.remove();
    noteBubble = null;
  };

  noteBubble.querySelector(".wa-btn-delete").onclick = async () => {
    const parent = spanEl.parentNode;
    while (spanEl.firstChild) parent.insertBefore(spanEl.firstChild, spanEl);
    parent.removeChild(spanEl);
    annotations = annotations.filter((a) => a.id !== id);
    await saveAnnotations();
    noteBubble.remove();
    noteBubble = null;
    updateSidebar();
    updateMinimap();
  };

  document.body.appendChild(noteBubble);
  const rect = spanEl.getBoundingClientRect();
  noteBubble.style.top = `${window.scrollY + rect.bottom + 10}px`;
  noteBubble.style.left = `${window.scrollX + rect.left}px`;
}

// ==========================================
// 9. UI: SIDEBAR (PREMIUM FOCUS + PDF + AUDIO)
// ==========================================
function createSidebarElements() {
  if (document.querySelector(".wa-sidebar")) return;

  // 1. INJECT CSS FOR PREMIUM FEATURES
  const style = document.createElement('style');
  style.innerHTML = `
    /* Premium Focus Mode Overlay */
    .wa-focus-overlay {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.9); /* Deep Dark */
      z-index: 9990;
      backdrop-filter: blur(2px);
      pointer-events: none; opacity: 0; transition: opacity 0.3s ease-in-out;
    }
    .wa-focus-active .wa-focus-overlay { opacity: 1; pointer-events: auto; }
    
    /* Neon Glow Highlight */
    .wa-focus-active .wa-highlight {
      position: relative; z-index: 9991;
      box-shadow: 0 0 20px rgba(255, 255, 255, 0.6), 0 0 10px currentColor;
      border-radius: 4px;
      transition: transform 0.2s;
    }
    .wa-focus-active .wa-highlight:hover { transform: scale(1.05); z-index: 9992; }
  `;
  document.head.appendChild(style);

  // Overlay Element
  const overlay = document.createElement("div");
  overlay.className = "wa-focus-overlay";
  document.body.appendChild(overlay);

  // 2. SIDEBAR STRUCTURE
  const toggleBtn = document.createElement("button");
  toggleBtn.className = "wa-sidebar-toggle";
  toggleBtn.textContent = "NOTES";
  toggleBtn.onclick = toggleSidebar;
  document.body.appendChild(toggleBtn);

  const sidebar = document.createElement("div");
  sidebar.className = "wa-sidebar";
  
  sidebar.innerHTML = `
    <div class="wa-sidebar-header">
      <div class="wa-header-top">
        <h3>Annotations (<span id="wa-count">0</span>)</h3>
        <button class="wa-close-btn" id="wa-close-sidebar">&times;</button>
      </div>
      
      <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
        <span style="font-size:12px; color:#666; padding-top:5px;">Tools:</span>
        <button id="wa-btn-focus" style="background:#2196f3; color:white; border:none; padding:4px 8px; border-radius:4px; font-size:11px; cursor:pointer;">🔦 Focus Mode</button>
      </div>

      <input type="text" id="wa-search-input" class="wa-search-box" placeholder="Search notes ...">
    </div>
    
    <div class="wa-sidebar-content" id="wa-sidebar-list"></div>
    
    <div class="wa-sidebar-footer">
      <button class="wa-btn-copy-all" id="wa-btn-copy">Copy</button>
      <button class="wa-btn-pdf" id="wa-btn-pdf" style="background:#ef5350; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer;">PDF</button>
      <button class="wa-btn-clear-all" id="wa-btn-clear">Delete All</button>
    </div>
  `;

  // EVENT LISTENERS
  sidebar.querySelector("#wa-close-sidebar").onclick = toggleSidebar;
  
  // Focus Mode Toggle
  sidebar.querySelector("#wa-btn-focus").onclick = () => {
      document.body.classList.toggle("wa-focus-active");
      const btn = sidebar.querySelector("#wa-btn-focus");
      if(document.body.classList.contains("wa-focus-active")){
          btn.style.background = "#ff9800";
          btn.textContent = "🔆 Exit Focus";
      } else {
          btn.style.background = "#2196f3";
          btn.textContent = "🔦 Focus Mode";
      }
  };

  sidebar.querySelector("#wa-search-input").addEventListener("input", (e) => updateSidebar(e.target.value));
  
  sidebar.querySelector("#wa-btn-copy").onclick = async () => {
    if (!annotations.length) return;
    const txt = annotations.map(a => `"${a.text}" ${a.note ? `\nNote: ${a.note}` : ""}`).join("\n\n");
    await navigator.clipboard.writeText(txt);
    alert("Copied!");
  };
  
  sidebar.querySelector("#wa-btn-pdf").onclick = downloadPDF;

  sidebar.querySelector("#wa-btn-clear").onclick = async () => {
    if (confirm("Delete All?")) {
      annotations = [];
      await saveAnnotations();
      location.reload();
    }
  };
  document.body.appendChild(sidebar);
  updateSidebar();
}

function toggleSidebar() {
  const sidebar = document.querySelector(".wa-sidebar");
  sidebarOpen = !sidebarOpen;
  sidebar.classList.toggle("open", sidebarOpen);
  document.querySelector(".wa-sidebar-toggle").style.right = sidebarOpen ? "300px" : "0";
}

function updateSidebar(searchTerm = "") {
  const list = document.getElementById("wa-sidebar-list");
  if (!list) return;
  const filtered = annotations.filter(a => (a.text || "").toLowerCase().includes(searchTerm.toLowerCase()));
  document.getElementById("wa-count").textContent = annotations.length;
  list.innerHTML = "";
  
  filtered.forEach(ann => {
    const div = document.createElement("div");
    div.className = "wa-sidebar-card";
    div.style.borderLeft = `4px solid ${ann.color}`;
    
    // Sidebar Item with Audio
    div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:start;">
            <div class="wa-card-text">"${ann.text}"</div>
            <button class="wa-card-speak" title="Read/Pause" style="background:none; border:none; cursor:pointer; opacity:0.6;">🔊</button>
        </div>
        ${ann.note ? `<div class="wa-card-note">${ann.note}</div>` : ""}
    `;
    
    // Scroll to Highlight
    div.onclick = (e) => {
        if(e.target.classList.contains('wa-card-speak')) return;
        const el = document.querySelector(`.wa-highlight[data-ann-id="${ann.id}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    // Audio Handler in Sidebar
    const speakBtn = div.querySelector(".wa-card-speak");
    speakBtn.onclick = (e) => {
        e.stopPropagation();
        handleAudio(ann.text, speakBtn);
    };

    list.appendChild(div);
  });
}

function createMinimapContainer() {
  if (document.getElementById("wa-minimap")) return;
  const m = document.createElement("div");
  m.id = "wa-minimap";
  m.style.cssText = "position:fixed; top:0; right:0; width:14px; height:100vh; z-index:9999; pointer-events:none;";
  document.body.appendChild(m);
}

function updateMinimap() {
  const c = document.getElementById("wa-minimap");
  if (!c) return;
  c.innerHTML = "";
  const totalH = document.documentElement.scrollHeight;
  annotations.forEach(ann => {
    const el = document.querySelector(`.wa-highlight[data-ann-id="${ann.id}"]`);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const topP = ((window.scrollY + rect.top) / totalH) * 100;
    const mark = document.createElement("div");
    mark.style.cssText = `position:absolute; left:2px; width:10px; height:4px; background:${ann.color}; top:${topP}%; cursor:pointer; pointer-events:auto;`;
    mark.onclick = () => el.scrollIntoView({ behavior: "smooth", block: "center" });
    c.appendChild(mark);
  });
}