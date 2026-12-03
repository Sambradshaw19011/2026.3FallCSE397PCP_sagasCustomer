"use client";

import { useCallback, useState } from "react";

import type { BoundaryCollection, Bounds } from "@sagas/read-model/discovery";

import type { SiteListEntry, Viewport } from "./siteDiscovery";
import { MapCanvas } from "./MapCanvas";
import { MapUnavailable } from "./MapUnavailable";
import { filterSites } from "./siteDiscovery";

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
  const markUnavailable = useCallback(() => {
    setUnavailable(true);
    setViewport(undefined);
  }, []);

  const showMap = Boolean(token && !unavailable);
  const activeViewport = showMap && areaFilterEnabled ? viewport : undefined;
  const visibleSites = filterSites(query, sites, activeViewport);

  if (sites.length === 0) {
    return (
      <p className="text-sm text-neutral-600">No places in the archive yet.</p>
    );
  }

  return (
    <div className="space-y-4">
      {showMap && token && (
        <MapCanvas
          sites={sites}
          bounds={bounds}
          boundaries={boundaries}
          visibleSites={visibleSites}
          token={token}
          onViewportChange={setViewport}
          onUnavailable={markUnavailable}
          onSearchSelected={() => setQuery("")}
        />
      )}
      <p className="text-sm text-neutral-700">
        Pins mark representative spots within each neighbourhood.
      </p>
      <p className="text-sm text-neutral-700">
        <a className="underline" href="https://opendata.cityofboise.org/">
          Neighbourhood boundaries: City of Boise
        </a>{" "}
        (
        <a
          className="underline"
          href="https://creativecommons.org/licenses/by/4.0/"
        >
          CC BY 4.0
        </a>
        )
      </p>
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
