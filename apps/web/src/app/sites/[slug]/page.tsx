import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleView } from '@/features/article/ArticleView';
import { BackToMap } from '@/features/map/BackToMap';

import { getSiteState, listSites } from '@sagas/read-model';

export default async function SitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!listSites('t3').some((site) => site.slug === slug)) notFound();
  const state = getSiteState(slug, 't3');

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-6 py-10 font-sans text-neutral-900">
      <BackToMap />
      <p className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Development data. Every contributor and claim below is invented. Do not
        show it to anyone as though it were testimony.
      </p>
      <ArticleView state={state} showAddress={false} />
      <footer className="border-t border-neutral-200 pt-5 text-sm text-neutral-600">
        <Link href="/terms" className="underline">
          Contributor terms
        </Link>
      </footer>
    </div>
  );
}
