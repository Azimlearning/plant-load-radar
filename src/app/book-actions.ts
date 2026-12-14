"use server";

// One booking path for Capacity enquiry ("Book it") and the Order inbox ("Complete and add"); ADR D-34. A server action is
// reachable by a direct POST, so it trusts nothing: `checkBooking` re-validates every field, and the return address is
// one of two known pages.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkBooking } from "@/data/captured";
import { loadCaptureInputs } from "@/data/inbox";
import { loadScenario } from "@/ledger/scenario-session";
import { capturedStore } from "@/ledger/visitor";

const PAGES = ["/", "/requests", "/board", "/decisions", "/huddle", "/ask", "/inbox", "/addons", "/levers"] as const;
const BACK = ["/ask", "/inbox", "/inbox/try"] as const;

export async function bookRequest(formData: FormData): Promise<void> {
  const from = formData.get("from");
  const back = BACK.find((b) => b === from) ?? "/ask";
  const keep = formData.get("keep");
  const query = typeof keep === "string" && /^[\w=&%+.-]*$/.test(keep) ? keep : "";
  const fail = (code: string) => redirect(`${back}?${query ? `${query}&` : ""}bookError=${code}`);
  const scenario = await loadScenario();
  const { known } = loadCaptureInputs();
  const out = checkBooking(
    scenario,
    known,
    { party: formData.get("party"), week: formData.get("week"), date: formData.get("date"), volume: formData.get("volume"), reference: formData.get("reference"), name: formData.get("name") },
    new Date().toISOString(),
  );
  if (!out.ok) fail(out.error);
  else {
    if (!(await capturedStore.append(out.request))) fail("full");
    for (const p of PAGES) revalidatePath(p);
    redirect(`/requests?added=${encodeURIComponent(out.request.id)}`);
  }
}
