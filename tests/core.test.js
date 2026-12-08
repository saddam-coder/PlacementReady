import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, checkResume, findSkills, highlightSkill, gatherEvidence, parseJob } from '../src/analyzer.js';
import { buildPlan, projectedScore, toMarkdown } from '../src/planner.js';
import { SAMPLE_RESUME, SAMPLE_JOB } from '../src/sample.js';

const ids = (line) => findSkills(line).map((s) => s.id);

test('matches whole skill names only', () => {
  assert.deepEqual(ids('JavaScript'), ['javascript']);
  assert.deepEqual(ids('C++'), ['cpp']);
  assert.deepEqual(ids('C, Java'), ['java', 'c']);
  assert.deepEqual(ids('We excel and react quickly to the rest'), []);
  assert.deepEqual(ids('digital marketing'), []);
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
  const parts = highlightSkill('Built a Java and JavaScript app', 'java');
  assert.deepEqual(parts.filter(([, hit]) => hit).map(([t]) => t), ['Java']);
  assert.equal(parts.map(([t]) => t).join(''), 'Built a Java and JavaScript app');
});

test('handles empty input', () => {
  assert.equal(analyse('', '').score, 0);
  assert.deepEqual(buildPlan([], 4, 10).schedule, []);
});
