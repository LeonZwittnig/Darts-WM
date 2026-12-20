// Abruf des Wikipedia-Artikels. Die API erlaubt mit origin=* den Abruf aus dem Browser.
export const WIKI_TITLE = '2027_PDC_World_Darts_Championship';
export const WIKI_URL =
  'https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content%7Ctimestamp&rvslots=main' +
  `&titles=${WIKI_TITLE}&format=json&formatversion=2&redirects=1&origin=*`;
export const WIKI_PAGE = `https://en.wikipedia.org/wiki/${WIKI_TITLE}`;

export async function fetchWikitext(): Promise<{ text: string; revision: number }> {
  const res = await fetch(WIKI_URL);
  if (!res.ok) throw new Error(`Wikipedia HTTP ${res.status}`);
  const data = await res.json();
  const rev = data?.query?.pages?.[0]?.revisions?.[0];
  const text = rev?.slots?.main?.content;
  if (typeof text !== 'string') throw new Error('Wikipedia-Artikel nicht gefunden');
  return { text, revision: Date.parse(rev.timestamp) };
}
