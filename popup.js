const leadsEl = document.getElementById("leads");
const runBtn = document.getElementById("runBtn");
const exportBtn = document.getElementById("exportBtn");
const summaryEl = document.getElementById("summary");
const table = document.getElementById("resultsTable");
const tbody = document.getElementById("resultsBody");
const settingsLink = document.getElementById("settingsLink");

settingsLink.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\//i;

function parseLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return null;

  if (URL_RE.test(trimmed)) {
    return { linkedinUrl: trimmed.replace(/\/$/, ""), label: trimmed };
  }
  if (EMAIL_RE.test(trimmed)) {
    return { email: trimmed, label: trimmed };
  }

  // "Jane Doe, Acme Inc" / "Jane Doe at Acme Inc" / just "Jane Doe"
  const parts = trimmed.split(/,| at /i).map((p) => p.trim()).filter(Boolean);
  const [namePart, company] = parts;
  const [firstName, ...rest] = (namePart || "").split(/\s+/);
  const lastName = rest.join(" ");

  return { firstName, lastName, company, label: trimmed };
}

function enrichOne(lead) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "ENRICH_LEAD", lead }, (response) => {
      if (chrome.runtime.lastError) {
        resolve({ ok: false, error: "Extension error." });
        return;
      }
      resolve(response);
    });
  });
}

let lastResults = [];

function addRow(label, response) {
  const tr = document.createElement("tr");
  const leadCell = document.createElement("td");
  leadCell.textContent = label;
  tr.appendChild(leadCell);

  if (response?.ok) {
    const emailCell = document.createElement("td");
    emailCell.textContent = response.result.email || "-";
    const phoneCell = document.createElement("td");
    phoneCell.textContent = response.result.phone || "-";
    tr.appendChild(emailCell);
    tr.appendChild(phoneCell);
  } else {
    const errCell = document.createElement("td");
    errCell.colSpan = 2;
    errCell.className = "status-err";
    errCell.textContent = response?.error || "Not found";
    tr.appendChild(errCell);
  }

  tbody.appendChild(tr);
}

runBtn.addEventListener("click", async () => {
  const lines = leadsEl.value.split("\n");
  const leads = lines.map(parseLine).filter(Boolean);

  if (leads.length === 0) {
    summaryEl.textContent = "Paste at least one lead first.";
    return;
  }

  runBtn.disabled = true;
  exportBtn.disabled = true;
  tbody.innerHTML = "";
  table.style.display = "table";
  lastResults = [];

  let done = 0;
  let found = 0;
  summaryEl.textContent = `Looking up ${leads.length} lead(s)...`;

  // Sequential, not parallel: respects provider rate limits and avoids
  // burning credits fast if something's misconfigured.
  for (const lead of leads) {
    const response = await enrichOne(lead);
    done += 1;
    if (response?.ok && (response.result.email || response.result.phone)) found += 1;

    addRow(lead.label, response);
    lastResults.push({ lead: lead.label, response });
    summaryEl.textContent = `${done}/${leads.length} looked up, ${found} found`;
  }

  runBtn.disabled = false;
  exportBtn.disabled = lastResults.length === 0;
});

function toCsv(rows) {
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["Lead", "Email", "Phone", "Status"].join(",");
  const lines = rows.map(({ lead, response }) => {
    if (response?.ok) {
      return [lead, response.result.email, response.result.phone, "found"].map(escape).join(",");
    }
    return [lead, "", "", response?.error || "not found"].map(escape).join(",");
  });
  return [header, ...lines].join("\n");
}

exportBtn.addEventListener("click", () => {
  const csv = toCsv(lastResults);
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "prospects.csv";
  a.click();
  URL.revokeObjectURL(url);
});
