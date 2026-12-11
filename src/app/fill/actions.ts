"use server";

// Sign a Supply Assurance contract (ADR D-38). Like the call-off action it trusts nothing in the form: `checkAssurance`
// refuses a missing name, an internal project, a week too near, or a volume that does not fit. Figures are recomputed.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkAssurance } from "@/data/assurance";
import { ASSURANCE_TERMS_FILE } from "@/data/fill";
import { loadJsonDataset } from "@/data/loaders";
import { AssuranceTermsFileSchema } from "@/data/schema";
import { loadScenario } from "@/ledger/scenario-session";
import { assuranceStore } from "@/ledger/visitor";

export async function signAssurance(formData: FormData): Promise<void> {
  const scenario = await loadScenario();
  const terms = loadJsonDataset(ASSURANCE_TERMS_FILE, AssuranceTermsFileSchema).data;
  const outcome = checkAssurance(
    scenario,
    { customerId: formData.get("customerId"), startWeek: formData.get("startWeek"), weeks: formData.get("weeks"), m3PerWeek: formData.get("m3PerWeek"), signedBy: formData.get("signedBy") },
    terms.maxWeeks.value,
    await assuranceStore.read(),
  );
  if (!outcome.ok) redirect(`/fill?error=${outcome.error}#contract`);
  if (!(await assuranceStore.append(outcome.contract))) redirect("/fill?error=unknown#contract");
  for (const path of ["/", "/fill", "/board", "/decisions", "/levers", "/calloffs", "/huddle", "/ask"]) revalidatePath(path);
  redirect("/fill?ok=1#contract");
}
