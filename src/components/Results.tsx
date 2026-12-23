import { useEffect, useState, type ReactNode } from 'react';
import { AboutSign } from './About';
import type { Car, Model } from '../lib/catalog';
import {
  besidesLabel,
  groupLabel,
  groupPlural,
  listed,
  reasonLabel,
  resultLines,
  standoutLabel,
  startLabel,
  type ResultLine,
} from '../lib/labels';
import { FILTER_NAMES, matching, readFilters, saveFilters, type Chosen } from '../lib/filters';
import {
  canCheck,
  CHECK_CARDS,
  checking,
  guesses,
  LAST_RESULT,
  moreThatFit,
  results,
  standouts,
  type Answer,
  type Group,
  type GroupResult,
} from '../lib/taste';
import { button, heading } from './buttons';
import { CarDetails } from './CarDetails';
import { CarPhoto } from './CarPhoto';
import { ConfirmButton } from './ConfirmButton';
import { Filters } from './Filters';
import { InstallCard } from './InstallCard';
import { Looks } from './Looks';
import { ShareButton } from './ShareButton';
import { PassSign } from './signs';
import { Silhouette } from './Silhouette';

/** "5 of 6 off-road SUVs", "7 of 9 sporty cars" */
const share = ({ liked, seen, plural }: ResultLine) => `${liked} of ${seen} ${plural}`;

const groupKey = ({ kind, value }: Group) => `${kind}-${value}`;

/** A distance sign: places on the left, how many were liked on the right. */
function GroupSign({ lines, shared }: { lines: ResultLine[]; shared: boolean }) {
  return (
    <div className="guide-sign z-10 mt-5 overflow-hidden rounded-sign px-6 pt-5 pb-4 lg:max-w-[26rem]">
      <h2 className="font-semibold">{shared ? 'Cars they liked' : 'Cars you liked'}</h2>
      <dl className="mt-2 grid gap-1">
        {lines.map(({ label, body, liked }, index) => (
          <div
            key={label}
            className="flex items-center gap-3 text-xl font-extrabold min-[360px]:text-2xl"
          >
            <dt className="flex items-center gap-3">
              {/* Silhouettes are body shapes, so a trait or a price goes without one. */}
              {body && (
                <span className="arrive" style={{ animationDelay: `${index * 120}ms` }}>
                  <Silhouette body={body} className="mb-1.5 w-12 min-[360px]:w-14" />
                </span>
              )}
              {label}
            </dt>
            <dd className="ml-auto">{liked}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ResultCar({
  car,
  reason,
  level: Name = 'h4',
}: {
  car: Car;
  reason?: string;
  /** One below the heading it is under, so that no level is skipped. */
  level?: 'h3' | 'h4';
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="relative text-sm leading-snug">
      <div className="relative mb-2 aspect-[25/12] overflow-hidden rounded-md bg-slate">
        <CarPhoto car={car} loading="lazy" className="absolute inset-0 size-full object-cover" />
      </div>
      <Name className="text-base leading-tight font-bold">
        {/* Reaches over the whole tile, photo included. */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="text-left after:absolute after:inset-0"
        >
          {car.make} {car.model}
        </button>
      </Name>
      <p>{car.lastYear === null ? `From ${startLabel(car)}` : `${startLabel(car)} when new`}</p>
      {reason && <p className="text-gravel">{reason}</p>}
      {open && <CarDetails car={car} onClose={() => setOpen(false)} />}
    </li>
  );
}

/** Two to a row on a phone, four on a computer. */
const grid = 'mt-4 grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-6';

/** Rows to show before "Show all". */
const FEW = 8;

/** Models without photos, closest match first. */
function MoreModels({ group, models }: { group: Group; models: Model[] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <h3 className="mt-6 font-semibold">More that fit, closest first</h3>
      <p className="text-sm text-gravel">Starting prices when new.</p>
      <ul className="mt-2 divide-y divide-white/20 lg:columns-2 lg:gap-x-10 lg:divide-y-0">
        {models.slice(0, all ? undefined : FEW).map(car => (
          <li
            key={car.id}
            className="flex break-inside-avoid items-baseline justify-between gap-3 py-2 leading-tight lg:border-b lg:border-white/20"
          >
            <span className="font-bold">
              {car.make} {car.model}
            </span>
            <span className="shrink-0 text-right text-sm">
              {startLabel(car)}
              {car.lastYear !== null && (
                <span className="block text-gravel">sold until {car.lastYear}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {models.length > FEW && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="mt-1 min-h-11 rounded font-semibold underline"
        >
          {all ? 'Show fewer' : `Show all ${models.length} ${groupPlural(group)}`}
        </button>
      )}
    </>
  );
}

function GroupSection({
  result: { group, suggestions, shown },
  more,
  none,
  shared,
}: {
  result: GroupResult<Car>;
  more: Model[];
  /** Nothing in the group fits the filters. */
  none: boolean;
  shared: boolean;
}) {
  return (
    <section className="mb-10">
      <h2 className="flex items-center gap-3 text-2xl font-extrabold tracking-tight">
        {group.kind === 'body' && <Silhouette body={group.value} className="mb-1.5 w-14" />}
        {groupLabel(group)}
      </h2>
      {none && <p className="mt-3">Nothing more here with those filters.</p>}
      {suggestions.length > 0 && (
        <>
          <h3 className="mt-3 font-semibold">
            {shared ? 'They might also like' : 'You might also like'}
          </h3>
          <ul className={grid}>
            {suggestions.map(({ car, traits, like }) => (
              <ResultCar key={car.id} car={car} reason={reasonLabel(traits, like)} />
            ))}
          </ul>
        </>
      )}
      {more.length > 0 && <MoreModels group={group} models={more} />}
      {shown.length > 0 && (
        <>
          <h3 className="mt-6 font-semibold">Already liked</h3>
          <ul className={grid}>
            {shown.map(car => (
              <ResultCar key={car.id} car={car} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * The models outside the deck. They load with the first results and not with the page, so they
 * never slow the first card. Until then, or if they can't load, the results do without them.
 */
function useModels(): { models: Model[]; status: 'loading' | 'loaded' | 'failed' } {
  const [state, setState] = useState<ReturnType<typeof useModels>>({
    models: [],
    status: 'loading',
  });
  useEffect(() => {
    let wanted = true;
    import('../../data/models').then(
      loaded => wanted && setState({ models: loaded.models, status: 'loaded' }),
      () => wanted && setState({ models: [], status: 'failed' })
    );
    return () => {
      wanted = false;
    };
  }, []);
  return state;
}

/**
 * What the swipes say so far: the body styles, looks or prices someone likes, with cars to look at
 * next. Without a clear pattern it leads with a count of what stood out, says that it is only a hint,
 * and calls the few cars it shows a guess, so that they never look as sure as a real answer.
 */
export function ResultsView({
  cars,
  answers,
  shared = false,
  canContinue = false,
  canReload = true,
  next,
  children,
}: {
  cars: Car[];
  answers: Answer<Car>[];
  /** Whether these came in a link, and so may be someone else's. */
  shared?: boolean;
  /** Whether there are cars left to swipe. */
  canContinue?: boolean;
  /** Whether these would still be here after a reload. */
  canReload?: boolean;
  /** What to do next, right under the sign, so that nobody has to scroll past the cars for it. */
  next: ReactNode;
  /** Anything for the very end. */
  children?: ReactNode;
}) {
  const who = shared ? 'They' : 'You';
  // Someone else's results start unfiltered, and filtering them is not a choice to remember.
  const [chosen, setChosen] = useState<Chosen>(() => (shared ? {} : readFilters()));
  // When the taste itself is a price, another price would only contradict it.
  const byPrice = results(cars, answers)[0]?.group.kind === 'price';
  const names = FILTER_NAMES.filter(name => !(byPrice && name === 'price'));
  const filters = Object.fromEntries(
    names.flatMap(name => (chosen[name] ? [[name, chosen[name]]] : []))
  ) as Chosen;
  const filtering = Object.keys(filters).length > 0;
  // Only what is suggested changes: the taste comes from the swipes.
  const fitting = matching(cars, filters);
  const groups = results(fitting, answers);
  /** Whether a guess is possible without filters. */
  const canGuess = !groups.length && guesses(cars, answers).length > 0;
  const canFilter = groups.length > 0 || canGuess;
  const guessed = canGuess ? guesses(fitting, answers) : [];
  const { models, status } = useModels();
  const settled = status !== 'loading';
  const everyModel = matching([...cars, ...models], filters);
  const sections = groups.map((result, index) => ({
    result,
    more: models.length
      ? moreThatFit(
          everyModel,
          answers,
          result,
          groups.slice(0, index).map(({ group }) => group)
        )
      : [],
  }));
  const showing =
    guessed.length +
    sections.reduce((sum, { result, more }) => sum + result.suggestions.length + more.length, 0);
  const liked = answers.filter(answer => answer.liked).map(({ car }) => car);
  const lines = resultLines(groups);
  const stoodOut = groups.length ? [] : standouts(answers);
  const besides = besidesLabel(stoodOut, { liked: liked.length, seen: answers.length });
  const checkedAlready = answers.length >= LAST_RESULT + CHECK_CARDS && !!checking(answers);
  return (
    <>
      {groups.length > 0 ? (
        <>
          <h1 className={heading}>{shared ? 'Their kind of car' : 'Your kind of car'}</h1>
          <p className="mt-3">
            {who} liked {listed(lines.map(share))}.
          </p>
          <GroupSign lines={lines} shared={shared} />
        </>
      ) : liked.length > 0 ? (
        <>
          <h1 className={heading}>
            {stoodOut[0] ? `${who} liked ${standoutLabel(stoodOut[0])}` : 'No clear pattern yet'}
          </h1>
          <p className="mt-3">
            {!stoodOut.length
              ? `${who} liked ${liked.length} of ${answers.length}, but no body style, look or price stands out.`
              : `${besides ? `${who} ${besides}. ` : ''}That’s a hint, not a clear pattern yet.`}
            {!shared && checkedAlready && ` The ${CHECK_CARDS} extra cards didn’t settle it.`}
            {!shared &&
              canContinue &&
              (canCheck(answers)
                ? ` Another ${CHECK_CARDS} cards can check it.`
                : ' A few more swipes may settle it.')}
          </p>
        </>
      ) : (
        <>
          <h1 className={heading}>Nothing yet</h1>
          <p className="mt-3">
            {who} passed on every one. Fair enough.
            {!shared &&
              (canContinue ? ' There are more to see.' : ' Start over if you’d like another look.')}
          </p>
          {/* The sign they kept choosing, on its post by the road. */}
          <div className="mt-12 flex flex-1 flex-col items-center" aria-hidden="true">
            <PassSign className="z-10 size-32" />
            <div className="min-h-24 w-3 flex-1 bg-slate" />
          </div>
        </>
      )}
      <div
        className={`road pb-[max(2rem,env(safe-area-inset-bottom))] ${
          liked.length ? 'flex-1 pt-8' : 'pt-10'
        } ${groups.length ? '[--road-rise:3rem]' : liked.length ? 'mt-8' : ''}`}
      >
        <div className="mb-10 grid gap-3 empty:hidden lg:max-w-[26rem]">{next}</div>
        <Looks answers={answers} shared={shared} />
        {canFilter && (
          <Filters
            names={names}
            chosen={filters}
            onChange={next => {
              setChosen(next);
              if (!shared) saveFilters(next);
            }}
          />
        )}
        <p aria-live="polite" className="sr-only">
          {canFilter &&
            settled &&
            filtering &&
            `${showing} ${showing === 1 ? 'car fits' : 'cars fit'}`}
        </p>
        {sections.map(({ result, more }) => (
          <GroupSection
            key={groupKey(result.group)}
            result={result}
            more={more}
            // Not while the models are loading, because one of them may fit.
            none={filtering && settled && !more.length && !result.suggestions.length}
            shared={shared}
          />
        ))}
        {/* A guess only ever names cars in the deck. */}
        {groups.length > 0 && (
          <div className={status === 'failed' ? 'mb-10 lg:max-w-[26rem]' : undefined}>
            {/* Always here, because screen readers may miss one that arrives with its words. */}
            <p role="status">
              {status === 'failed' &&
                `The list of other models that fit didn’t load.${canReload && !shared ? ' Your swipes are safe.' : ''}`}
            </p>
            {status === 'failed' && canReload && (
              <button
                type="button"
                // Not another import: a browser can keep giving the same failed answer.
                onClick={() => window.location.reload()}
                className={`${button} mt-3 w-full`}
              >
                Reload
              </button>
            )}
          </div>
        )}
        {canGuess && (
          <section className="mb-10">
            <h2 className="text-xl font-extrabold">Our best guess so far</h2>
            <p className="mt-1">
              The closest to what {shared ? 'they' : 'you'} liked, but only a guess.
            </p>
            {!guessed.length && <p className="mt-3">Nothing to guess with those filters.</p>}
            <ul className={`${grid} empty:hidden`}>
              {guessed.map(({ car, traits, like }) => (
                <ResultCar key={car.id} level="h3" car={car} reason={reasonLabel(traits, like)} />
              ))}
            </ul>
          </section>
        )}
        {!groups.length && liked.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl font-extrabold">
              {shared ? 'The cars they liked' : 'The cars you liked'}
            </h2>
            <ul className={grid}>
              {liked.map(car => (
                <ResultCar key={car.id} level="h3" car={car} />
              ))}
            </ul>
          </section>
        )}
        {!shared && liked.length > 0 && <InstallCard />}
        {/* On a computer it is beside the deck; here, and on a phone, it waits at the end. */}
        {liked.length > 0 && <AboutSign className="mb-10 lg:max-w-[26rem]" />}
        {children}
      </div>
    </>
  );
}

/** Your own results, with what you can do next. */
export function Results({
  cars,
  answers,
  canContinue,
  canReload,
  onContinue,
  onStartOver,
}: {
  cars: Car[];
  answers: Answer<Car>[];
  canContinue: boolean;
  canReload: boolean;
  onContinue: () => void;
  onStartOver: () => void;
}) {
  const canShare = answers.some(({ liked }) => liked);
  return (
    <ResultsView
      cars={cars}
      answers={answers}
      canContinue={canContinue}
      canReload={canReload}
      next={
        (canContinue || canShare) && (
          <div className="flex flex-wrap gap-3">
            {canContinue && (
              <button type="button" onClick={onContinue} className={`${button} flex-1`}>
                {canCheck(answers) ? `Check with ${CHECK_CARDS} more` : 'Keep swiping'}
              </button>
            )}
            {canShare && <ShareButton answers={answers} />}
          </div>
        )
      }
    >
      {/* Apart from the others, because it erases everything. */}
      <ConfirmButton
        label="Start over"
        question="Erase my swipes and start over"
        onConfirm={onStartOver}
        className={`${button} w-full lg:max-w-[26rem]`}
      />
    </ResultsView>
  );
}
