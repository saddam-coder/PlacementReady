// One interview question at a time, with a count of those you can answer.
import { $ } from './dom.js';

let questions = [];
let index = 0;
const known = new Set();

function show() {
  const { skill, text } = questions[index];
  $('practice-skill').textContent = skill;
  $('practice-question').textContent = text;
  $('practice-count').textContent = `Question ${index + 1} of ${questions.length}. You can answer ${known.size}. Say your answer aloud before moving on.`;
  $('confident').setAttribute('aria-pressed', String(known.has(index)));
}

function move(step) {
  index = (index + step + questions.length) % questions.length;
  show();
}

$('prev').addEventListener('click', () => move(-1));
$('forward').addEventListener('click', () => move(1));
$('confident').addEventListener('click', () => {
  if (!known.delete(index)) known.add(index);
  show();
});

export function setQuestions(items) {
  questions = items.flatMap((i) => i.skill.questions.map((text) => ({ skill: i.skill.name, text })));
  index = 0;
  known.clear();
  show();
}
