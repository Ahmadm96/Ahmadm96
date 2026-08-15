// Thin wrapper around chrome.storage.local for settings and a lookup cache.
// Cache is keyed by lead identity so re-looking-up the same person (e.g.
// re-opening a LinkedIn tab) doesn't burn another provider credit.

const SETTINGS_KEY = "settings";
const CACHE_KEY = "cache";
const CACHE_MAX_ENTRIES = 500;

export async function getSettings() {
  const { [SETTINGS_KEY]: settings } = await chrome.storage.local.get(SETTINGS_KEY);
  return settings || { provider: "lusha", apiKey: "" };
}

export async function saveSettings(settings) {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

function cacheKeyFor(lead) {
  return (lead.linkedinUrl || lead.email || `${lead.firstName || ""}|${lead.lastName || ""}|${lead.company || ""}`)
    .toLowerCase()
    .trim();
}

export async function getCached(lead) {
  const { [CACHE_KEY]: cache } = await chrome.storage.local.get(CACHE_KEY);
  if (!cache) return undefined;
  return cache[cacheKeyFor(lead)];
}

export async function setCached(lead, result) {
  const { [CACHE_KEY]: cache } = await chrome.storage.local.get(CACHE_KEY);
  const next = cache || {};
  next[cacheKeyFor(lead)] = { ...result, cachedAt: Date.now() };

  const keys = Object.keys(next);
  if (keys.length > CACHE_MAX_ENTRIES) {
    keys
      .sort((a, b) => next[a].cachedAt - next[b].cachedAt)
      .slice(0, keys.length - CACHE_MAX_ENTRIES)
      .forEach((k) => delete next[k]);
  }

  await chrome.storage.local.set({ [CACHE_KEY]: next });
}
