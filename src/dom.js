// Small DOM helpers. All user text goes through textContent, never innerHTML.
export const $ = (id) => document.getElementById(id);

export function el(tag, text, ...children) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}

let toastTimer;
export function toast(text) {
  $('toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2500);
}

/** Keyboard-accessible tabs. Returns a function that selects a tab by id. */
export function setupTabs() {
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = (id) => tabs.forEach((tab) => {
    const active = tab.id === id;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !active;
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab.id));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next.id);
      next.focus();
    });
  });
  select(tabs[0].id);
  return select;
}
