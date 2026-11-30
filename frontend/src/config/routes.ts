/** Satu sumber alamat halaman aplikasi. */
export const routes = {
  home: '/',
  login: '/login',
  periksa: '/periksa',
  riwayat: '/riwayat',
  /** Detail satu pemeriksaan. Halaman dibuat menyusul. */
  riwayatDetail: (id: string) => `/riwayat/${encodeURIComponent(id)}`,
} as const;
