import type { ReactNode } from "react";

// The page lede: one line of current status from the view-model (L30, audit S1). Only the first sentence is shown;
// "How this works" was removed (audit S3).

export function Intro({ text }: { text: string; more?: ReactNode }) {
  const m = /^(.+?[.?!])\s+(?=[A-Z])/.exec(text);
  return <p className="status-line">{m ? m[1] : text}</p>;
}
