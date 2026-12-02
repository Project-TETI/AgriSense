'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, MapPinned, Minus, Plus } from 'lucide-react';
import L from 'leaflet';
import {
  MAP_DEFAULT_CENTER,
  MAP_DEFAULT_ZOOM,
  MAP_FIT_MAX_ZOOM,
  MAP_FIT_PADDING_BOTTOM_RIGHT,
  MAP_FIT_PADDING_TOP_LEFT,
  MAP_FOCUS_ZOOM,
  MAP_LEGEND_EXPANDED_QUERY,
  MAP_MARKER_SIZE_PX,
  MAP_TILE_MAX_ZOOM,
} from '@/config/map';
import { copy } from '@/lib/copy/id';
import { formatPredictionClass } from '@/lib/format';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { monitoringMarkerTone, monitoringPresentation } from '@/lib/monitoring';
import type { MonitoringCondition, MonitoringLocation } from '@/types/monitoring';
import type { MonitoringFocus } from '@/hooks/useMonitoringLocations';

interface LeafletMapProps {
  locations: MonitoringLocation[];
  selectedId: string | null;
  focus: MonitoringFocus | null;
  onSelect: (locationId: string) => void;
}

const LEGEND_ITEMS: MonitoringCondition[] = ['healthy', 'sick', 'uncertain'];

function markerIcon(condition: MonitoringCondition | null, selected: boolean): L.DivIcon {
  const tone = monitoringMarkerTone(condition);
  return L.divIcon({
    className: 'monitoring-marker-icon',
    html: `<span class="monitoring-map-marker monitoring-map-marker--${tone}${selected ? ' monitoring-map-marker--selected' : ''}"><span></span></span>`,
    iconSize: [MAP_MARKER_SIZE_PX, MAP_MARKER_SIZE_PX],
    iconAnchor: [MAP_MARKER_SIZE_PX / 2, MAP_MARKER_SIZE_PX / 2],
  });
}

function buildMarkerPopup(location: MonitoringLocation, conditionLabel: string): HTMLElement {
  const root = document.createElement('div');
  root.className = 'space-y-1 text-xs leading-snug';

  const title = document.createElement('p');
  title.className = 'font-bold text-sm';
  title.textContent = location.name;
  root.appendChild(title);

  const meta = document.createElement('p');
  meta.textContent = `${location.plantDisplayName} • ${conditionLabel}`;
  root.appendChild(meta);

  if (location.condition === 'sick' && location.detectedClasses.length > 0) {
    const diseases = document.createElement('p');
    diseases.className = 'font-semibold text-red-700';
    diseases.textContent = location.detectedClasses.map(formatPredictionClass).join(', ');
    root.appendChild(diseases);
  }

  return root;
}

export function LeafletMap({ locations, selectedId, focus, onSelect }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  const fittedRef = useRef(false);
  const focusNonceRef = useRef(0);
  const legendId = useId();
  const wideScreen = useMediaQuery(MAP_LEGEND_EXPANDED_QUERY);
  const [legendOpen, setLegendOpen] = useState<boolean | null>(null);
  const legendExpanded = legendOpen ?? wideScreen;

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
      maxZoom: MAP_TILE_MAX_ZOOM,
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
    locations.forEach((location) => {
      const { label } = monitoringPresentation(location.condition);
      const marker = L.marker([location.latitude, location.longitude], {
        icon: markerIcon(location.condition, location.id === selectedId),
        title: `${location.name} — ${label}`,
        alt: `${location.name}, ${label}`,
        keyboard: true,
      });
      marker.bindPopup(buildMarkerPopup(location, label), { closeButton: false, offset: [0, -6] });
      marker.on('click', () => onSelectRef.current(location.id));
      marker.addTo(markers);
      if (location.id === selectedId) {
        marker.openPopup();
      }
    });
  }, [locations, selectedId]);

  const fitLocations = useCallback(() => {
    const map = mapRef.current;
    if (!map || locations.length === 0) return;
    const bounds = L.latLngBounds(
      locations.map((location) => L.latLng(location.latitude, location.longitude)),
    );
    if (locations.length === 1) {
      map.setView(bounds.getCenter(), MAP_FIT_MAX_ZOOM);
      return;
    }
    map.fitBounds(bounds, {
      maxZoom: MAP_FIT_MAX_ZOOM,
      paddingTopLeft: MAP_FIT_PADDING_TOP_LEFT,
      paddingBottomRight: MAP_FIT_PADDING_BOTTOM_RIGHT,
    });
  }, [locations]);

  useEffect(() => {
    if (fittedRef.current || locations.length === 0) return;
    fittedRef.current = true;
    fitLocations();
  }, [fitLocations, locations.length]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || focus === null || focus.nonce === focusNonceRef.current) return;
    const target = locations.find((location) => location.id === focus.id);
    if (!target) return;
    focusNonceRef.current = focus.nonce;
    fittedRef.current = true;
    map.flyTo([target.latitude, target.longitude], MAP_FOCUS_ZOOM);
  }, [focus, locations]);

  return (
    <div className="relative h-full min-h-[26rem] overflow-hidden rounded-card bg-brand-100">
      <div
        ref={containerRef}
        role="region"
        aria-label={copy.monitoring.mapLabel}
        className="monitoring-map h-full min-h-[26rem] w-full"
      />

      <div className="absolute bottom-3 left-3 z-[1000] max-w-[12rem] rounded-item border border-line bg-white/95 px-3 py-2 shadow-1 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setLegendOpen(!legendExpanded)}
          aria-expanded={legendExpanded}
          aria-controls={legendId}
          aria-label={copy.monitoring.legendToggle}
          className="flex w-full items-center justify-between gap-2 text-xs font-bold text-ink"
        >
          {copy.monitoring.legendTitle}
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${legendExpanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {legendExpanded ? (
          <ul id={legendId} className="mt-2 space-y-1.5 text-xs text-ink">
            {LEGEND_ITEMS.map((condition) => (
              <li key={condition} className="flex items-center gap-2">
                <span className={`monitoring-legend-dot monitoring-legend-dot--${condition}`} aria-hidden="true" />
                {monitoringPresentation(condition).label}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span className="monitoring-legend-dot monitoring-legend-dot--unknown" aria-hidden="true" />
              {copy.monitoring.unavailable}
            </li>
          </ul>
        ) : null}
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
          disabled={locations.length === 0}
          className="glass-1 flex h-control w-control items-center justify-center rounded-item text-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MapPinned className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
