// "Try it": paste a message and watch it become order lines, with the four-step trace. A synchronous server component;
// the read form is a plain GET; "Add to the board" posts to a server action that re-reads the text (L14).

import { Intro } from "../../intro";
import { NameInput } from "../../name-input";
import { MAX_NAME } from "@/ledger/decide";
import Link from "next/link";
import type { TryModel } from "@/data/try";
import { Shell, type NavCounts } from "../../shell";
import { Message } from "../inbox";
import { addToBoard } from "./actions";

export function TryIt({ model, counts, uploadAction, photoUploadAction }: { model: TryModel; counts?: NavCounts; uploadAction?: (formData: FormData) => void | Promise<void>; photoUploadAction?: (formData: FormData) => void | Promise<void> }) {
  return (
    <Shell counts={counts} current="/inbox/try" banner={model.banner} title={model.title} kicker="Scheduler" lede={<Intro text={model.intro} />}>
      <section className="card" aria-labelledby="try-form">
        <h2 id="try-form" className="card-title">
          A message arrives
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
          <p className="muted">{model.modelNote}</p>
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
        <p className="muted">Photos are read by the model reader only; a rules reader cannot read pictures. Whatever it reads is at most Inferred and goes to a person.</p>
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
        <p className="muted">Site supervisors order by voice. The model transcribes the note, then reads the transcript like a message. A transcript is the model&apos;s words, not the sender&apos;s, so every field is at most Inferred and a person listens and checks. The samples are invented, spoken by a computer voice.</p>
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

      {model.results.map((r) => (
        <div key={r.message.key} className="stack">
          <Message m={r.message} />
          <section className="card" aria-label={`What each agent did with ${r.message.key}`}>
            <h2 className="card-title">What each step did ({model.readerName})</h2>
            <ol className="trace">
              {r.trace.map((t) => (
                <li key={t.id}>
                  <div className="trace-head">
                    <strong>{t.agent}</strong>
                    <span className="tag">{t.tool}</span>
                  </div>
                  {t.lines.map((l) => (
                    <p key={l} className="trace-line">
                      {l}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          </section>
          {r.add && r.add.lines.length > 0 ? (
            <section className="card" aria-label={`Add ${r.message.key} to the board`}>
              <h2 className="card-title">Add to the board</h2>
              <ul className="reasons">
                {r.add.lines.map((l) => (
                  <li key={l.index}>
                    <strong>{l.label}:</strong> {l.why}
                    {l.ready ? (
                      <form action={addToBoard} className="form inline-form">
                        <input type="hidden" name="text" value={r.add!.text} />
                        <input type="hidden" name="channel" value={r.add!.channel} />
                        <input type="hidden" name="line" value={l.index} />
                        <input type="hidden" name="reader" value={model.readerChoice} />
                        <label>
                          Your name
                          <NameInput name="name" maxLength={MAX_NAME} />
                        </label>
                        <button type="submit">Add to the board</button>
                      </form>
                    ) : l.newCustomer ? (
                      <form action={addToBoard} className="form inline-form">
                        <input type="hidden" name="text" value={r.add!.text} />
                        <input type="hidden" name="channel" value={r.add!.channel} />
                        <input type="hidden" name="line" value={l.index} />
                        <input type="hidden" name="reader" value={model.readerChoice} />
                        <label>
                          New customer&apos;s name
                          <input name="newCustomer" defaultValue={l.newCustomer} maxLength={60} required />
                        </label>
                        <label>
                          Your name
                          <NameInput name="name" maxLength={MAX_NAME} />
                        </label>
                        <button type="submit">Add as a new customer</button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ))}

      <footer className="footer">
        <p>{model.note}</p>
      </footer>
    </Shell>
  );
}
