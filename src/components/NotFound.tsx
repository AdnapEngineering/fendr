import { Link } from 'wouter';
import { button, heading } from './buttons';

/** For an address Fendr doesn't have. The server answers "not found" as well; see wrangler.jsonc. */
export function NotFound() {
  return (
    <main className="isolate mx-auto flex w-full max-w-[26rem] flex-1 flex-col px-4">
      <h1 className={heading}>There’s no page here</h1>
      <p className="mt-3 mb-8">The address may be mistyped, or the page may have moved.</p>
      <div className="road flex-1 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Link href="/" className={`${button} flex items-center justify-center`}>
          Find my kind of car
        </Link>
      </div>
    </main>
  );
}
