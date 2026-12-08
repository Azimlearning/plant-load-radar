import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Intro } from "./intro";

describe("page intro (usability #4)", () => {
  it("shows the first sentence and folds the rest under How this works, dropping nothing", () => {
    const html = renderToStaticMarkup(<Intro text="One thing first. Then the detail. And more." />);
    expect(html).toContain("<p>One thing first.</p>");
    expect(html).toContain("<summary>How this works</summary><p>Then the detail. And more.</p>");
  });
  it("a one-sentence intro has no fold", () => {
    expect(renderToStaticMarkup(<Intro text="Only this." />)).toBe("<p>Only this.</p>");
  });
});
