// JSON-LD builders (05-spec §7). No `image` property: there is no photo.
import { getSite, type Locale } from './content.ts';
import { SITE_URL } from './env.ts';

export function personGraph(locale: Locale = 'en') {
  const { person, links, seo } = getSite(locale);
  const personNode: Record<string, unknown> = {
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: person.name,
    alternateName: person.alternateName,
    jobTitle: person.jobTitle,
    url: `${SITE_URL}/`,
    sameAs: [links.github, links.linkedin],
    knowsAbout: person.knowsAbout,
    knowsLanguage: person.knowsLanguage,
    description: seo.description,
  };
  if (person.worksFor) personNode.worksFor = { '@type': 'Organization', name: person.worksFor };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      personNode,
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: person.name,
        publisher: { '@id': `${SITE_URL}/#person` },
        inLanguage: locale,
      },
    ],
  };
}

/** Serialise for a <script type="application/ld+json"> block; `<` is escaped. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
