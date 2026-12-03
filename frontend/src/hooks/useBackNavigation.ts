'use client';

import { useCallback, useEffect, type MouseEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';

/**
 * Tumpukan alamat halaman aplikasi yang sudah dibuka di tab ini sejak dokumen dimuat.
 * window.history.length tidak dipakai karena ikut menghitung halaman di luar aplikasi,
 * jadi tombol kembali hanya memanggil router.back() bila tumpukan ini berisi lebih dari
 * satu halaman, yaitu saat halaman sebelumnya pasti milik aplikasi.
 */
const visitedPaths: string[] = [];

/** Perubahan alamat berikutnya berasal dari tombol maju/mundur peramban, bukan tautan. */
let historyTraversal = false;

/** Catat satu perpindahan: mundur mengurangi tumpukan, perpindahan lain menambahnya. */
function recordPath(pathname: string): void {
  const traversal = historyTraversal;
  historyTraversal = false;
  if (traversal && visitedPaths[visitedPaths.length - 2] === pathname) {
    visitedPaths.pop();
    return;
  }
  visitedPaths.push(pathname);
}

/** Apakah halaman sebelumnya di tab ini masih berada di dalam aplikasi. */
export function hasInAppHistory(): boolean {
  return visitedPaths.length > 1;
}

/**
 * Pengendali tombol kembali: pakai riwayat dalam aplikasi bila ada, dan bila tidak ada
 * biarkan tautan membuka rute fallback halaman itu. Tautannya tetap <Link href=…> supaya
 * tetap bisa dibuka lewat papan ketik dan tanpa JavaScript.
 */
export function useBackNavigation(): (event: MouseEvent<HTMLAnchorElement>) => void {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const markTraversal = () => {
      historyTraversal = true;
    };
    window.addEventListener('popstate', markTraversal);
    return () => window.removeEventListener('popstate', markTraversal);
  }, []);

  useEffect(() => {
    if (visitedPaths[visitedPaths.length - 1] === pathname) return;
    recordPath(pathname);
  }, [pathname]);

  return useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!hasInAppHistory()) return;
      event.preventDefault();
      router.back();
    },
    [router],
  );
}
