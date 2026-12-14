import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Intro } from "./intro";

describe("page lede (L30)", () => {
  it("shows one status line: the first sentence only, no fold", () => {
    const html = renderToStaticMarkup(<Intro text="One thing first. Then the detail. And more." />);
    expect(html).toBe('<p class="status-line">One thing first.</p>');
  });
  it("a one-sentence lede is shown whole", () => {
    expect(renderToStaticMarkup(<Intro text="Only this." />)).toBe('<p class="status-line">Only this.</p>');
  });
});
