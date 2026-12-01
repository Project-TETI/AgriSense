/** Satu sumber alamat halaman aplikasi. */
export const routes = {
  home: '/',
  login: '/login',
  periksa: '/periksa',
  riwayat: '/riwayat',
  /** Detail satu pemeriksaan. Halaman dibuat menyusul. */
  riwayatDetail: (id: string) => `/riwayat/${encodeURIComponent(id)}`,
  penyakit: '/penyakit',
  penyakitDetail: (plant: string, className: string) =>
    `/penyakit/${encodeURIComponent(plant)}/${encodeURIComponent(className)}`,
} as const;
