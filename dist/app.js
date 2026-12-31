const versions = [
  { image: 'v1', alt: 'V1 charging interface with Send Now as a departure option', label: 'V1 / Initial design', title: 'The easiest choice was the riskiest one.', description: 'Send Now appeared first, and many controls competed for attention. For a contractor powering tools, an immediate departure could interrupt the crew.', source: 'Evidence: usability sessions + design critique', change: 'I needed a clearer primary action and a more deliberate moment of commitment.' },
  { image: 'v2', alt: 'V2 charging interface with departure-time chips and one gold primary button', label: 'V2 / Clearer hierarchy', title: 'A better button didn’t resolve the departure model.', description: 'I replaced Send Now with departure-time chips, emphasized one gold action, and simplified the return location. GM feedback prompted the shift from “now” to “soon.”', source: 'Input: GM feedback + V1 observations', change: 'A countdown could still send the truck away without someone checking. I reconsidered when the system should be allowed to act.' },
  { image: 'truck-final', alt: 'Final truck screen showing scheduled departure and a single Schedule Super Charge action', label: 'V3 / Final proposal', title: 'Make a plan here. Authorize it from the phone.', description: 'I removed countdown departures, sequenced the decisions, and moved authorization to mobile. The driver can plan charging without treating the schedule as permission to leave.', source: 'Design rationale / final concept', change: 'The final proposal combines progressive disclosure with a separate mobile commitment. Its usability and effect on trust still need validation.' }
];

function connectTabs(selector, onSelect) {
  const buttons = [...document.querySelectorAll(selector)];
  function select(button, moveFocus = false) {
    buttons.forEach(candidate => {
      const selected = candidate === button;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
    });
    onSelect(button);
    if (moveFocus) button.focus();
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(button));
    button.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault();
      select(buttons[next], true);
    });
  });
}

connectTabs('[data-version]', button => {
  const version = versions[Number(button.dataset.version)];
  const panel = document.getElementById('version-panel');
  const image = document.getElementById('version-image');
  image.src = `assets/${version.image}.png`;
  image.alt = version.alt;
  panel.setAttribute('aria-labelledby', button.id);
  panel.querySelector('[data-zoom]').dataset.zoom = image.getAttribute('src');
  for (const field of ['label', 'title', 'description', 'source', 'change']) document.getElementById(`version-${field}`).textContent = version[field];
});

const dialog = document.getElementById('image-dialog');
if (dialog) {
  const dialogImage = document.getElementById('dialog-image');
  document.querySelectorAll('[data-zoom]').forEach(button => {
    button.addEventListener('click', () => {
      const source = button.querySelector('img');
      dialogImage.src = button.dataset.zoom;
      dialogImage.alt = source.alt;
      document.getElementById('dialog-caption').textContent = source.alt;
      dialog.showModal();
      document.body.classList.add('dialog-open');
    });
  });
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => document.body.classList.remove('dialog-open'));
}

const progress = document.querySelector('.reading-progress');
if (progress) {
  const sections = [...document.querySelectorAll('.case-section[id]')];
  const links = [...document.querySelectorAll('.case-nav a')];
  let pending = false;
  function updateReadingPosition() {
    const available = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${available > 0 ? Math.min(100, window.scrollY / available * 100) : 0}%`;
    let current = '';
    sections.forEach(section => { if (section.getBoundingClientRect().top < 190) current = section.id; });
    links.forEach(link => {
      const active = link.hash === `#${current}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    pending = false;
  }
  window.addEventListener('scroll', () => {
    if (!pending) { pending = true; requestAnimationFrame(updateReadingPosition); }
  }, { passive: true });
  window.addEventListener('resize', updateReadingPosition);
  window.addEventListener('load', updateReadingPosition);
  updateReadingPosition();
}
