// Injects a "Find email & phone" button on LinkedIn profile pages.
// LinkedIn is a single-page app with unstable class names, so this reads
// the most stable signals available (h1 for name, the first line under it
// for headline/company) rather than relying on specific CSS classes.

const BUTTON_ID = "prospect-finder-button";
const RESULT_ID = "prospect-finder-result";

function cleanProfileUrl() {
  const url = new URL(location.href);
  return `${url.origin}${url.pathname}`.replace(/\/$/, "");
}

function extractLead() {
  const h1 = document.querySelector("h1");
  const name = h1?.innerText?.trim() || "";
  const [firstName, ...rest] = name.split(/\s+/);
  const lastName = rest.join(" ");

  // Best-effort: the element right after the name heading is usually the
  // headline ("Title at Company"). Fall back gracefully if not found.
  let company = "";
  const headline = h1?.parentElement?.querySelector("div.text-body-medium")?.innerText?.trim();
  if (headline) {
    const atMatch = headline.match(/\bat\s+(.+)$/i);
    if (atMatch) company = atMatch[1].trim();
  }

  return {
    linkedinUrl: cleanProfileUrl(),
    firstName,
    lastName,
    name,
    company,
  };
}

function renderResultBox(anchor) {
  let box = document.getElementById(RESULT_ID);
  if (!box) {
    box = document.createElement("div");
    box.id = RESULT_ID;
    anchor.insertAdjacentElement("afterend", box);
  }
  return box;
}

function copyToClipboard(text) {
  navigator.clipboard?.writeText(text).catch(() => {});
}

function showResult(anchor, { email, phone }) {
  const box = renderResultBox(anchor);
  box.innerHTML = "";

  const makeRow = (label, value) => {
    const row = document.createElement("div");
    row.className = "prospect-finder-row";
    const text = document.createElement("span");
    text.textContent = value ? `${label}: ${value}` : `${label}: not found`;
    row.appendChild(text);
    if (value) {
      const copyBtn = document.createElement("button");
      copyBtn.textContent = "Copy";
      copyBtn.className = "prospect-finder-copy";
      copyBtn.addEventListener("click", () => copyToClipboard(value));
      row.appendChild(copyBtn);
    }
    return row;
  };

  box.appendChild(makeRow("Email", email));
  box.appendChild(makeRow("Phone", phone));
}

function showError(anchor, message) {
  const box = renderResultBox(anchor);
  box.innerHTML = "";
  const row = document.createElement("div");
  row.className = "prospect-finder-row prospect-finder-error";
  row.textContent = message;
  box.appendChild(row);
}

function injectButton() {
  if (document.getElementById(BUTTON_ID)) return;
  const h1 = document.querySelector("h1");
  if (!h1) return;

  const button = document.createElement("button");
  button.id = BUTTON_ID;
  button.textContent = "Find email & phone";
  button.addEventListener("click", () => {
    const lead = extractLead();
    button.disabled = true;
    button.textContent = "Looking up...";

    chrome.runtime.sendMessage({ type: "ENRICH_LEAD", lead }, (response) => {
      button.disabled = false;
      button.textContent = "Find email & phone";

      if (chrome.runtime.lastError) {
        showError(button, "Extension error — try reloading the page.");
        return;
      }
      if (!response?.ok) {
        showError(button, response?.error || "Lookup failed.");
        return;
      }
      showResult(button, response.result);
    });
  });

  h1.insertAdjacentElement("afterend", button);
}

const observer = new MutationObserver(() => injectButton());
observer.observe(document.body, { childList: true, subtree: true });
injectButton();
