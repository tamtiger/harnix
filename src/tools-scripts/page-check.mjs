// `browser check`: opens one page at several window sizes, saves a screenshot of each and reports what is measurably
// wrong: uncaught JavaScript errors, responses of 400 and above, broken images on display and sideways scrolling.
// It measures, it does not judge looks: read the screenshots for that.
import { mkdirSync } from "node:fs";
import path from "node:path";

export const DEFAULT_VIEWPORTS = ["1440x900", "1366x768", "390x844"];
const MAX_VIEWPORTS = 8;
const LISTED = 10;
/** The most pictures `harnix tool review-page` takes. */
const REVIEW_IMAGES = 6;
const UNTIL_MS = 15000;

export function parseViewports(values = DEFAULT_VIEWPORTS) {
  if (values.length > MAX_VIEWPORTS) throw new Error(`--viewport can be given at most ${MAX_VIEWPORTS} times`);
  return [...new Set(values)].map((value) => {
    const match = /^(\d{2,4})x(\d{2,4})$/u.exec(value);
    const [width, height] = [Number(match?.[1]), Number(match?.[2])];
    if (match === null || width < 200 || height < 200 || width > 4000 || height > 4000)
      throw new Error(`--viewport "${value}" is not a size from 200x200 to 4000x4000; write it as --viewport 390x844`);
    return { name: `${width}x${height}`, width, height };
  });
}

/** Runs inside the page. Only what a visitor sees counts: hidden images and areas made to scroll are left out. */
export async function inspectPage(limit) {
  const view = document.defaultView;
  const name = (element) => {
    const classes = [...element.classList].slice(0, 2).map((item) => `.${item}`);
    return `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${classes.join("")}`;
  };
  const brokenImages = [];
  for (const image of document.images) {
    const source = image.currentSrc || image.src;
    // An image that has not been asked for yet (lazy, further down) is not complete, so it is not broken.
    if (!source || !image.complete || image.naturalWidth > 0) continue;
    if (!image.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const readable = await image.decode().then(
      () => true,
      () => false,
    );
    if (!readable) brokenImages.push({ element: name(image), src: source.slice(0, 140) });
  }
  const root = document.scrollingElement ?? document.documentElement;
  const clips = (element) => view.getComputedStyle(element).overflowX !== "visible";
  const pageClips = ["hidden", "clip"].some((value) =>
    [document.documentElement, document.body].some((element) => element && view.getComputedStyle(element).overflowX === value),
  );
  const width = root.clientWidth;
  if (pageClips || root.scrollWidth <= width + 1) return { brokenImages: brokenImages.slice(0, limit), overflow: null };
  const past = (element) => element.getBoundingClientRect().right + view.scrollX > width + 1;
  const insideScroller = (element) => {
    for (let up = element.parentElement; up && up !== document.body; up = up.parentElement) if (clips(up)) return true;
    return false;
  };
  const wide = [...document.body.querySelectorAll("*")].filter((element) => past(element) && !insideScroller(element));
  // The innermost elements are the cause; their parents only grew with them.
  const causes = wide.filter((element) => ![...element.children].some((child) => wide.includes(child)));
  return {
    brokenImages: brokenImages.slice(0, limit),
    overflow: {
      pageWidth: root.scrollWidth,
      windowWidth: width,
      elements: causes
        .slice(0, limit)
        .map((element) => ({ element: name(element), right: Math.round(element.getBoundingClientRect().right + view.scrollX) })),
    },
  };
}

async function settle(page, opt) {
  // `wait` is a number only while it is the default; a given one is text.
  const given = typeof opt.wait === "string" ? Number(opt.wait) : undefined;
  if (opt.until) {
    try {
      await page.locator(opt.until).first().waitFor({ state: "visible", timeout: given ?? UNTIL_MS });
      return undefined;
    } catch (error) {
      if (error?.name !== "TimeoutError") throw error;
      return `"${opt.until}" was not visible after ${given ?? UNTIL_MS} ms`;
    }
  }
  // A page that keeps a connection open never goes idle, so this is only a limit, not a failure.
  await page.waitForLoadState("networkidle", { timeout: given ?? Number(opt.wait) }).catch(() => undefined);
  return undefined;
}

const unique = (items) => [...new Set(items)].slice(0, LISTED);

/** One entry per window size; `ok` is false when any of them has a problem. */
export async function checkPage({ ctx, preparePage, url, opt, resolveOut }) {
  const viewports = parseViewports(opt.viewport);
  const results = [];
  for (const { name, width, height } of viewports) {
    // A new page per size: a page that only measures its window once is then measured as a visitor would load it.
    const page = preparePage(await ctx.newPage());
    try {
      await page.setViewportSize({ width, height });
      await page.goto(url, { waitUntil: "load", timeout: 30000 });
      const until = await settle(page, opt);
      const file = resolveOut(`${name}.png`);
      mkdirSync(path.dirname(file), { recursive: true });
      await page.screenshot({ path: file, fullPage: false });
      const { brokenImages, overflow } = await page.evaluate(inspectPage, LISTED);
      const found = {
        ...(until === undefined ? {} : { until }),
        ...(page.__errors.length > 0 ? { errors: unique(page.__errors) } : {}),
        ...(page.__bad.length > 0 ? { bad: unique(page.__bad) } : {}),
        ...(brokenImages.length > 0 ? { brokenImages } : {}),
        ...(overflow === null ? {} : { overflow }),
      };
      const shot = path.relative(process.cwd(), file).split(path.sep).join("/");
      results.push({ viewport: name, ok: Object.keys(found).length === 0, shot, ...found });
    } finally {
      await page.close();
    }
  }
  const shots = results.slice(0, REVIEW_IMAGES).map((result) => `--image "${result.shot}"`);
  return {
    ok: results.every((result) => result.ok),
    url,
    viewports: results,
    // Only when the user wants to comment on the look: the page is never pushed on someone who did not ask.
    ifUserWantsToComment: `harnix tool review-page --no-diff ${shots.join(" ")}`,
  };
}
