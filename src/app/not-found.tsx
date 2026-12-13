import Link from "next/link";
import { Shell } from "./shell";

// The themed "page not found" (L9). Inside the app shell, so the navigation is there and every page is one click away.
// No figures, no data reads: it must render even when nothing else can.
export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Shell banner="Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data." title="Page not found" lede={<p>There is no page at this address. It may have been typed wrong, or the link is out of date.</p>}>
      <section className="card" aria-labelledby="nf-title">
        <h2 id="nf-title" className="card-title">
          Where to go instead
        </h2>
        <ul className="refs">
          <li>
            <Link href="/">The overview</Link>: what the demo is and the rule on one example.
          </li>
          <li>
            <Link href="/board">The board</Link>: capacity against demand, week by week, and the decision waiting.
          </li>
          <li>
            <Link href="/decisions">Decisions</Link>: approve or change the rule&apos;s recommendation.
          </li>
        </ul>
      </section>
    </Shell>
  );
}
