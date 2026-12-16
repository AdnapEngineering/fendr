import type { Swipe } from '../lib/swipes';

/** Progress as a painted lane line, one dash per car: liked, passed, or still to come. */
export function LaneLine({ swipes, total }: { swipes: Swipe[]; total: number }) {
  const liked = swipes.filter(swipe => swipe.liked).length;
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => {
          const swipe = swipes[index];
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
