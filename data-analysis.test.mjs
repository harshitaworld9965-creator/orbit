import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dataAnalysisSeed,upgradeDataAnalysis,isDataAnalysis,dataMilestones,DATA_ANALYSIS_IMPORT} from './data-analysis.mjs';
import {createInitialState,validateState,flatten,progress,setTopicFluency,nextUnfinished,FLUENCY_LEVELS,renameNode,moveNode,addNode,removeNode} from './model.mjs';
import {upgradeCurricula} from './curriculum-upgrade.mjs';
import {progressOverview} from './progress-view.mjs';
import {captureLearningActivity,activityRecords} from './learning-activity.mjs';
import {createSyncController,bootstrapAccount,accountCacheKey} from './sync-core.mjs';
import {stableStringify} from './stable-json.mjs';
const read=n=>JSON.parse(readFileSync(new URL(`./data/${n}.json`,import.meta.url)));
const source=read('data-analyst-orbit-syllabus').track,seeds=[read('ai-engineering'),read('design-engineering')],coding=read('coding-fluency-lab');
const fresh=()=>upgradeCurricula(createInitialState(seeds),coding),track=s=>s.curricula.find(isDataAnalysis),clock={now:new Date('2026-12-08T20:00:00Z'),timeZone:'Asia/Kolkata'};
test('source fidelity: exact ordered hierarchy, wording, project metadata, states and milestone links',()=>{
 const c=dataAnalysisSeed();assert.equal(c.stages.length,5);assert.equal(c.stages.flatMap(s=>s.modules).length,15);assert.equal(flatten(c).length,90);assert.deepEqual(c.topicProgressStates,source.topicProgressStates);assert.equal(c.accent,source.accentColor);
 assert.deepEqual(c.stages.map(s=>({...s,modules:s.modules.map(({concepts,...m})=>({...m,checkpoints:concepts.map(t=>t.title)}))})),source.stages);assert.deepEqual(c.milestones,source.milestones);
 assert.equal(c.stages.flatMap(s=>s.modules).filter(m=>m.type==='portfolio-project').length,4);assert.ok(flatten(c).every(t=>!t.completed&&t.fluency==='not-started'));assert.equal(new Set(flatten(c).map(t=>t.id)).size,90);validateState(fresh());
});
test('additive migration preserves all other curricula, existing activity and preferences, runs once and respects deletion',()=>{
 const before=fresh();const without={...before,curricula:before.curricula.filter(c=>!isDataAnalysis(c)),curriculumImports:before.curriculumImports.filter(x=>x!==DATA_ANALYSIS_IMPORT),learningActivity:{version:1,startedAt:clock.now.toISOString(),records:{}},uiPreferences:{progressView:'projects'}};
 flatten(without.curricula[0])[0].completed=true;const original=structuredClone(without),next=upgradeDataAnalysis(without);assert.deepEqual(without,original);without.curricula.forEach((c,i)=>assert.equal(next.curricula[i],c));assert.equal(next.learningActivity,without.learningActivity);assert.equal(next.uiPreferences,without.uiPreferences);assert.equal(upgradeDataAnalysis(next),next);
 const deleted=removeNode(next,track(next).id).state;assert.equal(upgradeDataAnalysis(deleted),deleted);
});
test('existing title-matched tab keeps custom IDs, completed states and order without duplicate checkpoints',()=>{
 const seed=dataAnalysisSeed(),old=structuredClone(seed);old.id='my-data-tab';delete old.syllabusId;old.stages[0].id='my-stage';const module=old.stages[0].modules[0];module.id='my-module';module.concepts[0].id='my-checkpoint';module.concepts[0].completed=true;delete module.concepts[0].fluency;module.concepts.reverse();old.stages[0].modules.reverse();old.stages[0].modules.pop();old.milestones=[];
 const state=createInitialState(seeds);state.curricula.push(old);const next=upgradeDataAnalysis(state),c=track(next);assert.equal(c.id,old.id);assert.equal(next.curricula.length,3);assert.equal(c.stages[0].id,'my-stage');assert.equal(flatten(c).filter(t=>t.title===source.stages[0].modules[0].checkpoints[0]).length,1);assert.equal(flatten(c).length,90);
 // The removed old module is inserted from the source; existing project ordering remains.
 assert.equal(c.stages[0].modules[0].id,old.stages[0].modules[0].id);assert.equal(c.stages[0].modules.find(m=>m.id==='spreadsheet-analysis').concepts[0].completed,false);assert.equal(upgradeDataAnalysis(next),next);
});
test('matching existing modules and checkpoints preserve completed progress and milestone module references',()=>{
 const old=dataAnalysisSeed();old.id='old-tab';delete old.syllabusId;const m=old.stages[0].modules[2];m.id='old-project-module';m.concepts[0].id='old-checkpoint';m.concepts[0].completed=true;delete m.concepts[0].fluency;old.milestones=[];
 const state=createInitialState(seeds);state.curricula.push(old);const c=track(upgradeDataAnalysis(state));assert.equal(c.stages[0].modules[2].concepts[0].id,'old-checkpoint');assert.equal(c.stages[0].modules[2].concepts[0].fluency,'fluent');assert.equal(dataMilestones(c)[0].moduleId,'old-project-module');assert.equal(dataMilestones(c)[0].completed,1);
});
test('five levels drive partial progress, ordered resume and milestones without affecting Portfolio Lab',()=>{
 let s=fresh();const pf=s.curricula.find(c=>c.id==='portfolio-lab'),id=flatten(track(s))[0].id;
 for(const level of FLUENCY_LEVELS){s=setTopicFluency(s,id,level.id);assert.equal(progress(track(s).stages[0].modules[0]).percent,level.value/5);assert.equal(nextUnfinished(track(s)).concept.id,level.id==='fluent'?flatten(track(s))[1].id:id);assert.deepEqual(s.curricula.find(c=>c.id==='portfolio-lab'),pf);}
 assert.equal(progressOverview(s,'concepts').total,530);assert.equal(progressOverview(s,'projects').total,768);assert.equal(progressOverview(s,'projects').completed,0);
 const m=track(s).stages[0].modules[2];for(const t of m.concepts)s=setTopicFluency(s,t.id,'fluent');assert.equal(dataMilestones(track(s))[0].achieved,true);assert.equal(dataMilestones(track(s)).filter(m=>m.achieved).length,1);
 s=setTopicFluency(s,m.concepts[0].id,'understood');assert.equal(dataMilestones(track(s))[0].achieved,false);const removed=removeNode(s,m.id).state;assert.equal(dataMilestones(track(removed))[0].available,false);assert.equal(dataMilestones(track(removed))[0].achieved,false);
});
test('edits/reorder/add/delete keep stable progress IDs and do not reseed removed content',()=>{
 let s=fresh(),id=flatten(track(s))[0].id;s=setTopicFluency(s,id,'fluent');s=renameNode(s,id,'Custom checkpoint');s=moveNode(s,id,1);const added=addNode(s,track(s).stages[0].modules[0].id,'Custom practice');s=added.state;assert.equal(added.node.fluency,'not-started');assert.equal(flatten(track(s)).find(t=>t.id===id).completed,true);s=removeNode(s,id).state;assert.equal(upgradeDataAnalysis(s),s);assert.equal(flatten(track(s)).some(t=>t.id===id),false);
});
test('project-module fluency logs a single automatic local-day concept activity, never a portfolio event',()=>{
 const before=fresh(),id=track(before).stages[0].modules[2].concepts[0].id;assert.equal(activityRecords(before).length,0);let next=captureLearningActivity(before,setTopicFluency(before,id,'understood'),clock);next=captureLearningActivity(next,setTopicFluency(next,id,'fluent'),clock);const records=activityRecords(next);assert.equal(records.length,1);assert.equal(records[0].day,'2026-12-09');assert.equal(records[0].trackId,'data-analysis');assert.equal(records[0].kind,'concept');assert.notEqual(records[0].source,'portfolio');assert.equal(progressOverview(next,'concepts').completed,1);assert.equal(progressOverview(next,'projects').completed,0);validateState(next);
});
test('ambiguous duplicate tabs and global ID collisions fail before saving',()=>{
 const s=createInitialState(seeds),c=dataAnalysisSeed();s.curricula.push(c,{...structuredClone(c),id:'other-tab'});assert.throws(()=>upgradeDataAnalysis(s),/Multiple/);const clean=createInitialState(seeds);clean.curricula[0].stages[0].id=c.stages[0].id;assert.throws(()=>upgradeDataAnalysis(clean));
});
test('new track, fluency and heatmap survive revision sync and another-device hydration with isolated account caches',async t=>{
 let local=fresh(),row={state:structuredClone(local),revision:3};const controller=createSyncController({userId:'data-owner',initial:{baseline:null,revision:null,localChanges:false},getLocal:()=>local,replaceLocal:s=>local=s,load:async()=>structuredClone(row),save:async(_,s,rev)=>{assert.equal(rev,row.revision);row={state:JSON.parse(stableStringify(s)),revision:rev+1};return structuredClone(row);},writeCache:()=>{},archiveLocal:()=>{},onStatus:()=>{},debounceMs:100000});t.after(()=>controller.dispose());await controller.start();local=captureLearningActivity(local,setTopicFluency(local,flatten(track(local))[0].id,'fluent'),clock);controller.changed();await controller.flush();let other;
 const device=createSyncController({userId:'data-owner',initial:{baseline:null,revision:null,localChanges:false},getLocal:()=>fresh(),replaceLocal:s=>other=s,load:async()=>structuredClone(row),save:async()=>assert.fail('Hydration must not write'),writeCache:()=>{},archiveLocal:()=>{},onStatus:()=>{}});t.after(()=>device.dispose());await device.start();assert.equal(progress(track(other)).completed,1);assert.equal(activityRecords(other).length,1);const cache=JSON.stringify({state:other,baseline:stableStringify(other),revision:row.revision,localChanges:false}),storage={getItem:k=>k===accountCacheKey('data-owner')?cache:null,setItem:()=>{}};assert.equal(progress(track(bootstrapAccount(storage,'data-owner',[]).state)).completed,1);assert.equal(bootstrapAccount(storage,'someone-else',[]).state.curricula.length,0);
});
