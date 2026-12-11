function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(re);
  if (!m) return '';
  return m[1]
    .replace(/^<!\[CDATA\[/, '')
    .replace(/\]\]>$/, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export default async function handler(req: { query?: Record<string, string>; url?: string }, res: any) {
  try {
    let q = req.query?.q || '';
    if (!q && req.url) {
      const u = new URL(req.url, 'http://localhost');
      q = u.searchParams.get('q') || '';
    }
    const query = q.trim() || 'Career India';
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;

    const response = await fetch(rssUrl, {
      headers: { 'User-Agent': 'CareerMitra/1.0' },
    });
    if (!response.ok) {
      return res.status(502).json({ items: [], error: 'Failed to fetch Google News RSS' });
    }

    const xml = await response.text();
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const items = itemMatches.slice(0, 12).map((itemXml) => ({
      title: extractTag(itemXml, 'title'),
      link: extractTag(itemXml, 'link'),
      pubDate: extractTag(itemXml, 'pubDate'),
      source: extractTag(itemXml, 'source') || 'Google News',
      interest: query,
    }));

    return res.status(200).json({ items });
  } catch (err: any) {
    return res.status(500).json({ items: [], error: err?.message || 'Unknown error' });
  }
}
