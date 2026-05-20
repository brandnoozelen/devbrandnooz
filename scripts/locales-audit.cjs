#!/usr/bin/env node

/**
 * locales-audit — prueft, dass die Locale-Dateien dieselben Schluessel haben.
 *
 * Setzt Entwicklungsregel 32 mechanisch fuer den brandnooz.* Namespace durch:
 *   "Jeder neue String wird sofort in allen Locale-Dateien angelegt."
 *
 * Verhalten (Default):
 *   - Liest alle locales/*.json
 *   - Trennt Storefront-Locales von Schema-Locales (*.schema.json)
 *   - Verwendet die *.default.json als Referenz
 *   - **Strikt:** brandnooz.*-Keys muessen in allen Files identisch sein
 *   - **Informativ:** Standard-Dawn-Keys (alles ausser brandnooz.*) — Drift wird
 *     gemeldet, schlaegt aber nicht fehl. Dawn hat in slawischen / asiatischen
 *     Sprachen eigene Plural-Formen (.few, .many, .two), das ist Vendor-Drift.
 *   - exit 0 bei Erfolg, exit 1 nur bei brandnooz-Drift.
 *
 * Aufruf:
 *   node scripts/locales-audit.js          # Default
 *   node scripts/locales-audit.js --strict # Auch Standard-Dawn-Drift hart durchsetzen
 *
 * Leere Werte (z. B. "") sind erlaubt — Schluessel duerfen aber nicht fehlen.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(__dirname, '..', 'locales');
const STRICT = process.argv.includes('--strict');
const BRANDNOOZ_PREFIX = 'brandnooz.';

/**
 * Shopify schreibt in auto-generierte Locale-Dateien einen "/* ... *\/"-Kommentarblock
 * an den Anfang. Standard-JSON.parse stolpert darueber. Wir strippen ihn vor dem
 * Parsen weg.
 */
function parseShopifyJSON(content) {
  const stripped = content.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, '');
  return JSON.parse(stripped);
}

function flatten(obj, prefix = '') {
  const out = new Set();
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? prefix + '.' + key : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const child of flatten(value, full)) out.add(child);
    } else {
      out.add(full);
    }
  }
  return out;
}

function pickReference(group) {
  const def = group.find((f) => f.endsWith('.default.json'));
  return def || group.slice().sort()[0];
}

function diff(reference, candidate) {
  const missing = [...reference.keys].filter((k) => !candidate.keys.has(k));
  const extra = [...candidate.keys].filter((k) => !reference.keys.has(k));
  return { missing, extra };
}

function partition(list) {
  const brandnooz = list.filter((k) => k.startsWith(BRANDNOOZ_PREFIX));
  const dawn = list.filter((k) => !k.startsWith(BRANDNOOZ_PREFIX));
  return { brandnooz, dawn };
}

function format(list, max = 10) {
  if (list.length === 0) return '';
  const shown = list.slice(0, max).join(', ');
  return shown + (list.length > max ? `, … (+${list.length - max} weitere)` : '');
}

function auditGroup(label, files) {
  if (files.length === 0) {
    console.log(`[${label}] keine Dateien gefunden — uebersprungen.`);
    return true;
  }
  if (files.length === 1) {
    console.log(`[${label}] nur eine Datei (${path.basename(files[0])}) — kein Diff moeglich.`);
    return true;
  }

  const loaded = files.map((fp) => ({
    file: path.basename(fp),
    keys: flatten(parseShopifyJSON(fs.readFileSync(fp, 'utf8'))),
  }));

  const referenceFile = pickReference(files);
  const reference = loaded.find((l) => path.join(LOCALES_DIR, l.file) === referenceFile);

  let brandnoozOk = true;
  let dawnDriftCount = 0;

  for (const candidate of loaded) {
    if (candidate === reference) continue;
    const { missing, extra } = diff(reference, candidate);

    const missingPart = partition(missing);
    const extraPart = partition(extra);

    if (missingPart.brandnooz.length || extraPart.brandnooz.length) {
      brandnoozOk = false;
      console.error(`\n[${label}] ${candidate.file} weicht im brandnooz-Namespace ab (FAIL):`);
      if (missingPart.brandnooz.length) console.error(`  fehlt:  ${format(missingPart.brandnooz)}`);
      if (extraPart.brandnooz.length) console.error(`  zu viel: ${format(extraPart.brandnooz)}`);
    }

    if (missingPart.dawn.length || extraPart.dawn.length) {
      dawnDriftCount += 1;
      const severity = STRICT ? 'FAIL' : 'INFO';
      const stream = STRICT ? console.error : console.log;
      stream(`\n[${label}] ${candidate.file} Standard-Dawn-Drift (${severity}):`);
      if (missingPart.dawn.length) stream(`  fehlt:  ${format(missingPart.dawn)}`);
      if (extraPart.dawn.length) stream(`  zu viel: ${format(extraPart.dawn)}`);
    }
  }

  if (brandnoozOk) {
    console.log(`\n[${label}] brandnooz-Namespace OK — ${loaded.length} Dateien synchron im brandnooz.*-Bereich.`);
  }
  if (dawnDriftCount > 0) {
    console.log(`[${label}] Standard-Dawn-Drift in ${dawnDriftCount} Dateien (Vendor-Drift, kein Fehler im Default-Modus).`);
  }

  if (STRICT) {
    return brandnoozOk && dawnDriftCount === 0;
  }
  return brandnoozOk;
}

function main() {
  if (!fs.existsSync(LOCALES_DIR)) {
    console.error('locales/ nicht gefunden — script aus dem Repo-Root oder ueber package.json aufrufen.');
    process.exit(2);
  }

  console.log(`Modus: ${STRICT ? 'STRICT (auch Standard-Dawn-Drift haert)' : 'DEFAULT (nur brandnooz.* haert)'}`);

  const all = fs
    .readdirSync(LOCALES_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => path.join(LOCALES_DIR, f));

  const schema = all.filter((f) => f.endsWith('.schema.json'));
  const storefront = all.filter((f) => !f.endsWith('.schema.json'));

  const okStorefront = auditGroup('storefront', storefront);
  const okSchema = auditGroup('schema    ', schema);

  if (!okStorefront || !okSchema) {
    console.error('\nLocale-Audit FAILED — Drift im brandnooz-Namespace (siehe oben).');
    process.exit(1);
  }

  console.log('\nLocale-Audit OK (brandnooz.*-Namespace synchron).');
}

main();
