import { analyse } from './analyzer.js';
import { buildPlan, projectedScore, toMarkdown } from './planner.js';
import { SAMPLE_RESUME, SAMPLE_JOB } from './sample.js';
import { readFile } from './files.js';

const $ = (id) => document.getElementById(id);
const STORE = 'placementready.done';
const LABELS = { missing: 'Missing', listed: 'Listed only', applied: 'Used in a project', proven: 'Proven with results' };

// All user text goes through textContent, never innerHTML.
function el(tag, text, ...children) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}

function loadDone() {
  try { return new Set(JSON.parse(localStorage.getItem(STORE)) ?? []); } catch { return new Set(); }
}
function saveDone() {
  try { localStorage.setItem(STORE, JSON.stringify([...done])); } catch { /* storage blocked */ }
}

const done = loadDone();
let current = null;

const clamp = (input) => {
  const value = Math.min(Math.max(Math.round(Number(input.value)) || 1, Number(input.min)), Number(input.max));
  input.value = value;
  return value;
};

function showScores() {
  const { result, plan } = current;
  const ticked = plan.chosen.filter((t) => !t.partial && done.has(t.id)).map((t) => t.id);
  const projected = projectedScore(result.items, ticked);
  $('score').textContent = `${result.score}/100`;
  $('score-bar').value = result.score;
  $('projected').textContent = `${projected}/100`;
  $('projected-bar').value = projected;
}

function taskRow(task, hours) {
  const box = el('input');
  box.type = 'checkbox';
  box.dataset.id = task.id;
  box.checked = done.has(task.id);
  box.addEventListener('change', () => {
    done[box.checked ? 'add' : 'delete'](task.id);
    saveDone();
    // A skill can span several weeks; keep its checkboxes in step.
    document.querySelectorAll(`input[data-id="${task.id}"]`).forEach((b) => { b.checked = box.checked; });
    showScores();
  });
  return el('label', '', box, ` ${task.name} (${hours} h). ${task.action}`);
}

function render() {
  const { result, plan } = current;
  $('verdict').textContent = result.verdict;

  $('skills').replaceChildren(...result.items.map((i) => el('tr', '',
    el('td', i.skill.name), el('td', i.priority), el('td', LABELS[i.level]), el('td', i.line || '-'))));

  const byId = new Map(plan.chosen.map((t) => [t.id, t]));
  $('plan').replaceChildren(...plan.schedule.map((slots, index) => el('li', '',
    el('h3', `Week ${index + 1}`), ...slots.map((s) => taskRow(byId.get(s.id), s.hours)))));

  let note = `${plan.capacity} study hours planned, ${plan.practiceHours} kept for mock interviews.`;
  if (plan.deferred.length) note += ` Does not fit in the time: ${plan.deferred.map((t) => t.name).join(', ')}.`;
  else if (!plan.chosen.length) note = 'No skill gaps to study. Spend your time on mock interviews.';
  const partial = plan.chosen.filter((t) => t.partial).map((t) => t.name);
  if (partial.length) note += ` Only started, not finished: ${partial.join(', ')}.`;
  $('plan-note').textContent = note;

  $('questions').replaceChildren(...result.items.map((i) => el('details', '',
    el('summary', i.skill.name), el('ul', '', ...i.skill.questions.map((q) => el('li', q))))));

  const tips = result.tips.length ? result.tips : ['No problems found by the automatic checks.'];
  $('tips').replaceChildren(...tips.map((t) => el('li', t)));
  showScores();
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const resume = $('resume').value.trim();
  const job = $('job').value.trim();
  $('results').hidden = true;
  if (!resume || !job) {
    $('message').textContent = 'Add both your resume and a job description.';
    return;
  }
  const result = analyse(resume, job);
  if (!result.items.length) {
    $('message').textContent = 'No known skills found in the job description. Paste the section that lists the requirements.';
    return;
  }
  $('message').textContent = '';
  current = { result, plan: buildPlan(result.items, clamp($('weeks')), clamp($('hours'))) };
  render();
  $('results').hidden = false;
  $('verdict').focus();
});

$('sample').addEventListener('click', () => {
  $('resume').value = SAMPLE_RESUME;
  $('job').value = SAMPLE_JOB;
  $('form').requestSubmit();
});

$('file').addEventListener('change', async () => {
  const [file] = $('file').files;
  if (!file) return;
  $('message').textContent = 'Reading file...';
  try {
    $('resume').value = await readFile(file);
    $('message').textContent = 'File loaded. Check the text, then select Analyse.';
  } catch (error) {
    $('message').textContent = error.message;
  }
});

$('download').addEventListener('click', () => {
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([toMarkdown(current.result, current.plan)], { type: 'text/markdown' }));
  link.download = 'placement-plan.md';
  link.click();
  URL.revokeObjectURL(link.href);
});
