import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const c=vm.createContext({S:{term:'2026.2',activeTerm:'2026.2',records:{},enrollments:{}},find:id=>({id,p:id==='B'?['A']:[]}),done:id=>['Aprovada','Dispensada'].includes(c.S.records[id]?.status),save:()=>{},render:()=>{},modal:{close(){}}});
for(const name of ['attData','attCount','attSet','confirmedRows','passedBefore','eligible']){const i=html.indexOf('function '+name+'(');assert.ok(i>=0);vm.runInContext(html.slice(i,html.indexOf('\n',i)),c)}
test('absence adds two and repeated marking does not duplicate',()=>{c.attSet('2026-11-01','A','absent');c.attSet('2026-11-01','A','absent');assert.equal(c.attCount(c.attData(),'A'),2)});
test('presence replaces absence and clearing removes mark',()=>{c.attSet('2026-11-01','A','present');assert.equal(c.attCount(c.attData(),'A'),0);c.attSet('2026-11-01','A','');assert.equal(Object.keys(c.attData().marks).length,0)});
test('attendance baseline and semester isolation',()=>{c.attData().baseline.A=6;c.attSet('2026-11-02','A','absent');assert.equal(c.attCount(c.attData(),'A'),8);c.S.activeTerm='2027.1';assert.equal(c.attCount(c.attData(),'A'),0);c.S.activeTerm='2026.2'});
test('prerequisite blocks enrollment until passed',()=>{assert.equal(c.eligible('B'),false);c.S.records.A={status:'Aprovada'};assert.equal(c.eligible('B'),true);assert.equal(c.eligible('A'),false)});
test('historical approval only counts before target term',()=>{c.S.enrollments={'2026.1':{rows:[{code:'A'}],grades:{A:{status:'Aprovada'}},finalized:true}};assert.equal(c.passedBefore('A','2026.1'),false);assert.equal(c.passedBefore('A','2026.2'),true)});
test('active enrollment excludes finalized semesters',()=>{c.S.enrollments['2026.2']={rows:[{code:'B'}],finalized:false};assert.equal(c.confirmedRows().length,1);c.S.enrollments['2026.2'].finalized=true;assert.equal(c.confirmedRows().length,0)});
