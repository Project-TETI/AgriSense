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
  dashboard: {
    unauthorized: {
      summary: {
        title: 'Masuk untuk melihat ringkasan',
        body: 'Masuk untuk melihat jumlah dan hasil pemeriksaan daun Anda.',
        action: 'Masuk',
      },
      history: {
        title: 'Lihat riwayat pemeriksaan',
        body: 'Masuk untuk melihat kembali hasil pemeriksaan daun yang pernah Anda lakukan.',
        action: 'Masuk',
      },
    },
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
  penyakit: {
    title: 'Info Penyakit',
    subtitle: 'Kenali penyakit daun tomat, gejala, dan cara menanganinya.',
    searchPlaceholder: 'Cari penyakit, misalnya hawar daun…',
    searchLabel: 'Cari penyakit',
    categoryLabel: 'Penyebab',
    categoryAll: 'Semua',
    categoryJamur: 'Jamur',
    categoryBakteri: 'Bakteri',
    categoryVirus: 'Virus',
    categoryHama: 'Hama',
    /** {count} diisi jumlah penyakit. */
    resultCount: '{count} penyakit',
    reset: 'Reset',
    banner: 'Bukan pengganti ahli',
    bannerBody: 'Info ini bantuan awal. Untuk kasus parah, tanyakan ke penyuluh pertanian setempat.',
    viewDetail: 'Lihat Detail',
    ctaTitle: 'Daun tanamanmu bermasalah?',
    ctaBody: 'Ambil foto daun sekarang untuk mengetahui penyakit dan solusi penanganannya secara cepat.',
    ctaAction: 'Periksa Daun Sekarang',
    backToList: 'Kembali ke Info Penyakit',
    sectionSymptoms: 'Gejala',
    sectionCause: 'Penyebab',
    sectionRecommendation: 'Cara Penanganan',
    emptyTitle: 'Penyakit tidak ditemukan',
    emptyBody: 'Coba kata lain atau reset filter.',
    emptyAction: 'Lihat semua',
    notFoundTitle: 'Penyakit tidak ditemukan',
    notFoundBody: 'Data yang Anda cari tidak tersedia.',
    notFoundAction: 'Kembali ke Info Penyakit',
    errorTitle: 'Data penyakit belum bisa dimuat',
    errorBody: 'Ini bukan kesalahan Anda. Coba lagi sebentar.',
    errorAction: 'Coba Lagi',
    fallbackAlt: 'Ilustrasi daun',
  },
  status: {
    healthy: 'Sehat',
    uncertain: 'Belum pasti',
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
  riwayat: {
    title: 'Riwayat Pemeriksaan',
    subtitle: 'Semua daun yang sudah Anda periksa tersimpan di sini.',
    filterLabel: 'Saring menurut status',
    filters: {
      all: 'Semua',
      sick: 'Sakit',
      healthy: 'Sehat',
      uncertain: 'Belum pasti',
    },
    sortLabel: 'Urutkan',
    sort: {
      newest: 'Terbaru',
      oldest: 'Terlama',
    },
    groups: {
      today: 'Hari ini',
      yesterday: 'Kemarin',
      week: 'Minggu ini',
    },
    /** {percent} diisi persen berformat id-ID. */
    confidence: 'Yakin {percent}',
    timeLabel: 'Waktu pemeriksaan',
    openDetail: 'Buka hasil pemeriksaan',
    /** {plant} diisi nama tanaman. */
    photoAlt: 'Foto daun {plant}',
    more: 'Tampilkan lebih banyak',
    /** {shown} dan {total} diisi angka berformat id-ID. */
    shown: 'Menampilkan {shown} dari {total}',
    empty: {
      title: 'Belum ada riwayat',
      body: 'Hasil pemeriksaan daun Anda akan tersimpan di sini.',
      action: 'Periksa Daun',
    },
    noResults: {
      title: 'Belum ada pemeriksaan dengan status ini.',
      action: 'Lihat Semua',
    },
    error: {
      title: 'Riwayat belum bisa dimuat',
      body: 'Ini bukan kesalahan Anda. Coba lagi sebentar.',
      action: 'Coba Lagi',
    },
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
    checking: {
      title: 'Sedang memeriksa daun…',
      hint: 'Biasanya kurang dari 5 detik',
      cancel: 'Batal',
    },
    result: {
      title: 'Hasil Pemeriksaan',
      subtitle: 'Daun Anda sudah diperiksa.',
      plantLabel: 'Tanaman',
      diseaseLabel: 'Penyakit',
      saved: 'Tersimpan otomatis di Riwayat',
      again: 'Periksa Lagi',
      history: 'Lihat Riwayat',
    },
    outcome: {
      diseased: 'Daun sakit',
      healthy: 'Daun sehat',
      healthyBody: 'Tidak ditemukan tanda penyakit',
      uncertain: 'Belum pasti',
      uncertainBody: 'Hasil belum meyakinkan. Coba foto ulang dengan cahaya lebih terang atau dari sudut lain.',
      uncertainRetry: 'Coba Lagi',
    },
    info: {
      about: 'Tentang penyakit ini',
      cause: 'Penyebab',
      symptoms: 'Gejala',
      actions: 'Yang perlu dilakukan',
    },
    uncertainTips: {
      light: { title: 'Cari tempat lebih terang', body: 'Gunakan cahaya matahari pagi dan hindari bayangan tubuh.' },
      focus: { title: 'Dekatkan dan fokuskan', body: 'Pastikan urat daun terlihat tajam dan tidak goyang.' },
      angle: { title: 'Foto satu daun dari sudut lain', body: 'Arahkan kamera tegak lurus ke permukaan atas daun.' },
    },
    failures: {
      retry: 'Coba Lagi',
      offlineBanner: 'Tidak ada koneksi internet',
      photoAlt: 'Foto yang dipilih',
      blurry: {
        title: 'Gambar terlalu buram',
        body: 'Foto kurang tajam sehingga belum bisa diperiksa. Pegang HP dengan stabil dan dekatkan ke daun.',
        note: 'Foto ini tidak disimpan di Riwayat.',
      },
      notLeaf: {
        title: 'Gambar tidak dikenali sebagai daun tanaman',
        body: 'AgriSense memeriksa daun padi, cabai, dan tomat. Foto satu daun dari dekat.',
      },
      network: {
        title: 'Koneksi terputus, coba lagi',
        body: 'Foto belum terkirim. Pastikan sinyal atau internet aktif, lalu coba lagi.',
      },
      service: {
        title: 'Layanan sedang mengalami gangguan. Coba beberapa saat lagi.',
        body: 'Ini bukan kesalahan Anda.',
      },
      unauthorized: {
        title: 'Silakan masuk dulu',
        body: 'Masuk ke akun Anda untuk memeriksa daun.',
        action: 'Masuk',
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
    menu: 'Menu',
    open: 'Buka menu',
    close: 'Tutup menu',
    primary: 'Menu utama',
    mobile: 'Menu bawah',
  },
} as const;

export function fillCopy(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
