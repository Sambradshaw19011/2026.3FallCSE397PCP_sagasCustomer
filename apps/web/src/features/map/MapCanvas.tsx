'use client';

import mapboxgl from 'mapbox-gl';

import 'mapbox-gl/dist/mapbox-gl.css';

import { useEffect, useRef } from 'react';

import type { MapCamera } from './discoveryHistory';
import type { MapSearchResult } from './MapSearch';
import type { SiteListEntry, Viewport } from './siteDiscovery';
import { isSameTabActivation } from './discoveryHistory';
import { MapSearch } from './MapSearch';
import { siteHref, usableCoordinates } from './siteDiscovery';
import { integrityTreatments, siteIconClass } from './SiteIcon';

interface MapCanvasProps {
  sites: SiteListEntry[];
  visibleSites: SiteListEntry[];
  token: string;
  initialCamera?: MapCamera;
  selectedSlug?: string;
  onSiteActivate: (slug: string) => void;
  onViewportChange: (viewport: Viewport, camera: MapCamera) => void;
  onUnavailable: () => void;
  onSearchSelected: () => void;
}

export function MapCanvas({
  sites,
  visibleSites,
  token,
  initialCamera,
  selectedSlug,
  onSiteActivate,
  onViewportChange,
  onUnavailable,
  onSearchSelected,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map>(null);
  const searchMarkerRef = useRef<mapboxgl.Marker>(null);
  const markersRef = useRef(new Map<string, mapboxgl.Marker>());

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const bounds = new mapboxgl.LngLatBounds();
    for (const { site } of sites) {
      const coordinates = usableCoordinates(site);
      if (coordinates) bounds.extend(coordinates);
    }
    if (bounds.isEmpty()) {
      onUnavailable();
      return;
    }

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        accessToken: token,
        container,
        style: 'mapbox://styles/mapbox/light-v11',
        ...(initialCamera ?? {
          bounds,
          fitBoundsOptions: { padding: 48, maxZoom: 16 },
        }),
      });
    } catch {
      onUnavailable();
      return;
    }
    mapRef.current = map;

    function reportViewport() {
      const visible = map.getBounds();
      if (visible) {
        const { lng, lat } = map.getCenter().wrap();
        // A Search Box result can center the camera on an exact address.
        const precision = searchMarkerRef.current ? 1000 : undefined;
        const center: MapCamera['center'] = precision
          ? [
              Math.round(lng * precision) / precision,
              Math.round(lat * precision) / precision,
            ]
          : [lng, lat];
        onViewportChange(
          {
            west: visible.getWest(),
            east: visible.getEast(),
            south: visible.getSouth(),
            north: visible.getNorth(),
          },
          {
            center,
            zoom: map.getZoom(),
            bearing: map.getBearing(),
            pitch: map.getPitch(),
          },
        );
      }
    }

    let loaded = false;
    // The initial fit leaves the full list visible. A saved camera restores
    // the area using the map's bounds once its container and style are ready.
    map.on('moveend', () => {
      if (loaded || !initialCamera) reportViewport();
    });
    map.once('load', () => {
      loaded = true;
      if (initialCamera) reportViewport();
    });
    map.on('error', () => {
      if (!loaded && !map.isStyleLoaded()) onUnavailable();
    });

    const markers = markersRef.current;
    for (const { site, integrityLabel } of sites) {
      const coordinates = usableCoordinates(site);
      if (!coordinates) continue;

      const element = document.createElement('a');
      element.href = siteHref(site);
      element.rel = 'noopener';
      element.dataset.siteSlug = site.slug;
      element.dataset.siteSource = 'pin';
      element.addEventListener('click', (event) => {
        if (isSameTabActivation(event)) onSiteActivate(site.slug);
      });
      element.title = `${site.name}: ${integrityLabel}`;
      element.setAttribute(
        'aria-label',
        `View ${site.name}, ${integrityLabel}`,
      );
      element.className = siteIconClass(integrityLabel);
      element.dataset.integritySymbol =
        integrityTreatments[integrityLabel]?.symbol ?? 'W';

      const marker = new mapboxgl.Marker({ element, anchor: 'bottom' })
        .setLngLat(coordinates)
        .addTo(map);
      // Mapbox assigns an image role to custom markers without a role.
      element.removeAttribute('role');
      markers.set(site.id, marker);
    }

    return () => {
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
      mapRef.current = null;
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      map.remove();
    };
  }, [
    sites,
    token,
    initialCamera,
    onSiteActivate,
    onViewportChange,
    onUnavailable,
  ]);

  useEffect(() => {
    const visibleIds = new Set(visibleSites.map(({ site }) => site.id));
    for (const [id, marker] of markersRef.current) {
      const element = marker.getElement();
      element.hidden = !visibleIds.has(id);
      if (element.dataset.siteSlug === selectedSlug) {
        element.setAttribute('aria-current', 'true');
      } else {
        element.removeAttribute('aria-current');
      }
    }
  }, [sites, token, initialCamera, selectedSlug, visibleSites]);

  function showSearchResult({ label, coordinates }: MapSearchResult) {
    const map = mapRef.current;
    if (!map) return;

    searchMarkerRef.current?.remove();
    const marker = new mapboxgl.Marker({ color: '#1d4ed8' })
      .setLngLat(coordinates)
      .addTo(map);
    const element = marker.getElement();
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', `Map search result: ${label}`);
    element.style.pointerEvents = 'none';
    searchMarkerRef.current = marker;
    onSearchSelected();
    map.jumpTo({ center: coordinates, zoom: 15 });
  }

  return (
    <div className="space-y-2">
      <MapSearch token={token} onSelect={showSearchResult} />
      <div className="overflow-hidden rounded border border-neutral-300 bg-neutral-50">
        <div
          ref={containerRef}
          aria-label="Map showing places"
          className="h-[320px] w-full"
        />
      </div>
    </div>
  );
}
