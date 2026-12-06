import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bootstrapAccount,createSyncController,accountCacheKey} from './sync-core.mjs';
import {createInitialState} from './model.mjs';
const seeds=['ai-engineering','design-engineering'].map(n=>JSON.parse(readFileSync(new URL(`./data/${n}.json`, import.meta.url))));
const fresh=()=>createInitialState(seeds);
function harness(t,{local=fresh(),remote=null,baseline=null,localChanges=false,readError=false,writeError=false}={}) {
 let row=remote?structuredClone(remote):null,current=structuredClone(local),cache,states=[],writes=0,archived=null;
 const controller=createSyncController({userId:'user-a',initial:{baseline,revision:baseline?0:null,localChanges},getLocal:()=>current,replaceLocal:s=>{current=s},load:async()=>{if(readError)throw new Error('offline');return structuredClone(row)},save:async(id,state,revision)=>{
  if(writeError)throw new Error('offline');
  if((row&&row.revision!==revision)||(!row&&revision!==null)){const e=new Error('conflict');e.code='ORBIT_CONFLICT';throw e}
  writes++;row={state:structuredClone(state),revision:row?row.revision+1:0};return structuredClone(row)
 },writeCache:c=>{cache=structuredClone(c)},archiveLocal:s=>{archived=structuredClone(s)},onStatus:s=>states.push(s),debounceMs:100000});
 t.after(()=>controller.dispose());return {controller,edit(fn){fn(current);controller.changed()},get current(){return current},get row(){return row},get cache(){return cache},get status(){return states.at(-1)},get writes(){return writes},get archived(){return archived},external(s){row=s}};
}
test('new device loads remote progress before any write',async t=>{
 const remote=fresh();remote.curricula[0].stages[0].modules[0].concepts[0].completed=true;
 const h=harness(t,{remote:{state:remote,revision:7}});await h.controller.start();assert.deepEqual(h.current,remote);assert.equal(h.writes,0);assert.equal(h.status.phase,'synced');
});
test('missing cloud row inserts current local roadmap, then edits save with increasing revisions',async t=>{
 const local=fresh();local.curricula[0].title='Personal AI';const h=harness(t,{local,localChanges:true});await h.controller.start();await h.controller.flush();assert.equal(h.row.state.curricula[0].title,'Personal AI');assert.equal(h.row.revision,0);
 h.edit(s=>s.paused=true);await h.controller.flush();assert.equal(h.row.state.paused,true);assert.equal(h.row.revision,1);
});
test('offline pending state survives restart and uploads when remote baseline is unchanged',async t=>{
 const base=fresh(),local=structuredClone(base);local.paused=true;
 const h=harness(t,{local,baseline:JSON.stringify(base),localChanges:true,remote:{state:base,revision:0}});await h.controller.start();assert.equal(h.current.paused,true);await h.controller.flush();assert.equal(h.row.state.paused,true);assert.equal(h.status.phase,'synced');
});
test('conflicting local and remote edits never overwrite either copy automatically',async t=>{
 const base=fresh(),local=structuredClone(base),remote=structuredClone(base);local.paused=true;remote.palette='plum';
 const h=harness(t,{local,baseline:JSON.stringify(base),localChanges:true,remote:{state:remote,revision:2}});await h.controller.start();await h.controller.flush();assert.equal(h.status.phase,'conflict');assert.equal(h.current.paused,true);assert.equal(h.row.state.palette,'plum');assert.equal(h.writes,0);
 await h.controller.useCloud();assert.equal(h.archived.paused,true);assert.equal(h.current.palette,'plum');assert.equal(h.status.phase,'synced');
});
test('stale write detected by CAS pauses saving',async t=>{
 const base=fresh();const h=harness(t,{remote:{state:base,revision:0}});await h.controller.start();h.edit(s=>s.paused=true);h.external({state:{...base,palette:'plum'},revision:1});await h.controller.flush();assert.equal(h.status.phase,'conflict');assert.equal(h.current.paused,true);assert.equal(h.row.state.paused,false);
});
test('failed request keeps local changes and reports failure',async t=>{
 const base=fresh();const h=harness(t,{remote:{state:base,revision:0},writeError:true});await h.controller.start();h.edit(s=>s.paused=true);await h.controller.flush();assert.equal(h.status.phase,'error');assert.equal(h.cache.state.paused,true);assert.deepEqual(JSON.parse(h.cache.baseline),base);
});
test('failed initial fetch permits local work without writing to cloud',async t=>{
 const h=harness(t,{readError:true});await h.controller.start();assert.equal(h.status.ready,true);h.edit(s=>s.paused=true);await h.controller.flush();assert.equal(h.writes,0);assert.equal(h.cache.state.paused,true);
});
test('lost save acknowledgement reconciles if the cloud already matches the local copy',async t=>{
 const base=fresh(),local={...base,paused:true};const h=harness(t,{local,baseline:JSON.stringify(base),localChanges:true,remote:{state:local,revision:4}});await h.controller.start();assert.equal(h.status.phase,'synced');assert.equal(h.writes,0);
});
test('a state change while saving queues the latest state without replacing it with the response',async t=>{
 let current=fresh(),row={state:structuredClone(current),revision:0},release;
 const c=createSyncController({userId:'a',initial:{baseline:null,revision:null,localChanges:false},getLocal:()=>current,replaceLocal:s=>{current=s},load:async()=>structuredClone(row),save:async(id,s,rev)=>{await new Promise(r=>{release=r});row={state:s,revision:rev+1};return structuredClone(row)},writeCache:()=>{},archiveLocal:()=>{},onStatus:()=>{},debounceMs:100000});t.after(()=>c.dispose());await c.start();current={...current,paused:true};c.changed();const pending=c.flush();await Promise.resolve();current={...current,palette:'plum'};c.changed();release();await pending;assert.equal(current.palette,'plum');assert.equal(c.inspect().dirty,true);assert.equal(row.state.palette,'ink');
});
test('account caches are isolated and pre-login progress is claimed by only one account',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};let legacy=fresh();legacy.paused=true;store.set('orbit.frontend.v1',JSON.stringify(legacy));
 const a=bootstrapAccount(storage,'a',seeds);assert.equal(a.state.paused,true);assert.ok(store.has(accountCacheKey('a')));
 const b=bootstrapAccount(storage,'b',seeds);assert.equal(b.state.paused,false);assert.equal(b.localChanges,false);
 const again=bootstrapAccount(storage,'a',seeds);assert.equal(again.state.paused,true);
});

test('a stalled cloud request releases the loading screen with a retryable error',async t=>{
 let status;const state=fresh();const c=createSyncController({userId:'a',initial:{baseline:null,revision:null,localChanges:false},getLocal:()=>state,replaceLocal:()=>{},load:()=>new Promise(()=>{}),save:async()=>{},writeCache:()=>{},archiveLocal:()=>{},onStatus:s=>{status=s},requestTimeoutMs:5});t.after(()=>c.dispose());await c.start();assert.equal(status.phase,'error');assert.equal(status.ready,true);
});

