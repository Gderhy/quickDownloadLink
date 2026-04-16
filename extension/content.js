let clickToDownloadActive = false;

// Load saved state on injection
chrome.storage.local.get("clickToDownload", (data) => {
  clickToDownloadActive = !!data.clickToDownload;
  if (clickToDownloadActive) enableMode();
});

// Listen for toggle and notify messages from background
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "toggle-mode") {
    clickToDownloadActive = message.active;
    if (clickToDownloadActive) {
      enableMode();
    } else {
      disableMode();
    }
  }
  if (message.type === "notify") {
    showToast(message.message);
  }
});

function handleLinkClick(e) {
  if (!clickToDownloadActive) return;

  const link = e.target.closest("a[href]");
  if (!link) return;

  const href = link.href;
  if (!href || href.startsWith("javascript:") || href.startsWith("#")) return;

  e.preventDefault();
  e.stopPropagation();

  chrome.runtime.sendMessage({ type: "download-url", url: href });
}

function enableMode() {
  document.addEventListener("click", handleLinkClick, true);
  document.body && document.body.classList.add("qdl-active");
}

function disableMode() {
  document.removeEventListener("click", handleLinkClick, true);
  document.body && document.body.classList.remove("qdl-active");
}

// Brief toast notification
function showToast(text) {
  const toast = document.createElement("div");
  toast.textContent = text;
  toast.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 2147483647;
    background: #1e293b; color: #e2e8f0; font: 13px/1.4 system-ui, sans-serif;
    padding: 10px 16px; border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,.4);
    pointer-events: none; opacity: 0; transition: opacity .2s;
    max-width: 320px; word-break: break-all;
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = "1"; });
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Inject cursor style when mode is active
const style = document.createElement("style");
style.textContent = `
  body.qdl-active a[href] {
    cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path fill="%232563eb" d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm-1 14.5v-5H8l4-5 4 5h-3v5h-2z"/></svg>') 10 10, pointer !important;
  }
`;
document.head.appendChild(style);
