import type { GraphState } from '@sagas/contracts';

import { IntegrityBadge } from './IntegrityBadge';

/** Name, address, and how well documented the place is. */
export function SiteHeader({
  state,
  showAddress = true,
}: {
  state: GraphState;
  showAddress?: boolean;
}) {
  return (
    <header>
      <h1>{state.site.name}</h1>
      {showAddress && <p>{state.site.address}</p>}
      <IntegrityBadge integrity={state.integrity} />
    </header>
  );
}
