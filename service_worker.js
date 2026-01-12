chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "annotate",
    title: "Add highlight",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "annotate" && tab?.id) {
    chrome.tabs.sendMessage(tab.id, { type: "HIGHLIGHT_SELECTION" });
  }
});