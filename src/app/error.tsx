"use client";

import Link from "next/link";
import { Shell } from "./shell";

// The themed error page (L9). It never shows the error's own text (that could leak internals); it says plainly what
// did and did not happen, and offers a retry. A decision or a message is only ever recorded by a completed action,
// so a page that failed to render cannot have recorded or sent anything.
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Shell banner="Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data." title="This page could not be shown" lede={<p>Something went wrong on our side while building this page. Nothing was recorded and nothing was sent.</p>}>
      <section className="card" aria-labelledby="err-title">
        <h2 id="err-title" className="card-title">
          What you can do
        </h2>
        <div className="actions">
          <button type="button" className="button" onClick={() => reset()}>
            Try again
          </button>
          <Link className="button secondary" href="/board">
            Go to the board
          </Link>
        </div>
      </section>
    </Shell>
  );
}
