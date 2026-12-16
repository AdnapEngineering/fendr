import { readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { cars } from '../data/cars';
import photos from '../data/photos.json';
import sources from '../data/sources.json';
import { BODY_STYLES, buildCatalog, type CatalogCar } from '../src/lib/catalog';
import { BODY_LABELS, fuelLabel, priceLabel, priceTerm, yearsLabel } from '../src/lib/labels';

// Writes every car to one page that opens straight from disk, for spotting bad photos or tags.
const OUTPUT = 'review-sheet.html';

/** The specs data/sources.json has to account for, as checked or unverified. */
const FIELDS = ['firstYear', 'lastYear', 'body', 'seats', 'fuels', 'price'] as const;
const sourcesSchema = z.record(
  z.string(),
  z.strictObject({
    sources: z.array(z.strictObject({ url: z.url(), fields: z.array(z.enum(FIELDS)).min(1) })),
    unverified: z.array(z.enum(FIELDS)),
    note: z.string().optional(),
  })
);

const escape = (text: string) => text.replace(/[&<>"]/g, char => `&#${char.codePointAt(0)};`);

const catalog = buildCatalog(cars, photos);
const checks = sourcesSchema.parse(sources);

const problems: string[] = [];
for (const { id } of catalog) {
  const entry = checks[id];
  const covered = new Set([
    ...(entry?.sources.flatMap(source => source.fields) ?? []),
    ...(entry?.unverified ?? []),
  ]);
  const missing = FIELDS.filter(field => !covered.has(field));
  if (missing.length) problems.push(`${id}: ${missing.join(', ')}`);
  const both = entry?.unverified.filter(field =>
    entry.sources.some(source => source.fields.includes(field))
  );
  if (both?.length) problems.push(`${id}: ${both.join(', ')} both sourced and unverified`);
}
for (const id of Object.keys(checks)) {
  if (!catalog.some(car => car.id === id)) problems.push(`${id}: not in the catalog`);
}
if (problems.length) {
  throw new Error(`data/sources.json has problems:\n- ${problems.join('\n- ')}`);
}

function card(car: CatalogCar): string {
  const { sources: links, unverified, note } = checks[car.id]!;
  const photo = readFileSync(`public/photos/${car.id}.avif`).toString('base64');
  const rows = [
    ['Years', yearsLabel(car)],
    ['Photo shows', `${car.photoYear} model`],
    ['Size', car.size],
    ['Seats, at most', String(car.seats)],
    ['Fuels', fuelLabel(car.fuels)],
    [priceTerm(car), priceLabel(car.price)],
    ['Traits', car.traits.join(', ')],
    ['Alt text', car.photoAlt],
  ];
  const sourceLinks = links.map(
    ({ url, fields }) =>
      `<a href="${escape(url)}">${escape(new URL(url).hostname.replace(/^www\./, ''))}</a> (${fields.join(', ')})`
  );
  return `<article id="${car.id}">
<img src="data:image/avif;base64,${photo}" alt="${escape(car.photoAlt)}" width="${car.photo.width}" height="${car.photo.height}">
<h3>${escape(`${car.make} ${car.model}`)}</h3>
<dl>${rows.map(([term, value]) => `<dt>${term}</dt><dd>${escape(value!)}</dd>`).join('')}</dl>
${unverified.length ? `<p class="unverified">Unverified: ${unverified.join(', ')}</p>` : ''}
${note ? `<p>${escape(note)}</p>` : ''}
<p class="small">${sourceLinks.join('; ')}. Photo: <a href="${escape(car.photo.sourceUrl)}">${escape(car.photo.author)}</a>, ${escape(car.photo.license)}</p>
</article>`;
}

const groups = BODY_STYLES.map(body => ({ body, list: catalog.filter(car => car.body === body) }));

writeFileSync(
  OUTPUT,
  `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fendr catalog review</title>
<style>
body { font: 16px/1.4 system-ui, sans-serif; margin: 0 auto; padding: 16px; max-width: 1500px; color: #1a1a1a; background: #fff; }
nav a { margin-right: 12px; }
h2 { margin: 32px 0 12px; }
.cars { display: grid; gap: 20px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr)); }
article { border: 1px solid #ccc; border-radius: 6px; padding: 12px; }
img { width: 100%; height: auto; display: block; }
h3 { margin: 10px 0 6px; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 2px 12px; margin: 0; }
dt { color: #555; }
dd { margin: 0; }
.unverified { font-weight: 700; color: #a40000; }
.small { font-size: 13px; color: #555; overflow-wrap: anywhere; }
</style>
<h1>Fendr catalog review: ${catalog.length} cars</h1>
<nav>${groups.map(({ body, list }) => `<a href="#${body}">${BODY_LABELS[body]} (${list.length})</a>`).join(' ')}</nav>
${groups
  .map(
    ({ body, list }) =>
      `<h2 id="${body}">${BODY_LABELS[body]} (${list.length})</h2>\n<div class="cars">\n${list.map(card).join('\n')}\n</div>`
  )
  .join('\n')}
</html>
`
);
console.log(`[review-sheet] ${catalog.length} cars written to ${OUTPUT}`);
