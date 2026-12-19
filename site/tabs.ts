import { getElement } from '../src/ui/elements';
import './decorate';

// Shows one part of the page at a time. The address says which one, so that other pages can link to it. Without this
// script, all parts are below each other and the tabs are ordinary links to them.

const tabs = [...getElement('tabs').querySelectorAll<HTMLAnchorElement>('a')];

tabs[0].parentElement?.setAttribute('role', 'tablist');

function getPanel(tab: HTMLAnchorElement): HTMLElement {
  return getElement(tab.hash.slice(1));
}

function showTab(shownTab: HTMLAnchorElement): void {
  for (const tab of tabs) {
    const isShown = tab === shownTab;
    tab.setAttribute('aria-selected', String(isShown));
    tab.tabIndex = isShown ? 0 : -1;
    getPanel(tab).hidden = !isShown;
  }
}

/** Shows the part that the address asks for, or the first one. */
function showAddressedTab(): void {
  showTab(tabs.find(({ hash }) => hash === location.hash) ?? tabs[0]);
}

function openTab(tab: HTMLAnchorElement): void {
  // Going to the address itself would also scroll the tabs out of view.
  history.replaceState(null, '', tab.hash);
  showTab(tab);
}

tabs.forEach((tab, i) => {
  const panel = getPanel(tab);
  tab.id = `${panel.id}Tab`;
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);

  tab.onclick = (event) => {
    event.preventDefault();
    openTab(tab);
  };

  tab.onkeydown = ({ key }) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[key];

    if (step) {
      const nextTab = tabs[(i + step + tabs.length) % tabs.length];
      openTab(nextTab);
      nextTab.focus();
    }
  };
});

// The links at the bottom of this page lead to its own tabs.
addEventListener('hashchange', () => {
  showAddressedTab();
  getElement('tabs').scrollIntoView({ block: 'center' });
});

showAddressedTab();
