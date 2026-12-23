import { z } from 'zod';
import { priceBand } from './price-band.ts';

/** Fendr only covers cars sold new in the US for at least one model year from this one on. */
export const MIN_MODEL_YEAR = 2016;

export const BODY_STYLES = [
  'compact-suv',
  'large-suv',
  'off-road-suv',
  'truck',
  'sedan',
  'hatchback',
  'coupe',
  'convertible',
  'wagon',
  'minivan',
] as const;
/**
 * How a car looks, in the words of someone seeing its photo. A look goes on a car only when the
 * photo shows it, never for its badge or what it is known for. A car gets one to three, for what
 * stands out most: a look that fits nearly every car says nothing about taste, and two that always go
 * together can't be told apart. Versions of one car, such as a coupe and its convertible, share their
 * looks.
 */
export const TRAITS = [
  // Low, wide and aggressive: big wheels, vents, a short tail.
  'sporty',
  // Built for rough ground: high clearance, chunky tires, plastic cladding.
  'rugged',
  // Upright and square: flat sides, a flat roof, an upright nose and tail.
  'boxy',
  // Smooth, flowing lines: a sloping roof, a rounded nose, few hard edges.
  'sleek',
  // Looks expensive in the photo: chrome, a large or ornate grille, a long hood. Not the badge.
  'luxurious',
  // Styled after an older car: round lamps, classic shapes, old badges.
  'retro',
  // Ahead of its time: light bars, unusual shapes, little or no grille.
  'futuristic',
  // Plain: nothing stands out.
  'understated',
] as const;
export const SIZES = ['small', 'midsize', 'large'] as const;
export const FUELS = ['gas', 'hybrid', 'plug-in hybrid', 'electric', 'diesel'] as const;

export type BodyStyle = (typeof BODY_STYLES)[number];
export type Trait = (typeof TRAITS)[number];
export type Size = (typeof SIZES)[number];
export type Fuel = (typeof FUELS)[number];

const unique = (values: readonly unknown[]) => new Set(values).size === values.length;

/** One car as written by hand in data/cars.ts. */
export const carSchema = z
  .strictObject({
    /** Permanent: saved swipes refer to it, so never rename or reuse one. */
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    make: z.string().min(1),
    model: z.string().min(1),
    /** First US model year of the generation in the photo. */
    firstYear: z.int().min(1980),
    /** Last US model year of that generation, or null while it is still sold new. */
    lastYear: z.int().nullable(),
    body: z.enum(BODY_STYLES),
    size: z.enum(SIZES),
    /** The most seats offered on any version. */
    seats: z.int().min(2).max(9),
    /** What it can be bought new with today, or for a discontinued car, what it was sold with. */
    fuels: z.array(z.enum(FUELS)).min(1).refine(unique, 'Fuels repeat'),
    /** Dollars for the cheapest version with delivery: today's, or in its last year if no longer sold. */
    startsAt: z.int().min(10_000).max(400_000),
    /** The range that falls in; see priceBand. */
    price: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    traits: z.array(z.enum(TRAITS)).min(1).max(4).refine(unique, 'Traits repeat'),
    /** US model year the photo shows. Looks can change partway through a generation. */
    photoYear: z.int(),
    /** File name on Wikimedia Commons, without the "File:" prefix. */
    photoFile: z.string().min(1),
    /** Describes the photo for people who cannot see it. */
    photoAlt: z.string().min(10),
    /** What most people picture when they think of its body style. The first card of a style is one. */
    typical: z.literal(true).optional(),
    /** Few people would thank us for it, so it is suggested after others that fit about as well. */
    suggestLast: z.literal(true).optional(),
  })
  .refine(car => car.price === priceBand(car.startsAt), {
    message: 'Is not the range its starting price falls in',
    path: ['price'],
  })
  .refine(car => car.lastYear === null || car.lastYear >= MIN_MODEL_YEAR, {
    message: `Not sold new in the US since ${MIN_MODEL_YEAR}`,
    path: ['lastYear'],
  })
  .refine(car => car.lastYear === null || car.lastYear >= car.firstYear, {
    message: 'Ends before it starts',
    path: ['lastYear'],
  })
  .refine(car => car.photoYear >= car.firstYear && car.photoYear <= (car.lastYear ?? Infinity), {
    message: 'Photo is from another generation',
    path: ['photoYear'],
  });

/**
 * A model outside the deck, as written in data/models.ts. It is described the same way as a deck
 * car so that both are scored alike, but needs no photo.
 */
export const modelSchema = z.strictObject({
  id: carSchema.shape.id,
  make: carSchema.shape.make,
  model: carSchema.shape.model,
  /** Last US model year, or null while it is still sold new. */
  lastYear: z.int().min(MIN_MODEL_YEAR).nullable(),
  body: carSchema.shape.body,
  size: carSchema.shape.size,
  seats: carSchema.shape.seats,
  fuels: carSchema.shape.fuels,
  startsAt: carSchema.shape.startsAt,
  price: carSchema.shape.price,
  traits: z.array(z.enum(TRAITS)).min(1).max(4).refine(unique, 'Traits repeat'),
});
export type Model = z.infer<typeof modelSchema>;

/** Credit for one photo, written by scripts/build-photos.ts from Commons' own records. */
export const photoSchema = z.strictObject({
  /** The Commons file this credit is for, so a swapped photo cannot keep the old credit. */
  file: z.string().min(1),
  author: z.string().min(1),
  license: z.string().min(1),
  /** Null for public-domain photos, which have no license page to link to. */
  licenseUrl: z.url().nullable(),
  sourceUrl: z.url(),
  width: z.int().positive(),
  height: z.int().positive(),
});

export type CarInput = z.input<typeof carSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type CatalogCar = z.infer<typeof carSchema> & { photo: Photo };
/** A car as the app sees it. */
export type Car = CatalogCar & {
  /** Stands for the car in a results link. From data/car-numbers.ts. */
  number: number;
  photoUrl: string;
  /** A tiny blurred copy, only for a photo too wide to fill its space on the card. */
  backdrop?: string;
};

/**
 * Checks the hand-written cars and joins each to its photo credit. Throws one error listing
 * every problem, so a bad catalog stops the build.
 */
export function buildCatalog(cars: unknown[], photos: Record<string, unknown>): CatalogCar[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  const catalog: CatalogCar[] = [];

  for (const [index, input] of cars.entries()) {
    const name = (input as { id?: string } | null)?.id ?? `car #${index + 1}`;
    const car = carSchema.safeParse(input);
    if (!car.success) {
      for (const issue of car.error.issues) {
        problems.push(`${name}: ${issue.path.join('.')} ${issue.message}`);
      }
      continue;
    }
    if (seen.has(car.data.id)) problems.push(`${name}: id is used twice`);
    seen.add(car.data.id);

    const photo = photoSchema.safeParse(photos[car.data.id]);
    if (!photo.success) {
      problems.push(`${name}: photo credit is missing or incomplete; run npm run photos`);
    } else if (photo.data.file !== car.data.photoFile) {
      problems.push(`${name}: photo credit is for a different file; run npm run photos`);
    } else {
      catalog.push({ ...car.data, photo: photo.data });
    }
  }

  if (problems.length) throw new Error(`The catalog has problems:\n- ${problems.join('\n- ')}`);
  return catalog;
}
