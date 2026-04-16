const toggle = document.getElementById("toggle");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");

// Load current state
chrome.storage.local.get("clickToDownload", (data) => {
  const isActive = !!data.clickToDownload;
  toggle.checked = isActive;
  updateStatus(isActive);
});

// Handle toggle change
toggle.addEventListener("change", () => {
  const isActive = toggle.checked;
  chrome.storage.local.set({ clickToDownload: isActive });
  updateStatus(isActive);
});

function updateStatus(isActive) {
  if (isActive) {
    statusDot.classList.add("active");
    statusText.textContent = "Mode on — clicking links will download them";
  } else {
    statusDot.classList.remove("active");
    statusText.textContent = "Mode off — links behave normally";
  }
}
