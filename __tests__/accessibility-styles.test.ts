import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// Expand the same local stylesheet imports as the application's CSS entry point,
// in their declared order, because jsdom does not load imported stylesheet files.
function readStylesheet(filename: string): string {
  return readFileSync(filename, "utf8").replace(
    /@import\s+["'](\.\/[^"']+)["'];/g,
    (_, path: string) => readStylesheet(resolve(dirname(filename), path)),
  );
}

let stylesheet: HTMLStyleElement;
let rules: CSSStyleRule[];

beforeAll(() => {
  stylesheet = document.createElement("style");
  stylesheet.textContent = readStylesheet("app/globals.css");
  document.head.append(stylesheet);
  rules = Array.from(stylesheet.sheet!.cssRules).filter(
    (rule): rule is CSSStyleRule => rule instanceof CSSStyleRule,
  );
});

afterAll(() => stylesheet.remove());

// Inspect the actual CSS declarations used by the components, not just
// the standalone color tokens, so regressions in selectors fail the tests.
function declaration(selector: string, property: string): string {
  const value = rules
    .filter((rule) => rule.selectorText === selector)
    .map((rule) => rule.style.getPropertyValue(property).trim())
    .filter(Boolean)
    .pop();
  if (!value) throw new Error(`Missing declaration: ${selector} { ${property} }`);
  const token = value.match(/^var\((--[\w-]+)\)$/);
  return token ? declaration(":root", token[1]) : value;
}

function luminance(hex: string) {
  let value = hex.replace("#", "");
  if (value.length === 3) value = value.split("").map((c) => c + c).join("");
  if (!/^[\da-f]{6}$/i.test(value)) throw new Error(`Expected a hex color: ${hex}`);
  const [r, g, b] = (value.match(/../g) ?? []).map((part) => {
    const channel = Number.parseInt(part, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const light = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light[0] + 0.05) / (light[1] + 0.05);
}

test.each([
  [".search-input", "color", ".search-input", "background"],
  [".search-button", "color", ".search-button", "background"],
  [".search-button", "color", ".search-button:hover", "background"],
  [".units-btn", "color", ".units-btn", "background"],
  [".units-label", "color", ".units-panel", "background"],
  [".dropdown-item-city", "color", ".dropdown-city", "background"],
  [".dropdown-button", "color", ".dropdown-button", "background-color"],
])("%s has at least 4.5:1 text contrast on its declared background", (fgSelector, fgProperty, bgSelector, bgProperty) => {
  expect(contrast(
    declaration(fgSelector, fgProperty),
    declaration(bgSelector, bgProperty),
  )).toBeGreaterThanOrEqual(4.5);
});

test("keyboard focus indicators are present and have high contrast against the app background", () => {
  const outline = declaration(":where(button, a, input, select, [tabindex]):focus-visible", "outline");
  expect(outline).toContain("2px solid");
  expect(outline).toContain("var(--neutral-0)");
  expect(contrast(declaration(":root", "--neutral-0"), declaration("body", "background"))).toBeGreaterThanOrEqual(3);
  expect(declaration(".search-input:focus-visible", "outline")).toContain("2px solid");
  expect(declaration(".units-option:has(input:focus-visible)", "outline")).toContain("2px solid");
  expect(declaration(".dropdown-item-city.active", "outline")).toContain("2px solid");
});

test("native unit radios cover the entire clickable row without hiding keyboard focus", () => {
  expect(declaration(".units-option", "position")).toBe("relative");
  expect(declaration(".units-radio", "position")).toBe("absolute");
  expect(declaration(".units-radio", "inset")).toBe("0");
  expect(declaration(".units-radio", "width")).toBe("100%");
  expect(declaration(".units-radio", "height")).toBe("100%");
  expect(declaration(".units-radio", "opacity")).toBe("0");
  expect(declaration(".units-radio", "cursor")).toBe("pointer");
  expect(declaration(".units-option:has(input:focus-visible)", "outline")).toContain("2px solid");
});
