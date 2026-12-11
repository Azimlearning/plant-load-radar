/**
 * Evaluate a reader against the 22 invented sample messages.
 *   npx tsx scripts/eval-llm.ts rules             offline: the rules reader (the baseline any model must beat)
 *   npx tsx scripts/eval-llm.ts model             live: needs OPENAI_API_KEY (or PLR_LLM_PROVIDER=anthropic and ANTHROPIC_API_KEY) and PLR_LLM_MODE=live (or record); spends real money
 *   npx tsx scripts/eval-llm.ts rules --write refdocs/evals/rules-reader.md
 *   add --set mixed to score the five mixed Malay-English messages instead (L20)
 * The model run costs a few cents with the default model and is capped by PLR_LLM_MAX_CALLS. It has not been run in this
 * environment (there is no key here); run it locally and keep the report with the date and the model id.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { extractWithRules, partyNames } from "../src/capture/rules";
import { loadCaptureInputs } from "../src/data/inbox";
import { loadJsonDataset } from "../src/data/loaders";
import { InboxFileSchema } from "../src/data/schema";
import { getProvider } from "../src/llm";
import { llmConfig } from "../src/llm/config";
import { costUsd, evaluate, reportMarkdown } from "../src/llm/eval";
import { readMessageWithModel } from "../src/llm/intake";
import { parseQuestion } from "../src/capture/question";
import { AskQuestionsFileSchema } from "../src/data/schema";
import { readQuestion, readQuestionWithModel } from "../src/llm/question";
import { evaluateQuestions, questionReportMarkdown } from "../src/llm/question-eval";

async function main(): Promise<void> {
  const which = process.argv[2] ?? "rules";
  const writeAt = process.argv.includes("--write") ? process.argv[process.argv.indexOf("--write") + 1] : undefined;
  // --set mixed: the five mixed Malay-English messages (L20), scored apart from the 22-message baseline.
  const mixed = process.argv.includes("--set") && process.argv[process.argv.indexOf("--set") + 1] === "mixed";
  const file = loadJsonDataset(mixed ? "synthetic/inbox-samples-mixed.json" : "synthetic/inbox-samples.json", InboxFileSchema).data;
  const { known } = loadCaptureInputs();

  let report: string;
  if (which === "rules") {
    report = reportMarkdown(await evaluate("Rules reader", (m) => extractWithRules(m, known), file.messages, known));
  } else if (which === "model") {
    const config = llmConfig();
    const provider = getProvider(config);
    if (!provider) {
      console.error("The model reader is not available: set OPENAI_API_KEY and PLR_LLM_MODE=live (or record). Nothing was run.");
      process.exit(1);
    }
    let inputTokens = 0;
    let outputTokens = 0;
    let failures = 0;
    const r = await evaluate(
      provider.name,
      async (m) => {
        const out = await readMessageWithModel(provider, m, partyNames(known));
        if (!out.ok) {
          failures += 1;
          return [];
        }
        inputTokens += out.usage.inputTokens;
        outputTokens += out.usage.outputTokens;
        return out.lines;
      },
      file.messages,
      known,
    );
    const usd = costUsd(config.model, inputTokens, outputTokens);
    const cost = usd === null ? "no price on file for this model; work it out from the tokens" : `about US$${usd.toFixed(4)} at the published price (see PRICES_USD_PER_MTOK in src/llm/eval.ts for the source and date)`;
    report = reportMarkdown(r, ["", `- Model: ${config.model}. Run on ${new Date().toISOString().slice(0, 10)}. Calls that failed and were scored as no lines: ${failures}.`, `- Tokens: ${inputTokens} in, ${outputTokens} out. Cost: ${cost}.`]);
  } else if (which === "ask-rules" || which === "ask-model") {
    const questions = loadJsonDataset("synthetic/ask-questions.json", AskQuestionsFileSchema).data;
    if (which === "ask-rules") {
      report = questionReportMarkdown(await evaluateQuestions("Rules reader", parseQuestion, questions));
    } else {
      const config = llmConfig();
      const provider = getProvider(config);
      if (!provider) {
        console.error("The model reader is not available: set OPENAI_API_KEY and PLR_LLM_MODE=live (or record). Nothing was run.");
        process.exit(1);
      }
      let inputTokens = 0;
      let outputTokens = 0;
      let failures = 0;
      // The model alone on every question, then what the page does: rules first, the model only when the rules cannot read it.
      const alone = await evaluateQuestions(`${provider.name}, alone`, async (text, asOf) => {
        const r = await readQuestionWithModel(provider, text, asOf);
        if (!r.ok) {
          failures += 1;
          return parseQuestion("", asOf);
        }
        inputTokens += r.usage.inputTokens;
        outputTokens += r.usage.outputTokens;
        return r.parsed;
      }, questions);
      const combined = await evaluateQuestions(`Rules reader, then ${provider.name} when the rules cannot read it (what the page does)`, async (text, asOf) => (await readQuestion(text, asOf, provider)).parsed, questions);
      const usd = costUsd(config.model, inputTokens, outputTokens);
      const footer = [`- Model: ${config.model}. Run on ${new Date().toISOString().slice(0, 10)}. Failed calls (scored as nothing read): ${failures}.`, `- Tokens for the model-alone run: ${inputTokens} in, ${outputTokens} out. Cost: ${usd === null ? "no price on file" : `about US$${usd.toFixed(4)}`}. The combined run repeats some of the same requests, served from memory at no cost.`];
      report = [questionReportMarkdown(alone, ["", ...footer]), questionReportMarkdown(combined)].join("\n");
    }
  } else {
    console.error("Usage: tsx scripts/eval-llm.ts rules|model|ask-rules|ask-model [--write path]");
    process.exit(1);
  }

  console.log(report);
  if (writeAt) {
    mkdirSync(dirname(writeAt), { recursive: true });
    writeFileSync(writeAt, report);
    console.log(`wrote ${writeAt}`);
  }

}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
