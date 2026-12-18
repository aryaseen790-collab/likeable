// RSS sitemap, recreating the /sitemap.rss that All in One SEO generated on the
// old WordPress site (Google accepts RSS 2.0 as a sitemap format). Lists every
// article in every language, most recently updated first.
import { posts as enPosts, site } from '../lib/data';
import { liveLangs, postIn, langOf } from '../lib/i18n';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const date = (d: string) => new Date(d.endsWith('Z') ? d : `${d}Z`).toUTCString();

export function GET() {
  const items = liveLangs()
    .flatMap((l) => enPosts.map((p) => postIn(l.code, p.slug)).filter((p) => p !== null))
    .sort((a, b) => b.modified.localeCompare(a.modified)); // stable: English first, then site language order
  const body = items
    .map((p) => {
      const url = new URL(p.path, site.origin).href;
      return `\t\t<item>\n\t\t\t<guid isPermaLink="true">${url}</guid>\n\t\t\t<link>${url}</link>\n\t\t\t<title>${esc(p.title)}</title>\n\t\t\t<pubDate>${date(p.modified)}</pubDate>\n\t\t\t<dc:language>${langOf(p.lang).tag}</dc:language>\n\t\t</item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
\t<channel>
\t\t<title>${esc(site.name)}</title>
\t\t<link>${site.origin}/</link>
\t\t<description>${esc(site.tagline)}</description>
\t\t<atom:link href="${site.origin}/sitemap.rss" rel="self" type="application/rss+xml"/>
\t\t<lastBuildDate>${date(items[0].modified)}</lastBuildDate>
${body}
\t</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
