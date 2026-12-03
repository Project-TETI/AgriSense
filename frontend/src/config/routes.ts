/** Nama query param yang membawa lokasi terpilih ke halaman Periksa. */
export const PERIKSA_LOCATION_PARAM = 'lokasi';

/** Satu sumber alamat halaman aplikasi. */
export const routes = {
  home: '/',
  landing: '/landing',
  login: '/login',
  register: '/registrasi',
  forgotPassword: '/lupa-password',
  periksa: '/periksa',
  riwayat: '/riwayat',
  monitoring: '/peta-monitoring',
  /** Periksa dengan satu lokasi sudah terpilih. */
  periksaAtLocation: (locationId: string) =>
    `/periksa?${PERIKSA_LOCATION_PARAM}=${encodeURIComponent(locationId)}`,
  /** Detail satu pemeriksaan. */
  riwayatDetail: (id: string) => `/riwayat/${encodeURIComponent(id)}`,
  penyakit: '/penyakit',
  penyakitDetail: (plant: string, className: string) =>
    `/penyakit/${encodeURIComponent(plant)}/${encodeURIComponent(className)}`,
  help: '/bantuan',
} as const;
