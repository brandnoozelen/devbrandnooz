#!/usr/bin/env node
/*
 * scripts/create-metafield-definitions.mjs
 *
 * Legt alle Brandnooz-Metafield-Definitionen aus docs/migration/samples/
 * metafields-bulk-create.csv per Shopify Admin GraphQL API an. Idempotent —
 * existierende Definitionen (userErrors.code = "TAKEN") werden uebersprungen.
 *
 * Setup-Schritte fuer den User:
 *   1. Shopify-Admin -> Settings -> Apps and sales channels -> Develop apps
 *      -> Allow custom app development -> Create an app.
 *   2. Name: "Brandnooz Metafield Setup". Configure Admin API access scopes:
 *      read_products, write_products, read_customers, write_customers,
 *      read_orders, write_orders.
 *   3. Install app -> reveal API access token (beginnt mit shpat_).
 *   4. Token in ~/.config/brandnooz/tokens.env eintragen:
 *        SHOPIFY_ADMIN_TOKEN=shpat_xxxxxxxxxxxxxxxx
 *        SHOPIFY_STORE_DOMAIN=devbrandnooz-bbcqxywm.myshopify.com
 *   5. node scripts/create-metafield-definitions.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';

const DEFAULT_DOMAIN = 'devbrandnooz-bbcqxywm.myshopify.com';
const API_VERSION = '2024-10';
const CSV_PATH = 'docs/migration/samples/metafields-bulk-create.csv';

function loadEnv() {
  const tokensPath = path.join(os.homedir(), '.config', 'brandnooz', 'tokens.env');
  if (!fs.existsSync(tokensPath)) return;
  const lines = fs.readFileSync(tokensPath, 'utf8').split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = trimmed.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      let value = m[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      process.env[m[1]] = value;
    }
  }
}

loadEnv();

const TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;
const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN || DEFAULT_DOMAIN;

if (!TOKEN) {
  console.error('FEHLER: SHOPIFY_ADMIN_TOKEN nicht gesetzt.');
  console.error('Token von der Custom App holen und in ~/.config/brandnooz/tokens.env eintragen:');
  console.error('  SHOPIFY_ADMIN_TOKEN=shpat_xxxxxxxxxxxxxxxx');
  process.exit(1);
}

function parseCSVLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur);
  return result;
}

function parseCSV(content) {
  const lines = content.split('\n').filter(l => l.trim());
  const header = parseCSVLine(lines[0]).map(h => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCSVLine(lines[i]);
    if (cells.length < header.length) continue;
    const obj = Object.fromEntries(header.map((h, idx) => [h, (cells[idx] || '').trim()]));
    rows.push(obj);
  }
  return rows;
}

function parseValidations(validationsStr) {
  if (!validationsStr) return [];
  if (validationsStr.startsWith('choices:')) {
    const choices = validationsStr.slice('choices:'.length).split(/[;,]/).map(s => s.trim()).filter(Boolean);
    return [{ name: 'choices', value: JSON.stringify(choices) }];
  }
  return validationsStr.split(';').map(rule => {
    const idx = rule.indexOf(':');
    if (idx === -1) return null;
    return { name: rule.slice(0, idx).trim(), value: rule.slice(idx + 1).trim() };
  }).filter(Boolean);
}

const OWNER_TYPE_MAP = {
  PRODUCT_VARIANT: 'PRODUCTVARIANT',
};

const UNSUPPORTED_VALIDATIONS_BY_TYPE = {
  product_reference: ['min_size', 'max_size'],
  'list.product_reference': ['min_size', 'max_size'],
  date: ['min_size', 'max_size'],
  'list.date': ['min_size', 'max_size'],
  single_line_text_field: ['min_size', 'max_size'],
  'list.single_line_text_field': ['min_size', 'max_size'],
};

function filterValidations(validations, type) {
  const skip = UNSUPPORTED_VALIDATIONS_BY_TYPE[type];
  if (!skip) return validations;
  return validations.filter(v => !skip.includes(v.name));
}

const MUTATION = `
mutation CreateMetafieldDefinition($definition: MetafieldDefinitionInput!) {
  metafieldDefinitionCreate(definition: $definition) {
    createdDefinition {
      id
      namespace
      key
      ownerType
    }
    userErrors {
      field
      message
      code
    }
  }
}
`;

async function callGraphQL(query, variables) {
  const url = `https://${DOMAIN}/admin/api/${API_VERSION}/graphql.json`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function createDefinition(row) {
  const rawOwnerType = row['Owner Type'];
  const ownerType = OWNER_TYPE_MAP[rawOwnerType] || rawOwnerType;
  const validations = filterValidations(parseValidations(row.Validations), row.Type);
  const definition = {
    namespace: row.Namespace,
    key: row.Key,
    name: row.Name,
    description: row.Description,
    type: row.Type,
    ownerType,
    validations,
    access: {
      storefront: row['Visible To Storefront'] === 'true' ? 'PUBLIC_READ' : 'NONE',
    },
  };

  const result = await callGraphQL(MUTATION, { definition });

  if (result.errors) {
    return { status: 'graphql_error', errors: result.errors, definition };
  }

  const { createdDefinition, userErrors } = result.data.metafieldDefinitionCreate;
  if (createdDefinition) {
    return { status: 'created', id: createdDefinition.id, definition };
  }
  if (userErrors && userErrors.length > 0) {
    const isTaken = userErrors.some(e => e.code === 'TAKEN');
    return { status: isTaken ? 'already_exists' : 'user_error', userErrors, definition };
  }
  return { status: 'unknown', definition };
}

const ARGS = process.argv.slice(2);
const SKIP_CONFIRM = ARGS.includes('--yes') || ARGS.includes('-y');
const ALLOW_FROZEN_DEV = ARGS.includes('--allow-frozen-dev');

function storeHandle(domain) {
  return domain.replace(/\.myshopify\.com$/, '');
}

// Sicherheits-Guard: verhindert versehentliches Anlegen im falschen/eingefrorenen Store.
async function confirmTarget() {
  const handle = storeHandle(DOMAIN);
  console.log('────────────────────────────────────────────');
  console.log(`ZIEL-STORE: ${DOMAIN}`);
  console.log('Es werden Metafield-Definitionen in DIESEM Store angelegt.');
  console.log('────────────────────────────────────────────');

  // DEFAULT_DOMAIN = Dev-Store, seit 2026-05-26 eingefroren -> hart blocken.
  if (DOMAIN === DEFAULT_DOMAIN && !ALLOW_FROZEN_DEV) {
    console.error(`ABBRUCH: ${DOMAIN} ist der eingefrorene Dev-Store.`);
    console.error('Fuer den echten Store: SHOPIFY_STORE_DOMAIN=brandnooz-de.myshopify.com setzen.');
    console.error('Falls wirklich der Dev-Store gemeint ist: --allow-frozen-dev anhaengen.');
    process.exit(1);
  }

  if (SKIP_CONFIRM) {
    console.log('(--yes gesetzt, Rueckfrage uebersprungen)');
    console.log('');
    return;
  }

  if (!process.stdin.isTTY) {
    console.error('ABBRUCH: keine interaktive Sitzung. Zum Bestaetigen --yes anhaengen.');
    process.exit(1);
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise(resolve =>
    rl.question(`Zum Fortfahren Store-Handle tippen ("${handle}"): `, resolve));
  rl.close();
  if (answer.trim() !== handle && answer.trim() !== DOMAIN) {
    console.error('ABBRUCH: Eingabe stimmt nicht mit dem Ziel-Store ueberein.');
    process.exit(1);
  }
  console.log('');
}

async function main() {
  await confirmTarget();
  console.log(`Store: ${DOMAIN}`);
  console.log(`API: ${API_VERSION}`);
  console.log('');

  const csv = fs.readFileSync(CSV_PATH, 'utf8');
  const rows = parseCSV(csv);
  console.log(`Geladen: ${rows.length} Metafield-Definitionen aus ${CSV_PATH}`);
  console.log('');

  const summary = { created: 0, already_exists: 0, errors: 0 };

  for (const row of rows) {
    const label = `${row['Owner Type'].padEnd(16)} ${row.Namespace}.${row.Key}`;
    try {
      const result = await createDefinition(row);
      if (result.status === 'created') {
        console.log(`  ✓ ${label} -> CREATED (${result.id})`);
        summary.created++;
      } else if (result.status === 'already_exists') {
        console.log(`  ~ ${label} -> already exists, skipped`);
        summary.already_exists++;
      } else {
        console.log(`  ✗ ${label} -> ${result.status}`);
        console.log(`    ${JSON.stringify(result.userErrors || result.errors)}`);
        summary.errors++;
      }
    } catch (err) {
      console.log(`  ✗ ${label} -> EXCEPTION: ${err.message}`);
      summary.errors++;
    }
  }

  console.log('');
  console.log('Summary:');
  console.log(`  Created:        ${summary.created}`);
  console.log(`  Already exists: ${summary.already_exists}`);
  console.log(`  Errors:         ${summary.errors}`);
  process.exit(summary.errors > 0 ? 1 : 0);
}

main().catch(err => {
  console.error('FATAL:', err);
  process.exit(1);
});
