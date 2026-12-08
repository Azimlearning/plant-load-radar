// "Ask the board". A synchronous, hook-free component. The form is a plain GET: the page reads the question from
// the address and answers it server-side with the calculator. No client code, no free-text understanding.

import { bookRequest } from "../book-actions";
import { Segments } from "../charts";
import { Intro } from "../intro";
import { NameInput } from "../name-input";
import { MAX_NAME } from "@/ledger/decide";
import type { AskModel } from "@/data/ask";
import { Shell, type NavCounts } from "../shell";

export function Ask({ model, counts }: { model: AskModel; counts?: NavCounts }) {
  return (
    <Shell counts={counts} current="/ask" banner={model.banner} title={model.title} kicker="Sales executive" lede={<>
        <Intro text={model.intro} />
      </>}>

      <section className="card" aria-labelledby="ask-words">
        <h2 id="ask-words" className="card-title">
          Ask in your own words
        </h2>
        <form className="form" method="get" action="/ask">
          <label>
            Your question
            <input type="text" name="q" defaultValue={model.question} maxLength={model.example.maxChars} placeholder={model.example.text} />
          </label>
          <div className="actions">
            <button type="submit">Ask</button>
          </div>
        </form>
      </section>

      <section className="card" aria-labelledby="ask-form">
        <h2 id="ask-form" className="card-title">
          Can we take this volume in this week?
        </h2>
        <form className="form" method="get" action="/ask">
          <div className="row">
            <label>
              Week
              <select name="week" defaultValue={model.form.week} required>
                <option value="">Choose a week</option>
                {model.weekOptions.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Volume, in cubic metres
              <input type="number" name="volume" min={1} step={1} defaultValue={model.form.volume} required inputMode="numeric" />
            </label>
          </div>
          <div className="actions">
            <button type="submit">Ask</button>
          </div>
        </form>
      </section>

      {model.error ? (
        <p className="error" role="alert">
          {model.error}
        </p>
      ) : null}

      {model.answer ? (
        <section className={`card answer ${model.answer.tone === "no" ? "no" : ""}`} aria-labelledby="answer-title" role="status">
          <h2 id="answer-title" className="card-title">
            {model.answer.headline}
          </h2>
          {model.chart.length > 0 ? <Segments label="The asked week: already requested, this request, still free" parts={model.chart} /> : null}
          <ul className="reasons">
            {model.answer.detail.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          {model.booking ? (
            <form className="form book" action={bookRequest} id="book">
              <h3 className="col-title">Book it for {model.booking.weekLabel}</h3>
              <input type="hidden" name="from" value="/ask" />
              <input type="hidden" name="keep" value={model.booking.keep} />
              <input type="hidden" name="week" value={model.booking.week} />
              <input type="hidden" name="volume" value={model.booking.volume} />
              <div className="row">
                <label>
                  Customer or project
                  <select name="party" required defaultValue="">
                    <option value="">Choose</option>
                    {model.booking.parties.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  PO or call-off reference
                  <input type="text" name="reference" required maxLength={40} />
                </label>
                <label>
                  Your name
                  <NameInput name="name" maxLength={MAX_NAME} />
                </label>
              </div>
              <div className="actions">
                <button type="submit">Book it</button>
              </div>
            </form>
          ) : null}
          {model.bookError ? (
            <p className="error" role="alert">
              {model.bookError}
            </p>
          ) : null}
          {model.reply ? (
            <>
              <h3 className="col-title">Draft reply for the customer</h3>
              <pre className="draft">{model.reply}</pre>
              <p className="muted">Words only. Nothing is sent; a person copies it or sends it from the decisions page after approving.</p>
            </>
          ) : null}
        </section>
      ) : null}

      <footer className="footer">
        <p>{model.note}</p>
      </footer>
    </Shell>
  );
}
