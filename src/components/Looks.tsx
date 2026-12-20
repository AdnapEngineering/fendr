import type { Car } from '../lib/catalog';
import { listed, lookLabel, PERSONALITIES } from '../lib/labels';
import { looks, type Answer } from '../lib/taste';

/** Most looks to show. More would be a report, not an insight. */
const MOST = 4;

/** What the looks someone liked say about them, half for fun, with the counts behind it. */
export function Looks({ answers, shared }: { answers: Answer<Car>[]; shared: boolean }) {
  const { seen, top } = looks(answers);
  if (!top) return null;
  const { name, line } = PERSONALITIES[top];
  // Only what they liked more than cars in general: 2 of 6 is not a look someone likes.
  const overall = answers.filter(({ liked }) => liked).length / answers.length;
  const liked = seen.filter(look => look.liked / look.seen > overall).slice(0, MOST);
  const never = seen.filter(look => !look.liked).map(({ trait }) => trait);
  return (
    <section className="mb-10 lg:max-w-[26rem]">
      <h2 className="font-semibold">{shared ? 'Their car personality' : 'Your car personality'}</h2>
      <p className="mt-1 text-2xl leading-tight font-extrabold tracking-tight">{name}</p>
      <p className="mt-1">{line}</p>
      <dl className="mt-4 grid gap-2.5">
        {liked.map(({ trait, liked, seen }) => (
          <div key={trait} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3">
            <dt>{lookLabel(trait)}</dt>
            <dd className="order-last font-bold">
              {liked} of {seen}
            </dd>
            <dd aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-reflector"
                style={{ width: `${(100 * liked) / seen}%` }}
              />
            </dd>
          </div>
        ))}
      </dl>
      {never.length > 0 && (
        <p className="mt-3 text-sm text-gravel">
          {shared ? 'They' : 'You'} passed on everything {listed(never, 'or')}.
        </p>
      )}
    </section>
  );
}
