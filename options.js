import { getSettings, saveSettings } from "./lib/storage.js";

const providerEl = document.getElementById("provider");
const apiKeyEl = document.getElementById("apiKey");
const statusEl = document.getElementById("status");

function showStatus(text, ok) {
  statusEl.textContent = text;
  statusEl.className = ok ? "ok" : "err";
  setTimeout(() => {
    statusEl.textContent = "";
    statusEl.className = "";
  }, 3000);
}

(async () => {
  const settings = await getSettings();
  providerEl.value = settings.provider || "lusha";
  apiKeyEl.value = settings.apiKey || "";
})();

document.getElementById("save").addEventListener("click", async () => {
  const provider = providerEl.value;
  const apiKey = apiKeyEl.value.trim();

  if (!apiKey) {
    showStatus("Enter an API key before saving.", false);
    return;
  }

  await saveSettings({ provider, apiKey });
  showStatus("Saved.", true);
});
