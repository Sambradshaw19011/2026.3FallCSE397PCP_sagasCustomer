'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { MapCamera } from './discoveryHistory';
import type { SiteListEntry, Viewport } from './siteDiscovery';
import { restoreMapVisit, saveDiscoveryVisit } from './discoveryHistory';
import { MapCanvas } from './MapCanvas';
import { MapUnavailable } from './MapUnavailable';
import { filterSites, matchesSiteName, siteHref } from './siteDiscovery';

export function MapDiscovery({
  sites,
  token,
}: {
  sites: SiteListEntry[];
  token?: string;
}) {
  const [query, setQuery] = useState('');
  const [viewport, setViewport] = useState<Viewport>();
  const [areaFilterEnabled, setAreaFilterEnabled] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [visit, setVisit] = useState<ReturnType<typeof restoreMapVisit>>();
  const [selectedSlug, setSelectedSlug] = useState<string>();
  const [ready, setReady] = useState(false);
  const discoveryRef = useRef<HTMLDivElement>(null);
  const camera = useRef<MapCamera | undefined>(undefined);
  const restoreFocus = useRef(false);

  useEffect(() => {
    const saved = restoreMapVisit();
    if (saved && sites.some(({ site }) => site.slug === saved.slug)) {
      const safeQuery = sites.some(({ site }) =>
        matchesSiteName(saved.query, site),
      )
        ? saved.query
        : '';
      setVisit(saved);
      setSelectedSlug(saved.slug);
      setQuery(safeQuery);
      setAreaFilterEnabled(saved.areaFilterEnabled);
      camera.current = saved.camera;
      restoreFocus.current = true;
    }
    setReady(true);
  }, [sites]);

  const markUnavailable = useCallback(() => {
    setUnavailable(true);
    setViewport(undefined);
    camera.current = undefined;
  }, []);

  const updateViewport = useCallback(
    (area: Viewport, nextCamera: MapCamera) => {
      setViewport(area);
      camera.current = nextCamera;
    },
    [],
  );

  const showMap = Boolean(token && !unavailable);
  const activeViewport = showMap && areaFilterEnabled ? viewport : undefined;
  const visibleSites = filterSites(query, sites, activeViewport);
  const activateSite =
    useRef<(slug: string, source: 'pin' | 'list') => void>(null);
  useEffect(() => {
    activateSite.current = (slug, source) => {
      setSelectedSlug(slug);
      saveDiscoveryVisit(
        {
          version: 1,
          slug,
          source,
          query: sites.some(({ site }) => matchesSiteName(query, site))
            ? query
            : '',
          areaFilterEnabled,
          camera: showMap ? camera.current : undefined,
        },
        siteHref({ slug }),
      );
    };
  }, [areaFilterEnabled, query, showMap, sites]);

  const onPinActivate = useCallback((slug: string) => {
    activateSite.current?.(slug, 'pin');
  }, []);

  useEffect(() => {
    if (
      !restoreFocus.current ||
      !visit ||
      (showMap && visit.camera && !viewport)
    )
      return;
    // Wait until MapCanvas has finished mounting its native marker links.
    const frame = requestAnimationFrame(() => {
      restoreFocus.current = false;
      const links = [
        ...(discoveryRef.current?.querySelectorAll<HTMLAnchorElement>(
          'a[data-site-slug]:not([hidden])',
        ) ?? []),
      ].filter((link) => link.dataset.siteSlug === visit.slug);
      const link =
        links.find((entry) => entry.dataset.siteSource === visit.source) ??
        links[0];
      (
        link ??
        discoveryRef.current?.querySelector<HTMLInputElement>(
          'input[type="search"]',
        )
      )?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [visit, showMap, viewport]);

  if (sites.length === 0) {
    return (
      <p className="text-sm text-neutral-600">No places in the archive yet.</p>
    );
  }

  return (
    <div ref={discoveryRef} className="space-y-4">
      {ready && showMap && token && (
        <MapCanvas
          sites={sites}
          visibleSites={visibleSites}
          token={token}
          initialCamera={visit?.camera}
          selectedSlug={selectedSlug}
          onSiteActivate={onPinActivate}
          onViewportChange={updateViewport}
          onUnavailable={markUnavailable}
          onSearchSelected={() => setQuery('')}
        />
      )}
      <MapUnavailable
        sites={visibleSites}
        query={query}
        onQueryChange={setQuery}
        areaActive={Boolean(activeViewport)}
        mapAvailable={showMap}
        selectedSlug={selectedSlug}
        onSiteActivate={(slug) => activateSite.current?.(slug, 'list')}
        onShowAllPlaces={() => setAreaFilterEnabled(false)}
        onFilterToMapArea={
          !areaFilterEnabled && viewport
            ? () => setAreaFilterEnabled(true)
            : undefined
        }
      />
    </div>
  );
}
