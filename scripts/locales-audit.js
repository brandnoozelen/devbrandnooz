#!/usr/bin/env node

/**
 * locales-audit — prueft, dass alle Locale-Dateien dieselben Schluessel haben.
 *
 * Setzt Entwicklungsregel 32 mechanisch durch:
 *   "Jeder neue String wird sofort in allen 6 Locale-Dateien angelegt."
 *
 * Aufruf:
 *   node scripts/locales-audit.js
 *
 * Verhalten:
 *   - Liest alle locales/*.json
 *   - Trennt Storefront-Locales von Schema-Locales (*.schema.json)
 *   - Verwendet die *.default.json als Referenz (in beiden Sets)
 *   - Vergleicht jeweils die Schluessel-Mengen aller Dateien gegen die Referenz
 *   - exit 0 bei Erfolg, exit 1 wenn ein File fehlende oder ueberzaehlige Keys hat
 *
 * Leere Werte (z. B. "") sind erlaubt — Schluessel duerfen aber nicht fehlen.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(__dirname, '..', 'locales');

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

  let ok = true;
  for (const candidate of loaded) {
    if (candidate === reference) continue;
    const { missing, extra } = diff(reference, candidate);
    if (missing.length || extra.length) {
      ok = false;
      console.error(`\n[${label}] ${candidate.file} weicht von ${reference.file} ab:`);
      if (missing.length) {
        console.error(`  fehlt:  ${format(missing)}`);
      }
      if (extra.length) {
        console.error(`  zu viel: ${format(extra)}`);
      }
    }
  }

  if (ok) {
    console.log(`[${label}] OK — ${loaded.length} Dateien synchron, Referenz: ${reference.file} (${reference.keys.size} Keys).`);
  }
  return ok;
}

function main() {
  if (!fs.existsSync(LOCALES_DIR)) {
    console.error('locales/ nicht gefunden — script aus dem Repo-Root oder ueber package.json aufrufen.');
    process.exit(2);
  }

  const all = fs
    .readdirSync(LOCALES_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => path.join(LOCALES_DIR, f));

  const schema = all.filter((f) => f.endsWith('.schema.json'));
  const storefront = all.filter((f) => !f.endsWith('.schema.json'));

  const okStorefront = auditGroup('storefront', storefront);
  const okSchema = auditGroup('schema    ', schema);

  if (!okStorefront || !okSchema) {
    console.error('\nLocale-Audit FAILED — siehe Diffs oben. Regel 32 verlangt synchrone Keys in allen 6 Locale-Dateien.');
    process.exit(1);
  }

  console.log('\nLocale-Audit OK.');
}

main();
