import { LEVEL, scoreOf } from './analyzer.js';

const PRACTICE_SHARE = 0.15; // time kept free for mock interviews
const MIN_START_HOURS = 6; // shortest useful start on a skill too big to finish

function toTask(item) {
  const learning = item.level === 'missing';
  const { name, hours, topics } = item.skill;
  return {
    id: item.skill.id,
    name,
    topics,
    priority: item.priority,
    // Revising a skill you already list takes less time than learning it.
    hours: learning ? hours : Math.ceil(hours * 0.4),
    gain: item.weight * (LEVEL.applied - LEVEL[item.level]),
    action: learning
      ? `Learn ${topics}. Then use it in a project or practical task.`
      : `Revise ${topics}. Then show it in a project on your resume.`,
  };
}

/**
 * Chooses the gaps that fit the available time (required skills first, then best
 * score gain per hour) and spreads them across the weeks.
 */
export function buildPlan(items, weeks, hoursPerWeek) {
  const capacity = Math.floor(weeks * hoursPerWeek * (1 - PRACTICE_SHARE));
  const candidates = items
    .filter((i) => i.level === 'missing' || i.level === 'listed')
    .map(toTask)
    .sort((a, b) =>
      (a.priority === 'required' ? 0 : 1) - (b.priority === 'required' ? 0 : 1) ||
      b.gain / b.hours - a.gain / a.hours);

  const chosen = [];
  const deferred = [];
  let used = 0;
  for (const task of candidates) {
    const left = capacity - used;
    if (task.hours <= left) {
      chosen.push(task);
      used += task.hours;
    } else if (task.priority === 'required' && left >= MIN_START_HOURS) {
      // Never drop a required skill for an optional one: start it with the time left.
      chosen.push({ ...task, hours: left, partial: true, action: `Start with the basics of ${task.topics}.` });
      used = capacity;
    } else deferred.push(task);
  }

  const schedule = [];
  const perWeek = capacity / weeks;
  let week = 0;
  let free = perWeek;
  for (const task of chosen) {
    let left = task.hours;
    while (left > 0.01) {
      if (free <= 0.01) { week += 1; free = perWeek; }
      const spent = Math.min(left, free);
      (schedule[week] ??= []).push({ id: task.id, hours: Math.round(spent * 10) / 10 });
      left -= spent;
      free -= spent;
    }
  }
  return { chosen, deferred, schedule, capacity, practiceHours: Math.round(weeks * hoursPerWeek - capacity) };
}

/** Score if every skill in `doneIds` were demonstrated in a project on the resume. */
export function projectedScore(items, doneIds) {
  const done = new Set(doneIds);
  return scoreOf(items.map((i) =>
    done.has(i.skill.id) && LEVEL[i.level] < LEVEL.applied ? { ...i, level: 'applied' } : i));
}

export function toMarkdown(result, plan) {
  const byId = new Map(plan.chosen.map((t) => [t.id, t]));
  const out = [`# Placement plan`, ``, `Readiness: ${result.score}/100 (${result.verdict})`, ``];
  plan.schedule.forEach((slots, i) => {
    out.push(`## Week ${i + 1}`);
    for (const s of slots) out.push(`- [ ] ${byId.get(s.id).name} (${s.hours} h): ${byId.get(s.id).action}`);
    out.push('');
  });
  if (plan.deferred.length) out.push(`Not enough time for: ${plan.deferred.map((t) => t.name).join(', ')}`, '');
  out.push(`Keep ${plan.practiceHours} h for mock interviews.`);
  return out.join('\n');
}
