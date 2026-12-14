// The group view (ADR D-44). Layout only: it prints the strings the view-model gives it. Read only.

import type { GroupModel } from "@/data/group";
import type { NavCounts } from "@/data/routes";
import { Intro } from "../intro";
import { Shell } from "../shell";

const BADGE = { fits: "badge-success", "sister-covers": "badge-warning", short: "badge-critical" } as const;

export function Group({ model, counts }: { model: GroupModel; counts?: NavCounts }) {
  return (
    <Shell counts={counts} current="/group" banner={model.banner} title={model.title} lede={<Intro text={model.intro} />}>
      <section aria-label="Totals" className="kpis">
        {model.tiles.map((t) => (
          <div key={t.label} className="kpi">
            <div className="kpi-label">{t.label}</div>
            <div className="kpi-value">{t.value}</div>
            <div className="kpi-note">{t.note}</div>
          </div>
        ))}
      </section>
      <section className="card" aria-labelledby="group-weeks">
        <h2 id="group-weeks" className="card-title">
          Week by week
        </h2>
        <p>{model.headline}</p>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Group demand by week, scrolls sideways">
          <table className="table">
            <caption className="sr-only">Group demand against capacity, by week</caption>
            <thead>
              <tr>
                <th scope="col">Week</th>
                <th scope="col">Group projects</th>
                <th scope="col">Outside</th>
                <th scope="col">In programmes, not ordered</th>
                <th scope="col">Capacity here</th>
                <th scope="col">Balance here</th>
                <th scope="col">Sister plant available capacity</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {model.rows.map((r) => (
                <tr key={r.week}>
                  <th scope="row">{r.week}</th>
                  <td>{r.internal}</td>
                  <td>{r.outside}</td>
                  <td>{r.pipeline}</td>
                  <td>{r.capacity}</td>
                  <td>{r.balance}</td>
                  <td>{r.sister}</td>
                  <td>
                    <span className={`badge ${BADGE[r.status]}`}>{r.statusText}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted">{model.method}</p>
      </section>
    </Shell>
  );
}
