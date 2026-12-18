import { useState } from 'react';
import type { Car } from '../lib/catalog';
import { share, shareLink } from '../lib/share';
import type { Answer } from '../lib/taste';
import { button } from './buttons';

/** Sends a link with the results in it, or copies it where there is no share sheet. */
export function ShareButton({ answers }: { answers: Answer<Car>[] }) {
  const url = shareLink(answers);
  return (
    <SendButton
      label="Share results"
      what="link"
      value={url}
      data={{ title: 'My kind of car, from Fendr', url }}
    />
  );
}

/** Opens the share sheet, or copies, and shows the link or text itself if neither works. */
export function SendButton({
  label,
  what,
  value,
  data,
}: {
  label: string;
  what: 'link' | 'answers';
  /** What is copied, to show if copying fails. */
  value: string;
  data: Parameters<typeof share>[0];
}) {
  const [done, setDone] = useState<'shared' | 'copied' | 'failed'>();
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          setDone(undefined);
          setDone(await share(data));
        }}
        className={`${button} flex-1`}
      >
        {label}
      </button>
      <p
        aria-live="polite"
        className={done && done !== 'shared' ? 'basis-full text-center font-semibold' : 'sr-only'}
      >
        {done === 'copied' && (what === 'link' ? 'Link copied.' : 'Answers copied.')}
        {done === 'failed' &&
          `Copying didn’t work. Here ${what === 'link' ? 'is the link' : 'are your answers'}.`}
      </p>
      {done === 'failed' && (
        <label className="basis-full block text-sm">
          Your {what}
          <input
            readOnly
            value={value}
            onFocus={event => event.target.select()}
            className="mt-1 min-h-12 w-full rounded-lg bg-white px-3 text-base text-asphalt"
          />
        </label>
      )}
    </>
  );
}
