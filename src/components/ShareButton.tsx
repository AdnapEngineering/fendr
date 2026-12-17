import { useState } from 'react';
import type { Car } from '../lib/catalog';
import { share, shareLink } from '../lib/share';
import type { Answer } from '../lib/taste';
import { button } from './buttons';

/** Sends a link with the results in it, or copies it where there is no share sheet. */
export function ShareButton({ answers }: { answers: Answer<Car>[] }) {
  const [done, setDone] = useState<'shared' | 'copied' | 'failed'>();
  const url = shareLink(answers);
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          setDone(undefined);
          setDone(await share(url));
        }}
        className={`${button} flex-1`}
      >
        Share results
      </button>
      <p
        aria-live="polite"
        className={done && done !== 'shared' ? 'basis-full text-center font-semibold' : 'sr-only'}
      >
        {done === 'copied' && 'Link copied.'}
        {done === 'failed' && 'Copying didn’t work. Here is the link.'}
      </p>
      {done === 'failed' && (
        <label className="basis-full block text-sm">
          Your link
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
