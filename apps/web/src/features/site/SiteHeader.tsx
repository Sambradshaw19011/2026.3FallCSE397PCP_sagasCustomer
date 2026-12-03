import type { GraphState } from '@sagas/contracts';

import { IntegrityBadge } from './IntegrityBadge';
import { publicSiteNames } from './sitePresentation';

/** Name and how well documented the place is. */
export function SiteHeader({ state }: { state: GraphState }) {
  return (
    <header>
      <h1>{publicSiteNames(state.site).name}</h1>
      <IntegrityBadge integrity={state.integrity} />
    </header>
  );
}
