import { dismissInstall, install, useInstall } from '../lib/install';
import { button } from './buttons';
import { ShareIcon } from './icons';

/** Where the link at the top of the page leads. */
export const INSTALL_CARD = 'install';

/** Offers to install Fendr, once there are results worth keeping. */
export function InstallCard() {
  const { way, dismissed } = useInstall();
  if (!way || dismissed) return null;
  return (
    <div
      id={INSTALL_CARD}
      className="mb-10 rounded-sign border-2 border-white/40 p-5 lg:max-w-[26rem]"
    >
      <h2 className="text-xl font-extrabold">Keep Fendr on your phone</h2>
      {way === 'button' && <p className="mt-2">Your likes stay saved, and it works offline.</p>}
      {way === 'steps' && (
        <>
          <p className="mt-2">It opens like an app, and works offline.</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>
              Tap Share <ShareIcon className="inline size-5 align-[-0.2em]" /> in your browser.
            </li>
            <li>Choose Add to Home Screen.</li>
          </ol>
          <p className="mt-3 text-sm text-gravel">
            The app starts without your likes. To bring them, copy your link with Share results,
            then paste it in the app.
          </p>
        </>
      )}
      {way === 'safari' && (
        <p className="mt-2">
          That only works from your browser. Use Share results to copy your link, then open it in
          Safari.
        </p>
      )}
      <div className="mt-4 flex gap-5">
        {way === 'button' && (
          <button type="button" onClick={() => void install()} className={button}>
            Install
          </button>
        )}
        <button
          type="button"
          onClick={dismissInstall}
          className="-mx-2 min-h-12 rounded-lg px-2 pt-1 font-semibold underline"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
