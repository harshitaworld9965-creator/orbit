import source from './data/data-analyst-orbit-syllabus.json' with {type:'json'};
import { FLUENCY_LEVELS, progress, validateState } from './model.mjs';
export const DATA_ANALYSIS_IMPORT='data-analysis@1.0.0';
export const isDataAnalysis=c=>c?.id===source.track.id||c?.syllabusId===source.track.id;

// The source has checkpoint strings. Allocate IDs once from their original module
// and position; all subsequent edits use the persisted ID, never the edited title.
export function dataAnalysisSeed(){
 const {name,accentColor,topicProgressStates,stages,...metadata}=structuredClone(source.track);
 if(JSON.stringify(topicProgressStates)!==JSON.stringify(FLUENCY_LEVELS.map(x=>x.label)))throw Error('Unsupported Data Analysis progress states.');
 return {...metadata,title:name,schemaVersion:source.schemaVersion,syllabusId:source.track.id,tracking:'fluency',accent:accentColor,topicProgressStates,
  stages:stages.map(stage=>({...stage,modules:stage.modules.map(({checkpoints,...module})=>({...module,concepts:checkpoints.map((title,i)=>({id:`da-${module.id}-c${String(i+1).padStart(2,'0')}`,title,completed:false,fluency:'not-started'}))}))}))};
}

// Merge only on the first import. Existing IDs, status, ordering and edits win.
// A matching title supports a pre-existing tab created with an arbitrary ID.
export function upgradeDataAnalysis(state){
 const imports=state.curriculumImports||[];
 if(imports.includes(DATA_ANALYSIS_IMPORT))return state;
 const seed=dataAnalysisSeed(),matches=state.curricula.filter(c=>isDataAnalysis(c)||c.title?.trim().toLowerCase()==='data analysis');
 if(matches.length>1)throw Error('Multiple Data Analysis tracks found. Resolve the duplicate before importing the syllabus.');
 const current=matches[0],moduleIds=new Map();
 const merge=(old,fresh,key)=>{
  if(!old)return structuredClone(fresh);
  const next={...fresh,...old};
  if(key){const items=[...old[key]];
   for(const item of fresh[key]){
    const index=items.findIndex(x=>x.id===item.id||x.title===item.title);
    const existing=index<0?null:items[index];
    const child=merge(existing,item,key==='stages'?'modules':key==='modules'?'concepts':null);
    if(key==='modules')moduleIds.set(item.id,child.id);
    if(index<0)items.push(child);else items[index]=child;
   }
   next[key]=items;
  }else if(old.fluency===undefined)next.fluency=old.completed?'fluent':'not-started';
  return next;
 };
 const track=merge(current,seed,'stages');
 track.syllabusId=seed.id;track.tracking='fluency';
 // Milestones point at preserved module IDs, including title-matched old modules.
 const milestones=[...(current?.milestones||[])];
 for(const milestone of seed.milestones){if(!milestones.some(m=>m.id===milestone.id))milestones.push({...milestone,moduleId:moduleIds.get(milestone.moduleId)||milestone.moduleId});}
 track.milestones=milestones;
 const next={...state,curricula:current?state.curricula.map(c=>c===current?track:c):[...state.curricula,track],curriculumImports:[...imports,DATA_ANALYSIS_IMPORT]};
 validateState(next);return next;
}
export function dataMilestones(track){
 const modules=track.stages.flatMap(s=>s.modules);
 return (track.milestones||[]).map(m=>{const module=modules.find(x=>x.id===m.moduleId),stats=module?progress(module):{total:0,completed:0,percent:0};return {...m,...stats,available:!!module,achieved:stats.total>0&&stats.completed===stats.total};});
}
