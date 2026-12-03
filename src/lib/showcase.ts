export const SHOWCASE_BASE = '/explorar';
export const isShowcase = typeof window !== 'undefined' &&
  (window.location.pathname === SHOWCASE_BASE || window.location.pathname.startsWith(SHOWCASE_BASE + '/'));
