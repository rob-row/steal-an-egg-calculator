(() => {
  const header = document.querySelector('.egg-header');
  const toggle = header.querySelector('.egg-toggle');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const close = () => toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(!isOpen())));
  document.addEventListener('click', event => {
    if (isOpen() && !toggle.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (isOpen() && !header.contains(event.target)) close();
  });
  header.addEventListener('keydown', event => {
    if (isOpen() && event.key === 'Escape') {
      close();
      toggle.focus();
    }
  });
  window.addEventListener('pageshow', close);
  header.dataset.ready = '';
})();
