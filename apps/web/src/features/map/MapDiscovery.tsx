"use client";

import { useCallback, useId, useRef, useState } from "react";

import type { BoundaryCollection, Bounds } from "@sagas/read-model/discovery";

import type { SiteListEntry, Viewport } from "./siteDiscovery";
import { MapCanvas } from "./MapCanvas";
import { MapUnavailable } from "./MapUnavailable";
import { filterSites, rememberMapArea } from "./siteDiscovery";

export function MapDiscovery({
  sites,
  bounds,
  boundaries,
  token,
}: {
  sites: SiteListEntry[];
  bounds: Bounds;
  boundaries: BoundaryCollection;
  token?: string;
}) {
  const [query, setQuery] = useState("");
  const [viewport, setViewport] = useState<Viewport>();
  const [areaFilterEnabled, setAreaFilterEnabled] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const locationNote = useId();
  const geographicSearchUsed = useRef(false);
  const returnViewport = useRef<Viewport>(undefined);
  const updateViewport = useCallback((area: Viewport | undefined) => {
    setViewport(area);
    if (!geographicSearchUsed.current) returnViewport.current = area;
  }, []);
  const markUnavailable = useCallback(() => {
    setUnavailable(true);
    setViewport(undefined);
  }, []);

  const showMap = Boolean(token && !unavailable);
  const activeViewport = showMap && areaFilterEnabled ? viewport : undefined;
  const visibleSites = filterSites(query, sites, activeViewport);
  const boundaryCredit = (
    <p className="text-sm">
      <a className="text-brand-red underline focus-visible:outline-brand-ink" href="https://services1.arcgis.com/WHM6qC35aMtyAAlN/arcgis/rest/services/BoiseNeighborhoodAssociations/FeatureServer/0">
        Neighbourhood boundaries: City of Boise
      </a>{" "}
      (
      <a
        className="text-brand-red underline focus-visible:outline-brand-ink"
        href="https://creativecommons.org/licenses/by/4.0/"
      >
        CC BY 4.0
      </a>
      )
    </p>
  );

  if (sites.length === 0) {
    return (
      <p className="text-sm text-brand-ink">No places in the archive yet.</p>
    );
  }

  return (
    <div
      className="space-y-4 rounded border border-brand-ink/25 bg-brand-paper p-3 font-sans text-brand-ink sm:p-4"
      onClickCapture={(event) => {
        const link = event.target instanceof Element && event.target.closest('a');
        if (link instanceof HTMLAnchorElement && link.pathname.startsWith('/sites/') &&
            !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          rememberMapArea(returnViewport.current);
        }
      }}
    >
      {showMap && token && (
        <MapCanvas
          sites={sites}
          bounds={bounds}
          boundaries={boundaries}
          visibleSites={visibleSites}
          token={token}
          locationNote={locationNote}
          boundaryCredit={boundaryCredit}
          onViewportChange={updateViewport}
          onUnavailable={markUnavailable}
          onSearchSelected={() => {
            geographicSearchUsed.current = true;
          }}
        />
      )}
      {unavailable && <p role="status" className="text-sm">The map is unavailable. Browse places in the list below.</p>}
      <p id={locationNote} className="text-sm">
        Pins show approximate neighbourhood locations.
      </p>
      {!showMap && boundaryCredit}
      <MapUnavailable
        sites={visibleSites}
        query={query}
        onQueryChange={setQuery}
        areaActive={Boolean(activeViewport)}
        mapAvailable={showMap}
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
