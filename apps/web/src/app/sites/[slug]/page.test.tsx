import { siteHref } from '@/features/map/siteDiscovery';
import { bandFor } from '@/features/site/IntegrityBadge';
import { publicSiteNames } from '@/features/site/sitePresentation';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { loadWorld } from '@sagas/fixtures/acceptance';

import RootLayout from '../../layout';
import SitePage from './page';

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => { throw new Error('Not found'); }),
}));
vi.mock('next/navigation', () => ({ notFound }));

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
    async ({ site, integrity }) => {
      const url = siteHref(site);
      const slug = decodeURIComponent(url.slice('/sites/'.length));
      const html = renderToStaticMarkup(
        <RootLayout>
          {await SitePage({ params: Promise.resolve({ slug }) })}
        </RootLayout>,
      );
      expect(html).toContain(renderToStaticMarkup(<h1>{publicSiteNames(site).name}</h1>));
      expect(html).toContain('Back to map');
      expect(html.match(/<footer\b/g)).toHaveLength(1);
      expect(html.match(/href="\/terms"/g)).toHaveLength(1);
      expect(html).toContain(bandFor(integrity.overall).label);
      if (site.address) {
        expect(html.includes(site.address)).toBe(false);
      }
    },
  );

  it('uses Next not-found handling for unknown sites', async () => {
    await expect(
      SitePage({ params: Promise.resolve({ slug: 'unknown-site' }) }),
    ).rejects.toThrow('Not found');
    expect(notFound).toHaveBeenCalledOnce();
  });
});
