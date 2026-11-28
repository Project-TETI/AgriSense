export const SIDEBAR_STORAGE_KEY = 'agrisense:sidebar';

/** Dijalankan sebelum paint agar tidak ada kedip saat hydration. */
export const SIDEBAR_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('${SIDEBAR_STORAGE_KEY}');if(s!=='open'&&s!=='closed'){s=window.innerWidth>=1280?'open':'closed';}document.documentElement.dataset.sidebar=s;}catch(e){document.documentElement.dataset.sidebar='open';}})();`;

export function readSidebarState(): boolean {
  return document.documentElement.dataset.sidebar === 'open';
}

export function writeSidebarState(isOpen: boolean): void {
  const value = isOpen ? 'open' : 'closed';
  document.documentElement.dataset.sidebar = value;
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, value);
  } catch {
    // Mode privat atau storage diblokir: cukup pakai keadaan saat ini.
  }
}
