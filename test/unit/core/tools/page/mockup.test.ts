import { describe, expect, it } from "vitest";

import { findBlocked, inertMockup } from "src/core/tools/page/mockup.js";

const what = (html: string): string[] => findBlocked(html).map((item) => `${item.kind}: ${item.what}`);

describe("mock-up", () => {
  it("finds nothing in a self-contained mock-up", () => {
    expect(
      what(
        '<style>a{background:url(data:image/png;base64,AA)}</style><img src="data:image/png;base64,AA"><a href="https://x.y">x</a><svg><use href="#i"/></svg><!-- <script src="https://a.b/c.js"></script> -->',
      ),
    ).toEqual([]);
  });

  it.each([
    ["<script>alert(1)</script>", ["script: <script>"]],
    ["<SCRIPT type=module src='https://a.b/c.js'></SCRIPT>", ["script: https://a.b/c.js"]],
    ['<button onclick="go()">', ["script: onclick"]],
    ['<a href="javascript:go()">', ["script: javascript:"]],
    ['<link rel="stylesheet" href="https://fonts.x/css?a=1&b=2">', ["resource: https://fonts.x/css?a=1&b=2"]],
    ['<img src="logo.png"><img src=//cdn.x/a.png>', ["resource: logo.png", "resource: //cdn.x/a.png"]],
    ['<img srcset="a.png 1x"><video poster="p.jpg">', ["resource: a.png 1x", "resource: p.jpg"]],
    ["<style>@import 'x.css'; b{background:url( \"bg.png\" )}</style>", ["resource: x.css", "resource: bg.png"]],
    ["<svg><image href='pic.svg'/></svg>", ["resource: pic.svg"]],
    ['<img src="a.png"><img src="a.png">', ["resource: a.png"]],
  ])("lists what will not show in %s", (html, expected) => {
    expect(what(html)).toEqual(expected);
  });

  it("stays fast on text made to slow a pattern down", () => {
    const started = performance.now();
    for (const text of ["<!--", "<script ", "<link ", " src=", "url(", "@import ", " onclick=", "="])
      findBlocked(text.repeat(Math.floor((1024 * 1024) / text.length)));
    expect(performance.now() - started).toBeLessThan(10_000);
  });

  it("turns every tag that could open a connection into an inert one of the same shape", () => {
    const inert = (html: string): string => inertMockup(html).replace(/<style>a,area\{[^<]+<\/style>$/u, "");
    expect(inert('<LINK rel="preconnect" href="https://a.b"><link/><linker>')).toBe(
      '<meta data-LINK rel="preconnect" href="https://a.b"><meta data-link/><linker>',
    );
    expect(inert('<iframe src="x">a</iframe><p>b</p><object data="y"></object><embed src="z">')).toBe(
      '<div data-iframe src="x">a</div><p>b</p><div data-object data="y"></div><meta data-embed src="z">',
    );
    expect(inertMockup("<p>a</p>")).toMatch(/^<p>a<\/p><style>a,area\{pointer-events:none!important\}<\/style>$/u);
  });
});
