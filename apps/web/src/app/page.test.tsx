import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadWorld } from '@sagas/fixtures/acceptance';
import { bandFor } from '@/features/site/IntegrityBadge';
import { summariseSite } from '@/features/map/MapView';
import { filterSites } from '@/features/map/siteDiscovery';

vi.mock('@sagas/read-model', async () => {
  const { loadSiteState, loadWorld } = await import('@sagas/fixtures/acceptance');
  return {
    DEFAULT_SITE: 'corner-shop',
    getSiteState: (slug: string, stateId: string) => loadSiteState(slug, stateId),
    listSites: () => loadWorld('t3').map((state) => state.site),
  };
});

import Page from './page';

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_MAPBOX_TOKEN', undefined));
afterEach(() => vi.unstubAllEnvs());

describe('home', () => {
  it('keeps approved Hays names and aliases searchable without sending address fields', () => {
    const sites = loadWorld('t3').map(({ site, integrity }) =>
      summariseSite(site, integrity),
    );

    expect(filterSites('1114 Hays Street', sites).map(({ site }) => site.slug))
      .toEqual(['hays-1114']);
    expect(filterSites('1116 Hays Street', sites).map(({ site }) => site.slug))
      .toEqual(['hays-1116']);
    expect(filterSites('the shoe repair', sites).map(({ site }) => site.slug))
      .toEqual(['hays-1114']);
    expect(filterSites('the bakery', sites).map(({ site }) => site.slug))
      .toEqual(['hays-1116']);
    for (const { site } of sites) {
      expect(site).not.toHaveProperty('address');
      expect(site).not.toHaveProperty('city');
    }
  });

  it('preserves the Corner Shop article beside all six places without a token', () => {
    const html = renderToStaticMarkup(<Page />);
    const article = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1];
    const list = /<nav aria-label="Places in the archive">([\s\S]*?)<\/nav>/.exec(html)?.[1];

    expect(article).toContain('The shop on the corner');
    expect(article).toContain('The shop stood');
    expect(list?.match(/<li\b/g)).toHaveLength(6);
    expect(list).toContain('href="/sites/corner-shop"');
    expect(html).toContain('Filter places');
    expect(list).toContain('1114 Hays Street');
    expect(list).toContain('1116 Hays Street');
    const withoutApprovedNames = html.replaceAll(/111[46] Hays Street/g, '');
    for (const { site, integrity } of loadWorld('t3')) {
      if (site.address) expect(withoutApprovedNames).not.toContain(site.address);
      if (site.slug === 'corner-shop') {
        expect(article).toContain(bandFor(integrity.overall).label);
      }
    }
  });
});
