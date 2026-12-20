const REPO = 'https://github.com/AdnapEngineering/fendr';
const link = 'rounded font-semibold underline';

/**
 * What Fendr is and how it is built, for someone who arrives on a computer.
 * A guide sign, so it reads the same on the sky and on the road. Beside the deck, how it is built
 * waits for a screen wide enough to fit it without scrolling.
 */
export function AboutSign({
  className = '',
  besideDeck = false,
}: {
  className?: string;
  besideDeck?: boolean;
}) {
  return (
    <aside
      aria-labelledby="about"
      className={`guide-sign rounded-sign px-6 pt-5 pb-6 text-sm leading-snug ${className}`}
    >
      <h2 id="about" className="text-xl font-extrabold tracking-tight">
        About Fendr
      </h2>
      <p className="mt-2">
        Fendr is a mobile-first web app that helps people find their kind of car. After 12 to 20
        swipes, it identifies the body styles, looks or price range they prefer and suggests models
        that fit.
      </p>
      <div className={besideDeck ? 'hidden xl:block' : ''}>
        <h3 className="mt-4 font-bold">How it’s built</h3>
        <ul className="mt-1 list-disc space-y-1.5 pl-4 marker:text-reflector">
          <li>
            <strong>Adaptive recommendations:</strong> A rule-based scoring engine, written in
            TypeScript, adjusts the deck after each swipe.
          </li>
          <li>
            <strong>Tested on simulated users:</strong> Automated tests swipe as people with known
            tastes. When a body style stands out, it must be one they like at least 95% of the time.
          </li>
          <li>
            <strong>Custom swipe gestures:</strong> Card dragging is built from scratch instead of
            with an animation library, which keeps the app small and fast to load.
          </li>
          <li>
            <strong>Private and offline-ready:</strong> Fendr installs as a progressive web app and
            works offline. There are no accounts, and swipes are saved in the browser.
          </li>
        </ul>
        <p className="mt-4 text-gravel">
          React 19, TypeScript, Vite, Tailwind, Vitest, Playwright, Cloudflare
        </p>
      </div>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <a href={REPO} className={link}>
          Code on GitHub
        </a>
        <a href={`${REPO}/blob/main/PLAN.md`} className={link}>
          Project plan and decisions
        </a>
      </p>
    </aside>
  );
}

/** Fendr is made for thumbs, so a computer offers the way onto a phone. */
export function PhoneSign({ className = '' }: { className?: string }) {
  return (
    <aside
      aria-labelledby="phone"
      className={`guide-sign rounded-sign px-6 pt-5 pb-6 text-sm leading-snug ${className}`}
    >
      <h2 id="phone" className="text-xl font-extrabold tracking-tight">
        Made for your phone
      </h2>
      <p className="mt-2">Scan to swipe with your thumb.</p>
      <img
        src="/qr.svg"
        alt="QR code for fendr.adnapengineering.workers.dev"
        width={148}
        height={148}
        className="mt-4 w-full rounded-md"
      />
    </aside>
  );
}
