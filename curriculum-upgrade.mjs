import { upgradeDataAnalysis } from './data-analysis.mjs';
import { upgradePortfolio } from './portfolio-core.mjs';
import { migrateProjectTrack } from './project-roadmap.mjs';
import { validateState, topicFluency } from './model.mjs';
export const FLUENCY_IMPORT = 'coding-fluency-lab@1.0.0';

// Apply only after the cloud baseline has been read. Existing tracks stay untouched.
function upgradeV1(state, seed) {
  validateState(state);
  const imports = Array.isArray(state.curriculumImports) ? state.curriculumImports : [];
  const index = state.curricula.findIndex(c => c.id === seed.id);
  if (index < 0 && imports.includes(FLUENCY_IMPORT)) return state; // Intentional deletion.
  let curricula = state.curricula, changed = false;
  if (index < 0) {
    curricula = [...curricula, structuredClone(seed)]; changed = true;
  } else {
    const current = curricula[index]; let track = current;
    for (const key of ['tracking', 'accent', 'icon', 'fluencyLevels', 'energyModes']) {
      if (track[key] === undefined) { track = { ...track, [key]: structuredClone(seed[key]) }; }
    }
    const stages = track.stages.map(stage => {
      let stageChanged = false;
      const modules = stage.modules.map(module => {
        let moduleChanged = false;
        const concepts = module.concepts.map(topic => {
          const fluency = topicFluency(topic), completed = fluency === 'fluent';
          if (topic.fluency === fluency && topic.completed === completed) return topic;
          moduleChanged = true; return { ...topic, fluency, completed };
        });
        if (!moduleChanged) return module;
        stageChanged = true; return { ...module, concepts };
      });
      return stageChanged ? { ...stage, modules } : stage;
    });
    if (stages.some((stage, i) => stage !== track.stages[i])) track = { ...track, stages };
    if (track !== current) { curricula = [...curricula]; curricula[index] = track; changed = true; }
  }
  if (!changed && imports.includes(FLUENCY_IMPORT)) return state;
  const next = { ...state, curricula, curriculumImports: imports.includes(FLUENCY_IMPORT) ? imports : [...imports, FLUENCY_IMPORT] };
  validateState(next); return next;
}


export function upgradeCurricula(state, seed) {
 const base=upgradeV1(state,seed);
 const curricula=base.curricula.map(migrateProjectTrack);
 return upgradeDataAnalysis(upgradePortfolio(curricula.some((c,i)=>c!==base.curricula[i])?{...base,curricula}:base));
}
