'use client';

import { useCallback, useEffect, useRef } from 'react';
import { MapPinned, Minus, Plus } from 'lucide-react';
import L from 'leaflet';
import { MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM } from '@/config/map';
import { copy } from '@/lib/copy/id';
import type { LocationMapPointDto, MonitoringCondition } from '@/types/monitoring';

interface LeafletMapProps {
  points: LocationMapPointDto[];
  selectedId: string | null;
  onSelect: (point: LocationMapPointDto) => void;
}

const LEGEND_ITEMS = [
  { tone: 'healthy', label: copy.monitoring.healthy },
  { tone: 'sick', label: copy.monitoring.sick },
  { tone: 'uncertain', label: copy.monitoring.uncertain },
  { tone: 'unknown', label: copy.monitoring.unavailable },
] as const;

function markerIcon(condition: MonitoringCondition | null, selected: boolean): L.DivIcon {
  const tone = condition ?? 'unknown';
  return L.divIcon({
    className: 'monitoring-marker-icon',
    html: `<span class="monitoring-map-marker monitoring-map-marker--${tone}${selected ? ' monitoring-map-marker--selected' : ''}"><span></span></span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

export function LeafletMap({ points, selectedId, onSelect }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      zoomControl: false,
      attributionControl: true,
    }).setView(MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM);
    const markers = L.layerGroup().addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapRef.current = map;
    markersRef.current = markers;

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      markers.clearLayers();
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const markers = markersRef.current;
    if (!markers) return;

    markers.clearLayers();
    points.forEach((point) => {
      const conditionLabel = point.condition
        ? copy.monitoring[point.condition]
        : copy.monitoring.unavailable;
      const marker = L.marker([point.latitude, point.longitude], {
        icon: markerIcon(point.condition, point.id === selectedId),
        title: `${point.name} — ${conditionLabel}`,
        alt: `${point.name}, ${conditionLabel}`,
        keyboard: true,
      });
      marker.on('click', () => onSelectRef.current(point));
      marker.addTo(markers);
    });
  }, [points, selectedId]);

  const fitLocations = useCallback(() => {
    const map = mapRef.current;
    if (!map || points.length === 0) return;
    const bounds = L.latLngBounds(
      points.map((point) => L.latLng(point.latitude, point.longitude)),
    );
    if (points.length === 1) {
      map.setView(bounds.getCenter(), Math.max(map.getZoom(), 13));
    } else {
      map.fitBounds(bounds.pad(0.15), { maxZoom: 13 });
    }
  }, [points]);

  useEffect(() => {
    if (points.length > 0) fitLocations();
  }, [fitLocations, points.length]);

  return (
    <div className="relative h-full min-h-[26rem] overflow-hidden rounded-card bg-brand-100">
      <div
        ref={containerRef}
        role="region"
        aria-label={copy.monitoring.mapLabel}
        className="monitoring-map h-full min-h-[26rem] w-full"
      />

      <div className="absolute left-3 top-3 z-[1000] rounded-item border border-line bg-white/95 p-3 shadow-1 backdrop-blur-sm">
        <p className="mb-2 text-xs font-bold text-ink">{copy.monitoring.legendTitle}</p>
        <ul className="space-y-1.5 text-xs text-ink">
          {LEGEND_ITEMS.map(({ tone, label }) => (
            <li key={tone} className="flex items-center gap-2">
              <span className={`monitoring-legend-dot monitoring-legend-dot--${tone}`} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-2">
        <button
          type="button"
          aria-label={copy.monitoring.zoomIn}
          title={copy.monitoring.zoomIn}
          onClick={() => mapRef.current?.zoomIn()}
          className="glass-1 flex h-control w-control items-center justify-center rounded-item text-brand-700"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={copy.monitoring.zoomOut}
          title={copy.monitoring.zoomOut}
          onClick={() => mapRef.current?.zoomOut()}
          className="glass-1 flex h-control w-control items-center justify-center rounded-item text-brand-700"
        >
          <Minus className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={copy.monitoring.fitLocations}
          title={copy.monitoring.fitLocations}
          onClick={fitLocations}
          disabled={points.length === 0}
          className="glass-1 flex h-control w-control items-center justify-center rounded-item text-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MapPinned className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
