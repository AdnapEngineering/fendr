import type { Swipe } from '../lib/swipes';

/** More dashes than this would be too thin to see on a small phone. */
const DASHES = 20;

/**
 * Progress as a painted lane line, one dash per car: liked, passed, or still to come. A long deck
 * is shown a stretch at a time.
 */
export function LaneLine({ swipes, total }: { swipes: Swipe[]; total: number }) {
  const liked = swipes.filter(swipe => swipe.liked).length;
  const start = Math.floor(Math.max(0, Math.min(swipes.length, total - 1)) / DASHES) * DASHES;
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: Math.min(DASHES, total - start) }, (_, index) => {
          const swipe = swipes[start + index];
          const color = !swipe ? 'bg-white' : swipe.liked ? 'bg-guide' : 'bg-caution';
          return <span key={index} className={`h-1.5 flex-1 rounded-[1px] ${color}`} />;
        })}
      </div>
      <p className="mt-2 text-[0.9375rem] leading-snug">
        {swipes.length === 0
          ? 'Swipe right on cars you like, left to pass.'
          : `${swipes.length} of ${total} cars seen, ${liked} liked`}
      </p>
    </div>
  );
}
