/** Satu sumber alamat halaman aplikasi. */
export const routes = {
  home: '/',
  login: '/login',
  register: '/registrasi',
  periksa: '/periksa',
  riwayat: '/riwayat',
  monitoring: '/peta-monitoring',
  /** Detail satu pemeriksaan. */
  riwayatDetail: (id: string) => `/riwayat/${encodeURIComponent(id)}`,
  penyakit: '/penyakit',
  penyakitDetail: (plant: string, className: string) =>
    `/penyakit/${encodeURIComponent(plant)}/${encodeURIComponent(className)}`,
} as const;
