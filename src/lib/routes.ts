import type { NavId } from '../components/Nav';

// Address for each sidebar screen. The web app is one page; the path only chooses which screen is open.
export const NAV_PATH: Record<NavId, string> = {
  home: '/',
  path: '/lernpfad',
  story: '/story',
  ach: '/erfolge',
  markets: '/maerkte',
  watch: '/merkliste',
  depot: '/depot',
  history: '/verlauf',
  profile: '/profil',
  settings: '/einstellungen',
};

export function navFromPath(pathname: string): NavId | null {
  const path = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  const hit = (Object.entries(NAV_PATH) as [NavId, string][]).find(([, value]) => value === path);
  return hit ? hit[0] : null;
}
