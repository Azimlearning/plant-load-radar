import { connection } from "next/server";
import { loadNavCounts } from "@/ledger/nav-session";
import { ledgerMode } from "@/ledger/session";
import { isBlank } from "@/ledger/blank";
import { startAgain, startBlank, startStory } from "../decisions/actions";
import { Shell } from "../shell";
import { BrowserSettings } from "./browser-settings";

export const metadata = { title: "Settings" };

const BANNER = "Synthetic demo data. Plant names are real; every other party is fictional and every figure is illustrative. This is not Chin Hin data.";

export default async function SettingsPage() {
  await connection();
  const cookie = ledgerMode() === "cookie";
  const blank = await isBlank();
  return (
    <Shell counts={await loadNavCounts()} current="/settings" banner={BANNER} title="Settings" lede={<p>Preferences for this browser and the demo&apos;s own data. There are no user accounts in this demo.</p>}>
      <BrowserSettings />
      <section className="card" aria-labelledby="start-title">
        <h2 id="start-title" className="card-title">
          Start point
        </h2>
        <p className="muted">
          {blank
            ? "This browser is on an empty board: no open requests and no decision history. Add orders from Read a new message or the booking form, and the board, decisions and log fill up as you go."
            : "This browser shows the full week-43 story. An empty board starts with no open requests and no decision history, so you can fill it from your own messages. Capacity and already-confirmed orders stay the same."}
        </p>
        <div className="actions">
          {blank ? (
            <form action={startStory}>
              <button type="submit" className="secondary">Back to the full story</button>
            </form>
          ) : (
            <form action={startBlank}>
              <button type="submit" className="secondary">Start from an empty board</button>
            </form>
          )}
        </div>
        {cookie ? null : <p className="muted">On this server your own decisions are kept in an append-only file, so only the story&apos;s requests and history are hidden.</p>}
      </section>
      <section className="card" aria-labelledby="reset-title">
        <h2 id="reset-title" className="card-title">
          Demo decisions
        </h2>
        {cookie ? (
          <form action={startAgain} className="form">
            <p className="muted">Clears the decisions, call-offs, outbox messages and huddle flags you made in this browser. The seeded history stays as it is. This cannot be undone.</p>
            <div className="actions">
              <button type="submit" className="secondary">
                Clear my demo decisions
              </button>
            </div>
          </form>
        ) : (
          <p className="muted">This server keeps decisions in an append-only ledger file, as an audit log should. They cannot be cleared from the app; a developer can remove the file to start again.</p>
        )}
      </section>
      <section className="card" aria-labelledby="gov-title">
        <h2 id="gov-title" className="card-title">
          Governance (proposed, illustrative)
        </h2>
        <ul className="reasons">
          <li>The plant scheduler owns the weekly allocation decision; a named person approves every entry.</li>
          <li>Any change to the recommendation needs a written reason and keeps the original recommendation in the record.</li>
          <li>Close calls and missing prices go to the weekly huddle. Approval limits are proposals for a pilot, not Chin Hin policy.</li>
        </ul>
      </section>
    </Shell>
  );
}
