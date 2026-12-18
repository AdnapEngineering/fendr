import { readFileSync } from 'node:fs';
import { parseOutcomes, totals, type Outcome } from '../src/lib/people-test';

// Adds up what testers sent back from /test. Paste their messages into testers.txt, which git
// ignores, and put the totals in PLAN.md.
const file = process.argv[2] ?? 'testers.txt';
const { outcomes, unread } = parseOutcomes(readFileSync(file, 'utf8'));
if (unread) console.warn(`Could not read ${unread} of the answers in ${file}. Check them by hand.`);
if (!outcomes.length) throw new Error(`No test answers in ${file}`);

const share = ({ liked, of }: { liked: number; of: number }) =>
  of ? `${liked} of ${of} (${Math.round((100 * liked) / of)}%)` : 'none rated';
const count = (kind: Outcome['kind']) => outcomes.filter(each => each.kind === kind).length;
console.log(`People: ${outcomes.length}`);
console.log(
  `Results: ${count('body')} body style, ${count('trait')} trait, ${count('price')} price`
);
console.log(`No clear pattern: ${share({ liked: count('none'), of: outcomes.length })}`);

// Apart, because a guess is not expected to do as well as a suggestion from a clear pattern.
for (const [name, some] of [
  ['With a clear pattern', outcomes.filter(({ kind }) => kind !== 'none')],
  ['With only a guess', outcomes.filter(({ kind }) => kind === 'none')],
] as const) {
  if (!some.length) continue;
  const { suggestions, random } = totals(some);
  console.log(`${name}: liked ${share(suggestions)} suggested, ${share(random)} random`);
}
