// "Pause animations" toggle (05-spec §2.10, 06-design §5.9). Sets html[data-motion="off"]
// and remembers the choice in localStorage (not a cookie). The button stays hidden without JS.

const KEY = 'motion';
const root = document.documentElement;
const button = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');

const read = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const write = (value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
  } catch {
    /* storage blocked: the toggle still works for this page view */
  }
};

const render = () => {
  if (!button) return;
  const off = root.dataset.motion === 'off';
  const label = button.querySelector('[data-motion-label]');
  if (label) label.textContent = (off ? button.dataset.labelOn : button.dataset.labelOff) ?? '';
};

if (read() === 'off') root.dataset.motion = 'off';

if (button) {
  button.hidden = false;
  render();
  button.addEventListener('click', () => {
    if (root.dataset.motion === 'off') {
      delete root.dataset.motion;
      write(null);
    } else {
      root.dataset.motion = 'off';
      write('off');
    }
    render();
  });
}
