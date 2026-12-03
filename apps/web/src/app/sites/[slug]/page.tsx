import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getSiteState, listSites } from '@sagas/read-model';
import { boiseDiscovery } from '@sagas/read-model/boise';
import { internalSiteSlug, publicNarrativeState } from '@sagas/read-model/discovery';

import { ArticleView } from '@/features/article/ArticleView';

export default async function SitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { entries } = boiseDiscovery(listSites());
  const site = entries.find((entry) => entry.slug === slug);
  if (!site) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <Link
        href="/#places"
        className="inline-flex min-h-11 items-center bg-brand-paper text-brand-red underline focus-visible:outline-brand-ink"
      >
        Back to places
      </Link>
      <ArticleView
        state={publicNarrativeState(getSiteState(internalSiteSlug(site.slug), 't3'))}
        neighbourhood={site.neighbourhood?.name}
      />
    </div>
  );
}
