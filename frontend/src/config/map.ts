/** Satu sumber angka peta monitoring: pusat awal, zoom, dan batas pengambilan data. */

/** Pusat awal peta: wilayah DIY agar daratan langsung terlihat, bukan laut lepas. */
export const MAP_DEFAULT_CENTER: [number, number] = [-7.8014, 110.3649];
export const MAP_DEFAULT_ZOOM = 10;

/** Zoom saat peta diarahkan ke satu lokasi tertentu. */
export const MAP_FOCUS_ZOOM = 15;

/** Batas zoom saat peta merangkum semua penanda sekaligus. */
export const MAP_FIT_MAX_ZOOM = 17;

/** Ruang kosong saat merangkum penanda: sisi kiri dan atas, lalu sisi kanan dan bawah.
 *  Nilai bawah lebih besar agar penanda tidak tertutup legenda atau atribusi peta. */
export const MAP_FIT_PADDING_TOP_LEFT: [number, number] = [24, 72];
export const MAP_FIT_PADDING_BOTTOM_RIGHT: [number, number] = [24, 160];

/** Lebar layar minimum yang menampilkan legenda terbuka tanpa dilipat. */
export const MAP_LEGEND_EXPANDED_QUERY = '(min-width: 40rem)';

/** Zoom terbesar yang disediakan petak peta OpenStreetMap. */
export const MAP_TILE_MAX_ZOOM = 19;

/** Ukuran penanda peta dalam piksel; harus sama dengan kelas penanda di globals.css. */
export const MAP_MARKER_SIZE_PX = 40;

/** Jumlah lokasi terbanyak yang diambil dalam satu permintaan peta. */
export const MAP_POINT_LIMIT = 500;

/** Batas wilayah default kotak pemilih titik: sudut barat-daya lalu timur-laut DIY,
 *  dipakai dengan fitBounds agar seluruh wilayah terlihat di lebar kotak apa pun. */
export const MAP_PICKER_DEFAULT_BOUNDS: [[number, number], [number, number]] = [
  [-8.2, 110.0],
  [-7.55, 110.75],
];

/** Ruang kosong (piksel) saat merangkum wilayah default di kotak pemilih titik. */
export const MAP_PICKER_FIT_PADDING_PX = 12;

/** Zoom saat kotak pemilih titik diarahkan ke titik yang sudah dipilih. */
export const MAP_PICKER_POINT_ZOOM = 15;

/** Batas zoom kotak pemilih titik: cukup lebar untuk satu wilayah, tidak sampai peta dunia. */
export const MAP_PICKER_MIN_ZOOM = 8;
export const MAP_PICKER_MAX_ZOOM = MAP_TILE_MAX_ZOOM;
