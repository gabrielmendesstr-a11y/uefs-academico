import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
function extract(name,next){const start=html.indexOf('function '+name+'(');const end=next?html.indexOf('function '+next+'(',start):html.indexOf('\n',start);assert.ok(start>=0&&end>start);return html.slice(start,end)}
const ctx=vm.createContext({});
vm.runInContext(extract('avg','termInput')+'\n'+extract('gradeResult'),ctx);
test('three unit average and approval threshold',()=>{assert.equal(ctx.avg({notes:[6,7,8]}),7);assert.equal(ctx.gradeResult({notes:[6,7,8]}),'Aprovada');assert.equal(ctx.gradeResult({notes:[6,6,8]}),'Revisar resultado')});
test('weighted activities',()=>assert.equal(ctx.avg({activities:[{note:8,weight:3},{note:4,weight:1}]}),7));
test('incomplete grades remain pending',()=>{assert.equal(ctx.avg({notes:[7,'',8]}),null);assert.equal(ctx.gradeResult({activities:[{note:'',weight:1}]}),'Pendente')});
test('historical final average and exemptions',()=>{assert.equal(ctx.avg({finalMean:8}),8);assert.equal(ctx.gradeResult({status:'Dispensada'}),'Dispensada');assert.equal(ctx.gradeResult({status:'Trancada'}),'Trancada')});
function harness(accept=true){const c=vm.createContext({TextEncoder,find:code=>code==='TEST',fresh:()=>({records:{},offers:[],plans:{},term:'2027.1'}),confirm:()=>accept,alert:m=>c.alerts.push(m),alerts:[],S:{records:{old:true}},seedOffers:()=>{},render:()=>{},save:()=>{c.saved=true}});vm.runInContext(extract('valid','addOffer')+'\n'+extract('validBackup','download')+'\n'+extract('restore'),c);return c}
const backup={records:{new:true},offers:[],plans:{},term:'2026.2'};
async function restore(c,x,size){const t=JSON.stringify(x);const el={value:'file',files:[{size:size??Buffer.byteLength(t),text:async()=>t}]};c.restore(el);await new Promise(resolve=>setImmediate(resolve));return el}
test('valid backup replaces state and saves',async()=>{const c=harness();await restore(c,backup);assert.equal(c.S.records.new,true);assert.equal(c.saved,true)});
test('invalid backup preserves previous state',async()=>{const c=harness();await restore(c,{...backup,plans:[]});assert.equal(c.S.records.old,true);assert.equal(c.saved,undefined)});
test('cancelled restore preserves state',async()=>{const c=harness(false);await restore(c,backup);assert.equal(c.S.records.old,true);assert.equal(c.saved,undefined)});
test('oversized serialized backup rolls back',async()=>{const c=harness();await restore(c,{...backup,records:{large:'x'.repeat(1800000)}});assert.equal(c.S.records.old,true);assert.equal(c.saved,undefined);assert.match(c.alerts[0],/limite seguro/)});
test('oversized file rejected before reading',async()=>{const c=harness();await restore(c,backup,2100000);assert.equal(c.S.records.old,true);assert.equal(c.saved,undefined);assert.match(c.alerts[0],/2 MiB/)});
