// Build-time PDF generator for the Aerospace Propulsion learning bay.
// Generates 5 unit notes PDFs + 1 one-page formula sheet into
// public/propulsion/notes/. Build-time only — never imported by app code.
//
// Content comes ONLY from the repo's own data:
//   lib/propulsion/curriculum.js  (COURSE, UNITS, ALL_SESSIONS)
//   lib/propulsion/content.js     (DETAIL[sessionId])
// No content is retyped here except the formula sheet, whose formulae and
// anchor numbers were verified against the lesson text in
// lib/propulsion/fragments/unit*.js before being written.
//
// Run with: /opt/hatch-image/bin/bun scripts/build-propulsion-pdfs.js
// (bun resolves the repo's extensionless imports; plain node does not.)

import PDFDocument from "pdfkit";
import { DETAIL } from "../lib/propulsion/content.js";
import { ALL_SESSIONS, UNITS, COURSE } from "../lib/propulsion/curriculum.js";
import { mkdirSync, createWriteStream } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "public", "propulsion", "notes");
mkdirSync(OUT_DIR, { recursive: true });

const GREEN = "#22c55e";
const DARK = "#14532d";
const INK = "#1f2937";
const MUTED = "#6b7280";
const SITE = "madebysid.space/propulsion";

const MARGIN = 50;
const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;

// ---------------------------------------------------------------------------
// Glyph safety: pdfkit's built-in Helvetica only covers WinAnsi (cp1252).
// The lesson text contains Greek letters, U+2212 minus, arrows and
// subscripts, which render as garbage bytes. Map them to legible ASCII
// before rendering; anything else outside WinAnsi is dropped with a warning.
// ---------------------------------------------------------------------------
const GLYPH_MAP = {
  "−": "-", // U+2212 minus
  "γ": "gamma",
  "σ": "sigma",
  "Δ": "Delta",
  "η": "eta",
  "₂": "2",
  "₁": "1",
  "₀": "0",
  "₃": "3",
  "₄": "4",
  "→": "->",
  "≈": "~",
  "ṁ": "m_dot",
};
const WINANSI_EXTRA = new Set([
  0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030,
  0x0160, 0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022,
  0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178,
]);
const _warnedGlyphs = new Set();
function sanitize(s) {
  if (typeof s !== "string") return s;
  let out = "";
  for (const ch of s) {
    if (Object.prototype.hasOwnProperty.call(GLYPH_MAP, ch)) {
      out += GLYPH_MAP[ch];
      continue;
    }
    const code = ch.codePointAt(0);
    if (
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      WINANSI_EXTRA.has(code) ||
      code === 0x0a
    ) {
      out += ch;
    } else {
      if (!_warnedGlyphs.has(ch)) {
        _warnedGlyphs.add(ch);
        console.warn(`sanitize: dropping unmapped glyph U+${code.toString(16).toUpperCase()} ${ch}`);
      }
    }
  }
  return out;
}

function roman(n) {
  return ["I", "II", "III", "IV", "V"][n - 1] || String(n);
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function newDoc() {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: MARGIN, bottom: MARGIN + 14, left: MARGIN, right: MARGIN },
    autoFirstPage: true,
    bufferPages: true,
  });
  return doc;
}

function addFooter(doc, totalHint) {
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    // Footer sits below the normal bottom margin; relax that page's
    // bottom margin first, otherwise pdfkit's text() adds a blank page.
    doc.page.margins.bottom = 0;
    const y = PAGE_H - 34;
    doc
      .strokeColor(GREEN)
      .lineWidth(0.75)
      .moveTo(MARGIN, y)
      .lineTo(PAGE_W - MARGIN, y)
      .stroke();
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(MUTED)
      .text(SITE, MARGIN, y + 6, { width: (PAGE_W - MARGIN * 2) / 2 })
      .text(`Page ${i + 1}`, MARGIN, y + 6, {
        width: PAGE_W - MARGIN * 2,
        align: "right",
      });
  }
  void totalHint;
}

function finishDoc(doc, outPath) {
  return new Promise((resolve, reject) => {
    const stream = createWriteStream(outPath);
    doc.pipe(stream);
    addFooter(doc);
    doc.end();
    stream.on("finish", resolve);
    stream.on("error", reject);
  });
}

function headingRule(doc) {
  doc
    .strokeColor(GREEN)
    .lineWidth(1.5)
    .moveTo(MARGIN, doc.y)
    .lineTo(PAGE_W - MARGIN, doc.y)
    .stroke();
  doc.moveDown(0.5);
}

function body(doc, text) {
  doc.font("Helvetica").fontSize(10).fillColor(INK).text(sanitize(text), {
    align: "justify",
    lineGap: 2,
  });
  doc.moveDown(0.5);
}

function bullet(doc, text) {
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor(INK)
    .text(sanitize(text), { indent: 14, bulletIndent: 0, lineGap: 2 });
  doc.moveDown(0.25);
}

// ---------------------------------------------------------------------------
// Unit notes PDFs
// ---------------------------------------------------------------------------

async function buildUnitPdf(unit) {
  const sessions = ALL_SESSIONS.filter((s) => s.unit === unit.id);
  const fileName = `Unit-${unit.id}-${unit.title
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.pdf`;
  const outPath = join(OUT_DIR, fileName);
  const doc = newDoc();

  // --- Cover header, page 1 ---
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(GREEN)
    .text(sanitize(COURSE.title.toUpperCase()), { characterSpacing: 1.5 });
  doc.moveDown(0.3);
  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .fillColor(DARK)
    .text(sanitize(`Unit ${roman(unit.id)} · ${unit.title}`));
  doc.moveDown(0.4);
  doc
    .font("Helvetica")
    .fontSize(11)
    .fillColor(INK)
    .text(sanitize(`${COURSE.code} · ${COURSE.program} · ${COURSE.hours} hours · ${COURSE.credits} credits`));
  doc.text(sanitize(`Instructor: ${COURSE.instructor}`));
  doc.text(SITE);
  doc.moveDown(0.4);
  headingRule(doc);
  doc.moveDown(0.3);

  if (unit.blurb) body(doc, unit.blurb);
  if (unit.objectives && unit.objectives.length) {
    doc.font("Helvetica-Bold").fontSize(11).fillColor(DARK).text("Unit objectives");
    doc.moveDown(0.3);
    for (const o of unit.objectives) bullet(doc, o);
    doc.moveDown(0.4);
  }

  // --- Sessions ---
  for (const s of sessions) {
    const d = DETAIL[s.id];
    if (!d) throw new Error(`No DETAIL entry for session ${s.id}`);

    doc
      .font("Helvetica-Bold")
      .fontSize(14)
      .fillColor(DARK)
      .text(sanitize(`Session ${s.id} — ${s.title}`));
    doc.moveDown(0.2);
    doc
      .strokeColor(GREEN)
      .lineWidth(0.75)
      .moveTo(MARGIN, doc.y)
      .lineTo(PAGE_W - MARGIN, doc.y)
      .stroke();
    doc.moveDown(0.5);

    if (d.overview) body(doc, d.overview);

    for (const sec of d.sections || []) {
      doc.font("Helvetica-Bold").fontSize(11).fillColor(DARK).text(sanitize(sec.h));
      doc.moveDown(0.25);
      if (sec.p) body(doc, sec.p);
      for (const item of sec.list || []) bullet(doc, item);
    }

    if (d.keyTerms && d.keyTerms.length) {
      doc.font("Helvetica-Bold").fontSize(11).fillColor(DARK).text("Key terms");
      doc.moveDown(0.25);
      for (const kt of d.keyTerms) {
        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor(INK)
          .text(sanitize(`${kt.t} — `), { continued: true })
          .font("Helvetica")
          .text(sanitize(kt.d));
        doc.moveDown(0.25);
      }
      doc.moveDown(0.3);
    }

    if (d.applications && d.applications.length) {
      doc.font("Helvetica-Bold").fontSize(11).fillColor(DARK).text("Applications");
      doc.moveDown(0.25);
      for (const a of d.applications) bullet(doc, a);
      doc.moveDown(0.3);
    }

    if (d.takeaways && d.takeaways.length) {
      doc.font("Helvetica-Bold").fontSize(11).fillColor(DARK).text("Takeaways");
      doc.moveDown(0.25);
      for (const t of d.takeaways) bullet(doc, t);
    }

    doc.moveDown(0.8);
  }

  await finishDoc(doc, outPath);
  return outPath;
}

// ---------------------------------------------------------------------------
// Formula sheet — exactly one page, two columns, plain ASCII formulae
// (pdfkit's built-in Helvetica has no Greek, subscripts or superscripts).
// Every formula and anchor number below was verified against the lesson text
// in lib/propulsion/fragments/unit*.js.
// ---------------------------------------------------------------------------

const FORMULA_GROUPS = [
  {
    unit: "Unit I — Piston Engine (Otto cycle)",
    rows: [
      {
        f: "eta = 1 - 1 / r^(gamma - 1)",
        s: "eta = thermal efficiency; r = compression ratio; gamma = 1.4 for air.",
      },
      {
        f: "Anchor: r = 8, gamma = 1.4 -> eta = 56.5%",
        s: "8^0.4 = 2.297, so eta = 1 - 1/2.297 = 0.565. r = 6 gives 51.2%, r = 10 gives 60.2%. T after compression: 300 K x 2.297 = 689 K.",
      },
      {
        f: "Mean effective pressure: mep = W_net / V_swept",
        s: "W_net = net work per cycle; V_swept = swept (displacement) volume. Brake power = indicated power - friction power.",
      },
    ],
  },
  {
    unit: "Unit II — Jet Engine / Inlets (thrust)",
    rows: [
      {
        f: "F = m_dot (Vj - V0) + (pe - pa) Ae",
        s: "F = net thrust; m_dot = mass flow; Vj = jet velocity; V0 = flight speed; pe, pa = exit and ambient pressure; Ae = exit area.",
      },
      {
        f: "Anchor: m_dot = 50 kg/s, Vj = 600 m/s, V0 = 250 m/s",
        s: "Momentum thrust = 50 x (600 - 250) = 17,500 N = 17.5 kN. Pressure thrust: pe = 120 kPa, pa = 101.3 kPa, Ae = 0.4 m2 -> 7,470 N. Total = 24,970 N.",
      },
      {
        f: "Specific thrust Fs = F / m_dot = 350 N per kg/s",
        s: "17,500 / 50 = 350 N/(kg/s). Thrust power = F x V0 = 17,500 x 250 = 4,375 kW.",
      },
      {
        f: "Propulsive efficiency eta_p = 2 V0 / (V0 + Vj)",
        s: "eta_p = 2 x 250 / (250 + 600) = 58.8%. TSFC = fuel flow / F = 2,880 kg/h / 17,500 N = 0.165 kg/N/h.",
      },
      {
        f: "Overall efficiency eta_o = eta_th x eta_p = 23.5%",
        s: "With thermal efficiency 40%: 0.40 x 0.588 = 0.235.",
      },
    ],
  },
  {
    unit: "Unit III — Compressors & Combustion Chambers",
    rows: [
      {
        f: "Centrifugal work: W = U2 x Cw2; Cw2 = sigma x U2",
        s: "U2 = impeller tip speed; Cw2 = whirl component at exit; sigma = slip factor (0.9 in the example).",
      },
      {
        f: "Anchor: U2 = 400 m/s, sigma = 0.9 -> W = 144 kJ/kg",
        s: "Cw2 = 360 m/s; W = 400 x 360 = 144,000 J/kg. Temp. rise dT0 = 144,000 / 1005 = 143.3 K (288 K -> 431.3 K).",
      },
      {
        f: "Centrifugal pressure ratio PR = (T02s / T01)^(gamma/(gamma-1)) = 3.44",
        s: "With efficiency 0.85, ideal rise 121.8 K -> 409.8 K; PR = (409.8/288)^3.5 = 3.44. Ignoring slip (sigma = 1) overstates PR by ~15%.",
      },
      {
        f: "Axial stage work: W = U x dCw; anchor 17.5 kJ/kg, PR 1.20",
        s: "U = 250 m/s, dCw = 70 m/s -> W = 17,500 J/kg; dT = 17.4 K; stage PR = (303.7/288)^3.5 = 1.20. A ratio of 20 needs many stages.",
      },
      {
        f: "Pattern factor PF = (Tmax - T04) / (T04 - T03) = 0.20",
        s: "T03 = 700 K, T04 = 1400 K, Tmax = 1540 K -> PF = 140/700 = 0.20 (typical, acceptable). Combustor pressure loss ~4% (1000 -> 960 kPa).",
      },
    ],
  },
  {
    unit: "Unit IV — Turbines for Jet Engines",
    rows: [
      {
        f: "Euler turbine equation: W = U (Cw1 - Cw2)",
        s: "W = work per kg; U = blade speed; Cw1, Cw2 = whirl components entering and leaving the rotor.",
      },
      {
        f: "Anchor: U = 300 m/s, Cw 800 -> 130 m/s -> W = 201 kJ/kg",
        s: "W = 300 x 670 = 201,000 J/kg. Check: cp x dT = 1.005 kJ/kgK x 200 K = 201 kJ/kg. At 50 kg/s, power = 10.05 MW.",
      },
      {
        f: "Stage efficiency = actual work / ideal work = 90.9%",
        s: "Ideal isentropic drop 220 K -> 221.1 kJ/kg; 201 / 221.1 = 0.909.",
      },
      {
        f: "Compressor-turbine matching: turbine power >= compressor power",
        s: "Example: 5 kg/s, compressor needs 180 kJ/kg = 900 kW; turbine gives 201 kJ/kg = 1,005 kW, leaving 105 kW spare for accessories and spool acceleration.",
      },
    ],
  },
  {
    unit: "Unit V — Exhaust System (nozzles)",
    rows: [
      {
        f: "Critical pressure ratio p*/p0 = (2/(gamma+1))^(gamma/(gamma-1)) = 0.528",
        s: "For air (gamma = 1.4). A convergent nozzle chokes when p0/pa > 1/0.528 = 1.89; below the throat, mass flow cannot rise further.",
      },
      {
        f: "Choked check: p0 = 200 kPa, pa = 101.3 kPa -> choked, F = 28.3 kN",
        s: "p0/pa = 1.97 > 1.89. pe = 0.528 x 200 = 105.7 kPa, Ve = 549 m/s; momentum thrust 27,448 N + pressure thrust 804 N = 28.3 kN.",
      },
      {
        f: "CD nozzle, Mach 2.0: area ratio Ae/At = 1.69; F = 35.9 kN",
        s: "m_dot = 40 kg/s, p0 = 195.6 kPa, T0 = 900 K, At = 0.10 m2 -> Ae = 0.169 m2, Te = 500 K, Ve = 896 m/s, pe = 25.0 kPa. Ideally expanded at pa = 25 kPa: F = 40 x 896 = 35,840 N.",
      },
      {
        f: "Nozzle efficiency and expansion states",
        s: "Ideally expanded: pe = pa (no pressure thrust). Over-expanded: pe < pa (shock losses). Under-expanded: pe > pa (extra pressure thrust, wasted expansion).",
      },
    ],
  },
];

async function buildFormulaSheet() {
  const outPath = join(OUT_DIR, "Propulsion-Formula-Sheet.pdf");
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 40, bottom: 36, left: 40, right: 40 },
    autoFirstPage: true,
    bufferPages: true,
  });

  const colW = (PAGE_W - 80 - 16) / 2;
  const colX = [40, 40 + colW + 16];
  const topY = 40;

  // Header (full width)
  doc
    .font("Helvetica-Bold")
    .fontSize(15)
    .fillColor(DARK)
    .text("Aerospace Propulsion — Formula Sheet", 40, topY, { width: PAGE_W - 80 });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(MUTED)
    .text(
      `${COURSE.code} · ${COURSE.program} · Instructor: ${COURSE.instructor} · ${SITE}`,
      40,
      doc.y + 2,
      { width: PAGE_W - 80 }
    );
  doc.moveDown(0.4);
  doc
    .strokeColor(GREEN)
    .lineWidth(1.5)
    .moveTo(40, doc.y)
    .lineTo(PAGE_W - 40, doc.y)
    .stroke();

  const startY = doc.y + 8;

  // Split groups across two columns, balancing roughly by row count.
  const leftGroups = FORMULA_GROUPS.slice(0, 2); // Units I–II (8 rows)
  const rightGroups = FORMULA_GROUPS.slice(2); // Units III–V (13 rows)

  function drawColumn(groups, x, y) {
    let cy = y;
    for (const g of groups) {
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(DARK)
        .text(sanitize(g.unit), x, cy, { width: colW });
      cy = doc.y + 3;
      for (const r of g.rows) {
        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(INK)
          .text(sanitize(r.f), x, cy, { width: colW, lineGap: 1 });
        cy = doc.y + 1;
        doc
          .font("Helvetica")
          .fontSize(7.5)
          .fillColor(MUTED)
          .text(sanitize(r.s), x, cy, { width: colW, lineGap: 1 });
        cy = doc.y + 4;
      }
      cy += 2;
    }
    return cy;
  }

  const leftEnd = drawColumn(leftGroups, colX[0], startY);
  const rightEnd = drawColumn(rightGroups, colX[1], startY);

  // Source note, just below the taller column (absolute bottom placement
  // would overflow the bottom margin and spill to page 2).
  const noteY = Math.max(leftEnd, rightEnd) + 10;
  doc
    .font("Helvetica-Oblique")
    .fontSize(7.5)
    .fillColor(MUTED)
    .text(
      "All formulae and anchor numbers are taken from the lesson text (lib/propulsion/fragments/unit1-5.js). Symbols: eta = efficiency, gamma = ratio of specific heats (1.4 for air), cp = 1.005 kJ/kgK, m_dot = mass flow rate.",
      40,
      noteY,
      { width: PAGE_W - 80 }
    );

  if (doc.bufferedPageRange().count !== 1) {
    throw new Error(
      `Formula sheet spilled to ${doc.bufferedPageRange().count} pages — tighten wording/spacing`
    );
  }

  await finishDoc(doc, outPath);
  return outPath;
}

// ---------------------------------------------------------------------------

async function main() {
  const made = [];
  for (const unit of UNITS) {
    const p = await buildUnitPdf(unit);
    made.push(p);
    console.log("built", p);
  }
  const fs = await buildFormulaSheet();
  made.push(fs);
  console.log("built", fs);
  console.log(`Done: ${made.length} PDFs in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
