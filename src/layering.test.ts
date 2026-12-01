// The architecture, as a test (L8 review). Three rules the review checked by hand:
//  1. Nothing in src imports from outside src. The production build type-checks src only from the files the deploy
//     allowlist (.vercelignore) uploads, so an import of e2e/ or scripts/ breaks the hosted build (it did once).
//  2. src/core (the calculator) imports nothing from the rest of the app: no framework, no data loading, no model.
//  3. Only src/app imports from src/app: the UI sits on top, never underneath.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(process.cwd(), "src");

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : []));
}

const IMPORT = /(?:from|import)\s*\(?\s*["']([^"']+)["']/g;
const imports = (file: string): string[] => [...readFileSync(file, "utf8").matchAll(IMPORT)].map((m) => m[1]!);
const area = (file: string): string => relative(SRC, file).split(sep)[0]!;
/** Where an import lands inside src ("core", "app", ...), or null for a package; "outside" if it leaves src. */
function target(file: string, spec: string): string | null {
  if (spec.startsWith("@/")) return spec.slice(2).split("/")[0]!;
  if (!spec.startsWith(".")) return null;
  const to = relative(SRC, resolve(dirname(file), spec));
  return to.startsWith("..") ? "outside" : to.split(sep)[0]!;
}

const all = files(SRC);

describe("layering", () => {
  it("nothing in src imports from outside src", () => {
    const bad = all.flatMap((f) => imports(f).filter((s) => target(f, s) === "outside").map((s) => `${relative(SRC, f)} -> ${s}`));
    expect(bad).toEqual([]);
  });

  it("the calculator (src/core) imports only from itself and the standard library", () => {
    const bad = all.filter((f) => area(f) === "core").flatMap((f) => imports(f).filter((s) => { const t = target(f, s); return t !== null ? t !== "core" : !s.startsWith("node:") && s !== "vitest"; }).map((s) => `${relative(SRC, f)} -> ${s}`));
    expect(bad).toEqual([]);
  });

  it("only the UI imports from the UI (tests may render pages)", () => {
    const bad = all.filter((f) => area(f) !== "app" && !/\.test\.tsx?$/.test(f)).flatMap((f) => imports(f).filter((s) => target(f, s) === "app").map((s) => `${relative(SRC, f)} -> ${s}`));
    expect(bad).toEqual([]);
  });

  it("the check can fail: it sees an import that leaves src", () => {
    expect(target(join(SRC, "llm", "x.ts"), "../../e2e/y")).toBe("outside");
    expect(target(join(SRC, "llm", "x.ts"), "@/app/shell")).toBe("app");
  });
});
