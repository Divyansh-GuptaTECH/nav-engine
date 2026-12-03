// Open the NavEngine Side Panel automatically when the user clicks the extension icon
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('NavEngine sidePanel setup failed:', err));
