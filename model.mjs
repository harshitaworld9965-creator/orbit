import { isPortfolio, portfolioProgress, validatePortfolioTrack } from './portfolio-core.mjs';
import { validateLearningActivity } from './learning-activity.mjs';
import { validateProjectLearning } from './project-roadmap.mjs';
export const STORAGE_KEY = 'orbit.frontend.v1';
export const ENERGY_LEVELS = [
  { name: 'Empty', subtitle: 'Rest is enough', duration: '0–5 min' },
  { name: 'Low', subtitle: 'A small beginning', duration: '10–15 min' },
  { name: 'Steady', subtitle: 'A little room to learn', duration: '25–30 min' },
  { name: 'High', subtitle: 'Follow your curiosity', duration: '45–60 min' },
];
export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

export const FLUENCY_LEVELS = [
  { id: 'not-started', label: 'Not started', value: 0 },
  { id: 'understood', label: 'Understood', value: 25 },
  { id: 'practised-with-guidance', label: 'Practised with guidance', value: 50 },
  { id: 'independently-implemented', label: 'Independently implemented', value: 75 },
  { id: 'fluent', label: 'Fluent', value: 100 },
];
export const isFluencyTrack = c => c?.tracking === 'fluency' || c?.id === 'coding-fluency-lab';
export function topicFluency(topic) {
  // Older app versions can only toggle completed. Respect that explicit binary change.
  if (topic.completed) return 'fluent';
  if (topic.fluency === 'fluent') return 'not-started';
  return topic.fluency ?? 'not-started';
}
export function topicPoints(topic) {
  if (topic.fluency !== undefined) return FLUENCY_LEVELS.find(l => l.id === topicFluency(topic))?.value ?? 0;
  return topic.completed ? 100 : 0;
}
export const topicComplete = topic => topicPoints(topic) === 100;
export function setTopicFluency(state, id, fluency, evidence) {
  if (!FLUENCY_LEVELS.some(level => level.id === fluency)) throw new Error('Choose a valid fluency level.');
  const copy = structuredClone(state); const item = locate(copy, id);
  if (item.kind !== 'topic' || !isFluencyTrack(item.curriculum)) throw new Error('This topic uses a completion checkbox.');
  if (item.curriculum.projectLearning && ['independently-implemented','fluent'].includes(fluency)) {
    if (!evidence?.trim()) throw new Error('Record evidence of independent work before selecting this level.');
    item.node.fluencyEvidence = [...(item.node.fluencyEvidence || []), { level: fluency, note: evidence.trim(), recordedAt: new Date().toISOString() }];
  }
  item.node.fluency = fluency; item.node.completed = fluency === 'fluent'; return copy;
}

export const flatten = curriculum => curriculum.stages.flatMap(s => s.modules.flatMap(m => m.concepts));
export function progress(node) {
  if(isPortfolio(node)) return portfolioProgress(node);
  const topics = node.curricula ? node.curricula.flatMap(flatten) : node.stages ? flatten(node) : node.modules ? node.modules.flatMap(m => m.concepts) : node.concepts;
  const total = topics.length, completed = topics.filter(topicComplete).length;
  return { total, completed, percent: total ? Math.round(topics.reduce((sum, topic) => sum + topicPoints(topic), 0) / total) : 0 };
}
export function nextUnfinished(curriculum) {
  for (const stage of curriculum.stages)
    for (const module of stage.modules)
      for (const concept of module.concepts)
        if (!topicComplete(concept)) return { stage, module, concept };
  return null;
}
export function createInitialState(curricula) {
  const copy = structuredClone(curricula);
  for (const c of copy) for (const t of flatten(c)) { t.completed = false; if (isFluencyTrack(c)) t.fluency = 'not-started'; }
  return { schemaVersion: 1, curricula: copy, palette: 'ink', checkIn: { date: localDay(), energy: null }, paused: false };
}
function arrayAt(state, parentId) {
  if (parentId === null) return state.curricula;
  const { node } = locate(state, parentId);
  const children = node.stages ?? node.modules ?? node.concepts;
  if (!children) throw new Error('Topics cannot contain other topics.');
  return children;
}
export function locate(state, id) {
  for (const c of state.curricula) {
    if (c.id === id) return { node: c, siblings: state.curricula, parentId: null, kind: 'subject', curriculum: c };
    for (const s of c.stages) {
      if (s.id === id) return { node: s, siblings: c.stages, parentId: c.id, kind: 'stage', curriculum: c };
      for (const m of s.modules) {
        if (m.id === id) return { node: m, siblings: s.modules, parentId: s.id, kind: 'module', curriculum: c };
        for (const t of m.concepts)
          if (t.id === id) return { node: t, siblings: m.concepts, parentId: m.id, kind: 'topic', curriculum: c };
      }
    }
  }
  throw new Error('This item is no longer in your roadmap.');
}
export function renameNode(state, id, title) {
  const name = title.trim();
  if (!name) throw new Error('Please give this item a name.');
  const copy = structuredClone(state); locate(copy, id).node.title = name; return copy;
}
export function addNode(state, parentId, title) {
  const name = title.trim();
  if (!name) throw new Error('Please give this item a name.');
  const copy = structuredClone(state);
  const parent = parentId === null ? null : locate(copy, parentId).node;
  const kind = !parent ? 'subject' : parent.stages ? 'stage' : parent.modules ? 'module' : parent.concepts ? 'topic' : null;
  if (!kind) throw new Error('Topics cannot contain other topics.');
  const node = { id: crypto.randomUUID(), title: name };
  if (kind === 'subject') { node.stages = []; node.schemaVersion = 1; }
  if (kind === 'stage') node.modules = [];
  if (kind === 'module') node.concepts = [];
  if (kind === 'topic') { node.completed = false; if (isFluencyTrack(locate(copy, parentId).curriculum)) node.fluency = 'not-started'; }
  arrayAt(copy, parentId).push(node);
  return { state: copy, node };
}
export function toggleTopic(state, id) {
  const copy = structuredClone(state); const item = locate(copy, id);
  if (item.kind !== 'topic') throw new Error('Only topics have completion checkboxes.');
  if (item.curriculum.projectLearning) throw new Error('Use the skill matrix to record fluency and evidence.');
  item.node.completed = !topicComplete(item.node);
  if (isFluencyTrack(item.curriculum)) item.node.fluency = item.node.completed ? 'fluent' : 'not-started';
  return copy;
}
export function moveNode(state, id, direction) {
  if (![1,-1].includes(direction)) throw new Error('Choose an adjacent position.');
  const copy = structuredClone(state); const { node, siblings } = locate(copy, id);
  const from = siblings.indexOf(node), to = from + direction;
  if (to < 0 || to >= siblings.length) return state;
  siblings.splice(from, 1); siblings.splice(to, 0, node); return copy;
}
export function removeNode(state, id) {
  const copy = structuredClone(state); const { node, siblings, parentId } = locate(copy, id);
  const index = siblings.indexOf(node); siblings.splice(index, 1);
  return { state: copy, removed: { node, parentId, index } };
}
export function restoreNode(state, removed) {
  // Insert into the current state, preserving completions made after deletion.
  const copy = structuredClone(state); const list = arrayAt(copy, removed.parentId);
  try { locate(copy, removed.node.id); throw new Error('This item has already been restored.'); }
  catch (error) { if (error.message !== 'This item is no longer in your roadmap.') throw error; }
  list.splice(Math.min(removed.index, list.length), 0, structuredClone(removed.node)); return copy;
}
export function validateState(value) {
  if (!value || value.schemaVersion !== 1 || !Array.isArray(value.curricula)) throw new Error('Unsupported Orbit save.');
  validateLearningActivity(value.learningActivity);
  const ids = new Set(); let size = 0;
  const node = x => {
    if (!x || typeof x.id !== 'string' || !x.id || ids.has(x.id) || typeof x.title !== 'string' || !x.title.trim()) throw new Error('Invalid or duplicate curriculum item.');
    ids.add(x.id); if (++size > 50000) throw new Error('This roadmap is too large.');
  };
  for (const c of value.curricula) {
    node(c); if(isPortfolio(c))validatePortfolioTrack(c,node); if(c.projectLearning) validateProjectLearning(c.projectLearning); if (!Array.isArray(c.stages)) throw new Error('Missing stages.');
    for (const s of c.stages) {
      node(s); if (!Array.isArray(s.modules)) throw new Error('Missing modules.');
      for (const m of s.modules) {
        node(m); if (!Array.isArray(m.concepts)) throw new Error('Missing topics.');
        for (const t of m.concepts) { node(t); if (typeof t.completed !== 'boolean') throw new Error('Invalid completion state.'); if (t.fluency !== undefined && !FLUENCY_LEVELS.some(level => level.id === t.fluency)) throw new Error('Invalid fluency state.'); }
      }
    }
  }
  if (!['ink','plum'].includes(value.palette) || typeof value.paused !== 'boolean' || !value.checkIn || typeof value.checkIn.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.checkIn.date) || (value.checkIn.energy !== null && ![0,1,2,3].includes(value.checkIn.energy))) throw new Error('Invalid check-in or preferences.');
  return value;
}
export function readSavedState(storage, curricula) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { state: createInitialState(curricula), error: null, recovery: null };
    try { return { state: validateState(JSON.parse(raw)), error: null, recovery: null }; }
    catch { return { state: createInitialState(curricula), error: 'Your saved roadmap could not be opened. It has been kept untouched. Download a recovery copy before starting fresh.', recovery: raw }; }
  } catch {
    return { state: createInitialState(curricula), error: 'This browser is blocking local saving. You can explore, but changes may be lost when you close or refresh this page.', recovery: null };
  }
}
export function saveState(storage, state) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return null; }
  catch { return 'Orbit could not save your latest changes on this device. Keep this page open and download a backup.'; }
}


