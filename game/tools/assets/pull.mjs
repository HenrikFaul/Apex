#!/usr/bin/env node
// assets:pull (W04 4.8): a zarolas (assets.lock.json) szerint letolt es
// hash-t ellenoriz. Tarolofuggetlen: url lehet https:// vagy file://.
// Amig ADR-004 HOLD es url=null: helyi fajl hash-ellenorzese; hianyzo fajl
// explicit hiba (nincs nema tartalek), a tarolodontesre hivatkozva.
import { Buffer } from 'node:buffer';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { dirname, join } from 'node:path';
import { readJson, root, sha256 } from './lib.mjs';

const lock = readJson('assets.lock.json');
const errors = [];
let local = 0;
let downloaded = 0;
for (const file of lock.files) {
  const dest = join(root, 'public', file.path);
  if (existsSync(dest)) {
    const data = readFileSync(dest);
    if (data.length === file.bytes && sha256(data) === file.sha256) {
      local += 1;
      continue;
    }
    if (!file.url) {
      errors.push(`${file.path}: helyi fajl hash/meret elter, url nelkul nem javithato`);
      continue;
    }
  }
  if (!file.url) {
    errors.push(`${file.path}: hianyzik es nincs url (ADR-004 tarolodontes HOLD)`);
    continue;
  }
  try {
    const data = file.url.startsWith('file://')
      ? readFileSync(new URL(file.url))
      : Buffer.from(await (await fetch(file.url)).arrayBuffer());
    if (data.length !== file.bytes || sha256(data) !== file.sha256) {
      errors.push(`${file.path}: letoltott tartalom hash/meret elter - nem irjuk ki`);
      continue;
    }
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data);
    downloaded += 1;
  } catch (thrown) {
    errors.push(
      `${file.path}: letoltes sikertelen: ${thrown instanceof Error ? thrown.message : String(thrown)}`,
    );
  }
}
if (errors.length > 0) {
  console.error(`assets:pull FAIL (${errors.length}):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(
  `assets:pull PASS: ${lock.files.length} fajl (${local} helyi hash-ok, ${downloaded} letoltve+ellenorizve), tarolas: ${lock.storage.status}.`,
);
