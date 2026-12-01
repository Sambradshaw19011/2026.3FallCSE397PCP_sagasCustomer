import { siteHref } from '@/features/map/siteDiscovery';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { loadWorld } from '@sagas/fixtures/acceptance';

import SitePage from './page';

vi.mock('@sagas/read-model', async () => {
  const { loadSiteState, loadWorld } =
    await import('@sagas/fixtures/acceptance');
  return {
    getSiteState: loadSiteState,
    listSites: () => loadWorld('t3').map(({ site }) => site),
  };
});

describe('site route', () => {
  it.each(loadWorld('t3'))(
    'opens the narrative for $site.slug directly',
    async ({ site }) => {
      const url = siteHref(site);
      const slug = decodeURIComponent(url.slice('/sites/'.length));
      const html = renderToStaticMarkup(
        await SitePage({ params: Promise.resolve({ slug }) }),
      );
      expect(html).toContain(renderToStaticMarkup(<h1>{site.name}</h1>));
      expect(html).toContain('Back to map');
      expect(html).toContain('Contributor terms');
      if (site.address) {
        expect(html).not.toContain(renderToStaticMarkup(<p>{site.address}</p>));
      }
    },
  );

  it('uses Next not-found handling for unknown sites', async () => {
    await expect(
      SitePage({ params: Promise.resolve({ slug: 'unknown-site' }) }),
    ).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });
  });

  it('encodes slugs as one path segment', () => {
    expect(
      siteHref({ id: 'example', name: 'Example', slug: 'some site/é?' }),
    ).toBe('/sites/some%20site%2F%C3%A9%3F');
  });
});
