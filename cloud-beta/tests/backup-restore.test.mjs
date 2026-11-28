import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const html=await readFile(new URL('../index.html',import.meta.url),'utf8');

test('backup restore validates required legacy fields before replacing state',()=>{
  assert.match(html,/function validBackup\(x\)/);
  assert.match(html,/!obj\(x\.records\)/);
  assert.match(html,/!Array\.isArray\(x\.offers\)/);
  assert.match(html,/!obj\(x\.plans\)/);
  assert.match(html,/typeof x\.term!=='string'/);
  assert.match(html,/!x\.offers\.every\(valid\)/);
});
test('backup restore validates optional structured data when present',()=>{
  assert.match(html,/x\.enrollments!==undefined/);
  assert.match(html,/x\.turmaEdits!==undefined/);
  assert.match(html,/x\.events!==undefined/);
  assert.match(html,/x\.links!==undefined/);
  assert.match(html,/x\.attendance!==undefined/);
});
test('backup restore rejects oversized files before reading and preserves current state on invalid input',()=>{
  assert.match(html,/file\.size>2\*1024\*1024/);
  assert.match(html,/Os dados atuais foram mantidos/);
  assert.match(html,/finally\{el\.value=''\}/);
});
test('backup restore retains the explicit confirmation before replacing data',()=>{
  assert.match(html,/if\(!confirm\('Importar backup e substituir os dados acadêmicos atuais\?/);
});

test('backup checks serialized size after catalog migration before rendering',()=>{
  assert.ok(html.includes('seedOffers();S.officialSeedV2=true;if(new TextEncoder().encode(JSON.stringify(S)).length>1800000)'));
  assert.ok(html.includes('S=previous;render();throw e'));
});
