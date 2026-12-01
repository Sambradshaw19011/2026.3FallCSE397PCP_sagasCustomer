'use client';

import Link from 'next/link';

import { isSameTabActivation } from './discoveryHistory';

export function BackToMap() {
  return (
    <Link
      href="/#places"
      className="text-sm underline"
      onClick={(event) => {
        if (
          !isSameTabActivation(event.nativeEvent) ||
          window.history.length < 2
        )
          return;
        if (!document.referrer) return;
        const previous = new URL(document.referrer);
        if (
          previous.origin === window.location.origin &&
          previous.pathname === '/'
        ) {
          event.preventDefault();
          window.history.back();
        }
      }}
    >
      Back to map
    </Link>
  );
}
