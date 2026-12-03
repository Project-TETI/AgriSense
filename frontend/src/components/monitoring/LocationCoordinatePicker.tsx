'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import L from 'leaflet';
import {
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_ZOOM,
  MAP_PICKER_MAX_ZOOM,
  MAP_PICKER_MIN_ZOOM,
  MAP_TILE_MAX_ZOOM,
} from '@/config/map';
import { copy } from '@/lib/copy/id';
import { pickerPointZoom, pickerView } from '@/lib/map-view';

interface LocationCoordinatePickerProps {
  point: [number, number] | null;
  onChange: (point: [number, number]) => void;
}

function locationIcon(): L.DivIcon {
  return L.divIcon({
    className: 'monitoring-marker-icon',
    html: '<span class="location-pick-marker" aria-hidden="true"></span>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

export function LocationCoordinatePicker({ point, onChange }: LocationCoordinatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const choosePointRef = useRef<(point: [number, number]) => void>(() => undefined);
  const pointRef = useRef(point);
  /** Pengguna sudah menggeser atau mengubah zoom: tampilan awal berhenti dihitung ulang. */
  const userMovedRef = useRef(false);
  /** Perubahan tampilan yang datang dari kode sendiri, bukan dari pengguna. */
  const applyingViewRef = useRef(false);
  const [geoState, setGeoState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [geoMessage, setGeoMessage] = useState('');

  useEffect(() => {
    pointRef.current = point;
  }, [point]);

  const clearGeolocationWatch = useCallback(() => {
    if (watchIdRef.current === null || typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.clearWatch(watchIdRef.current);
    watchIdRef.current = null;
  }, []);

  const choosePoint = useCallback(
    (latitude: number, longitude: number) => {
      clearGeolocationWatch();
      setGeoState('idle');
      setGeoMessage('');
      onChange([latitude, longitude]);
    },
    [clearGeolocationWatch, onChange],
  );

  useEffect(() => {
    choosePointRef.current = (nextPoint) => choosePoint(nextPoint[0], nextPoint[1]);
  }, [choosePoint]);

  /** Tampilan otomatis: rangkum wilayah default, atau pusatkan ke titik yang sudah dipilih. */
  const applyAutoView = useCallback(() => {
    const map = mapRef.current;
    if (!map || userMovedRef.current) return;
    const view = pickerView(pointRef.current);
    applyingViewRef.current = true;
    if (view.kind === 'point') {
      map.setView(view.center, view.zoom, { animate: false });
    } else {
      map.fitBounds(L.latLngBounds(view.bounds), {
        padding: [view.paddingPx, view.paddingPx],
        animate: false,
      });
    }
    applyingViewRef.current = false;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: true,
      minZoom: MAP_PICKER_MIN_ZOOM,
      maxZoom: MAP_PICKER_MAX_ZOOM,
    }).setView(MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: MAP_TILE_MAX_ZOOM,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    mapRef.current = map;
    applyAutoView();

    const onMapClick = (event: L.LeafletMouseEvent) => {
      choosePointRef.current([event.latlng.lat, event.latlng.lng]);
    };
    const onUserMove = () => {
      if (!applyingViewRef.current) userMovedRef.current = true;
    };
    map.on('click', onMapClick);
    map.on('dragstart', onUserMove);
    map.on('zoomstart', onUserMove);

    // Dialog sudah terbuka saat komponen ini dimuat; satu frame berikutnya ukuran kotak
    // sudah pasti, jadi ukuran peta dan tampilan awal dihitung ulang di sana.
    const frame = requestAnimationFrame(() => {
      map.invalidateSize();
      applyAutoView();
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
      applyAutoView();
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      clearGeolocationWatch();
      resizeObserver.disconnect();
      map.off('click', onMapClick);
      map.off('dragstart', onUserMove);
      map.off('zoomstart', onUserMove);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [applyAutoView, clearGeolocationWatch]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (point === null) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (markerRef.current) markerRef.current.setLatLng(point);
    else markerRef.current = L.marker(point, { icon: locationIcon(), keyboard: true }).addTo(map);
    userMovedRef.current = true;
    map.setView(point, pickerPointZoom(map.getZoom()), { animate: true });
  }, [point]);

  const useMyLocation = useCallback(() => {
    clearGeolocationWatch();
    setGeoState('idle');
    setGeoMessage('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoState('error');
      setGeoMessage(copy.monitoring.geolocationUnsupported);
      return;
    }

    setGeoState('loading');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          clearGeolocationWatch();
          setGeoState('error');
          setGeoMessage(copy.monitoring.geolocationUnavailable);
          return;
        }
        choosePoint(latitude, longitude);
      },
      (error) => {
        clearGeolocationWatch();
        setGeoState('error');
        if (error.code === error.PERMISSION_DENIED) {
          setGeoMessage(copy.monitoring.geolocationDenied);
        } else if (error.code === error.TIMEOUT) {
          setGeoMessage(copy.monitoring.geolocationTimeout);
        } else {
          setGeoMessage(copy.monitoring.geolocationUnavailable);
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12_000 },
    );
  }, [choosePoint, clearGeolocationWatch]);

  const zoomBy = useCallback((direction: 'in' | 'out') => {
    const map = mapRef.current;
    if (!map) return;
    userMovedRef.current = true;
    if (direction === 'in') map.zoomIn();
    else map.zoomOut();
  }, []);

  return (
    <div className="space-y-2">
      {/* isolate: z-index internal Leaflet (400+) tetap di dalam wadah peta, tidak menutupi popup Select. */}
      <div className="relative isolate">
        <div
          ref={containerRef}
          role="region"
          aria-label={copy.monitoring.coordinateMapLabel}
          className="monitoring-map location-picker-map w-full overflow-hidden rounded-item border border-line bg-brand-100"
        />
        <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
          <button
            type="button"
            aria-label={copy.monitoring.zoomIn}
            title={copy.monitoring.zoomIn}
            onClick={() => zoomBy('in')}
            className="glass-1 flex h-control w-control items-center justify-center rounded-item text-brand-700"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={copy.monitoring.zoomOut}
            title={copy.monitoring.zoomOut}
            onClick={() => zoomBy('out')}
            className="glass-1 flex h-control w-control items-center justify-center rounded-item text-brand-700"
          >
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={geoState === 'loading'}
          className="btn-secondary min-h-control justify-center px-4 py-2 text-sm disabled:cursor-wait disabled:opacity-70"
        >
          <LocateFixed className="h-5 w-5" aria-hidden="true" />
          {geoState === 'loading' ? copy.monitoring.locating : copy.monitoring.useMyLocation}
        </button>
        <p className="text-sm text-ink-muted" aria-live="polite">
          {point ? copy.monitoring.pointSelected : copy.monitoring.selectPoint}
        </p>
      </div>
      {geoMessage ? (
        <p role="status" className="rounded-item bg-status-caution-soft px-3 py-2 text-sm text-status-caution-ink">
          {geoMessage}
        </p>
      ) : null}
    </div>
  );
}
