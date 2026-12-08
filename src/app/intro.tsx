import type { ReactNode } from "react";

// A page intro of one sentence, with the rest behind "How this works" (usability #4). Layout only: it splits the text
// it is given at the first sentence end and prints both parts; nothing is dropped from the page.

export function Intro({ text, more }: { text: string; more?: ReactNode }) {
  const m = /^(.+?[.?!])\s+(?=[A-Z])([\s\S]+)$/.exec(text);
  const first = m ? m[1] : text;
  const rest = m ? m[2] : "";
  return (
    <>
      <p>{first}</p>
      {rest || more ? (
        <details className="intro-more">
          <summary>How this works</summary>
          {rest ? <p>{rest}</p> : null}
          {more}
        </details>
      ) : null}
    </>
  );
}
