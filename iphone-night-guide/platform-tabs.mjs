const tabList = document.querySelector('.platform-tabs');
const tabs = Array.from(tabList.querySelectorAll('.platform-tab'));
const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));

function selectPlatform(index) {
  tabs.forEach((tab, position) => {
    const selected = position === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[position].hidden = !selected;
  });
}

function openPlatform(index) {
  selectPlatform(index);
  const hash = tabs[index].hash;
  if (location.hash !== hash) history.pushState(null, '', hash);
}

function syncPlatformFromHash() {
  const index = tabs.findIndex((tab) => tab.hash === location.hash);
  if (index !== -1) selectPlatform(index);
  else if (!location.hash) selectPlatform(0);
}

tabList.setAttribute('role', 'tablist');
tabs.forEach((tab, index) => {
  const panel = panels[index];
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;

  tab.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    openPlatform(index);
  });

  tab.addEventListener('keydown', (event) => {
    let nextIndex;
    switch (event.key) {
      case 'ArrowLeft': nextIndex = (index - 1 + tabs.length) % tabs.length; break;
      case 'ArrowRight': nextIndex = (index + 1) % tabs.length; break;
      case 'Home': nextIndex = 0; break;
      case 'End': nextIndex = tabs.length - 1; break;
      case ' ': event.preventDefault(); openPlatform(index); return;
      default: return;
    }
    event.preventDefault();
    openPlatform(nextIndex);
    tabs[nextIndex].focus();
  });
});

selectPlatform(0);
syncPlatformFromHash();
window.addEventListener('hashchange', syncPlatformFromHash);
