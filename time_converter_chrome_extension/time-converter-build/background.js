/**
 * Background Service Worker for Time Zone Converter Chrome Extension
 * Handles context menu creation and messaging between components
 */

// Context menu item ID
const CONTEXT_MENU_ID = 'convert-to-ist';

/**
 * Initialize the extension when installed
 */
chrome.runtime.onInstalled.addListener(() => {
  console.log('Time Zone Converter extension installed');
  createContextMenu();
});

/**
 * Create context menu for text selection
 */
function createContextMenu() {
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: 'Convert to IST',
    contexts: ['selection'],
    documentUrlPatterns: ['http://*/*', 'https://*/*']
  });
}

/**
 * Handle context menu clicks
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID && info.selectionText) {
    try {
      // Ensure content script is loaded before sending message
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['libs/moment.min.js', 'libs/moment-timezone.min.js', 'content-script.js']
      });
      
      // Small delay to ensure script is ready
      setTimeout(() => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'convertSelectedText',
          text: info.selectionText
        }).catch(error => {
          console.log('Content script not ready, handling conversion in background');
          // Fallback: show simple alert with basic conversion
          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: showBasicConversion,
            args: [info.selectionText]
          });
        });
      }, 100);
    } catch (error) {
      console.error('Failed to inject content script:', error);
      // Fallback: show simple alert
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: showBasicConversion,
        args: [info.selectionText]
      });
    }
  }
});

/**
 * Fallback function to show basic conversion
 * @param {string} text - Text to convert
 */
function showBasicConversion(text) {
  alert(`Time Converter Extension\n\nSelected text: "${text}"\n\nPlease visit a page with the extension loaded for full conversion features, or use the extension popup for manual conversion.`);
}

/**
 * Handle messages from content script
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'logConversion') {
    // Log conversion for statistics
    console.log('Time conversion:', request.originalText, '->', request.convertedTime);
  }
});

/**
 * Show alert with converted time (handled by content script)
 * This is kept for future extension if notifications permission is added
 */
function showNotification(originalText, convertedTime, timezone) {
  console.log(`Time converted: ${originalText} -> ${convertedTime} (from ${timezone})`);
}
