import type { Site } from '@sagas/contracts';

export function withoutSiteAddress(text: string, address: string) {
  if (!address.trim()) return text;
  const literal = address.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(literal, 'gi'), '[address withheld]');
}

export function publicSiteNames(site: Pick<Site, 'name' | 'aka' | 'address'>) {
  const safe = (value: string) =>
    withoutSiteAddress(value, site.address) === value;
  const aliases = site.aka.filter((alias) => alias.trim() && safe(alias));
  const name = safe(site.name) ? site.name : aliases.shift() ?? 'Archived place';
  return { name, aka: aliases };
}
