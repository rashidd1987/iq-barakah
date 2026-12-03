#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const path = require("node:path");

function localBootstrapCredentials(crmUrl) {
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\b/.test(crmUrl)) return null;
  const dataDir = process.env.CRM_DATA_DIR || path.join(__dirname, "..", "data");
  const file = path.join(dataDir, "bootstrap-admin.txt");
  if (!fs.existsSync(file)) return null;
  const credentials = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const [key, ...valueParts] = line.split("=");
    if (key === "login" || key === "password") {
      credentials[key] = valueParts.join("=").trim();
    }
  }
  if (!credentials.login || !credentials.password) return null;
  return credentials;
}

async function main() {
  const crmUrl = (process.env.CRM_URL || "http://127.0.0.1:8776").replace(/\/$/, "");
  const localCredentials = localBootstrapCredentials(crmUrl);
  const login = process.env.CRM_OWNER_LOGIN || localCredentials?.login || "";
  const password = process.env.CRM_OWNER_PASSWORD || localCredentials?.password || "";
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || "";

  if (!login || !password) {
    throw new Error("CRM_OWNER_LOGIN and CRM_OWNER_PASSWORD are required");
  }

  let playwrightRequire = require;
  if (process.env.PLAYWRIGHT_MODULE_DIR) {
    playwrightRequire = createRequire(`${process.env.PLAYWRIGHT_MODULE_DIR.replace(/\/$/, "")}/`);
  }
  const { chromium } = playwrightRequire("playwright");
  const launchOptions = { headless: true };
  if (executablePath) launchOptions.executablePath = executablePath;

  const browser = await chromium.launch(launchOptions);
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const consoleErrors = [];
  page.on("console", message => {
    const text = message.text();
    if (message.type() === "error" && !text.includes("status of 401 (Unauthorized)")) {
      consoleErrors.push(text);
    }
  });

  async function api(pathname, options = {}) {
    const response = await page.request.fetch(`${crmUrl}${pathname}`, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    let payload = {};
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }
    return { status: response.status(), payload };
  }

  try {
    await page.goto(`${crmUrl}/`, { waitUntil: "domcontentloaded" });
    await page.locator('#loginForm input[name="login"]').fill(login);
    await page.locator('#loginForm input[name="password"]').fill(password);
    await Promise.all([
      page.waitForResponse(response => response.url().includes("/api/auth/login") && response.status() === 200),
      page.locator('#loginForm button[type="submit"]').click(),
    ]);

    await page.goto(`${crmUrl}/?smoke=${Date.now()}#funnel`, { waitUntil: "domcontentloaded" });
    try {
      await page.locator("#screenTitle", { hasText: "Где выпадает оплата" }).waitFor({ timeout: 10000 });
    } catch (error) {
      const debug = await page.evaluate(() => ({
        hash: window.location.hash,
        title: document.querySelector("#screenTitle")?.textContent || "",
        authHidden: document.querySelector("#authScreen")?.hidden ?? null,
        navItems: [...document.querySelectorAll("#nav .nav-item")].map(item => item.textContent.trim()),
        contentText: (document.querySelector("#content")?.textContent || "").slice(0, 800),
      }));
      throw new Error(`${error.message}; routeDebug=${JSON.stringify(debug)}`);
    }
    try {
      await page.locator(".ai-sales-writer", { hasText: "Кому написать сейчас" }).waitFor({ timeout: 10000 });
    } catch (error) {
      const debug = await page.evaluate(() => ({
        hash: window.location.hash,
        title: document.querySelector("#screenTitle")?.textContent || "",
        authHidden: document.querySelector("#authScreen")?.hidden ?? null,
        headings: [...document.querySelectorAll("h1,h2,h3")].slice(0, 16).map(item => item.textContent || ""),
        contentText: (document.querySelector("#content")?.textContent || "").slice(0, 800),
      }));
      throw new Error(`${error.message}; debug=${JSON.stringify(debug)}`);
    }
    try {
      await page.locator(".ai-sales-writer .activity-row").first().waitFor({ timeout: 10000 });
    } catch (error) {
      const debug = await page.evaluate(() => ({
        aiRows: [...document.querySelectorAll(".ai-sales-writer .activity-row")]
          .slice(0, 12)
          .map(item => item.textContent.replace(/\s+/g, " ").trim()),
        writerText: (document.querySelector(".ai-sales-writer")?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 1200),
      }));
      throw new Error(`${error.message}; rowsDebug=${JSON.stringify(debug)}`);
    }
    async function visibleTelegramTarget() {
      return page.evaluate(() => {
        const rows = [...document.querySelectorAll(".ai-sales-writer .activity-row")];
        const row = rows.find(item => {
          const button = item.querySelector("[data-queue-ai-sales-telegram]");
          return button && !button.disabled;
        });
        if (!row) return null;
        const button = row.querySelector("[data-queue-ai-sales-telegram]");
        return {
          clientId: row.getAttribute("data-client") || "",
          index: button.getAttribute("data-queue-ai-sales-telegram") || "",
          rowText: row.textContent.replace(/\s+/g, " ").trim().slice(0, 180),
        };
      });
    }

    let target = await visibleTelegramTarget();
    if (!target) {
      const candidate = page.locator(".ai-sales-writer .activity-row").first();
      const candidateClientId = await candidate.getAttribute("data-client");
      const clients = await api("/api/clients");
      assert.equal(clients.status, 200);
      const client = clients.payload.find(item => String(item.id) === String(candidateClientId));
      assert.ok(client, "Visible AI sales client was not found in clients API");
      const updated = await api("/api/clients", {
        method: "POST",
        data: { ...client, telegramId: `780${String(Date.now()).slice(-6)}` },
      });
      assert.equal(updated.status, 201);
      await page.goto(`${crmUrl}/?smoke=${Date.now()}#funnel`, { waitUntil: "domcontentloaded" });
      await page.locator("#screenTitle", { hasText: "Где выпадает оплата" }).waitFor({ timeout: 10000 });
      await page.locator(".ai-sales-writer .activity-row").first().waitFor({ timeout: 10000 });
      target = await visibleTelegramTarget();
    }
    assert.ok(target, "No visible AI sales Telegram button became enabled after QA setup");
    const clientId = target.clientId;
    const rowText = target.rowText;
    const telegramButton = page.locator(`[data-queue-ai-sales-telegram="${target.index}"]`).first();
    await telegramButton.click();
    await page.locator("#todayFocus", { hasText: "Telegram поставлено" }).waitFor({ timeout: 10000 });

    const pending = await api("/api/notifications/outbox?status=pending");
    assert.equal(pending.status, 200);
    const notification = pending.payload.find(item =>
      item.source === "ai_sales_writer" &&
      String(item.targetClientId) === String(clientId) &&
      item.aiSourceScreen === "funnel"
    );
    assert.ok(notification, "AI sales Telegram notification was not found in pending outbox");
    assert.equal(notification.channel, "telegram");
    assert.equal(notification.status, "pending");
    assert.equal(notification.aiSourceScreen, "funnel");

    const duplicate = await api("/api/sales/telegram/outbox", {
      method: "POST",
      data: {
        clientId,
        title: notification.title,
        message: notification.message,
        actionType: notification.aiActionType,
      },
    });
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.payload.created, false);
    assert.equal(duplicate.payload.notification.id, notification.id);

    const marked = await api(`/api/notifications/outbox/${encodeURIComponent(notification.id)}/mark`, {
      method: "POST",
      data: { status: "sent", providerMessageId: "smoke-redacted" },
    });
    assert.equal(marked.status, 200);
    assert.equal(marked.payload.status, "sent");
    assert.equal(marked.payload.attempts, 1);

    const sent = await api("/api/notifications/outbox?status=sent");
    assert.equal(sent.status, 200);
    assert.ok(sent.payload.some(item => item.id === notification.id && item.status === "sent"));

    const focus = await page.locator("#todayFocus").innerText();
    console.log(JSON.stringify({
      status: "ok",
      crmUrl,
      browserClick: {
        selector: "data-queue-ai-sales-telegram",
        focus,
        row: rowText.slice(0, 180),
        queuedStatus: notification.status,
        targetClientId: notification.targetClientId,
        targetTelegramId: "present",
      },
      bridgeStatusSmoke: {
        notificationId: notification.id,
        marked: marked.payload.status,
        attempts: marked.payload.attempts,
      },
      duplicateProtection: {
        created: duplicate.payload.created,
      },
      consoleErrors: consoleErrors.slice(0, 5),
    }, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(JSON.stringify({
    status: "failed",
    error: error.message,
  }, null, 2));
  process.exit(1);
});
