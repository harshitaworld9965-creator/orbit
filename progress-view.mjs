import { flatten, progress, topicPoints } from './model.mjs';
import { lessons, lessonProgress } from './project-roadmap.mjs';
export function projectStats(track, node) {
  const p = lessonProgress(track, node);
  return { ...p, percent: p.total ? Number((p.completed / p.total * 100).toFixed(1)) : 0 };
}
export function progressView(state) {
  const projectTracks = state.curricula.filter(c => c.projectLearning);
  return state.uiPreferences?.progressView === 'concepts' ? 'concepts' : state.uiPreferences?.progressView === 'projects' ? 'projects' : projectTracks.length ? 'projects' : 'concepts';
}
export function setProgressView(state, view) {
  if (!['concepts', 'projects'].includes(view)) throw new Error('Choose a progress view.');
  return { ...state, uiPreferences: { ...state.uiPreferences, progressView: view } };
}
export function progressOverview(state, view) {
  if (!['concepts', 'projects'].includes(view)) throw new Error('Choose a progress view.');
  if (view === 'concepts') return { ...progress(state), points: state.curricula.flatMap(c => flatten(c).map(t => ({ id: t.id, points: topicPoints(t) }))) };
  const tracks = state.curricula.filter(c => c.projectLearning);
  const points = tracks.flatMap(c => lessons.map(x => ({ id: `${c.id}:${x.subsection.id}`, points: c.projectLearning.completed[x.subsection.id] ? 100 : 0 })));
  const completed = tracks.reduce((sum, c) => sum + lessonProgress(c).completed, 0);
  return { total: points.length, completed, percent: points.length ? Number((completed / points.length * 100).toFixed(1)) : 0, points };
}
