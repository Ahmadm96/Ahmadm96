// Provider adapters for turning a "lead" (name/company/LinkedIn URL) into
// contact data, by calling the enrichment API the user already pays for.
// This tool has no contact data of its own — it's a thin client over
// Lusha's or Cognism's API, using credits from the user's own account.
//
// Endpoints/response shapes were pieced together from public Lusha/Cognism
// docs (help.cognism.com, docs.lusha.com) and may drift as those APIs
// version. If a call starts failing, check the response body in the
// extension's service worker console (chrome://extensions -> Prospect
// Finder -> "service worker") and adjust the endpoint/field names below —
// the rest of the extension only depends on the normalized
// { email, phone } shape returned by enrichLead().

const LUSHA_SEARCH_URL = "https://api.lusha.com/prospecting/contact/search";
const LUSHA_ENRICH_URL = "https://api.lusha.com/prospecting/contact/enrich";

const COGNISM_ENRICH_URL = "https://app.cognism.com/api/search/contact/enrich";
const COGNISM_REDEEM_URL = "https://app.cognism.com/api/search/contact/redeem";

class ProviderError extends Error {
  constructor(message, { status, body } = {}) {
    super(message);
    this.name = "ProviderError";
    this.status = status;
    this.body = body;
  }
}

function pick(...values) {
  return values.find((v) => v !== undefined && v !== null && v !== "");
}

// Pull the first non-empty value out of a set of plausible field-name
// variants, since the exact response shape isn't 100% pinned down.
function firstField(obj, paths) {
  for (const path of paths) {
    const parts = path.split(".");
    let cur = obj;
    for (const part of parts) {
      if (cur == null) break;
      cur = cur[part];
    }
    if (Array.isArray(cur)) cur = cur[0];
    if (cur != null && cur !== "") return typeof cur === "object" ? cur.value ?? cur.number ?? cur.email ?? cur.address : cur;
  }
  return undefined;
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  let body;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    throw new ProviderError(
      body?.message || body?.error || `Request to ${url} failed (${res.status})`,
      { status: res.status, body }
    );
  }
  return body;
}

// ---------- Lusha ----------

function buildLushaIdentifier(lead) {
  if (lead.linkedinUrl) return { linkedinUrl: lead.linkedinUrl };
  if (lead.email) return { email: lead.email };
  if (lead.firstName && lead.lastName && (lead.company || lead.companyDomain)) {
    return {
      firstName: lead.firstName,
      lastName: lead.lastName,
      ...(lead.companyDomain ? { companyDomain: lead.companyDomain } : { companyName: lead.company }),
    };
  }
  throw new ProviderError(
    "Need a LinkedIn URL, email, or first+last name with a company to search Lusha."
  );
}

export async function enrichWithLusha(lead, apiKey) {
  const identifier = buildLushaIdentifier(lead);

  const searchBody = await fetchJson(LUSHA_SEARCH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", api_key: apiKey },
    body: JSON.stringify(identifier),
  });

  const contactId = firstField(searchBody, [
    "contacts.0.contactId",
    "contacts.0.id",
    "data.0.contactId",
    "data.0.id",
    "contactId",
    "id",
  ]);

  if (!contactId) {
    throw new ProviderError("No matching contact found in Lusha.", { body: searchBody });
  }

  const enrichBody = await fetchJson(LUSHA_ENRICH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", api_key: apiKey },
    body: JSON.stringify({
      contactIds: [contactId],
      metadata: { revealEmails: true, revealPhones: true },
    }),
  });

  const contact = firstField(enrichBody, ["contacts", "data"]) ?? enrichBody;

  const email = firstField(contact, [
    "emailAddresses.0.email",
    "emailAddresses.0",
    "emails.0.email",
    "emails.0",
    "email",
  ]);
  const phone = firstField(contact, [
    "phoneNumbers.0.number",
    "phoneNumbers.0",
    "phones.0.number",
    "phones.0",
    "phone",
    "mobilePhone",
  ]);

  return { email, phone, raw: enrichBody };
}

// ---------- Cognism ----------

function buildCognismIdentifier(lead) {
  if (lead.linkedinUrl) return { linkedinUrl: lead.linkedinUrl };
  if (lead.email) return { email: lead.email };
  if (lead.firstName && lead.lastName && lead.company) {
    return { firstName: lead.firstName, lastName: lead.lastName, accountName: lead.company };
  }
  throw new ProviderError(
    "Need a LinkedIn URL, email, or first+last name with a company to search Cognism."
  );
}

export async function enrichWithCognism(lead, apiKey) {
  const identifier = buildCognismIdentifier(lead);

  const enrichPreview = await fetchJson(COGNISM_ENRICH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(identifier),
  });

  const match = firstField(enrichPreview, ["contacts.0", "data.0"]) ?? enrichPreview;
  const redeemId = pick(match.redeemId, match.redeemid, match.contactId, match.id);

  if (!redeemId) {
    throw new ProviderError("No matching contact found in Cognism.", { body: enrichPreview });
  }

  const redeemBody = await fetchJson(COGNISM_REDEEM_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ redeemIds: [redeemId] }),
  });

  const contact = firstField(redeemBody, ["contacts.0", "data.0"]) ?? redeemBody;

  const email = firstField(contact, ["email.address", "emails.0.address", "emails.0", "email"]);
  const phone = firstField(contact, [
    "mobilePhoneNumbers.0.number",
    "mobilePhoneNumbers.0",
    "phones.0.number",
    "phones.0",
    "phone",
  ]);

  return { email, phone, raw: redeemBody };
}

// ---------- Dispatch ----------

export async function enrichLead(lead, settings) {
  const { provider, apiKey } = settings;
  if (!apiKey) {
    throw new ProviderError(`No ${provider} API key configured. Set one in the extension options.`);
  }
  if (provider === "lusha") return enrichWithLusha(lead, apiKey);
  if (provider === "cognism") return enrichWithCognism(lead, apiKey);
  throw new ProviderError(`Unknown provider: ${provider}`);
}

export { ProviderError };
