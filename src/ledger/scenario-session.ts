// Server-side only. The scenario this visitor sees: the committed deck story plus any call-offs they have confirmed, order lines they added from the inbox (L14) and Supply Assurance contracts they signed (L21).

import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { applyAssurance } from "@/data/assurance";
import { applyCallOffs } from "@/data/calloffs";
import { applyCaptured } from "@/data/captured";
import { loadHistory } from "@/data/history";
import { loadCapture, loadCaptureInputs } from "@/data/inbox";
import { processInbox } from "@/capture/pipeline";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema, type DemoHistory, type SyntheticScenario } from "@/data/schema";
import { blankHistory, blankScenario, isBlank } from "./blank";
import { assuranceStore, callOffStore, capturedStore } from "./visitor";

export async function loadScenario(): Promise<SyntheticScenario> {
  const story = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
  const base = (await isBlank()) ? blankScenario(story) : story;
  return applyAssurance(applyCaptured(applyCallOffs(base, await callOffStore.read()), await capturedStore.read()), await assuranceStore.read());
}

/** The seeded decision history this visitor sees: none on an empty board. */
export async function loadVisitorHistory(): Promise<DemoHistory> {
  const h = loadHistory();
  return (await isBlank()) ? blankHistory(h) : h;
}

/** The orders inbox this visitor sees: the sample messages, or none on an empty board (ADR D-48). */
export async function loadVisitorCapture(): Promise<ReturnType<typeof loadCapture>> {
  if (!(await isBlank())) return loadCapture();
  const { known } = loadCaptureInputs();
  return { result: processInbox([], known), known };
}
