import { TOUR, tourSeconds } from "@/data/tour";
import { loadNavCounts } from "@/ledger/nav-session";
import { Shell } from "../shell";
import { StartTour } from "./start";

export const metadata = { title: "Guided demo" };

export default async function TourPage() {
  return (
    <Shell
      counts={await loadNavCounts()}
      current="/tour"
      banner="Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data."
      title="Guided demo"
      lede={<p>A scheduler&apos;s Monday in about {tourSeconds()} seconds: six pages, one line to point at on each. A bar at the top of each page says where you are and links to the next stop. Rehearsed already? Clear this browser&apos;s demo decisions in Settings first, so week 43 is waiting again.</p>}
    >
      <section className="card" aria-labelledby="tour-stops">
        <h2 id="tour-stops" className="card-title">
          The stops
        </h2>
        <ol className="tour-list">
          {TOUR.map((s) => (
            <li key={s.href}>
              <strong>{s.label}</strong> · about {s.seconds} s. {s.say}
            </li>
          ))}
        </ol>
        <StartTour />
      </section>
    </Shell>
  );
}
