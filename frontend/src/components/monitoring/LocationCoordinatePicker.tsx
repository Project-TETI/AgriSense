'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import L from 'leaflet';
import { MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM } from '@/config/map';
import { copy } from '@/lib/copy/id';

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
  const [geoState, setGeoState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [geoMessage, setGeoMessage] = useState('');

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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, { zoomControl: false, attributionControl: true }).setView(
      MAP_DEFAULT_CENTER,
      MAP_DEFAULT_ZOOM,
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const onMapClick = (event: L.LeafletMouseEvent) => {
      choosePointRef.current([event.latlng.lat, event.latlng.lng]);
    };
    map.on('click', onMapClick);
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(container);

    return () => {
      clearGeolocationWatch();
      resizeObserver.disconnect();
      map.off('click', onMapClick);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [clearGeolocationWatch]);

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
    map.setView(point, Math.max(map.getZoom(), 14), { animate: true });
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

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        role="region"
        aria-label={copy.monitoring.coordinateMapLabel}
        className="monitoring-map h-56 w-full overflow-hidden rounded-item border border-line bg-brand-100 sm:h-64"
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={geoState === 'loading'}
          className="btn-secondary min-h-touch justify-center px-4 text-sm disabled:cursor-wait disabled:opacity-70"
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
