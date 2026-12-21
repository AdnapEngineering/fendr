import type { BodyStyle } from '../lib/catalog';
import { CHECK_CARDS, LAST_RESULT, type Answer } from '../lib/taste';
import { Silhouette } from './Silhouette';

/** One dash for each swipe until the results. More would be too thin to see on a small phone. */
const DASHES = LAST_RESULT;

/**
 * Progress as a painted lane line, one dash per swipe: liked, passed, or still to come. The car
 * in question drives along it. Swiping on after the results starts a new stretch, of six dashes
 * for the cards that check what stood out.
 */
export function LaneLine({
  answers,
  total,
  body,
  goal,
  onResults,
}: {
  answers: Answer[];
  /** Cars in the deck. */
  total: number;
  /** The body style of the car being shown. */
  body: BodyStyle | undefined;
  /** The swipe the results come at, if it is known. */
  goal: number | undefined;
  /** Goes back to the results, once there are any. */
  onResults: (() => void) | undefined;
}) {
  const liked = answers.filter(answer => answer.liked).length;
  const current = Math.max(0, Math.min(answers.length, total - 1));
  const checking = goal === LAST_RESULT + CHECK_CARDS;
  const start = checking ? LAST_RESULT : Math.floor(current / DASHES) * DASHES;
  const dashes = Math.min(checking ? CHECK_CARDS : DASHES, total - start);
  return (
    <div>
      <div aria-hidden="true">
        {/* A new stretch of road starts over instead of driving backwards. */}
        <div key={start} className="h-4">
          <div
            className="w-[calc(100%-2.67rem)] transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{
              transform: `translateX(${((current - start) / Math.max(1, dashes - 1)) * 100}%)`,
            }}
          >
            {body && <Silhouette body={body} className="h-4" />}
          </div>
        </div>
        <div className="mt-1 flex h-2 items-center gap-1">
          {Array.from({ length: dashes }, (_, index) => {
            const answer = answers[start + index];
            const look = !answer
              ? 'h-1 bg-white/35'
              : answer.liked
                ? 'h-2 bg-reflector'
                : 'h-1 bg-caution';
            return <span key={index} className={`flex-1 rounded-[1px] ${look}`} />;
          })}
        </div>
      </div>
      <p className="mt-2 text-[0.9375rem] leading-snug short:mt-1">
        {answers.length === 0 ? (
          <>
            <span className="pointer-fine:hidden">Swipe right if you like it, left to pass.</span>
            <span className="hidden pointer-fine:inline">
              Swipe or use arrow keys: right to like, left to pass.
            </span>
          </>
        ) : (
          `${answers.length}${goal ? ` of ${goal}` : ''} swipes, ${liked} liked`
        )}
        {onResults && (
          <button
            type="button"
            onClick={onResults}
            className="float-right -my-2 rounded py-2 underline"
          >
            See results
          </button>
        )}
      </p>
    </div>
  );
}
