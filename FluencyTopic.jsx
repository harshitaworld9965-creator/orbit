import React, { useState, useRef, useEffect } from 'react';
import { FLUENCY_LEVELS, topicFluency, topicPoints, topicComplete } from './model.mjs';

export function CodingIcon({ size = 28 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="7" y="10" width="50" height="44" rx="11" fill="#b29aed" stroke="#242122" strokeWidth="3" /><path d="M8 22h48" stroke="#242122" strokeWidth="3" /><circle cx="16" cy="16" r="2" fill="#242122" /><circle cx="23" cy="16" r="2" fill="#242122" /><path d="m23 30-8 8 8 8m18-16 8 8-8 8m-6-17-6 18" stroke="#242122" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function EvidenceDialog({level,onSave,onClose}) {
 const ref=useRef();const [note,setNote]=useState(''),[error,setError]=useState('');
 useEffect(()=>{ref.current.showModal();return()=>ref.current?.close();},[]);
 return <dialog ref={ref} className="editor-dialog lab-evidence-dialog" onCancel={onClose} aria-labelledby="evidence-title"><form onSubmit={e=>{e.preventDefault();if(!note.trim()){setError('Describe your independent work first.');return;}try{onSave(note);}catch(err){setError(err.message);}}}><h2 id="evidence-title">Evidence of independent work</h2><p>To mark {FLUENCY_LEVELS.find(x=>x.id===level).label}, describe what you built independently. A lesson checkbox does not demonstrate fluency.</p><label>Work, repository link or observation<textarea required value={note} onChange={e=>setNote(e.target.value)}/></label><label className="lab-check"><input type="checkbox" required/>I confirm this reflects independent work.</label>{error&&<p className="form-error" role="alert">{error}</p>}<div className="dialog-buttons"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button className="solid-button">Save evidence & level</button></div></form></dialog>;
}
export default function FluencyTopic({ topic, isNext, onChange, requireEvidence=false }) {
 const [pending,setPending]=useState(null);
  const selected = topicFluency(topic), id = `fluency-${topic.id}`;
  return <div className={`topic fluency-topic ${topicComplete(topic) ? 'complete' : ''}${isNext ? ' next-topic' : ''}`}>
    <div className="fluency-topic-title"><span className="fluency-score">{topicPoints(topic)}%</span><span className="topic-title" id={`${id}-title`}>{topic.title}</span>{isNext && <small className="next-label">UP NEXT</small>}</div>
    <div className="fluency-input"><label htmlFor={id}>Fluency</label><span className="fluency-select-wrap"><select id={id} aria-labelledby={`${id}-title ${id}-label`} value={selected} onChange={e => {const level=e.target.value;if(requireEvidence&&['independently-implemented','fluent'].includes(level))setPending(level);else onChange(topic.id,level);}}>{FLUENCY_LEVELS.map(level => <option key={level.id} value={level.id}>{level.label}</option>)}</select></span><span id={`${id}-label`} className="visually-hidden">Fluency level</span></div>
    {topic.fluencyEvidence?.length>0&&<details className="lab-evidence"><summary>Recorded evidence ({topic.fluencyEvidence.length})</summary>{topic.fluencyEvidence.map((e,i)=><p key={i}>{e.note}</p>)}</details>}
    {pending&&<EvidenceDialog level={pending} onClose={()=>setPending(null)} onSave={note=>{onChange(topic.id,pending,note);setPending(null);}}/>}
  </div>;
}
export function PracticeHint({ energy, modes }) {
  if (energy === null) return <p className="practice-hint">Choose your energy above for a practice suggestion.</p>;
  const mode = ['empty', 'low', 'steady', 'high'][energy];
  return <p className="practice-hint"><strong>YOUR PRACTICE RHYTHM</strong>{modes[mode]}</p>;
}

