const colors = ["#ffeb3b", "#a5d6a7", "#90caf9", "#f8bbd0", "#ffcc80"];
const container = document.getElementById("colors");
const statusDiv = document.getElementById("status");
const STORE_KEY = "web_annotator_store";

// ---------- Render Colors ----------
chrome.storage.sync.get({ defaultColor: colors[0] }, (data) => {
  renderColors(data.defaultColor);
});

function renderColors(selected) {
  container.innerHTML = "";
  colors.forEach(c => {
    const div = document.createElement("div");
    div.className = "color";
    div.style.background = c;
    if (c === selected) div.classList.add("selected"); // ✅ fixed
    div.onclick = () => {
      chrome.storage.sync.set({ defaultColor: c });
      renderColors(c);
    };
    container.appendChild(div);
  });
}

// ---------- Export Notes ----------
document.getElementById("exportBtn").onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) return;

  const pageKey = new URL(tab.url).origin + new URL(tab.url).pathname;

  const { [STORE_KEY]: store = {} } = await chrome.storage.local.get(STORE_KEY);
  const annotations = store[pageKey] || [];

  if (!annotations.length) {
    statusDiv.textContent = "No notes on this page!";
    statusDiv.style.color = "red";
    return;
  }

  let text = `Notes from: ${tab.title}\n${tab.url}\n\n`;

  annotations.forEach((ann, i) => {
    text += `${i + 1}. "${ann.text}"\n`;
    if (ann.note) text += `   Note: ${ann.note}\n`;
    if (ann.tags?.length) text += `   Tags: ${ann.tags.join(", ")}\n`;
    text += "\n";
  });

  await navigator.clipboard.writeText(text);
  statusDiv.textContent = "Copied to clipboard!";
  statusDiv.style.color = "green";
  setTimeout(() => (statusDiv.textContent = ""), 2000);
};
