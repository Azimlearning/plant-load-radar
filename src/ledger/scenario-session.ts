// Server-side only. The scenario this visitor sees: the committed deck story plus any call-offs they have confirmed, order lines they added from the inbox (L14) and Supply Assurance contracts they signed (L21).

import { ACTIVE_SCENARIO_FILE } from "@/data/active";
import { applyAssurance } from "@/data/assurance";
import { applyCallOffs } from "@/data/calloffs";
import { applyCaptured } from "@/data/captured";
import { loadJsonDataset } from "@/data/loaders";
import { SyntheticScenarioSchema, type SyntheticScenario } from "@/data/schema";
import { assuranceStore, callOffStore, capturedStore } from "./visitor";

export async function loadScenario(): Promise<SyntheticScenario> {
  const base = loadJsonDataset(ACTIVE_SCENARIO_FILE, SyntheticScenarioSchema).data;
  return applyAssurance(applyCaptured(applyCallOffs(base, await callOffStore.read()), await capturedStore.read()), await assuranceStore.read());
}
