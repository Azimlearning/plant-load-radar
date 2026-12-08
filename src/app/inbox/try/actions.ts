"use server";

// Add a read order line to the board (L14, ADR D-31). A server action is reachable by a direct POST, so it trusts nothing:
// it re-reads the message text with the rules reader and checks the line itself (`checkCaptured`). No volume, week or party
// is ever read from the form, only the text, which line, and the person's name.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkCaptured } from "@/data/captured";
import { loadCaptureInputs } from "@/data/inbox";
import { demoReceivedAt, TRY_MAX_CHARS } from "@/data/try";
import { loadScenario } from "@/ledger/scenario-session";
import { capturedStore } from "@/ledger/visitor";

const PAGES = ["/", "/requests", "/board", "/decisions", "/huddle", "/inbox/try"] as const;

export async function addToBoard(formData: FormData): Promise<void> {
  const raw = formData.get("text");
  const text = typeof raw === "string" ? raw.slice(0, TRY_MAX_CHARS) : "";
  const channel = formData.get("channel") === "excel" ? "excel" : "whatsapp";
  const scenario = await loadScenario();
  const { known } = loadCaptureInputs();
  const message = { id: "captured", channel, receivedAt: demoReceivedAt(scenario), sender: "Added from Read a new message", text } as const;
  const out = checkCaptured(scenario, known, message, formData.get("line"), formData.get("name"), new Date().toISOString());
  const back = `/inbox/try?text=${encodeURIComponent(text)}&channel=${channel}`;
  if (!out.ok) redirect(`${back}&addError=${out.error}`);
  const stored = await capturedStore.append(out.request);
  if (!stored) redirect(`${back}&addError=full`);
  for (const p of PAGES) revalidatePath(p);
  redirect(`/requests?added=${encodeURIComponent(out.request.id)}`);
}
