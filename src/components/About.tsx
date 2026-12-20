const REPO = 'https://github.com/AdnapEngineering/fendr';
const link = 'rounded font-semibold underline';

/**
 * What Fendr is, where it came from and how it is built, for someone who arrives on a computer.
 * A guide sign, so it reads the same on the sky and on the road.
 */
export function AboutSign({ className = '' }: { className?: string }) {
  return (
    <aside
      aria-labelledby="about"
      className={`guide-sign rounded-sign px-6 pt-5 pb-6 text-sm leading-snug ${className}`}
    >
      <h2 id="about" className="text-xl font-extrabold tracking-tight">
        About Fendr
      </h2>
      <p className="mt-2">
        I’m Justin Karcher. I started Fendr as a side project after a drive with my wife, when we
        talked about finding a car that fits what she likes.
      </p>
      <p className="mt-2">
        Swipe on 12 to 20 cars, and Fendr works out which body styles, looks or prices you like.
        Then it shows you the models that fit.
      </p>
      <h3 className="mt-4 font-bold">How it’s built</h3>
      <ul className="mt-1 list-disc space-y-1.5 pl-4 marker:text-reflector">
        <li>
          The scoring is plain code, not AI. Automated tests swipe as simulated people, and they
          fail if Fendr gets their top body style right less than 95% of the time.
        </li>
        <li>
          I wrote the dragging by hand, because an animation library made up 39% of the JavaScript.
        </li>
        <li>
          Fendr installs like an app and works offline. There are no accounts, and your swipes stay
          in your browser.
        </li>
      </ul>
      <p className="mt-4 text-gravel">
        Built with React 19, TypeScript, Vite, Tailwind, Playwright and Cloudflare.
      </p>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <a href={REPO} className={link}>
          Code on GitHub
        </a>
        <a href={`${REPO}/blob/main/PLAN.md`} className={link}>
          The plan and why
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
