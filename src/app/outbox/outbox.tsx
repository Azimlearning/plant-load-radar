import { Shell, type NavCounts } from "../shell";
import { Intro } from "../intro";
import type { OutboxModel } from "@/data/outbox-view";

export function Outbox({ model, counts }: { model: OutboxModel; counts?: NavCounts }) {
  return (
    <Shell counts={counts} current="/outbox" banner={model.banner} title={model.title} kicker="Sales and plant manager" lede={<Intro text={model.intro} />}>
      {model.messages.length === 0 ? (
        <section className="card">
          <p className="muted">{model.empty}</p>
        </section>
      ) : (
        model.messages.map((m) => (
          <section key={m.id} className="card" aria-label={`Message to ${m.to}`}>
            <div className="msg-head">
              <span className="tag">{m.channel}</span>
              <span>To {m.to}</span>
              <span>· {m.when}</span>
              <span>· approved by {m.approvedBy}</span>
            </div>
            <pre className="draft">{m.text}</pre>
            {m.whatsappUrl && (
              <p>
                <a className="button small" href={m.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={`Send on WhatsApp to ${m.to} (opens WhatsApp in a new tab)`}>
                  Send on WhatsApp
                </a>{" "}
                <span className="muted">Opens WhatsApp with this text. You pick the chat and press send.</span>
              </p>
            )}
          </section>
        ))
      )}
      <footer className="footer">
        <p>{model.note}</p>
      </footer>
    </Shell>
  );
}
