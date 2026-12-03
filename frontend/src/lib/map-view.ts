import {
  MAP_PICKER_DEFAULT_BOUNDS,
  MAP_PICKER_FIT_PADDING_PX,
  MAP_PICKER_POINT_ZOOM,
} from '@/config/map';

/** Tampilan kotak pemilih titik, dihitung sebagai data biasa tanpa menyentuh Leaflet. */
export type PickerView =
  | { kind: 'bounds'; bounds: [[number, number], [number, number]]; paddingPx: number }
  | { kind: 'point'; center: [number, number]; zoom: number };

/** Belum ada titik: rangkum wilayah default. Sudah ada titik: pusatkan ke titik itu. */
export function pickerView(point: [number, number] | null): PickerView {
  if (point) return { kind: 'point', center: point, zoom: MAP_PICKER_POINT_ZOOM };
  return {
    kind: 'bounds',
    bounds: MAP_PICKER_DEFAULT_BOUNDS,
    paddingPx: MAP_PICKER_FIT_PADDING_PX,
  };
}

/** Zoom saat menyorot titik terpilih: jangan memperkecil zoom yang sudah dipakai pengguna. */
export function pickerPointZoom(currentZoom: number): number {
  return Math.max(currentZoom, MAP_PICKER_POINT_ZOOM);
}
