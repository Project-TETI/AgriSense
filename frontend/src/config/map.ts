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
