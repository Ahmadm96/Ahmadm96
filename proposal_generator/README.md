# CARMA Proposal Generator

Generates a CARMA-branded client proposal deck (`.pptx`) from a single JSON
config file. Modeled on CARMA's standard proposal structure: cover →
section dividers → service overview → team → investment/fee tables →
closing.

## Setup (one-time)

```bash
npm install
```

## Usage

1. Copy `examples/example-config.json` to a new file for your client (e.g.
   `configs/acme-corp.json`).
2. Fill in the fields — see [Config schema](#config-schema) below.
3. Generate:

```bash
node generate.js configs/acme-corp.json output/acme-corp-proposal.pptx
```

4. Open the `.pptx` in PowerPoint, do a final visual check (this generator
   validates structure and content automatically, see
   [Quality checks](#quality-checks), but you should still eyeball the
   deck once — see [Known limitations](#known-limitations)), and adjust
   wording/branding as needed before sending.

## Config schema

Top level:

| Field | Type | Notes |
|---|---|---|
| `agencyName` | string | Defaults to `"CARMA"`. |
| `client.name` | string | Required. |
| `client.logoPath` | string | Optional path to the client's logo image. If omitted, the client name is rendered as text in the header. |
| `proposal` | object | Cover slide content — see below. |
| `sections` | array | Ordered list of content slides — see [Section types](#section-types). |
| `closing` | object | Final "Thank You" slide — see below. |

**`proposal` (cover slide):**
`title`, `subtitle`, `badge` (pill text, e.g. `"Technical Proposal"`), `date`.

**`closing`:**
`message` (supports `**bold orange**` highlight syntax), `contact: {name, title, phones: [...], email, photo}`, `copyright`.

### Section types

Each entry in `sections` needs a `type`. All text fields support
`**word**` to render that word bold + CARMA orange, matching the source
deck's emphasis style.

| `type` | Purpose | Key fields |
|---|---|---|
| `divider` | Numbered section-break slide (dark) | `number` ("01"), `title`, `description` |
| `intro` | Headline + checked bullet list, optional side image | `sectionLabel`, `headline`, `bullets: [...]`, `image` (path, optional) |
| `iconGrid` | 3–4 column service breakdown with icons | `sectionLabel`, `headline`, `columns: [{icon, title, body, bullets?}]` |
| `pillars` | Row of up to 5 feature cards, one optionally highlighted | `sectionLabel`, `headline`, `highlightIndex`, `items: [{icon, title, body}]` |
| `team` | Account team roster | `sectionLabel`, `headline`, `members: [{name, role, icon, bullets, photo?, initials?}]` |
| `stats` | Big-number stat row + two callout cards | `headline`, `subhead`, `stats: [{value, label}]`, `callouts: [{title, body}]` |
| `logos` | Client-logo proof grid (text or image logos) | `headline`, `body`, `logos: [string \| {name} \| {image}]` |
| `awards` | Dark awards/credibility slide | `stats: [{value, label}]`, `description`, `items: [string, ...]` |
| `feeTable` | Service / Description / Scope / Fee Structure table (repeat per service category) | `headline`, `rows: [{service, description: [...], scope: [...], fee, rowH?}]` |
| `investmentSummary` | Deliverables table + investment-period summary card | `headline`, `items: [{num, deliverable, detail, rowH?}]`, `totals: [{label, value}]`, `periodLabel`, `periodLines: [{value, italic?}]`, `notes: [...]` |

Available icon names (see `assets/icons/{white,orange,navy}/`): `print`,
`broadcast`, `online`, `social`, `team`, `ai`, `chart`, `shield`, `award`,
`map`, `check`, `target`, `bell`, `layers`, `message`, `trending`,
`calendar`, `briefcase`, `dollar`, `clock`, `mail`, `phone`, `arrowRight`,
`star`.

See `examples/example-config.json` for a complete, working example
exercising every section type.

## Quality checks

After generating, run:

```bash
python3 <path-to-pptx-skill>/scripts/office/validate.py output/your-file.pptx
python3 lib/geometry_check.py output/your-file.pptx
markitdown output/your-file.pptx | grep -iE "lorem|ipsum|TODO|\[insert"
```

`validate.py` checks the file isn't corrupt (schema, relationships, content
types). `geometry_check.py` is a rough substitute for visual QA — it flags
shapes placed off-slide and text that's likely too long for its box. The
`markitdown`/`grep` check catches leftover placeholder text.

## Known limitations

- **No real photography/screenshots.** The source CARMA deck uses licensed
  stock photography and live product screenshots on cover/divider slides
  and inside service-overview slides. This generator uses a generated
  navy/dot-grid texture instead (`lib/make_backgrounds.py`). Pass an
  `image` path in an `intro` section, a `photo` on a team member, or a
  `logoPath` for the client to drop in real assets per-proposal.
- **Agency/client logos are text/placeholder marks**, not the real CARMA
  logo file. Swap in real logo images via `client.logoPath`, or edit
  `lib/header.js` to reference a fixed CARMA logo asset if you have the
  file.
- **Fonts:** the source deck uses the licensed "Helvetica Now Display"
  family; this generator defaults to Arial (a safe, universally-available
  substitute) so the deck renders identically on any machine. Change
  `FONT` in `lib/theme.js` if your machines have Helvetica Now Display
  installed.
- This generator was built and QA'd in a sandbox where the PDF-preview
  renderer (LibreOffice) could not load any document (confirmed
  environment-wide, not specific to this deck). Structural validation
  (`validate.py`) and a geometry/overflow check (`geometry_check.py`) both
  pass on `examples/example.pptx`, and slide layouts were hand-verified
  against the coordinate math, but the file has not been visually
  rendered. Open the generated example and flag anything that looks off —
  it's easy to adjust.

## Files

```
generate.js              main generator (reads config, writes .pptx)
lib/theme.js              brand palette, fonts, sizes
lib/header.js              agency/client logo lockup used on every slide
lib/richtext.js            "**highlight**" markup parser
lib/make_backgrounds.py    regenerates assets/bg/*.png (navy textures)
lib/make_icons.js          regenerates assets/icons/**/*.png (line icons)
lib/geometry_check.py      off-slide / overflow sanity checker
assets/bg/, assets/icons/  generated brand assets (checked in, don't need to re-run the make_* scripts)
examples/example-config.json  full worked example (fictional client)
```
