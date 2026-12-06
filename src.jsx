import ProjectLab, { IntegrationSkills } from './ProjectLab.jsx';
import { roadmap as projectRoadmap, lessonProgress, resumeLesson } from './project-roadmap.mjs';
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import ai from './data/ai-engineering.json';
import design from './data/design-engineering.json';
import codingFluency from './data/coding-fluency-lab.json';
import FluencyTopic, { CodingIcon, PracticeHint } from './FluencyTopic.jsx';
import './fluency.css';
import { Icon, Mascot, EnergyFace } from './illustrations.jsx';
import { ENERGY_LEVELS, isFluencyTrack, topicComplete, topicPoints, setTopicFluency, localDay, flatten, progress, nextUnfinished, createInitialState, locate, renameNode, addNode, toggleTopic, moveNode, removeNode, restoreNode, validateState } from './model.mjs';
import './style.css';
import AuthGate from './AuthGate.jsx';
import { useOrbitState } from './useOrbitState.js';
import SyncPanel, { syncLabel } from './SyncPanel.jsx';
import PwaPrompt from './PwaPrompt.jsx';

const seeds = [ai, design];
const projectRules = projectRoadmap.rules;
function download(name, content, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Meter({ node, label }) {
  const p = progress(node);
  return <div className="progress-meter" role="progressbar" aria-label={label} aria-valuenow={p.percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${p.percent}% progress; ${p.completed} of ${p.total} topics fully complete`}><i style={{ width: `${p.percent}%` }} /></div>;
}
function EditTools({ node, siblings, onRename, onMove, onDelete }) {
  const index = siblings.findIndex(x => x.id === node.id);
  return <div className="edit-tools" aria-label={`Edit ${node.title}`}>
    <button onClick={() => onRename(node)} aria-label={`Rename ${node.title}`}>Rename</button>
    <button onClick={() => onMove(node.id, -1)} disabled={index === 0} aria-label={`Move ${node.title} earlier`}>Earlier</button>
    <button onClick={() => onMove(node.id, 1)} disabled={index === siblings.length - 1} aria-label={`Move ${node.title} later`}>Later</button>
    <button className="delete-tool" onClick={() => onDelete(node)} aria-label={`Delete ${node.title}`}>Delete</button>
  </div>;
}
function Dialog({ config, onClose, onSubmit }) {
  const ref = useRef(), [value, setValue] = useState(config.value || ''), [error, setError] = useState('');
  useEffect(() => { ref.current.showModal(); return () => ref.current?.close(); }, []);
  const isName = config.type === 'add' || config.type === 'rename';
  return <dialog ref={ref} className="editor-dialog" onCancel={onClose} aria-labelledby="dialog-title" onClick={e => { if (e.target === ref.current) onClose(); }}>
    <form onSubmit={e => { e.preventDefault(); if (isName && !value.trim()) { setError('Give it a name first.'); return; } try { onSubmit(value); } catch (err) { setError(err.message); } }}>
      <p className="eyebrow">YOUR ROADMAP, YOUR RULES</p>
      <h2 id="dialog-title">{config.heading}</h2>
      {config.description && <p className="dialog-description">{config.description}</p>}
      {isName && <label className="field-label">{config.kind[0].toUpperCase() + config.kind.slice(1)} name<input autoFocus required maxLength={500} value={value} onChange={e => { setValue(e.target.value); setError(''); }} /></label>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-buttons"><button type="button" className="outline-button" onClick={onClose}>{config.type === 'delete' ? 'Keep it' : 'Cancel'}</button><button className="solid-button" type="submit">{config.type === 'delete' ? `Delete ${config.kind}` : config.type === 'reset' ? 'Start fresh' : config.type === 'restore' ? 'Restore backup' : 'Save'}</button></div>
    </form>
  </dialog>;
}
function App({ user }) {
  const { loaded, state, setState, storageError, blocked, setBlocked, sync, retrySync, useCloudCopy } = useOrbitState(user.id, seeds, codingFluency);
  const [labView,setLabView]=useState('projects');
  const [page, setPage] = useState('Today'), [activeId, setActiveId] = useState(loaded.state.curricula[0]?.id), [stageId, setStageId] = useState(loaded.state.curricula[0]?.stages[0]?.id);
  const [open, setOpen] = useState(new Set([loaded.state.curricula[0]?.stages[0]?.modules[0]?.id]));
  const [editing, setEditing] = useState(false), [dialog, setDialog] = useState(null), [toast, setToast] = useState(null), [removed, setRemoved] = useState(null);
  const [today, setToday] = useState(localDay()), [importError, setImportError] = useState('');
  const root = useRef(), importInput = useRef(), toastTimer = useRef(null);
  const curricula = state.curricula;
  const active = curricula.find(c => c.id === activeId) || curricula[0];
  const selectedStage = active?.stages.find(s => s.id === stageId) || active?.stages[0];
  const activeIndex = Math.max(0, curricula.findIndex(c => c.id === active?.id));
  const energy = state.checkIn.date === today ? state.checkIn.energy : null;
  const all = progress(state), allTopics = curricula.flatMap(flatten);

  useEffect(() => {
    const tick = () => setToday(localDay());
    const timer = setInterval(tick, 60000); window.addEventListener('focus', tick);
    return () => { clearInterval(timer); window.removeEventListener('focus', tick); };
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  useLayoutEffect(() => {
    const context = gsap.context(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo('.enter', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .05, ease: 'power2.out' });
      gsap.to('.hero-art .mascot-body', { y: -9, rotation: 2, transformOrigin: '50% 70%', duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }, root);
    return () => context.revert();
  }, [page, sync.ready]);

  function notify(text) { clearTimeout(toastTimer.current); setToast(text); toastTimer.current = setTimeout(() => setToast(null), 4500); }
  function changePage(next) { setPage(next); window.scrollTo({ top: 0 }); }
  function update(fn) {
    setState(old => fn(old));
  }
  function toggle(id) { update(old => toggleTopic(old, id)); }
  function changeFluency(id, level, evidence) { update(old => setTopicFluency(old, id, level, evidence)); }
  function explore(curriculum) {
    const next = nextUnfinished(curriculum); setActiveId(curriculum.id); setLabView('projects');
    setStageId(next?.stage.id || curriculum.stages[0]?.id); setOpen(new Set([next?.module.id || curriculum.stages[0]?.modules[0]?.id]));
    setEditing(false); changePage('Roadmap');
  }
  function selectCurriculum(c) { setActiveId(c.id); setStageId(c.stages[0]?.id); setOpen(new Set([c.stages[0]?.modules[0]?.id])); }
  function selectStage(s) { setStageId(s.id); setOpen(new Set(s.modules.length ? [s.modules.find(m => m.concepts.some(t => !topicComplete(t)))?.id || s.modules[0].id] : [])); }
  function toggleModule(id) { setOpen(old => { const next = new Set(old); next.has(id) ? next.delete(id) : next.add(id); return next; }); }
  function askAdd(parentId, kind) { setDialog({ type: 'add', parentId, kind, heading: `Add a ${kind}` }); }
  function askRename(node) { const kind = locate(state, node.id).kind; setDialog({ type: 'rename', id: node.id, value: node.title, kind, heading: `Rename ${kind}` }); }
  function askDelete(node) {
    const kind = locate(state, node.id).kind; const p = kind === 'topic' ? { total: 1, completed: node.completed ? 1 : 0 } : progress(node);
    setDialog({ type: 'delete', id: node.id, kind, heading: `Delete “${node.title}”?`, description: `This removes ${p.total === 1 ? '1 topic' : `${p.total} topics`}${p.completed ? `, including ${p.completed} marked complete` : ''}${kind !== 'topic' ? ' and its contents' : ''}. You can undo this deletion afterwards.` });
  }
  function onMove(id, direction) { update(old => moveNode(old, id, direction)); }
  const tools = (node, siblings) => editing && <EditTools node={node} siblings={siblings} onRename={askRename} onMove={onMove} onDelete={askDelete} />;
  function submitDialog(value) {
    if (dialog.type === 'add') {
      const result = addNode(state, dialog.parentId, value); setState(result.state);
      if (dialog.kind === 'subject') { setActiveId(result.node.id); setStageId(undefined); }
      if (dialog.kind === 'stage') setStageId(result.node.id);
      if (dialog.kind === 'module') setOpen(old => new Set([...old, result.node.id]));
      notify(`${dialog.kind[0].toUpperCase() + dialog.kind.slice(1)} added.`);
    } else if (dialog.type === 'rename') { setState(renameNode(state, dialog.id, value)); notify('Name updated.'); }
    else if (dialog.type === 'delete') {
      const result = removeNode(state, dialog.id); setState(result.state); setRemoved(result.removed); notify('Removed from your roadmap. Undo is available below.');
    } else if (dialog.type === 'restore') {
      const replacement = validateState(dialog.backup); setState(replacement); setActiveId(replacement.curricula[0]?.id); setStageId(replacement.curricula[0]?.stages[0]?.id); setRemoved(null); setBlocked(false); notify('Backup restored on this device.');
    } else if (dialog.type === 'reset') { setState(createInitialState(seeds)); setBlocked(false); setRemoved(null); notify('Your fresh roadmap is ready.'); }
    setDialog(null);
  }
  function undoDelete() {
    try { setState(restoreNode(state, removed)); setRemoved(null); notify('Restored, with its original progress.'); }
    catch { notify('Restore its parent first, or restore from your backup.'); }
  }
  function backup() { download(`Orbit_Backup_${localDay()}.json`, JSON.stringify(state, null, 2)); }
  async function readImport(event) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    try {
      if (file.size > 10000000) throw new Error('Please choose an Orbit backup smaller than 10 MB.');
      const parsed = validateState(JSON.parse(await file.text())); setImportError('');
      setDialog({ type: 'restore', heading: 'Restore this roadmap?', description: `This replaces the roadmap on this device with ${parsed.curricula.length} subjects and ${progress(parsed).completed} completed topics from your backup. Download your current backup first if you want to keep it.`, backup: parsed });
    } catch (error) { setImportError(error instanceof SyntaxError ? 'That file is not a valid JSON backup.' : error.message); }
  }

  if (!sync.ready && !blocked) return <div ref={root} className={`app ${state.palette}`} style={{ minHeight: '100svh', display: 'grid', placeItems: 'center' }}><p role="status">Opening your cloud roadmap…</p></div>;

  return <div ref={root} className={`app ${state.palette}`}>
    <header><a className="brand" href="#" onClick={e => { e.preventDefault(); changePage('Today'); }} aria-label="Orbit home"><span className="brand-symbol"><Icon name="orbit" size={38} /></span>orbit<span className="brand-star"><Icon name="spark" size={20} /></span></a>
      <nav aria-label="Main navigation">{['Today', 'Roadmap', 'Progress'].map(p => <button key={p} className={page === p ? 'selected' : ''} aria-current={page === p ? 'page' : undefined} onClick={() => changePage(p)}><Icon name={p} />{p}</button>)}</nav>
      <div className="header-end"><span className="preview-tag">YOUR LEARNING SPACE</span><span className="avatar" title="Your personal space"><EnergyFace level={energy ?? 2} /></span></div>
    </header>
    <main>
      <SyncPanel sync={sync} onBackup={backup} onRetry={retrySync} onUseCloud={useCloudCopy} />
      {(storageError || blocked) && <section className="save-warning" role="alert"><p>{storageError}</p><div><button className="text-button" onClick={blocked ? () => download('Orbit_Recovery.json', loaded.recovery) : backup}>{blocked ? 'Download recovery copy' : 'Download backup'}</button>{blocked && <button className="text-button" onClick={() => setDialog({ type: 'reset', heading: 'Begin a fresh roadmap?', description: 'Your unreadable save will be replaced. Download its recovery copy first to keep the original data.' })}>Start fresh</button>}</div></section>}
      {page === 'Today' && <>
        <section className="hero"><div className="hero-copy enter"><p className="eyebrow"><span className="spark"><Icon name="spark" size={18} /></span>YOUR OWN LITTLE LEARNING UNIVERSE</p><h1>Your pace.<br /><em>Your orbit.</em></h1><p className="intro">A place for your curiosity to grow.<br />One concept at a time. In your own rhythm.</p><div className="hero-foot"><span className="tiny-orbit"><Icon name="check" size={16} /></span>No deadlines. Just possibilities.</div></div><div className="hero-art enter"><div className="mascot-sticker">HELLO, CURIOUS HUMAN!</div><Mascot /><span className="orbit-badge">SMALL STEPS.<br />BIG UNIVERSE.</span></div></section>
        <section className="energy-section enter" aria-labelledby="energy-heading"><div className="section-intro"><div><p className="eyebrow">FIRST, CHECK IN WITH YOURSELF</p><h2 id="energy-heading">How much space do you have today?</h2></div><span className="soft-note">Any answer is welcome.</span></div>
          <div className="energy-options">{ENERGY_LEVELS.map((level, i) => <button key={level.name} className={`energy energy-${i}${energy === i ? ' active' : ''}`} aria-pressed={energy === i} onClick={() => { setToday(localDay()); update(old => ({ ...old, checkIn: { date: localDay(), energy: i }, paused: false })); }}><EnergyFace level={i} /><span><strong>{level.name}</strong><small>{level.subtitle}</small></span><span className="energy-radio">{energy === i ? '✓' : ''}</span></button>)}</div>
          <div className="energy-bottom" aria-live="polite"><p>{state.paused ? 'Orbit is resting with you. Your place is right here.' : energy === null ? 'Choose how you feel. We’ll suggest a little room for learning.' : energy === 0 ? <>Rest, or explore for <strong>0–5 minutes</strong>. There’s nothing to catch up on.</> : <>Perhaps <strong>{ENERGY_LEVELS[energy].duration}</strong> today. A suggestion, never a requirement.</>}</p><button className="text-button" onClick={() => update(old => ({ ...old, paused: !old.paused }))}>{state.paused ? 'Resume exploring' : 'Take a break'}<Icon name={state.paused ? 'play' : 'pause'} size={18} /></button></div>
        </section>
        <section className={`learning-section enter${state.paused ? ' resting' : ''}`}><div className="section-intro"><div><p className="eyebrow">{curricula.length === 2 ? 'TWO PATHS, ONE CURIOUS MIND' : 'YOUR PATHS, YOUR CURIOUS MIND'}</p><h2>{state.paused ? 'Your paths will be here.' : 'Pick up a thread.'}</h2></div><button className="text-button" onClick={() => changePage('Roadmap')}>See your roadmap</button></div>
          <div className={`paths${curricula.some(isFluencyTrack) ? ' has-fluency' : ''}`}>{curricula.map((c, i) => { const lesson = c.projectLearning ? resumeLesson(c) : null, next = c.projectLearning ? (lesson ? {concept:lesson.subsection} : null) : nextUnfinished(c), p = c.projectLearning ? lessonProgress(c) : progress(c); return <article className={`path path-${c.id === ai.id ? 0 : c.id === design.id ? 1 : i % 2}${isFluencyTrack(c) ? ' path-coding' : ''}`} key={c.id}><div className="path-top"><span className="path-label">{c.id === ai.id ? 'THE SCIENCE OF POSSIBILITY' : c.id === design.id ? 'THE ART OF BUILDING' : isFluencyTrack(c) ? 'FROM FAMILIARITY TO INDEPENDENCE' : 'A NEW WORLD TO EXPLORE'}</span><span className="path-count">{p.completed} / {p.total} {c.projectLearning ? 'lessons' : isFluencyTrack(c) ? 'fluent' : 'topics'}</span></div><h3>{isFluencyTrack(c) && <span className="coding-track-icon"><CodingIcon /></span>}{c.title === 'AI Engineering' ? <>AI<br />Engineering</> : c.title === 'Design Engineering' ? <>Design<br />Engineering</> : c.title === 'Coding Fluency Lab' ? <>Coding<br />Fluency Lab</> : c.title}</h3><div className="path-next"><span className="eyebrow">{next ? isFluencyTrack(c) ? 'NEXT TO PRACTISE' : 'NEXT IN YOUR ORBIT' : p.total ? 'EVERY TOPIC COMPLETE' : 'A NEW BEGINNING'}</span><p>{next?.concept.title || (p.total ? 'Every concept in this path is marked complete.' : 'Add a stage, a module and your first topic.')}</p>{isFluencyTrack(c) && <PracticeHint energy={state.paused ? 0 : energy} modes={c.projectLearning ? projectRules.energy_modes : c.energyModes || codingFluency.energyModes} />}</div><button className="path-button" disabled={state.paused} onClick={() => explore(c)}>{state.paused ? 'Taking a breather' : next ? 'Explore this path' : p.total ? 'Revisit this path' : 'Shape this path'}<Icon name="spark" size={19} /></button><div className={`path-mascot${isFluencyTrack(c) ? ' coding-mascot' : ''}`}>{isFluencyTrack(c) ? <CodingIcon size={155} /> : <Mascot kind={i % 2 ? 'book' : 'planet'} />}</div></article>; })}</div>
          {!curricula.length && <div className="empty-panel"><h3>A little space for something new.</h3><p>Add a subject to begin shaping your own learning path.</p><button className="outline-button" onClick={() => { changePage('Roadmap'); setEditing(true); askAdd(null, 'subject'); }}>Add a subject</button></div>}
        </section>
      </>}
      {page === 'Roadmap' && <section className="roadmap-page enter"><p className="eyebrow">A MAP, NOT A SCHEDULE</p><div className="page-title"><h1>Follow your<br /><em>curiosity.</em></h1><div><p>One topic leads to the next.<br />You decide how long to stay.</p><button className={`outline-button ${editing ? 'editing-active' : ''}`} aria-pressed={editing} onClick={() => {setEditing(!editing);if(active?.projectLearning)setLabView('skills');}}>{editing ? 'Done editing' : active?.projectLearning ? 'Edit skill matrix' : 'Edit roadmap'}</button></div></div>
        <div className="track-tabs" role="group" aria-label="Subjects">{curricula.map((c, i) => <button aria-pressed={active?.id === c.id} className={`${active?.id === c.id ? 'active' : ''}${isFluencyTrack(c) ? ' coding-tab' : ''}`} key={c.id} onClick={() => selectCurriculum(c)}>{isFluencyTrack(c) && <CodingIcon size={23} />}{c.title}<span>{progress(c).completed} / {progress(c).total}</span></button>)}{editing && <button className="add-subject" onClick={() => askAdd(null, 'subject')}><Icon name="plus" size={17} />Add subject</button>}</div>
        {active?.projectLearning && <div className="lab-view-switch" role="group" aria-label="Coding Fluency views"><button className="outline-button" aria-pressed={labView==='projects'} onClick={()=>setLabView('projects')}>Project roadmap · V2.0</button><button className="outline-button" aria-pressed={labView==='skills'} onClick={()=>setLabView('skills')}>Skill matrix · original concepts</button></div>}
        {active && (!active.projectLearning || labView==='skills') && <div className={`subject-summary${isFluencyTrack(active) ? ' coding-summary' : ''}`}><div><span className="eyebrow">SUBJECT PROGRESS</span><strong>{progress(active).percent}%</strong><Meter node={active} label={`${active.title} overall progress`} /></div>{tools(active, curricula)}{nextUnfinished(active) && <button className="text-button" onClick={() => {explore(active);if(active.projectLearning)setLabView('skills');}}>Find my next topic</button>}</div>}
        {active?.projectLearning && labView==='projects' ? <ProjectLab key={active.id} track={active} onChange={update} energy={energy} paused={state.paused}/> : active ? <div className="roadmap-layout"><aside><p className="eyebrow">{active.stages.length} {active.stages.length === 1 ? 'STAGE' : 'STAGES'} TO EXPLORE</p><div className="stage-list">{active.stages.map((s, i) => { const p = progress(s); return <div className="stage-item" key={s.id}><button className={`stage-select ${selectedStage?.id === s.id ? 'active' : ''}`} aria-pressed={selectedStage?.id === s.id} onClick={() => selectStage(s)}><span className="stage-index">{String(i + 1).padStart(2, '0')}</span><span><strong>{s.title}</strong><small>{p.completed} / {p.total} topics</small></span></button>{tools(s, active.stages)}</div>; })}</div>{editing && <button className="outline-button full-button" onClick={() => askAdd(active.id, 'stage')}>Add stage</button>}<div className="aside-orbit"><Mascot kind={activeIndex % 2 ? 'book' : 'planet'} /><span>Begin anywhere you are.</span></div></aside>
          <div className={`stage-content${isFluencyTrack(active) ? ' coding-stage' : ''}`}>{selectedStage ? <><div className="stage-heading"><p className="eyebrow">STAGE {String(active.stages.indexOf(selectedStage) + 1).padStart(2, '0')}</p><h2>{selectedStage.title}</h2>{(selectedStage.description || selectedStage.outcome) && <p className="stage-description">{selectedStage.description || selectedStage.outcome}</p>}{selectedStage.milestone && <p className="practice-milestone">Practice milestone: <strong>{selectedStage.milestone}</strong></p>}<div className="stage-progress-line"><span>{progress(selectedStage).completed} of {progress(selectedStage).total} topics {isFluencyTrack(active) ? 'fluent' : 'complete'}</span><strong>{progress(selectedStage).percent}%</strong></div><Meter node={selectedStage} label={`${selectedStage.title} stage progress`} /></div>
            <div className="modules">{selectedStage.modules.map((m, i) => { const p = progress(m), ordinal = active.stages.slice(0, active.stages.indexOf(selectedStage)).reduce((n, s) => n + s.modules.length, 0) + i + 1; return <article key={m.id} className={`module ${open.has(m.id) ? 'expanded' : ''}`}><button className="module-heading" aria-expanded={open.has(m.id)} aria-controls={`module-${m.id}`} onClick={() => toggleModule(m.id)}><span className="module-no">{String(ordinal).padStart(2, '0')}</span><span><small>MODULE {String(ordinal).padStart(2, '0')}</small><h3>{m.title}</h3></span><span className="module-count">{p.completed}/{p.total}<small>{p.percent}%</small></span><span className="expand-icon">{open.has(m.id) ? '−' : '+'}</span></button>{tools(m, selectedStage.modules)}{open.has(m.id) && <div id={`module-${m.id}`} className="topic-list">{m.concepts.map(t => <div className="topic-wrap" key={t.id}>{isFluencyTrack(active) ? <FluencyTopic topic={t} requireEvidence={!!active.projectLearning} isNext={nextUnfinished(active)?.concept.id === t.id} onChange={changeFluency} /> : <label className={`topic ${t.completed ? 'complete' : ''}${nextUnfinished(active)?.concept.id === t.id ? ' next-topic' : ''}`}><input type="checkbox" checked={t.completed} onChange={() => toggle(t.id)} /><span className="custom-check">{t.completed ? '✓' : ''}</span><span className="topic-title">{t.title}</span>{nextUnfinished(active)?.concept.id === t.id && <small className="next-label">UP NEXT</small>}</label>}{tools(t, m.concepts)}</div>)}{editing && <button className="add-topic" onClick={() => askAdd(m.id, 'topic')}><Icon name="plus" size={16} />Add topic</button>}{!m.concepts.length && !editing && <p className="empty-module">A blank page. Switch on Edit roadmap to add your first topic.</p>}</div>}</article>; })}</div>
            {editing && <button className="outline-button" onClick={() => askAdd(selectedStage.id, 'module')}>Add module</button>}
            {!selectedStage.modules.length && !editing && <div className="empty-panel"><h3>Make room for your first module.</h3><button className="outline-button" onClick={() => { setEditing(true); askAdd(selectedStage.id, 'module'); }}>Add module</button></div>}
            {selectedStage.optionalProjectSourceText && <details className="optional-project"><summary>Optional stage project</summary><p>{selectedStage.optionalProjectSourceText}</p></details>}
          </> : <div className="empty-panel"><h3>Your first stage starts here.</h3><p>Add a stage to this subject, then give it a module and some topics.</p><button className="outline-button" onClick={() => { setEditing(true); askAdd(active.id, 'stage'); }}>Add stage</button></div>}</div>
        </div> : <div className="empty-panel"><h2>A fresh orbit.</h2><p>Add a subject to create your first learning path.</p><button className="outline-button" onClick={() => { setEditing(true); askAdd(null, 'subject'); }}>Add subject</button></div>}
        {active?.projectLearning && labView==='skills' && <><p className="lab-skills-note">These are your original concept records and fluency. Project lessons are tracked separately and never promote these states automatically.</p><IntegrationSkills track={active} onChange={update}/></>}
        {removed && <div className="undo-banner" role="status"><span>Deleted “{removed.node.title}”.</span><button className="text-button" onClick={undoDelete}>Undo deletion</button></div>}
        <div className="backup-panel"><div><h3>Your roadmap, kept close.</h3><p>Changes sync to your account when connected. Keep a backup of this copy before resolving edits made on different devices.</p></div><div className="backup-actions"><button className="outline-button" onClick={backup}>Save backup</button><button className="text-button" onClick={() => importInput.current.click()}>Restore backup</button></div></div>
        {importError && <p className="form-error" role="alert">{importError}</p>}
      </section>}
      {page === 'Progress' && <section className="progress-page enter"><p className="eyebrow">EVERY LITTLE THING YOU LEARN STAYS WITH YOU</p><div className="page-title"><h1>A growing<br /><em>universe.</em></h1><p>No streak to protect.<br />Just everything you’ve discovered.</p></div><div className="progress-hero"><div><span className="big-count">{all.completed}<span> / {all.total}</span></span><h2>{all.completed ? 'New connections, made by you.' : 'A whole universe ahead.'}</h2><p>{all.completed ? 'Concepts marked complete. Every one is yours to keep.' : 'Your first completed concept will appear here.'}</p><p className="progress-explanation">Fluency levels contribute partial progress; a topic is fully complete when marked Fluent.</p><Meter node={state} label="All curricula progress" /><button className="outline-button" onClick={() => changePage('Roadmap')}>Explore your roadmap</button></div><div className="constellation" aria-label={`${all.completed} of ${all.total} concepts completed`}><svg viewBox="0 0 440 340" aria-hidden="true"><ellipse cx="220" cy="170" rx="180" ry="117" fill="none" stroke="currentColor" opacity=".15" transform="rotate(-24 220 170)" />{allTopics.length <= 600 ? allTopics.map((t, i) => { const a = i * 2.39996, r = all.total === 1 ? 35 : 20 + Math.sqrt(i / Math.max(1, all.total - 1)) * 167, x = 220 + Math.cos(a) * r, y = 170 + Math.sin(a) * r * .76; return <circle key={t.id} cx={x} cy={y} r={all.total > 80 ? 3.5 : 7} fill={topicPoints(t) ? ({25:'#c7eeeb',50:'#8edbd3',75:'#ffce7b',100:'#d9f49f'}[topicPoints(t)]) : '#aa91ed'} className={topicPoints(t) ? 'learned-dot' : 'waiting-dot'} />; }) : <text x="220" y="180" textAnchor="middle" fontSize="36" fontWeight="800">{all.percent}%</text>}<circle cx="220" cy="170" r="16" fill="#ffab94" /></svg><span>{allTopics.length <= 600 ? 'ONE LITTLE PLANET FOR EVERY CONCEPT' : 'YOUR UNIVERSE OF LEARNING'}</span></div></div>
        <div className="progress-tracks">{curricula.map((c, i) => { const p = progress(c); return <article key={c.id} className={isFluencyTrack(c) ? 'coding-progress' : ''}><div className={`progress-ring ring-${i % 2}`} style={{ '--angle': `${p.percent * 3.6}deg` }}><span>{p.percent}<small>%</small></span></div><div><p className="eyebrow">YOUR LEARNING PATH</p><h2>{isFluencyTrack(c) && <CodingIcon size={25} />}{c.title}</h2><p>{p.completed} of {p.total} {isFluencyTrack(c) ? 'original topics fluent' : 'concepts complete'}</p>{c.projectLearning && <div className="lab-project-summary"><h3>Project learning</h3><p>{lessonProgress(c).completed} of {lessonProgress(c).total} lessons complete · {lessonProgress(c).percent}%</p><div className="progress-meter" role="progressbar" aria-label="Coding Fluency project lessons" aria-valuenow={lessonProgress(c).percent} aria-valuemin={0} aria-valuemax={100}><i style={{width:`${lessonProgress(c).percent}%`}}/></div><p>Integration skills: {c.projectLearning.integration.filter(t=>t.completed).length} / 19 fluent</p></div>}<button className="text-button" onClick={() => explore(c)}>Visit your path</button></div><div className="stage-progress-list">{c.stages.map(s => <div key={s.id}><span>{s.title}</span><small>{progress(s).completed} / {progress(s).total}</small><Meter node={s} label={`${c.title}: ${s.title}`} /></div>)}</div></article>; })}</div><p className="progress-note">A break doesn’t erase a thing. Your learning belongs to you.</p></section>}
      <footer><span className="footer-brand"><Icon name="orbit" />Learn in your own rhythm.</span><div className="palette-picker" aria-label="Colour direction"><span>PICK YOUR FLAVOUR</span><button aria-pressed={state.palette === 'ink'} className={state.palette === 'ink' ? 'active' : ''} onClick={() => update(old => ({ ...old, palette: 'ink' }))}><i className="ink-swatch" />Lilac</button><button aria-pressed={state.palette === 'plum'} className={state.palette === 'plum' ? 'active' : ''} onClick={() => update(old => ({ ...old, palette: 'plum' }))}><i className="plum-swatch" />Bubblegum</button></div><span className="footer-note" role="status">{blocked ? 'Saving paused' : storageError ? 'Local backup unavailable' : syncLabel(sync)}</span></footer>
    </main>
    <input ref={importInput} className="visually-hidden" type="file" accept="application/json,.json" onChange={readImport} aria-label="Restore Orbit backup file" tabIndex={-1} />
    {dialog && <Dialog key={`${dialog.type}-${dialog.id || dialog.parentId || 'root'}`} config={dialog} onClose={() => setDialog(null)} onSubmit={submitDialog} />}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}
createRoot(document.getElementById('root')).render(
  <>
    <AuthGate>
      <App />
    </AuthGate>
    <PwaPrompt />
  </>
);

