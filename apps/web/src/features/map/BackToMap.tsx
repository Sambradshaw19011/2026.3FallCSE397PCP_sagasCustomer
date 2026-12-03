'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

import type { DiscoveryVisit } from './discoveryHistory';
import {
  isSameTabActivation,
  stageDiscoveryVisit,
  takeDiscoveryVisit,
} from './discoveryHistory';

export function BackToMap() {
  const visit = useRef<DiscoveryVisit | null | undefined>(undefined);
  useEffect(() => {
    // Keep the visit on this narrative document as its fragment changes.
    if (visit.current === undefined) {
      visit.current = takeDiscoveryVisit(window.location.pathname) ?? null;
    }
  }, []);

  return (
    <Link
      href="/#places"
      rel="noopener"
      className="text-sm underline"
      onClick={(event) => {
        if (visit.current && isSameTabActivation(event.nativeEvent)) {
          stageDiscoveryVisit(visit.current, '/#places');
        }
      }}
    >
      Back to map
    </Link>
  );
}
