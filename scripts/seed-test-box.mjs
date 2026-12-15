#!/usr/bin/env node
/*
 * scripts/seed-test-box.mjs
 *
 * Legt 5 Snack-Filler-Produkte + 1 Box-Produkt in einem Entwicklungs-Store an
 * und befuellt die Box mit brandnooz.*-Metafields zum Verifizieren des
 * Box-PDP-Looks.
 *
 * Nur fuer Entwicklungs-Stores. Es gibt keinen Standard-Store mehr: Ziel und
 * Schluessel muessen ausdruecklich gesetzt werden, z. B.
 *   SHOPIFY_STORE_DOMAIN=<dev-store>.myshopify.com SHOPIFY_ADMIN_TOKEN=shpat_... \
 *     node scripts/seed-test-box.mjs
 * Der Live-Store brandnooz-de und der eingefrorene Dev-Store werden abgelehnt.
 * Idempotent NICHT — bei wiederholtem Aufruf werden weitere Produkte erstellt.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const BLOCKED_DOMAINS = ['brandnooz-de.myshopify.com', 'devbrandnooz-bbcqxywm.myshopify.com'];
const API_VERSION = '2024-10';

function loadEnv() {
  const tokensPath = path.join(os.homedir(), '.config', 'brandnooz', 'tokens.env');
  if (!fs.existsSync(tokensPath)) return;
  for (const line of fs.readFileSync(tokensPath, 'utf8').split('\n')) {
    const m = line.trim().match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      process.env[m[1]] = v;
    }
  }
}
loadEnv();
const TOKEN = process.env.SHOPIFY_ADMIN_TOKEN;
const DOMAIN = process.env.SHOPIFY_STORE_DOMAIN;
if (!TOKEN || !DOMAIN) {
  console.error('FEHLER: SHOPIFY_STORE_DOMAIN und SHOPIFY_ADMIN_TOKEN fuer einen Entwicklungs-Store setzen.');
  process.exit(1);
}
if (BLOCKED_DOMAINS.includes(DOMAIN)) {
  console.error(`ABBRUCH: ${DOMAIN} ist kein Entwicklungs-Store. Testprodukte nur in Dev-Stores anlegen.`);
  process.exit(1);
}

async function gql(query, variables) {
  const res = await fetch(`https://${DOMAIN}/admin/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error('GraphQL errors: ' + JSON.stringify(json.errors));
  return json.data;
}

const PRODUCT_CREATE = `
  mutation productCreate($input: ProductInput!) {
    productCreate(input: $input) {
      product { id handle title onlineStoreUrl }
      userErrors { field message }
    }
  }
`;

async function createProduct(input) {
  const d = await gql(PRODUCT_CREATE, { input });
  if (d.productCreate.userErrors.length) {
    throw new Error('productCreate userErrors: ' + JSON.stringify(d.productCreate.userErrors));
  }
  return d.productCreate.product;
}

const FILLERS = [
  { title: 'Lorenz Erdnussflips Mini', vendor: 'Lorenz Snack-World', productType: 'Snack' },
  { title: 'Haribo Goldbaeren 100g', vendor: 'Haribo', productType: 'Suessigkeit' },
  { title: 'Ritter Sport Knusperflakes', vendor: 'Ritter Sport', productType: 'Schokolade' },
  { title: 'Bahlsen Pick Up Choco', vendor: 'Bahlsen', productType: 'Keks' },
  { title: 'Capri-Sun Multivitamin 0,2l', vendor: 'Capri-Sun', productType: 'Getraenk' },
];

async function main() {
  console.log(`Store: ${DOMAIN}`);
  console.log('');
  console.log('1) Filler-Produkte anlegen (5 Stueck):');
  const fillers = [];
  for (const f of FILLERS) {
    const p = await createProduct({ ...f, status: 'ACTIVE', tags: ['brandnooz-test-filler'] });
    fillers.push(p);
    console.log(`   ✓ ${p.handle} (${p.id})`);
  }

  console.log('');
  console.log('2) Box-Produkt anlegen mit allen Metafields:');

  const today = new Date();
  const date1 = new Date(today); date1.setDate(today.getDate() + 30);
  const date2 = new Date(today); date2.setDate(today.getDate() + 60);
  const isoDate = (d) => d.toISOString().slice(0, 10);

  const boxInput = {
    title: 'Brandnooz Test-Box Mai 2026',
    vendor: 'Brandnooz',
    productType: 'Probierbox',
    status: 'ACTIVE',
    tags: ['brandnooz-test-box'],
    descriptionHtml: '<p>Das ist eine Test-Box, automatisch via Seed-Script angelegt, um die PDP-Box-Sections zu verifizieren.</p>',
    metafields: [
      { namespace: 'brandnooz', key: 'edition_type', type: 'single_line_text_field', value: 'LimitedEdition' },
      { namespace: 'brandnooz', key: 'box_contents', type: 'list.product_reference',
        value: JSON.stringify(fillers.map(f => f.id)) },
      { namespace: 'brandnooz', key: 'box_contents_count', type: 'number_integer', value: String(fillers.length) },
      { namespace: 'brandnooz', key: 'target_value_of_goods', type: 'money',
        value: JSON.stringify({ amount: '35.00', currency_code: 'EUR' }) },
      { namespace: 'brandnooz', key: 'minimum_value_of_goods', type: 'money',
        value: JSON.stringify({ amount: '25.00', currency_code: 'EUR' }) },
      { namespace: 'brandnooz', key: 'donation_per_box', type: 'money',
        value: JSON.stringify({ amount: '1.50', currency_code: 'EUR' }) },
      { namespace: 'brandnooz', key: 'delivery_dates', type: 'list.date',
        value: JSON.stringify([isoDate(date1), isoDate(date2)]) },
      { namespace: 'brandnooz', key: 'parcel_station_possible', type: 'boolean', value: 'true' },
      { namespace: 'brandnooz', key: 'delivery_date_selectable', type: 'boolean', value: 'true' },
      { namespace: 'brandnooz', key: 'alcohol_substitutable', type: 'boolean', value: 'false' },
    ],
  };

  const box = await createProduct(boxInput);
  console.log(`   ✓ ${box.handle} (${box.id})`);
  console.log('');
  console.log('Fertig. Box-PDP-URL:');
  console.log(`   https://${DOMAIN.replace('.myshopify.com','')}.myshopify.com/products/${box.handle}`);
  console.log(`   ODER im Admin:`);
  console.log(`   https://admin.shopify.com/store/${DOMAIN.replace('.myshopify.com','')}/products/${box.id.split('/').pop()}`);
}

main().catch(err => { console.error('FATAL:', err); process.exit(1); });
