const menuItems = document.querySelectorAll('.menu-item');
const contents = document.querySelectorAll('.terminal-content');
const modal = document.getElementById('briefing-modal');
const launchButton = document.getElementById('launch-briefing');
const closeTargets = document.querySelectorAll('[data-close-modal]');
const bootOverlay = document.getElementById('boot-overlay');
const bootConnectButton = document.getElementById('boot-connect');

function launchBootSequence() {
  bootConnectButton?.setAttribute('disabled', 'true');
  bootOverlay?.classList.add('boot-started');

  setTimeout(() => {
    document.body.classList.add('boot-complete');
    bootOverlay?.classList.add('is-fading');
  }, 3200);

  setTimeout(() => {
    bootOverlay?.remove();
  }, 4200);
}

bootConnectButton?.addEventListener('click', launchBootSequence);

menuItems.forEach((item) => {
  item.addEventListener('click', () => {
    const target = item.dataset.target;

    menuItems.forEach((button) => button.classList.remove('active'));
    contents.forEach((content) => content.classList.remove('active'));

    item.classList.add('active');
    document.querySelector(`[data-content="${target}"]`)?.classList.add('active');
  });
});

function openModal() {
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

launchButton.addEventListener('click', openModal);
closeTargets.forEach((target) => target.addEventListener('click', closeModal));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modal.classList.contains('open')) {
    closeModal();
  }
});
