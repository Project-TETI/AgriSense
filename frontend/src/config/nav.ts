import { Home, Camera, Clock, MapPinned, BookOpen, HelpCircle, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';
import { routes } from '@/config/routes';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  isPrimary?: boolean;
}

export const mainNav: NavItem[] = [
  { id: 'home', label: copy.nav.home, href: routes.home, icon: Home },
  { id: 'inspect', label: copy.nav.inspect, href: routes.periksa, icon: Camera, isPrimary: true },
  { id: 'history', label: copy.nav.history, href: routes.riwayat, icon: Clock },
  { id: 'monitoring', label: copy.nav.monitoring, href: routes.monitoring, icon: MapPinned },
  { id: 'diseases', label: copy.nav.diseases, href: routes.penyakit, icon: BookOpen },
];

export const accountNav: NavItem[] = [
  { id: 'help', label: copy.nav.help, href: routes.help, icon: HelpCircle },
];