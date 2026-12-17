// /llms.txt (https://llmstxt.org): a plain-Markdown map of the site for AI assistants
// and answer engines. Built from the same content as the pages, so it never drifts.
import { posts, seo, site, categoryBySlug } from '../lib/data';
import { liveLangs, postIn, DEFAULT_LANG } from '../lib/i18n';
import { appRelease, androidVersion, megabytes } from '../lib/app-release';

const abs = (path: string) => new URL(path, site.origin).href;
const describe = (path: string, fallback = '') => {
  const s = seo[path];
  const d = s?.meta.find((m) => 'name' in m && m.name === 'description')?.content;
  return (d || fallback).replace(/\s+/g, ' ').trim();
};
const titleOf = (path: string, fallback: string) => (seo[path]?.title || fallback).replace(/\s+/g, ' ').trim();
const link = (path: string, title: string, desc: string) => `- [${title}](${abs(path)})${desc ? `: ${desc}` : ''}`;

export function GET() {
  const guides = posts.filter((p) => p.layout === 'custom');
  const articles = posts.filter((p) => p.layout !== 'custom');
  const langs = liveLangs().filter((l) => l.code !== DEFAULT_LANG);
  const rel = appRelease();

  const lines = [
    `# ${site.name}`,
    '',
    `> A free 25-question test that scores how likeable you come across, overall and across 9 dimensions: first impressions, communication, positivity, empathy, emotional intelligence, kindness, reliability, trustworthiness and social skills. It takes about 5 minutes, needs no sign-up, and the answers stay in the visitor's browser. The site also publishes guides and articles on the psychology of likeability, in English and ${langs.length} other languages.`,
    '',
    'Key facts:',
    '- Free, no account, about 5 minutes; 25 questions, each answered on a 4-point scale.',
    '- Results: an overall percentage with a band (from "Needs work" to "Exceptional"), a score for each of the 9 dimensions with feedback, a radar chart, the top strength and the area to focus on.',
    '- It is a self-reflection tool, not a clinical or diagnostic assessment.',
    `- Available in ${langs.length + 1} languages; each language has its own URL prefix (for example /es/, /ar/, /ja/).`,
    '',
    '## Take the test',
    '',
    link('/', 'Likeable Person Test (online)', describe('/', 'The free 25-question test, in the browser.')),
    ...(rel
      ? [
          link(
            // The homepage section, not /app/ (kept out of search on purpose).
            '/#get-app',
            'Android app',
            `The same test as a free Android app (version ${rel.version}, ${megabytes(rel.size)} MB, Android ${androidVersion(rel.minSdk)} or newer): results saved on the phone, works offline, no ads.`,
          ),
        ]
      : []),
    '',
    '## Guides',
    '',
    ...guides.map((p) => link(p.path, titleOf(p.path, p.title), describe(p.path, p.excerpt))),
    '',
    '## Articles',
    '',
    ...articles.map((p) => {
      const cat = categoryBySlug(p.categories[0])?.name;
      return link(p.path, titleOf(p.path, p.title), describe(p.path, p.excerpt) + (cat ? ` (${cat})` : ''));
    }),
    '',
    '## Other languages',
    '',
    ...langs.map((l) => {
      const n = posts.filter((p) => postIn(l.code, p.slug)).length;
      return `- [${l.name} (${l.english})](${abs(`/${l.code}/`)}): the test${n ? ` and ${n} translated articles` : ''}`;
    }),
    '',
    '## Optional',
    '',
    link('/blog/', 'Blog', 'Every article, newest first.'),
    link('/about/', 'About', 'Who runs the site.'),
    link('/privacy-policy/', 'Privacy Policy', 'What the site and the app collect (answers stay on the device; analytics only with consent).'),
    link('/terms-conditions/', 'Terms & Conditions', ''),
    link('/sitemap/', 'Sitemap', 'Every page on the site, grouped by topic.'),
    `- [XML sitemap](${abs('/sitemap.xml')}): every page in every language.`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
