// Ranks resumes against an organisation's requirements. Pure functions, no DOM.
import { gatherEvidence, scoreOf, LEVEL } from './analyzer.js';

export const IMPORTANCE = { must: 'Must have', important: 'Important', bonus: 'Bonus', ignore: 'Ignore' };
const WEIGHTS = { must: 4, important: 3, bonus: 1 };

/** First line of a resume if it looks like a person's name, otherwise the fallback. */
export function candidateName(text, fallback) {
  const first = text.trim().split(/\r?\n/)[0]?.trim() ?? '';
  return /^[\p{L}][\p{L}\p{M} .'-]{1,49}$/u.test(first) && !/^(resume|curriculum vitae|cv|profile)$/i.test(first)
    ? first : fallback;
}

/** Removes contact details and the candidate's name from a quoted resume line. */
export function redact(line, name) {
  let out = line.replace(/\S+@\S+|(https?:\/\/)?\S+\.(com|io|in|org|dev|net)(\/\S*)?|\+?\d[\d\s-]{8,}\d/gi, '[hidden]');
  for (const part of name.split(/[\s.]+/).filter((p) => p.length > 2)) {
    out = out.replace(new RegExp(`(?<!\\p{L})${part.replace(/[^\p{L}\p{M}'-]/gu, '')}(?!\\p{L})`, 'giu'), '[hidden]');
  }
  return out;
}

function assess(candidate, requirements, extra, options) {
  const evidence = gatherEvidence(candidate.text, extra);
  const items = requirements
    .filter((r) => r.importance !== 'ignore')
    .map((r) => ({
      skill: r.skill, importance: r.importance, weight: WEIGHTS[r.importance],
      level: 'missing', line: '', ...evidence.get(r.skill.id),
    }));
  const needed = options.mustBeUsed ? LEVEL.applied : LEVEL.listed;
  const score = scoreOf(items);
  const reasons = items
    .filter((i) => i.importance === 'must' && LEVEL[i.level] < needed)
    .map((i) => (i.level === 'missing' ? `Missing must-have: ${i.skill.name}` : `${i.skill.name} is listed but not shown in a project`));
  if (score < options.minScore) reasons.push(`Score ${score} is below the minimum of ${options.minScore}`);
  const proven = items.filter((i) => i.level === 'proven').length;
  return { ...candidate, items, score, proven, reasons };
}

/**
 * Returns candidates best first, each with a status:
 * "shortlisted", "waitlist" (qualifies, no seat left) or "rejected".
 * Candidates tied with the last seat are all shortlisted.
 */
export function screen(candidates, requirements, extra, options) {
  const ranked = candidates
    .map((c) => assess(c, requirements, extra, options))
    .sort((a, b) => (a.reasons.length ? 1 : 0) - (b.reasons.length ? 1 : 0) || b.score - a.score || b.proven - a.proven || a.number - b.number);
  const eligible = ranked.filter((c) => !c.reasons.length);
  const last = eligible[Math.min(options.seats, eligible.length) - 1];
  return ranked.map((c) => {
    if (c.reasons.length) return { ...c, status: 'rejected' };
    const seated = eligible.indexOf(c) < options.seats || (c.score === last.score && c.proven === last.proven);
    return seated ? { ...c, status: 'shortlisted' } : { ...c, status: 'waitlist', reasons: ['All shortlist places are taken'] };
  });
}

/** Headline numbers for the dashboard. */
export function summarise(results) {
  const missing = new Map();
  for (const c of results) {
    for (const i of c.items.filter((x) => x.level === 'missing')) missing.set(i.skill.name, (missing.get(i.skill.name) ?? 0) + 1);
  }
  const [gap] = [...missing].sort((a, b) => b[1] - a[1]);
  return {
    total: results.length,
    shortlisted: results.filter((c) => c.status === 'shortlisted').length,
    average: results.length ? Math.round(results.reduce((sum, c) => sum + c.score, 0) / results.length) : 0,
    gap: gap ? { name: gap[0], count: gap[1] } : null,
  };
}

export const foundSkills = (c) => c.items.filter((i) => i.level !== 'missing');

const SORTERS = {
  rank: (c) => c.rank,
  name: (c, label) => label(c),
  score: (c) => c.score,
  found: (c) => foundSkills(c).length,
  status: (c) => ['shortlisted', 'waitlist', 'rejected'].indexOf(c.status),
};

/** Filters by status and by candidate or skill name, then sorts. */
export function browse(results, { status, query, key, direction }, label) {
  const needle = query.trim().toLowerCase();
  const value = (c) => SORTERS[key](c, label);
  return results
    .filter((c) => status === 'all' || c.status === status)
    .filter((c) => !needle || [label(c), ...foundSkills(c).map((i) => i.skill.name)].some((t) => t.toLowerCase().includes(needle)))
    .sort((a, b) => {
      const [x, y] = [value(a), value(b)];
      const order = typeof x === 'string' ? x.localeCompare(y, undefined, { numeric: true }) : x - y;
      return order * direction || a.rank - b.rank;
    });
}

// Quote every cell, and stop spreadsheets from running a cell as a formula.
const cell = (value) => {
  const text = String(value);
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export function toCsv(results, label) {
  const names = (c, test) => c.items.filter(test).map((i) => i.skill.name).join('; ');
  const rows = results.map((c, index) => [
    index + 1, label(c), c.status, c.score,
    names(c, (i) => i.level !== 'missing'), names(c, (i) => i.level === 'missing'),
    [...c.reasons, ...(c.changed ? ['Status changed by reviewer'] : [])].join('; '),
  ]);
  return [['Rank', 'Candidate', 'Status', 'Score', 'Skills found', 'Skills missing', 'Notes'], ...rows]
    .map((row) => row.map(cell).join(',')).join('\r\n');
}
