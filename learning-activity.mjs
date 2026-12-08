import { lessons } from './project-roadmap.mjs';
const lessonTitles = new Map(lessons.map(x => [x.subsection.id, x.subsection.title]));
const levels = {'not-started':0,understood:25,'practised-with-guidance':50,'independently-implemented':75,fluent:100};
const labels = {25:'Understood',50:'Practised with guidance',75:'Independently implemented',100:'Fluent'};
export function localActivityDay(now = new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC') {
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',calendar:'gregory',numberingSystem:'latn'}).formatToParts(now);
  const get = type => parts.find(x=>x.type===type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const d = new Date(`${day}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === day;
}
export const activityKey = (day,trackId,kind,itemId) => JSON.stringify([day,trackId,kind,itemId]);
function topicMap(track) {
  return new Map([...track.stages.flatMap(s=>s.modules.flatMap(m=>m.concepts)),...(track.projectLearning?.integration||[])].map(t=>[t.id,t]));
}
function fluency(topic) { return topic.completed ? 100 : topic.fluency === 'fluent' ? 0 : levels[topic.fluency] ?? 0; }
// Call only for an explicit learning edit, never hydration, restoration or migration.
export function captureLearningActivity(before, after, {now = new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'} = {}) {
  if (before === after) return after;
  const day = localActivityDay(now,timeZone), at = now.toISOString(), changes = [];
  const previousTracks = new Map(before.curricula.map(c=>[c.id,c]));
  for (const track of after.curricula) {
    const previous = previousTracks.get(track.id); if (!previous) continue;
    if (track.kind === 'portfolio' && previous.kind === 'portfolio') {
      for (const project of track.projects) {
        const oldProject = previous.projects.find(p=>p.id===project.id);
        if(!oldProject || project.status === 'archived') continue;
        const checkpoints = p=>p.phases.flatMap(ph=>ph.modules.flatMap(m=>m.checkpoints));
        const oldCheckpoints = new Map(checkpoints(oldProject).map(c=>[c.id,c]));
        for (const c of checkpoints(project)) {
          const old=oldCheckpoints.get(c.id);
          if(old && old.status!=='completed' && c.status==='completed') changes.push({trackId:track.id,trackTitle:track.title,kind:'lesson',source:'portfolio',day:c.completedDate,at:c.completedAt,timeZone:c.completionTimeZone,itemId:c.id,title:`${project.name} · ${c.title}`,completed:true,highestFluency:null});
        }
      }
      continue;
    }
    const oldTopics = topicMap(previous);
    for (const [id,topic] of topicMap(track)) {
      const old = oldTopics.get(id); if (!old) continue;
      const raised = fluency(topic) > fluency(old), completed = !old.completed && topic.completed;
      if (raised || completed) changes.push({trackId:track.id,trackTitle:track.title,kind:'concept',itemId:id,title:topic.title,completed:!!completed,highestFluency:topic.fluency!==undefined ? fluency(topic) : null});
    }
    const oldProject = previous.projectLearning, project = track.projectLearning;
    // Reviewed suggestions describe earlier learning; its date is unknown.
    if (oldProject && project && !(!oldProject.reviewedSuggestions && project.reviewedSuggestions)) {
      for (const [id,done] of Object.entries(project.completed)) {
        if (done && !oldProject.completed[id] && lessonTitles.has(id)) changes.push({trackId:track.id,trackTitle:track.title,kind:'lesson',itemId:id,title:lessonTitles.get(id),completed:true,highestFluency:null});
      }
    }
  }
  if (!changes.length) return after;
  const history = after.learningActivity || {version:1,startedAt:at,records:{}};
  const records = {...history.records}; let changed = false;
  for (const change of changes) {
    const recordedDay=change.day||day,recordedAt=change.at||at,recordedZone=change.timeZone||timeZone;
    const key = activityKey(recordedDay,change.trackId,change.kind,change.itemId), old = records[key];
    const highestFluency = change.highestFluency===null ? old?.highestFluency ?? null : Math.max(old?.highestFluency ?? 0,change.highestFluency);
    const completed = !!(old?.completed || change.completed);
    if (old && old.completed===completed && old.highestFluency===highestFluency) continue;
    const {day:ignoreDay,at:ignoreAt,timeZone:ignoreZone,...detail}=change;
    records[key] = {...detail,day:recordedDay,timeZone:recordedZone,firstAt:old?.firstAt||recordedAt,lastAt:recordedAt,completed,highestFluency}; changed = true;
  }
  return changed ? {...after,learningActivity:{...history,records}} : after;
}
export function validateLearningActivity(history) {
  if (history === undefined) return;
  if (!history || history.version!==1 || !history.startedAt || Number.isNaN(Date.parse(history.startedAt)) || !history.records || typeof history.records!=='object' || Array.isArray(history.records)) throw new Error('Invalid learning activity history.');
  for (const [key,r] of Object.entries(history.records)) {
    if (!r || !validDay(r.day) || !['concept','lesson','portfolio'].includes(r.kind) || ['trackId','trackTitle','itemId','title','timeZone'].some(k=>typeof r[k]!=='string'||!r[k]) || typeof r.completed!=='boolean' || (r.highestFluency!==null && ![25,50,75,100].includes(r.highestFluency)) || Number.isNaN(Date.parse(r.firstAt)) || Number.isNaN(Date.parse(r.lastAt)) || key!==activityKey(r.day,r.trackId,r.kind,r.itemId)) throw new Error('Invalid dated learning record.');
  }
}
export function activityRecords(state,{trackId='all',kind='all',year}={}) {
  return Object.values(state.learningActivity?.records||{}).filter(r=>(trackId==='all'||r.trackId===trackId)&&(kind==='all'||(kind==='portfolio'?r.source==='portfolio'||r.kind==='portfolio':kind==='lesson'?r.kind==='lesson'&&r.source!=='portfolio':r.kind===kind))&&(year===undefined||r.day.startsWith(`${year}-`))).sort((a,b)=>a.day.localeCompare(b.day)||a.firstAt.localeCompare(b.firstAt)||a.itemId.localeCompare(b.itemId));
}
export function dailyActivity(records) {
  const days=new Map();
  for (const r of records) {if(!days.has(r.day))days.set(r.day,new Map());days.get(r.day).set(activityKey(r.day,r.trackId,r.kind,r.itemId),r);}
  return new Map([...days].map(([day,entries])=>[day,[...entries.values()]]));
}
export function heatLevel(count) {return count===0?0:count===1?1:count<=3?2:count<=6?3:4;}
export function calendarWeeks(year) {
  if (!Number.isInteger(year)||year<1900||year>9999) throw new Error('Invalid calendar year.');
  const first=new Date(Date.UTC(year,0,1,12)), last=new Date(Date.UTC(year,11,31,12));
  const start=new Date(first);start.setUTCDate(start.getUTCDate()-start.getUTCDay());
  const weeks=[];
  for(let cursor=new Date(start);cursor<=last;){const week=[];for(let i=0;i<7;i++){const date=cursor.toISOString().slice(0,10);week.push(cursor.getUTCFullYear()===year?date:null);cursor.setUTCDate(cursor.getUTCDate()+1);}weeks.push(week);}
  return weeks;
}
export const fluencyLabel = value => labels[value];
