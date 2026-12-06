import roadmap from './data/coding-fluency-v2.json' with { type: 'json' };
export { roadmap };
export const TRACK_ID = 'coding-fluency-lab';
export const projects = roadmap.stages.flatMap(stage => stage.projects);
export const lessons = roadmap.stages.flatMap(stage => stage.projects.flatMap(project => project.milestones.flatMap(milestone => milestone.subsections.map(subsection => ({stage,project,milestone,subsection})))));
export const originalConcepts = roadmap.original_modules.flatMap(module => module.topics.map(topic=>({module,topic})));
export const conceptTitles = Object.fromEntries([...originalConcepts.map(x=>x.topic),...roadmap.integration_concepts].map(x=>[x.id,x.title]));
const lessonIDs = new Set(lessons.map(x=>x.subsection.id));
const projectIDs = new Set(projects.map(p=>p.id));
const conceptCodes = new Set(Object.keys(conceptTitles));
export function migrateProjectTrack(track) {
  if(track.id!==TRACK_ID || track.projectLearning?.version===2) return track;
  const modules=track.stages.flatMap(s=>s.modules),all=modules.flatMap(m=>m.concepts),mapping={},issues=[];
  for(const {module,topic} of originalConcepts){
    const known=`cfl-m${module.id}-t${topic.id.split('.')[1]}`;
    const stable=all.filter(t=>t.id===known);
    const exact=modules.filter(m=>m.title===module.title).flatMap(m=>m.concepts.filter(t=>t.title===topic.title));
    const matches=stable.length===1?stable:exact;
    if(matches.length===1) mapping[topic.id]=matches[0].id;
    else issues.push({code:topic.id,title:topic.title,reason:matches.length?'Ambiguous match':'No matching saved concept'});
  }
  return {...track,projectLearning:{version:2,mapping,mappingIssues:issues,completed:{},deferred:{},resume:roadmap.migration.suggested_resume.subsection_id,mode:'guided',reviewedSuggestions:false,patterns:roadmap.pattern_library_seed.map((p,i)=>({...p,id:`cfl-pattern-${i+1}`})),integration:roadmap.integration_concepts.map(t=>({...t,id:`cfl-v2-${t.id.toLowerCase().replace('.','-')}`,code:t.id,completed:false,fluency:'not-started'})),substitutions:{},deferredConcepts:structuredClone(roadmap.migration.deferred_original_concepts)}};
}
export function lessonProgress(track, node=roadmap){
  const ids=node.subsections?node.subsections.map(x=>x.id):node.milestones?node.milestones.flatMap(m=>m.subsections.map(x=>x.id)):node.projects?node.projects.flatMap(p=>p.milestones.flatMap(m=>m.subsections.map(x=>x.id))):lessons.map(x=>x.subsection.id);
  const completed=ids.filter(id=>track.projectLearning?.completed[id]).length;
  return {total:ids.length,completed,percent:ids.length?Math.round(completed/ids.length*100):0};
}
export function nextLesson(track){return lessons.find(x=>!track.projectLearning?.completed[x.subsection.id]&&!track.projectLearning?.deferred[x.subsection.id])??null;}
export function resumeLesson(track){const p=track.projectLearning;if(!p)return null;return lessons.find(x=>x.subsection.id===p.resume&&!p.completed[x.subsection.id]&&!p.deferred[x.subsection.id])??nextLesson(track);}
export function updateProject(state,work){const copy=structuredClone(state),track=copy.curricula.find(c=>c.id===TRACK_ID);if(!track?.projectLearning)throw Error('Load the V2 roadmap first.');work(track.projectLearning,track);validateProjectLearning(track.projectLearning);return copy;}
export function checkLesson(state,id,checked){if(!lessonIDs.has(id)||typeof checked!=='boolean')throw Error('Unknown lesson.');return updateProject(state,(p,track)=>{if(checked){p.completed[id]=true;delete p.deferred[id];}else delete p.completed[id];if(!checked)p.resume=id;else if(p.resume===id){const index=lessons.findIndex(x=>x.subsection.id===id);p.resume=lessons.slice(index+1).find(x=>!p.completed[x.subsection.id]&&!p.deferred[x.subsection.id])?.subsection.id??nextLesson(track)?.subsection.id??null;}});}
export function setResume(state,id){if(!lessonIDs.has(id))throw Error('Unknown lesson.');return updateProject(state,p=>{p.resume=id;delete p.deferred[id];});}
export function deferLesson(state,id,note){if(!lessonIDs.has(id)||!note.trim())throw Error('Add a reason for deferring this lesson.');return updateProject(state,(p,track)=>{p.deferred[id]=note.trim();if(p.resume===id)p.resume=nextLesson(track)?.subsection.id??null;});}
export function reviewSuggestions(state,ids){if(ids.some(id=>!roadmap.migration.suggested_completed_subsections.includes(id)))throw Error('Unknown suggested lesson.');return updateProject(state,p=>{ids.forEach(id=>{p.completed[id]=true;delete p.deferred[id];});p.reviewedSuggestions=true;p.resume=roadmap.migration.suggested_resume.subsection_id;});}
export function savePattern(state,pattern){if(!pattern.intent.trim()||!pattern.technique.trim())throw Error('Give the pattern an intent and a technique.');return updateProject(state,p=>{const value={...pattern,id:pattern.id||crypto.randomUUID()};if((value.concept_ids||[]).some(id=>!conceptCodes.has(id)))throw Error('Unknown concept code.');const index=p.patterns.findIndex(x=>x.id===value.id);if(index<0)p.patterns.push(value);else p.patterns[index]=value;});}
export function substituteProject(state,id,title,note,coverage){if(!projectIDs.has(id)||!title.trim()||!note.trim()||!coverage.length)throw Error('Add a replacement name, coverage explanation and linked concepts.');const allowed=new Set(projects.find(p=>p.id===id).milestones.flatMap(m=>m.concept_ids));if(coverage.some(c=>!allowed.has(c)))throw Error('Coverage must use concepts from this project.');return updateProject(state,p=>{const record={title:title.trim(),note:note.trim(),concept_ids:coverage,recordedAt:new Date().toISOString()};const old=p.substitutions[id];p.substitutions[id]={...record,history:[...(old?.history||[]),...(old?[{title:old.title,note:old.note,concept_ids:old.concept_ids,recordedAt:old.recordedAt}]:[])]};});}
export function validateProjectLearning(p){
 if(!p||p.version!==2||!['guided','independent'].includes(p.mode)||typeof p.reviewedSuggestions!=='boolean'||(p.resume!==null&&!lessonIDs.has(p.resume)))throw Error('Invalid V2 learning preferences.');
 if(!p.completed||Array.isArray(p.completed)||Object.entries(p.completed).some(([id,v])=>!lessonIDs.has(id)||v!==true))throw Error('Invalid lesson completion.');
 if(!p.deferred||Array.isArray(p.deferred)||Object.entries(p.deferred).some(([id,v])=>!lessonIDs.has(id)||typeof v!=='string'))throw Error('Invalid deferred lesson.');
 if(!p.mapping||Object.entries(p.mapping).some(([id,v])=>!conceptCodes.has(id)||typeof v!=='string')||!Array.isArray(p.mappingIssues)||!Array.isArray(p.deferredConcepts))throw Error('Invalid concept mapping.');
 if(!Array.isArray(p.patterns)||new Set(p.patterns.map(x=>x.id)).size!==p.patterns.length||p.patterns.some(x=>typeof x.id!=='string'||typeof x.intent!=='string'||typeof x.technique!=='string'||!Array.isArray(x.concept_ids)||x.concept_ids.some(id=>!conceptCodes.has(id))))throw Error('Invalid pattern library.');
 if(!Array.isArray(p.integration)||p.integration.length!==19||new Set(p.integration.map(x=>x.id)).size!==19||new Set(p.integration.map(x=>x.code)).size!==19||p.integration.some(x=>!roadmap.integration_concepts.some(c=>c.id===x.code)||typeof x.completed!=='boolean'||!['not-started','understood','practised-with-guidance','independently-implemented','fluent'].includes(x.fluency)))throw Error('Invalid integration fluency.');
 if(!p.substitutions||Array.isArray(p.substitutions)||Object.entries(p.substitutions).some(([id,x])=>!projectIDs.has(id)||typeof x.title!=='string'||typeof x.note!=='string'||!Array.isArray(x.concept_ids)||x.concept_ids.some(c=>!conceptCodes.has(c))))throw Error('Invalid project substitution.');
 return p;
}
