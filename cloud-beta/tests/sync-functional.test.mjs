import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('async function flush()');
const end=html.indexOf('window.cloudSave=',start);
assert.ok(start>=0&&end>start);
function setup(response){
 const storage=new Map();
 const query={eq(){return this},select(){return Promise.resolve(response)}};
 const ctx=vm.createContext({ready:true,busy:false,pending:'{"records":{}}',conflict:false,revision:1,draftRevision:1,uid:'test',note:{},localStorage:{setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},c:{from:()=>({update:()=>query,insert:()=>query})}});
 vm.runInContext(html.slice(start,end),ctx);
 ctx.persistDraft();
 return {ctx,storage};
}
test('successful sync advances revision and clears draft',async()=>{const {ctx,storage}=setup({data:[{revision:2}],error:null});await ctx.flush();assert.equal(ctx.revision,2);assert.equal(ctx.pending,null);assert.equal(storage.size,0)});
test('stale revision preserves local draft and blocks overwrite',async()=>{const {ctx,storage}=setup({data:[],error:null});await ctx.flush();assert.equal(ctx.conflict,true);assert.equal(ctx.revision,1);assert.equal(storage.size,1);assert.ok(ctx.pending)});
test('network error retains pending data',async()=>{const {ctx,storage}=setup({data:null,error:{message:'offline'}});await ctx.flush();assert.equal(ctx.busy,false);assert.equal(ctx.conflict,false);assert.ok(ctx.pending);assert.equal(storage.size,1)});
test('duplicate insert detects conflict',async()=>{const {ctx,storage}=setup({data:null,error:{code:'23505'}});ctx.revision=0;ctx.draftRevision=0;ctx.persistDraft();await ctx.flush();assert.equal(ctx.conflict,true);assert.equal(storage.size,1)});

test('edits during an in-flight save are sent with the new revision',async()=>{
 const {ctx,storage}=setup({data:[],error:null});
 let release;const first=new Promise(resolve=>{release=resolve});const writes=[];
 ctx.c={from:()=>({update(payload){const entry={payload,filters:{}};writes.push(entry);return {eq(k,v){entry.filters[k]=v;return this},select(){return writes.length===1?first:Promise.resolve({data:[{revision:3}],error:null})}}}})};
 const running=ctx.flush();
 ctx.pending=JSON.stringify({records:{A:{note:9}}});ctx.persistDraft();
 release({data:[{revision:2}],error:null});
 await running;await new Promise(resolve=>setImmediate(resolve));
 assert.equal(writes.length,2);assert.equal(writes[1].filters.revision,2);assert.equal(writes[1].payload.data.records.A.note,9);assert.equal(ctx.revision,3);assert.equal(ctx.pending,null);assert.equal(storage.size,0);
});
test('conflict prevents further writes until explicitly resolved',async()=>{
 const {ctx}=setup({data:[],error:null});await ctx.flush();
 ctx.c={from(){throw Error('unexpected write')}};
 await ctx.flush();assert.equal(ctx.conflict,true);assert.ok(ctx.pending);
});
