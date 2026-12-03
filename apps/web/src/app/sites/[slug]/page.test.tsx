import { loadWorld } from '@sagas/fixtures/acceptance';
import { boiseDiscovery } from '@sagas/read-model/boise';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import SitePage from './page';

vi.mock('@sagas/read-model', async () => {
  const { loadWorld, loadSiteState } = await import('@sagas/fixtures/acceptance');
  return {
    listSites: () => loadWorld('t3').map(({ site }) => site),
    getSiteState: loadSiteState,
  };
});

describe('site narrative navigation', () => {
  const sites = loadWorld('t3').map(({ site }) => site);
  const { entries } = boiseDiscovery(sites);

  it.each(entries)('opens the $slug narrative with a neighbourhood and a return link', async (site) => {
    const html = renderToStaticMarkup(await SitePage({
      params: Promise.resolve({ slug: site.slug }),
    }));
    expect(html.replaceAll('&#x27;', "'")).toContain(`<h1>${site.name}</h1>`);
    expect(html).toContain(`<p>${site.neighbourhood?.name}</p>`);
    expect(html).toContain('href="/#places"');
    expect(html).not.toMatch(/"capturedLocation"|"coordinates"|coordinatePrecision/);
  });

  it('returns 404 for an unknown place', async () => {
    await expect(SitePage({ params: Promise.resolve({ slug: 'unknown-place' }) }))
      .rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
