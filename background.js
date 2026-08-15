import { enrichLead, ProviderError } from "./lib/providers.js";
import { getSettings, getCached, setCached } from "./lib/storage.js";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "ENRICH_LEAD") return false;

  (async () => {
    const lead = message.lead;
    try {
      const cached = await getCached(lead);
      if (cached && !message.skipCache) {
        sendResponse({ ok: true, result: cached, cached: true });
        return;
      }

      const settings = await getSettings();
      const result = await enrichLead(lead, settings);
      await setCached(lead, result);
      sendResponse({ ok: true, result, cached: false });
    } catch (err) {
      const message =
        err instanceof ProviderError
          ? err.message
          : `Unexpected error: ${err?.message || err}`;
      sendResponse({ ok: false, error: message, status: err?.status });
    }
  })();

  return true; // keep the message channel open for the async response
});
