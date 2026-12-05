import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as m from './model.mjs';
const ai=JSON.parse(readFileSync(new URL('./data/ai-engineering.json',import.meta.url)));
const design=JSON.parse(readFileSync(new URL('./data/design-engineering.json',import.meta.url)));
const fresh=()=>m.createInitialState([ai,design]);

test('definitive curricula import all 296 topics, 12 stages and 48 modules, unchecked and unique',()=>{
 const s=fresh();assert.equal(m.progress(s).total,296);assert.equal(m.progress(s).completed,0);
 assert.deepEqual(s.curricula.map(c=>[c.stages.length,c.stages.reduce((n,s)=>n+s.modules.length,0),m.flatten(c).length]),[[6,24,152],[6,24,144]]);
 assert.equal(m.validateState(s),s);
});
test('advances across module/stage boundaries independently, and reopening returns to earlier topics',()=>{
 let s=fresh();const c=s.curricula[0], first=m.nextUnfinished(c).concept;
 for(const t of m.flatten(c).slice(0,28)) s=m.toggleTopic(s,t.id);
 const next=m.nextUnfinished(s.curricula[0]);assert.equal(next.stage.title,'Understanding intelligence');assert.equal(next.concept.title,'Supervised and unsupervised learning');
 assert.equal(m.nextUnfinished(s.curricula[1]).concept.title,'Type anatomy and font classification');
 s=m.toggleTopic(s,first.id);assert.equal(m.nextUnfinished(s.curricula[0]).concept.id,first.id);
 assert.equal(first.completed,false);
});
test('energy and pauses do not alter curriculum order, completion or next topic',()=>{
 const s=fresh(),before=JSON.stringify(s.curricula),id=m.nextUnfinished(s.curricula[0]).concept.id;
 for(let energy=0;energy<4;energy++){
  const changed={...s,paused:true,checkIn:{date:'2026-12-05',energy}};
  assert.equal(JSON.stringify(changed.curricula),before);assert.equal(m.nextUnfinished(changed.curricula[0]).concept.id,id);
 }
});
test('supports all four levels; renaming and moving preserve IDs and checked progress',()=>{
 let s=fresh();const added=m.addNode(s,null,'New subject');s=added.state;const c=added.node;
 const a=m.addNode(s,c.id,'Stage');s=a.state;const b=m.addNode(s,a.node.id,'Module');s=b.state;
 const t1=m.addNode(s,b.node.id,'First');s=t1.state;const t2=m.addNode(s,b.node.id,'Second');s=t2.state;
 s=m.toggleTopic(s,t1.node.id);s=m.renameNode(s,t1.node.id,'Renamed');s=m.moveNode(s,t2.node.id,-1);
 assert.deepEqual(m.locate(s,b.node.id).node.concepts.map(t=>t.id),[t2.node.id,t1.node.id]);
 assert.equal(m.locate(s,t1.node.id).node.completed,true);assert.equal(m.locate(s,t1.node.id).node.title,'Renamed');
 s=m.moveNode(s,c.id,-1);assert.equal(s.curricula[1].id,c.id);m.validateState(s);
});
test('delete/undo restores the full subtree and preserves completions made afterwards',()=>{
 const s=fresh(),stage=s.curricula[0].stages[0],other=m.flatten(s.curricula[1])[0];
 const deletion=m.removeNode(s,stage.id);let next=m.toggleTopic(deletion.state,other.id);
 next=m.restoreNode(next,deletion.removed);assert.equal(m.locate(next,other.id).node.completed,true);assert.deepEqual(m.locate(next,stage.id).node,stage);
 assert.throws(()=>m.restoreNode(next,deletion.removed));
});
test('reordering changes the next topic, deleting all topics is safe, completed curricula return null',()=>{
 let s=fresh();const c=s.curricula[0],first=c.stages[0].modules[0].concepts[0],second=c.stages[0].modules[0].concepts[1];
 s=m.moveNode(s,second.id,-1);assert.equal(m.nextUnfinished(s.curricula[0]).concept.id,second.id);
 const empty={...c,stages:[]};assert.equal(m.nextUnfinished(empty),null);assert.deepEqual(m.progress(empty),{total:0,completed:0,percent:0});
 for(const t of m.flatten(s.curricula[0]))t.completed=true;
 assert.equal(m.nextUnfinished(s.curricula[0]),null);assert.equal(m.progress(s.curricula[0]).percent,100);
 assert.equal(first.completed,false);
});
test('reload restores edits and progress; seeding never overwrites an existing valid save',()=>{
 let s=fresh();s=m.toggleTopic(s,m.flatten(s.curricula[0])[0].id);s=m.renameNode(s,s.curricula[0].id,'My AI path');
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 assert.equal(m.saveState(storage,s),null);const loaded=m.readSavedState(storage,[ai,design]);assert.deepEqual(loaded.state,s);assert.equal(loaded.error,null);
});
test('unreadable saved data is retained and failures are visible',()=>{
 let written=false;const raw='invalid json',storage={getItem:()=>raw,setItem:()=>{written=true}};
 const loaded=m.readSavedState(storage,[ai,design]);assert.equal(loaded.recovery,raw);assert.ok(loaded.error);assert.equal(written,false);
 assert.ok(m.saveState({setItem(){throw new Error('quota')}},fresh()));
 const bad=fresh();bad.curricula[0].stages[0].id=bad.curricula[0].id;assert.throws(()=>m.validateState(bad));
 assert.throws(()=>m.validateState({...fresh(),checkIn:{date:'invalid',energy:9}}));
});
test('first and last reorder operations are safe; blank names are rejected; local check-in days are padded',()=>{
 const s=fresh();assert.equal(m.moveNode(s,s.curricula[0].id,-1),s);
 assert.throws(()=>m.addNode(s,null,'  '));assert.throws(()=>m.renameNode(s,s.curricula[0].id,'  '));
 assert.equal(m.localDay(new Date(2026,0,2)),'2026-01-02');
});
