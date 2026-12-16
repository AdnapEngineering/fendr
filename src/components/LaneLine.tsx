import type { BodyStyle } from '../lib/catalog';
import type { Swipe } from '../lib/swipes';
import { Silhouette } from './Silhouette';

/** More dashes than this would be too thin to see on a small phone. */
const DASHES = 20;

/**
 * Progress as a painted lane line, one dash per car: liked, passed, or still to come. The car in
 * question drives along it. A long deck is shown a stretch at a time.
 */
export function LaneLine({
  swipes,
  total,
  body,
}: {
  swipes: Swipe[];
  total: number;
  /** The body style of the car being shown. */
  body: BodyStyle | undefined;
}) {
  const liked = swipes.filter(swipe => swipe.liked).length;
  const current = Math.max(0, Math.min(swipes.length, total - 1));
  const start = Math.floor(current / DASHES) * DASHES;
  const dashes = Math.min(DASHES, total - start);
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
            const swipe = swipes[start + index];
            const look = !swipe
              ? 'h-1 bg-white/35'
              : swipe.liked
                ? 'h-2 bg-reflector'
                : 'h-1 bg-caution';
            return <span key={index} className={`flex-1 rounded-[1px] ${look}`} />;
          })}
        </div>
      </div>
      <p className="mt-2 text-[0.9375rem] leading-snug short:mt-1">
        {swipes.length === 0 ? (
          <>
            <span className="pointer-fine:hidden">Swipe right if you like it, left to pass.</span>
            <span className="hidden pointer-fine:inline">
              Swipe or use arrow keys: right to like, left to pass.
            </span>
          </>
        ) : (
          `${swipes.length} of ${total} cars seen, ${liked} liked`
        )}
      </p>
    </div>
  );
}
