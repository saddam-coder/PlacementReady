import { analyse, customSkills, gatherEvidence, highlightSkill, parseJob } from './analyzer.js';
import { SKILLS } from './skills.js';
import { buildPlan, projectedScore, toMarkdown } from './planner.js';
import { SAMPLES } from './sample.js';
import { readFile } from './files.js';
import { $, el, toast, setupTabs } from './dom.js';
import { setQuestions } from './practice.js';

const STORE = 'placementready.done';
const LABELS = { missing: 'Missing', listed: 'Listed only', applied: 'Used in a project', proven: 'Proven with results' };
const STEPS = { missing: 0, listed: 1, applied: 2, proven: 3 };
const FILTERS = [
  ['All', () => true],
  ['Missing', (i) => i.level === 'missing'],
  ['Listed only', (i) => i.level === 'listed'],
  ['Shown in projects', (i) => STEPS[i.level] >= 2],
];

function loadDone() {
  try { return new Set(JSON.parse(localStorage.getItem(STORE)) ?? []); } catch { return new Set(); }
}
function saveDone() {
  try { localStorage.setItem(STORE, JSON.stringify([...done])); } catch { /* storage blocked */ }
}

const done = loadDone();
const selectTab = setupTabs();
let current = null;
let filter = 0;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ---------- inputs ---------- */

function previewSkills() {
  const extra = customSkills($('extra').value);
  const evidence = gatherEvidence($('resume').value, extra);
  const known = new Map([...SKILLS, ...extra].map((s) => [s.id, s]));
  const resume = [...evidence.keys()].map((id) => known.get(id));
  $('resume-chips').replaceChildren(...resume.map((s) => el('li', s.name)));
  $('resume-count').textContent = $('resume').value.trim()
    ? `${plural(resume.length, 'skill')} found in your resume` : 'Skills appear here as you type.';

  const job = parseJob($('job').value, extra);
  $('job-chips').replaceChildren(...job.map((r) => {
    const chip = el('li', r.priority === 'required' ? r.skill.name : `${r.skill.name} (preferred)`);
    chip.className = r.priority;
    return chip;
  }));
  $('job-count').textContent = $('job').value.trim() || job.length
    ? `${plural(job.length, 'skill')} asked for. Preferred ones are marked.` : 'Required and preferred skills appear here.';
}

let timer;
for (const id of ['resume', 'job', 'extra']) {
  $(id).addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(previewSkills, 200);
    if (current) $('message').textContent = 'You changed the text. Analyse again to update the results.';
  });
  $(id).addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('form').requestSubmit();
  });
}

for (const id of ['weeks', 'hours']) {
  $(id).addEventListener('input', () => {
    $(`${id}-out`).textContent = $(id).value;
    if (!current) return;
    current.plan = makePlan(current.result);
    renderPlan();
    renderSummary();
  });
}

async function loadFile(file) {
  if (!file) return;
  $('message').textContent = 'Reading file...';
  try {
    $('resume').value = await readFile(file);
    $('message').textContent = '';
    toast('Resume loaded');
    previewSkills();
  } catch (error) {
    $('message').textContent = error.message;
  }
}

$('file').addEventListener('change', () => loadFile($('file').files[0]));
// Stop the browser from opening a file dropped outside the resume box.
for (const type of ['dragover', 'drop']) window.addEventListener(type, (e) => e.preventDefault());
$('drop').addEventListener('dragover', () => $('drop').classList.add('over'));
$('drop').addEventListener('dragleave', () => $('drop').classList.remove('over'));
$('drop').addEventListener('drop', (e) => {
  $('drop').classList.remove('over');
  loadFile(e.dataTransfer.files[0]);
});

/* ---------- results ---------- */

const makePlan = (result) => buildPlan(result.items, Number($('weeks').value), Number($('hours').value));

function renderSummary() {
  const { result, plan } = current;
  const ticked = plan.chosen.filter((t) => !t.partial && done.has(t.id)).map((t) => t.id);
  const projected = projectedScore(result.items, ticked);
  $('verdict').textContent = result.verdict;
  $('ring-text').textContent = result.score;
  $('ring').setAttribute('aria-label', `Readiness ${result.score} out of 100, ${projected} after ticked items`);
  $('ring-now').style.strokeDasharray = `${result.score} 100`;
  $('ring-after').style.strokeDasharray = `${projected} 100`;

  const required = result.items.filter((i) => i.priority === 'required');
  const have = required.filter((i) => i.level !== 'missing').length;
  $('counts').textContent = `Your resume mentions ${have} of ${plural(required.length, 'required skill')}.`;
  $('projected').textContent = projected > result.score
    ? `Finish what you ticked and add it to a project: ${projected}/100.`
    : 'Tick finished items in the study plan to see your score rise.';
  const first = plan.chosen.find((t) => !done.has(t.id));
  $('next').textContent = first ? `Next up: ${first.name}.` : 'Next up: mock interviews.';
}

function skillRow(item) {
  const ladder = el('div', '', ...[1, 2, 3].map((step) => {
    const bar = el('i');
    if (step <= STEPS[item.level]) bar.className = 'on';
    return bar;
  }), el('span', LABELS[item.level]));
  ladder.className = `ladder ${item.level}`;

  const quote = el('p');
  quote.className = 'quote';
  if (item.line) quote.append(...highlightSkill(item.line, item.skill).map(([text, hit]) => (hit ? el('mark', text) : text)));
  else quote.textContent = `Not in your resume. Study ${item.skill.topics}.`;

  const tag = el('span', item.priority);
  tag.className = 'tag';
  return el('li', '', el('div', '', el('h3', item.skill.name, tag)), ladder, quote);
}

function renderSkills() {
  const { items } = current.result;
  $('filters').replaceChildren(...FILTERS.map(([name, test], index) => {
    const button = el('button', `${name} (${items.filter(test).length})`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(index === filter));
    button.addEventListener('click', () => {
      filter = index;
      renderSkills();
      $('filters').children[index].focus();
    });
    return button;
  }));
  const shown = items.filter(FILTERS[filter][1]);
  $('skills').replaceChildren(...(shown.length ? shown.map(skillRow) : [el('li', 'No skills in this group.')]));
}

/** Keeps checkboxes, week cards and the progress bar in step with the ticks. */
function syncTicks() {
  const { plan } = current;
  document.querySelectorAll('#plan input').forEach((box) => { box.checked = done.has(box.dataset.id); });
  document.querySelectorAll('#plan > li').forEach((week) => {
    const boxes = [...week.querySelectorAll('input')];
    const count = boxes.filter((b) => b.checked).length;
    week.querySelector('h3 span').textContent = `${count} of ${boxes.length} done`;
    week.classList.toggle('complete', count === boxes.length);
  });
  const total = plan.chosen.reduce((sum, t) => sum + t.hours, 0);
  const finished = plan.chosen.filter((t) => done.has(t.id)).reduce((sum, t) => sum + t.hours, 0);
  $('progress').value = total ? Math.round((finished / total) * 100) : 0;
  $('progress-text').textContent = `${finished} of ${total} hours`;
}

function taskRow(task, hours) {
  const box = el('input');
  box.type = 'checkbox';
  box.dataset.id = task.id;
  box.addEventListener('change', () => {
    done[box.checked ? 'add' : 'delete'](task.id);
    saveDone();
    syncTicks();
    renderSummary();
  });
  const row = el('label', '', box, el('span', '', el('b', `${task.name}, ${hours} h`), el('small', task.action)));
  row.className = 'task';
  return row;
}

function renderPlan() {
  const { plan } = current;
  const byId = new Map(plan.chosen.map((t) => [t.id, t]));
  $('plan').replaceChildren(...plan.schedule.map((slots, index) => el('li', '',
    el('h3', `Week ${index + 1}`, el('span')), ...slots.map((s) => taskRow(byId.get(s.id), s.hours)))));

  const planned = plan.chosen.reduce((sum, t) => sum + t.hours, 0);
  let note = `${planned} study hours planned, ${plan.practiceHours} kept for mock interviews.`;
  if (plan.capacity > planned) note += ` ${plan.capacity - planned} hours are spare for projects.`;
  if (!plan.chosen.length && !plan.deferred.length) note = 'No skill gaps to study. Spend your time on mock interviews.';
  if (plan.deferred.length) note += ` Does not fit: ${plan.deferred.map((t) => t.name).join(', ')}. Add weeks or hours to include more.`;
  const partial = plan.chosen.filter((t) => t.partial).map((t) => t.name);
  if (partial.length) note += ` Only started, not finished: ${partial.join(', ')}.`;
  $('plan-note').textContent = note;
  syncTicks();
}

function renderTips(tips) {
  const rows = tips.map((t) => el('li', t));
  if (!rows.length) {
    rows.push(el('li', 'No problems found by the automatic checks.'));
    rows[0].className = 'ok';
  }
  $('tips').replaceChildren(...rows);
  $('tab-fixes').textContent = `Resume fixes (${tips.length})`;
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const resume = $('resume').value.trim();
  const job = $('job').value.trim();
  const fail = (text) => {
    current = null;
    $('results').hidden = true;
    $('message').textContent = text;
  };
  if (!resume || !job) return fail('Add both your resume and a job description.');
  const result = analyse(resume, job, customSkills($('extra').value));
  if (!result.items.length) return fail('No known skills found. Type the skills the job asks for in the "Other skills" box.');

  $('message').textContent = '';
  current = { result, plan: makePlan(result) };
  filter = 0;
  $('results').hidden = false;
  renderSkills();
  renderPlan();
  renderSummary();
  renderTips(result.tips);
  setQuestions(result.items);
  selectTab('tab-skills');
  $('verdict').focus({ preventScroll: true });
  $('results').scrollIntoView({ behavior: 'smooth' });
});

$('sample').append(...Object.keys(SAMPLES).map((name) => el('option', name)));
$('sample').addEventListener('change', () => {
  const sample = SAMPLES[$('sample').value];
  if (!sample) return;
  $('resume').value = sample.resume;
  $('job').value = sample.job;
  $('extra').value = '';
  previewSkills();
  $('form').requestSubmit();
});

$('download').addEventListener('click', () => {
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([toMarkdown(current.result, current.plan)], { type: 'text/markdown' }));
  link.download = 'placement-plan.md';
  link.click();
  URL.revokeObjectURL(link.href);
  toast('Plan downloaded');
});

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(toMarkdown(current.result, current.plan));
    toast('Plan copied');
  } catch {
    toast('Copy was blocked. Use Download plan.');
  }
});

$('reset').addEventListener('click', () => {
  done.clear();
  saveDone();
  syncTicks();
  renderSummary();
  toast('Ticks cleared');
});

previewSkills();
