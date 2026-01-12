// MUST MATCH the key in contentScript.js
const STORE_KEY = "web_annotator_store_v5"; 

document.addEventListener("DOMContentLoaded", loadAllNotes);
document.getElementById("global-search").addEventListener("input", filterNotes);
document.getElementById("tag-filter").addEventListener("change", filterNotes);
document.getElementById("refresh-btn").addEventListener("click", loadAllNotes);
document.getElementById("pdf-btn").addEventListener("click", () => window.print());
document.getElementById("md-btn").addEventListener("click", copyMarkdown);

let allAnnotations = [];

// --- LOAD ALL NOTES ---
async function loadAllNotes() {
  const list = document.getElementById("notes-list");
  list.innerHTML = '<p style="text-align:center; color:#666;">Loading notes ...</p>';
  try {
    const data = await chrome.storage.local.get(STORE_KEY);
    const store = data[STORE_KEY] || {};
    allAnnotations = [];
    const uniqueTags = new Set();

    Object.keys(store).forEach((url) => {
      const pageNotes = store[url];
      if (Array.isArray(pageNotes)) {
        pageNotes.forEach((ann) => {
          if (ann.tags && Array.isArray(ann.tags)) {
            ann.tags.forEach((t) => uniqueTags.add(t));
          }
          allAnnotations.push({
            url,
            id: ann.id || Math.random().toString(),
            text: ann.text || "No Text",
            note: ann.note || "",
            color: ann.color || "#ffeb3b",
            tags: ann.tags || [],
            date: ann.date || "Unknown Date"
          });
        });
      }
    });

    // Update tag filter
    const filterSelect = document.getElementById("tag-filter");
    const currentVal = filterSelect.value;
    filterSelect.innerHTML = '<option value="all">All Tags</option>';
    uniqueTags.forEach((tag) => {
      const option = document.createElement("option");
      option.value = tag;
      option.textContent = tag;
      filterSelect.appendChild(option);
    });
    if (currentVal) filterSelect.value = currentVal;

    // Update stats
    document.getElementById("total-notes").textContent = allAnnotations.length;
    document.getElementById("total-sites").textContent = Object.keys(store).length;
    document.getElementById("total-tags").textContent = uniqueTags.size;

    renderNotes(allAnnotations);
  } catch (err) {
    console.error("Dashboard Error:", err);
  }
}

// --- RENDER NOTES ---
function renderNotes(notesToRender) {
  const list = document.getElementById("notes-list");
  list.innerHTML = "";
  if (notesToRender.length === 0) {
    list.innerHTML = '<div class="empty-state">No notes found.</div>';
    return;
  }

  notesToRender.sort((a, b) => new Date(b.date) - new Date(a.date));

  notesToRender.forEach((item) => {
    const card = document.createElement("div");
    card.className = "note-card";
    card.style.borderLeftColor = item.color;

    const tagsHtml = item.tags
      .map((t) => `<span class="tag-badge">${t}</span>`)
      .join("");

    // Safe Text for Deep Link
    const safeText = encodeURIComponent(item.text.substring(0, 150));
    const deepLink = `${item.url}#:~:text=${safeText}`;

    // Clean URL
    let displayUrl = item.url;
    try {
        const u = new URL(item.url);
        displayUrl = u.hostname;
    } catch(e) {}

    card.innerHTML = `
      <div class="site-info">
        <span>${item.date}</span>
        <a href="${deepLink}" target="_blank" class="site-link" title="Jump to page">${displayUrl}</a>
      </div>
      <div class="tags-row">${tagsHtml}</div>
      <div class="highlight-text" style="margin-top:10px;">"${item.text}"</div>
      ${item.note ? `<div class="user-note">${item.note}</div>` : ""}
      <button class="delete-btn" title="Delete Note">&times;</button>
    `;

    card.querySelector(".delete-btn").onclick = async () => {
      if (confirm("Delete this note?")) {
        await deleteNote(item.url, item.id);
        loadAllNotes();
      }
    };

    list.appendChild(card);
  });
}

// --- FILTER NOTES ---
function filterNotes() {
  const searchTerm = document.getElementById("global-search").value.toLowerCase();
  const tagFilter = document.getElementById("tag-filter").value;

  const filtered = allAnnotations.filter((item) => {
    const matchesSearch =
      (item.text && item.text.toLowerCase().includes(searchTerm)) ||
      (item.note && item.note.toLowerCase().includes(searchTerm));
    const matchesTag = tagFilter === "all" || (item.tags && item.tags.includes(tagFilter));
    return matchesSearch && matchesTag;
  });

  renderNotes(filtered);
}

// --- COPY AS MARKDOWN ---
function copyMarkdown() {
  let md = "# My Web Notes\n\n";
  const searchTerm = document.getElementById("global-search").value.toLowerCase();
  const tagFilter = document.getElementById("tag-filter").value;

  const filtered = allAnnotations.filter((item) => {
    const matchesSearch =
      item.text.toLowerCase().includes(searchTerm) ||
      item.note.toLowerCase().includes(searchTerm);
    const matchesTag = tagFilter === "all" || (item.tags && item.tags.includes(tagFilter));
    return matchesSearch && matchesTag;
  });

  if (filtered.length === 0) {
    alert("No notes to copy!");
    return;
  }

  filtered.forEach((n) => {
    md += `### [Source: ${new URL(n.url).hostname}](${n.url})\n`;
    md += `> ${n.text}\n\n`;
    if (n.note) md += `**Note:** ${n.note}\n\n`;
    if (n.tags.length > 0) md += `*Tags: ${n.tags.join(", ")}*\n\n`;
    md += `---\n`;
  });

  navigator.clipboard.writeText(md).then(() => {
    const btn = document.getElementById("md-btn");
    const originalText = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => (btn.textContent = originalText), 2000);
  });
}

// --- DELETE NOTE ---
async function deleteNote(pageUrl, annId) {
  const data = await chrome.storage.local.get(STORE_KEY);
  let store = data[STORE_KEY] || {};
  if (store[pageUrl]) {
    store[pageUrl] = store[pageUrl].filter((ann) => ann.id !== annId);
    if (store[pageUrl].length === 0) delete store[pageUrl];
    await chrome.storage.local.set({ [STORE_KEY]: store });
  }
}