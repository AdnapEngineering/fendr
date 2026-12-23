import { fork } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { carNumbers } from '../data/car-numbers';
import { cars } from '../data/cars';
import { groupLabel, standoutLabel } from '../src/lib/labels';
import {
  chanceOf,
  CLEAR_CUT,
  LESS_CLEAR,
  PERSONAS,
  randomSwiper,
  type Persona,
  type Rates,
} from '../src/lib/personas';
import { decodeSwipes } from '../src/lib/share';
import { simulate } from '../src/lib/simulate';
import {
  CHECK_CARDS,
  checking,
  favorites,
  guesses,
  inGroup,
  LAST_RESULT,
  results,
  RULES,
  sameGroup,
  standouts,
  withRules,
  type Answer,
  type Rules,
  type TasteCar,
} from '../src/lib/taste';

// Measures the taste engine on made-up people, with seeds the tests don't use, then replays what
// real testers sent. Run before and after a change to the engine and put both tables in the pull
// request. Options:
//   --rules '{"clear":5.1}'   try other bars from RULES in src/lib/taste.ts without editing it
//   --people 400              made-up people of each kind; --random 2000 random swipers per rate
//   --only oneLook,tester1    only some kinds, by their key in src/lib/personas.ts
//   --testers testers.txt     where the testers' share links are; it is not in git

/** Far from the tests' seeds (deck * 977 + 3), so the lab can't pass by fitting them. */
const FRESH = 1_000_003;
/** The most random swipers may be fooled. 9% leaves room under the tests' 10%. */
const RANDOM_LIMIT = 0.09;
const RANDOM_RATES = [0.2, 0.35, 0.5, 0.65];
/**
 * Shown, but left out of the averages that judge a change: Justin chose on 2026-12-23 that results
 * stop naming prices, and whether "anything but plain" can be a result is still his to decide.
 */
const NOT_AVERAGED = new Set(['onePrice', 'notPlain']);

type Run = { key: string; rates: Rates };
type Task = { rules: Partial<Rules>; runs: Run[]; people: [run: number, person: number][] };
type Outcome = {
  run: number;
  /** The swipe the results came at, or null if none came by 20, or by 26 with the check. */
  at: number | null;
  /** Whether the top group named is one of theirs. Null with no result, or nothing to name. */
  right: boolean | null;
  /** Whether at least half the deck's cars in each group named are ones they want. */
  fits: boolean | null;
  /** How likely they are to like the cars they are shown at the end, on average. */
  shown: number | null;
  /** How likely they are to like an unseen car, on average. */
  random: number | null;
};

const personaOf = (key: string): Persona =>
  key.startsWith('random:')
    ? randomSwiper(Number(key.slice('random:'.length)))
    : PERSONAS[key as keyof typeof PERSONAS];

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** One person swipes as a tester would: results by 20, or the check of what stood out to 26. */
function play(run: Run, person: number): Omit<Outcome, 'run'> {
  const persona = personaOf(run.key);
  const chance = chanceOf(persona, person, run.rates);
  const answers = simulate(cars, FRESH + person * 977, LAST_RESULT + CHECK_CARDS, chance);
  // Once results show they stay, so the first swipe with them can be found by halves.
  const shows = (n: number) => favorites(answers.slice(0, n)).length > 0;
  let at: number | null = null;
  if (shows(LAST_RESULT)) {
    let [low, high] = [0, LAST_RESULT];
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (shows(middle)) high = middle;
      else low = middle;
    }
    at = high;
  }
  // With nothing to check, a tester stops at 20.
  const check = at === null && checking(answers.slice(0, LAST_RESULT)) !== undefined;
  if (check && favorites(answers).length) at = answers.length;
  const seen = answers.slice(0, at ?? (check ? answers.length : LAST_RESULT));
  const named = favorites(seen);

  const taste = persona.likes(person);
  const hasTaste = cars.some(taste);
  const theirs = persona.groups(person);
  const right =
    named[0] && theirs.length ? theirs.some(group => sameGroup(group, named[0]!)) : null;
  const fits =
    named.length && hasTaste
      ? named.every(group => {
          const inside = cars.filter(car => inGroup(car, group));
          return inside.filter(taste).length * 2 >= inside.length;
        })
      : null;
  const shownCars = named.length
    ? results(cars, seen).flatMap(({ suggestions }) => suggestions.map(({ car }) => car))
    : guesses(cars, seen).map(({ car }) => car);
  const ids = new Set(seen.map(({ car }) => car.id));
  const unseen = cars.filter(car => !ids.has(car.id));
  const liking = (some: TasteCar[]) => (hasTaste && some.length ? average(some.map(chance)) : null);
  return { at, right, fits, shown: liking(shownCars), random: liking(unseen) };
}

function child() {
  process.once('message', ({ rules, runs, people }: Task) => {
    const outcomes = withRules(rules, () =>
      people.map(([run, person]): Outcome => ({ run, ...play(runs[run]!, person) }))
    );
    process.send!(outcomes, () => process.exit(0));
  });
}

async function measure(task: Task, workers: number): Promise<Outcome[]> {
  const size = Math.ceil(task.people.length / workers);
  const script = fileURLToPath(import.meta.url);
  const parts = Array.from({ length: workers }, (_, i) =>
    task.people.slice(i * size, (i + 1) * size)
  ).filter(part => part.length);
  const done = await Promise.all(
    parts.map(
      people =>
        new Promise<Outcome[]>((resolve, reject) => {
          const worker = fork(script, ['--child'], { execArgv: process.execArgv });
          worker.once('message', outcomes => resolve(outcomes as Outcome[]));
          worker.once('error', reject);
          worker.once('exit', code => code && reject(new Error(`A worker stopped with ${code}`)));
          worker.send({ ...task, people });
        })
    )
  );
  return done.flat();
}

const percent = (share: number, digits = 0) =>
  Number.isNaN(share) ? '-' : `${(share * 100).toFixed(digits)}%`;
const ratesLabel = ([inside, outside]: Rates) => `${inside * 100}/${outside * 100}`;

type Summary = { by20: number; by26: number };

function summary(outcomes: Outcome[]) {
  const share = (test: (outcome: Outcome) => boolean | null) => {
    const some = outcomes.filter(outcome => test(outcome) !== null);
    return some.filter(test).length / some.length;
  };
  const both = outcomes.filter(({ shown, random }) => shown !== null && random !== null);
  return {
    by20: share(({ at }) => at !== null && at <= LAST_RESULT),
    by26: share(({ at }) => at !== null),
    right: share(({ right }) => right),
    fits: share(({ fits }) => fits),
    shown: average(both.map(({ shown }) => shown!)),
    random: average(both.map(({ random }) => random!)),
  };
}

function personaTable(title: string, rows: { run: Run; outcomes: Outcome[] }[]) {
  if (!rows.length) return;
  console.log(`\n### ${title}\n`);
  console.log(
    '| Who | Likes | By 20 | By 26 | Top group theirs | Groups mostly theirs | Liked of shown | Liked of random |'
  );
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  const summaries: Summary[] = [];
  for (const { run, outcomes } of rows) {
    const found = summary(outcomes);
    const averaged = !NOT_AVERAGED.has(run.key);
    if (averaged) summaries.push(found);
    console.log(
      `| ${personaOf(run.key).name}${averaged ? '' : ' (not averaged)'} | ${ratesLabel(run.rates)} | ${percent(found.by20)} | ${percent(
        found.by26
      )} | ${percent(found.right)} | ${percent(found.fits)} | ${percent(found.shown)} | ${percent(
        found.random
      )} |`
    );
  }
  console.log(
    `| **Average** | | **${percent(average(summaries.map(s => s.by20)))}** | **${percent(
      average(summaries.map(s => s.by26))
    )}** | | | | |`
  );
}

function randomTable(rows: { run: Run; outcomes: Outcome[] }[]) {
  if (!rows.length) return;
  console.log(`\n### Random swipers, who should get no result\n`);
  console.log('| Likes | People | By 20 | By 26 |');
  console.log('| --- | --- | --- | --- |');
  let worst = 0;
  for (const { run, outcomes } of rows) {
    const { by20, by26 } = summary(outcomes);
    worst = Math.max(worst, by20, by26);
    const flag = (share: number) => `${percent(share, 1)}${share > RANDOM_LIMIT ? ' over' : ''}`;
    console.log(
      `| ${percent(run.rates[0])} | ${outcomes.length} | ${flag(by20)} | ${flag(by26)} |`
    );
  }
  console.log(
    `\nAt most ${percent(worst, 1)} fooled, against a limit of ${percent(RANDOM_LIMIT)}: ${
      worst <= RANDOM_LIMIT ? 'within it' : 'OVER IT'
    }.`
  );
}

/** What each tester who sent a share link would get now. A check only: never tune to it. */
function replay(file: string) {
  console.log('\n### Testers, replayed\n');
  if (!existsSync(file)) return console.log(`No ${file} here, so no testers to replay.`);
  const numbered = cars.map(car => ({ ...car, number: carNumbers[car.id]! }));
  const byId = new Map(numbered.map(car => [car.id, car]));
  const links = readFileSync(file, 'utf8').match(/https?:\/\/\S+#\S+/g) ?? [];
  if (!links.length) return console.log(`No share links in ${file}.`);
  for (const [i, link] of links.entries()) {
    const answers: Answer[] = (decodeSwipes(link, numbered) ?? []).flatMap(({ car, liked }) => {
      const found = byId.get(car);
      return found ? [{ car: found, liked }] : [];
    });
    if (!answers.length) {
      console.log(`- Link ${i + 1}: could not be read.`);
      continue;
    }
    const first = answers.slice(0, LAST_RESULT);
    const named = (some: Answer[]) => favorites(some).map(groupLabel).join(', ') || 'no pattern';
    const out = standouts(first).map(standoutLabel).join(', ');
    const liked = answers.filter(answer => answer.liked).length;
    const later = answers.length > LAST_RESULT ? ` By ${answers.length}: ${named(answers)}.` : '';
    console.log(
      `- Link ${i + 1}: ${answers.length} swipes, ${liked} liked. By 20: ${named(first)}${
        out ? ` (stood out: ${out})` : ''
      }.${later}`
    );
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      people: { type: 'string', default: '400' },
      random: { type: 'string', default: '2000' },
      rules: { type: 'string', default: '{}' },
      only: { type: 'string' },
      testers: { type: 'string', default: 'testers.txt' },
      // Two threads share a core on most machines, and more workers than cores was no faster.
      workers: { type: 'string', default: String(Math.max(1, availableParallelism() / 2)) },
    },
  });
  const changes = JSON.parse(values.rules) as Partial<Rules>;
  const rules: Partial<Rules> = changes.extra
    ? { ...changes, extra: { ...RULES.extra, ...changes.extra } }
    : changes;
  const only = values.only?.split(',');
  const keys = Object.keys(PERSONAS).filter(key => !only || only.includes(key));
  const runs: Run[] = [
    ...keys.flatMap(key => {
      const { rates } = personaOf(key);
      return (rates ? [rates] : [CLEAR_CUT, LESS_CLEAR]).map(rates => ({ key, rates }));
    }),
    ...(only && !only.includes('random') ? [] : RANDOM_RATES).map((rate): Run => ({
      key: `random:${rate}`,
      rates: [rate, rate],
    })),
  ];
  const people = runs.flatMap((run, i) =>
    Array.from(
      { length: Number(run.key.startsWith('random:') ? values.random : values.people) },
      (_, person): [number, number] => [i, person]
    )
  );

  const started = performance.now();
  const outcomes = await measure({ rules, runs, people }, Number(values.workers));
  const rows = runs.map((run, i) => ({ run, outcomes: outcomes.filter(o => o.run === i) }));
  const isRandom = ({ run }: { run: Run }) => run.key.startsWith('random:');
  const fixed = ({ run }: { run: Run }) => personaOf(run.key).rates !== undefined;

  console.log(`## Taste lab`);
  console.log(`\nRules: ${JSON.stringify({ ...RULES, ...rules })}`);
  console.log(
    `Seeds from ${FRESH}, which the tests don't use. "By 26" counts results after the six cards that check what stood out, as testers get them.`
  );
  personaTable(
    'Clear-cut people',
    rows.filter(row => !isRandom(row) && !fixed(row) && row.run.rates === CLEAR_CUT)
  );
  personaTable(
    'Less clear-cut people, and the shapes of the first three testers',
    rows.filter(row => !isRandom(row) && (fixed(row) || row.run.rates === LESS_CLEAR))
  );
  randomTable(rows.filter(isRandom));
  withRules(rules, () => replay(values.testers));
  console.error(
    `\n${people.length} people in ${Math.round((performance.now() - started) / 1000)}s`
  );
}

if (process.argv.includes('--child')) child();
else await main();
