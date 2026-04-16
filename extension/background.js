// Create right-click context menu item for links
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "quick-download-link",
    title: "Quick Download Link",
    contexts: ["link"]
  });
});

// Handle right-click context menu download
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "quick-download-link" && info.linkUrl) {
    smartDownload(info.linkUrl, tab.id);
  }
});

// Handle messages from content script (click-to-download mode)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "download-url" && message.url) {
    smartDownload(message.url, sender.tab?.id);
    sendResponse({ success: true });
  }
  // Keep channel open for async response
  return true;
});

// ─── Smart Download ────────────────────────────────────────────────────────────
// Fetches the URL using the browser's credentials (cookies) so authenticated
// pages like Moodle work. If the page is HTML with an embedded PDF, it extracts
// the real PDF URL and downloads that instead.

async function smartDownload(url, tabId) {
  try {
    const response = await fetch(url, {
      credentials: "include",   // send cookies → handles Moodle login sessions
      redirect: "follow"
    });

    const contentType = response.headers.get("content-type") || "";
    const finalUrl = response.url; // URL after any redirects

    // Case 1: The server directly returned a PDF (or redirected to one)
    if (isPdfResponse(contentType, finalUrl)) {
      downloadUrl(finalUrl);
      return;
    }

    // Case 2: HTML page — parse it to find an embedded/linked PDF
    if (contentType.includes("text/html")) {
      const html = await response.text();
      const pdfUrl = extractPdfUrl(html, finalUrl);
      if (pdfUrl) {
        downloadUrl(pdfUrl);
        notifyTab(tabId, `Downloading PDF: ${decodeURIComponent(pdfUrl.split("/").pop())}`);
        return;
      }
    }

    // Fallback: download whatever is at the URL as-is
    downloadUrl(url);

  } catch (err) {
    console.warn("[QuickDownload] fetch failed, falling back to direct download:", err);
    downloadUrl(url);
  }
}

function isPdfResponse(contentType, url) {
  if (contentType.includes("application/pdf")) return true;
  try {
    const path = new URL(url).pathname.toLowerCase();
    return path.endsWith(".pdf");
  } catch {
    return url.toLowerCase().includes(".pdf");
  }
}

function extractPdfUrl(html, baseUrl) {
  // 1. Moodle pluginfile.php pattern — most specific, try first
  //    e.g. https://moodle.concordia.ca/moodle/pluginfile.php/.../file.pdf
  const moodle = html.match(/["'](https?:\/\/[^"']*pluginfile\.php[^"']*\.pdf(?:\?[^"']*)?)/i);
  if (moodle) return resolveUrl(moodle[1], baseUrl);

  // 2. Any absolute URL ending in .pdf (iframe src, embed src, object data, anchor href)
  const absolutePdf = html.match(/["'](https?:\/\/[^"'\s]*\.pdf(?:\?[^"']*)?)/i);
  if (absolutePdf) return resolveUrl(absolutePdf[1], baseUrl);

  // 3. Relative src/data/href attributes pointing to a .pdf
  const relativePdf = html.match(/(?:src|data|href)=["']([^"']*\.pdf(?:\?[^"']*)?)/i);
  if (relativePdf) return resolveUrl(relativePdf[1], baseUrl);

  // 4. Google Docs / PDF viewer embed URLs — extract the wrapped URL
  //    e.g. https://docs.google.com/viewer?url=https%3A%2F%2F...%2Ffile.pdf
  const viewerUrl = html.match(/(?:src|data|href)=["'][^"']*(?:viewer\?|embed\?)(?:url|file)=([^"'&\s]+\.pdf[^"'&\s]*)/i);
  if (viewerUrl) return resolveUrl(decodeURIComponent(viewerUrl[1]), baseUrl);

  return null;
}

function resolveUrl(url, base) {
  try {
    return new URL(url, base).href;
  } catch {
    return url;
  }
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function downloadUrl(url) {
  chrome.downloads.download({
    url: url,
    conflictAction: "uniquify"
  });
}

function notifyTab(tabId, message) {
  if (!tabId) return;
  chrome.tabs.sendMessage(tabId, { type: "notify", message }).catch(() => {});
}

// Update extension icon badge to reflect active state
chrome.storage.onChanged.addListener((changes) => {
  if (changes.clickToDownload) {
    const isActive = changes.clickToDownload.newValue;
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        chrome.tabs.sendMessage(tab.id, {
          type: "toggle-mode",
          active: isActive
        }).catch(() => {});
      });
    });
  }
});
