// Builds the three dashboard views. State and actions are passed in.
import { highlightSkill } from './analyzer.js';
import { foundSkills, redact } from './screen.js';
import { el } from './dom.js';

export const STATUS = { shortlisted: 'Shortlisted', waitlist: 'Waitlist', rejected: 'Not shortlisted' };
export const MAX_COMPARE = 3;
const LEVELS = { missing: 'Missing', listed: 'Listed', applied: 'Used', proven: 'Proven' };

function tagged(tag, className, text, ...children) {
  const node = el(tag, text, ...children);
  node.className = className;
  return node;
}

/** `key` lets focus return to the same control after the view is redrawn. */
export function button(text, key, onClick, className = 'ghost') {
  const node = tagged('button', className, text);
  node.type = 'button';
  node.dataset.key = key;
  node.addEventListener('click', onClick);
  return node;
}

const level = (item) => tagged('span', `level ${item.level}`, LEVELS[item.level]);

const header = (text) => {
  const th = el('th', text);
  th.scope = 'col';
  return th;
};

const table = (head, rows) => tagged('div', 'scroll', '', el('table', '', el('thead', '', el('tr', '', ...head)), el('tbody', '', ...rows)));

function evidence(candidate, blind) {
  return el('ul', '', ...candidate.items.map((i) => {
    const row = el('li', '', el('b', `${i.skill.name} `), level(i));
    if (i.line) {
      const line = blind ? redact(i.line, candidate.name) : i.line;
      row.append(el('p', '', ...highlightSkill(line, i.skill).map(([text, hit]) => (hit ? el('mark', text) : text))));
    }
    return row;
  }));
}

export function candidateTable(list, ctx) {
  const columns = [['rank', 'Rank'], ['name', 'Candidate'], ['score', 'Score'], ['status', 'Status'], ['found', 'Skills']];
  const head = columns.map(([key, text]) => {
    const th = header('');
    th.append(button(text, `sort-${key}`, () => ctx.sortBy(key), ''));
    if (ctx.sort.key === key) th.setAttribute('aria-sort', ctx.sort.direction === 1 ? 'ascending' : 'descending');
    return th;
  });

  const rows = list.flatMap((c) => {
    const box = el('input');
    box.type = 'checkbox';
    box.checked = ctx.selected.has(c.number);
    box.disabled = !box.checked && ctx.selected.size >= MAX_COMPARE;
    box.dataset.key = `pick-${c.number}`;
    box.setAttribute('aria-label', `Compare ${ctx.label(c)}`);
    box.addEventListener('change', () => ctx.pick(c.number, box.checked));

    const meter = tagged('progress', 'meter', '');
    meter.max = 100;
    meter.value = c.score;
    meter.setAttribute('aria-hidden', 'true');

    const open = ctx.open.has(c.number);
    const details = button(open ? 'Hide evidence' : 'Evidence', `open-${c.number}`, () => ctx.toggleOpen(c.number));
    details.setAttribute('aria-expanded', String(open));
    const move = button(c.status === 'shortlisted' ? 'Remove' : 'Shortlist', `move-${c.number}`, () => ctx.move(c));
    move.setAttribute('aria-label', `${c.status === 'shortlisted' ? 'Remove from shortlist' : 'Add to shortlist'}: ${ctx.label(c)}`);

    const notes = [...c.reasons, ...(c.changed ? ['Changed by you'] : [])].join('. ');
    const row = el('tr', '',
      el('td', '', box),
      el('td', String(c.rank)),
      el('td', '', el('b', ctx.label(c))),
      el('td', '', tagged('span', 'score', String(c.score)), meter),
      tagged('td', 'wrap', '', tagged('span', `pill ${c.status}`, STATUS[c.status]), el('p', notes)),
      el('td', `${foundSkills(c).length} of ${c.items.length}`),
      el('td', '', tagged('div', 'row-actions', '', details, move)));
    if (!open) return [row];
    const cell = el('td', '', evidence(c, ctx.blind));
    cell.colSpan = 7;
    return [row, tagged('tr', 'detail', '', cell)];
  });
  return table([header('Compare'), ...head, header('Actions')], rows);
}

/** Candidates down the side, skills across the top. */
export function skillGrid(list, ctx) {
  const skills = list[0].items;
  return table(
    [header('Candidate'), ...skills.map((i) => header(i.skill.name))],
    list.map((c) => el('tr', '', el('td', '', el('b', ctx.label(c))), ...c.items.map((i) => el('td', '', level(i))))));
}

/** Two or three chosen candidates side by side. */
export function comparison(chosen, ctx) {
  const row = (name, cells) => el('tr', '', el('td', '', el('b', name)), ...cells.map((c) => el('td', '', c)));
  return table(
    [header(''), ...chosen.map((c) => header(ctx.label(c)))],
    [
      row('Score', chosen.map((c) => tagged('span', 'score', String(c.score)))),
      row('Status', chosen.map((c) => tagged('span', `pill ${c.status}`, STATUS[c.status]))),
      row('Skills found', chosen.map((c) => `${foundSkills(c).length} of ${c.items.length}`)),
      ...chosen[0].items.map((item, index) => row(item.skill.name, chosen.map((c) => level(c.items[index])))),
    ]);
}
