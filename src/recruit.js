import { customSkills, parseJob } from './analyzer.js';
import { IMPORTANCE, browse, candidateName, screen, summarise, toCsv } from './screen.js';
import { STATUS, MAX_COMPARE, button, candidateTable, skillGrid, comparison } from './recruit-views.js';
import { SAMPLE_OPENING, SAMPLE_RESUMES } from './recruit-sample.js';
import { readFile } from './files.js';
import { $, el, toast } from './dom.js';

const MAX_RESUMES = 100;
let pool = []; // resumes are kept in memory only
let nextNumber = 1;
let requirements = [];
let results = null;
const view = { name: 'table', status: 'all', query: '', key: 'rank', direction: 1 };
const selected = new Set(); // candidates ticked for comparison
const open = new Set(); // rows showing evidence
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
  }).map((c, index) => {
    const ranked = { ...c, rank: index + 1 };
    const manual = overrides.get(c.number);
    return manual && manual !== c.status ? { ...ranked, status: manual, changed: true } : ranked;
  });
  render();
}

// Once there are results, any change to the rules updates them straight away.
function refresh() {
  if (!results) return;
  if (!pool.length || !requirements.some((r) => r.importance !== 'ignore')) {
    hideResults();
    return;
  }
  run();
}

function hideResults() {
  results = null;
  $('results').hidden = true;
  $('empty').hidden = false;
}

const context = () => ({
  label,
  selected,
  open,
  blind: $('blind').checked,
  sort: view,
  sortBy(key) {
    view.direction = view.key === key ? -view.direction : (key === 'score' || key === 'found' ? -1 : 1);
    view.key = key;
    render();
  },
  pick(number, checked) {
    selected[checked ? 'add' : 'delete'](number);
    render();
  },
  toggleOpen(number) {
    if (!open.delete(number)) open.add(number);
    render();
  },
  move(c) {
    overrides.set(c.number, c.status === 'shortlisted' ? 'rejected' : 'shortlisted');
    run();
  },
});

function showStats() {
  const { total, shortlisted, average, gap } = summarise(results);
  const box = (value, text) => {
    const number = el('b', String(value));
    if (String(value).length > 8) number.className = 'long';
    return el('div', '', number, el('span', text));
  };
  $('stats').replaceChildren(
    box(total, 'Resumes screened'),
    box(shortlisted, 'Shortlisted'),
    box(average, 'Average score'),
    box(gap?.name ?? 'None', gap ? `Most often missing (${gap.count} of ${total})` : 'No skill is missing'));
  $('headline').textContent = `${shortlisted} of ${total} candidates shortlisted`;
}

function toggles(id, options, current, choose) {
  $(id).replaceChildren(...options.map(([key, text]) => {
    const node = button(text, `${id}-${key}`, () => { choose(key); render(); }, '');
    node.setAttribute('aria-pressed', String(key === current));
    return node;
  }));
}

function viewContent() {
  const ctx = context();
  if (view.name === 'compare') {
    const chosen = results.filter((c) => selected.has(c.number));
    if (chosen.length >= 2) return comparison(chosen, ctx);
    return el('p', `Tick 2 or ${MAX_COMPARE} candidates in the table, then open Compare.`);
  }
  const list = browse(results, view, label);
  if (!list.length) return el('p', 'No candidates match this search or filter.');
  return view.name === 'grid' ? skillGrid(list, ctx) : candidateTable(list, ctx);
}

function render() {
  const focused = document.activeElement?.dataset.key;
  $('results').hidden = false;
  $('empty').hidden = true;
  showStats();
  toggles('views', [['table', 'Table'], ['grid', 'Skill grid'], ['compare', `Compare (${selected.size})`]], view.name, (k) => { view.name = k; });
  const count = (status) => results.filter((c) => c.status === status).length;
  toggles('filters', [['all', `All (${results.length})`], ...Object.entries(STATUS).map(([k, text]) => [k, `${text} (${count(k)})`])], view.status, (k) => { view.status = k; });
  // Search and status filters do not apply to a hand-picked comparison.
  $('filters').hidden = view.name === 'compare';
  $('search').hidden = view.name === 'compare';
  $('view').replaceChildren(viewContent());
  if (focused) document.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  showRequirements();
  let problem = '';
  if (!requirements.some((r) => r.importance !== 'ignore')) problem = 'Add a job description or type the skills you need.';
  else if (!pool.length) problem = 'Add at least one resume.';
  $('message').textContent = problem;
  if (problem) return;
  Object.assign(view, { name: 'table', status: 'all', query: '', key: 'rank', direction: 1 });
  $('search').value = '';
  run();
  $('headline').focus({ preventScroll: true });
  if (window.innerWidth <= 900) $('results').scrollIntoView({ behavior: 'smooth' });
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
  selected.clear();
  open.clear();
  hideResults();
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

$('search').addEventListener('input', () => {
  view.query = $('search').value;
  render();
});

$('export').addEventListener('click', () => {
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([`\ufeff${toCsv(results, label)}`], { type: 'text/csv' }));
  link.download = 'shortlist.csv';
  link.click();
  URL.revokeObjectURL(link.href);
  toast('Results downloaded');
});
