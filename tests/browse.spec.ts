import { test, expect, type Page } from "@playwright/test";

// Synthetic responses are confined to tests; production always reads the Sheet.
const rows = [
  { slug: "test-a", title: "Test Mountain Award", educationPath: "College", schoolType: "Public", communityService: "Required", gpaRequirement: "3.0+" },
  { slug: "test-b", title: "Test Mountain Grant", educationPath: "High School", schoolType: "Private", communityService: "Preferred", gpaRequirement: "2.5+" },
  { slug: "test-c", title: "Test Valley Award", educationPath: "College", schoolType: "Public", communityService: "Required", gpaRequirement: "3.0+" },
];
const endpoint = "https://opensheet.elk.sh/**";
const search = (page: Page) => page.getByRole("searchbox", { name: "Search scholarships by name" });
const cards = (page: Page) => page.locator("#scholarship-results h3");

test("partial name, whitespace, all combined filters, clearing and no results", async ({ page }) => {
  await page.route(endpoint, route => route.fulfill({ json: rows }));
  await page.goto("/browse");
  await expect(cards(page)).toHaveCount(3);
  await search(page).fill("  mOuNtAiN  ");
  await expect(cards(page)).toHaveCount(2);
  await page.getByLabel("Education path", { exact: true }).selectOption("College");
  await page.getByLabel("School type", { exact: true }).selectOption("Public");
  await page.getByLabel("Community involvement", { exact: true }).selectOption("Required");
  await page.getByLabel("GPA requirement", { exact: true }).selectOption("3.0+");
  await expect(cards(page)).toHaveText([rows[0].title]);
  await expect(page.getByRole("status")).toHaveText("1 scholarship found");
  for (const [label, mismatch, restore] of [
    ["Education path", "Trade School", "College"],
    ["School type", "Private", "Public"],
    ["Community involvement", "Preferred", "Required"],
    ["GPA requirement", "4.0", "3.0+"],
  ]) {
    await page.getByLabel(label, { exact: true }).selectOption(mismatch);
    await expect(cards(page)).toHaveCount(0);
    await page.getByLabel(label, { exact: true }).selectOption(restore);
  }
  await search(page).fill("does not exist");
  await expect(page.getByText("No scholarships match your search and filters.", { exact: false })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("0 scholarships found");
  await page.getByRole("button", { name: "Clear scholarship search" }).click();
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue("");
  await expect(cards(page)).toHaveCount(2);
});

test("refresh preserves filters, keeps old results on failure, recovers and stops on navigation", async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route(endpoint, route => {
    requests++;
    return requests === 2
      ? route.fulfill({ status: 503, body: "Unavailable" })
      : route.fulfill({ json: requests >= 3 ? [...rows, { ...rows[0], slug: "test-new", title: "Test Mountain New" }] : rows });
  });
  await page.goto("/browse");
  await expect(cards(page)).toHaveCount(3);
  await search(page).fill("mountain");
  await page.getByLabel("Education path", { exact: true }).selectOption("College");
  await page.clock.fastForward(60_000);
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Previously loaded listings");
  await expect(cards(page)).toHaveText([rows[0].title]);
  await page.clock.fastForward(60_000);
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(search(page)).toHaveValue("mountain");
  await expect(page.getByLabel("Education path", { exact: true })).toHaveValue("College");
  await page.getByRole("link", { name: "← Back", exact: true }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
  const count = requests;
  await page.clock.fastForward(180_000);
  expect(requests).toBe(count);
});

test("loading, timeout, initial failure and automatic recovery", async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route(endpoint, route => {
    requests++;
    if (requests === 1) return; // A stalled request must time out.
    return route.fulfill({ json: rows });
  });
  await page.goto("/browse");
  await expect(page.getByRole("status")).toHaveText("Loading scholarships…");
  await expect.poll(() => requests).toBe(1);
  await page.clock.fastForward(20_000);
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Unable to load");
  await expect(page.getByRole("status")).toHaveText("Scholarships unavailable");
  await expect(page.getByText("No scholarships match", { exact: false })).toHaveCount(0);
  await page.clock.fastForward(40_000);
  await expect(cards(page)).toHaveCount(3);
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("malformed refresh does not replace existing listings", async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route(endpoint, route => route.fulfill({ json: ++requests === 1 ? rows : { error: "Bad sheet response" } }));
  await page.goto("/browse");
  await expect(cards(page)).toHaveCount(3);
  await page.clock.fastForward(60_000);
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(cards(page)).toHaveCount(3);
});

test("search stacks on phones and fits phone, tablet and desktop widths", async ({ page }) => {
  await page.route(endpoint, route => route.fulfill({ json: rows }));
  await page.goto("/browse");
  await expect(cards(page)).toHaveCount(3);
  await search(page).fill("mountain");
  for (const width of [320, 375, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `overflow at ${width}px`).toBe(true);
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
    const input = await search(page).boundingBox();
    expect(input!.width).toBeGreaterThan(150);
    if (width < 640) expect(input!.y).toBeGreaterThan(heading!.y + heading!.height);
    if (width >= 1024) expect(input!.x).toBeGreaterThan(heading!.x + heading!.width);
  }
});
