// Optional read-only browser smoke test. Run with Playwright Core on NODE_PATH and an installed Chrome.
const assert = require("node:assert/strict");
const { mkdir } = require("node:fs/promises");
const { join } = require("node:path");
const { chromium } = require("playwright-core");

const base = process.env.ALLOCA_PREVIEW_URL || "http://127.0.0.1:3000";
const artifacts = process.env.ALLOCA_UI_ARTIFACTS;
const main = "0xeea773f417c769221b0b6d24d985e4cc1c8579b9ddd05027804b083ce550c225";
const duplicate = "EXKBZ3p662zvKQ6VASyaRNgMxvwcJftzXon9dHHtMYFz";

async function mainTest() {
  if (artifacts) await mkdir(artifacts, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.AUDIT_BROWSER, headless: true, args: process.env.ALLOCA_QA_SOFTWARE_RENDER === "1" ? ["--disable-gpu"] : undefined });
  const checks = [], errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
    const visible = (value, exact = true) => page.getByText(value, { exact }).first().waitFor({ state: "visible", timeout: 30_000 });
    const screen = async (name, fullPage = false) => {
      if (artifacts) await page.screenshot({ path: join(artifacts, `${name}.png`), fullPage, animations: "disabled" });
    };
    const go = async (path) => {
      const response = await page.goto(`${base}${path}`, { waitUntil: "domcontentloaded", timeout: 35_000 });
      assert.equal(response.status(), 200, path);
      await page.locator("h1").waitFor();
      // Let client components hydrate before a test clicks a form control.
      await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(250);
    };
    const tab = (name) => page.getByRole("tab", { name, exact: typeof name === "string" });
    const fit = () => page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    await go("/");
    assert.equal(await page.locator(".site-actions").getByRole("link", { name: "Open app" }).getAttribute("href"), "/studio");
    assert.equal(await page.getByRole("link", { name: "Start the demo" }).getAttribute("href"), "/demo");
    assert.equal(await page.getByRole("link", { name: /judge/i }).count(), 0);
    for (const [name, href] of [["Storefront", "/store"], ["Studio", "/studio"], ["Gateway", "/gateway"], ["Explorer", "/explorer"], ["How to use", "/guide"]]) {
      assert.equal(await page.locator(".site-nav").getByRole("link", { name, exact: true }).getAttribute("href"), href);
    }
    assert.equal(await page.locator(".hero").getByRole("link", { name: /Browse the Storefront/ }).getAttribute("href"), "/store");
    await visible("SUI FULL NODE / YETI FLURRY COLLECTION");
    assert.equal(await page.locator(".landing > section").count(), 12);
    await screen("desktop-hero");
    await screen("desktop-full", true);
    await tab(/Grant permission/).click(); await visible("Give one agent a narrow job.");
    await tab(/Grant permission/).press("ArrowDown"); await visible("Set one unit aside, temporarily.");
    await tab(/On-chain evidence/).click(); await visible("A receipt you can verify.");
    await tab("Expire").click(); await visible("The hold has expired");
    await tab("Release").click(); await visible("12 available");
    await tab(/A repeat is rejected/).click();
    assert.match(await page.getByRole("link", { name: "Inspect the rejected request" }).getAttribute("href"), new RegExp(duplicate));
    await tab("MCP").click(); await page.locator(".code-body").getByText(/StreamableHTTPClientTransport/).first().waitFor();
    await visible("What happens when a hold expires?"); await page.getByText("What happens when a hold expires?", { exact: true }).click();
    assert.equal(await page.locator(".faq-list details[open]").count(), 1);
    checks.push("landing tabs, keyboard, inventory, recorded evidence, FAQ and live proof");

    for (const width of [1920, 1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      const box = await fit(); assert.equal(box.scroll, box.client, `Landing overflow at ${width}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0)); await screen("mobile-hero");
    await page.locator(".mobile-site-menu summary").click();
    await page.getByRole("navigation", { name: "Mobile navigation" }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".mobile-site-menu").getAttribute("open"), null);
    await page.locator(".mobile-site-menu summary").click();
    await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Studio", exact: true }).click();
    await page.getByRole("heading", { name: "Merchant Studio." }).waitFor();
    await page.getByRole("heading", { name: /Yeti Flurry Collection/ }).waitFor({ timeout: 30_000 });
    assert.equal(await page.locator(".console-intro-actions").getByRole("link", { name: "View demo" }).getAttribute("href"), "/demo");
    assert.equal(await page.locator(".console-header").getByRole("link", { name: "View demo" }).getAttribute("href"), "/demo");
    assert.equal(await page.locator(".merchant-quickstart-steps > li").count(), 9);
    assert.equal(await page.locator(".merchant-quickstart").getByRole("button", { name: "Open Drops" }).count(), 1);
    assert.equal((await fit()).scroll, (await fit()).client);
    await page.locator(".merchant-quickstart").getByRole("button", { name: "Open Drops" }).click();
    await page.getByRole("heading", { name: "Testnet drops" }).waitFor();
    assert.equal(await tab("Drops").getAttribute("aria-selected"), "true");
    await tab("Reservations").click(); await visible("Purchased");
    checks.push("mobile menu keyboard, Studio quickstart and live reservation records");

    await page.setViewportSize({ width: 1440, height: 900 });
    await go("/store"); await visible("Yeti Flurry Collection"); await screen("storefront");
    await page.getByRole("link", { name: "Inspect Yeti Flurry Collection", exact: true }).click();
    await page.getByRole("heading", { name: "Reservation terms" }).waitFor();
    await page.getByRole("button", { name: "Connect wallet" }).first().click();
    await page.getByRole("dialog").waitFor(); await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    checks.push("catalog, live terms and wallet dialog (no signature)");

    await go("/gateway");
    assert.equal(await page.locator(".mcp-workflow .code-tabs [role=tab]").count(), 4);
    await page.getByRole("tab", { name: "Sign as agent", exact: true }).click();
    await page.locator(".mcp-workflow pre").getByText(/Transaction\.fromKind/).waitFor();
    assert.match(await page.locator(".mcp-workflow pre").innerText(), /never signs/);
    await page.getByRole("tab", { name: "Verify & errors", exact: true }).click();
    await page.locator(".mcp-workflow pre").getByText(/reservationRequest/).waitFor();
    await page.getByRole("button", { name: "Run request" }).click();
    await page.locator(".gateway-response pre").getByText(/Yeti Flurry Collection/).waitFor({ timeout: 30_000 });
    await page.getByLabel("Operation").selectOption("5");
    await page.getByRole("button", { name: "Run request" }).click();
    await page.locator(".gateway-response pre").getByText(/reservationMatched/).waitFor({ timeout: 30_000 });
    assert.match(await page.locator(".gateway-response pre").innerText(), /"reservationMatched": true/);
    await page.getByLabel("Customer permit ID").fill("0x14b0ff3262a6e49264179c73c24405b128b268e5d11823ae56c9df47c212e855");
    await page.getByRole("button", { name: "Inspect permit", exact: true }).click();
    await visible("This permit cannot place a new hold.");
    assert.match(await page.locator(".workbench-permit .tone").innerText(), /Expired|Exhausted|Revoked/);
    assert.equal(await page.getByRole("button", { name: /Review and sign reservation/ }).count(), 0);
    checks.push("Gateway real requests, MCP workflow, exact verification and read-only Agent Workbench");

    await go(`/explorer?transaction=${duplicate}`);
    assert.equal(await page.locator(".explorer-start-link").count(), 6);
    const startLinks = await page.locator(".explorer-start-link").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    assert.ok(startLinks.includes("/explorer?receipt=0x50c2975e32d051cb078abc3739b82b671d247f6bb4ce56fc611dd3ca2ec51a46"));
    assert.ok(startLinks.includes("/explorer?transaction=8FZqBzzn2AteHtbDzj954BAUEXjBaayrtRP4WaVKbbKx"));
    assert.ok(startLinks.includes("/explorer?transaction=6XKxZgVYwPznrKmp99rPgQiiTSK7WZJve7VaKW41iGBx"));
    await visible("Rejected on-chain"); await visible("ACTIVE_RESERVATION_EXISTS");
    await page.getByRole("link", { name: /Customer receipt/ }).click();
    await page.getByRole("heading", { name: "Purchase receipt" }).waitFor({ timeout: 30_000 });
    await visible("On-chain receipt");
    await page.getByRole("link", { name: /Rejected duplicate reservation/ }).click();
    await page.getByRole("heading", { name: "Transaction evidence" }).waitFor({ timeout: 30_000 });
    await visible("Rejected on-chain"); await visible("ACTIVE_RESERVATION_EXISTS");
    await tab("Purchases").click(); await visible("On-chain receipt");
    await tab("Rejections").click(); await page.getByLabel("Drop ID").fill(main);
    await page.getByRole("button", { name: "Inspect", exact: true }).click();
    await visible("ACTIVE_RESERVATION_EXISTS"); await screen("explorer");
    checks.push("Explorer verified shortcuts, receipt, committed failure and scoped index");

    await go("/docs"); await visible("REST and MCP routes");
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal((await fit()).scroll, (await fit()).client);
    checks.push("Docs and mobile layout");

    await go("/guide"); await page.getByRole("heading", { name: /Here is how to use it/ }).waitFor();
    assert.equal(await page.locator(".guide-flow > li").count(), 5);
    assert.equal(await page.locator(".app-map-card").count(), 5);
    assert.equal(await page.locator(".wallet-setup").count(), 1);
    assert.equal(await page.locator(".merchant-quickstart-steps > li").count(), 9);
    assert.equal(await page.locator(".merchant-quickstart").getByRole("link", { name: /Open Merchant Studio/ }).getAttribute("href"), "/studio#drops");
    const guideWallet = page.locator(".wallet-setup-links").getByRole("link", { name: /Find a Sui wallet/ });
    assert.equal(await guideWallet.getAttribute("href"), "https://www.sui.io/get-started");
    assert.equal(await guideWallet.getAttribute("target"), "_blank");
    assert.match(await guideWallet.getAttribute("rel"), /noopener/);
    assert.equal(await page.locator(".wallet-setup-links").getByRole("link", { name: /Testnet faucet/ }).getAttribute("href"), "https://faucet.sui.io/");
    await page.getByRole("heading", { name: /What each surface does/ }).waitFor();
    await visible("What a live run needs:");
    assert.equal((await fit()).scroll, (await fit()).client);
    checks.push("how-to-use guide, wallet setup, merchant quickstart, app map and mobile layout");

    await page.setViewportSize({ width: 1440, height: 900 });
    await go("/demo"); await page.getByRole("heading", { name: /Five steps/ }).waitFor();
    assert.equal(await page.locator(".site-actions").getByRole("link", { name: "Open app" }).getAttribute("href"), "/studio");
    assert.equal(await page.locator(".wallet-setup").count(), 1);
    assert.equal(await page.locator(".wallet-setup-links").getByRole("link", { name: /Find a Sui wallet/ }).getAttribute("href"), "https://www.sui.io/get-started");
    assert.equal(await page.locator(".demo-step").count(), 5);
    assert.equal(await page.locator(".demo-appmap .app-map-card").count(), 5);
    assert.match((await page.locator(".demo-step .demo-tag").allTextContents()).join(" | "), /CUSTOMER WALLET.*AGENT WALLET.*CUSTOMER WALLET/);
    await visible("Grant one agent a real permission.");
    await visible("Let the agent place the hold.");
    const reset = page.getByRole("button", { name: "Reset progress" });
    if (await reset.isEnabled()) await reset.click();
    await page.getByRole("button", { name: "Mark step done" }).first().click();
    await visible("1 of 5");
    await page.reload({ waitUntil: "domcontentloaded" });
    await visible("1 of 5");
    await page.getByRole("button", { name: "Reset progress" }).click();
    await visible("0 of 5");
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal((await fit()).scroll, (await fit()).client);
    checks.push("five-step live demo, role labels, wallet setup, persisted progress, app map and mobile layout");
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ checks, errors }));
  } finally { await browser.close(); }
}

mainTest().catch((error) => { console.error(error); process.exitCode = 1; });
