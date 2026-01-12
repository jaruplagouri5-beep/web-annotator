chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: "wa-highlight",
        title: "Highlight Selection",
        contexts: ["selection"]
      });
    });
  });
  
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "wa-highlight" && tab.id) {
      chrome.tabs.sendMessage(tab.id, { type: "HIGHLIGHT_SELECTION" });
    }
  });
  
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "OPEN_DASHBOARD") {
      const dashboardUrl = chrome.runtime.getURL("dashboard.html");
      chrome.tabs.create({ url: dashboardUrl });
    }
  });