// "Try it": paste a message and see it become order lines. The result goes on top, with the add button inside it. A synchronous server component;
// the read form is a plain GET; "Add to the board" posts to a server action that re-reads the text (L14).

import { Intro } from "../../intro";
import { NameInput } from "../../name-input";
import { MAX_NAME } from "@/ledger/decide";
import Link from "next/link";
import type { TryModel } from "@/data/try";
import { Shell, type NavCounts } from "../../shell";
import { Message } from "../inbox";
import { addToBoard } from "./actions";
import { bookRequest } from "../../book-actions";
import { BlockedAction, Note } from "../../roles";

export function TryIt({ model, counts, uploadAction, photoUploadAction }: { model: TryModel; counts?: NavCounts; uploadAction?: (formData: FormData) => void | Promise<void>; photoUploadAction?: (formData: FormData) => void | Promise<void> }) {
  return (
    <Shell counts={counts} current="/inbox/try" banner={model.banner} title={model.title} kicker="Scheduler" lede={<Intro text={model.intro} />}>
      {model.error ? (
        <p className="error" role="alert">
          {model.error}
        </p>
      ) : null}
      {model.addError ? (
        <p className="error" role="alert">
          {model.addError}
        </p>
      ) : null}
      {model.notes.map((n) => (
        <p key={n} className="flag">
          {n}
        </p>
      ))}

      {model.results.map((r, ri) => {
        const lines = r.add?.lines ?? [];
        const tone = lines.length === 0 ? "none" : lines.every((l) => l.ready || l.newCustomer) ? "ok" : lines.some((l) => l.fix) ? "wait" : "short";
        const status = { ok: "Ready to post", wait: "Input required", short: "Cannot post", none: "No order detected" }[tone];
        return (
          <Message
            key={r.message.key}
            id={ri === 0 ? "result" : undefined}
            className={`result-card tone-${tone}`}
            m={r.message}
            hideReasons
            head={
              <ul className="progress-strip" aria-label="What happened to this message">
                <li>✓ Parsed</li>
                <li>✓ Matched</li>
                <li>✓ Capacity validated</li>
                <li className={`state state-${tone}`}>● {status}</li>
              </ul>
            }
            footer={
              <>
                {r.capacity.map((c, i) => (
                  <p key={i} className={`cap-row tone-${c.tone}`} aria-label="Capacity">
                    {c.parts.map((part, j) => (
                      <span key={j} className={j === 0 ? "cap-week" : "cap-part"}>
                        {part}
                      </span>
                    ))}
                  </p>
                ))}
                {lines.map((l) =>
                  l.ready ? (
                    <form key={l.index} action={addToBoard} className="form add-form tone-ok" aria-label={`Add ${l.label} to the board`}>
                      <input type="hidden" name="text" value={r.add!.text} />
                      <input type="hidden" name="channel" value={r.add!.channel} />
                      <input type="hidden" name="line" value={l.index} />
                      <input type="hidden" name="reader" value={model.readerChoice} />
                      <label className="inline-field">
                        Your name
                        <NameInput name="name" maxLength={MAX_NAME} />
                      </label>
                      <button type="submit">Add to the board</button>
                    </form>
                  ) : l.newCustomer ? (
                    <form key={l.index} action={addToBoard} className="form add-form tone-wait" aria-label={`Add ${l.label} as a new customer`}>
                      <input type="hidden" name="text" value={r.add!.text} />
                      <input type="hidden" name="channel" value={r.add!.channel} />
                      <input type="hidden" name="line" value={l.index} />
                      <input type="hidden" name="reader" value={model.readerChoice} />
                      <p className="warn-line">New customer: {l.newCustomer}</p>
                      <label className="inline-field">
                        Customer name
                        <input name="newCustomer" defaultValue={l.newCustomer} maxLength={60} required />
                      </label>
                      <label className="inline-field">
                        Your name
                        <NameInput name="name" maxLength={MAX_NAME} />
                      </label>
                      <button type="submit">Add as a new customer</button>
                    </form>
                  ) : l.fix && model.parties.length > 0 ? (
                    <form key={l.index} action={bookRequest} className="form add-form fill-gap tone-wait" aria-label={`Complete ${l.label} and add it to the board`}>
                      <input type="hidden" name="from" value="/inbox/try" />
                      <input type="hidden" name="keep" value={model.form.sample ? `sample=${model.form.sample}` : ""} />
                      <p className="warn-line">
                        {lines.length > 1 ? `${l.label}: ` : ""}
                        {l.why} Complete the highlighted field to post.
                      </p>
                      <div className="gap-fields">
                        <label className={l.fix.missing.includes("party") ? "is-missing" : undefined}>
                          Customer or project
                          <select name="party" required defaultValue={l.fix.party}>
                            <option value="">Choose</option>
                            {model.parties.map((p) => (
                              <option key={p.value} value={p.value}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className={l.fix.missing.includes("date") ? "is-missing" : undefined}>
                          Needed by
                          <input type="date" name="date" required defaultValue={l.fix.date} />
                        </label>
                        <label className={l.fix.missing.includes("volume") ? "is-missing" : undefined}>
                          Volume, m³
                          <input type="number" name="volume" min={1} step={1} required inputMode="numeric" defaultValue={l.fix.volume} />
                        </label>
                        <label className={l.fix.missing.includes("reference") ? "is-missing" : undefined}>
                          PO or call-off number
                          <input type="text" name="reference" required maxLength={40} defaultValue={l.fix.reference} autoFocus={ri === 0 && l.fix.missing[0] === "reference"} />
                        </label>
                        <label>
                          Your name
                          <NameInput name="name" maxLength={MAX_NAME} />
                        </label>
                      </div>
                      <button type="submit">Add to the board</button>
                    </form>
                  ) : (
                    <BlockedAction key={l.index} label="Add to the board" why={`${lines.length > 1 ? `${l.label}: ` : ""}${l.why}`} />
                  ),
                )}
              </>
            }
          />
        );
      })}

      <section className="card" aria-labelledby="try-form">
        <h2 id="try-form" className="card-title">
          {model.results.length ? "Read another message" : "A message arrives"}
        </h2>
        <form className="form" method="get" action="/inbox/try">
          <label>
            Message, or a whole pasted WhatsApp chat export
            <textarea name="text" className="draft-edit" rows={4} defaultValue={model.form.text} maxLength={model.example.maxChars} placeholder={model.example.text} />
          </label>
          <div className="row">
            <label>
              Channel
              <select name="channel" defaultValue={model.form.channel}>
                <option value="whatsapp">WhatsApp</option>
                <option value="excel">Spreadsheet row</option>
              </select>
            </label>
            <label>
              Or load a sample message
              <select name="sample" defaultValue={model.form.sample}>
                <option value="">None</option>
                {model.samples.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="row">
            <label>
              Reader
              <select name="reader" defaultValue={model.readerChoice}>
                <option value="rules">Rules reader (always available)</option>
                <option value="model">Model reader (needs a key on the server)</option>
              </select>
            </label>
          </div>
          <Note>{model.modelNote}</Note>
          <div className="actions">
            <button type="submit">Read it</button>
            <Link className="button secondary" href="/inbox/try?chat=sample">
              Read a sample WhatsApp chat export
            </Link>
            <Link className="button secondary" href="/inbox/try?csv=sample">
              Read the sample sales-order export
            </Link>
          </div>
        </form>
      </section>

      <section className="card" aria-labelledby="photo-title">
        <h2 id="photo-title" className="card-title">
          Or read a photo of a paper delivery order
        </h2>
        <Note>Photos need the model reader. Whatever it reads is at most Inferred and goes to a person.</Note>
        <div className="photos">
          {model.photos.map((p) => (
            <figure key={p.id} className="photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small invented sample served by our own route */}
              <img src={p.src} alt={`${p.label}: an invented paper delivery order`} />
              <figcaption>
                {p.label} ·{" "}
                <Link href={`/inbox/try?reader=model&photo=${p.id}`}>Read it with the model reader</Link>
              </figcaption>
            </figure>
          ))}
        </div>
        {photoUploadAction ? (
          <form action={photoUploadAction} className="voice-upload">
            <label>
              Or upload your own photo of a paper order (PNG, JPG or WebP, up to 3 MB; it is read, then dropped, never stored)
              <input type="file" name="photo" accept="image/png,image/jpeg,image/webp" />
            </label>
            <button type="submit">Read my photo</button>
          </form>
        ) : null}
        {model.photoNote ? <p className="flag">{model.photoNote}</p> : null}
      </section>

      <section className="card" aria-labelledby="voice-title">
        <h2 id="voice-title" className="card-title">
          Or play a WhatsApp voice note
        </h2>
        <Note more={<p>The model transcribes the note, then reads the transcript like a message. A transcript is the model&apos;s words, not the sender&apos;s, so every field is at most Inferred and a person listens and checks.</p>}>Invented samples, spoken by a computer voice.</Note>
        <ul className="voices">
          {model.voices.map((v) => (
            <li key={v.id} className="voice">
              <span className="voice-label">{v.label}</span>
              <audio controls preload="metadata" src={v.src}>
                <a href={v.src}>Download the clip</a>
              </audio>
              {model.voiceReady ? <Link href={`/inbox/try?reader=model&voice=${v.id}`}>Transcribe and read it</Link> : null}
            </li>
          ))}
        </ul>
        {model.voiceReady && uploadAction ? (
          <form action={uploadAction} className="voice-upload">
            <label>
              Or upload your own voice note (up to 3 MB; it is transcribed, then dropped, never stored)
              <input type="file" name="audio" accept="audio/*" />
            </label>
            <button type="submit">Transcribe and read it</button>
          </form>
        ) : null}
        {!model.voiceReady ? <p className="muted">Voice notes need the live model, which is not switched on here.</p> : null}
        {model.voiceNote ? <p className="flag">{model.voiceNote}</p> : null}
      </section>

      <Note>{model.note}</Note>
    </Shell>
  );
}
