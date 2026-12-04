export function withoutSiteAddress(text: string, address: string) {
  if (!address.trim()) return text;
  const literal = address.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const street = literal.replace(/ St(?:reet)?$/i, ' St(?:reet)?');
  const wholeAddress = new RegExp(`(?<![\\p{L}\\p{N}_])${street}(?![\\p{L}\\p{N}_])`, 'giu');
  return text.replace(wholeAddress, '[address withheld]');
}
