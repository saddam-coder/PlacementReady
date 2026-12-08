import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, checkResume, customSkills, findSkills, highlightSkill, gatherEvidence, parseJob } from '../src/analyzer.js';
import { buildPlan, projectedScore, toMarkdown } from '../src/planner.js';
import { SAMPLES } from '../src/sample.js';
import { SKILLS } from '../src/skills.js';

import { browse, candidateName, redact, screen, summarise, toCsv } from '../src/screen.js';
import { SAMPLE_OPENING, SAMPLE_RESUMES } from '../src/recruit-sample.js';

const { resume: SAMPLE_RESUME, job: SAMPLE_JOB } = SAMPLES.Software;

const ids = (line) => findSkills(line).map((s) => s.id);

test('matches whole skill names only', () => {
  assert.deepEqual(ids('JavaScript'), ['javascript']);
  assert.deepEqual(ids('C++'), ['cpp']);
  assert.deepEqual(ids('C, Java'), ['java', 'c']);
  assert.deepEqual(ids('We excel and react quickly to the rest'), []);
  assert.deepEqual(ids('digital marketing'), ['digital-marketing']);
  assert.deepEqual(ids('keep a tally of the sap in the tree'), []);
});

test('separates required from preferred skills', () => {
  const priority = Object.fromEntries(parseJob(SAMPLE_JOB).map((r) => [r.skill.id, r.priority]));
  assert.equal(priority.python, 'required');
  assert.equal(priority.docker, 'preferred');
  assert.equal(parseJob('Docker is a plus for this role')[0].priority, 'preferred');
});

test('rates evidence by where and how a skill appears', () => {
  const evidence = gatherEvidence(SAMPLE_RESUME);
  assert.equal(evidence.get('python').level, 'proven');
  assert.equal(evidence.get('html-css').level, 'applied');
  assert.equal(evidence.get('java').level, 'listed');
  assert.equal(evidence.has('react'), false);
});

test('scores stay in range and reward evidence', () => {
  const job = 'Requirements:\nPython and Docker experience needed';
  assert.equal(analyse('Skills\nnothing relevant', job).score, 0);
  const listed = analyse('Skills\nPython, Docker', job).score;
  const proven = analyse('Projects\nShipped Python in Docker for 50 users', job).score;
  assert.equal(listed, 50);
  assert.equal(proven, 100);
});

test('does not call a candidate ready while a required skill is missing', () => {
  const job = 'Requirements:\nPython, SQL, Java, Git and Docker are needed';
  const result = analyse('Projects\nPython SQL Java Git service for 90 users', job);
  assert.equal(result.score, 80);
  assert.equal(result.verdict, 'Almost there');
});

test('flags weak resumes', () => {
  const tips = checkResume('Worked on things').join(' ');
  assert.match(tips, /email/);
  assert.match(tips, /Projects/);
  assert.match(tips, /worked on/i);
});

test('plan respects the time budget and puts required skills first', () => {
  const { items } = analyse(SAMPLE_RESUME, SAMPLE_JOB);
  for (const [weeks, hours] of [[1, 1], [2, 10], [6, 12], [26, 60]]) {
    const plan = buildPlan(items, weeks, hours);
    assert.ok(plan.schedule.length <= weeks);
    assert.ok(plan.chosen.reduce((sum, t) => sum + t.hours, 0) <= plan.capacity);
    const order = plan.chosen.map((t) => t.priority);
    assert.deepEqual(order, [...order].sort().reverse());
  }
  assert.equal(buildPlan(items, 1, 1).chosen.length, 0);
});

test('completing tasks raises the projected score and the export lists weeks', () => {
  const result = analyse(SAMPLE_RESUME, SAMPLE_JOB);
  const plan = buildPlan(result.items, 8, 15);
  assert.ok(projectedScore(result.items, plan.chosen.map((t) => t.id)) > result.score);
  assert.equal(projectedScore(result.items, []), result.score);
  assert.match(toMarkdown(result, plan), /## Week 1/);
});

test('starts a large required skill instead of replacing it with optional ones', () => {
  const plan = buildPlan(analyse(SAMPLE_RESUME, SAMPLE_JOB).items, 6, 12);
  const dsa = plan.chosen.find((t) => t.id === 'dsa');
  assert.ok(dsa.partial);
  assert.ok(plan.chosen.every((t) => t.priority === 'required'));
});

test('ignores skills that only appear inside links', () => {
  assert.equal(gatherEvidence('github.com/example').has('git'), false);
});

test('highlights only the matched skill and keeps the whole line', () => {
  const parts = highlightSkill('Built a Java and JavaScript app', SKILLS.find((s) => s.id === 'java'));
  assert.deepEqual(parts.filter(([, hit]) => hit).map(([t]) => t), ['Java']);
  assert.equal(parts.map(([t]) => t).join(''), 'Built a Java and JavaScript app');
});

test('every catalogue entry is complete and unique', () => {
  assert.equal(new Set(SKILLS.map((s) => s.id)).size, SKILLS.length);
  for (const s of SKILLS) {
    assert.ok(s.name && s.hours > 0 && s.topics && s.questions.length === 2, s.id);
    assert.ok(s.aliases.length + s.exact.length > 0, s.id);
  }
});

test('every sector sample gives a useful result', () => {
  for (const [name, sample] of Object.entries(SAMPLES)) {
    const result = analyse(sample.resume, sample.job);
    assert.ok(result.items.length >= 5, name);
    assert.ok(result.score > 0 && result.score < 100, name);
    assert.ok(result.items.some((i) => i.level === 'proven'), name);
    assert.ok(buildPlan(result.items, 6, 12).chosen.length > 0, name);
  }
});

test('works for skills the catalogue does not know', () => {
  const extra = customSkills('Soil testing, GIS mapping, soil testing, MS Excel');
  assert.deepEqual(extra.map((s) => s.name), ['soil testing', 'GIS mapping', 'Excel']);
  const result = analyse('Projects\nDid soil testing on 30 samples', 'Field assistant wanted', extra);
  const level = Object.fromEntries(result.items.map((i) => [i.skill.name, i.level]));
  assert.equal(level['soil testing'], 'proven');
  assert.equal(level['GIS mapping'], 'missing');
});

test('handles empty input', () => {
  assert.equal(analyse('', '').score, 0);
  assert.deepEqual(buildPlan([], 4, 10).schedule, []);
});

const pool = SAMPLE_RESUMES.map((text, i) => ({ number: i + 1, text, name: candidateName(text, 'x') }));
const reqs = parseJob(SAMPLE_OPENING).map((r) => ({ skill: r.skill, importance: r.priority === 'required' ? 'important' : 'bonus' }));
const options = { minScore: 40, seats: 2, mustBeUsed: false };

test('ranks candidates and fills only the available places', () => {
  const out = screen(pool, reqs, [], options);
  assert.equal(out[0].name, 'Asha Rao');
  assert.equal(out.filter((c) => c.status === 'shortlisted').length, 2);
  const eligible = out.filter((c) => c.status !== 'rejected').map((c) => c.score);
  assert.deepEqual(eligible, [...eligible].sort((a, b) => b - a));
});

test('must-have skills exclude candidates, with a reason', () => {
  const strict = reqs.map((r) => (r.skill.id === 'sql' ? { ...r, importance: 'must' } : r));
  const out = screen(pool, strict, [], { ...options, minScore: 0, seats: 10 });
  const john = out.find((c) => c.name === 'John Mathew');
  assert.equal(john.status, 'rejected');
  assert.match(john.reasons[0], /Missing must-have: SQL/);
  const vikram = screen(pool, strict, [], { ...options, minScore: 0, mustBeUsed: true }).find((c) => c.name === 'Vikram Shah');
  assert.match(vikram.reasons[0], /not shown in a project/);
});

test('candidates tied for the last place are all shortlisted', () => {
  const twins = [1, 2, 3].map((number) => ({ number, name: 'T', text: SAMPLE_RESUMES[0] }));
  assert.ok(screen(twins, reqs, [], { ...options, seats: 1 }).every((c) => c.status === 'shortlisted'));
});

test('hides identity and blocks spreadsheet formulas', () => {
  assert.equal(redact('Asha built it, mail asha@example.com or 98765 43210', 'Asha Rao'), '[hidden] built it, mail [hidden] or [hidden]');
  const csv = toCsv(screen(pool, reqs, [], options), () => '=HYPERLINK("x")');
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
});

test('summarises, searches and sorts the dashboard', () => {
  const results = screen(pool, reqs, [], options).map((c, i) => ({ ...c, rank: i + 1 }));
  const summary = summarise(results);
  assert.equal(summary.total, 5);
  assert.equal(summary.shortlisted, 2);
  assert.equal(summary.gap.name, 'Docker');
  assert.equal(summarise([]).gap, null);
  const label = (c) => c.name;
  const view = { status: 'all', query: '', key: 'name', direction: 1 };
  assert.equal(browse(results, view, label)[0].name, 'Asha Rao');
  assert.equal(browse(results, { ...view, direction: -1 }, label)[0].name, 'Vikram Shah');
  assert.deepEqual(browse(results, { ...view, query: 'docker' }, label).map(label), ['John Mathew']);
  assert.ok(browse(results, { ...view, status: 'rejected' }, label).every((c) => c.status === 'rejected'));
});
