import { describe, expect, it, vi } from "vitest";

import type { GraphState } from "@sagas/contracts";
import type { DiscoverySite } from "@sagas/read-model/discovery";
import { loadWorld } from "@sagas/fixtures/acceptance";

import { GET as detail } from "./[slug]/route";
import { GET as list } from "./route";

vi.mock("@sagas/read-model", async () => {
  const { loadWorld, loadSiteState } =
    await import("@sagas/fixtures/acceptance");
  return {
    FIXTURE_STATES: ["t0", "t1", "t2", "t3"],
    listSites: (state = "t3") => loadWorld(state).map(({ site }) => site),
    getSiteState: loadSiteState,
  };
});

describe("public site responses", () => {
  it("returns only discovery fields in the list and the same safe sites in each narrative snapshot", async () => {
    const response = (await list().json()) as { sites: DiscoverySite[] };
    for (const stateId of ["t0", "t1", "t2", "t3"] as const) {
      for (const state of loadWorld(stateId)) {
        const { slug, coordinates, name } = state.site;
        const result = await detail(
          new Request(
            `https://example.test/api/sites/${slug}?state=${stateId}`,
          ),
          {
            params: Promise.resolve({ slug }),
          },
        );
        expect(result.status).toBe(200);
        const body = (await result.json()) as Omit<GraphState, "site"> & {
          site: DiscoverySite;
        };
        expect(Object.keys(body.site).sort()).toEqual([
          "aka",
          "displayCoordinates",
          "id",
          "name",
          "neighbourhood",
          "slug",
        ]);
        expect(body.site).toEqual(
          response.sites.find((site) => site.slug === slug),
        );
        expect(body.site.displayCoordinates).not.toEqual(coordinates);
        expect(body.site.name).toBe(name);
        expect(body.records).toHaveLength(state.records.length);
        const { records } = body;
        expect(JSON.stringify(records)).not.toContain('"capturedLocation"');
        expect(body.claims).toEqual(state.claims);
      }
    }
  });
});
