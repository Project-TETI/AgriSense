/** Satu-satunya sumber teks UI. Jangan tulis teks di JSX. */
export const copy = {
  app: {
    name: 'AgriSense',
    tagline: 'Pemeriksa daun tanaman',
    skipToContent: 'Lompat ke isi utama',
  },
  greeting: {
    morning: 'Selamat pagi',
    afternoon: 'Selamat siang',
    evening: 'Selamat sore',
    night: 'Selamat malam',
  },
  weather: {
    label: 'Kondisi lahan hari ini',
    clear: 'Cerah',
    cloudy: 'Berawan',
    rain: 'Hujan',
    humidity: 'Kelembapan',
  },
  hero: {
    title: 'Periksa daun tanaman',
    subtitle: 'Foto daun, ketahui penyakitnya dalam hitungan detik.',
  },
  actions: {
    primary: 'Periksa Daun',
    retry: 'Coba lagi',
    seeAllHistory: 'Lihat semua',
    seeAllDiseases: 'Lihat semua',
    seeSolution: 'Lihat solusi',
    notifications: 'Pemberitahuan',
    profileMenu: 'Menu akun',
    logout: 'Keluar',
    loggingOut: 'Sedang keluar…',
  },
  stats: {
    heading: 'Ringkasan',
    /** {percent} diisi angka berformat id-ID. */
    healthyShare: '{percent} daun dinyatakan sehat',
    total: 'Total pemeriksaan',
    healthy: 'Daun sehat',
    needsAction: 'Perlu ditangani',
  },
  chart: {
    heading: 'Aktivitas 7 hari terakhir',
    unit: 'pemeriksaan',
    today: 'Hari ini',
    days: { mon: 'Sen', tue: 'Sel', wed: 'Rab', thu: 'Kam', fri: 'Jum', sat: 'Sab', sun: 'Min' },
  },
  history: {
    heading: 'Riwayat pemeriksaan',
    confidence: 'Tingkat yakin',
    emptyTitle: 'Belum ada pemeriksaan',
    emptyBody: 'Periksa daun pertamamu.',
    openDetail: 'Buka hasil pemeriksaan',
  },
  diseases: {
    heading: 'Edukasi penyakit tanaman',
  },
  status: {
    healthy: 'Sehat',
    uncertain: 'Kurang yakin',
    sick: 'Sakit',
    rejected: 'Foto tidak terbaca',
  },
  severity: {
    NONE: 'Tidak ada gejala',
    LOW: 'Gejala ringan',
    MEDIUM: 'Gejala sedang',
    HIGH: 'Gejala berat',
  },
  states: {
    loading: 'Sedang memuat',
    errorTitle: 'Data belum bisa ditampilkan',
    errorBody: 'Sambungan internet mungkin sedang lemah.',
    logoutError: 'Gagal keluar. Coba lagi.',
    offline: 'Anda sedang offline. Hasil baru akan dikirim saat internet kembali.',
  },
  periksa: {
    title: 'Periksa Daun',
    subtitle: 'Foto satu daun, hasilnya keluar dalam beberapa detik.',
    steps: {
      photo: { label: 'Foto', hint: 'Pilih foto daun' },
      check: { label: 'Periksa', hint: 'Daun diperiksa' },
      result: { label: 'Hasil', hint: 'Lihat hasil' },
    },
    dropzone: {
      title: 'Foto daun tanaman Anda',
      body: 'Dekatkan HP ke satu daun, lalu foto.',
      pick: 'Pilih Foto',
      capture: 'Ambil Foto',
      /** {max} diisi batas ukuran dari config/upload.ts. */
      hint: 'JPG, JPEG, atau PNG • maksimal {max} MB',
    },
    errors: {
      format: 'Format foto tidak didukung. Gunakan JPG, JPEG, atau PNG.',
      size: 'Ukuran foto terlalu besar. Maksimal {max} MB.',
    },
    tips: {
      heading: 'Cara foto yang baik',
      items: {
        light: { title: 'Cahaya cukup', body: 'Foto di tempat terang, hindari bayangan.' },
        focus: { title: 'Fokus tajam', body: 'Pegang HP stabil sampai daun terlihat jelas.' },
        single: { title: 'Satu daun', body: 'Dekatkan ke satu daun dengan latar polos.' },
      },
    },
    samples: {
      heading: 'Contoh foto',
      items: {
        good: { title: 'Contoh baik', body: 'Dekat dan tajam', alt: 'Foto daun dari dekat dan tajam' },
        poor: { title: 'Kurang baik', body: 'Jauh dan buram', alt: 'Foto tanaman dari jauh dan buram' },
      },
    },
    preview: {
      heading: 'Foto sudah benar?',
      confirm: 'Lanjutkan',
      change: 'Ganti Foto',
      alt: 'Pratinjau foto daun yang Anda pilih',
    },
  },
  nav: {
    home: 'Beranda',
    inspect: 'Periksa',
    history: 'Riwayat',
    diseases: 'Info Penyakit',
    settings: 'Pengaturan',
    help: 'Bantuan',
    open: 'Buka menu',
    close: 'Tutup menu',
    primary: 'Menu utama',
    mobile: 'Menu bawah',
  },
} as const;

export function fillCopy(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
