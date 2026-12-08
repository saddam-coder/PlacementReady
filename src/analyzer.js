import { SKILLS } from './skills.js';

export const LEVEL = { missing: 0, listed: 0.5, applied: 0.8, proven: 1 };
const WEIGHT = { required: 3, preferred: 1 };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bounded = (alias, flags) =>
  new RegExp(`(?<![A-Za-z0-9+#])${escapeRegex(alias)}(?![A-Za-z0-9+#])`, flags);

function patternsFor(skill) {
  const patterns = [
    ...skill.aliases.map((alias) => bounded(alias, 'i')),
    ...skill.exact.map((alias) => bounded(alias, '')),
  ];
  // A lone "C" only counts when it is written as an item in a list.
  if (skill.id === 'c') patterns.push(/(?<![A-Za-z0-9+#.&-])C(?=\s*(?:[,/|;)]|$)|\s+and\s)/);
  return patterns;
}

const CATALOGUE = new Map(SKILLS.map((skill) => [skill, patternsFor(skill)]));
const matches = (patterns, line) => patterns.some((p) => p.test(line));

export function findSkills(line, extra = []) {
  return [
    ...SKILLS.filter((skill) => matches(CATALOGUE.get(skill), line)),
    ...extra.filter((skill) => matches(patternsFor(skill), line)),
  ];
}

const MAX_CUSTOM = 10;

/**
 * Turns "welding inspection, tig" typed by the user into skills, so that any
 * sector works. Names the catalogue already knows reuse the catalogue entry.
 */
export function customSkills(text) {
  const names = text.split(/[,;\n]/).map((n) => n.trim()).filter((n) => n.length > 1 && n.length <= 40);
  const skills = names.slice(0, MAX_CUSTOM).flatMap((name) => {
    const known = findSkills(name);
    if (known.length) return known;
    return [{
      id: `custom:${name.toLowerCase()}`, name, hours: 12, aliases: [name], exact: [], custom: true,
      topics: `the fundamentals of ${name}`,
      questions: [`Where have you used ${name}? Describe what you did.`, `Explain ${name} to someone new to it.`],
    }];
  });
  return [...new Map(skills.map((s) => [s.id, s])).values()];
}

/** Splits a line into [text, isMatch] parts so the interface can highlight a skill. */
export function highlightSkill(line, skill) {
  const patterns = patternsFor(skill);
  const hit = new Array(line.length).fill(false);
  for (const p of patterns) {
    for (const m of line.matchAll(new RegExp(p.source, `${p.flags}g`))) hit.fill(true, m.index, m.index + m[0].length);
  }
  const parts = [];
  [...line.split('')].forEach((char, i) => {
    if (parts.length && parts.at(-1)[1] === hit[i]) parts.at(-1)[0] += char;
    else parts.push([char, hit[i]]);
  });
  return parts;
}

const toLines = (text) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

const PREFERRED = /\b(preferred|nice[- ]to[- ]have|good[- ]to[- ]have|bonus|is a plus|desirable|optional)\b/i;
const REQUIRED_HEADING = /\b(required|requirements|must[- ]have|responsibilities|qualifications|skills)\b/i;
const isHeading = (line, extra) => line.length <= 60 && findSkills(line, extra).length === 0 &&
  (line.endsWith(':') || line.split(/\s+/).length <= 4);

/** Returns the skills a job description asks for, each marked required or preferred. */
export function parseJob(text, extra = []) {
  const found = new Map();
  let section = 'required';
  for (const line of toLines(text)) {
    if (isHeading(line, extra)) {
      if (PREFERRED.test(line)) section = 'preferred';
      else if (REQUIRED_HEADING.test(line)) section = 'required';
      continue;
    }
    const priority = PREFERRED.test(line) ? 'preferred' : section;
    for (const skill of findSkills(line, extra)) {
      const entry = found.get(skill.id) ?? { skill, priority, mentions: 0 };
      entry.mentions += 1;
      if (priority === 'required') entry.priority = 'required';
      found.set(skill.id, entry);
    }
  }
  // Skills the user typed in count as required even if the text words them differently.
  for (const skill of extra) {
    if (!found.has(skill.id)) found.set(skill.id, { skill, priority: 'required', mentions: 1 });
  }
  return [...found.values()].map((e) => ({
    ...e,
    weight: WEIGHT[e.priority] + (e.mentions > 1 ? 1 : 0),
  }));
}

const SECTION_NAMES = [
  ['applied', /^(academic |personal |key |major |mini )?(projects?|(work |professional |teaching |clinical )?experience|internships?|(industrial |practical |in-plant )?training|clinical (postings?|rotations?)|field ?work|articleship|teaching practice)\b/i],
  ['other', /^(technical )?(skills|education|certifications?|achievements|summary|objective|coursework|interests|hobbies|activities|profile)\b/i],
];
const METRIC = /\d+(\.\d+)?\s*(%|percent|x\b|\+?\s*(users|students|requests|records|rows|members|customers|downloads|ms\b|seconds|hours|tests|patients|clients|guests|leads|units|parts|samples|drawings|invoices|accounts|cases|classes|people|participants|orders|lakh))/i;

/** Labels every resume line with whether it sits in a projects or experience section. */
export function readResume(text) {
  let applied = false;
  return toLines(text).map((line) => {
    const heading = line.length <= 40 && SECTION_NAMES.find(([, re]) => re.test(line));
    if (heading) applied = heading[0] === 'applied';
    return { text: line, applied };
  });
}

const CONTACT = /\S+@\S+|\S+\.(com|io|in|org|dev)(\/\S*)?/gi;

/** For each skill found: how strongly the resume proves it, and the line that shows it. */
export function gatherEvidence(text, extra = []) {
  const evidence = new Map();
  for (const line of readResume(text)) {
    let level = 'listed';
    if (line.applied) level = METRIC.test(line.text) ? 'proven' : 'applied';
    // Links and email addresses (github.com/...) are not evidence of a skill.
    for (const skill of findSkills(line.text.replace(CONTACT, ' '), extra)) {
      const best = evidence.get(skill.id);
      if (!best || LEVEL[level] > LEVEL[best.level]) evidence.set(skill.id, { level, line: line.text });
    }
  }
  return evidence;
}

export function checkResume(text) {
  const lines = readResume(text);
  const words = text.split(/\s+/).filter(Boolean).length;
  const tips = [];
  if (!/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) tips.push('Add an email address.');
  if (!/(github\.com|linkedin\.com|behance\.net|portfolio)/i.test(text)) tips.push('Add a LinkedIn or portfolio link.');
  if (!lines.some((l) => l.applied)) tips.push('Add a "Projects", "Internship" or "Training" section with its own heading.');
  else if (!lines.some((l) => l.applied && METRIC.test(l.text))) {
    tips.push('Add measurable results to projects, for example "used by 120 students" or "cut load time by 40%".');
  }
  if (/\b(responsible for|worked on|helped with)\b/i.test(text)) {
    tips.push('Replace "worked on" or "responsible for" with what you did: built, designed, tested, automated.');
  }
  if (words < 150) tips.push(`The resume is short (${words} words). Describe your projects in more detail.`);
  if (words > 900) tips.push(`The resume is long (${words} words). Aim for one page.`);
  return tips;
}

export function scoreOf(items) {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  if (!total) return 0;
  return Math.round((items.reduce((sum, i) => sum + i.weight * LEVEL[i.level], 0) / total) * 100);
}

export function verdictFor(score, items) {
  const missingRequired = items.some((i) => i.priority === 'required' && i.level === 'missing');
  if (score >= 75 && !missingRequired) return 'Ready to apply';
  if (score >= 50) return 'Almost there';
  return 'Build your skills first';
}

export function analyse(resumeText, jobText, extra = []) {
  const evidence = gatherEvidence(resumeText, extra);
  const items = parseJob(jobText, extra)
    .map((req) => ({ ...req, level: 'missing', line: '', ...evidence.get(req.skill.id) }))
    .sort((a, b) => b.weight - a.weight || LEVEL[a.level] - LEVEL[b.level]);
  const score = scoreOf(items);
  return { items, score, verdict: verdictFor(score, items), tips: checkResume(resumeText) };
}
