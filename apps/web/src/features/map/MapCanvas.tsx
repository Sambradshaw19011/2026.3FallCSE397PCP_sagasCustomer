"use client";

import mapboxgl from "mapbox-gl";

import type { BoundaryCollection, Bounds } from "@sagas/read-model/discovery";

import "mapbox-gl/dist/mapbox-gl.css";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import type { MapSearchResult } from "./MapSearch";
import type { SiteListEntry, Viewport } from "./siteDiscovery";
import { MapSearch } from "./MapSearch";
import { takeMapArea, siteHref, usableCoordinates } from "./siteDiscovery";
import { integrityTreatments, siteIconClass, siteIllustration } from "./SiteIcon";
import styles from "./SiteIcon.module.css";

interface MapCanvasProps {
  sites: SiteListEntry[];
  bounds: Bounds;
  boundaries: BoundaryCollection;
  visibleSites: SiteListEntry[];
  token: string;
  locationNote: string;
  boundaryCredit: ReactNode;
  onViewportChange: (viewport: Viewport | undefined) => void;
  onUnavailable: () => void;
  onSearchSelected: () => void;
}

export function MapCanvas({
  sites,
  bounds,
  boundaries,
  visibleSites,
  token,
  locationNote,
  boundaryCredit,
  onViewportChange,
  onUnavailable,
  onSearchSelected,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map>(null);
  const searchMarkerRef = useRef<mapboxgl.Marker>(null);
  const markersRef = useRef(new Map<string, mapboxgl.Marker>());
  const returnArea = useRef<{ bounds: Bounds | undefined }>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    onViewportChange(undefined);
    returnArea.current ??= { bounds: takeMapArea(bounds) };
    const restored = returnArea.current.bounds;
    const ink = getComputedStyle(container).getPropertyValue("--map-ink").trim();

    const pinBounds = new mapboxgl.LngLatBounds();
    for (const { site } of sites) {
      const coordinates = usableCoordinates(site);
      if (coordinates) pinBounds.extend(coordinates);
    }

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        accessToken: token,
        container,
        style: "mapbox://styles/mapbox/light-v11",
        bounds: restored ?? (pinBounds.isEmpty() ? bounds : pinBounds),
        maxBounds: bounds,
        minZoom: 8,
        fitBoundsOptions: { padding: restored ? 0 : 48, maxZoom: restored ? 22 : 14 },
        dragRotate: false,
        pitchWithRotate: false,
        cooperativeGestures: true,
      });
    } catch {
      onUnavailable();
      return;
    }
    mapRef.current = map;

    // The constructor fits all sites. Only subsequent moves should filter the list.
    function publishViewport() {
      const visible = map.getBounds();
      if (visible) {
        onViewportChange({
          west: visible.getWest(),
          east: visible.getEast(),
          south: visible.getSouth(),
          north: visible.getNorth(),
        });
      }
    }
    map.on("moveend", publishViewport);

    let loaded = false;
    map.once("load", () => {
      loaded = true;
      if (restored) publishViewport();
    });
    map.on("style.load", () => {
      if (map.getSource("neighbourhoods")) return;
      map.addSource("neighbourhoods", { type: "geojson", data: boundaries });
      const firstLabel = map
        .getStyle()
        .layers.find(({ type }) => type === "symbol")?.id;
      map.addLayer(
        {
          id: "neighbourhood-fills",
          source: "neighbourhoods",
          type: "fill",
          paint: { "fill-color": ink, "fill-opacity": 0.07 },
        },
        firstLabel,
      );
      map.addLayer(
        {
          id: "neighbourhood-outlines",
          source: "neighbourhoods",
          type: "line",
          paint: { "line-color": ink, "line-opacity": 0.7, "line-width": 1.5 },
        },
        firstLabel,
      );
    });
    map.on("error", () => {
      if (!loaded && !map.isStyleLoaded()) onUnavailable();
    });

    const markers = markersRef.current;
    for (const { site, integrityLabel } of sites) {
      const coordinates = usableCoordinates(site);
      if (!coordinates) continue;

      const element = document.createElement("a");
      element.href = siteHref(site);
      element.setAttribute("role", "link");
      element.setAttribute("aria-describedby", locationNote);
      element.title = `${site.name}: ${integrityLabel}`;
      element.setAttribute(
        "aria-label",
        `View ${site.name}, ${integrityLabel}`,
      );
      element.className = siteIconClass(integrityLabel);
      element.dataset.illustration = siteIllustration(site.slug);
      const treatment = integrityTreatments[integrityLabel];
      if (treatment) element.dataset.integritySymbol = treatment.symbol;

      const marker = new mapboxgl.Marker({ element, anchor: "bottom" })
        .setLngLat(coordinates)
        .addTo(map);
      markers.set(site.id, marker);
    }

    return () => {
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
      mapRef.current = null;
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      map.remove();
      container.replaceChildren();
    };
  }, [sites, bounds, boundaries, token, locationNote, onViewportChange, onUnavailable]);

  useEffect(() => {
    const visibleIds = new Set(visibleSites.map(({ site }) => site.id));
    for (const [id, marker] of markersRef.current) {
      marker.getElement().hidden = !visibleIds.has(id);
    }
  }, [sites, token, visibleSites]);

  function showSearchResult({ label, coordinates }: MapSearchResult) {
    const map = mapRef.current;
    if (!map) return;

    searchMarkerRef.current?.remove();
    const element = document.createElement("span");
    element.className = styles.searchMarker ?? "";
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", `Map search result: ${label}`);
    const marker = new mapboxgl.Marker({ element })
      .setLngLat(coordinates)
      .addTo(map);
    searchMarkerRef.current = marker;
    onSearchSelected();
    map.jumpTo({ center: coordinates, zoom: 15 });
  }

  return (
    <div className="space-y-2">
      <MapSearch token={token} bounds={bounds} onSelect={showSearchResult} />
      <figure className="overflow-hidden rounded border border-brand-ink bg-brand-paper">
        <div
          ref={containerRef}
          aria-label="Map showing places"
          aria-describedby={locationNote}
          className={`h-80 w-full ${styles.canvas}`}
        />
        <figcaption className="border-t border-brand-ink/25 px-3 py-2">
          {boundaryCredit}
        </figcaption>
      </figure>
    </div>
  );
}
