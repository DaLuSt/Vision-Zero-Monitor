import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

const ROOT = resolve(import.meta.dirname, '..');
const SITE = 'https://dalust.github.io/Vision-Zero-Monitor/';
/** Zenodo DOI of the data record, all versions (the software has its own, see src/lib/site.ts). */
const DOI = 'https://doi.org/10.5281/zenodo.25611788';

const read = (path: string) => JSON.parse(readFileSync(resolve(ROOT, path), 'utf-8'));

const size = (path: string) => `${statSync(resolve(ROOT, 'public', path)).size} B`;

interface Resource { name: string; path: string; title: string; description: string }

/** schema.org description of the dataset, built from the published files so that it cannot go stale. */
export function datasetDescription() {
  const observations: { period: string }[] = read('public/data/observations.json').observations;
  const periods = observations.map((o) => o.period).sort();
  const resources: Resource[] = read('public/data/csv/datapackage.json').resources;
  const sources: { publisher: string; title: string; url: string }[] = read('public/data/metadata.json').sources;
  const countries: { name: string; eu_member: boolean }[] = read('public/data/countries.json').countries;
  const updated = ['observations', 'legislation', 'commitments', 'preliminary']
    .map((f): string => read(`public/data/${f}.json`).generated_at).sort().at(-1);
  const json = [
    ['observations', 'Road deaths, rates and population'],
    ['breakdowns', 'Road deaths by category'],
    ['preliminary', 'Preliminary road deaths'],
    ['commitments', 'Policy commitments with quotes and targets'],
    ['legislation', 'EU road safety legislation and proposals'],
    ['metadata', 'Sources, coverage and validation'],
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${SITE}#dataset`,
    name: 'Vision Zero Monitor: EU road safety statistics, legislation and commitments',
    alternateName: 'Vision Zero Monitor',
    description:
      'Official road death statistics for the European Union, its 27 Member States and four countries that are not EU Member States by year, with rates per million inhabitants and breakdowns by road user, vehicle, age, sex and type of road (Eurostat); a register of EU road safety legislation and proposals (EUR-Lex); and EU, global and national road safety targets. Every value has its source, status and retrieval date. Missing values are left empty, never estimated.',
    url: SITE,
    identifier: DOI,
    sameAs: DOI,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isAccessibleForFree: true,
    inLanguage: 'en',
    creator: { '@type': 'Person', name: 'Daan Steur', url: 'https://github.com/DaLuSt' },
    publisher: { '@type': 'Organization', name: 'Vision Zero Monitor', url: SITE },
    datePublished: '2026-10-17', // first release (v1.0.0)
    keywords: ['road safety', 'road deaths', 'traffic fatalities', 'Vision Zero', 'European Union', 'Eurostat', 'open data'],
    dateModified: updated,
    temporalCoverage: `${periods[0]}/${periods.at(-1)}`,
    spatialCoverage: ['European Union', ...countries.filter((c) => !c.eu_member).map((c) => c.name)]
      .map((name) => ({ '@type': 'Place', name })),
    variableMeasured: ['Road deaths', 'Road deaths per million inhabitants', 'Average population'],
    isBasedOn: [...new Set(sources.map((s) => s.url)), 'https://eur-lex.europa.eu/'],
    distribution: [
      ...resources.map((r) => ({
        '@type': 'DataDownload', name: `${r.title} (CSV)`, description: r.description,
        encodingFormat: 'text/csv', contentUrl: `${SITE}data/csv/${r.path}`, contentSize: size(`data/csv/${r.path}`),
      })),
      ...json.map(([file, title]) => ({
        '@type': 'DataDownload', name: `${title} (JSON)`,
        encodingFormat: 'application/json', contentUrl: `${SITE}data/${file}.json`, contentSize: size(`data/${file}.json`),
      })),
    ],
  };
}

/** Puts the dataset description in the page and serves the JSON Schemas at their own `$id`. */
export function openData(): Plugin {
  return {
    name: 'open-data',
    transformIndexHtml: () => [{
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: JSON.stringify(datasetDescription()).replace(/</g, '\\u003c'),
      injectTo: 'head',
    }],
    generateBundle() {
      for (const file of readdirSync(resolve(ROOT, 'schemas')).filter((f) => f.endsWith('.json'))) {
        this.emitFile({ type: 'asset', fileName: `schemas/${file}`, source: readFileSync(resolve(ROOT, 'schemas', file)) });
      }
    },
  };
}
