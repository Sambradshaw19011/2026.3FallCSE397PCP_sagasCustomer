export interface MapCamera {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
}

export interface DiscoveryVisit {
  version: 1;
  slug: string;
  source: 'pin' | 'list';
  query: string;
  areaFilterEnabled: boolean;
  camera?: MapCamera;
}

function within(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && value >= min && value <= max;
}

function isCamera(value: unknown): value is MapCamera {
  if (!value || typeof value !== 'object' || !('center' in value)) return false;
  const { center } = value;
  return (
    Array.isArray(center) &&
    center.length === 2 &&
    within(center[0], -180, 180) &&
    within(center[1], -90, 90) &&
    'zoom' in value &&
    within(value.zoom, 0, 22) &&
    'bearing' in value &&
    within(value.bearing, -180, 180) &&
    'pitch' in value &&
    within(value.pitch, 0, 85)
  );
}

export function readDiscoveryVisit(): DiscoveryVisit | undefined {
  const state: unknown = window.history.state;
  if (!state || typeof state !== 'object' || !('sagasDiscovery' in state))
    return;
  const visit = state.sagasDiscovery;
  if (
    !visit ||
    typeof visit !== 'object' ||
    !('version' in visit) ||
    visit.version !== 1 ||
    !('slug' in visit) ||
    typeof visit.slug !== 'string' ||
    !('source' in visit) ||
    (visit.source !== 'list' && visit.source !== 'pin') ||
    !('query' in visit) ||
    typeof visit.query !== 'string' ||
    !('areaFilterEnabled' in visit) ||
    typeof visit.areaFilterEnabled !== 'boolean'
  )
    return;

  return {
    version: 1,
    slug: visit.slug,
    source: visit.source,
    query: visit.query,
    areaFilterEnabled: visit.areaFilterEnabled,
    camera:
      'camera' in visit && isCamera(visit.camera) ? visit.camera : undefined,
  };
}

export function saveDiscoveryVisit(visit: DiscoveryVisit) {
  try {
    window.history.replaceState(
      { ...window.history.state, sagasDiscovery: visit },
      '',
    );
  } catch {
    // The native link still works when browser history writes are unavailable.
  }
}

export function isSameTabActivation(event: MouseEvent) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
