import { useState } from 'react';

/** A second tap sooner than this, in milliseconds, is a double tap and not an answer. */
const TOO_SOON = 500;

/**
 * A button that asks to be sure before it erases something. The question takes its place, so nothing
 * moves, which is also why a quick second tap must not count.
 */
export function ConfirmButton({
  label,
  question,
  onConfirm,
  className,
}: {
  label: string;
  /** What the button says after the first tap, or null to go ahead without asking. */
  question: string | null;
  onConfirm: () => void;
  className: string;
}) {
  const [asked, setAsked] = useState<number | null>(null);
  return (
    <button
      type="button"
      className={className}
      onClick={({ timeStamp }) => {
        if (!question) return onConfirm();
        if (asked === null) return setAsked(timeStamp);
        if (timeStamp - asked >= TOO_SOON) onConfirm();
      }}
    >
      {asked !== null && question ? question : label}
    </button>
  );
}
