import { Home, Camera, Clock, BookOpen, Settings, HelpCircle, type LucideIcon } from 'lucide-react';
import { copy } from '@/lib/copy/id';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Aksi utama: ditonjolkan di tengah menu bawah. */
  isPrimary?: boolean;
}

export const mainNav: NavItem[] = [
  { id: 'home', label: copy.nav.home, href: '/', icon: Home },
  { id: 'inspect', label: copy.nav.inspect, href: '/periksa', icon: Camera, isPrimary: true },
  { id: 'history', label: copy.nav.history, href: '/riwayat', icon: Clock },
  { id: 'diseases', label: copy.nav.diseases, href: '/penyakit', icon: BookOpen },
];

export const accountNav: NavItem[] = [
  { id: 'settings', label: copy.nav.settings, href: '/pengaturan', icon: Settings },
  { id: 'help', label: copy.nav.help, href: '/bantuan', icon: HelpCircle },
];
