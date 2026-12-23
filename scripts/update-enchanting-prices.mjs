// Run with Node 24. Only the embedded market snapshot is updated.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";

const catalog = new URL("../server/apps/shadowform/enchanting/index.html", import.meta.url);
const html = await readFile(catalog, "utf8");
const block = /const scan = (\{[\s\S]*?\});(?=\s*const stamp=)/;
const scan = JSON.parse(html.match(block)[1]);
assert.equal(scan.market, "WoW Forever US PvP Alliance");
assert.equal(scan.house, 110);

const response = await fetch("https://umbralmarket.com/api/forever/v1/items?region=us&set=A&faction=alliance", {
  headers: { "User-Agent": "ZysharaEmporium/1.0" },
  signal: AbortSignal.timeout(30000),
});
assert(response.ok, "Market request failed " + response.status);
const feed = await response.json();
assert(feed.region === "us" && feed.label === "PvP" && feed.set === "A" &&
  feed.faction === "alliance" && feed.house === scan.house, "Unexpected auction house");
const time = feed.scanned * 1000;
assert(Number.isSafeInteger(time) && Math.abs(Date.now() - time) < 4 * 3600000 &&
  time <= Date.now() + 300000 && time >= Date.parse(scan.scannedAt), "Invalid or stale scan");
const [id, name, mkt, qty] = ["id", "name", "mkt", "qty"].map(field => feed.fields.indexOf(field));
assert(Math.min(id, name, mkt, qty) >= 0, "Unexpected price fields");
let changed = 0;
const items = Object.entries(scan.items);
assert(items.length);
for (const [material, item] of items) {
  const rows = feed.rows.filter(row => row[id] === item.id && row[name] === material && row[qty] > 0);
  assert.equal(rows.length, 1, "Missing or ambiguous listing for " + material);
  const price = rows[0][mkt];
  assert(Number.isSafeInteger(price) && price > 0, "Invalid market price for " + material);
  if (price !== item.copper) changed++;
  item.copper = price;
}
scan.scannedAt = new Date(time).toISOString();
const updated = html.replace(block, () => "const scan = " + JSON.stringify(scan, null, 2) + ";");
if (updated !== html) await writeFile(catalog, updated);
console.log(scan.market, scan.scannedAt, items.length, "priced,", changed, "changed");
