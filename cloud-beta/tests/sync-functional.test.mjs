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
