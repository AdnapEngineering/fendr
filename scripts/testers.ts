import { readFileSync } from 'node:fs';
import { parseOutcomes, summary } from '../src/lib/people-test';

// Adds up what testers sent back from /test. Paste their messages into testers.txt, which git
// ignores, and put the totals in PLAN.md.
const file = process.argv[2] ?? 'testers.txt';
const { people, kinds, suggestions, random } = summary(parseOutcomes(readFileSync(file, 'utf8')));
if (!people) throw new Error(`No test answers in ${file}`);

const percent = (part: number, whole: number) =>
  whole ? `${Math.round((100 * part) / whole)}%` : 'none rated';
console.log(`People: ${people}`);
console.log(
  `Results: ${kinds.body} body style, ${kinds.trait} trait, ${kinds.price} price, ` +
    `${kinds.none} no clear pattern (${percent(kinds.none, people)})`
);
console.log(
  `Suggestions liked: ${suggestions.liked} of ${suggestions.of} (${percent(suggestions.liked, suggestions.of)})`
);
console.log(
  `Random cars liked: ${random.liked} of ${random.of} (${percent(random.liked, random.of)})`
);
