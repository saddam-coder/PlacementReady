import { customSkills, highlightSkill, parseJob } from './analyzer.js';
import { IMPORTANCE, candidateName, redact, screen, toCsv } from './screen.js';
import { SAMPLE_OPENING, SAMPLE_RESUMES } from './recruit-sample.js';
import { readFile } from './files.js';
import { $, el, toast } from './dom.js';

const MAX_RESUMES = 100;
const STATUS = { shortlisted: 'Shortlisted', waitlist: 'Waitlist', rejected: 'Not shortlisted' };
const LEVELS = { missing: 'missing', listed: 'listed only', applied: 'used in a project', proven: 'proven with results' };

let pool = []; // resumes are kept in memory only
let nextNumber = 1;
let requirements = [];
let results = null;
let filter = 'all';
const choices = new Map(); // importance picked by the recruiter, by skill id
const overrides = new Map(); // manual status changes, by candidate number

const label = (c) => ($('blind').checked ? `Candidate ${c.number}` : c.name);

function showPool(failed = []) {
  let text = pool.length ? `${pool.length} resume${pool.length === 1 ? '' : 's'} added.` : 'No resumes added yet.';
  if (failed.length) text += ` Could not read: ${failed.join(', ')}.`;
  $('pool-count').textContent = text;
}

function addResume(text, fallback) {
  if (pool.length >= MAX_RESUMES || pool.some((c) => c.text === text)) return;
  const number = nextNumber++;
  pool.push({ number, text, name: candidateName(text, fallback || `Candidate ${number}`) });
}

async function addFiles(files) {
  const failed = [];
  $('pool-count').textContent = 'Reading files...';
  for (const file of [...files].slice(0, MAX_RESUMES)) {
    try {
      addResume(await readFile(file), file.name);
    } catch {
      failed.push(file.name);
    }
  }
  showPool(failed);
  refresh();
}

function showRequirements() {
  const extra = customSkills($('extra').value);
  requirements = parseJob($('job').value, extra).map((r) => ({
    skill: r.skill,
    importance: choices.get(r.skill.id) ?? (r.priority === 'required' ? 'important' : 'bonus'),
  }));
  $('rules').hidden = !requirements.length;
  $('requirements').replaceChildren(...requirements.map((r) => {
    const select = el('select', '', ...Object.entries(IMPORTANCE).map(([value, text]) => {
      const option = el('option', text);
      option.value = value;
      return option;
    }));
    select.value = r.importance;
    select.addEventListener('change', () => {
      r.importance = select.value;
      choices.set(r.skill.id, select.value);
      refresh();
    });
    return el('li', '', el('label', r.skill.name, select));
  }));
}

function run() {
  results = screen(pool, requirements, customSkills($('extra').value), {
    minScore: Number($('min').value),
    seats: Number($('seats').value),
    mustBeUsed: $('used').checked,
  }).map((c) => {
    const manual = overrides.get(c.number);
    return manual && manual !== c.status ? { ...c, status: manual, changed: true } : c;
  });
  render();
}

// Once there are results, any change to the rules updates them straight away.
function refresh() {
  if (!results) return;
  if (!pool.length || !requirements.some((r) => r.importance !== 'ignore')) {
    results = null;
    $('results').hidden = true;
    return;
  }
  run();
}

function evidenceList(candidate) {
  return el('ul', '', ...candidate.items.map((i) => {
    const row = el('li', '', el('b', `${i.skill.name}: ${LEVELS[i.level]}`));
    if (i.line) {
      const line = $('blind').checked ? redact(i.line, candidate.name) : i.line;
      row.append(el('p', '', ...highlightSkill(line, i.skill).map(([text, hit]) => (hit ? el('mark', text) : text))));
    }
    return row;
  }));
}

function card(candidate) {
  const found = candidate.items.filter((i) => i.level !== 'missing').length;
  const toggle = el('button', candidate.status === 'shortlisted' ? 'Remove from shortlist' : 'Add to shortlist');
  toggle.type = 'button';
  toggle.className = 'ghost';
  toggle.addEventListener('click', () => {
    overrides.set(candidate.number, candidate.status === 'shortlisted' ? 'rejected' : 'shortlisted');
    run();
  });
  const notes = [`${found} of ${candidate.items.length} skills found`, ...candidate.reasons];
  if (candidate.changed) notes.push('Changed by you');
  const details = el('details', '', el('summary', 'See evidence'), evidenceList(candidate));
  const item = el('li', '',
    el('div', '', el('h3', label(candidate)), el('span', STATUS[candidate.status])),
    el('strong', `${candidate.score}/100`),
    el('p', `${notes.join('. ')}.`), details, toggle);
  item.className = candidate.status;
  return item;
}

function render() {
  const count = (status) => results.filter((c) => c.status === status).length;
  $('results').hidden = false;
  $('headline').textContent = `${count('shortlisted')} of ${results.length} candidates shortlisted`;
  $('filters').replaceChildren(...[['all', 'All'], ...Object.entries(STATUS)].map(([key, text]) => {
    const button = el('button', `${text} (${key === 'all' ? results.length : count(key)})`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(key === filter));
    button.addEventListener('click', () => { filter = key; render(); });
    return button;
  }));
  const shown = results.filter((c) => filter === 'all' || c.status === filter);
  $('candidates').replaceChildren(...(shown.length ? shown.map(card) : [el('li', 'No candidates in this group.')]));
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  showRequirements();
  let problem = '';
  if (!requirements.some((r) => r.importance !== 'ignore')) problem = 'Add a job description or type the skills you need.';
  else if (!pool.length) problem = 'Add at least one resume.';
  $('message').textContent = problem;
  if (problem) return;
  filter = 'all';
  run();
  $('headline').focus({ preventScroll: true });
  $('results').scrollIntoView({ behavior: 'smooth' });
});

let timer;
for (const id of ['job', 'extra']) {
  $(id).addEventListener('input', () => {
    overrides.clear(); // manual choices belong to the previous requirements
    clearTimeout(timer);
    timer = setTimeout(() => { showRequirements(); refresh(); }, 250);
  });
}
for (const id of ['min', 'seats']) {
  $(id).addEventListener('input', () => { $(`${id}-out`).textContent = $(id).value; refresh(); });
}
for (const id of ['used', 'blind']) $(id).addEventListener('change', refresh);

$('files').addEventListener('change', async () => {
  await addFiles($('files').files);
  $('files').value = '';
});
for (const type of ['dragover', 'drop']) window.addEventListener(type, (e) => e.preventDefault());
$('drop').addEventListener('dragover', () => $('drop').classList.add('over'));
$('drop').addEventListener('dragleave', () => $('drop').classList.remove('over'));
$('drop').addEventListener('drop', (e) => {
  $('drop').classList.remove('over');
  addFiles(e.dataTransfer.files);
});

$('add').addEventListener('click', () => {
  const text = $('paste').value.trim();
  if (!text) return toast('Paste a resume first');
  addResume(text);
  $('paste').value = '';
  showPool();
  refresh();
  toast('Resume added');
});

function clearPool() {
  pool = [];
  nextNumber = 1;
  overrides.clear();
  results = null;
  $('results').hidden = true;
  showPool();
}
$('clear').addEventListener('click', clearPool);

$('sample').addEventListener('click', () => {
  clearPool();
  choices.clear();
  $('job').value = SAMPLE_OPENING;
  $('extra').value = '';
  SAMPLE_RESUMES.forEach((text) => addResume(text));
  showPool();
  $('form').requestSubmit();
});

$('export').addEventListener('click', () => {
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([`\ufeff${toCsv(results, label)}`], { type: 'text/csv' }));
  link.download = 'shortlist.csv';
  link.click();
  URL.revokeObjectURL(link.href);
  toast('Results downloaded');
});
