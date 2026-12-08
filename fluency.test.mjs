import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createInitialState,flatten,progress,nextUnfinished,setTopicFluency,addNode,removeNode,validateState,FLUENCY_LEVELS} from './model.mjs';
import {upgradeCurricula} from './curriculum-upgrade.mjs';
import {stableStringify} from './stable-json.mjs';
import {createSyncController} from './sync-core.mjs';
const read=n=>JSON.parse(readFileSync(new URL(`./data/${n}.json`,import.meta.url)));
const seed=read('coding-fluency-lab'), fresh=()=>createInitialState([read('ai-engineering'),read('design-engineering')]);
test('144 unchecked topics in six ordered stages and 24 modules; unique IDs',()=>{
 const state=upgradeCurricula(fresh(),seed);validateState(state);
 assert.equal(seed.stages.length,6);assert.equal(seed.stages.flatMap(s=>s.modules).length,24);assert.equal(flatten(seed).length,144);
 assert.ok(flatten(seed).every(t=>!t.completed&&t.fluency==='not-started'));
 const {projectLearning,...original}=state.curricula[2];assert.deepEqual(original,seed);assert.equal(projectLearning.version,2);
});
test('upgrade preserves existing edits and 4 AI / 2 Design completions, is immutable and idempotent',()=>{
 const old=fresh();flatten(old.curricula[0]).slice(0,4).forEach(t=>t.completed=true);flatten(old.curricula[1]).slice(0,2).forEach(t=>t.completed=true);old.curricula[0].title='My AI';old.paused=true;
 const before=structuredClone(old),next=upgradeCurricula(old,seed);
 assert.deepEqual(old,before);assert.deepEqual(next.curricula.slice(0,2),before.curricula);assert.equal(next.curricula[0],old.curricula[0]);
 assert.equal(progress(next).completed,6);assert.equal(upgradeCurricula(next,seed),next);
 const deleted=removeNode(next,seed.id).state;assert.equal(upgradeCurricula(deleted,seed),deleted);
});
test('all five fluency levels contribute partial progress; sequence advances only at Fluent',()=>{
 let state=upgradeCurricula(fresh(),seed);const id=flatten(seed)[0].id;
 for(const level of FLUENCY_LEVELS){state=setTopicFluency(state,id,level.id,'Built independently in a test fixture');const c=state.curricula[2],m=c.stages[0].modules[0];assert.equal(progress(m).percent,Math.round(level.value/6));assert.equal(nextUnfinished(c).concept.id,level.id==='fluent'?flatten(seed)[1].id:id);}
 state=setTopicFluency(state,id,'understood');assert.equal(nextUnfinished(state.curricula[2]).concept.id,id);
 assert.throws(()=>setTopicFluency(state,id,'made-up'));assert.equal(progress(state.curricula[0]).percent,0);
 const added=addNode(state,'cfl-m01','My exercise');assert.equal(added.node.fluency,'not-started');assert.equal(added.node.completed,false);
});
test('legacy binary toggles normalize without losing custom fluency track edits',()=>{
 let state=upgradeCurricula(fresh(),seed);state.curricula[2].title='My lab';const topics=flatten(state.curricula[2]);topics[0].completed=true;topics[1].fluency='fluent';topics[1].completed=false;
 const next=upgradeCurricula(state,seed);assert.equal(next.curricula[2].title,'My lab');assert.equal(flatten(next.curricula[2])[0].fluency,'fluent');assert.equal(flatten(next.curricula[2])[1].fluency,'not-started');
});
test('canonical comparison ignores object keys, preserves all array sequences',()=>{
 assert.equal(stableStringify({z:1,a:{y:2,x:3}}),stableStringify({a:{x:3,y:2},z:1}));assert.notEqual(stableStringify([1,2]),stableStringify([2,1]));
});
test('remote-first upgrade archives old state, saves once despite JSONB key reordering, restores on another device',async t=>{
 const remote=fresh();flatten(remote.curricula[0])[0].completed=true;let local=fresh(),row={state:remote,revision:8},writes=0,archive;
 const c=createSyncController({userId:'test',initial:{baseline:null,revision:null,localChanges:false},getLocal:()=>local,replaceLocal:s=>local=s,load:async()=>structuredClone(row),save:async(_,s,rev)=>{assert.equal(rev,8);writes++;row={state:JSON.parse(stableStringify(s)),revision:9};return structuredClone(row)},writeCache:()=>{},archiveLocal:s=>archive=structuredClone(s),onStatus:()=>{},upgrade:s=>upgradeCurricula(s,seed),debounceMs:100000});t.after(()=>c.dispose());
 assert.equal(local.curricula.length,2);await c.start();assert.deepEqual(archive,remote);assert.equal(local.curricula.length,5);assert.equal(progress(local.curricula[0]).completed,1);await c.flush();await c.flush();assert.equal(writes,1);assert.equal(c.inspect().dirty,false);await c.refresh();assert.equal(c.inspect().dirty,false);assert.deepEqual(local.curricula.slice(0,2),remote.curricula);
});

