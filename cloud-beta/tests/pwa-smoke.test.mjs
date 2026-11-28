import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const manifest=JSON.parse(await readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
const worker=await readFile(new URL('../sw.js',import.meta.url),'utf8');
const offline=await readFile(new URL('../offline.html',import.meta.url),'utf8');
const index=await readFile(new URL('../index.html',import.meta.url),'utf8');

test('Cloud PWA manifest has an isolated app scope',()=>{
  assert.equal(manifest.start_url,'./index.html');
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.display,'standalone');
  assert.ok(manifest.name.includes('Cloud'));
  assert.ok(manifest.icons.length>=1);
});
test('Cloud service worker caches the offline fallback',()=>{
  assert.match(worker,/uefs-cloud-shell-v1/);
  assert.match(worker,/\.\/offline\.html/);
  assert.match(worker,/cache\.match\('\.\/offline\.html'\)/);
  assert.doesNotMatch(worker,/cache\.match\('\.\/index\.html'\)/);
});
test('Cloud service worker does not intercept cross-origin requests or writes',()=>{
  assert.match(worker,/url\.origin!==self\.location\.origin/);
  assert.match(worker,/request\.method!=='GET'/);
});
test('Cloud app registers only the Cloud-scoped worker',()=>{
  assert.match(index,/register\('\.\/sw\.js',\{scope:'\.\/'\}\)/);
});
test('offline fallback explains that cloud edits require connectivity',()=>{
  assert.match(offline,/precisa de internet/i);
  assert.match(offline,/não permite editar informações/i);
});
