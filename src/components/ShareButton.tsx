import { useState } from 'react';
import { share, shareLink, type SharedSwipe } from '../lib/share';
import { button } from './buttons';

/** Sends a link with the results in it, or copies it where there is no share sheet. */
export function ShareButton({ swipes }: { swipes: SharedSwipe[] }) {
  const [done, setDone] = useState<'shared' | 'copied' | 'failed'>();
  const url = shareLink(swipes);
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          setDone(undefined);
          setDone(await share(url));
        }}
        className={button}
      >
        Share my results
      </button>
      <p aria-live="polite" className={done === 'copied' ? 'text-center font-semibold' : 'sr-only'}>
        {done === 'copied' && 'Link copied.'}
      </p>
      {done === 'failed' && (
        <label className="block text-sm">
          Copy this link:
          <input
            readOnly
            value={url}
            onFocus={event => event.target.select()}
            className="mt-1 min-h-12 w-full rounded-lg bg-white px-3 text-base text-asphalt"
          />
        </label>
      )}
    </>
  );
}
