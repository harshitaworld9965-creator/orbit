import React from 'react';
import { FLUENCY_LEVELS, topicFluency, topicPoints, topicComplete } from './model.mjs';

export function CodingIcon({ size = 28 }) {
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="7" y="10" width="50" height="44" rx="11" fill="#b29aed" stroke="#242122" strokeWidth="3" /><path d="M8 22h48" stroke="#242122" strokeWidth="3" /><circle cx="16" cy="16" r="2" fill="#242122" /><circle cx="23" cy="16" r="2" fill="#242122" /><path d="m23 30-8 8 8 8m18-16 8 8-8 8m-6-17-6 18" stroke="#242122" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
export default function FluencyTopic({ topic, isNext, onChange }) {
  const selected = topicFluency(topic), id = `fluency-${topic.id}`;
  return <div className={`topic fluency-topic ${topicComplete(topic) ? 'complete' : ''}${isNext ? ' next-topic' : ''}`}>
    <div className="fluency-topic-title"><span className="fluency-score">{topicPoints(topic)}%</span><span className="topic-title" id={`${id}-title`}>{topic.title}</span>{isNext && <small className="next-label">UP NEXT</small>}</div>
    <div className="fluency-input"><label htmlFor={id}>Fluency</label><span className="fluency-select-wrap"><select id={id} aria-labelledby={`${id}-title ${id}-label`} value={selected} onChange={e => onChange(topic.id, e.target.value)}>{FLUENCY_LEVELS.map(level => <option key={level.id} value={level.id}>{level.label}</option>)}</select></span><span id={`${id}-label`} className="visually-hidden">Fluency level</span></div>
  </div>;
}
export function PracticeHint({ energy, modes }) {
  if (energy === null) return <p className="practice-hint">Choose your energy above for a practice suggestion.</p>;
  const mode = ['empty', 'low', 'steady', 'high'][energy];
  return <p className="practice-hint"><strong>YOUR PRACTICE RHYTHM</strong>{modes[mode]}</p>;
}
