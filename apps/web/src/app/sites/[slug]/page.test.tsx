import { siteHref } from '@/features/map/siteDiscovery';
import { bandFor } from '@/features/site/IntegrityBadge';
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
      const heading = renderToStaticMarkup(<h1>{site.name}</h1>);
      expect(html).toContain(heading);
      expect(html).toContain('Back to map');
      expect(html.match(/<footer\b/g)).toHaveLength(1);
      expect(html.match(/href="\/terms"/g)).toHaveLength(1);
      expect(html).toContain(bandFor(integrity.overall).label);
      if (site.address) {
        expect(html.replace(heading, '')).not.toContain(site.address);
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
