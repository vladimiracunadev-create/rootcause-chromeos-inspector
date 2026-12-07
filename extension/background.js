// Service worker mínimo: abre el panel interno. No captura nada por su cuenta.
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
});
