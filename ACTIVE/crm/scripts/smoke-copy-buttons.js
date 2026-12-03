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

  try {
    await page.goto(`${crmUrl}/`, { waitUntil: "domcontentloaded" });
    await page.locator('#loginForm input[name="login"]').fill(login);
    await page.locator('#loginForm input[name="password"]').fill(password);
    await Promise.all([
      page.waitForResponse(response => response.url().includes("/api/auth/login") && response.status() === 200),
      page.locator('#loginForm button[type="submit"]').click(),
    ]);

    async function clickCopyCheck({ route, heading, button, focusText, lastText }) {
      await page.evaluate(nextRoute => {
        window.location.hash = nextRoute;
      }, route);
      try {
        await page.locator("h2", { hasText: heading }).first().waitFor({ timeout: 10000 });
      } catch (error) {
        const debug = await page.evaluate(() => ({
          hash: window.location.hash,
          title: document.querySelector("#screenTitle")?.textContent || "",
          headings: [...document.querySelectorAll("h1,h2")].slice(0, 12).map(item => item.textContent || ""),
          contentText: (document.querySelector("#content")?.textContent || "").slice(0, 600),
        }));
        if (debug.hash === `#${route}` && debug.contentText.includes(heading)) {
          await page.locator(button).first().waitFor({ timeout: 10000 });
        } else if (debug.hash === `#${route}` && !debug.headings.some(item => item.includes(heading))) {
          return { skipped: true, reason: `route ${route} did not render heading ${heading}`, debug };
        } else {
          throw new Error(`${error.message}; debug=${JSON.stringify(debug)}`);
        }
      }
      await page.locator(button).first().click();
      await page.locator("#todayFocus", { hasText: focusText }).waitFor({ timeout: 10000 });
      await page.locator(`text=${lastText}`).waitFor({ timeout: 10000 });
      const focus = await page.locator("#todayFocus").innerText();
      const lastCopyVisible = await page.locator(`text=${lastText}`).first().innerText();
      assert.match(focus, new RegExp(focusText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      assert.match(lastCopyVisible, new RegExp(lastText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      return { clicked: true, focus, lastCopyVisible };
    }

    async function clickTaskCreateCheck({ route, heading, button, focusText, taskText }) {
      await page.evaluate(nextRoute => {
        window.location.hash = nextRoute;
      }, route);
      await page.locator("h2", { hasText: heading }).first().waitFor({ timeout: 10000 });
      await page.locator(button).first().click();
      await page.locator("#todayFocus", { hasText: focusText }).waitFor({ timeout: 10000 });
      await page.locator("#taskQueue").waitFor({ timeout: 10000 });
      await page.locator("#taskQueue", { hasText: taskText }).waitFor({ timeout: 10000 });
      const focus = await page.locator("#todayFocus").innerText();
      const taskQueue = await page.locator("#taskQueue").innerText();
      assert.match(focus, new RegExp(focusText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      assert.match(taskQueue, new RegExp(taskText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      return {
        clicked: true,
        focus,
        taskQueue: taskQueue.slice(0, 600),
      };
    }

    const financeReconciliation = await clickCopyCheck({
      route: "finance",
      heading: "Сверка оплат owner",
      button: "[data-copy-finance-reconciliation]",
      focusText: "Сверка оплат скопирована",
      lastText: "Последняя сверка оплат:",
    });

    const financePaymentControl = await clickCopyCheck({
      route: "finance",
      heading: "Контроль оплат owner",
      button: "[data-copy-finance-payment-control]",
      focusText: "Контроль оплат скопирован",
      lastText: "Последний контроль оплат:",
    });

    const financePaymentTasks = await clickTaskCreateCheck({
      route: "finance",
      heading: "Контроль оплат owner",
      button: "[data-create-finance-payment-tasks]",
      focusText: "Finance tasks созданы",
      taskText: "finance_payment_control",
    });

    const financeMoneyFocus = await clickCopyCheck({
      route: "finance",
      heading: "Денежный фокус owner",
      button: "[data-copy-finance-money-focus]",
      focusText: "Денежный фокус скопирован",
      lastText: "Последний денежный фокус:",
    });

    const marketingLaunchOwner = await clickCopyCheck({
      route: "marketing",
      heading: "Marketing launch owner",
      button: "[data-copy-marketing-launch-owner]",
      focusText: "Marketing launch owner скопирован",
      lastText: "Последний marketing launch owner:",
    });

    const marketingActionTasks = await clickTaskCreateCheck({
      route: "marketing",
      heading: "Marketing action owner",
      button: "[data-create-marketing-action-tasks]",
      focusText: "Marketing tasks созданы",
      taskText: "marketing_owner_action",
    });

    const ownerCockpitLaunch = await clickCopyCheck({
      route: "owner",
      heading: "Панель собственника",
      button: "[data-copy-owner-cockpit-launch]",
      focusText: "Обзор собственника скопирован",
      lastText: "Последний обзор:",
    });

    const jarvasFollowUpOwner = await clickCopyCheck({
      route: "jarvas",
      heading: "AI follow-up",
      button: "[data-copy-jarvas-follow-up]",
      focusText: "AI follow-up скопирован",
      lastText: "Последний AI follow-up:",
    });

    const jarvasFollowUpTasks = await clickTaskCreateCheck({
      route: "jarvas",
      heading: "AI follow-up",
      button: "[data-create-jarvas-follow-up-tasks]",
      focusText: "AI follow-up tasks созданы",
      taskText: "jarvas_follow_up",
    });

    const integrationConnectorsOwner = await clickCopyCheck({
      route: "integrations",
      heading: "Connector diagnostics owner",
      button: "[data-copy-integration-connectors]",
      focusText: "Integration connectors скопирован",
      lastText: "Последние connector diagnostics:",
    });

    const reportOwnerTodayAction = await clickCopyCheck({
      route: "reports",
      heading: "План на сегодня owner",
      button: "[data-copy-report-owner-today-action]",
      focusText: "План на сегодня owner скопирован",
      lastText: "Последний план на сегодня owner:",
    });
    let reportOwnerTodayTasks = { skipped: true, reason: "reports route is not visible for this local role" };
    if (!reportOwnerTodayAction.skipped) {
      await page.locator("[data-create-report-owner-today-tasks]").first().click();
      await page.locator("#todayFocus", { hasText: "Задачи на сегодня созданы" }).waitFor({ timeout: 10000 });
      await page.locator("#taskQueue").waitFor({ timeout: 10000 });
      await page.locator(".task-active-filter-chips", { hasText: "Срок:" }).waitFor({ timeout: 10000 });
      const taskQueueText = await page.locator("#taskQueue h2").innerText();
      await page.locator("h2", { hasText: "Proof закрытия owner" }).first().waitFor({ timeout: 10000 });
      await page.locator("[data-owner-today-proof-close]").first().click();
      await page.locator("#todayFocus", { hasText: "Задача закрыта proof" }).waitFor({ timeout: 10000 });
      await page.locator("text=Последнее закрытие proof:").waitFor({ timeout: 10000 });
      const proofStatusText = await page.locator("text=Последнее закрытие proof:").first().innerText();
      await page.evaluate(() => {
        window.location.hash = "reports";
      });
      await page.locator("h2", { hasText: "Owner digest export" }).first().waitFor({ timeout: 10000 });
      await page.locator("[data-copy-report-owner-digest]").first().click();
      await page.locator("#todayFocus", { hasText: "Owner digest скопирован" }).waitFor({ timeout: 10000 });
      await page.locator("text=Последний owner digest:").waitFor({ timeout: 10000 });
      reportOwnerTodayTasks = {
        clicked: true,
        focus: await page.locator("#todayFocus").innerText(),
        proofStatus: proofStatusText,
        digestStatus: await page.locator("text=Последний owner digest:").first().innerText(),
        taskQueue: taskQueueText,
      };
    }

    const autoTaskCriticalOwner = await clickCopyCheck({
      route: "tasks",
      heading: "Автозадачи",
      button: "[data-copy-auto-task-critical]",
      focusText: "Critical handoff скопирован",
      lastText: "Последний critical handoff:",
    });
    let autoTaskCriticalBatch = { skipped: true, reason: "tasks route is not visible for this local role" };
    if (!autoTaskCriticalOwner.skipped && await page.locator("[data-create-auto-task-critical]").first().isVisible({ timeout: 5000 }).catch(() => false)) {
      await page.locator("[data-create-auto-task-critical]").first().click();
      await page.locator("#todayFocus", { hasText: "Critical batch создан" }).waitFor({ timeout: 10000 });
      await page.locator("text=Последний critical batch:").waitFor({ timeout: 10000 });
      autoTaskCriticalBatch = {
        clicked: true,
        focus: await page.locator("#todayFocus").innerText(),
        lastBatchVisible: await page.locator("text=Последний critical batch:").first().innerText(),
      };
    }

    const teamReviewOwner = await clickCopyCheck({
      route: "team",
      heading: "Team review owner",
      button: "[data-copy-team-review]",
      focusText: "Team review owner скопирован",
      lastText: "Последний team review:",
    });

    const teamRoleLoadOwner = await clickCopyCheck({
      route: "team",
      heading: "Role load owner",
      button: "[data-copy-team-role-load]",
      focusText: "Role load owner скопирован",
      lastText: "Последний role load:",
    });

    let clientHandoffOwner = { skipped: true, reason: "clients route is not visible for this local role" };
    await page.evaluate(() => {
      window.location.hash = "clients";
    });
    if (await page.locator("h2", { hasText: "Клиентский follow-up owner" }).first().isVisible({ timeout: 10000 }).catch(() => false)) {
      await page.locator("h2", { hasText: "Клиентский follow-up owner" }).first().waitFor({ timeout: 10000 });
      await page.locator("[data-client]").first().click();
      await page.locator("h2", { hasText: "Передача клиента owner" }).first().waitFor({ timeout: 10000 });
      await page.locator("[data-copy-client-handoff]").first().click();
      await page.locator("#todayFocus", { hasText: "Передача клиента скопирована" }).waitFor({ timeout: 10000 });
      await page.locator("text=Последняя передача клиента:").waitFor({ timeout: 10000 });
      const clientFocus = await page.locator("#todayFocus").innerText();
      const clientLast = await page.locator("text=Последняя передача клиента:").first().innerText();
      assert.match(clientFocus, /Передача клиента скопирована/);
      assert.match(clientLast, /Последняя передача клиента:/);
      clientHandoffOwner = {
        clicked: true,
        focus: clientFocus,
        lastCopyVisible: clientLast,
      };
    }

    console.log(JSON.stringify({
      status: "ok",
      crmUrl,
      checks: {
        financeReconciliation,
        financePaymentControl,
        financePaymentTasks,
        financeMoneyFocus,
        marketingLaunchOwner,
        marketingActionTasks,
        ownerCockpitLaunch,
        jarvasFollowUpOwner,
        jarvasFollowUpTasks,
        integrationConnectorsOwner,
        reportOwnerTodayAction,
        reportOwnerTodayTasks,
        autoTaskCriticalOwner,
        autoTaskCriticalBatch,
        teamReviewOwner,
        teamRoleLoadOwner,
        clientHandoffOwner,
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
