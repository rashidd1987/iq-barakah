const money = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
const short = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const API_BASE = "/api";
const USD_RUB_RATE = 90;
const SONNET_PRICING = {
  inputPerMillionUsd: 3,
  outputPerMillionUsd: 15,
  normalMonthlyUsdPer100: 3,
  minMonthlyUsdPer100: 1,
  maxMonthlyUsdPer100: 5,
};

const routes = [
  ["owner", "", "Главная"],
  ["clients", "", "Клиенты"],
  ["funnel", "", "Продажи"],
  ["finance", "", "Финансы"],
  ["marketing", "", "Маркетинг"],
  ["leaders", "", "Лидеры мнений"],
  ["barakah", "", "Баракат"],
  ["alerts", "", "Риски"],
  ["tasks", "", "Задачи"],
  ["team", "", "Команда"],
  ["reports", "", "Отчёты"],
  ["jarvas", "", "Джарвас"],
  ["access", "", "Доступы"],
  ["integrations", "", "Интеграции"],
];
const ownerPrimaryRouteIds = ["owner", "clients", "funnel", "finance", "leaders", "team", "tasks", "reports"];

const programs = ["IQ Barakah Старт", "Путь IQ Barakah - 5 000 ₽/мес", "Поток", "Лидер Уммы"];
const programPrices = {
  "Путь IQ Barakah - 5 000 ₽/мес": 5000,
};
const programPlaceholder = "Программа не выбрана";
const sources = ["Telegram", "Instagram", "Сайт", "Рекомендации", "YouTube", "WhatsApp", "Офлайн"];
const utmSources = ["telegram", "instagram", "yandex", "youtube", "whatsapp", "vk", "email", "referral"];
const utmMediums = ["post", "story", "reels", "cpc", "bio", "message", "broadcast", "video"];
const marketingViewEvents = new Set(["view", "site.view", "page.view"]);
const marketingClickEvents = new Set(["click", "cta.click", "checkout.click"]);
const marketingLeadEvents = new Set(["lead", "lead.submit", "contact.submit", "checkout.start", "invoice.created"]);
const marketingPaidEvents = new Set(["paid", "payment.paid", "payment.succeeded", "payment.completed"]);
const utmPages = [
  ["/", "Главная"],
  ["/iq-barakah.html", "IQ Barakah Старт"],
  ["/ecosystem.html", "Экосистема"],
];
const telegramBotUrl = "https://t.me/iqbaraka_bot";
const curators = ["Рашид", "Куратор Амина", "Куратор Юсуф", "Продажи", "Методолог"];
const stages = ["Новый лид", "Диагностика", "Предложение", "Ожидает оплату", "Оплачен"];

const firstNames = ["Амина", "Фатима", "Юсуф", "Омар", "Зайнаб", "Мариям", "Ибрагим", "Асия", "Муса", "Лейла", "Хадиджа", "Али"];
const lastNames = ["Садыкова", "Ахмадова", "Магомедов", "Хасанова", "Нуриева", "Каримова", "Рахимов", "Абдуллаев", "Юсупова", "Саидова"];

const roles = {
  owner: {
    label: "Собственник",
    user: "Рашид",
    routes: routes.map(([id]) => id),
    note: "видит деньги, клиентов, маркетинг, команду и доступы",
  },
  curator: {
    label: "Куратор",
    user: "Куратор Амина",
    routes: ["owner", "clients", "tasks", "alerts", "reports"],
    note: "видит только своих учеников, задачи и просрочки",
  },
  sales: {
    label: "Продажи",
    user: "Продажи",
    routes: ["owner", "clients", "funnel", "marketing", "leaders", "barakah", "tasks", "alerts", "reports"],
    note: "видит лиды, оплаты, воронку и источники",
  },
  methodologist: {
    label: "Методолог",
    user: "Методолог",
    routes: ["owner", "clients", "tasks", "alerts", "team", "reports"],
    note: "видит обучение, прогресс, задания и удержание",
  },
};

const state = {
  route: location.hash.replace("#", "") || "owner",
  role: "owner",
  currentUser: null,
  financeTab: "overview",
  alertStatus: "active",
  alertSeverity: "all",
  alertCategory: "all",
  taskFilter: "all",
  taskDueFilter: "all",
  taskAssigneeFilter: "all",
  taskHandoffFocus: "",
  taskHandoffCopyStatus: null,
  autoTaskCriticalCopyStatus: null,
  autoTaskCriticalBatchStatus: null,
  taskQaChecklistStatus: null,
  taskQaReportStatus: null,
  taskResponsibilityCopyStatus: null,
  reportTaskResponsibilityCopyStatus: null,
  reportTaskMovementCopyStatus: null,
  reportAuditFreshnessCopyStatus: null,
  reportOwnerProofBoardCopyStatus: null,
  reportOwnerReviewPacketCopyStatus: null,
  reportOwnerReviewMinutesCopyStatus: null,
  reportWeeklyExecutionCopyStatus: null,
  reportTaskTrendCopyStatus: null,
  reportOwnerActionPlanCopyStatus: null,
  reportOwnerCommitmentCopyStatus: null,
  reportOwnerWeeklySummaryCopyStatus: null,
  reportOwnerRiskDigestCopyStatus: null,
  reportOwnerTodayActionCopyStatus: null,
  reportOwnerTodayTaskStatus: null,
  reportOwnerDigestCopyStatus: null,
  ownerTodayProofCloseStatus: null,
  ownerCockpitCopyStatus: null,
  reportOwnerWeeklyReviewCopyStatus: null,
  reportOwnerFollowUpCopyStatus: null,
  reportOwnerWeeklyPulseCopyStatus: null,
  reportOwnerQaBaselineCopyStatus: null,
  reportOwnerQaCoverageCopyStatus: null,
  reportOwnerQaPlanCopyStatus: null,
  reportOwnerQaClosureCopyStatus: null,
  reportOwnerQaDebtCopyStatus: null,
  reportIntegrationQaCopyStatus: null,
  ownerDailyPulseCopyStatus: null,
  ownerDailyPulseQaCopyStatus: null,
  ownerDailyPulseEvidenceCopyStatus: null,
  alertSlaHandoffCopyStatus: null,
  integrationQaCopyStatus: null,
  integrationQaSmokeCopyStatus: null,
  integrationBoundaryCopyStatus: null,
  integrationConnectorCopyStatus: null,
  integrationRegressionGuardCopyStatus: null,
  notificationDeliveryTaskStatus: null,
  accessReviewCopyStatus: null,
  accessHandoffTaskStatus: null,
  financeMoneyFocusCopyStatus: null,
  financePaymentControlCopyStatus: null,
  financePaymentTaskStatus: null,
  financeReconciliationCopyStatus: null,
  referralPayoutCopyStatus: null,
  referralPayoutTaskStatus: null,
  influenceLeaderCopyStatus: null,
  influenceLeaderTaskStatus: null,
  aiSalesWriterCopyStatus: null,
  aiSalesWriterMessageStatus: null,
  aiSalesTelegramStatus: null,
  teamReviewCopyStatus: null,
  teamLearningTaskStatus: null,
  teamRoleCopyStatus: null,
  marketingActionCopyStatus: null,
  marketingActionTaskStatus: null,
  marketingLaunchCopyStatus: null,
  clientFollowUpCopyStatus: null,
  clientHandoffCopyStatus: null,
  jarvasFollowUpCopyStatus: null,
  jarvasFollowUpTaskStatus: null,
  jarvasSourceFilter: "all",
  jarvasFollowUpFilter: "all",
  financeReserveCheck: null,
  query: "",
  clientProgramFilter: "",
  clientStatusFilter: "",
  clientSourceFilter: "",
  clientSortKey: "enteredAt",
  clientSortDirection: "desc",
  clients: generateClients(104),
  tasks: [],
  leads: [],
  payments: [],
  progress: [],
  marketingEvents: [],
  budgets: [],
  alerts: [],
  audit: [],
  users: [],
  yandexMetrica: null,
  lastBotSync: null,
  integrationInbox: {
    events: [],
    counts: {},
    sources: {},
    connectors: [],
    notifications: { items: [], statuses: {} },
    totals: {},
  },
};

const api = {
  online: false,
  globalEventsBound: false,
};

const aiActionLabels = {
  freeze_budget: "Зафиксировать лимит бюджета",
  audit_marketing: "Сверить маркетинг с оплатами",
  collect_debt: "Дожать ожидающие оплаты",
  message_client: "Отправить мягкое сообщение",
  scale_channel: "Проверить масштабирование канала",
  pause_channel: "Проверить слабый канал",
  connect_events: "Подключить события аналитики",
  daily_focus: "Фокус дня",
  clean_tasks: "Проверить задачи",
  client_followup: "Вернуть клиента в движение",
  referral_followup: "Активировать реферальную ссылку",
  alert_action: "Закрыть уведомление",
  audit_marketing_path: "Проверить путь до оплаты",
  fix_attribution: "Исправить атрибуцию",
};

const aiSourceScreenLabels = {
  owner: "Главная",
  clients: "Клиенты",
  funnel: "Продажи",
  finance: "Финансы",
  marketing: "Маркетинг",
  leaders: "Лидеры мнений",
  barakah: "Баракат",
  alerts: "Уведомления",
  tasks: "Задачи",
  team: "Команда",
  reports: "Отчёты",
  jarvas: "Джарвас",
  access: "Доступы",
  integrations: "Интеграции",
};

const aiFollowUpLabels = {
  all: "Все follow-up",
  no_result: "Без результата",
  follow_up: "Есть результат, нужен дожим",
  done: "Закрыто с результатом",
};

state.leads = generateLeads(state.clients);
state.payments = generatePayments(state.clients);
state.progress = generateProgress(state.clients);
state.tasks = generateTasks(state.clients);
state.marketingEvents = generateMarketingEvents(state.clients);
state.budgets = generateBudgets();
state.alerts = generateAlerts();

function generateClients(count) {
  return Array.from({ length: count }, (_, index) => {
    const female = index % 4 !== 2;
    const name = `${firstNames[index % firstNames.length]} ${lastNames[(index * 3) % lastNames.length]}`;
    const program = programs[index % programs.length];
    const paid = [1500, 10000, 27000, 50000, 250000][index % 5];
    const progress = 24 + ((index * 7) % 74);
    const risk = progress < 45 || index % 17 === 0;
    const stage = stages[index % stages.length];
    return {
      id: 770000000 + index,
      name,
      gender: female ? "Женщины" : "Мужчины",
      phone: `+7 999 ${String(index + 101).padStart(3, "0")}-${String(index * 7 % 100).padStart(2, "0")}-${String(index * 11 % 100).padStart(2, "0")}`,
      username: `@iqb_${String(index + 1).padStart(3, "0")}`,
      source: sources[index % sources.length],
      utmCampaign: `iqb_${String(1 + index % 6).padStart(2, "0")}_${sources[index % sources.length].toLowerCase()}`,
      referralCode: `IQB-${String(index + 11).padStart(4, "0")}`,
      referredBy: index > 8 && index % 8 === 0 ? `IQB-${String(index + 3).padStart(4, "0")}` : "",
      program,
      level: ["I", "II", "III"][index % 3],
      week: 1 + (index % 8),
      paid,
      status: index % 9 === 0 ? "Внимание" : index % 7 === 0 ? "Ожидает" : "Активен",
      curator: curators[index % curators.length],
      stage,
      progress,
      risk,
      tasksDone: 3 + (index * 5) % 31,
      quranPages: 1 + (index * 2) % 48,
      deeds: 2 + (index * 3) % 60,
      nextAction: risk ? "Связаться сегодня" : "Следующий урок",
      created: `2026-05-${String(1 + index % 28).padStart(2, "0")}`,
      lastActivity: `2026-05-${String(1 + (index * 5) % 28).padStart(2, "0")}`,
      paymentDue: index % 7 === 0 ? `2026-06-${String(3 + index % 9).padStart(2, "0")}` : "",
      lifetimeValue: paid + (index % 4 === 0 ? 27000 : 0),
    };
  });
}

function generateLeads(clients) {
  return clients.map((client, index) => ({
    id: `lead-${client.id}`,
    clientId: client.id,
    source: client.source,
    utmSource: client.source.toLowerCase(),
    utmMedium: index % 3 === 0 ? "cpc" : index % 3 === 1 ? "organic" : "referral",
    utmCampaign: client.utmCampaign,
    firstTouch: client.created,
    page: index % 2 === 0 ? "/iq-barakah.html" : "/ecosystem.html",
    status: client.stage,
  }));
}

function generatePayments(clients) {
  return clients.filter(client => client.stage === "Оплачен" || client.paid > 0).map((client, index) => ({
    id: `pay-${client.id}`,
    clientId: client.id,
    amount: client.paid,
    status: client.stage === "Оплачен" ? "paid" : index % 5 === 0 ? "overdue" : "pending",
    provider: "ЮKassa",
    invoiceId: `yk_${client.id}`,
    paidAt: client.stage === "Оплачен" ? `2026-05-${String(2 + index % 25).padStart(2, "0")}` : "",
    dueAt: client.paymentDue || `2026-06-${String(3 + index % 9).padStart(2, "0")}`,
  }));
}

function generateProgress(clients) {
  return clients.map(client => ({
    clientId: client.id,
    program: client.program,
    level: client.level,
    step: clientLearningStep(client),
    week: clientLearningStep(client),
    lessonsDone: Math.round(clientProgress(client) / 12),
    tasksDone: client.tasksDone,
    quranPages: client.quranPages,
    deeds: client.deeds,
    lastActivity: client.lastActivity,
    retentionRisk: client.risk ? "high" : clientProgress(client) < 65 ? "medium" : "low",
  }));
}

function generateMarketingEvents(clients) {
  return clients.flatMap((client, index) => {
    const base = {
      clientId: client.id,
      source: client.source,
      utmCampaign: client.utmCampaign,
      ref: client.referredBy,
    };
    return [
      { ...base, id: `ev-${client.id}-view`, type: "view", value: 0, createdAt: client.created },
      { ...base, id: `ev-${client.id}-click`, type: "click", value: 0, createdAt: client.created },
      { ...base, id: `ev-${client.id}-lead`, type: "lead", value: 0, createdAt: client.created },
      ...(index % 5 === 0 ? [] : [{ ...base, id: `ev-${client.id}-paid`, type: "paid", value: client.paid, createdAt: `2026-05-${String(2 + index % 25).padStart(2, "0")}` }]),
    ];
  });
}

function generateBudgets() {
  const rows = [
    { id: "budget-marketing", category: "Маркетинг", owner: "CMO", limitPct: 10, hardLimitPct: 14 },
    { id: "budget-curators", category: "Кураторы", owner: "COO", limitPct: 9, hardLimitPct: 11 },
    { id: "budget-method", category: "Методология", owner: "Методолог", limitPct: 6, hardLimitPct: 8 },
    { id: "budget-services", category: "Сервисы и CRM", owner: "Операции", limitPct: 3, hardLimitPct: 4 },
    { id: "budget-tokens", category: "Токены бота", owner: "AI Ops", limitPct: 1.2, hardLimitPct: 2 },
    { id: "budget-referrals", category: "Рефералки", owner: "Продажи", limitPct: 4, hardLimitPct: 8 },
    { id: "budget-tax", category: "Налоговый резерв", owner: "CFO", limitPct: 6, hardLimitPct: 6 },
    { id: "budget-fund", category: "Садака/фонд", owner: "Собственник", limitPct: 20, hardLimitPct: 20 },
  ];
}

function generateTasks(clients) {
  return clients.filter((client, index) => client.risk || index % 11 === 0).slice(0, 28).map((client, index) => {
    const touchedDay = 18 + index % 10;
    return {
      id: `task-${index}`,
      title: client.risk ? "Вернуть в обучение" : "Проверить оплату",
      clientId: client.id,
      client: client.name,
      assignee: client.curator,
      priority: client.risk ? "high" : "normal",
      status: ["todo", "doing", "done"][index % 3],
      due: index % 4 === 0 ? "Сегодня" : "На неделе",
      createdAt: `2026-06-${String(Math.max(1, touchedDay - 3)).padStart(2, "0")}T09:00:00Z`,
      updatedAt: `2026-06-${String(touchedDay).padStart(2, "0")}T12:00:00Z`,
    };
  });
}

function generateAlerts() {
  const alerts = [];
  state.payments.filter(payment => payment.status !== "paid").slice(0, 8).forEach((payment, index) => {
    const client = state.clients.find(item => item.id === payment.clientId);
    alerts.push({
      id: `alert-pay-${payment.id}`,
      type: payment.status === "overdue" ? "Просрочка оплаты" : "Ожидает оплату",
      severity: payment.status === "overdue" ? "danger" : "warning",
      owner: "Продажи",
      clientId: client?.id,
      text: `${client?.name || "Клиент"} · ${money.format(payment.amount)} · ${payment.dueAt}`,
      action: "Написать и отправить ссылку оплаты",
    });
  });
  state.progress.filter(row => row.retentionRisk === "high").slice(0, 8).forEach(row => {
    const client = state.clients.find(item => item.id === row.clientId);
    alerts.push({
      id: `alert-study-${row.clientId}`,
      type: "Не занимается",
      severity: "danger",
      owner: client?.curator || "Куратор",
      clientId: row.clientId,
      text: `${client?.name || "Ученик"} · активность ${row.lastActivity} · прогресс ${client?.progress || 0}%`,
      action: "Дать маленький шаг и вернуть в урок",
    });
  });
  state.tasks.filter(task => task.status !== "done" && task.due === "Сегодня").slice(0, 6).forEach(task => {
    alerts.push({
      id: `alert-task-${task.id}`,
      type: "Задача просит контроля",
      severity: task.priority === "high" ? "danger" : "warning",
      owner: task.assignee,
      clientId: task.clientId,
      text: `${task.title} · ${task.client} · ${task.assignee}`,
      action: "Проконтролировать до конца дня",
    });
  });
  marketingChannels().filter(channel => channel.romi < 120).forEach(channel => {
    alerts.push({
      id: `alert-marketing-${channel.name}`,
      type: "Маркетинг сливает бюджет",
      severity: "warning",
      owner: "CMO",
      clientId: null,
      text: `${channel.name} · ROMI ${channel.romi}% · расход ${money.format(channel.spend)}`,
      action: "Поставить паузу или заменить оффер",
    });
  });
  const model = financeModel();
  if (model.freeCash < model.monthlyBurn) {
    alerts.push({
      id: "alert-cash-reserve",
      type: "Касса ниже резерва",
      severity: "danger",
      owner: "CFO",
      clientId: null,
      text: `Свободно ${money.format(model.freeCash)}, месячный burn ${money.format(model.monthlyBurn)}`,
      action: "Запретить новые расходы без оплаты",
    });
  }
  return alerts;
}

function qs(selector, root = document) {
  return root.querySelector(selector);
}

function qsa(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

function visibleRouteIds() {
  return roles[state.role]?.routes || roles.owner.routes;
}

function activeRole() {
  return roles[state.role] || roles.owner;
}

function scopedClients() {
  if (state.role === "curator") return state.clients.filter(client => client.curator === roles.curator.user);
  if (state.role === "sales") return state.clients.filter(client => ["Новый лид", "Диагностика", "Предложение", "Ожидает оплату", "Оплачен"].includes(client.stage));
  if (state.role === "methodologist") return state.clients.filter(client => client.stage === "Оплачен" || client.status !== "Ожидает");
  return state.clients;
}

function clientCount(clients = state.clients) {
  return Math.max(clients.length, 1);
}

function totalPaid(clients = state.clients) {
  return clients.reduce((sum, client) => sum + Number(client.paid || 0), 0);
}

function pipeline(clients = state.clients) {
  return clients
    .filter(client => client.stage !== "Оплачен")
    .reduce((sum, client) => sum + Number(client.paid || 0), 0);
}

function filteredClients() {
  const query = state.query.trim().toLowerCase();
  return scopedClients().filter(client => {
    if (state.clientProgramFilter && cleanProgramName(client.program) !== state.clientProgramFilter) return false;
    if (state.clientStatusFilter && client.status !== state.clientStatusFilter) return false;
    if (state.clientSourceFilter && client.source !== state.clientSourceFilter) return false;
    if (!query) return true;
    return [
      client.name, client.phone, client.username, client.source, cleanProgramName(client.program), client.curator, client.status, client.level
    ].join(" ").toLowerCase().includes(query);
  });
}

async function init() {
  sanitizeAuthQuery();
  bindAuthEvents();
  document.dispatchEvent(new Event("crm:auth-ready"));
  configureAccessForm();
  const authenticated = await restoreSession();
  if (!authenticated) {
    showLogin();
    return;
  }
  await hydrateFromApi();
  renderNav();
  bindGlobalEvents();
  render();
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    const error = new Error(`API ${response.status}`);
    error.status = response.status;
    try {
      error.payload = await response.json();
    } catch {
      error.payload = {};
    }
    throw error;
  }
  return response.json();
}

function bindAuthEvents() {
  qs("#loginForm").addEventListener("submit", login);
  qs("#accessForm").addEventListener("submit", submitAccessPassword);
  qs("#logoutBtn").addEventListener("click", logout);
}

function sanitizeAuthQuery() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("login") && !params.has("password")) return;
  const login = params.get("login") || "";
  params.delete("password");
  params.delete("login");
  const query = params.toString();
  const cleanUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
  window.history.replaceState({}, "", cleanUrl);
  if (login) setTimeout(() => {
    const loginInput = qs('#loginForm input[name="login"]');
    if (loginInput && !loginInput.value) loginInput.value = login;
  }, 0);
}

function accessFlow() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("invite")) return { mode: "invite", token: params.get("invite") };
  if (params.get("reset")) return { mode: "reset", token: params.get("reset") };
  return null;
}

function configureAccessForm() {
  const flow = accessFlow();
  const loginForm = qs("#loginForm");
  const accessForm = qs("#accessForm");
  if (!flow) {
    loginForm.hidden = false;
    accessForm.hidden = true;
    return;
  }
  loginForm.hidden = true;
  accessForm.hidden = false;
  qs(".auth-panel h1").textContent = flow.mode === "invite"
    ? "Активировать доступ"
    : "Восстановить пароль";
  qs(".auth-panel p").textContent = flow.mode === "invite"
    ? "Создай пароль для своего аккаунта. После этого можно войти в CRM."
    : "Задай новый пароль. Все старые сессии будут завершены.";
}

async function restoreSession() {
  try {
    const response = await apiRequest("/me");
    applyCurrentUser(response.user);
    hideLogin();
    return true;
  } catch (error) {
    if (error.status !== 401) {
      qs("#authError").textContent = "CRM API недоступен. Запусти сервер и обнови страницу.";
    }
    return false;
  }
}

function applyCurrentUser(user) {
  state.currentUser = user;
  state.role = user.role;
  if (roles[user.role]) roles[user.role].user = user.name;
  qs("#sessionName").textContent = user.name;
  qs("#sessionRole").textContent = roles[user.role]?.label || user.role;
}

function showLogin() {
  document.body.classList.add("auth-required");
  qs("#authScreen").hidden = false;
  configureAccessForm();
  const selector = accessFlow()
    ? '#accessForm input[name="password"]'
    : '#loginForm input[name="login"]';
  setTimeout(() => qs(selector)?.focus(), 0);
}

function hideLogin() {
  document.body.classList.remove("auth-required");
  qs("#authScreen").hidden = true;
  qs("#authError").textContent = "";
}

async function login(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  const values = Object.fromEntries(new FormData(form).entries());
  button.disabled = true;
  button.textContent = "Проверяю...";
  qs("#authError").textContent = "";
  try {
    const response = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(values),
    });
    applyCurrentUser(response.user);
    hideLogin();
    await hydrateFromApi();
    renderNav();
    bindGlobalEvents();
    render();
    form.reset();
  } catch (error) {
    if (error.status === 401) {
      qs("#authError").textContent = "Неверный логин или пароль.";
    } else if (error.status === 429) {
      const minutes = Math.max(1, Math.ceil(Number(error.payload?.retryAfter || 60) / 60));
      qs("#authError").textContent = `Слишком много попыток. Повтори примерно через ${minutes} мин.`;
    } else {
      qs("#authError").textContent = "Не удалось войти. Проверь соединение с сервером.";
    }
  } finally {
    button.disabled = false;
    button.textContent = "Войти в CRM";
  }
}

async function submitAccessPassword(event) {
  event.preventDefault();
  const flow = accessFlow();
  if (!flow) return;
  const form = event.currentTarget;
  const button = form.querySelector("button");
  const values = Object.fromEntries(new FormData(form).entries());
  qs("#accessError").textContent = "";
  if (values.password !== values.confirmPassword) {
    qs("#accessError").textContent = "Пароли не совпадают.";
    return;
  }
  button.disabled = true;
  button.textContent = "Сохраняю...";
  try {
    await apiRequest(flow.mode === "invite" ? "/auth/accept-invite" : "/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token: flow.token, password: values.password }),
    });
    window.history.replaceState({}, "", window.location.pathname);
    qs("#accessForm").hidden = true;
    qs("#loginForm").hidden = false;
    qs(".auth-panel h1").textContent = "Вход в систему";
    qs(".auth-panel p").textContent = "Пароль сохранён. Теперь войди в CRM обычным способом.";
    form.reset();
    setTimeout(() => qs('#loginForm input[name="login"]')?.focus(), 0);
  } catch (error) {
    const messages = {
      invalid_or_expired_token: "Ссылка недействительна или уже истекла.",
      password_too_short: "Пароль должен содержать минимум 10 символов.",
    };
    qs("#accessError").textContent = messages[error.payload?.error] || "Не удалось сохранить пароль.";
  } finally {
    button.disabled = false;
    button.textContent = "Сохранить пароль";
  }
}

async function logout() {
  try {
    await apiRequest("/auth/logout", { method: "POST", body: "{}" });
  } catch (error) {
    console.warn("Could not close server session", error);
  }
  state.currentUser = null;
  showLogin();
}

function setApiStatus(status, text) {
  const badge = qs("#apiStatus");
  if (!badge) return;
  badge.dataset.status = status;
  badge.textContent = text;
}

async function hydrateFromApi() {
  try {
    const health = await apiRequest("/health");
    const remote = await apiRequest("/state");
    if (remote.clients?.length) {
      applyRemoteState(remote);
    } else if (health.demoBootstrap) {
      await apiRequest("/bootstrap", {
        method: "POST",
        body: JSON.stringify(snapshotForApi()),
      });
    } else {
      applyRemoteState(remote);
    }
    state.users = state.role === "owner" ? await apiRequest("/users") : [];
    state.integrationInbox = visibleRouteIds().includes("integrations")
      ? await apiRequest("/integrations")
      : state.integrationInbox;
    if (visibleRouteIds().includes("marketing")) {
      state.yandexMetrica = await apiRequest("/marketing/yandex");
    }
    api.online = true;
    setApiStatus("online", remote.clients?.length || health.demoBootstrap ? "База подключена" : "Боевой режим");
  } catch (error) {
    if (error.status === 401) {
      showLogin();
      return;
    }
    api.online = false;
    setApiStatus("offline", "Демо-режим");
    console.warn("CRM API unavailable, using browser data", error);
  }
}

function applyRemoteState(remote) {
  Object.keys(COLLECTION_KEYS).forEach(key => {
    if (Array.isArray(remote[key])) state[key] = remote[key];
  });
}

async function refreshFromApi() {
  const remote = await apiRequest("/state");
  applyRemoteState(remote);
  state.users = state.role === "owner" ? await apiRequest("/users") : [];
  state.integrationInbox = visibleRouteIds().includes("integrations")
    ? await apiRequest("/integrations")
    : state.integrationInbox;
  if (visibleRouteIds().includes("marketing")) {
    state.yandexMetrica = await apiRequest("/marketing/yandex");
  }
  renderNav();
  render();
}

const COLLECTION_KEYS = {
  clients: true,
  leads: true,
  payments: true,
  progress: true,
  tasks: true,
  marketingEvents: true,
  budgets: true,
  alerts: true,
  audit: true,
};

function snapshotForApi() {
  return Object.keys(COLLECTION_KEYS).reduce((snapshot, key) => {
    snapshot[key] = state[key];
    return snapshot;
  }, {});
}

async function persistTask(task) {
  if (!api.online) return;
  try {
    await apiRequest("/tasks", {
      method: "POST",
      body: JSON.stringify(task),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка сохранения");
    console.error("Could not save task", error);
  }
}

async function persistTaskStatus(task, status) {
  if (!api.online) return;
  try {
    await apiRequest(`/tasks/${encodeURIComponent(task.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка задачи");
    console.error("Could not update task status", error);
  }
}

async function persistTaskResult(task, result) {
  if (!api.online) return;
  try {
    await apiRequest(`/tasks/${encodeURIComponent(task.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ result }),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка результата задачи");
    console.error("Could not update task result", error);
  }
}

async function persistAction(task, alert, audit) {
  if (!api.online) return;
  try {
    await apiRequest("/actions", {
      method: "POST",
      body: JSON.stringify({ task, alert, audit }),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка сохранения");
    console.error("Could not save AI action", error);
  }
}

function renderNav() {
  const visibleIds = visibleRouteIds();
  const navIds = state.role === "owner"
    ? ownerPrimaryRouteIds.filter(id => visibleIds.includes(id))
    : routes.map(([id]) => id).filter(id => visibleIds.includes(id));
  qs("#nav").innerHTML = routes.filter(([id]) => navIds.includes(id)).map(([id, _icon, label]) => `
    <a class="nav-item" href="#${id}" data-route="${id}">
      <strong>${label}</strong>
    </a>
  `).join("");
}

function navBadge(route) {
  const clients = filteredClients();
  const map = {
    owner: "CEO",
    clients: clients.length,
    funnel: clients.filter(client => client.stage !== "Оплачен").length,
    finance: compactMoney(totalPaid()),
    marketing: `${avgCtr()}%`,
    barakah: referralTotals().referred,
    alerts: scopedAlerts().length,
    tasks: state.tasks.filter(task => task.status !== "done").length,
    team: curators.length,
    reports: "BI",
    access: activeRole().label,
    integrations: "API",
  };
  return map[route] ?? "";
}

function bindGlobalEvents() {
  if (api.globalEventsBound) return;
  api.globalEventsBound = true;
  window.addEventListener("hashchange", () => {
    state.route = location.hash.replace("#", "") || "owner";
    render();
  });

  qs("#globalSearch").addEventListener("input", event => {
    state.query = event.target.value;
    renderNav();
    render();
  });

  qs("#drawerClose").addEventListener("click", () => qs("#recordDrawer").close());
  qs("#quickTaskBtn").addEventListener("click", openQuickTask);
  qs("#exportBtn").addEventListener("click", exportSnapshot);
}

function render() {
  if (!routes.some(([id]) => id === state.route) || !visibleRouteIds().includes(state.route)) state.route = "owner";
  document.body.dataset.route = state.route;
  qsa(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.route === state.route));
  const screen = screens[state.route];
  qs("#screenEyebrow").textContent = typeof screen.eyebrow === "function" ? screen.eyebrow() : screen.eyebrow;
  qs("#screenTitle").textContent = typeof screen.title === "function" ? screen.title() : screen.title;
  qs("#hero").innerHTML = screen.hero();
  try {
    qs("#content").innerHTML = screen.content();
  } catch (error) {
    console.error("Could not render CRM screen", error);
    qs("#content").innerHTML = `<section class="panel"><div class="empty-state"><strong>Экран не отрисовался</strong><span>${escapeAttribute(error?.message || "Проверь консоль браузера и последние изменения CRM.")}</span></div></section>`;
  }
  bindScreenEvents();
}

function dashboardHeroCopy() {
  if (state.role === "curator") {
    return [
      "Сразу видно, кому нужна поддержка и что должно быть сделано сегодня.",
      "Только ваши ученики, их прогресс, риски, задания и задачи без финансовых данных.",
    ];
  }
  if (state.role === "methodologist") {
    return [
      "Качество обучения видно по прогрессу, активности и удержанию.",
      "Ученики в риске, прохождение уроков и задачи методологии собраны в одном месте.",
    ];
  }
  if (state.role === "sales") {
    return [
      "Лиды, оплаты и следующий шаг по каждой сделке находятся в одной очереди.",
      "Воронка, источники, просрочки и задачи продаж показывают, где теряется выручка.",
    ];
  }
  return [
    "Сегодня главное: деньги, клиенты, задачи и риски.",
    `${state.tasks.filter(task => task.status !== "done").length} задач открыто, ${scopedClients().filter(client => client.risk).length} клиентов требуют внимания, ${scopedAlerts().length} уведомлений ждут реакции.`,
  ];
}

function dashboardHeroStats() {
  const clients = scopedClients();
  const openTasks = state.tasks.filter(task => task.status !== "done").length;
  const risk = clients.filter(client => client.risk).length;
  if (state.role === "curator" || state.role === "methodologist") {
    return [
      ["Ученики", `${clients.length}`],
      ["В риске", `${risk}`],
      ["Отметки заданий", short.format(clients.reduce((sum, client) => sum + Number(client.tasksDone || 0), 0))],
      ["Задачи", `${openTasks} открыто`],
    ];
  }
  if (state.role === "sales") {
    return [
      ["Pipeline", money.format(pipeline())],
      ["Лиды", `${clients.filter(client => client.stage !== "Оплачен").length}`],
      ["Оплачено", money.format(totalPaid())],
      ["Задачи", `${openTasks} открыто`],
    ];
  }
  return [
    ["Получено оплат", money.format(totalPaid())],
    ["Деньги в работе", money.format(pipeline())],
    ["Клиенты в риске", `${risk}`],
    ["Открытые задачи", `${openTasks}`],
  ];
}

function dashboardMetrics() {
  const clients = scopedClients();
  if (state.role === "curator" || state.role === "methodologist") {
    return [
      ["Ученики", clients.length, activeRole().label],
      ["Активные", activeClients(), "в обучении"],
      ["В риске", clients.filter(client => client.risk).length, "нужна поддержка"],
      ["Отметки заданий", clients.reduce((sum, client) => sum + Number(client.tasksDone || 0), 0), "сохранено"],
      ["Коран", clients.reduce((sum, client) => sum + Number(client.quranPages || 0), 0), "страниц"],
      ["Уведомления", scopedAlerts().length, "требуют реакции"],
    ];
  }
  return [
    ["Клиенты", clients.length, activeRole().label],
    ["Выручка", compactMoney(totalPaid()), "получено оплат"],
    ["Pipeline", compactMoney(pipeline()), "потенциал"],
    ["Конверсия", `${conversion()}%`, "в оплату"],
    ["Активные", activeClients(), "в обучении"],
    ["Уведомления", scopedAlerts().length, "требуют реакции"],
  ];
}

function ownerDailyPulseRows() {
  const weeklyRows = reportOwnerWeeklySummaryRows();
  const firstWeeklyRisk = weeklyRows.find(row => row.status === "danger") || weeklyRows.find(row => row.status === "warning") || weeklyRows[0];
  const followUpRows = reportOwnerFollowUpRows();
  const dueToday = followUpRows.filter(row => row.due === "сегодня").length;
  const openTasks = taskVisibleBaseTasks().filter(task => task.status !== "done");
  const missingResults = openTasks.filter(task => !String(task.result || "").trim()).length;
  const activeAlerts = scopedAllAlerts().filter(alert => alert.status !== "resolved");
  const breachedAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "breached");
  const integrationSmoke = integrationQaSmokeRow();
  return [
    {
      label: "Первый фокус",
      value: firstWeeklyRisk ? `${firstWeeklyRisk.label}: ${firstWeeklyRisk.value}` : "контуры под контролем",
      status: firstWeeklyRisk?.status || "ok",
      action: firstWeeklyRisk?.action || "оставить текущий ритм без эскалации",
    },
    {
      label: "Кого коснуться сегодня",
      value: `${followUpRows.length} касаний · ${dueToday} сегодня · первый: ${followUpRows[0]?.owner || "нет"}`,
      status: dueToday ? "danger" : followUpRows.length ? "warning" : "ok",
      action: followUpRows[0]?.followUp || "не добавлять новые встречи без факта из CRM",
    },
    {
      label: "Открытые задачи",
      value: `${openTasks.length} открыто · ${missingResults} без результата · ${taskHygieneTasks().length} с гигиеной`,
      status: missingResults || taskHygieneTasks().length ? "warning" : "ok",
      action: missingResults ? "попросить результат по задачам без факта" : "держать текущий срез задач",
    },
    {
      label: "Риски",
      value: `${activeAlerts.length} активных · ${breachedAlerts.length} просрочено · интеграции ${integrationSmoke.status === "working" ? "под контролем" : "требуют проверки"}`,
      status: breachedAlerts.length ? "danger" : integrationSmoke.status === "working" ? "ok" : "warning",
      action: breachedAlerts.length ? "закрыть просроченные сигналы перед новыми задачами" : "проверить интеграции после срочных рисков",
    },
  ];
}

function ownerCockpitLaunchRows() {
  const moneyRows = financePaymentControlRows().slice(0, 2);
  const clientRows = clientFollowUpRows().slice(0, 2);
  const todayRows = reportOwnerTodayActionRows().slice(0, 2);
  const proofRows = ownerTodayProofRows().filter(row => row.status !== "closed_with_proof").slice(0, 2);
  const teamRows = teamReviewRows().filter(row => row.status !== "ok").slice(0, 1);
  const marketingRows = marketingActionOwnerRows().filter(row => row.status !== "ok").slice(0, 1);
  const alertRows = alertSlaHandoffRows().filter(row => row.status !== "ok").slice(0, 1);
  const rows = [
    ...moneyRows.map(row => ({
      area: "Деньги",
      title: ownerCockpitLabel(row.label || row.client || row.title, "Контроль оплат"),
      value: ownerCockpitLabel(row.value || row.amount || row.statusLabel, "счёт требует решения"),
      action: ownerCockpitLabel(row.ownerAction || row.action, "закрыть денежный разрыв"),
      proof: ownerCockpitLabel(row.proof || row.proofRequirement, "оплата или новый срок зафиксированы в CRM"),
      status: row.status || "warning",
      source: "financePaymentControlRows",
    })),
    ...clientRows.map(row => ({
      area: "Клиенты",
      title: ownerCockpitLabel(row.client || row.name || row.label, "Клиентский контакт"),
      value: ownerCockpitLabel(row.riskType || row.reason || row.value, "нужен следующий контакт"),
      action: ownerCockpitLabel(row.followUp || row.ownerAction, "назначить следующий контакт"),
      proof: ownerCockpitLabel(row.proof || row.proofRequirement, "контакт, задача или результат записаны в CRM"),
      status: row.status || "warning",
      source: "clientFollowUpRows",
    })),
    ...todayRows.map(row => ({
      area: "Сегодня",
      title: ownerCockpitLabel(row.title || row.label, "План на сегодня"),
      value: ownerCockpitLabel(row.owner || row.assignee || row.due, "нужен владелец"),
      action: ownerCockpitLabel(row.ownerAction || row.action, "создать или закрыть задачу на сегодня"),
      proof: ownerCockpitLabel(row.proof, "результат задачи записан"),
      status: row.status || "warning",
      source: "reportOwnerTodayActionRows",
    })),
    ...proofRows.map(row => ({
      area: "Факты",
      title: ownerCockpitLabel(row.title || row.label, "Подтверждение результата"),
      value: ownerCockpitLabel(row.owner || row.status, "ожидает факт"),
      action: ownerCockpitLabel(row.ownerAction, "дописать результат и закрыть вопрос"),
      proof: ownerCockpitLabel(row.proof, "результат задачи записан"),
      status: row.status === "closed_no_proof" ? "danger" : "warning",
      source: "ownerTodayProofRows",
    })),
    ...teamRows.map(row => ({
      area: "Команда",
      title: ownerCockpitLabel(row.owner || row.label, "Командный контроль"),
      value: ownerCockpitLabel(row.value || row.role, "есть вопрос к исполнению"),
      action: ownerCockpitLabel(row.ownerAction || row.action, "попросить факт исполнения"),
      proof: ownerCockpitLabel(row.proof, "результат или решение зафиксированы"),
      status: row.status || "warning",
      source: "teamReviewRows",
    })),
    ...marketingRows.map(row => ({
      area: "Маркетинг",
      title: ownerCockpitLabel(row.channel || row.label, "Маркетинговый рычаг"),
      value: ownerCockpitLabel(row.value || row.signal, "нужна связь канала с оплатой"),
      action: ownerCockpitLabel(row.ownerAction || row.action, "связать канал, заявку и оплату"),
      proof: ownerCockpitLabel(row.proof || row.proofRequirement, "источник, заявка и оплата связаны"),
      status: row.status || "warning",
      source: "marketingActionOwnerRows",
    })),
    ...alertRows.map(row => ({
      area: "Сигналы",
      title: ownerCockpitLabel(row.label || row.alert, "Операционный сигнал"),
      value: ownerCockpitLabel(row.value || row.statusLabel, "ожидает реакции"),
      action: ownerCockpitLabel(row.ownerAction || row.action, "закрыть сигнал сегодня"),
      proof: ownerCockpitLabel(row.proof, "статус сигнала обновлён"),
      status: row.status || "warning",
      source: "alertSlaHandoffRows",
    })),
  ];
  return rows
    .sort((a, b) => (a.status === "danger" ? 0 : 1) - (b.status === "danger" ? 0 : 1))
    .slice(0, 8);
}

function ownerCockpitLabel(value, fallback = "нужно решение") {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "number") return money.format(value);
  if (typeof value === "object") {
    return value.name || value.title || value.label || value.client || value.owner || value.statusLabel || value.riskType || fallback;
  }
  return String(value);
}

function ownerDisplayText(value, fallback = "нужно решение") {
  return ownerCockpitLabel(value, fallback)
    .replace(/owner_today/g, "задач на сегодня")
    .replace(/задач на сегодня задач/g, "задач на сегодня")
    .replace(/\bfollow-up\b/gi, "следующий контакт")
    .replace(/\bSLA\b/g, "срок реакции")
    .replace(/\bproof\b/gi, "результат")
    .replace(/\bresult gap\b/gi, "задач без результата")
    .replace(/\bhandoff\b/gi, "передача ответственности")
    .replace(/\bPipeline\b/gi, "деньги в работе")
    .replace(/client paid\/stage согласован с paid payment и paid event/gi, "оплата и статус клиента совпадают в CRM")
    .replace(/client paid\/статус согласован с paid payment и paid event/gi, "оплата и статус клиента совпадают в CRM")
    .replace(/\binvoice\/webhook\b/gi, "оплата или подтверждение")
    .replace(/\breserve floor\b/gi, "резерв")
    .replace(/\bintegrations?\b/gi, "связи сервисов")
    .replace(/\boverdue_payment\b/gi, "просроченная оплата")
    .replace(/\btask\b/gi, "задача")
    .replace(/\bstage\b/gi, "статус")
    .replace(/\bresult\b/gi, "результат")
    .replace(/owner-рычаг/gi, "решение собственника")
    .replace(/Задачи owner/gi, "Задачи собственника")
    .replace(/апдейты/gi, "результаты")
    .replace(/собственник-рычаг/gi, "решение собственника")
    .replace(/интеграции/gi, "связи сервисов")
    .replace(/с гигиеной/gi, "заполнено полностью")
    .replace(/первый чек/gi, "первая проверка")
    .replace(/касаний/gi, "контактов")
    .replace(/касания/gi, "контакта")
    .replace(/касание/gi, "контакт")
    .replace(/\bOwner\b/g, "Собственник")
    .replace(/\bowner\b/g, "собственник")
    .replace(/\bsmoke\b/gi, "проверка")
    .replace(/\bclosed\/no result\b/gi, "закрыто без результата")
    .replace(/\bno result\b/gi, "без результата")
    .replace(/\bpayment risk\b/gi, "риск по оплате")
    .replace(/\boverdue\b/gi, "просрочено");
}

function ownerCockpitSourceLabel(source) {
  const labels = {
    reportOwnerDigestRows: "дайджест собственника",
    financeMoneyFocusRows: "финансовый контроль",
    financePaymentControlRows: "контроль оплат",
    clientFollowUpRows: "клиентский follow-up",
    marketingActionOwnerRows: "маркетинговый контроль",
    teamRoleLoadRows: "команда и роли",
    teamReviewRows: "командный контроль",
    alertSlaHandoffRows: "центр реакции",
    ownerTodayProofRows: "задачи и факты",
    reportOwnerTodayActionRows: "план на сегодня",
  };
  return labels[source] || "CRM-сводка";
}

function ownerActionHref(route) {
  return `#${route}`;
}

function ownerHeadlineRows() {
  const clients = scopedClients();
  const followUps = clientFollowUpRows();
  const openTasks = taskVisibleBaseTasks().filter(task => task.status !== "done");
  const missingResults = openTasks.filter(task => !String(task.result || "").trim()).length;
  const activeAlerts = scopedAllAlerts().filter(alert => alert.status !== "resolved");
  const breachedAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "breached").length;
  const paymentRisks = financeMoneyFocusRows().filter(row => row.risk === "danger").length;
  return [
    {
      area: "Деньги",
      value: money.format(totalPaid()),
      detail: paymentRisks ? `${paymentRisks} оплаты требуют проверки` : "Срочных проблем по оплатам нет",
      action: "Проверить оплаты и долги",
      proof: "Понятно, где деньги и кто должен оплатить",
      status: paymentRisks ? "danger" : "ok",
      route: "finance",
      cta: "Проверить оплаты",
    },
    {
      area: "Клиенты",
      value: `${clients.length} в базе`,
      detail: followUps.length ? `${followUps.length} ждут следующего шага` : "Все важные контакты запланированы",
      action: "Назначить следующий контакт",
      proof: "У каждого важного клиента есть понятное действие",
      status: followUps.length ? "warning" : "ok",
      route: "clients",
      cta: "Открыть клиентов",
    },
    {
      area: "Задачи",
      value: `${openTasks.length} открыто`,
      detail: missingResults ? `${missingResults} без результата` : "Все задачи имеют результат",
      action: "Запросить результат и закрыть просрочки",
      proof: "Каждая задача имеет итог или новый срок",
      status: missingResults ? "warning" : "ok",
      route: "tasks",
      cta: "Разобрать задачи",
    },
    {
      area: "Риски",
      value: `${activeAlerts.length} активных`,
      detail: breachedAlerts ? `${breachedAlerts} просрочено` : "Просроченных сигналов нет",
      action: "Начать с красных сигналов",
      proof: "У каждого риска есть ответственный и следующий шаг",
      status: breachedAlerts ? "danger" : activeAlerts.length ? "warning" : "ok",
      route: "alerts",
      cta: "Открыть риски",
    },
  ];
}

function ownerCockpitDashboardRows() {
  const digestRows = reportOwnerDigestRows();
  const moneyRows = financeMoneyFocusRows();
  const clientRows = clientFollowUpRows();
  const marketingRows = marketingActionOwnerRows();
  const teamRows = teamRoleLoadRows();
  const alertRows = alertSlaHandoffRows();
  const proofRows = ownerTodayProofRows();
  const digestOpen = digestRows.filter(row => row.status !== "closed_with_proof");
  const proofGaps = proofRows.filter(row => row.status !== "closed_with_proof");
  const moneyDanger = moneyRows.filter(row => row.risk === "danger");
  const clientDanger = clientRows.filter(row => row.status === "danger").length;
  const marketingDanger = marketingRows.filter(row => row.status === "danger").length;
  const teamDanger = teamRows.filter(row => row.status === "danger").length;
  const alertDanger = alertRows.filter(row => row.status === "danger").length;
  return [
    {
      area: "На сегодня",
      value: reportOwnerDigestSummary(digestRows),
      action: digestOpen.length ? "превратить рекомендации в задачи на сегодня" : "зафиксировать закрытый итог в рабочем чате",
      proof: "ясно, что предложено, что уже в работе и что добить завтра",
      status: digestOpen.length ? "warning" : "ok",
      source: "reportOwnerDigestRows",
      route: "reports",
      cta: "Создать задачи на сегодня",
    },
    {
      area: "Деньги",
      value: financeMoneyFocusSummary(moneyRows),
      action: moneyRows[0]?.action || "держать кассу и оплаты под контролем",
      proof: moneyRows[0]?.proof || "касса и оплаты без красных зон",
      status: moneyDanger.length ? "danger" : moneyRows.some(row => row.risk === "warning") ? "warning" : "ok",
      source: "financeMoneyFocusRows",
      route: "finance",
      cta: "Проверить оплаты",
    },
    {
      area: "Клиенты",
      value: clientFollowUpSummary(clientRows),
      action: clientRows[0]?.followUp || clientRows[0]?.ownerAction || "не добавлять новый контакт без зафиксированного результата",
      proof: clientRows[0]?.proof || "следующий контакт или результат записан",
      status: clientDanger ? "danger" : clientRows.length ? "warning" : "ok",
      source: "clientFollowUpRows",
      route: "clients",
      cta: "Открыть follow-up",
    },
    {
      area: "Маркетинг",
      value: marketingActionOwnerSummary(marketingRows),
      action: marketingRows[0]?.ownerAction || marketingRows[0]?.action || "сверить канал до заявки и оплаты",
      proof: marketingRows[0]?.proof || marketingRows[0]?.proofRequirement || "источник, заявка и оплата связаны",
      status: marketingDanger ? "danger" : marketingRows.some(row => row.status === "warning") ? "warning" : "ok",
      source: "marketingActionOwnerRows",
      route: "marketing",
      cta: "Проверить каналы",
    },
    {
      area: "Команда",
      value: teamRoleLoadSummary(teamRows),
      action: teamRows[0]?.ownerAction || "закрепить владельца роли и закрыть перегрузку",
      proof: teamRows[0]?.proof || "роль, нагрузка и результат понятны",
      status: teamDanger ? "danger" : teamRows.some(row => row.status === "warning") ? "warning" : "ok",
      source: "teamRoleLoadRows",
      route: "team",
      cta: "Посмотреть нагрузку",
    },
    {
      area: "Риски",
      value: alertSlaHandoffSummary(alertRows),
      action: alertRows[0]?.ownerAction || alertRows[0]?.action || "закрыть просроченные сигналы до новых задач",
      proof: alertRows[0]?.proof || "статус сигнала обновлён",
      status: alertDanger ? "danger" : alertRows.some(row => row.status === "warning") ? "warning" : "ok",
      source: "alertSlaHandoffRows",
      route: "alerts",
      cta: "Посмотреть риски",
    },
    {
      area: "Результаты",
      value: ownerTodayProofSummary(proofRows),
      action: proofGaps[0]?.ownerAction || "не считать работу закрытой без результата",
      proof: proofGaps[0]?.proof || "результат задачи записан",
      status: proofGaps.some(row => row.status === "closed_no_proof") ? "danger" : proofGaps.length ? "warning" : "ok",
      source: "ownerTodayProofRows",
      route: "tasks",
      cta: "Разобрать задачи",
    },
  ];
}

function ownerCockpitLaunchSummary(rows = ownerCockpitLaunchRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows[0];
  return `${rows.length} решений · ${danger} срочно · ${warning} держать на контроле · начать с: ${first?.area || "нет"}`;
}

function ownerCockpitLaunchStatusLine() {
  if (!state.ownerCockpitCopyStatus) return "";
  return `<small class="task-result muted">Последний обзор: ${escapeAttribute(ownerCockpitLaunchSummary(state.ownerCockpitCopyStatus))}</small>`;
}

function ownerCockpitLaunchPanel() {
  const rows = ownerCockpitLaunchRows();
  const headlineRows = ownerHeadlineRows();
  const urgent = rows.filter(row => row.status === "danger").length;
  return `<section class="owner-command-center">
    <div class="owner-command-head">
      <div>
        <span class="eyebrow">Панель собственника</span>
        <h2>Что происходит сейчас</h2>
        <p>Короткий обзор дня: где деньги, кто ждёт касания, что горит в команде и какие результаты нужно подтвердить.</p>
      </div>
      <button class="button button-secondary" data-copy-owner-cockpit-launch type="button">Скопировать обзор</button>
    </div>
    ${ownerCockpitLaunchStatusLine()}
    <div class="cockpit-dashboard">
      ${headlineRows.map(row => `
        <article class="owner-summary-card ${row.status}">
          <span>${escapeAttribute(row.area)}</span>
          <strong>${escapeAttribute(row.value)}</strong>
          <p>${escapeAttribute(row.detail)}</p>
          <small>${escapeAttribute(row.action)}</small>
          <a class="button button-secondary cockpit-cta" href="${ownerActionHref(row.route)}">${escapeAttribute(row.cta)}</a>
        </article>
      `).join("")}
    </div>
    <div class="owner-priority-block">
      <div class="owner-priority-heading">
        <div>
          <span class="eyebrow">Следующие действия</span>
          <h3>Что сделать сейчас</h3>
        </div>
        <strong>${urgent ? `${urgent} срочно` : "Срочных решений нет"}</strong>
      </div>
      <div class="owner-priority-list">
        ${rows.slice(0, 4).map((row, index) => `
          <article class="owner-priority-row">
            <span class="owner-priority-number">${index + 1}</span>
            <div>
              <strong>${escapeAttribute(row.area)}: ${escapeAttribute(ownerDisplayText(row.title))}</strong>
              <p>${escapeAttribute(ownerDisplayText(row.action))}</p>
              <small>Готово, когда: ${escapeAttribute(ownerDisplayText(row.proof))}</small>
            </div>
            <span class="owner-priority-status ${row.status}">${row.status === "danger" ? "Срочно" : row.status === "warning" ? "На контроле" : "Норма"}</span>
          </article>
        `).join("")}
      </div>
    </div>
  </section>`;
}

function ownerCockpitLaunchText() {
  const rows = ownerCockpitLaunchRows();
  const dashboardRows = ownerCockpitDashboardRows();
  const lines = [
    "IQ Barakah CRM · панель собственника",
    ownerCockpitLaunchSummary(rows),
    "Назначение: коротко показать, где нужны деньги, касания, решения команды и подтверждённые результаты.",
    "",
    "Обзор:",
  ];
  dashboardRows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.area}: ${ownerDisplayText(row.value)}`);
    lines.push(`   Следующий шаг: ${ownerDisplayText(row.action)}`);
    lines.push(`   ожидаемый итог: ${ownerDisplayText(row.proof)}`);
    lines.push(`   Раздел CRM: ${ownerCockpitSourceLabel(row.source)}`);
  });
  lines.push("", "Приоритеты:");
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.area}: ${row.title}`);
    lines.push(`   Сигнал: ${ownerDisplayText(row.value, "нужно решение")}`);
    lines.push(`   Следующий шаг: ${ownerDisplayText(row.action)}`);
    lines.push(`   ожидаемый итог: ${ownerDisplayText(row.proof)}`);
    lines.push(`   Раздел CRM: ${ownerCockpitSourceLabel(row.source)}`);
  });
  return lines.join("\n");
}

function ownerDailyPulseSummary(rows = ownerDailyPulseRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} сигнала · ${danger} критично · ${warning} требуют внимания · фокус: ${first?.label || "нет"}`;
}

function ownerDailyPulseStatusLine() {
  if (!state.ownerDailyPulseCopyStatus) return "";
  return `<small class="task-result muted">Последний фокус дня: ${escapeAttribute(ownerDailyPulseSummary(state.ownerDailyPulseCopyStatus))}</small>`;
}

function ownerDailyPulsePanel() {
  const rows = ownerDailyPulseRows();
  const urgent = rows.filter(row => row.status === "danger").length;
  return `<section class="owner-daily-focus">
    <div class="owner-command-head">
      <div>
        <span class="eyebrow">Фокус дня</span>
        <h2>${urgent ? `Начните с ${urgent} срочных вопросов` : "Сначала закройте старые задачи"}</h2>
        <p>Не добавляйте новые поручения, пока у старых нет результата или нового срока.</p>
      </div>
      <button class="button button-secondary" data-copy-owner-daily-pulse type="button">Скопировать фокус</button>
    </div>
    ${ownerDailyPulseStatusLine()}
    <div class="owner-focus-list">
      ${rows.map(row => `
        <article class="owner-focus-row">
          <span>${escapeAttribute(row.label)}</span>
          <strong>${escapeAttribute(ownerDisplayText(row.value))}</strong>
          <p>${escapeAttribute(ownerDisplayText(row.action))}</p>
          <i class="${row.status}">${row.status === "danger" ? "Срочно" : row.status === "warning" ? "На контроле" : "Норма"}</i>
        </article>
      `).join("")}
    </div>
  </section>`;
}

function ownerDailyPulseText() {
  const rows = ownerDailyPulseRows();
  const lines = [
    "IQ Barakah CRM · фокус дня",
    ownerDailyPulseSummary(rows),
    "Что спросить первым, какой результат ждать и где не начинать новое без закрытия старого.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${ownerDisplayText(row.value)}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Следующий шаг: ${ownerDisplayText(row.action)}`);
  });
  return lines.join("\n");
}

function ownerDailyPulseQaRows() {
  const pulseRows = ownerDailyPulseRows();
  const summary = ownerDailyPulseSummary(pulseRows);
  return [
    {
      label: "Открыть Главную",
      expected: "Виден блок daily pulse owner сразу после KPI",
      selector: "body",
      status: pulseRows.length >= 4 ? "ok" : "warning",
    },
    {
      label: "Кнопка копирования",
      expected: "Есть ровно один control data-copy-owner-daily-pulse",
      selector: "[data-copy-owner-daily-pulse]",
      status: "warning",
    },
    {
      label: "После клика",
      expected: "Появляется Последний daily pulse и todayFocus с Daily pulse owner скопирован",
      selector: "#todayFocus",
      status: state.ownerDailyPulseCopyStatus ? "ok" : "warning",
    },
    {
      label: "Смысл не потерян",
      expected: summary,
      selector: ".owner-daily-pulse",
      status: pulseRows.some(row => row.status === "danger") ? "danger" : pulseRows.some(row => row.status === "warning") ? "warning" : "ok",
    },
  ];
}

function ownerDailyPulseQaSummary(rows = ownerDailyPulseQaRows()) {
  const warning = rows.filter(row => row.status === "warning").length;
  const danger = rows.filter(row => row.status === "danger").length;
  return `${rows.length} QA-шагов · ${danger} критично · ${warning} ждут клика`;
}

function ownerDailyPulseQaStatusLine() {
  if (!state.ownerDailyPulseQaCopyStatus) return "";
  return `<small class="task-result muted">Последний QA daily pulse: ${escapeAttribute(ownerDailyPulseQaSummary(state.ownerDailyPulseQaCopyStatus))}</small>`;
}

function ownerDailyPulseQaPanel() {
  const rows = ownerDailyPulseQaRows();
  return `<section class="panel">
    <div class="activity-list owner-daily-pulse-qa">
      <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
        <strong>QA daily pulse owner</strong>
        <span>${ownerDailyPulseQaSummary(rows)}</span>
        <small>Чек-лист для browser/click QA Главной: селектор, ожидаемый текст и post-click evidence. Сам pass считается только после реального клика.</small>
        ${ownerDailyPulseQaStatusLine()}
        <button class="button button-secondary" data-copy-owner-daily-pulse-qa type="button">Скопировать QA daily pulse</button>
      </div>
      ${rows.map(row => `
        <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
          <strong>${escapeAttribute(row.label)}</strong>
          <span>${escapeAttribute(row.expected)}</span>
          <small>Селектор: ${escapeAttribute(row.selector)}</small>
        </div>
      `).join("")}
    </div>
  </section>`;
}

function ownerDailyPulseQaText() {
  const rows = ownerDailyPulseQaRows();
  const lines = [
    "IQ Barakah CRM · QA daily pulse owner",
    ownerDailyPulseQaSummary(rows),
    "Browser/click QA считать пройденным только после реального DOM-клика по data-copy-owner-daily-pulse.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}`);
    lines.push(`   Ожидание: ${row.expected}`);
    lines.push(`   Селектор: ${row.selector}`);
  });
  return lines.join("\n");
}

function ownerDailyPulseEvidenceRows() {
  const pulseRows = ownerDailyPulseRows();
  const qaRows = ownerDailyPulseQaRows();
  const warnings = pulseRows.filter(row => row.status === "warning").length;
  const dangers = pulseRows.filter(row => row.status === "danger").length;
  return [
    {
      label: "Сигналы pulse",
      value: ownerDailyPulseSummary(pulseRows),
      source: "ownerDailyPulseRows",
      status: dangers ? "danger" : warnings ? "warning" : "ok",
    },
    {
      label: "Post-click evidence",
      value: state.ownerDailyPulseCopyStatus ? "daily pulse уже копировался в этой сессии" : "ожидает реальный click по data-copy-owner-daily-pulse",
      source: "state.ownerDailyPulseCopyStatus",
      status: state.ownerDailyPulseCopyStatus ? "ok" : "warning",
    },
    {
      label: "QA evidence",
      value: state.ownerDailyPulseQaCopyStatus ? "QA-чеклист уже копировался в этой сессии" : ownerDailyPulseQaSummary(qaRows),
      source: "state.ownerDailyPulseQaCopyStatus + ownerDailyPulseQaRows",
      status: state.ownerDailyPulseQaCopyStatus ? "ok" : "warning",
    },
    {
      label: "Runner boundary",
      value: "browser-pass нельзя засчитывать без DOM-клика и видимого Последний daily pulse",
      source: "AGENTS.md + QA daily pulse owner",
      status: "warning",
    },
  ];
}

function ownerDailyPulseEvidenceSummary(rows = ownerDailyPulseEvidenceRows()) {
  const pending = rows.filter(row => row.status === "warning").length;
  const danger = rows.filter(row => row.status === "danger").length;
  return `${rows.length} evidence-пункта · ${danger} критично · ${pending} ждут подтверждения`;
}

function ownerDailyPulseEvidenceStatusLine() {
  if (!state.ownerDailyPulseEvidenceCopyStatus) return "";
  return `<small class="task-result muted">Последний evidence daily pulse: ${escapeAttribute(ownerDailyPulseEvidenceSummary(state.ownerDailyPulseEvidenceCopyStatus))}</small>`;
}

function ownerDailyPulseEvidencePanel() {
  const rows = ownerDailyPulseEvidenceRows();
  return `<section class="panel">
    <div class="activity-list owner-daily-pulse-evidence">
      <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
        <strong>Evidence daily pulse owner</strong>
        <span>${ownerDailyPulseEvidenceSummary(rows)}</span>
        <small>Окно доказательств для следующего QA: что уже видно из CRM, что ждёт реального клика, и почему pass нельзя засчитать по статике.</small>
        ${ownerDailyPulseEvidenceStatusLine()}
        <button class="button button-secondary" data-copy-owner-daily-pulse-evidence type="button">Скопировать evidence daily pulse</button>
      </div>
      ${rows.map(row => `
        <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
          <strong>${escapeAttribute(row.label)}</strong>
          <span>${escapeAttribute(row.value)}</span>
          <small>Источник: ${escapeAttribute(row.source)}</small>
        </div>
      `).join("")}
    </div>
  </section>`;
}

function ownerDailyPulseEvidenceText() {
  const rows = ownerDailyPulseEvidenceRows();
  const lines = [
    "IQ Barakah CRM · evidence daily pulse owner",
    ownerDailyPulseEvidenceSummary(rows),
    "Назначение: зафиксировать видимую основу daily pulse и явный browser/click QA gap без неподтвержденного pass.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Источник: ${row.source}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "ждёт подтверждения" : "подтверждено в сессии"}`);
  });
  return lines.join("\n");
}

const screens = {
  owner: {
    eyebrow: () => state.role === "owner" ? "Кабинет собственника" : `Рабочий кабинет · ${activeRole().label}`,
    title: () => state.role === "owner" ? "Что происходит сегодня" : "Мои приоритеты на сегодня",
    hero: () => heroBlock(
      dashboardHeroCopy()[0],
      dashboardHeroCopy()[1],
      dashboardHeroStats(),
    ),
    content: () => `
      ${ownerCockpitLaunchPanel()}
      ${ownerDailyPulsePanel()}
      ${alertsPanel()}
      <section class="grid-2">
        ${sourcePanel()}
        ${riskPanel()}
      </section>
      <section class="grid-2">
        ${funnelPanel()}
        ${activityPanel()}
      </section>
      ${roleAccessPanel()}
      ${aiAdvisorPanel("owner")}
    `,
  },
  clients: {
    eyebrow: "CRM клиентов",
    title: "Ученики и клиенты",
    hero: () => heroBlock(
      "Каждый клиент должен иметь статус, ответственного, оплату и следующий шаг.",
      "Фильтруй, проваливайся в карточку и быстро находи тех, кто приносит деньги или требует внимания.",
      [["База", state.clients.length], ["Женщины", countBy("gender", "Женщины")], ["Мужчины", countBy("gender", "Мужчины")], ["Средний чек", money.format(Math.round(totalPaid() / clientCount()))]],
    ),
    content: () => clientTable(),
  },
  funnel: {
    eyebrow: "Воронка продаж",
    title: "Где выпадает оплата",
    hero: () => heroBlock(
      "Воронка показывает не только этап, но и деньги, застрявшие на каждом шаге.",
      "Главная управленческая задача: сократить время между диагностикой, предложением и оплатой.",
      stages.map(stage => [stage, countStage(stage)]),
    ),
    content: () => `
      ${aiSalesWriterPanel()}
      ${salesPipelineNextStepPanel()}
      <section class="panel"><div class="kanban">${stages.map(stageColumn).join("")}</div></section>
    `,
  },
  finance: {
    eyebrow: "CFO cockpit",
    title: "Касса и обязательства",
    hero: () => heroBlock(
      "Финансы должны отвечать на один вопрос: сколько реально можно тратить без риска.",
      "Показываем поступления, резервы, ожидаемые платежи, маржу и ближайшие обязательства.",
      [["Доход", money.format(totalPaid())], ["Резерв", money.format(Math.round(totalPaid() * .16))], ["Маржа", money.format(Math.round(totalPaid() * .72))], ["План", money.format(pipeline())]],
    ),
    content: () => financeContent(),
  },
  marketing: {
    eyebrow: "Marketing intelligence",
    title: "Клики, просмотры, заявки",
    hero: () => heroBlock(
      "Маркетинг должен показывать не лайки, а путь от просмотра до оплаты.",
      "Здесь видно, какой ресурс даёт охват, где кликают, где оставляют заявку, где платят и куда стоит направить бюджет.",
      [["Просмотры", short.format(marketingTotals().views)], ["Клики", short.format(marketingTotals().clicks)], ["CTR", `${avgCtr()}%`], ["ROMI", `${marketingTotals().romi}%`]],
    ),
    content: () => marketingContent(),
  },
  leaders: {
    eyebrow: "Партнёрский рост",
    title: "Лидеры мнений",
    hero: () => {
      const totals = influenceLeaderTotals();
      return heroBlock(
        "Лидеры мнений должны быть видны отдельно от обычных клиентов.",
        "Здесь собраны люди, которым можно выдать Telegram ref-ссылку, увидеть их аудиторию, оплаты и следующий шаг по партнёрскому запуску.",
        [["Лидеров", totals.leaders], ["Пришло", totals.referred], ["Оплатили", totals.paid], ["Выручка", money.format(totals.revenue)]],
      );
    },
    content: () => influenceLeadersContent(),
  },
  barakah: {
    eyebrow: "Рефералки и благие дела",
    title: "Баракат и вклад учеников",
    hero: () => heroBlock(
      "Каждый приглашённый человек должен быть виден как вклад, садака и ответственность.",
      "CRM показывает, кто кого пригласил, сколько пришло людей, сколько начислено реферальных, сколько ушло на благотворительность и сколько благих дел сделано.",
      [["Пришло", referralTotals().referred], ["Реф. выплаты", money.format(referralTotals().payout)], ["Садака", money.format(referralTotals().charity)], ["Благие дела", short.format(referralTotals().deeds)]],
    ),
    content: () => barakahContent(),
  },
  alerts: {
    eyebrow: "Центр контроля",
    title: "Уведомления и просрочки",
    hero: () => heroBlock(
      "Система должна сама поднимать всё, что теряет деньги, обучение или дисциплину.",
      "Оплаты, активность учеников, задачи команды, маркетинг и касса собираются в одну очередь реакции.",
      [["Всего", scopedAlerts().length], ["Критично", scopedAlerts().filter(a => a.severity === "danger").length], ["Оплаты", scopedAlerts().filter(a => a.type.includes("оплат")).length], ["Команда", scopedAlerts().filter(a => a.owner.includes("Куратор")).length]],
    ),
    content: () => alertsContent(),
  },
  tasks: {
    eyebrow: "Операционный контур",
    title: "Задачи команды",
    hero: () => taskHeroBlock(),
    content: () => tasksContent(),
  },
  team: {
    eyebrow: "Команда и KPI",
    title: "Кто двигает результат",
    hero: () => heroBlock(
      "KPI команды должен быть привязан к клиентам, задачам, оплатам и удержанию.",
      "Каждый сотрудник видит свою зону, а собственник видит дисциплину исполнения.",
      curators.slice(0, 4).map(curator => [curator, `${teamCompletion(curator)}%`]),
    ),
    content: () => teamContent(),
  },
  reports: {
    eyebrow: "BI отчёты",
    title: "Решения на цифрах",
    hero: () => heroBlock(
      "Отчёт должен говорить, куда направить внимание, рекламу и команду.",
      "Сегменты, источники, программы и уровни показывают, где деньги и где потери.",
      [["Лучший канал", bestSource().name], ["Лучший тариф", bestProgram().name], ["III уровень", countBy("level", "III")], ["Retention", "78%"]],
    ),
    content: () => reportsContent(),
  },
  jarvas: {
    eyebrow: "AI-контур",
    title: "Джарвас",
    hero: () => heroBlock(
      "Джарвас должен превращать данные CRM в ответственные действия, а не в советы без владельца.",
      "Здесь видно, какие источники питают AI, какие задачи он создал, что осталось без результата и где нужно нажать следующий рычаг.",
      jarvasHeroStats(),
    ),
    content: () => jarvasContent(),
  },
  access: {
    eyebrow: "RBAC и доступы",
    title: "Роли команды",
    hero: () => heroBlock(
      "Доступы должны защищать деньги и личные данные, но не мешать команде работать.",
      "Собственник видит всё, кураторы видят своих учеников, продажи видят лиды и оплаты, методолог видит обучение.",
      Object.values(roles).map(role => [role.label, role.routes.length]),
    ),
    content: () => accessContent(),
  },
  integrations: {
    eyebrow: "Интеграции",
    title: "CRM как центр системы",
    hero: () => heroBlock(
      "CRM должна стать источником правды для сайта, бота, mini app, ЮKassa и команды.",
      "Сначала фиксируем единые данные, потом подключаем платежи, уведомления и API.",
      [["ЮKassa", "Webhook"], ["Telegram", "Notify"], ["Mini App", "Progress"], ["Sheets", "Import"]],
    ),
    content: () => integrationsContent(),
  },
};

function heroBlock(title, text, cards) {
  return `
    <div class="hero-copy">
      <span class="eyebrow">Фокус экрана</span>
      <strong>${title}</strong>
      <p>${text}</p>
    </div>
    <div class="hero-board">
      ${cards.map(([label, value]) => `<article><span>${label}</span><strong>${value}</strong><small>${heroCaption(label)}</small></article>`).join("")}
    </div>
  `;
}

function taskHeroBlock() {
  const cards = taskFilterOptions();
  const visibleCount = filteredTasks().length;
  const scopeCount = scopedTasksByDue().length;
  return `
    <div class="hero-copy">
      <span class="eyebrow">Фокус экрана</span>
      <strong>Команда должна видеть не список поручений, а очередь результата.</strong>
      <p>Задача связана с клиентом, ответственным, сроком, приоритетом и следующим действием.</p>
    </div>
    <div class="hero-board">
      ${cards.map(card => `
        <button class="hero-filter-card ${state.taskFilter === card.id ? "active" : ""}" data-task-filter="${card.id}" type="button">
          <span>${card.label}</span>
          <strong>${card.value}</strong>
          <small>${card.caption}</small>
        </button>
      `).join("")}
      <div class="task-filter-summary">
        <span>Выбран фильтр</span>
        <strong>${activeTaskFilterLabel()}</strong>
        <small>показано ${visibleCount} из ${scopeCount} задач${state.taskAssigneeFilter !== "all" ? ` · ${escapeAttribute(state.taskAssigneeFilter)}` : ""}${state.taskDueFilter !== "all" ? ` · ${taskDueFilterLabel()}` : ""}</small>
      </div>
    </div>
  `;
}

function taskFilterOptions() {
  const tasks = taskVisibleBaseTasks();
  const open = tasks.filter(task => task.status !== "done");
  const high = tasks.filter(task => task.priority === "high");
  const today = tasks.filter(task => task.due === "Сегодня" || task.dueAt === "Сегодня");
  const ownerToday = tasks.filter(taskIsOwnerToday);
  const stale = tasks.filter(taskIsStale);
  const noResult = tasks.filter(task => !String(task.result || "").trim());
  const hygiene = tasks.filter(taskNeedsHygiene);
  return [
    { id: "all", label: "Всего", value: tasks.length, caption: "все задачи команды" },
    { id: "open", label: "Открыто", value: open.length, caption: "что должно двигаться" },
    { id: "high", label: "Высокий риск", value: high.length, caption: "сначала в работу" },
    { id: "today", label: "Сегодня", value: today.length, caption: "фокус планёрки" },
    { id: "owner-today", label: "Owner today", value: ownerToday.length, caption: "создано из Reports" },
    { id: "stale", label: "Без движения", value: stale.length, caption: "нет апдейта 3+ дня" },
    { id: "no-result", label: "Без результата", value: noResult.length, caption: "нет отчёта команды" },
    { id: "hygiene", label: "Гигиена", value: hygiene.length, caption: "нет владельца, срока или клиента" },
  ];
}

function heroCaption(label) {
  const captions = {
    "Касса": "Сколько денег уже внутри системы",
    "Pipeline": "Сколько денег в работе",
    "Риск": "Кого надо вернуть сегодня",
    "Задачи": "Что должна закрыть команда",
    "Получено оплат": "Деньги, которые уже поступили",
    "Деньги в работе": "Потенциальные оплаты",
    "Клиенты в риске": "Нужен контакт сегодня",
    "Открытые задачи": "Ждут результата команды",
  };
  return captions[label] || "Контрольный показатель";
}

function metrics(items) {
  return `<section class="metrics-grid">${items.map(([label, value, sub]) => `
    <article class="metric-card"><span>${label}</span><strong>${value}</strong><em>${sub}</em></article>
  `).join("")}</section>`;
}

function statCard(label, value, sub) {
  return `<article><span>${escapeAttribute(label)}</span><strong>${escapeAttribute(String(value))}</strong><small>${escapeAttribute(sub)}</small></article>`;
}

function sourcePanel() {
  const rows = groupRows("source");
  return panel("Каналы привлечения", "Куда направлять маркетинг", `
    <div class="source-list">${rows.map(row => `
      <div class="source-row"><strong>${row.name}</strong><span>${money.format(row.amount)}</span><i style="--pct:${row.pct}%"></i></div>
    `).join("")}</div>
  `);
}

function riskPanel() {
  const rows = state.clients.filter(client => client.risk).slice(0, 8);
  return panel("Красные зоны", "Клиенты, которых нельзя потерять", `
    <div class="risk-list">${rows.map(client => `
      <button class="risk-row" data-client="${client.id}" type="button"><strong>${client.name}</strong><span>${client.nextAction}</span><i style="--pct:${clientProgress(client)}%"></i></button>
    `).join("")}</div>
  `);
}

function funnelPanel() {
  return panel("Воронка", "Этапы, где лежат деньги", `
    <div class="bars">${stages.map(stage => {
      const clients = state.clients.filter(client => client.stage === stage);
      const amount = clients.reduce((sum, client) => sum + client.paid, 0);
      return `<div class="bar-row"><strong>${stage}</strong><span>${clients.length} · ${money.format(amount)}</span><i style="--pct:${Math.max(8, clients.length / clientCount() * 100)}%"></i></div>`;
    }).join("")}</div>
  `);
}

function salesPipelineTaskKey(clientId, risk) {
  return `sales-next-step-${clientId}-${risk}`;
}

function salesPipelineNextStepRows(clients = scopedClients()) {
  const salesStages = new Set(["Новый лид", "Диагностика", "Предложение", "Ожидает оплату"]);
  return clients
    .filter(client => client.stage !== "Оплачен" || ["Новый", "Ожидает"].includes(client.status))
    .map(client => {
      const payments = state.payments.filter(payment => Number(payment.clientId) === Number(client.id) && payment.status !== "paid");
      const openPayments = payments.filter(payment => payment.status !== "paid");
      const overduePayments = openPayments.filter(payment => payment.status === "overdue" || taskIsLate(payment));
      const tasks = state.tasks.filter(task => {
        const byId = Number(task.clientId || 0) === Number(client.id);
        const byName = String(task.client || "").trim().toLowerCase() === String(client.name || "").trim().toLowerCase();
        return (byId || byName) && task.status !== "done";
      });
      const overdueTasks = tasks.filter(taskIsLate);
      const lead = state.leads.find(item => Number(item.clientId) === Number(client.id));
      const leadEvents = state.marketingEvents.filter(event => Number(event.clientId) === Number(client.id) && marketingLeadEvents.has(marketingEventType(event)));
      const missingAttribution = !(client.source || client.utmCampaign || lead?.source || lead?.utmCampaign || leadEvents.length);
      let risk = "";
      let title = "";
      let action = "";
      let proof = "stage/task/payment/attribution обновлены после sales follow-up";
      let priority = "normal";
      if (overduePayments.length) {
        risk = "payment_overdue";
        title = "Дожать просроченную оплату";
        action = "Передать продажам дожим оплаты и записать следующий контакт";
        proof = "payment status, invoice или следующий контакт обновлены в CRM";
        priority = "high";
      } else if (overdueTasks.length) {
        risk = "next_step_overdue";
        title = "Закрыть просроченный sales next step";
        action = "Закрыть просроченный следующий шаг по лиду сегодня";
        proof = "просроченная sales-задача закрыта результатом или новым сроком";
        priority = "high";
      } else if (!tasks.length) {
        risk = "missing_next_task";
        title = "Создать sales next step";
        action = "Создать задачу продаж с владельцем и сроком";
      } else if (missingAttribution) {
        risk = "missing_attribution";
        title = "Починить sales attribution";
        action = "Сверить источник лида и UTM перед оценкой канала";
        proof = "source, UTM или lead event привязаны к клиенту";
      } else if (salesStages.has(client.stage)) {
        risk = "pipeline_followup";
        title = client.stage === "Ожидает оплату" ? "Проверить оплату в воронке" : "Продвинуть лид по воронке";
        action = client.stage === "Диагностика"
          ? "Провести диагностику и зафиксировать решение"
          : client.stage === "Предложение"
            ? "Отправить предложение и назначить дату follow-up"
            : client.stage === "Ожидает оплату"
              ? "Проверить счет, статус оплаты и следующий контакт"
              : "Квалифицировать лид и перевести в диагностику или отказ";
      }
      if (!risk) return null;
      const autoKey = salesPipelineTaskKey(client.id, risk);
      const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
      return {
        client,
        lead,
        risk,
        title,
        action,
        proof,
        priority,
        autoKey,
        existing,
        assignee: "Продажи",
        due: "Сегодня",
        openPayments: openPayments.length,
        overduePayments: overduePayments.length,
        openTasks: tasks.length,
        overdueTasks: overdueTasks.length,
        leadEvents: leadEvents.length,
        source: client.source || lead?.source || "unknown",
        utmCampaign: client.utmCampaign || lead?.utmCampaign || "",
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const priority = { payment_overdue: 0, next_step_overdue: 1, missing_next_task: 2, missing_attribution: 3, pipeline_followup: 4 };
      return (priority[a.risk] ?? 9) - (priority[b.risk] ?? 9) || b.overduePayments - a.overduePayments || b.overdueTasks - a.overdueTasks || Number(a.client.id) - Number(b.client.id);
    })
    .slice(0, 8);
}

function salesPipelineNextStepSummary(rows = state.salesPipelineTaskStatus || salesPipelineNextStepRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const payment = rows.filter(row => row.risk === "payment_overdue").length;
  const missing = rows.filter(row => row.risk === "missing_next_task").length;
  return `${created} создано · ${skipped} уже были · ${payment} оплата · ${missing} без next step`;
}

function salesPipelineTaskStatusLine() {
  if (!state.salesPipelineTaskStatus) return "";
  return `<small class="task-result muted">Последние sales next steps: ${escapeAttribute(salesPipelineNextStepSummary(state.salesPipelineTaskStatus))}</small>`;
}

function salesPipelineNextStepPanel() {
  const rows = salesPipelineNextStepRows();
  return panel("Sales next step owner", "Лиды без следующего шага, просроченные оплаты и атрибуция", `
    <div class="activity-list sales-next-step-owner">
      <div class="section-title">
        <div>
          <h3>Next step queue</h3>
          <span>Создаёт задачи только из безопасных stage/task/payment/attribution метаданных; контакты, payment links и provider payloads не копируются.</span>
        </div>
        ${rows.length ? `<button class="button" data-create-sales-next-step-tasks type="button">Создать sales next step</button>` : ""}
      </div>
      ${salesPipelineTaskStatusLine()}
      ${rows.map(row => `
        <div class="activity-row workload-row ${row.priority === "high" ? "warning" : ""}" data-client="${row.client.id}" role="button" tabindex="0">
          <strong>${escapeAttribute(row.client.name)} · ${escapeAttribute(row.title)}</strong>
          <span>${escapeAttribute(row.assignee)} · ${escapeAttribute(row.client.stage)} · ${escapeAttribute(row.risk)}</span>
          <small>${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)}</small>
        </div>
      `).join("") || `<div class="empty-state"><strong>Sales next step закрыт</strong><span>У лидов есть задачи, оплаты и атрибуция.</span></div>`}
    </div>
  `);
}

function aiSalesFirstName(client) {
  return String(client?.name || "друг").trim().split(/\s+/)[0] || "друг";
}

function aiSalesTone(row) {
  if (row.type === "leader_activation") return "партнёрский прогрев";
  if (row.type === "payment_followup") return "мягкий дожим оплаты";
  if (row.type === "diagnostic_followup") return "диагностика и решение";
  if (row.type === "reactivation") return "возврат в движение";
  return "следующий шаг";
}

function aiSalesRows() {
  const byClient = new Map();
  salesPipelineNextStepRows(scopedClients()).forEach(row => {
    const type = row.risk === "payment_overdue" || row.client.stage === "Ожидает оплату"
      ? "payment_followup"
      : row.client.stage === "Диагностика" || row.client.stage === "Предложение"
        ? "diagnostic_followup"
        : "reactivation";
    byClient.set(String(row.client.id), {
      client: row.client,
      type,
      title: type === "payment_followup"
        ? "Дожать оплату без давления"
        : type === "diagnostic_followup"
          ? "Вернуть к решению после диагностики"
          : "Назначить следующий шаг",
      signal: `${row.client.stage} · ${row.action}`,
      ownerAction: row.action,
      proof: "ответ клиента или следующий контакт записан в CRM",
      priority: row.priority === "high" ? "high" : "medium",
      source: "Продажи",
      link: "",
    });
  });

  influenceLeaderRows().slice(0, 4).forEach(row => {
    if (byClient.has(String(row.client.id))) return;
    byClient.set(String(row.client.id), {
      client: row.client,
      type: "leader_activation",
      title: row.count ? "Дать лидеру текст дожима" : "Запустить лидера мнений",
      signal: `${row.status} · ${row.count} пришло · ${row.unpaid} без оплаты`,
      ownerAction: row.nextAction,
      proof: row.count ? "лидер отправил прогрев или sales получил неоплативших" : "ref-ссылка выдана и первый пост согласован",
      priority: row.unpaid > 0 || row.count === 0 ? "high" : "medium",
      source: "Лидеры мнений",
      link: row.botLink,
    });
  });

  scopedClients()
    .filter(client => client.risk || ["Новый", "Ожидает"].includes(client.status))
    .slice(0, 8)
    .forEach(client => {
      if (byClient.has(String(client.id))) return;
      byClient.set(String(client.id), {
        client,
        type: client.status === "Ожидает" ? "payment_followup" : "reactivation",
        title: client.status === "Ожидает" ? "Уточнить решение по старту" : "Вернуть клиента в движение",
        signal: `${client.status} · ${client.nextAction || "нужен следующий контакт"}`,
        ownerAction: client.nextAction || "Написать и зафиксировать следующий шаг",
        proof: "следующее касание или отказ записаны в CRM",
        priority: client.risk ? "high" : "medium",
        source: "Клиенты",
        link: "",
      });
    });

  return Array.from(byClient.values())
    .sort((a, b) => {
      const priority = { high: 0, medium: 1, normal: 2 };
      return (priority[a.priority] ?? 9) - (priority[b.priority] ?? 9)
        || String(a.client.name).localeCompare(String(b.client.name), "ru");
    })
    .slice(0, 8);
}

function aiSalesSummary(rows = aiSalesRows()) {
  const payment = rows.filter(row => row.type === "payment_followup").length;
  const leaders = rows.filter(row => row.type === "leader_activation").length;
  const high = rows.filter(row => row.priority === "high").length;
  return `${rows.length} сообщений · ${high} срочно · ${payment} оплаты · ${leaders} лидеры`;
}

function aiSalesTelegramTarget(row) {
  return String(row.client?.telegramId || row.client?.telegram_id || "").trim();
}

function aiSalesMessage(row) {
  const name = aiSalesFirstName(row.client);
  if (row.type === "leader_activation") {
    const linkLine = row.link ? `\n\nТвоя ссылка для аудитории: ${row.link}` : "";
    return [
      `Ас-саляму алейкум, ${name}!`,
      "",
      "Хочу дать тебе короткий и тёплый текст для аудитории по IQ Barakah Старт. Здесь не нужно продавить человека — важно мягко пригласить на диагностику и показать, что это система про время, дисциплину и баракат.",
      linkLine,
      "",
      "Давай сегодня согласуем один пост или сообщение, а завтра в CRM посмотрим: сколько людей перешло, кто прошёл диагностику и кому нужен аккуратный follow-up.",
    ].join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  if (row.type === "payment_followup") {
    return [
      `Ас-саляму алейкум, ${name}!`,
      "",
      "Видел, что ты уже дошёл до решения по IQ Barakah. Чтобы не оставлять это в воздухе, предлагаю спокойно зафиксировать следующий шаг: стартуем сейчас или я запишу удобное время для короткого созвона.",
      "",
      "Если есть вопрос по оплате или формату, напиши одним сообщением — я помогу быстро разобраться.",
    ].join("\n");
  }
  if (row.type === "diagnostic_followup") {
    return [
      `Ас-саляму алейкум, ${name}!`,
      "",
      "После диагностики важно не потерять импульс. По твоему уровню логичный следующий шаг — начать с малого, но регулярно: 6 шагов IQ Barakah Старт и один понятный ритм на неделю.",
      "",
      "Хочешь, я открою тебе первый шаг и помогу выбрать удобный темп?",
    ].join("\n");
  }
  return [
    `Ас-саляму алейкум, ${name}!`,
    "",
    "Пишу коротко: хочу вернуть тебя в движение по IQ Barakah. Не нужно делать идеально — достаточно одного следующего шага сегодня.",
    "",
    "Ответь, пожалуйста, что сейчас мешает: время, формат, оплата или просто нужен мягкий старт?",
  ].join("\n");
}

function aiSalesWriterText(rows = aiSalesRows()) {
  const lines = [
    "IQ Barakah CRM · AI-продажник",
    aiSalesSummary(rows),
    "Режим: CRM пишет текст по команде, человек проверяет и отправляет вручную.",
    "Контакты, cookies, токены, payment links, provider payloads и приватные данные не копируются.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.client.name} · ${row.title}`);
    lines.push(`   Сигнал: ${row.signal}`);
    lines.push(`   Тон: ${aiSalesTone(row)}`);
    lines.push(`   Действие: ${row.ownerAction}`);
    lines.push(`   Подтверждение: ${row.proof}`);
    lines.push("   Сообщение:");
    aiSalesMessage(row).split("\n").forEach(line => lines.push(`   ${line}`));
    lines.push("");
  });
  return lines.join("\n").trim();
}

function aiSalesWriterStatusLine() {
  const rows = state.aiSalesWriterCopyStatus;
  const message = state.aiSalesWriterMessageStatus;
  const telegram = state.aiSalesTelegramStatus;
  if (!rows && !message && !telegram) return "";
  return `<small class="task-result muted">${escapeAttribute(telegram || message || `Последний пакет: ${aiSalesSummary(rows)}`)}</small>`;
}

function aiSalesWriterPanel() {
  const rows = aiSalesRows();
  return panel("AI-продажник", "Готовит сообщения по команде, отправку подтверждает человек", `
    <div class="activity-list ai-sales-writer">
      <div class="section-title">
        <div>
          <h3>Кому написать сейчас</h3>
          <span>Выбирает горячие строки из продаж, клиентов и лидеров мнений. CRM пишет текст; команда проверяет и фиксирует результат.</span>
        </div>
        ${rows.length ? `<button class="button" data-copy-ai-sales-writer type="button">Скопировать пакет</button>` : ""}
      </div>
      ${aiSalesWriterStatusLine()}
      ${rows.map((row, index) => `
        <div class="activity-row workload-row ${row.priority === "high" ? "warning" : ""}" data-client="${row.client.id}" role="button" tabindex="0">
          <strong>${escapeAttribute(row.client.name)} · ${escapeAttribute(row.title)}</strong>
          <span>${escapeAttribute(row.source)} · ${escapeAttribute(aiSalesTone(row))} · ${escapeAttribute(row.signal)}</span>
          <small>${escapeAttribute(row.ownerAction)} · подтверждение: ${escapeAttribute(row.proof)}</small>
          <button class="button button-secondary" data-copy-ai-sales-message="${index}" type="button">Скопировать сообщение</button>
          <button class="button" data-queue-ai-sales-telegram="${index}" type="button" ${aiSalesTelegramTarget(row) ? "" : "disabled"}>В Telegram</button>
        </div>
      `).join("") || `<div class="empty-state"><strong>AI-продажник спокоен</strong><span>Нет горячих лидов, оплат или партнёрских запусков для сообщения.</span></div>`}
    </div>
  `);
}

function activityPanel() {
  const actions = [
    ["Рашид", "проверил кассу", "Свободно после резервов"],
    ["Куратор Амина", "вернула ученика", "Мариям Нуриева"],
    ["Продажи", "перенесли сделку", "Ожидает оплату"],
    ["Методолог", "обновил шаг", "Путь IQ Barakah"],
  ];
  return panel("Журнал команды", "Кто двигает систему", `
    <div class="activity-list">${actions.map(([actor, action, detail]) => `
      <div class="activity-row"><strong>${actor}</strong><span>${action}</span><small>${detail}</small></div>
    `).join("")}</div>
  `);
}

function roleAccessPanel() {
  const role = activeRole();
  return panel("Текущий доступ", "Что видит выбранная роль", `
    <div class="role-strip">
      <article><span>Роль</span><strong>${role.label}</strong><small>${role.note}</small></article>
      <article><span>Пользователь</span><strong>${role.user}</strong><small>защищённая сессия</small></article>
      <article><span>Клиенты</span><strong>${scopedClients().length}</strong><small>доступно по роли</small></article>
      <article><span>Экраны</span><strong>${role.routes.length}</strong><small>разрешено</small></article>
    </div>
  `);
}

function alertsPanel() {
  const alerts = scopedAlerts().slice(0, 5);
  return panel("Центр уведомлений", "Что нельзя пропустить сегодня", `
    <div class="activity-list">${alerts.map(alert => alertRow(alert)).join("") || "<div class='empty-state'><strong>Спокойно</strong><span>Нет критичных уведомлений.</span></div>"}</div>
  `);
}

function alertRow(alert) {
  return `
    <button class="activity-row alert-row" data-alert="${alert.id}" data-client="${alert.clientId || ""}" type="button">
      <strong>${alert.type}</strong>
      <span><i class="chip ${alert.severity}">${alert.owner}</i></span>
      <small>${alert.text} · ${alert.action}</small>
    </button>
  `;
}

function panel(title, subtitle, body) {
  return `<section class="panel"><div class="section-title"><div><h2>${title}</h2><p>${subtitle}</p></div></div>${body}</section>`;
}

const clientSortLabels = {
  client: "Клиент",
  enteredAt: "Вход",
  program: "Программа",
  level: "Уровень",
  paid: "Оплата",
  source: "Источник",
  referral: "Рефералка",
  curator: "Куратор",
  status: "Статус",
  progress: "Прогресс",
};

function clientSortDefaultDirection(key) {
  return ["client", "program", "source", "curator", "status"].includes(key) ? "asc" : "desc";
}

function clientSortSummary() {
  const key = state.clientSortKey;
  const direction = state.clientSortDirection;
  const label = clientSortLabels[key] || "Порядок";
  if (key === "enteredAt") return `${label}: ${direction === "desc" ? "сначала новые" : "сначала старые"}`;
  if (["paid", "referral", "progress", "level"].includes(key)) {
    return `${label}: ${direction === "desc" ? "сначала больше" : "сначала меньше"}`;
  }
  return `${label}: ${direction === "asc" ? "от А до Я" : "от Я до А"}`;
}

function clientSortHeader(key, label) {
  const active = state.clientSortKey === key;
  const direction = active ? state.clientSortDirection : clientSortDefaultDirection(key);
  const ariaSort = active ? (direction === "asc" ? "ascending" : "descending") : "none";
  const icon = active ? (direction === "asc" ? "↑" : "↓") : "↕";
  const action = active
    ? `Сейчас ${clientSortSummary().toLowerCase()}. Нажмите, чтобы изменить порядок`
    : `Сортировать по столбцу ${label}`;
  return `<th class="sortable-column" aria-sort="${ariaSort}">
    <button class="table-sort-button ${active ? "active" : ""}" data-client-sort="${key}" type="button" aria-label="${escapeAttribute(action)}" title="${escapeAttribute(action)}">
      <span>${label}</span><span class="table-sort-icon" aria-hidden="true">${icon}</span>
    </button>
  </th>`;
}

function clientSortValue(client, key) {
  if (key === "client") return client.name || "";
  if (key === "enteredAt") return clientLeadEnteredTimestamp(client);
  if (key === "program") return cleanProgramName(client.program);
  if (key === "level") {
    const rank = { I: 1, II: 2, III: 3 }[String(client.level || "").toUpperCase()] || 0;
    return rank * 1000 + clientLearningStep(client);
  }
  if (key === "paid") return Number(client.paid || 0);
  if (key === "source") return client.source || "";
  if (key === "referral") return referralStats(client).count;
  if (key === "curator") return client.curator || "";
  if (key === "status") return client.status || "";
  if (key === "progress") return clientProgress(client);
  return client.name || "";
}

function sortedClientRows(clients = []) {
  const key = state.clientSortKey;
  const direction = state.clientSortDirection === "asc" ? 1 : -1;
  return [...clients].sort((left, right) => {
    const leftValue = clientSortValue(left, key);
    const rightValue = clientSortValue(right, key);
    const leftMissing = leftValue === null || leftValue === undefined || leftValue === "";
    const rightMissing = rightValue === null || rightValue === undefined || rightValue === "";
    if (leftMissing !== rightMissing) return leftMissing ? 1 : -1;
    if (leftMissing && rightMissing) return String(left.name || "").localeCompare(String(right.name || ""), "ru");
    const compared = typeof leftValue === "number" && typeof rightValue === "number"
      ? leftValue - rightValue
      : String(leftValue).localeCompare(String(rightValue), "ru", { numeric: true, sensitivity: "base" });
    return compared * direction || String(left.name || "").localeCompare(String(right.name || ""), "ru");
  });
}

function clientTableRows(clients = []) {
  if (clients.length) return clients.map(clientRow).join("");
  return `<tr class="client-table-empty-row"><td colspan="11">
    <div class="empty-state">
      <strong>По этим условиям клиентов нет</strong>
      <span>Измените фильтр или нажмите «Сбросить», чтобы снова показать клиентов.</span>
    </div>
  </td></tr>`;
}

function normalizeTelegramUsername(value = "") {
  let candidate = String(value || "").trim();
  if (!candidate) return "";
  if (/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\//i.test(candidate)) {
    try {
      const url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
      candidate = url.pathname.split("/").filter(Boolean)[0] || "";
    } catch {
      return "";
    }
  }
  candidate = candidate.replace(/^@/, "").trim();
  return /^[a-zA-Z0-9_]{5,32}$/.test(candidate) ? candidate : "";
}

function clientPersonalTelegramTarget(client = {}) {
  const username = normalizeTelegramUsername(client.username);
  if (username) {
    return { href: `https://t.me/${username}`, kind: "username", label: `@${username}` };
  }
  const phone = String(client.phone || "").trim();
  const digits = phone.startsWith("+") ? phone.slice(1).replace(/\D/g, "") : "";
  if (/^\d{10,15}$/.test(digits)) {
    return { href: `https://t.me/+${digits}`, kind: "phone", label: phone };
  }
  return null;
}

function personalTelegramAnchor(target, label) {
  return `<a class="personal-telegram-link" data-personal-telegram href="${escapeAttribute(target.href)}" target="_blank" rel="noopener noreferrer">${escapeAttribute(label)}</a>`;
}

function clientTelegramContactLine(client = {}) {
  const target = clientPersonalTelegramTarget(client);
  const username = normalizeTelegramUsername(client.username);
  const usernameLabel = username ? `@${username}` : "Telegram не указан";
  const phoneLabel = String(client.phone || "Телефон не указан").trim() || "Телефон не указан";
  const usernameMarkup = target?.kind === "username"
    ? personalTelegramAnchor(target, usernameLabel)
    : escapeAttribute(usernameLabel);
  const phoneMarkup = target?.kind === "phone"
    ? personalTelegramAnchor(target, phoneLabel)
    : escapeAttribute(phoneLabel);
  return `${usernameMarkup} · ${phoneMarkup}`;
}

function clientContactsPanel(client = {}) {
  const target = clientPersonalTelegramTarget(client);
  const telegramId = String(client.telegramId || client.telegram_id || "").trim();
  return panel("Контакты", "Открыть личный чат или проверить идентификаторы", `
    <div class="client-contact-panel">
      <div class="client-contact-details">
        <p><span>Telegram и телефон</span><strong>${clientTelegramContactLine(client)}</strong></p>
        <p><span>Telegram ID</span><strong>${escapeAttribute(telegramId || "не указан")}</strong></p>
        <p><span>CRM ID</span><strong>${escapeAttribute(client.id || "не указан")}</strong></p>
      </div>
      ${target ? `
        <div class="client-contact-actions">
          <a class="button" data-personal-telegram href="${escapeAttribute(target.href)}" target="_blank" rel="noopener noreferrer" aria-label="Открыть личный чат с ${escapeAttribute(client.name || "клиентом")} в Telegram">Написать лично</a>
          <small>Откроется ваш личный Telegram. Сообщение отправляете вы сами.</small>
        </div>
      ` : `
        <div class="import-note">Чтобы открыть личный чат, добавьте клиенту @username или номер в международном формате. Числовой Telegram ID сам по себе чат не открывает.</div>
      `}
    </div>
  `);
}

function renderClientsAndKeepTableVisible() {
  render();
  requestAnimationFrame(() => qs(".table-card")?.scrollIntoView({
    block: "start",
    inline: "nearest",
    behavior: "auto",
  }));
}

function clientFunnelRiskReason(client = {}) {
  const status = String(client.status || "");
  const stage = String(client.stage || "");
  const progress = clientProgress(client);
  const activityAge = clientLastActivityAgeDays(client);
  if (stage === "Ожидает оплату" || status === "Ожидает") return "оплата не закреплена";
  if (status === "Внимание" || progress < 35) return "прогресс просел";
  if (activityAge >= 21) return "нет движения 21+ дней";
  return "в обычном темпе";
}

function isDashboardNoiseClient(client = {}) {
  if (client.isTest || client.synthetic || client.demo) return true;
  const text = [client.name, client.username, client.source, client.utmCampaign].join(" ").toLowerCase();
  return /\btest\b|тест|\bsmoke\b|\bdemo\b|заглушк|iq barakah mobile/.test(text);
}

function clientLearningDashboardClients(clients = filteredClients()) {
  return clients.filter(client => !isDashboardNoiseClient(client));
}

function clientFunnelRows(clients = filteredClients()) {
  const groups = new Map();
  clients.forEach(client => {
    const level = String(client.level || "без уровня").trim() || "без уровня";
    const step = clientGlobalStep(client);
    const program = cleanProgramName(client.program);
    const key = `${program}|${level}|${step}`;
    const row = groups.get(key) || {
      key,
      program,
      level,
      step,
      clients: [],
      riskClients: [],
    };
    row.clients.push(client);
    if (clientFunnelRiskReason(client) !== "в обычном темпе") row.riskClients.push(client);
    groups.set(key, row);
  });
  const total = clients.length || 1;
  return [...groups.values()]
    .map(row => ({
      ...row,
      count: row.clients.length,
      riskCount: row.riskClients.length,
      share: Math.round((row.clients.length / total) * 100),
      riskShare: Math.round((row.riskClients.length / row.clients.length) * 100),
    }))
    .sort((left, right) => right.riskShare - left.riskShare || right.count - left.count || left.step - right.step || left.level.localeCompare(right.level, "ru"));
}

function clientLearningDashboardStats(clients = filteredClients()) {
  const bands = [
    { key: "not-started", label: "Не начали", test: progress => progress === 0 },
    { key: "early", label: "Начали", test: progress => progress > 0 && progress < 35 },
    { key: "steady", label: "В движении", test: progress => progress >= 35 && progress < 70 },
    { key: "near-done", label: "Почти завершили", test: progress => progress >= 70 && progress < 100 },
    { key: "done", label: "Завершили", test: progress => progress >= 100 },
  ];
  const rows = bands.map(band => ({
    ...band,
    count: clients.filter(client => band.test(clientProgress(client))).length,
  }));
  const average = clients.length
    ? Math.round(clients.reduce((sum, client) => sum + clientProgress(client), 0) / clients.length)
    : 0;
  const maxCount = Math.max(...rows.map(row => row.count), 1);
  const stepRows = Array.from({ length: 30 }, (_, index) => {
    const step = index + 1;
    const stepClients = clients.filter(client => clientGlobalStep(client) === step);
    return { step, count: stepClients.length };
  });
  const maxStepCount = Math.max(...stepRows.map(row => row.count), 1);
  const notStarted = clients.filter(client => clientProgress(client) === 0);
  const notStartedByLevel = ["I", "II", "III"].map(level => ({
    level,
    count: notStarted.filter(client => client.level === level).length,
  }));
  const support = clients
    .filter(client => clientFunnelRiskReason(client) !== "в обычном темпе")
    .sort((left, right) => {
      const reasonWeight = client => ({
        "оплата не закреплена": 3,
        "прогресс просел": 2,
        "нет движения 21+ дней": 1,
      }[clientFunnelRiskReason(client)] || 0);
      return reasonWeight(right) - reasonWeight(left) || clientProgress(left) - clientProgress(right) || String(left.name || "").localeCompare(String(right.name || ""), "ru");
    });
  return { average, rows, maxCount, support, stepRows, maxStepCount, notStarted, notStartedByLevel };
}

function clientFunnelDashboard() {
  const sourceClients = filteredClients();
  const clients = clientLearningDashboardClients(sourceClients);
  const rows = clientFunnelRows(clients);
  const learning = clientLearningDashboardStats(clients);
  const maxCount = Math.max(...rows.map(row => row.count), 1);
  const riskClients = clients.filter(client => clientFunnelRiskReason(client) !== "в обычном темпе");
  const criticalRow = rows[0];
  if (!clients.length) {
    return `<section class="panel client-funnel-dashboard"><div class="section-title"><div><h2>Успеваемость и движение</h2><p>В текущем фильтре нет рабочих записей для управленческого среза.</p></div></div></section>`;
  }
  const visibleRows = rows.slice(0, 12);
  return `<section class="panel client-funnel-dashboard">
    <div class="section-title">
      <div>
        <span class="eyebrow">Обзор обучения</span>
        <h2>Успеваемость и движение</h2>
        <p>Сначала смотрите общую картину, затем открывайте конкретных учеников в зоне внимания.</p>
      </div>
      <small class="client-funnel-note">Рабочая база · ${sourceClients.length - clients.length ? `исключено ${sourceClients.length - clients.length} тестовых записей` : "обновляется вместе с фильтрами"}</small>
    </div>
    <div class="role-strip client-funnel-metrics">
      <article><span>В срезе</span><strong>${short.format(clients.length)}</strong><small>клиентов по фильтрам</small></article>
      <article><span>Начали программу</span><strong>${short.format(clients.length - learning.notStarted.length)}</strong><small>${clients.length ? Math.round((clients.length - learning.notStarted.length) / clients.length * 100) : 0}% базы</small></article>
      <article><span>Средний прогресс</span><strong>${learning.average}%</strong><small>по текущему срезу</small></article>
      <article><span>В зоне внимания</span><strong>${short.format(riskClients.length)}</strong><small>нужен следующий контакт</small></article>
    </div>
    <div class="client-owner-dashboard-grid">
      <section class="client-chart-panel client-step-chart-panel">
        <div class="client-chart-head"><div><h3>30 шагов программы</h3><p>Сколько учеников дошли до каждого шага</p></div><strong>${short.format(clients.length)}</strong></div>
        <div class="client-step-chart" role="list" aria-label="Распределение учеников по 30 шагам">
          ${learning.stepRows.map(row => `<div class="client-step-column" role="listitem" title="Шаг ${row.step}: ${row.count} учеников"><strong>${row.count || ""}</strong><i style="--step-height:${Math.max(row.count ? 8 : 2, Math.round((row.count / learning.maxStepCount) * 100))}%"></i><span>${row.step}</span></div>`).join("")}
        </div>
        <div class="client-chart-foot"><span>Шаг 1</span><small>Текущая база · шаги считаются по карточкам клиентов</small><span>Шаг 30</span></div>
      </section>
      <section class="client-chart-panel client-not-started-panel">
        <div class="client-chart-head"><div><h3>Кто ещё не начал</h3><p>Прогресс 0% в текущем срезе</p></div><strong>${short.format(learning.notStarted.length)}</strong></div>
        <div class="client-not-started-total"><b>${clients.length ? Math.round(learning.notStarted.length / clients.length * 100) : 0}%</b><span>от всей базы</span></div>
        <div class="client-level-bars" role="list" aria-label="Не начали по уровням">
          ${learning.notStartedByLevel.map(row => `<div class="client-level-bar" role="listitem"><span>Уровень ${row.level}</span><strong>${row.count}</strong><i><b style="--level-width:${learning.notStarted.length ? Math.round((row.count / learning.notStarted.length) * 100) : 0}%"></b></i></div>`).join("")}
        </div>
        <small class="client-chart-caption">Это первая очередь для куратора: открыть карточки и назначить первый контакт.</small>
      </section>
    </div>
    <div class="client-learning-dashboard-grid">
      <section class="client-learning-card">
        <div class="client-learning-card-head"><div><h3>Распределение прогресса</h3><p>Где ученики находятся сейчас</p></div><strong>${learning.average}%</strong></div>
        <div class="client-progress-bands" role="list" aria-label="Распределение учеников по прогрессу">
          ${learning.rows.map(row => `<div class="client-progress-band" role="listitem"><span>${escapeAttribute(row.label)}</span><strong>${row.count}</strong><i><b style="--progress-band-width:${Math.round((row.count / learning.maxCount) * 100)}%"></b></i></div>`).join("")}
        </div>
      </section>
      <section class="client-learning-card">
        <div class="client-learning-card-head"><div><h3>Кому нужна поддержка сегодня</h3><p>Приоритет для follow-up</p></div><strong>${learning.support.length}</strong></div>
        <div class="client-support-list">
          ${learning.support.slice(0, 5).map(client => `<button class="client-support-person" data-client="${escapeAttribute(client.id)}" type="button"><span><strong>${escapeAttribute(client.name || "Без имени")}</strong><small>${escapeAttribute(`${client.level || "Без уровня"} · шаг ${clientGlobalStep(client)} · ${clientProgress(client)}%`)}</small></span><em>${escapeAttribute(clientFunnelRiskReason(client))}</em></button>`).join("") || `<span class="client-funnel-clear">Сейчас все идут в обычном темпе</span>`}
          ${learning.support.length > 5 ? `<small class="client-funnel-more">Ещё ${learning.support.length - 5} · откройте карту ниже</small>` : ""}
        </div>
      </section>
    </div>
    <div class="client-learning-section-title"><div><span class="eyebrow">Карта движения</span><h3>Где теряем клиентов</h3><p>Уровень и шаг показывают, где сейчас концентрируется риск.</p></div><small>Имена открываются в карточке клиента</small></div>
    <div class="client-funnel-chart" role="list" aria-label="Распределение клиентов по уровню и шагу">
      ${visibleRows.map(row => `
        <div class="client-funnel-row" role="listitem">
          <div class="client-funnel-label">
            <strong>${escapeAttribute(`${row.level} · шаг ${row.step}`)}</strong>
            <span>${escapeAttribute(row.program)} · ${row.count} чел. · ${row.riskShare}% риск</span>
          </div>
          <div class="client-funnel-track" aria-label="${escapeAttribute(`${row.count} клиентов, ${row.riskCount} в зоне риска`)}">
            <i style="--funnel-width:${Math.round((row.count / maxCount) * 100)}%"></i>
            <b style="--funnel-risk-width:${row.riskShare}%"></b>
          </div>
          <strong class="client-funnel-count">${row.count}</strong>
          <div class="client-funnel-people">
            ${row.riskClients.slice(0, 3).map(client => `<button class="client-funnel-person" data-client="${escapeAttribute(client.id)}" type="button"><span>${escapeAttribute(client.name)}</span><small>${escapeAttribute(clientFunnelRiskReason(client))}</small></button>`).join("") || `<span class="client-funnel-clear">В обычном темпе</span>`}
            ${row.riskClients.length > 3 ? `<button class="client-funnel-more client-funnel-more-button" data-client-funnel-more="${escapeAttribute(row.key)}" type="button">ещё ${row.riskClients.length - 3}</button>` : ""}
          </div>
        </div>
      `).join("")}
    </div>
    ${rows.length > visibleRows.length ? `<p class="client-funnel-more-rows">Показаны самые важные ${visibleRows.length} шага из ${rows.length}. Полный список остаётся в таблице ниже.</p>` : ""}
    <div class="client-funnel-legend"><span><i class="client-funnel-legend-bar"></i>всего на шаге</span><span><i class="client-funnel-legend-risk"></i>доля в зоне риска</span><span>Это карта текущей базы, не когортная конверсия.</span></div>
  </section>`;
}

function openClientFunnelMore(rowKey = "") {
  const clients = clientLearningDashboardClients(filteredClients());
  const row = clientFunnelRows(clients).find(item => item.key === rowKey);
  if (!row) return;
  qs("#drawerKicker").textContent = `${row.level} · шаг ${row.step}`;
  qs("#drawerTitle").textContent = "Ученики на этом шаге";
  qs("#drawerBody").innerHTML = `
    <section class="client-funnel-more-drawer">
      <p>${escapeAttribute(row.program)} · ${row.clients.length} учеников · ${row.riskShare}% требуют внимания</p>
      <div class="client-funnel-more-list">
        ${row.clients.map(client => `<button class="client-funnel-more-person" data-client="${escapeAttribute(client.id)}" type="button"><span><strong>${escapeAttribute(client.name || "Без имени")}</strong><small>${escapeAttribute(`${clientProgress(client)}% прогресс · ${clientFunnelRiskReason(client)}`)}</small></span><b>${client.status === "Активен" ? "активен" : escapeAttribute(client.status || "нет статуса")}</b></button>`).join("")}
      </div>
    </section>
  `;
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  qsa("[data-client]", qs("#recordDrawer")).forEach(item => item.addEventListener("click", () => openClient(Number(item.dataset.client))));
}

function clientTable() {
  const clients = sortedClientRows(filteredClients());
  return `
    ${clientFunnelDashboard()}
    ${clients.length ? clientFollowUpPanel() : ""}
    <section class="table-card">
      <div class="section-title">
        <div><h2>Единая база</h2><p>${clients.length} записей по текущему фильтру · <strong class="table-sort-summary">${clientSortSummary()}</strong></p></div>
        <div class="section-actions">
          <a class="button button-secondary" href="./clients-import-template.csv" download>Шаблон CSV</a>
          <button class="button button-secondary" id="importClientsBtn" type="button">Импорт CSV</button>
          <button class="button" id="addClientBtn" type="button">Добавить клиента</button>
          <input id="clientCsvInput" type="file" accept=".csv,text/csv" hidden>
        </div>
      </div>
      <div class="table-tools">
        <select id="programFilter"><option value="">Все программы</option>${programs.map(p => `<option ${state.clientProgramFilter === p ? "selected" : ""}>${p}</option>`).join("")}</select>
        <select id="statusFilter"><option value="">Все статусы</option>${["Активен", "Ожидает", "Внимание"].map(value => `<option ${state.clientStatusFilter === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        <select id="sourceFilter"><option value="">Все источники</option>${sources.map(s => `<option ${state.clientSourceFilter === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        <button class="button button-secondary" id="resetFilters" type="button">Сбросить</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>${clientSortHeader("client", "Клиент")}${clientSortHeader("enteredAt", "Вход")}${clientSortHeader("program", "Программа")}${clientSortHeader("level", "Уровень · шаг")}${clientSortHeader("paid", "Оплата")}${clientSortHeader("source", "Источник")}${clientSortHeader("referral", "Рефералка")}${clientSortHeader("curator", "Куратор")}${clientSortHeader("status", "Статус")}${clientSortHeader("progress", "Прогресс")}<th aria-label="Действия"></th></tr></thead>
          <tbody>${clientTableRows(clients)}</tbody>
        </table>
      </div>
    </section>
  `;
}

function clientRow(client) {
  const leadEntered = clientLeadEnteredAt(client);
  return `
    <tr data-client="${client.id}">
      <td><strong>${client.name}</strong><br><span>${clientTelegramContactLine(client)}</span></td>
      <td><strong>${leadEntered.date}</strong><br><span>${leadEntered.time}</span></td>
      <td>${cleanProgramName(client.program)}</td>
      <td>${client.level} · шаг ${clientGlobalStep(client)}</td>
      <td>${money.format(client.paid)}</td>
      <td>${client.source}</td>
      <td><button class="button button-secondary referral-open" data-referral="${client.id}" type="button">${referralStats(client).count} чел.</button></td>
      <td>${client.curator}</td>
      <td><span class="chip ${client.status === "Внимание" ? "danger" : client.status === "Ожидает" ? "warning" : "done"}">${client.status}</span></td>
      <td>${clientProgress(client)}%</td>
      <td><button class="button button-secondary row-open" data-client="${client.id}" type="button">Открыть</button></td>
    </tr>
  `;
}

function clientLeadEnteredRaw(client = {}) {
  const lead = state.leads.find(item => Number(item.clientId) === Number(client.id));
  return client.createdAt || client.created_at || lead?.createdAt || lead?.created_at || lead?.firstTouch || client.created || "";
}

function clientLeadEnteredTimestamp(client = {}) {
  const raw = clientLeadEnteredRaw(client);
  if (!raw) return null;
  const value = String(raw).trim();
  const russianDate = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (russianDate) {
    const year = Number(russianDate[3]) + (russianDate[3].length === 2 ? 2000 : 0);
    const month = Number(russianDate[2]) - 1;
    const day = Number(russianDate[1]);
    const hours = Number(russianDate[4] || 0);
    const minutes = Number(russianDate[5] || 0);
    const parsed = new Date(year, month, day, hours, minutes);
    if (parsed.getFullYear() !== year || parsed.getMonth() !== month || parsed.getDate() !== day) return null;
    return parsed.getTime();
  }
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  const timestamp = new Date(normalized).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

function clientLeadEnteredAt(client = {}) {
  const raw = clientLeadEnteredRaw(client);
  if (!raw) return { date: "нет даты", time: "время не записано" };
  const value = String(raw).trim();
  const timestamp = clientLeadEnteredTimestamp(client);
  if (timestamp === null) return { date: value, time: "время не записано" };
  const date = new Date(timestamp);
  const hasTime = /T\d{2}:\d{2}| \d{2}:\d{2}/.test(value);
  return {
    date: date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "2-digit" }),
    time: hasTime ? date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) : "время не записано",
  };
}

function clientFollowUpRows() {
  return filteredClients()
    .map(client => {
      const payments = state.payments.filter(payment => Number(payment.clientId) === Number(client.id) && payment.status !== "paid");
      const tasks = state.tasks.filter(task => {
        const byId = Number(task.clientId || 0) === Number(client.id);
        const byName = String(task.client || "").trim().toLowerCase() === String(client.name || "").trim().toLowerCase();
        return (byId || byName) && task.status !== "done";
      });
      const lateTasks = tasks.filter(taskIsLate).length;
      const staleTasks = tasks.filter(taskIsStale).length;
      const missingResults = tasks.filter(task => !String(task.result || "").trim()).length;
      const nextTouchTasks = tasks.filter(task => taskIsToday(task) || taskIsThisWeek(task)).length;
      const progress = clientProgress(client);
      const lastActivityAge = clientLastActivityAgeDays(client);
      const overduePayments = payments.filter(payment => payment.status === "overdue").length;
      const checkoutPayments = payments.filter(payment => payment.providerMode === "checkout").length;
      const hasPaymentRisk = payments.length > 0 || client.stage === "Ожидает оплату";
      const hasProgressRisk = progress < 45 || client.risk || client.status === "Внимание";
      const hasTaskRisk = lateTasks > 0 || staleTasks > 0 || missingResults > 0;
      const missingNextTouch = !nextTouchTasks
        && (client.stage === "Оплачен" || client.status === "Активен")
        && (progress < 70 || Number(client.paid || 0) >= 27000 || lastActivityAge >= 21);
      if (!hasPaymentRisk && !hasProgressRisk && !hasTaskRisk && !missingNextTouch) return null;
      const riskType = clientFollowUpRiskType({
        overduePayments,
        checkoutPayments,
        payments,
        lateTasks,
        staleTasks,
        missingResults,
        hasProgressRisk,
        missingNextTouch,
        client,
      });
      const score = overduePayments * 35
        + checkoutPayments * 20
        + payments.length * 12
        + lateTasks * 18
        + staleTasks * 12
        + missingResults * 8
        + (hasProgressRisk ? Math.max(8, 45 - progress) : 0)
        + (client.status === "Внимание" ? 15 : 0)
        + (missingNextTouch ? 14 : 0)
        + Math.max(0, Math.min(12, lastActivityAge - 20));
      const action = overduePayments
        ? "сначала закрыть просроченную оплату"
        : checkoutPayments
          ? "сверить YooKassa и написать клиенту"
          : payments.length || client.stage === "Ожидает оплату"
            ? "дожать оплату или обновить счёт"
            : lateTasks || staleTasks
              ? "спросить ответственного по задаче"
              : missingNextTouch
                ? "назначить следующий контакт и владельца"
                : hasProgressRisk
                  ? "вернуть учебный прогресс в движение"
                  : "записать следующий факт";
      const proof = overduePayments || payments.length
        ? "оплата, invoice/webhook или обновлённый счёт в CRM"
        : lateTasks || staleTasks || missingResults
          ? "результат задачи или смена статуса в журнале"
          : missingNextTouch
            ? "задача с датой next touch и ответственным в CRM"
            : "новый прогресс, активность или задача куратора";
      const risk = overduePayments || lateTasks || client.status === "Внимание" ? "danger" : "warning";
      return {
        client,
        payments,
        tasks,
        score,
        risk,
        riskType,
        progress,
        lastActivityAge,
        overduePayments,
        checkoutPayments,
        lateTasks,
        staleTasks,
        missingResults,
        nextTouchTasks,
        missingNextTouch,
        action,
        proof,
        owner: client.curator || "Ответственный не задан",
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.client.name.localeCompare(b.client.name, "ru"));
}

function clientFollowUpSummary(rows = clientFollowUpRows()) {
  const payments = rows.filter(row => row.payments.length).length;
  const tasks = rows.filter(row => row.lateTasks || row.staleTasks || row.missingResults).length;
  const progress = rows.filter(row => row.progress < 45 || row.client.risk).length;
  if (!rows.length) return "follow-up очередь пуста";
  return `${rows.length} клиентов · ${payments} оплат · ${tasks} задач · ${progress} прогресс`;
}

function clientNextTouchTaskKey(client = {}) {
  return `client-next-touch-${client.id}`;
}

function clientNextTouchRows(rows = clientFollowUpRows()) {
  return rows
    .filter(row => row.missingNextTouch)
    .map(row => {
      const autoKey = clientNextTouchTaskKey(row.client);
      const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
      return {
        ...row,
        autoKey,
        title: "Назначить next touch клиента",
        assignee: row.owner || row.client.curator || "Куратор",
        due: "Сегодня",
        priority: row.risk === "danger" ? "high" : "normal",
        existing,
      };
    });
}

function clientNextTouchTaskSummary(rows = state.clientNextTouchTaskStatus || clientNextTouchRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  return `${created} создано · ${skipped} уже были · ${rows.length} next touch`;
}

function clientFollowUpStatusLine() {
  const lines = [];
  if (state.clientFollowUpCopyStatus) {
    lines.push(`<small class="task-result muted">Последний клиентский follow-up: ${escapeAttribute(clientFollowUpSummary(state.clientFollowUpCopyStatus))}</small>`);
  }
  if (state.clientNextTouchTaskStatus) {
    lines.push(`<small class="task-result muted">Последний next touch batch: ${escapeAttribute(clientNextTouchTaskSummary(state.clientNextTouchTaskStatus))}</small>`);
  }
  return lines.join("");
}

function clientFollowUpPanel() {
  const rows = clientFollowUpRows();
  const nextTouchRows = clientNextTouchRows(rows);
  if (!rows.length) {
    return `<section class="panel">
      <div class="section-title"><div><h2>Клиентский follow-up owner</h2><p>По текущим фильтрам нет клиентов с оплатой, задачей или прогрессом в риске</p></div></div>
      <div class="empty-state"><strong>Очередь чистая</strong><span>Новые действия появятся при pending оплате, низком прогрессе или открытой задаче клиента.</span></div>
    </section>`;
  }
  return `<section class="panel">
    <div class="section-title">
      <div><h2>Клиентский follow-up owner</h2><p>Кого дожать по оплате, прогрессу или задаче прямо из базы клиентов</p></div>
      <div class="form-actions">
        <button class="button button-secondary" data-copy-client-follow-up type="button">Скопировать follow-up</button>
        ${nextTouchRows.length ? `<button class="button" data-create-client-next-touch type="button">Создать next touch</button>` : ""}
      </div>
    </div>
    <div class="role-strip">
      <article><span>В очереди</span><strong>${short.format(rows.length)}</strong><small>по текущим фильтрам</small></article>
      <article><span>Оплаты</span><strong>${short.format(rows.filter(row => row.payments.length).length)}</strong><small>pending/overdue/checkout</small></article>
      <article><span>Задачи</span><strong>${short.format(rows.filter(row => row.lateTasks || row.staleTasks || row.missingResults).length)}</strong><small>просрочки, stale, без результата</small></article>
      <article><span>Прогресс</span><strong>${short.format(rows.filter(row => row.progress < 45 || row.client.risk).length)}</strong><small>нужен кураторский дожим</small></article>
    </div>
    ${clientFollowUpStatusLine()}
    <div class="activity-list">
      ${rows.slice(0, 8).map(row => `
        <button class="activity-row action-row ${row.risk}" data-client="${row.client.id}" type="button">
          <strong>${escapeAttribute(row.client.name)}</strong>
          <span>${escapeAttribute(row.owner)} · ${escapeAttribute(row.riskType)} · ${row.progress}% прогресс</span>
          <small>${escapeAttribute(row.action)} · next touch: ${row.nextTouchTasks || 0} · proof: ${escapeAttribute(row.proof)}</small>
        </button>
      `).join("")}
    </div>
  </section>`;
}

function clientFollowUpText() {
  const rows = clientFollowUpRows();
  const lines = [
    "IQ Barakah CRM · клиентский follow-up owner",
    clientFollowUpSummary(rows),
    "Источник: Клиенты + payments + tasks + progress. Секреты, токены, ссылки доступа и платёжные ключи не копируются.",
    "",
  ];
  if (!rows.length) {
    lines.push("По текущим фильтрам клиентская follow-up очередь пуста.");
    return lines.join("\n");
  }
  rows.slice(0, 20).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.client.name} · ${row.owner}`);
    lines.push(`   Риск: ${row.riskType} · ${row.payments.length} оплат · ${row.lateTasks} late задач · ${row.staleTasks} stale · ${row.missingResults} без результата · next touch ${row.nextTouchTasks} · прогресс ${row.progress}% · активность ${row.lastActivityAge} дн.`);
    lines.push(`   Действие owner: ${row.action}`);
    lines.push(`   Proof к следующему созвону: ${row.proof}`);
  });
  if (rows.length > 20) lines.push(`...ещё ${rows.length - 20} клиентов в текущем CRM-срезе`);
  return lines.join("\n");
}

function clientLastActivityAgeDays(client = {}) {
  const parsed = Date.parse(String(client.lastActivity || client.created || "").trim());
  if (!Number.isFinite(parsed)) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const activity = new Date(parsed);
  activity.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((today.getTime() - activity.getTime()) / 86400000));
}

function clientFollowUpRiskType(row = {}) {
  if (row.overduePayments) return "overdue_payment";
  if (row.checkoutPayments) return "checkout_sync";
  if ((row.payments || []).length || row.client?.stage === "Ожидает оплату") return "payment_follow_up";
  if (row.lateTasks) return "late_task";
  if (row.staleTasks) return "stale_task";
  if (row.missingResults) return "missing_task_result";
  if (row.missingNextTouch) return "missing_next_touch";
  if (row.hasProgressRisk) return "learning_progress";
  return "tracked";
}

function clientHandoffRow(client, lead, payments = [], progress = {}, tasks = []) {
  const openPayments = payments.filter(payment => payment.status !== "paid");
  const overduePayments = openPayments.filter(payment => payment.status === "overdue");
  const checkoutPayments = openPayments.filter(payment => payment.providerMode === "checkout");
  const openTasks = tasks.filter(task => task.status !== "done");
  const lateTasks = openTasks.filter(taskIsLate);
  const staleTasks = openTasks.filter(taskIsStale);
  const missingResults = openTasks.filter(task => !String(task.result || "").trim());
  const nextTouchTasks = openTasks.filter(task => taskIsToday(task) || taskIsThisWeek(task));
  const progressValue = clientProgress(client);
  const lastActivityAge = clientLastActivityAgeDays(client);
  const hasProgressRisk = progressValue < 45 || client.risk || client.status === "Внимание";
  const missingNextTouch = !nextTouchTasks.length
    && (client.stage === "Оплачен" || client.status === "Активен")
    && (progressValue < 70 || Number(client.paid || 0) >= 27000 || lastActivityAge >= 21);
  const riskType = clientFollowUpRiskType({
    overduePayments: overduePayments.length,
    checkoutPayments: checkoutPayments.length,
    payments: openPayments,
    lateTasks: lateTasks.length,
    staleTasks: staleTasks.length,
    missingResults: missingResults.length,
    hasProgressRisk,
    missingNextTouch,
    client,
  });
  const owner = client.curator || "Ответственный не задан";
  const amount = openPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const ownerAction = overduePayments.length
    ? "Продажи/owner: закрыть просроченную оплату, обновить статус и записать факт."
    : checkoutPayments.length
      ? "Продажи: сверить YooKassa status-sync и поставить клиенту следующий контакт."
      : openPayments.length || client.stage === "Ожидает оплату"
        ? "Продажи: дожать оплату или перевыставить счёт с датой next touch."
        : lateTasks.length || staleTasks.length
          ? `${owner}: закрыть просроченную/stale задачу и записать результат.`
          : missingNextTouch
            ? `${owner}: назначить следующий контакт с датой и ожидаемым фактом.`
            : hasProgressRisk
              ? `${owner}: вернуть учебный прогресс в движение через маленький шаг.`
              : `${owner}: удерживать темп и зафиксировать следующий учебный факт.`;
  const proof = overduePayments.length || openPayments.length
    ? "payment/invoice статус, webhook или новый счёт в CRM"
    : lateTasks.length || staleTasks.length || missingResults.length
      ? "результат задачи, смена статуса или audit факт"
      : missingNextTouch
        ? "задача next touch с датой и ответственным"
        : hasProgressRisk
          ? "новый урок, задание, страница Корана или активность"
          : "следующий факт обучения или удержания";
  const source = [
    `lead:${lead?.source || client.source || "нет"}`,
    `progress:${progressValue}%`,
    `payments:${openPayments.length}`,
    `tasks:${openTasks.length}`,
  ].join(" · ");
  return {
    client,
    owner,
    riskType,
    risk: overduePayments.length || lateTasks.length || client.status === "Внимание" ? "danger" : "warning",
    amount,
    progressValue,
    lastActivityAge,
    openPayments: openPayments.length,
    overduePayments: overduePayments.length,
    checkoutPayments: checkoutPayments.length,
    openTasks: openTasks.length,
    lateTasks: lateTasks.length,
    staleTasks: staleTasks.length,
    missingResults: missingResults.length,
    nextTouchTasks: nextTouchTasks.length,
    missingNextTouch,
    ownerAction,
    proof,
    source,
  };
}

function clientHandoffSummary(row = {}) {
  if (!row.client) return "передача клиента не собрана";
  return `${row.client.name} · ${row.riskType} · ${row.owner} · ${row.openPayments} оплат · ${row.openTasks} задач`;
}

function clientHandoffStatusLine(clientId) {
  if (!state.clientHandoffCopyStatus || Number(state.clientHandoffCopyStatus.clientId) !== Number(clientId)) return "";
  return `<small class="task-result muted">Последняя передача клиента: ${escapeAttribute(state.clientHandoffCopyStatus.summary)}</small>`;
}

function clientHandoffPanel(row) {
  const metric = row.openPayments
    ? `${row.openPayments} открытых оплат · ${compactMoney(row.amount)}`
    : row.openTasks
      ? `${row.openTasks} задач · ${row.lateTasks} просрочено`
      : `${row.progressValue}% прогресс · ${row.lastActivityAge} дн. активность`;
  return panel("Передача клиента owner", "Короткий handoff ответственному из карточки 360", `
    <div class="activity-list client-handoff-list">
      <div class="activity-row workload-row ${row.risk}">
        <strong>${escapeAttribute(row.riskType)} · ${escapeAttribute(row.owner)}</strong>
        <span>${escapeAttribute(metric)}</span>
        <small>Действие: ${escapeAttribute(row.ownerAction)} · proof: ${escapeAttribute(row.proof)}</small>
        ${clientHandoffStatusLine(row.client.id)}
        <button class="button button-secondary" data-copy-client-handoff="${row.client.id}" type="button">Скопировать передачу</button>
      </div>
      <div class="activity-row">
        <strong>Источник решения</strong>
        <span>${escapeAttribute(row.source)}</span>
        <small>Не копируются контакты, payment URL, access links, provider payloads, tokens, cookies и приватные данные.</small>
      </div>
    </div>
  `);
}

function clientHandoffText(row) {
  return [
    "IQ Barakah CRM · передача клиента owner",
    clientHandoffSummary(row),
    "Источник: карточка 360 + payments + tasks + progress. Контакты, payment URL, access links, provider payloads, tokens, cookies и приватные данные не копируются.",
    "",
    `Клиент: ${row.client.name}`,
    `Ответственный: ${row.owner}`,
    `Риск: ${row.riskType}`,
    `Метрики: ${row.openPayments} открытых оплат · ${compactMoney(row.amount)} · ${row.openTasks} открытых задач · ${row.progressValue}% прогресс · активность ${row.lastActivityAge} дн.`,
    `Действие owner: ${row.ownerAction}`,
    `Proof к следующему касанию: ${row.proof}`,
    `Источник решения: ${row.source}`,
  ].join("\n");
}

function stageColumn(stage) {
  const clients = state.clients.filter(client => client.stage === stage).slice(0, 9);
  return `
    <article class="kanban-column">
      <span>${stage} · ${countStage(stage)}</span>
      ${clients.map(client => `
        <button class="deal-card" data-client="${client.id}" type="button">
          <strong>${client.name}</strong>
          <small>${cleanProgramName(client.program)} · ${money.format(client.paid)}</small>
          <small>${client.nextAction}</small>
        </button>
      `).join("") || "<div class='empty-state'><strong>Пусто</strong><span>Нет сделок</span></div>"}
    </article>
  `;
}

function financeContent() {
  const model = financeModel();
  const tabBody = financeTabContent(state.financeTab);
  return `
    ${metrics([
      ["Поступления", compactMoney(model.revenue), "в кассу"],
      ["Расходы", compactMoney(model.expenses), "операционно"],
      ["Резервы", compactMoney(model.reserves), "налоги, фонд, садака"],
      ["Свободно", compactMoney(model.freeCash), "после обязательств"],
      ["Дебиторка", compactMoney(model.receivables), "ожидается"],
      ["Runway", `${model.runway} мес`, "запас прочности"],
    ])}
    ${financeTabs()}
    ${financeReservePanel(model)}
    ${financeMoneyFocusPanel(model)}
    ${financePaymentControlPanel()}
    ${financeReconciliationPanel()}
    ${tabBody}
    ${aiAdvisorPanel("finance")}
    <section class="grid-2">${panel("P&L управленческий", "Выручка, маржа, прибыль", pnlReport())}${panel("Кассовый прогноз", "Что будет с деньгами 30/60/90 дней", cashForecast())}</section>
    <section class="table-card">
      <div class="section-title"><div><h2>Бюджет план / факт</h2><p>Где можно усилить, где нужно ограничить расходы</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Статья</th><th>План</th><th>Факт</th><th>Отклонение</th><th>Доля</th><th>AI решение</th></tr></thead>
          <tbody>${budgetRows().map(row => `
            <tr>
              <td><strong>${row.name}</strong><br><span>${row.owner}</span></td>
              <td>${money.format(row.plan)}</td>
              <td>${money.format(row.fact)}</td>
              <td>${money.format(row.fact - row.plan)}</td>
              <td>${row.share}%</td>
              <td><span class="chip ${row.status}">${row.advice}</span></td>
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
    </section>
    <section class="grid-2">${panel("Лимиты бюджета", "Жёсткие границы расходов", budgetLimits())}${panel("Долги и счета", "Кто должен оплатить", receivablesList())}</section>
    <section class="grid-2">${panel("ДДС по категориям", "План-факт денег", financeBars())}${panel("Платёжный календарь", "Ближайшие обязательства", calendarList())}</section>
  `;
}

function financeModel() {
  const revenue = totalPaid();
  const marketingSpend = marketingTotals().spend;
  const referral = referralTotals();
  const payroll = Math.round(revenue * .09);
  const product = Math.round(revenue * .05);
  const fixedCosts = Math.round(revenue * .06);
  const services = Math.round(revenue * .025);
  const botTokens = botTokenSpend();
  const referralPayouts = referral.payout;
  const charity = Math.round(revenue * .20);
  const taxes = Math.round(revenue * .06);
  const reserves = taxes + charity;
  const expenses = marketingSpend + payroll + product + fixedCosts + services + botTokens + referralPayouts;
  const grossProfit = revenue - payroll - product;
  const netProfit = revenue - expenses - reserves;
  const freeCash = Math.max(0, netProfit);
  const receivables = Math.round(pipeline() * .42);
  const monthlyBurn = Math.max(1, Math.round((expenses + reserves) / 3));
  const runway = Math.round(freeCash / monthlyBurn * 10) / 10;
  return { revenue, marketingSpend, payroll, product, fixedCosts, services, botTokens, referralPayouts, charity, taxes, reserves, expenses, grossProfit, netProfit, freeCash, receivables, monthlyBurn, runway };
}

function financeReservePanel(model) {
  const defaultFloor = Math.max(100000, Math.round(model.monthlyBurn * 2 + model.reserves));
  const check = state.financeReserveCheck;
  const alert = check?.alert || {};
  const isRisk = alert.status === "open";
  const statusText = !check
    ? "Проверка не запускалась"
    : isRisk
      ? "Риск открыт"
      : "Резерв в норме";
  const advice = !check
    ? "Запусти проверку перед расходами, запуском рекламы или выплатами."
    : isRisk
      ? "Заморозить необязательные траты, собрать дебиторку и поставить CFO задачу на день."
      : "Можно планировать платежи по календарю, не трогая резерв.";
  const floor = check?.reserveFloor || defaultFloor;
  const paidCash = check?.paidCash ?? model.freeCash;
  return `<section class="panel">
    <div class="section-title">
      <div><h2>Контроль резерва кассы</h2><p>Одна кнопка создаёт или закрывает риск в центре уведомлений</p></div>
      <button class="button" data-finance-reserve-check="${defaultFloor}" type="button">Проверить резерв</button>
    </div>
    <div class="role-strip">
      <article><span>Статус</span><strong>${statusText}</strong><small>${escapeAttribute(advice)}</small></article>
      <article><span>Касса</span><strong>${money.format(paidCash)}</strong><small>оплаченные деньги</small></article>
      <article><span>Минимум</span><strong>${money.format(floor)}</strong><small>2 месяца burn + резервы</small></article>
      <article><span>Действие</span><strong>${isRisk ? "Стоп расходы" : "Работать по плану"}</strong><small>${escapeAttribute(alert.resolution || alert.action || "AI CFO держит контроль")}</small></article>
    </div>
  </section>`;
}

function financePaymentControlRows() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return state.payments
    .filter(payment => !payment_is_paid_frontend(payment))
    .map(payment => {
      const client = state.clients.find(item => Number(item.id) === Number(payment.clientId));
      const dueAt = String(payment.dueAt || client?.paymentDue || "").trim();
      const parsedDue = dueAt ? Date.parse(dueAt) : NaN;
      const isLate = payment.status === "overdue" || (Number.isFinite(parsedDue) && parsedDue < today.getTime());
      const isCheckout = payment.providerMode === "checkout";
      const hasProviderPaymentId = Boolean(payment.providerPaymentId || payment.providerId || payment.yookassaPaymentId);
      const hasLink = Boolean(payment.paymentUrl || client?.lastPaymentUrl);
      const clientLooksPaid = Boolean(client && (Number(client.paid || 0) > 0 || client.stage === "Оплачен" || client.status === "Оплатил"));
      let risk = "ok";
      let riskType = "open_follow_up";
      let nextAction = "дожать клиента по ссылке";
      let proof = "клиент получил ссылку, ждём webhook/оплату";
      if (clientLooksPaid) {
        risk = "danger";
        riskType = "paid_client_open_payment";
        nextAction = "сверить payment row и закрыть открытый счёт";
        proof = "client paid/stage согласован с paid payment и paid event";
      } else if (isLate) {
        risk = "danger";
        riskType = "overdue";
        nextAction = "эскалировать продажам и обновить срок оплаты";
        proof = "следующий контакт и новый срок записаны в CRM";
      } else if (isCheckout && !hasProviderPaymentId) {
        risk = "danger";
        riskType = "checkout_without_provider_id";
        nextAction = "перевыставить checkout или связать provider payment id";
        proof = "YooKassa checkout имеет providerPaymentId до sync";
      } else if (!hasLink) {
        risk = "danger";
        riskType = "open_without_link";
        nextAction = "выставить или обновить счёт";
        proof = "open payment имеет payment link";
      } else if (isCheckout) {
        risk = "warning";
        riskType = "checkout_status_sync";
        nextAction = "проверить статус в YooKassa";
        proof = "после проверки YooKassa статус должен обновиться в CRM";
      } else if (hasLink) {
        risk = "warning";
      }
      return {
        payment,
        client,
        title: client?.name || payment.client || "Клиент",
        amount: Number(payment.amount || client?.paid || 0),
        dueAt: dueAt || "срок не задан",
        risk,
        riskType,
        isCheckout,
        hasProviderPaymentId,
        hasLink,
        clientLooksPaid,
        nextAction,
        proof,
        status: isLate ? "просрочено" : payment.status || "ожидается",
      };
    })
    .sort((a, b) => {
      const riskWeight = {
        paid_client_open_payment: 0,
        checkout_without_provider_id: 1,
        open_without_link: 2,
        overdue: 3,
        checkout_status_sync: 4,
        open_follow_up: 5,
      };
      return (riskWeight[a.riskType] ?? 9) - (riskWeight[b.riskType] ?? 9)
        || String(a.dueAt).localeCompare(String(b.dueAt), "ru")
        || b.amount - a.amount
        || a.title.localeCompare(b.title, "ru");
    });
}

function financePaymentControlSummary(rows = financePaymentControlRows()) {
  const total = rows.length;
  const late = rows.filter(row => row.risk === "danger").length;
  const checkout = rows.filter(row => row.isCheckout).length;
  const missingLink = rows.filter(row => !row.hasLink).length;
  const paidConflict = rows.filter(row => row.riskType === "paid_client_open_payment").length;
  const checkoutMissingProvider = rows.filter(row => row.riskType === "checkout_without_provider_id").length;
  if (!total) return "нет открытых счетов";
  return `${total} открыто · ${late} красных · ${checkout} YooKassa · ${missingLink} без ссылки · ${paidConflict} paid/client конфликт · ${checkoutMissingProvider} checkout без provider id`;
}

function financePaymentControlStatusLine() {
  if (!state.financePaymentControlCopyStatus) return "";
  return `<small class="task-result muted">Последний контроль оплат: ${escapeAttribute(financePaymentControlSummary(state.financePaymentControlCopyStatus))}</small>`;
}

function financePaymentTaskKey(row) {
  return `finance-payment-${row.client?.id || "no-client"}-${row.riskType}-${row.payment.invoiceId || row.payment.id || "open"}`;
}

function financePaymentTaskRows(rows = financePaymentControlRows()) {
  const actionable = rows.filter(row => row.riskType !== "open_follow_up");
  return actionable
    .map(row => {
      const autoKey = financePaymentTaskKey(row);
      const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
      let title = "Проверить открытую оплату";
      let assignee = row.client?.curator || "Продажи";
      let due = row.risk === "danger" ? "Сегодня" : "Завтра";
      if (row.riskType === "paid_client_open_payment") {
        title = "Закрыть paid/open конфликт";
        assignee = "Финансы";
      } else if (row.riskType === "overdue") {
        title = "Дожать просроченную оплату";
      } else if (row.riskType === "open_without_link") {
        title = "Восстановить payment link";
      } else if (row.riskType === "checkout_without_provider_id") {
        title = "Связать YooKassa checkout";
        assignee = "Собственник";
      } else if (row.riskType === "checkout_status_sync") {
        title = "Проверить YooKassa checkout";
        assignee = "Собственник";
        due = "Сегодня";
      }
      return {
        ...row,
        autoKey,
        existing,
        title,
        assignee,
        due,
        priority: row.risk === "danger" ? "high" : "normal",
        ownerAction: row.nextAction,
      };
    })
    .slice(0, 8);
}

function financePaymentTaskSummary(rows = state.financePaymentTaskStatus || financePaymentTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const danger = rows.filter(row => row.risk === "danger").length;
  return `${created} создано · ${skipped} уже были · ${danger} красных оплат`;
}

function financePaymentTaskStatusLine() {
  if (!state.financePaymentTaskStatus) return "";
  return `<small class="task-result muted">Последние finance tasks: ${escapeAttribute(financePaymentTaskSummary(state.financePaymentTaskStatus))}</small>`;
}

function financePaymentControlPanel() {
  const rows = financePaymentControlRows();
  const taskRows = financePaymentTaskRows(rows);
  if (!rows.length) {
    return `<section class="panel">
      <div class="section-title"><div><h2>Контроль оплат owner</h2><p>Открытых счетов для дожима сейчас нет</p></div></div>
      <div class="empty-state"><strong>Дебиторка закрыта</strong><span>Новые действия появятся после создания pending-счёта или YooKassa checkout.</span></div>
    </section>`;
  }
  return `<section class="panel">
    <div class="section-title">
      <div><h2>Контроль оплат owner</h2><p>Кого дожать, какой счёт проверить и где нужна YooKassa-сверка</p></div>
      <div class="button-row">
        <button class="button button-secondary" data-copy-finance-payment-control type="button">Скопировать контроль оплат</button>
        ${taskRows.length ? `<button class="button" data-create-finance-payment-tasks type="button">Создать finance tasks</button>` : ""}
      </div>
    </div>
    <div class="role-strip">
      <article><span>Открыто</span><strong>${short.format(rows.length)}</strong><small>pending/overdue счета</small></article>
      <article><span>Красные</span><strong>${short.format(rows.filter(row => row.risk === "danger").length)}</strong><small>сначала закрыть руками</small></article>
      <article><span>Paid конфликт</span><strong>${short.format(rows.filter(row => row.riskType === "paid_client_open_payment").length)}</strong><small>client paid, payment открыт</small></article>
      <article><span>Checkout без ID</span><strong>${short.format(rows.filter(row => row.riskType === "checkout_without_provider_id").length)}</strong><small>YooKassa sync не сработает</small></article>
    </div>
    ${financePaymentControlStatusLine()}
    ${financePaymentTaskStatusLine()}
    <div class="activity-list">
      ${rows.slice(0, 8).map(row => `
        <div class="activity-row action-row ${row.risk}" data-client="${row.client?.id || ""}" role="button" tabindex="0">
          <strong>${escapeAttribute(row.title)}</strong>
          <span>${money.format(row.amount)} · ${escapeAttribute(row.status)} · ${escapeAttribute(row.riskType)}</span>
          <small>${escapeAttribute(row.dueAt)} · ${escapeAttribute(row.nextAction)} · proof: ${escapeAttribute(row.proof)}</small>
          ${row.client ? `<button class="button button-secondary" data-open-invoice="${row.client.id}" type="button">Счёт</button>` : ""}
          ${row.client && row.isCheckout ? `<button class="button" data-sync-payment="${row.client.id}" data-invoice="${escapeAttribute(row.payment.invoiceId || "")}" type="button">Проверить YooKassa</button>` : ""}
        </div>
      `).join("")}
    </div>
  </section>`;
}

function financePaymentControlText() {
  const rows = financePaymentControlRows();
  const lines = [
    "IQ Barakah CRM · контроль оплат owner",
    financePaymentControlSummary(rows),
    "Источник: CRM payments + Client 360. Секреты, платёжные ключи и приватные данные не копируются.",
    "",
  ];
  if (!rows.length) {
    lines.push("Открытых счетов для дожима сейчас нет.");
    return lines.join("\n");
  }
  rows.slice(0, 20).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.title}`);
    lines.push(`   Риск: ${row.riskType} · сумма: ${money.format(row.amount)} · статус: ${row.status} · срок: ${row.dueAt}`);
    lines.push(`   Действие owner/sales: ${row.nextAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  if (rows.length > 20) lines.push(`...ещё ${rows.length - 20} открытых счетов в CRM`);
  return lines.join("\n");
}

function financeReconciliationRows() {
  const paidPayments = state.payments.filter(payment_is_paid_frontend);
  const openPayments = state.payments.filter(payment => !payment_is_paid_frontend(payment));
  const paidEvents = state.marketingEvents.filter(marketingEventIsPaid);
  const invoiceEvents = state.marketingEvents.filter(event => marketingEventType(event) === "invoice.created");
  const paidByClient = new Map();
  paidPayments.forEach(payment => {
    const key = String(payment.clientId || "");
    paidByClient.set(key, (paidByClient.get(key) || 0) + Number(payment.amount || 0));
  });
  const paidEventsByClient = new Map();
  paidEvents.forEach(event => {
    const key = String(event.clientId || event.client || "");
    paidEventsByClient.set(key, (paidEventsByClient.get(key) || 0) + Number(marketingEventValue(event) || 0));
  });
  const invoiceEventsByClient = new Set(invoiceEvents.map(event => String(event.clientId || event.client || "")));
  const rows = [];

  paidPayments.forEach(payment => {
    const key = String(payment.clientId || "");
    const client = state.clients.find(item => String(item.id) === key);
    if (!paidEventsByClient.has(key)) {
      rows.push({
        risk: "payment_without_event",
        status: "warning",
        title: client?.name || payment.client || "Клиент",
        amount: Number(payment.amount || 0),
        source: "CRM payment",
        action: "Сверить, что payment.paid/payment.succeeded записан в маркетинг и отчёт продаж",
        proof: "paid payment имеет связанный paid-event в CRM",
      });
    }
  });

  paidEvents.forEach(event => {
    const key = String(event.clientId || event.client || "");
    const client = state.clients.find(item => String(item.id) === key);
    if (!paidByClient.has(key)) {
      rows.push({
        risk: "event_without_payment",
        status: "danger",
        title: client?.name || event.clientName || "Клиент не найден",
        amount: Number(marketingEventValue(event) || 0),
        source: marketingEventType(event),
        action: "Найти или создать CRM payment перед финансовым отчётом",
        proof: "paid-event имеет payment row в CRM",
      });
    }
  });

  openPayments.forEach(payment => {
    const key = String(payment.clientId || "");
    const client = state.clients.find(item => String(item.id) === key);
    const hasLink = Boolean(payment.paymentUrl || client?.lastPaymentUrl);
    const hasInvoiceEvent = invoiceEventsByClient.has(key);
    if (!hasLink || !hasInvoiceEvent) {
      rows.push({
        risk: !hasLink ? "open_without_link" : "open_without_invoice_event",
        status: !hasLink ? "danger" : "warning",
        title: client?.name || payment.client || "Клиент",
        amount: Number(payment.amount || 0),
        source: payment.providerMode === "checkout" ? "YooKassa checkout" : "CRM invoice",
        action: !hasLink ? "Выставить или переотправить ссылку оплаты" : "Проверить, что invoice.created попал в marketingEvents",
        proof: !hasLink ? "open payment имеет payment link" : "invoice.created записан в CRM",
      });
    }
  });

  const rank = {
    event_without_payment: 0,
    open_without_link: 1,
    payment_without_event: 2,
    open_without_invoice_event: 3,
  };
  return rows
    .sort((a, b) => (rank[a.risk] ?? 9) - (rank[b.risk] ?? 9) || b.amount - a.amount || a.title.localeCompare(b.title, "ru"))
    .slice(0, 12);
}

function financeReconciliationSummary(rows = financeReconciliationRows()) {
  const missingPayments = rows.filter(row => row.risk === "event_without_payment").length;
  const missingLinks = rows.filter(row => row.risk === "open_without_link").length;
  const missingPaidEvents = rows.filter(row => row.risk === "payment_without_event").length;
  const missingInvoiceEvents = rows.filter(row => row.risk === "open_without_invoice_event").length;
  if (!rows.length) return "расхождений не найдено";
  return `${rows.length} расхождений · ${missingPayments} paid без payment · ${missingLinks} без ссылки · ${missingPaidEvents} paid без event · ${missingInvoiceEvents} invoice без event`;
}

function financeReconciliationStatusLine() {
  if (!state.financeReconciliationCopyStatus) return "";
  return `<small class="task-result muted">Последняя сверка оплат: ${escapeAttribute(financeReconciliationSummary(state.financeReconciliationCopyStatus))}</small>`;
}

function financeReconciliationPanel() {
  const rows = financeReconciliationRows();
  const summary = financeReconciliationSummary(rows);
  return `<section class="panel">
    <div class="section-title">
      <div><h2>Сверка оплат owner</h2><p>Payment rows, invoice events и paid events перед отчётом денег</p></div>
      <button class="button button-secondary" data-copy-finance-reconciliation type="button">Скопировать сверку оплат</button>
    </div>
    <div class="role-strip">
      <article><span>Расхождения</span><strong>${short.format(rows.length)}</strong><small>${escapeAttribute(summary)}</small></article>
      <article><span>Paid без payment</span><strong>${short.format(rows.filter(row => row.risk === "event_without_payment").length)}</strong><small>нужна строка payment</small></article>
      <article><span>Без ссылки</span><strong>${short.format(rows.filter(row => row.risk === "open_without_link").length)}</strong><small>нужен invoice/link</small></article>
      <article><span>Без события</span><strong>${short.format(rows.filter(row => row.risk === "payment_without_event" || row.risk === "open_without_invoice_event").length)}</strong><small>нужен audit/marketing event</small></article>
    </div>
    ${financeReconciliationStatusLine()}
    ${rows.length ? `<div class="activity-list">
      ${rows.map(row => `
        <div class="activity-row action-row ${row.status}">
          <strong>${escapeAttribute(row.title)}</strong>
          <span>${money.format(row.amount)} · ${escapeAttribute(row.source)}</span>
          <small>${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)}</small>
        </div>
      `).join("")}
    </div>` : `<div class="empty-state"><strong>Сверка чистая</strong><span>Payment, invoice и paid события не показывают явных расхождений.</span></div>`}
  </section>`;
}

function financeReconciliationText() {
  const rows = financeReconciliationRows();
  const lines = [
    "IQ Barakah CRM · сверка оплат owner",
    financeReconciliationSummary(rows),
    "Источник: CRM payments + marketingEvents. Платёжные ссылки, provider payloads, ключи и приватные данные не копируются.",
    "",
  ];
  if (!rows.length) {
    lines.push("Явных расхождений между payments, invoice.created и paid events не найдено.");
    return lines.join("\n");
  }
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.title}`);
    lines.push(`   Риск: ${row.risk} · сумма: ${money.format(row.amount)} · источник: ${row.source}`);
    lines.push(`   Действие owner/finance: ${row.action}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  return lines.join("\n");
}

function financeMoneyFocusRows(model = financeModel()) {
  const paymentRows = financePaymentControlRows();
  const reconciliationRows = financeReconciliationRows();
  const overBudgetRows = budgetRows().filter(row => row.status === "danger" || row.status === "warning");
  const rows = [];
  const reserveFloor = Math.max(100000, Math.round(model.monthlyBurn * 2 + model.reserves));
  const reserveGap = reserveFloor - model.freeCash;
  const redPayments = paymentRows.filter(row => row.risk === "danger");
  const checkoutSync = paymentRows.filter(row => row.riskType === "checkout_status_sync" || row.riskType === "checkout_without_provider_id");
  const missingLinks = paymentRows.filter(row => row.riskType === "open_without_link");
  const paidConflicts = paymentRows.filter(row => row.riskType === "paid_client_open_payment");
  const hardReconciliation = reconciliationRows.filter(row => row.status === "danger");

  if (reserveGap > 0) {
    rows.push({
      risk: "danger",
      area: "cash_reserve_gap",
      title: "Кассовый резерв ниже пола",
      amount: reserveGap,
      metric: `${money.format(model.freeCash)} свободно · floor ${money.format(reserveFloor)}`,
      owner: "Owner/CFO",
      action: "заморозить необязательные расходы до закрытия дебиторки",
      proof: "после оплат свободная касса >= reserve floor",
      source: "financeModel + reserve floor",
    });
  }
  if (paidConflicts.length) {
    rows.push({
      risk: "danger",
      area: "paid_client_open_payment",
      title: "Paid-клиенты с открытым счётом",
      amount: paidConflicts.reduce((sum, row) => sum + row.amount, 0),
      metric: `${paidConflicts.length} конфликтов`,
      owner: "Finance/Sales",
      action: "закрыть payment row или вернуть клиента в корректный статус",
      proof: "client stage, paid payment и paid event согласованы",
      source: "Контроль оплат owner",
    });
  }
  if (redPayments.length) {
    rows.push({
      risk: "danger",
      area: "red_payment_queue",
      title: "Красная очередь оплат",
      amount: redPayments.reduce((sum, row) => sum + row.amount, 0),
      metric: `${redPayments.length} красных счетов`,
      owner: "Sales/CFO",
      action: "сегодня закрыть первый красный счёт или поставить новый срок",
      proof: "next contact, payment status или новый срок записан в CRM",
      source: "Контроль оплат owner",
    });
  }
  if (missingLinks.length) {
    rows.push({
      risk: "danger",
      area: "open_without_link",
      title: "Открытые оплаты без ссылки",
      amount: missingLinks.reduce((sum, row) => sum + row.amount, 0),
      metric: `${missingLinks.length} без payment link`,
      owner: "Sales",
      action: "выставить или переотправить счёт до дожима клиента",
      proof: "каждый open payment имеет payment link",
      source: "Контроль оплат owner",
    });
  }
  if (hardReconciliation.length) {
    rows.push({
      risk: "danger",
      area: "reconciliation_gap",
      title: "Расхождения перед отчётом денег",
      amount: hardReconciliation.reduce((sum, row) => sum + row.amount, 0),
      metric: `${hardReconciliation.length} красных расхождений`,
      owner: "Finance",
      action: "не выпускать финансовый отчёт, пока paid/payment/invoice не сходятся",
      proof: "Сверка оплат owner показывает ноль красных расхождений",
      source: "Сверка оплат owner",
    });
  }
  if (checkoutSync.length) {
    rows.push({
      risk: "warning",
      area: "yookassa_sync_focus",
      title: "YooKassa требует статус-сверки",
      amount: checkoutSync.reduce((sum, row) => sum + row.amount, 0),
      metric: `${checkoutSync.length} checkout-счетов`,
      owner: "Owner/Finance",
      action: "запустить безопасную owner-сверку только с явным намерением",
      proof: "статус checkout обновлён без вывода provider payloads или ключей",
      source: "Контроль оплат owner + sync-yookassa",
    });
  }
  if (overBudgetRows.length) {
    rows.push({
      risk: overBudgetRows.some(row => row.status === "danger") ? "danger" : "warning",
      area: "budget_overspend",
      title: "Бюджет вышел за план",
      amount: overBudgetRows.reduce((sum, row) => sum + Math.max(0, row.fact - row.plan), 0),
      metric: `${overBudgetRows.length} статей`,
      owner: "Owner/CFO",
      action: "заморозить перерасход до proof по оплатам и каналам",
      proof: "каждая статья имеет owner-решение: freeze, keep или scale",
      source: "Бюджет план / факт",
    });
  }
  if (!rows.length) {
    rows.push({
      risk: "done",
      area: "money_clear",
      title: "Денежный фокус чистый",
      amount: model.freeCash,
      metric: `${money.format(model.freeCash)} свободно`,
      owner: "Owner",
      action: "работать по плану и не открывать лишние финансовые проверки",
      proof: "резерв, payment control и сверка оплат без красных зон",
      source: "Финансы",
    });
  }
  const rank = { cash_reserve_gap: 0, paid_client_open_payment: 1, red_payment_queue: 2, open_without_link: 3, reconciliation_gap: 4, yookassa_sync_focus: 5, budget_overspend: 6, money_clear: 9 };
  return rows.sort((a, b) => (rank[a.area] ?? 8) - (rank[b.area] ?? 8) || b.amount - a.amount);
}

function financeMoneyFocusSummary(rows = financeMoneyFocusRows()) {
  const hot = rows.filter(row => row.risk === "danger").length;
  const watch = rows.filter(row => row.risk === "warning").length;
  const amount = rows.filter(row => row.risk !== "done").reduce((sum, row) => sum + Number(row.amount || 0), 0);
  if (rows.length === 1 && rows[0].area === "money_clear") return `денежный фокус чистый · ${rows[0].metric}`;
  return `${hot} красных · ${watch} на контроле · ${money.format(amount)} в фокусе`;
}

function financeMoneyFocusStatusLine() {
  if (!state.financeMoneyFocusCopyStatus) return "";
  return `<small class="task-result muted">Последний денежный фокус: ${escapeAttribute(financeMoneyFocusSummary(state.financeMoneyFocusCopyStatus))}</small>`;
}

function financeMoneyFocusPanel(model = financeModel()) {
  const rows = financeMoneyFocusRows(model);
  return `<section class="panel finance-money-focus">
    <div class="section-title">
      <div><h2>Денежный фокус owner</h2><p>Что закрыть первым по кассе, оплатам, YooKassa и бюджету сегодня</p></div>
      <button class="button button-secondary" data-copy-finance-money-focus type="button">Скопировать денежный фокус</button>
    </div>
    <div class="role-strip">
      <article><span>Красные</span><strong>${short.format(rows.filter(row => row.risk === "danger").length)}</strong><small>закрыть сегодня</small></article>
      <article><span>Контроль</span><strong>${short.format(rows.filter(row => row.risk === "warning").length)}</strong><small>не масштабировать без proof</small></article>
      <article><span>Сумма</span><strong>${money.format(rows.filter(row => row.risk !== "done").reduce((sum, row) => sum + Number(row.amount || 0), 0))}</strong><small>в денежном фокусе</small></article>
      <article><span>Первое действие</span><strong>${escapeAttribute(rows[0]?.owner || "Owner")}</strong><small>${escapeAttribute(rows[0]?.action || "держать план")}</small></article>
    </div>
    ${financeMoneyFocusStatusLine()}
    <div class="activity-list">
      ${rows.slice(0, 7).map(row => `
        <div class="activity-row action-row ${row.risk}">
          <strong>${escapeAttribute(row.title)}</strong>
          <span>${escapeAttribute(row.owner)} · ${escapeAttribute(row.area)} · ${escapeAttribute(row.metric)}</span>
          <small>${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)} · source: ${escapeAttribute(row.source)}</small>
        </div>
      `).join("")}
    </div>
    <small class="muted">Платёжные ссылки, provider payloads, ключи, токены, owner cookies и приватные данные не копируются.</small>
  </section>`;
}

function financeMoneyFocusText() {
  const rows = financeMoneyFocusRows();
  const lines = [
    "IQ Barakah CRM · денежный фокус owner",
    financeMoneyFocusSummary(rows),
    "Источник: financeModel + Контроль оплат owner + Сверка оплат owner + Бюджет план/факт. Платёжные ссылки, provider payloads, ключи, токены, owner cookies и приватные данные не копируются.",
    "",
  ];
  rows.slice(0, 12).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.title} · ${row.owner}`);
    lines.push(`   Риск: ${row.area} · сумма: ${money.format(row.amount || 0)} · метрика: ${row.metric}`);
    lines.push(`   Действие owner/finance: ${row.action}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  return lines.join("\n");
}

function financeTabs() {
  const tabs = [
    ["overview", "Обзор"],
    ["taxes", "Налоги"],
    ["payroll", "ФОТ"],
    ["tokens", "Токены бота"],
    ["referrals", "Рефералки"],
    ["charity", "Благотворительность"],
  ];
  return `<section class="tab-strip">${tabs.map(([id, label]) => `<button class="${state.financeTab === id ? "active" : ""}" data-finance-tab="${id}" type="button">${label}</button>`).join("")}</section>`;
}

function financeTabContent(tab) {
  const model = financeModel();
  const rows = {
    overview: [
      ["Налоги", model.taxes, "6% резервировать сразу после оплаты"],
      ["ФОТ", model.payroll, "кураторы, продажи, методология"],
      ["Токены бота", model.botTokens, "прогноз Sonnet 4.6 по участникам"],
      ["Рефералки", model.referralPayouts, "выплаты за приведённых учеников"],
      ["Благотворительность", model.charity, "20% садака/фонд с оплат"],
    ],
    taxes: [
      ["Налоговый резерв", model.taxes, "не использовать на операционные расходы"],
      ["Проверка месяца", Math.round(model.taxes * .08), "подготовка закрывающих документов"],
      ["Буфер риска", Math.round(model.taxes * .12), "на случай возвратов и комиссий"],
    ],
    payroll: [
      ["Кураторы", Math.round(model.payroll * .55), "привязать к удержанию и прогрессу"],
      ["Продажи", Math.round(model.payroll * .25), "привязать к оплатам и скорости ответа"],
      ["Методология", Math.round(model.payroll * .20), "привязать к завершению шагов"],
    ],
    tokens: [
      ["Нормальная активность", model.botTokens, "100 участников ≈ $1–3/мес, расчёт по $3"],
      ["Минимум", botTokenSpend("min"), "1–2 диалога на человека, около $1 на 100 участников"],
      ["Максимум", botTokenSpend("max"), "активный Джарвас, около $3–5 на 100 участников"],
      ["Цена Sonnet 4.6", 0, "$3 input / $15 output за 1M токенов"],
    ],
    referrals: [
      ["Реферальные выплаты", model.referralPayouts, "10% от оплат приглашённых"],
      ["Садака от рефералов", referralTotals().charity, "20% от оплат приглашённых"],
      ["Проверка начислений", Math.round(model.referralPayouts * .03), "ручная сверка перед выплатой"],
    ],
    charity: [
      ["Садака/фонд", model.charity, "20% от общей выручки"],
      ["Садака от рефералов", referralTotals().charity, "20% от оплат приглашённых"],
      ["Благие проекты", Math.round(model.charity * .35), "образование, помощь, медицина"],
    ],
  }[tab] || [];
  return panel(`Финансы: ${financeTabLabel(tab)}`, "Суммы, лимиты и управленческое решение", `<div class="bars">${rows.map(([name, amount, text]) => `<div class="bar-row"><strong>${name}</strong><span>${money.format(amount)}</span><small>${text}</small><i style="--pct:${Math.max(6, amount / Math.max(model.revenue, 1) * 100)}%"></i></div>`).join("")}</div>`);
}

function financeTabLabel(tab) {
  const map = { overview: "обзор", taxes: "налоги", payroll: "ФОТ", tokens: "токены бота", referrals: "рефералки", charity: "благотворительность" };
  return map[tab] || "обзор";
}

function pnlReport() {
  const model = financeModel();
  const rows = [
    ["Выручка", model.revenue, 100],
    ["Валовая прибыль", model.grossProfit, model.grossProfit / model.revenue * 100],
    ["Маркетинг", model.marketingSpend, model.marketingSpend / model.revenue * 100],
    ["Команда и продукт", model.payroll + model.product, (model.payroll + model.product) / model.revenue * 100],
    ["Операционные расходы", model.fixedCosts + model.services, (model.fixedCosts + model.services) / model.revenue * 100],
    ["Резервы", model.reserves, model.reserves / model.revenue * 100],
    ["Чистый остаток", model.netProfit, Math.max(4, model.netProfit / model.revenue * 100)],
  ];
  return `<div class="bars">${rows.map(([name, amount, pct]) => `
    <div class="bar-row"><strong>${name}</strong><span>${money.format(amount)} · ${Math.round(pct)}%</span><i style="--pct:${Math.max(5, Math.min(100, pct))}%"></i></div>
  `).join("")}</div>`;
}

function cashForecast() {
  const model = financeModel();
  const forecast = [
    ["30 дней", model.freeCash + Math.round(model.receivables * .35) - Math.round(model.monthlyBurn * .95), "можно платить только плановые расходы"],
    ["60 дней", model.freeCash + Math.round(model.receivables * .62) - Math.round(model.monthlyBurn * 1.9), "масштабировать рекламу после сверки ROMI"],
    ["90 дней", model.freeCash + Math.round(model.receivables * .82) - Math.round(model.monthlyBurn * 2.85), "создать резерв на 2 месяца работы"],
  ];
  return `<div class="activity-list">${forecast.map(([period, amount, advice]) => `
    <div class="activity-row"><strong>${period}</strong><span>${money.format(amount)}</span><small>${advice}</small></div>
  `).join("")}</div>`;
}

function budgetRows() {
  const model = financeModel();
  const rows = [
    ["Маркетинг", Math.round(model.revenue * .10), model.marketingSpend, "CMO"],
    ["Кураторы", Math.round(model.revenue * .09), model.payroll, "COO"],
    ["Методология", Math.round(model.revenue * .06), model.product, "Методолог"],
    ["Сервисы и CRM", Math.round(model.revenue * .025), model.services, "Операции"],
    ["Токены бота", botTokenSpend("max"), model.botTokens, "AI Ops"],
    ["Рефералки", Math.round(model.revenue * .04), model.referralPayouts, "Продажи"],
    ["Фикс. расходы", Math.round(model.revenue * .06), model.fixedCosts, "CFO"],
    ["Налоговый резерв", Math.round(model.revenue * .06), model.taxes, "CFO"],
    ["Садака/фонд", Math.round(model.revenue * .20), model.charity, "Собственник"],
  ];
  return rows.map(([name, plan, fact, owner]) => {
    const deviation = fact - plan;
    const share = Math.round(fact / Math.max(model.revenue, 1) * 100);
    const status = deviation > plan * .12 ? "danger" : deviation > 0 ? "warning" : "done";
    const advice = status === "danger" ? "заморозить лишнее" : status === "warning" ? "сверить эффект" : "в плане";
    return { name, plan, fact, owner, share, status, advice };
  });
}

function budgetLimits() {
  const model = financeModel();
  return `<div class="bars">${state.budgets.map(row => {
    const limitPct = row.category === "Садака/фонд" ? Math.max(Number(row.limitPct || 0), 20) : Number(row.limitPct || 0);
    const hardLimitPct = row.category === "Садака/фонд" ? Math.max(Number(row.hardLimitPct || 0), 20) : Number(row.hardLimitPct || row.limitPct || 0);
    const plan = Math.round(model.revenue * limitPct / 100);
    const hard = Math.round(model.revenue * hardLimitPct / 100);
    const fact = budgetRows().find(item => item.name === row.category)?.fact || plan;
    const pct = Math.round(fact / Math.max(hard, 1) * 100);
    return `<div class="bar-row"><strong>${row.category}</strong><span>${money.format(fact)} / ${money.format(hard)} · ${row.owner}</span><i style="--pct:${Math.max(5, Math.min(100, pct))}%"></i></div>`;
  }).join("")}</div>`;
}

function receivablesList() {
  const payments = state.payments.filter(payment => payment.status !== "paid").slice(0, 7);
  const canInvoice = ["owner", "sales"].includes(state.role);
  return `<div class="activity-list">${payments.map(payment => {
    const client = state.clients.find(item => item.id === payment.clientId);
    return `<div class="activity-row action-row" data-client="${client?.id || ""}" role="button" tabindex="0"><strong>${client?.name || "Клиент"}</strong><span>${money.format(payment.amount)}</span><small>${payment.status === "overdue" ? "просрочено" : "ожидается"} · ${payment.dueAt} · ${payment.provider}</small>${canInvoice && client ? `<button class="button button-secondary" data-open-invoice="${client.id}" type="button">Счёт</button>` : ""}</div>`;
  }).join("")}</div>`;
}

function aiAdvisorPanel(context) {
  const titles = {
    owner: ["AI-ассистент собственника", "Что делать сейчас по деньгам, клиентам и команде"],
    finance: ["AI CFO", "Рекомендации по фин. отчёту и бюджету"],
    marketing: ["AI CMO", "Куда лить рекламу и где исправлять воронку"],
  };
  const [title, subtitle] = titles[context] || titles.owner;
  return `<section class="panel ai-panel">
    <div class="section-title"><div><h2>${title}</h2><p>${subtitle}</p></div><span class="ai-pill">встроенный ИИ</span></div>
    <div class="ai-grid">${aiRecommendations(context).map(item => `
      <article class="ai-card">
        <span>${item.tag}</span>
        <strong>${item.title}</strong>
        <p>${item.text}</p>
        <button class="button button-secondary ai-action-btn" data-ai-action="${item.action || "create_task"}" data-client="${item.clientId || ""}" type="button">${item.button || "Создать действие"}</button>
      </article>
    `).join("")}</div>
  </section>`;
}

function jarvasHeroStats() {
  const aiCreatedTasks = aiTasks();
  const openAiTasks = aiCreatedTasks.filter(task => task.status !== "done");
  const aiAudit = jarvasAuditRows();
  const noResult = aiCreatedTasks.filter(task => aiTaskFollowUpStatus(task) === "no_result");
  return [
    ["AI-задачи", aiCreatedTasks.length],
    ["Открыто", openAiTasks.length],
    ["Без результата", noResult.length],
    ["AI-аудит", aiAudit.length],
  ];
}

function jarvasContent() {
  return `
    ${jarvasSourcePanel()}
    <section class="grid-2">
      ${jarvasActionPanel()}
      ${jarvasTaskControlPanel()}
    </section>
    ${aiAdvisorPanel("owner")}
    ${panel("Журнал Джарваса", "Последние AI-действия и созданные задачи", jarvasAuditPanel())}
  `;
}

function jarvasSourcePanel() {
  const sources = [
    ["Клиенты", state.clients.length, "статусы, программа, куратор, риск"],
    ["Задачи", state.tasks.length, "владелец, срок, статус, результат"],
    ["Оплаты", state.payments.length, "счета, YooKassa, дебиторка"],
    ["Маркетинг", state.marketingEvents.length, "UTM, сайт, бот, Яндекс"],
    ["Уведомления", state.alerts.length, "SLA, эскалации, риски"],
    ["Аудит", state.audit.length, "кто создал действие и почему"],
  ];
  return `<section class="panel">
    <div class="section-title"><div><h2>Откуда Джарвас берёт данные</h2><p>AI читает только CRM-состояние и создаёт проверяемые действия</p></div><span class="ai-pill">контроль источников</span></div>
    <div class="role-strip jarvas-source-strip">
      ${sources.map(([label, value, detail]) => `<article><span>${label}</span><strong>${short.format(value)}</strong><small>${detail}</small></article>`).join("")}
    </div>
  </section>`;
}

function jarvasActionPanel() {
  const actions = [
    ["daily_focus", "Фокус дня", "Собрать деньги, риски и задачи в один следующий шаг"],
    ["clean_tasks", "Проверить задачи", "Найти поручения без результата или владельца"],
    ["audit_marketing", "Сверить маркетинг", "Проверить путь от клика до оплаты"],
    ["connect_events", "Проверить события", "Убедиться, что сайт, бот и оплаты пишут в CRM"],
  ];
  return panel("Быстрые рычаги", "Создать действие через существующий AI endpoint", `
    <div class="activity-list">
      ${actions.map(([action, title, detail]) => `
        <div class="activity-row action-row">
          <strong>${title}</strong>
          <span>${detail}</span>
          <button class="button button-secondary ai-action-btn" data-ai-action="${action}" type="button">Создать</button>
        </div>
      `).join("")}
    </div>
  `);
}

function jarvasTaskControlPanel() {
  const visibleTasks = jarvasVisibleAiTasks();
  const sourceOptions = jarvasSourceOptions();
  if (!aiTasks().length) {
    return panel("AI-задачи", "Что Джарвас уже поставил", `
      <div class="empty-state"><strong>AI-задач пока нет</strong><span>Нажми один из быстрых рычагов, чтобы создать первое проверяемое действие.</span></div>
    `);
  }
  if (!visibleTasks.length) {
    return panel("AI-задачи", "Что Джарвас уже поставил", `
      <div class="task-board-controls">
        <label>Экран-источник
          <select data-jarvas-source-filter>
            ${sourceOptions.map(([value, label]) => `<option value="${value}" ${state.jarvasSourceFilter === value ? "selected" : ""}>${label}</option>`).join("")}
          </select>
        </label>
      </div>
      <div class="tab-strip">
        ${["all", "no_result", "follow_up", "done"].map(value => `
          <button class="${state.jarvasFollowUpFilter === value ? "active" : ""}" data-jarvas-followup-filter="${value}" type="button">${aiTaskFollowUpLabel(value)}</button>
        `).join("")}
      </div>
      <div class="empty-state task-empty-state"><strong>По текущему AI-срезу задач нет</strong><span>Сбрось follow-up фильтр или выбери другой экран-источник.</span></div>
    `);
  }
  return panel("AI-задачи", "Что Джарвас уже поставил", `
    <div class="task-board-controls">
      <label>Экран-источник
        <select data-jarvas-source-filter>
          ${sourceOptions.map(([value, label]) => `<option value="${value}" ${state.jarvasSourceFilter === value ? "selected" : ""}>${label}</option>`).join("")}
        </select>
      </label>
    </div>
    <div class="tab-strip">
      ${["all", "no_result", "follow_up", "done"].map(value => `
        <button class="${state.jarvasFollowUpFilter === value ? "active" : ""}" data-jarvas-followup-filter="${value}" type="button">${aiTaskFollowUpLabel(value)}</button>
      `).join("")}
    </div>
    <div class="task-active-filter-bar">
      <div>
        <span>Текущий AI follow-up</span>
        <strong>${aiTaskFollowUpLabel(state.jarvasFollowUpFilter)}</strong>
        <small>показано ${visibleTasks.length} из ${aiTasks().length} AI-задач</small>
      </div>
      <div class="task-active-filter-chips">
        <span><b>Экран:</b> ${sourceOptions.find(([value]) => value === state.jarvasSourceFilter)?.[1] || "Все экраны"}</span>
        <span><b>Типы:</b> ${short.format(new Set(visibleTasks.map(task => aiTaskActionType(task))).size)}</span>
      </div>
    </div>
    <div class="copy-strip">
      <strong>${jarvasFollowUpSummary(visibleTasks)}</strong>
      <span>Owner получает только безопасные AI-задачи: источник, статус, владелец, действие и proof.</span>
      ${jarvasFollowUpStatusLine()}
      <button class="button button-secondary" data-copy-jarvas-follow-up type="button">Скопировать AI follow-up</button>
      ${jarvasFollowUpTaskRows(visibleTasks).length ? `<button class="button" data-create-jarvas-follow-up-tasks type="button">Создать AI follow-up tasks</button>` : ""}
    </div>
    <div class="activity-list">
      ${visibleTasks.slice(0, 8).map(task => `
        <button class="activity-row action-row" data-client="${task.clientId || ""}" type="button">
          <strong>${task.title}</strong>
          <span>${aiActionLabel(aiTaskActionType(task))} · ${aiTaskSourceLabel(task)}</span>
          <small>${taskStatusLabel(task.status)} · ${task.assignee || "без владельца"} · ${aiTaskFollowUpLabel(task)}${task.result ? ` · результат: ${task.result}` : ""}</small>
        </button>
      `).join("")}
    </div>
  `);
}

function jarvasAuditRows() {
  return state.audit
    .filter(row => String(row.id || "").startsWith("audit-ai-") || row.aiActionType || String(row.action || "").toLowerCase().includes("ai"))
    .slice(0, 8);
}

function jarvasAuditPanel() {
  const rows = jarvasAuditRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>AI-аудит пока пуст</strong><span>Созданные Джарвасом задачи и рекомендации появятся здесь.</span></div>`;
  }
  return `<div class="activity-list">
    ${rows.map(row => `<div class="activity-row"><strong>${row.actor || "Джарвас"}</strong><span>${row.action || "AI действие"}</span><small>${row.detail || "без деталей"} · ${aiTaskSourceLabel(row.aiSourceScreen || row.screen || "owner")} · ${aiActionLabel(row.aiActionType || "")}</small></div>`).join("")}
  </div>`;
}

function aiTasks() {
  return state.tasks.filter(task => task.source === "ai" || String(task.id || "").startsWith("task-ai-"));
}

function aiTaskHasResult(task) {
  return Boolean(String(task?.result || "").trim());
}

function aiTaskActionType(task) {
  return String(task?.aiActionType || task?.actionType || "").trim() || "ai_action";
}

function aiActionLabel(action) {
  return aiActionLabels[action] || action || "AI действие";
}

function aiTaskSource(task) {
  return String(task?.aiSourceScreen || task?.screen || "owner").trim() || "owner";
}

function aiTaskSourceLabel(task) {
  const key = typeof task === "string" ? task : aiTaskSource(task);
  return aiSourceScreenLabels[key] || key || "CRM";
}

function aiTaskFollowUpStatus(task) {
  const hasResult = aiTaskHasResult(task);
  if (String(task?.status || "") === "done" && hasResult) return "done";
  if (hasResult) return "follow_up";
  return "no_result";
}

function aiTaskFollowUpLabel(value) {
  const key = typeof value === "string" ? value : aiTaskFollowUpStatus(value);
  return aiFollowUpLabels[key] || key || "Follow-up";
}

function jarvasSourceOptions() {
  const seen = new Map();
  aiTasks().forEach(task => {
    const key = aiTaskSource(task);
    if (!seen.has(key)) seen.set(key, aiTaskSourceLabel(task));
  });
  return [
    ["all", "Все экраны"],
    ...[...seen.entries()].sort((a, b) => a[1].localeCompare(b[1], "ru")),
  ];
}

function jarvasVisibleAiTasks() {
  return aiTasks().filter(task => {
    if (state.jarvasSourceFilter !== "all" && aiTaskSource(task) !== state.jarvasSourceFilter) return false;
    if (state.jarvasFollowUpFilter !== "all" && aiTaskFollowUpStatus(task) !== state.jarvasFollowUpFilter) return false;
    return true;
  });
}

function jarvasFollowUpTaskKey(task) {
  return `jarvas-follow-up-${String(task?.autoKey || task?.id || task?.title || "task").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "task"}`;
}

function jarvasFollowUpTaskRows(rows = jarvasVisibleAiTasks()) {
  return rows
    .filter(task => aiTaskFollowUpStatus(task) !== "done")
    .filter(task => aiTaskActionType(task) !== "jarvas_follow_up")
    .map(task => {
      const autoKey = jarvasFollowUpTaskKey(task);
      const existing = state.tasks.find(item => item.status !== "done" && String(item.autoKey || "") === autoKey);
      const status = aiTaskFollowUpStatus(task);
      return {
        task,
        autoKey,
        existing,
        title: `AI follow-up: ${task.title || "задача Джарваса"}`,
        assignee: task.assignee || "Собственник",
        priority: status === "no_result" ? "high" : "medium",
        due: status === "no_result" ? "Сегодня" : "Завтра",
        status,
        source: aiTaskSource(task),
        actionType: aiTaskActionType(task),
        ownerAction: status === "no_result"
          ? "попросить результат по AI-задаче и закрыть proof"
          : "проверить записанный результат и назначить следующий шаг",
        proof: task.result ? "результат уже записан в CRM, нужен owner review" : "результат AI-задачи должен быть записан в CRM",
      };
    });
}

function jarvasFollowUpSummary(rows = jarvasVisibleAiTasks()) {
  const noResult = rows.filter(task => aiTaskFollowUpStatus(task) === "no_result").length;
  const followUp = rows.filter(task => aiTaskFollowUpStatus(task) === "follow_up").length;
  const done = rows.filter(task => aiTaskFollowUpStatus(task) === "done").length;
  return `${rows.length} AI-задач · ${noResult} без результата · ${followUp} дожать · ${done} закрыто`;
}

function jarvasFollowUpTaskSummary(rows = state.jarvasFollowUpTaskStatus || jarvasFollowUpTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const noResult = rows.filter(row => row.status === "no_result").length;
  return `${created} создано · ${skipped} уже были · ${noResult} без результата`;
}

function jarvasFollowUpStatusLine() {
  const lines = [];
  if (state.jarvasFollowUpCopyStatus) {
    lines.push(`Последний AI follow-up: ${escapeAttribute(jarvasFollowUpSummary(state.jarvasFollowUpCopyStatus))}`);
  }
  if (state.jarvasFollowUpTaskStatus) {
    lines.push(`Последние AI follow-up tasks: ${escapeAttribute(jarvasFollowUpTaskSummary(state.jarvasFollowUpTaskStatus))}`);
  }
  if (!lines.length) return "";
  return `<small class="task-result muted">${lines.join(" · ")}</small>`;
}

function jarvasFollowUpText() {
  const rows = jarvasVisibleAiTasks();
  const sourceOptions = jarvasSourceOptions();
  const sourceLabel = sourceOptions.find(([value]) => value === state.jarvasSourceFilter)?.[1] || "Все экраны";
  const lines = [
    "IQ Barakah CRM · AI follow-up owner",
    jarvasFollowUpSummary(rows),
    `Фильтр: ${sourceLabel} · ${aiTaskFollowUpLabel(state.jarvasFollowUpFilter)}`,
    "Без контактов, access links, payment links, provider payloads, cookies, tokens, prompts и private data.",
  ];
  rows.slice(0, 8).forEach((task, index) => {
    lines.push("");
    lines.push(`${index + 1}. ${task.title || "AI-задача"}`);
    lines.push(`   Источник: ${aiTaskSourceLabel(task)} · тип: ${aiActionLabel(aiTaskActionType(task))}`);
    lines.push(`   Статус: ${taskStatusLabel(task.status)} · ${aiTaskFollowUpLabel(task)} · владелец: ${task.assignee || "назначить owner"}`);
    lines.push(`   Owner action: ${aiTaskFollowUpStatus(task) === "no_result" ? "попросить результат и закрыть proof" : aiTaskFollowUpStatus(task) === "follow_up" ? "проверить результат и решить следующий шаг" : "оставить как закрытый proof"}`);
    lines.push(`   Proof: ${task.result ? "результат уже записан в CRM" : "результат AI-задачи должен быть записан в CRM"}`);
  });
  return lines.join("\n");
}

function aiSummaryRows(valueFn, labelFn) {
  const counts = new Map();
  aiTasks().forEach(task => {
    const key = valueFn(task);
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([key, count]) => ({ key, label: labelFn(key), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ru"));
}

function aiTaskSourceSummaryRows() {
  return aiSummaryRows(task => aiTaskSource(task), key => aiTaskSourceLabel(key));
}

function aiTaskActionSummaryRows() {
  return aiSummaryRows(task => aiTaskActionType(task), key => aiActionLabel(key));
}

function aiTaskFollowUpSummaryRows() {
  return aiSummaryRows(task => aiTaskFollowUpStatus(task), key => aiTaskFollowUpLabel(key));
}

function aiSummaryBars(rows, emptyTitle, emptyText) {
  if (!rows.length) {
    return `<div class="empty-state"><strong>${emptyTitle}</strong><span>${emptyText}</span></div>`;
  }
  const max = Math.max(...rows.map(row => row.count), 1);
  return `<div class="bars">${rows.map(row => `
    <div class="bar-row"><strong>${escapeAttribute(row.label)}</strong><span>${short.format(row.count)}</span><i style="--pct:${Math.max(10, row.count / max * 100)}%"></i></div>
  `).join("")}</div>`;
}

function aiRecommendations(context) {
  const risk = state.clients.find(client => client.status === "Ожидает") || state.clients.find(client => client.risk) || state.clients[0];
  const best = marketingChannels()[0];
  const weak = marketingChannels()[marketingChannels().length - 1];
  const marketingDecisions = marketingSpendDecisionRows();
  const scaleDecision = marketingDecisions.find(row => row.action === "scale");
  const attentionDecision = marketingDecisions.find(row => ["attribute", "mark", "fix", "sales"].includes(row.action)) || marketingDecisions[0];
  const model = financeModel();
  const waitingText = `Написать ${risk.name.split(" ")[0]}: "Ассаляму алейкум. Видел, что вы пока думаете. Давайте спокойно сверим цель, формат и оплату, чтобы вы приняли решение без давления. Вам удобнее голосом на 5 минут или сообщением?"`;

  if (context === "finance") {
    return [
      { tag: "Деньги", title: "Не тратить свободную кассу целиком", text: `Свободно ${money.format(model.freeCash)}. Удержать резерв, а новые траты разрешать только если они ведут к оплатам или удержанию.`, action: "freeze_budget", button: "Зафиксировать лимит" },
      { tag: "Бюджет", title: "Маркетинг сверить с оплатами", text: `Расход на рекламу ${money.format(model.marketingSpend)}. Увеличивать бюджет только по каналам с ROMI выше 300%.`, action: "audit_marketing", button: "Поставить проверку" },
      { tag: "Дебиторка", title: "Дожать ожидаемые платежи", text: `В работе ${money.format(model.receivables)}. Сегодня дать продажам список клиентов на стадии "Ожидает оплату".`, action: "collect_debt", button: "Создать задачи продажам" },
      { tag: "Скрипт", title: "Что написать клиенту", text: waitingText, action: "message_client", clientId: risk.id, button: "Создать сообщение" },
    ];
  }

  if (context === "marketing") {
    return [
      {
        tag: scaleDecision ? "Масштаб" : "Разметка",
        title: scaleDecision ? `Усилить ${scaleDecision.name}` : "Сначала связать визиты с заявками",
        text: scaleDecision
          ? `${scaleDecision.name}: ${scaleDecision.reason}. Увеличивать бюджет только с UTM, событием заявки и контролем оплаты.`
          : `${attentionDecision?.name || "Источники"}: ${attentionDecision?.reason || "нет сквозной связки"}. Пока нельзя масштабировать бюджет: сначала проверить UTM, цели, форму и связь с оплатами.`,
        action: scaleDecision ? "scale_channel" : "fix_attribution",
        button: scaleDecision ? "Поставить гипотезу" : "Поставить задачу",
      },
      {
        tag: "Воронка",
        title: attentionDecision ? `Проверить ${attentionDecision.name}` : "Проверить путь до оплаты",
        text: attentionDecision
          ? `${attentionDecision.decision}: ${attentionDecision.reason}. Ответственный должен довести источник до понятной цепочки: визит → клик → заявка → счёт → оплата.`
          : "Нет достаточных данных по источникам. Сначала включить события сайта, бота и ЮKassa.",
        action: "audit_marketing_path",
        button: "Создать проверку",
      },
      { tag: "Скрипт", title: "Что написать сомневающемуся", text: waitingText, action: "message_client", clientId: risk.id, button: "Создать сообщение" },
    ];
  }

  return [
    { tag: "Фокус дня", title: "Сначала деньги и рисковые ученики", text: `Открыто ${state.tasks.filter(task => task.status !== "done").length} задач. Начать с клиентов в риске и оплат на стадии ожидания.`, action: "daily_focus", button: "Создать фокус дня" },
    { tag: "Команда", title: "Каждая задача должна иметь клиента", text: "Поручения без клиента, суммы или срока не должны попадать в работу. Иначе CRM станет списком мыслей, а не системой результата.", action: "clean_tasks", button: "Проверить задачи" },
    {
      tag: "Маркетинг",
      title: scaleDecision ? `Лучший канал сейчас: ${scaleDecision.name}` : "Маркетинг сначала связать с оплатой",
      text: scaleDecision
        ? `${scaleDecision.name}: ${scaleDecision.reason}. Увеличивать только при сохранении стоимости заявки и конверсии в оплату.`
        : `${attentionDecision?.name || "Источники"}: ${attentionDecision?.reason || "нужны визиты, заявки и оплаты в одной цепочке"}. Бюджет не масштабировать без UTM и цели заявки.`,
      action: scaleDecision ? "scale_channel" : "fix_attribution",
      button: scaleDecision ? "Поставить гипотезу" : "Поставить проверку",
    },
    { tag: "Скрипт", title: "Что написать сомневающемуся", text: waitingText, action: "message_client", clientId: risk.id, button: "Создать сообщение" },
  ];
}

function marketingContent() {
  const totals = marketingTotals();
  return `
    ${metrics([
      ["Просмотры", short.format(totals.views), "сайт, соцсети, бот"],
      ["Клики", short.format(totals.clicks), "переходы по CTA"],
      ["CTR", `${avgCtr()}%`, "клики / просмотры"],
      ["Заявки", totals.leads, "оставили контакт"],
      ["Оплаты", totals.buyers, "дошли до денег"],
      ["ROMI", `${totals.romi}%`, "окупаемость рекламы"],
    ])}
    ${utmBuilderPanel()}
    ${adSpendDecisionPanel()}
    ${marketingActionOwnerPanel()}
    ${marketingLaunchOwnerPanel()}
    <section class="grid-2">
      ${marketingChannelsPanel()}
      ${marketingFunnelPanel()}
    </section>
    <section class="grid-2">
      ${panel("UTM → оплата", "Путь от источника до денег", attributionPanel())}
      ${yandexMetricaPanel()}
    </section>
    ${botStartAttributionPanel()}
    <section class="grid-2">
      ${panel("События интеграций", "Что должен присылать сайт, бот и mini app", eventContractPanel())}
      ${panel("Связка client_id", "Как CRM склеивает сайт, Яндекс, Telegram и оплату", clientIdContractPanel())}
    </section>
    ${aiAdvisorPanel("marketing")}
    <section class="table-card">
      <div class="section-title">
        <div><h2>Статистика по ресурсам</h2><p>Откуда приходят просмотры, клики, заявки и деньги</p></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Ресурс</th><th>Просмотры</th><th>Клики</th><th>CTR</th><th>Заявки</th><th>Оплаты</th><th>Расход</th><th>Выручка</th><th>Решение</th></tr></thead>
          <tbody>${marketingChannels().map(channel => `
            <tr>
              <td><strong>${channel.name}</strong><br><span>${channel.integration}</span></td>
              <td>${short.format(channel.views)}</td>
              <td>${short.format(channel.clicks)}</td>
              <td>${channel.ctr}%</td>
              <td>${channel.leads}</td>
              <td>${channel.buyers}</td>
              <td>${money.format(channel.spend)}</td>
              <td>${money.format(channel.revenue)}</td>
              <td><span class="chip ${channel.romi > 300 ? "done" : channel.romi > 120 ? "warning" : "danger"}">${channel.decision}</span></td>
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
    </section>
    <section class="grid-3">${marketingIntegrations().map(([title, status, text]) => panel(title, status, `<p>${text}</p>`)).join("")}</section>
  `;
}

function utmBuilderPanel() {
  const defaultCampaign = defaultUtmCampaign("telegram", "post", "IQ Barakah Старт");
  const defaultUrl = buildTrackingUrl({
    destination: "site",
    page: "/",
    source: "telegram",
    medium: "post",
    campaign: defaultCampaign,
    content: "",
  });
  return panel("Генератор UTM-ссылок", "Каждый пост, сторис, реклама или рассылка получает свою метку", `
    <div class="utm-builder" id="utmBuilder">
      <div class="form-grid">
        <label>Направление
          <select id="utmDestination">
            <option value="site">На сайт</option>
            <option value="bot">В Telegram-бот</option>
          </select>
        </label>
        <label>Страница сайта
          <select id="utmPage">${utmPages.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select>
        </label>
        <label>Источник
          <select id="utmSource">${utmSources.map(value => `<option value="${value}">${value}</option>`).join("")}</select>
        </label>
        <label>Формат
          <select id="utmMedium">${utmMediums.map(value => `<option value="${value}">${value}</option>`).join("")}</select>
        </label>
        <label>Продукт
          <select id="utmProduct">${programs.map(value => `<option value="${escapeAttribute(value)}">${value}</option>`).join("")}</select>
        </label>
        ${clientFormField("Кампания", "utmCampaign", defaultCampaign, "text", "id='utmCampaign'")}
        ${clientFormField("Контент/креатив", "utmContent", "", "text", "id='utmContent' placeholder='например: headline_1 или video_2'")}
      </div>
      <div class="copy-field">
        <input id="utmResult" readonly value="${escapeAttribute(defaultUrl)}">
        <button class="button" id="copyUtmLink" type="button">Скопировать</button>
      </div>
      <div class="import-note" id="utmHint">Правило: на каждый отдельный пост, сторис, ролик, рекламную связку или рассылку нужна отдельная ссылка. Если ведёшь в бот, CRM даст ссылку вида t.me/iqbaraka_bot?start=..., а бот должен сохранять start-код при первом входе.</div>
    </div>
  `);
}

function defaultUtmCampaign(source, medium, product) {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "_");
  return slugifyUtm(`${source}_${medium}_${product}_${date}`);
}

function slugifyUtm(value = "") {
  const translit = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  const result = String(value)
    .trim()
    .toLowerCase()
    .split("")
    .map(char => translit[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
  return result || "campaign";
}

function buildUtmUrl({ page, source, medium, campaign, content }) {
  const path = page && page !== "/" ? page : "/";
  const url = new URL(`https://iq-barakah.ru${path}`);
  url.searchParams.set("utm_source", slugifyUtm(source));
  url.searchParams.set("utm_medium", slugifyUtm(medium));
  url.searchParams.set("utm_campaign", slugifyUtm(campaign));
  if (content) url.searchParams.set("utm_content", slugifyUtm(content));
  return url.toString();
}

function buildBotStartCode({ source, medium, campaign, content }) {
  const parts = ["utm", source, medium, campaign, content].filter(Boolean).map(slugifyUtm);
  return parts.join("__").slice(0, 64);
}

function buildBotStartUrl({ source, medium, campaign, content }) {
  const url = new URL(telegramBotUrl);
  url.searchParams.set("start", buildBotStartCode({ source, medium, campaign, content }));
  return url.toString();
}

function buildTrackingUrl({ destination, page, source, medium, campaign, content }) {
  if (destination === "bot") return buildBotStartUrl({ source, medium, campaign, content });
  return buildUtmUrl({ page, source, medium, campaign, content });
}

function updateUtmBuilder() {
  const root = qs("#utmBuilder");
  if (!root) return;
  const destination = qs("#utmDestination", root).value;
  const page = qs("#utmPage", root);
  const source = qs("#utmSource", root).value;
  const medium = qs("#utmMedium", root).value;
  const product = qs("#utmProduct", root).value;
  const campaign = qs("#utmCampaign", root);
  if (!campaign.value.trim()) campaign.value = defaultUtmCampaign(source, medium, product);
  page.disabled = destination === "bot";
  qs("#utmResult", root).value = buildTrackingUrl({
    destination,
    page: page.value,
    source,
    medium,
    campaign: campaign.value,
    content: qs("#utmContent", root).value,
  });
  qs("#utmHint", root).textContent = destination === "bot"
    ? "Эту ссылку ставь на кнопку, которая ведёт в @iqbaraka_bot. Бот получит start-код; когда бот сохранит его в БД/CRM, источник будет связываться с лидом и оплатой."
    : "Эту ссылку ставь на кнопку или ссылку, которая ведёт на сайт. CRM и Метрика увидят источник, кампанию, клики, заявки и оплаты.";
}

function attributionPanel() {
  const rows = attributionRows().slice(0, 6);
  return `<div class="bars">${rows.map(row => `
    <div class="bar-row">
      <strong>${row.campaign}</strong>
      <span>${row.clicks} кликов · ${row.leads} заявок · ${row.paid} оплат · ${money.format(row.revenue)}</span>
      <i style="--pct:${Math.max(6, row.revenue / Math.max(rows[0]?.revenue || 1, 1) * 100)}%"></i>
    </div>
  `).join("")}</div>`;
}

function attributionRows() {
  const map = new Map();
  state.marketingEvents.forEach(event => {
    const row = map.get(event.utmCampaign) || { campaign: event.utmCampaign, views: 0, clicks: 0, leads: 0, paid: 0, revenue: 0 };
    if (marketingEventIsView(event)) row.views += 1;
    if (marketingEventIsClick(event)) row.clicks += 1;
    if (marketingEventIsLead(event)) row.leads += 1;
    if (marketingEventIsPaid(event)) {
      row.paid += 1;
      row.revenue += marketingEventValue(event);
    }
    map.set(event.utmCampaign, row);
  });
  return [...map.values()].sort((a, b) => b.revenue - a.revenue);
}

function botStartAttributionPanel() {
  const rows = botStartAttributionRows();
  const totals = rows.reduce((acc, row) => {
    acc.clients += row.clients;
    acc.paid += row.paid;
    acc.revenue += row.revenue;
    return acc;
  }, { clients: 0, paid: 0, revenue: 0 });
  const maxRevenue = Math.max(...rows.map(row => row.revenue), 1);
  const body = rows.length ? rows.slice(0, 8).map(row => `
    <div class="activity-row">
      <strong>${row.campaign}</strong>
      <span>${row.clients} клиентов · ${row.paid} оплат · ${money.format(row.revenue)}</span>
      <small>последний вход: ${row.lastTouch || "нет"} · конверсия ${row.conversion}%</small>
      <i style="--pct:${Math.max(6, row.revenue / maxRevenue * 100)}%"></i>
    </div>
  `).join("") : `
    <div class="activity-row">
      <strong>Нет bot-start меток</strong>
      <span>сначала сгенерируй ссылку в CRM</span>
      <small>Маркетинг → Генератор UTM-ссылок → направление В Telegram-бот</small>
    </div>
  `;
  return panel("Telegram-бот → оплаты", "Какие bot-start ссылки привели клиентов и деньги", `
    <div class="mini-metrics">
      <article><span>Кампании</span><strong>${rows.length}</strong><small>по первому входу в бот</small></article>
      <article><span>Клиенты</span><strong>${totals.clients}</strong><small>с bot-start источником</small></article>
      <article><span>Оплаты</span><strong>${totals.paid}</strong><small>по этим клиентам</small></article>
      <article><span>Выручка</span><strong>${money.format(totals.revenue)}</strong><small>связана с bot UTM</small></article>
    </div>
    <div class="activity-list">${body}</div>
  `);
}

function botStartAttributionRows() {
  const paidByClient = new Map();
  state.payments.filter(payment_is_paid_frontend).forEach(payment => {
    const key = String(payment.clientId || "");
    paidByClient.set(key, (paidByClient.get(key) || 0) + Number(payment.amount || 0));
  });
  const rows = new Map();
  state.clients
    .filter(client => client.botUtmSource || client.botLastUtmSource || String(client.utmCampaign || "").startsWith("utm__"))
    .forEach(client => {
      const campaign = client.botUtmSource || client.utmCampaign || "telegram_bot";
      const row = rows.get(campaign) || {
        campaign,
        clients: 0,
        paid: 0,
        revenue: 0,
        lastTouch: "",
      };
      const revenue = paidByClient.get(String(client.id)) || 0;
      row.clients += 1;
      if (revenue > 0 || client.stage === "Оплачен") row.paid += 1;
      row.revenue += revenue || Number(client.paid || 0);
      if (client.botLastUtmSource) row.lastTouch = client.botLastUtmSource;
      rows.set(campaign, row);
    });
  return [...rows.values()]
    .map(row => ({ ...row, conversion: row.clients ? Math.round(row.paid / row.clients * 100) : 0 }))
    .sort((a, b) => b.revenue - a.revenue || b.clients - a.clients);
}

function payment_is_paid_frontend(payment = {}) {
  return ["paid", "succeeded", "completed"].includes(String(payment.status || "").toLowerCase());
}

function marketingEventType(event = {}) {
  return String(event.type || event.event || "").trim().toLowerCase();
}

function marketingEventValue(event = {}) {
  return Number(event.value || event.revenue || event.amount || 0);
}

function marketingEventIsView(event = {}) {
  return marketingViewEvents.has(marketingEventType(event));
}

function marketingEventIsClick(event = {}) {
  return marketingClickEvents.has(marketingEventType(event));
}

function marketingEventIsLead(event = {}) {
  return marketingLeadEvents.has(marketingEventType(event));
}

function marketingEventIsPaid(event = {}) {
  return marketingPaidEvents.has(marketingEventType(event));
}

function adSpendDecisionPanel() {
  const rows = marketingSpendDecisionRows();
  const best = rows.find(row => row.action === "scale") || rows[0];
  const weak = rows.find(row => ["attribute", "mark", "fix", "sales"].includes(row.action)) || rows[rows.length - 1];
  return panel("Куда лить рекламу", "Решение по бюджету: источник → визит → заявка → оплата", `
    <div class="mini-metrics">
      <article><span>${best?.action === "scale" ? "Усилить" : "Не масштабировать"}</span><strong>${best?.action === "scale" ? best.name : "сначала связка"}</strong><small>${best?.action === "scale" ? best.reason : "нужен путь от визита до оплаты"}</small></article>
      <article><span>Починить</span><strong>${weak?.name || "нет"}</strong><small>${weak?.reason || "нет явного провала"}</small></article>
      <article><span>Правило</span><strong>UTM</strong><small>бюджет только на ссылки с метками</small></article>
    </div>
    <div class="activity-list">${rows.slice(0, 8).map(row => `
      <div class="activity-row">
        <strong>${row.name}</strong>
        <span>${row.decision}</span>
        <small>${short.format(row.visits)} визитов · ${row.clicks} кликов · ${row.leads} заявок · ${row.buyers} оплат · ${money.format(row.revenue)} · ${row.reason}</small>
      </div>
    `).join("")}</div>
  `);
}

function marketingSpendDecisionRows() {
  const apiSources = state.yandexMetrica?.api?.sources || [];
  const yandexRows = apiSources.map(source => ({
    name: source.source || "Yandex source",
    visits: Number(source.visits || 0),
    users: Number(source.users || 0),
    clicks: 0,
    leads: 0,
    buyers: 0,
    revenue: 0,
    spend: 0,
    yandexOnly: true,
  }));
  const crmRows = marketingChannels().map(channel => ({
    name: channel.name,
    visits: channel.views,
    users: 0,
    clicks: channel.clicks,
    leads: channel.leads,
    buyers: channel.buyers,
    revenue: channel.revenue,
    spend: channel.spend,
    romi: channel.romi,
    yandexOnly: false,
  }));
  const rows = [...crmRows, ...yandexRows].filter(row => row.visits || row.clicks || row.leads || row.buyers || row.revenue);
  return rows.map(row => {
    const visitToLead = row.visits ? row.leads / row.visits : 0;
    const leadToPay = row.leads ? row.buyers / row.leads : 0;
    const hasTrackedTop = row.visits > 0 || row.clicks > 0 || row.leads > 0;
    const sourceName = String(row.name || "").toLowerCase();
    const needsAttribution = row.yandexOnly || /direct|internal|search|link|social|traffic/.test(sourceName);
    let action = "observe";
    let decision = "наблюдать";
    let reason = "мало данных для решения";
    let score = row.revenue + row.buyers * 50000 + row.leads * 5000 + row.clicks * 100;
    if (row.buyers > 0 && row.revenue > 0 && hasTrackedTop && (!row.spend || row.romi > 120)) {
      action = "scale";
      decision = "масштабировать";
      reason = `${row.buyers} оплат, есть выручка`;
      score += 1000000;
    } else if (row.buyers > 0 && row.revenue > 0 && !hasTrackedTop) {
      action = "attribute";
      decision = "разметить путь";
      reason = "оплаты есть, но источник не связан с визитами и заявками";
      score += 450000;
    } else if (row.leads > 0 && row.buyers === 0) {
      action = "sales";
      decision = "дожать продажи";
      reason = "заявки есть, оплат нет";
      score += 400000;
    } else if (row.visits >= 25 && row.leads === 0 && needsAttribution) {
      action = "mark";
      decision = "разметить UTM";
      reason = "Метрика видит трафик, CRM не видит заявки";
      score += 350000;
    } else if (row.visits >= 25 && row.leads === 0) {
      action = "fix";
      decision = "исправить оффер";
      reason = "визиты есть, заявок нет";
      score += 300000;
    } else if (row.clicks >= 10 && row.leads === 0) {
      action = "fix";
      decision = "исправить CTA";
      reason = "клики есть, форма не конвертит";
      score += 250000;
    } else if (row.visits > 0 && row.yandexOnly) {
      action = "mark";
      decision = "разметить UTM";
      reason = "Метрика видит трафик, CRM не видит заявки";
      score += 150000;
    } else if (visitToLead >= 0.04 || leadToPay >= 0.15) {
      action = "test";
      decision = "дать тестовый бюджет";
      reason = "есть признаки конверсии";
      score += 120000;
    }
    return { ...row, action, decision, reason, score };
  }).sort((a, b) => b.score - a.score);
}

function marketingActionOwnerRows() {
  const rows = marketingSpendDecisionRows();
  const fallbackCampaign = defaultUtmCampaign("telegram", "post", "IQ Barakah Старт");
  const fallbackLink = buildTrackingUrl({
    destination: "site",
    page: "/iq-barakah.html",
    source: "telegram",
    medium: "post",
    campaign: fallbackCampaign,
    content: "owner_action",
  });
  const firstScale = rows.find(row => row.action === "scale");
  const firstFix = rows.find(row => ["mark", "fix", "attribute"].includes(row.action));
  const firstSales = rows.find(row => row.action === "sales");
  const firstPause = rows.find(row => row.spend > 0 && row.buyers === 0 && (row.leads === 0 || row.romi <= 0));
  const firstTest = rows.find(row => row.action === "test") || rows.find(row => row.action === "observe");
  const picks = [
    firstScale && {
      label: "Масштабировать",
      channel: firstScale.name,
      owner: "CMO",
      action: "дать следующий бюджет только на размеченную связку",
      proof: `${firstScale.buyers} оплат · ${money.format(firstScale.revenue)} · ${firstScale.reason}`,
      gate: "масштаб только после UTM -> заявка -> оплата",
      link: buildTrackingUrl({
        destination: "site",
        page: "/iq-barakah.html",
        source: firstScale.name,
        medium: "cpc",
        campaign: defaultUtmCampaign(firstScale.name, "cpc", "IQ Barakah Старт"),
        content: "scale",
      }),
    },
    firstSales && {
      label: "Дожать продажи",
      channel: firstSales.name,
      owner: "Продажи",
      action: "взять заявки без оплат и закрыть следующий контакт",
      proof: `${firstSales.leads} заявок · ${firstSales.buyers} оплат · ${firstSales.reason}`,
      gate: "не увеличивать бюджет, пока продажи не дадут результат",
      link: buildTrackingUrl({
        destination: "site",
        page: "/iq-barakah.html",
        source: firstSales.name,
        medium: "post",
        campaign: defaultUtmCampaign(firstSales.name, "post", "IQ Barakah Старт"),
        content: "sales_follow_up",
      }),
    },
    firstFix && {
      label: "Починить атрибуцию",
      channel: firstFix.name,
      owner: "CMO",
      action: firstFix.action === "mark" ? "поставить UTM на первую ссылку канала" : "разделить оффер, CTA и оплату отдельными UTM",
      proof: `${firstFix.visits} визитов · ${firstFix.leads} заявок · ${firstFix.reason}`,
      gate: "нельзя доверять каналу без сквозной разметки",
      link: buildTrackingUrl({
        destination: "site",
        page: "/iq-barakah.html",
        source: firstFix.name,
        medium: "post",
        campaign: defaultUtmCampaign(firstFix.name, "post", "IQ Barakah Старт"),
        content: "attribution_fix",
      }),
    },
    firstPause && {
      label: "Пауза бюджета",
      channel: firstPause.name,
      owner: "CMO",
      action: "остановить расход до отдельной UTM-ссылки, цели заявки и сверки оплаты",
      proof: `${money.format(firstPause.spend)} расход · ${firstPause.leads} заявок · ${firstPause.buyers} оплат · ROMI ${firstPause.romi || 0}%`,
      gate: "новый запуск только с доказанной цепочкой view -> lead -> payment.paid",
      link: buildTrackingUrl({
        destination: "site",
        page: "/iq-barakah.html",
        source: firstPause.name,
        medium: "cpc",
        campaign: defaultUtmCampaign(firstPause.name, "cpc", "IQ Barakah Старт"),
        content: "budget_pause",
      }),
    },
    firstTest && {
      label: "Тестовая связка",
      channel: firstTest.name,
      owner: "CMO",
      action: "запустить маленький тест и не смешивать креативы в одной ссылке",
      proof: `${firstTest.clicks} кликов · ${firstTest.leads} заявок · ${firstTest.reason}`,
      gate: "малый тест, пока нет устойчивой оплаты",
      link: buildTrackingUrl({
        destination: "site",
        page: "/iq-barakah.html",
        source: firstTest.name,
        medium: "post",
        campaign: defaultUtmCampaign(firstTest.name, "post", "IQ Barakah Старт"),
        content: "test",
      }),
    },
  ].filter(Boolean);
  if (picks.length) return picks.slice(0, 4);
  return [{
    label: "Разметить первый канал",
    channel: "telegram",
    owner: "CMO",
    action: "выпустить первую UTM-ссылку и дождаться site.view -> lead.submit -> payment.paid",
    proof: "маркетинговых событий пока нет, поэтому масштабирование не подтверждено",
    gate: "без первой сквозной цепочки бюджет не выдавать",
    link: fallbackLink,
  }];
}

function marketingActionOwnerSummary(rows = marketingActionOwnerRows()) {
  const first = rows[0];
  if (!first) return "нет маркетинговых действий";
  return `${rows.length} действий · первое: ${first.label} / ${first.channel}`;
}

function marketingActionOwnerStatusLine() {
  if (!state.marketingActionCopyStatus) return "";
  return `<small class="task-result muted">Последний marketing action owner: ${escapeAttribute(marketingActionOwnerSummary(state.marketingActionCopyStatus))}</small>`;
}

function marketingActionTaskKey(row) {
  return `marketing-action-${slugify(row.channel || "channel")}-${slugify(row.label || "action")}`;
}

function marketingActionTaskRows(rows = marketingActionOwnerRows()) {
  return rows.map(row => {
    const autoKey = marketingActionTaskKey(row);
    const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
    const isSales = row.label === "Дожать продажи";
    const isPause = row.label === "Пауза бюджета";
    const isScale = row.label === "Масштабировать";
    return {
      ...row,
      autoKey,
      existing,
      title: `${row.label}: ${row.channel}`,
      assignee: row.owner || (isSales ? "Продажи" : "CMO"),
      priority: isPause || isSales ? "high" : isScale ? "medium" : "normal",
      due: isPause ? "Сегодня" : "Завтра",
      ownerAction: row.action,
    };
  }).slice(0, 6);
}

function marketingActionTaskSummary(rows = state.marketingActionTaskStatus || marketingActionTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const budget = rows.filter(row => row.label === "Пауза бюджета").length;
  const sales = rows.filter(row => row.label === "Дожать продажи").length;
  return `${created} создано · ${skipped} уже были · ${budget} budget pause · ${sales} sales follow-up`;
}

function marketingActionTaskStatusLine() {
  if (!state.marketingActionTaskStatus) return "";
  return `<small class="task-result muted">Последние marketing tasks: ${escapeAttribute(marketingActionTaskSummary(state.marketingActionTaskStatus))}</small>`;
}

function marketingActionOwnerPanel() {
  const rows = marketingActionOwnerRows();
  const taskRows = marketingActionTaskRows(rows);
  return panel("Marketing action owner", "Что масштабировать, что чинить и какую ссылку дать команде", `
    <div class="activity-list marketing-action-owner">
      <div class="section-title">
        <div>
          <h3>Owner action</h3>
          <span>Источник: CRM marketing events + UTM builder + Yandex Metrica aggregates. Секреты и приватные payload не копируются.</span>
        </div>
        <div class="button-row">
          <button class="button button-secondary" data-copy-marketing-action-owner type="button">Скопировать marketing action</button>
          ${taskRows.length ? `<button class="button" data-create-marketing-action-tasks type="button">Создать marketing tasks</button>` : ""}
        </div>
      </div>
      ${marketingActionOwnerStatusLine()}
      ${marketingActionTaskStatusLine()}
      ${rows.map(row => `
        <div class="activity-row action-row">
          <strong>${escapeAttribute(row.label)} · ${escapeAttribute(row.channel)}</strong>
          <span>${escapeAttribute(row.owner)}: ${escapeAttribute(row.action)}</span>
          <small>Proof: ${escapeAttribute(row.proof)} · Gate: ${escapeAttribute(row.gate)} · UTM: ${escapeAttribute(row.link)}</small>
        </div>
      `).join("")}
    </div>
  `);
}

function marketingActionOwnerText() {
  const rows = marketingActionOwnerRows();
  const lines = [
    "IQ Barakah CRM · marketing action owner",
    marketingActionOwnerSummary(rows),
    "Источник: CRM marketing events + UTM builder + Yandex Metrica aggregates. Копировать только канал, действие, proof, бюджетный gate и UTM; без токенов, provider payload, приватных контактов или ключей.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label} · ${row.channel}`);
    lines.push(`   Owner: ${row.owner}`);
    lines.push(`   Action: ${row.action}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Gate: ${row.gate}`);
    lines.push(`   UTM: ${row.link}`);
  });
  return lines.join("\n");
}

function marketingLaunchOwnerRows() {
  const actionRows = marketingActionOwnerRows();
  const totals = marketingTotals();
  const bestScale = actionRows.find(row => row.label === "Масштабировать") || actionRows[0];
  const fixRow = actionRows.find(row => ["Починить атрибуцию", "Пауза бюджета"].includes(row.label)) || actionRows[1] || actionRows[0];
  const testRow = actionRows.find(row => row.label === "Тестовая связка") || actionRows[actionRows.length - 1] || actionRows[0];
  const rows = [
    bestScale && {
      step: "Запустить",
      channel: bestScale.channel,
      owner: bestScale.owner,
      offer: "IQ Barakah Старт",
      budgetGate: bestScale.label === "Масштабировать" ? "увеличить только после заявки и payment.paid" : "малый тест до proof",
      action: bestScale.action,
      proof: bestScale.proof,
      link: bestScale.link,
      source: "Marketing action owner",
    },
    fixRow && fixRow.channel !== bestScale?.channel && {
      step: fixRow.label === "Пауза бюджета" ? "Поставить на паузу" : "Починить",
      channel: fixRow.channel,
      owner: fixRow.owner,
      offer: "атрибуция",
      budgetGate: fixRow.gate,
      action: fixRow.action,
      proof: fixRow.proof,
      link: fixRow.link,
      source: "Marketing action owner",
    },
    testRow && testRow.channel !== bestScale?.channel && testRow.channel !== fixRow?.channel && {
      step: "Тестировать",
      channel: testRow.channel,
      owner: testRow.owner,
      offer: "новый креатив",
      budgetGate: "не смешивать креативы и не масштабировать без оплаты",
      action: testRow.action,
      proof: testRow.proof,
      link: testRow.link,
      source: "UTM builder + channel ranking",
    },
  ].filter(Boolean);
  if (rows.length) return rows.slice(0, 3);
  return [{
    step: "Разметить",
    channel: "telegram",
    owner: "CMO",
    offer: "IQ Barakah Старт",
    budgetGate: "без первой цепочки view -> lead -> payment.paid бюджет не выдавать",
    action: "выпустить первую UTM-ссылку и дождаться заявки",
    proof: `${totals.views} просмотров · ${totals.leads} заявок · ${totals.buyers} оплат`,
    link: buildTrackingUrl({
      destination: "site",
      page: "/iq-barakah.html",
      source: "telegram",
      medium: "post",
      campaign: defaultUtmCampaign("telegram", "post", "IQ Barakah Старт"),
      content: "launch_plan",
    }),
    source: "UTM builder",
  }];
}

function marketingLaunchOwnerSummary(rows = marketingLaunchOwnerRows()) {
  const first = rows[0];
  if (!first) return "нет плана запуска";
  return `${rows.length} шаг(а) запуска · первый: ${first.step} / ${first.channel}`;
}

function marketingLaunchOwnerStatusLine() {
  if (!state.marketingLaunchCopyStatus) return "";
  return `<small class="task-result muted">Последний marketing launch owner: ${escapeAttribute(marketingLaunchOwnerSummary(state.marketingLaunchCopyStatus))}</small>`;
}

function marketingLaunchOwnerPanel() {
  const rows = marketingLaunchOwnerRows();
  return panel("Marketing launch owner", "Что запускать в ближайшие 24 часа и каким proof закрыть", `
    <div class="activity-list marketing-launch-owner">
      <div class="section-title">
        <div>
          <h3>Launch plan</h3>
          <span>Источник: Marketing action owner + UTM builder + channel ranking. Без токенов, provider payload, private contacts, cookies или ключей.</span>
        </div>
        <button class="button button-secondary" data-copy-marketing-launch-owner type="button">Скопировать launch plan</button>
      </div>
      ${marketingLaunchOwnerStatusLine()}
      ${rows.map(row => `
        <div class="activity-row action-row">
          <strong>${escapeAttribute(row.step)} · ${escapeAttribute(row.channel)}</strong>
          <span>${escapeAttribute(row.owner)} · ${escapeAttribute(row.offer)} · ${escapeAttribute(row.action)}</span>
          <small>Gate: ${escapeAttribute(row.budgetGate)} · Proof: ${escapeAttribute(row.proof)} · UTM: ${escapeAttribute(row.link)}</small>
        </div>
      `).join("")}
    </div>
  `);
}

function marketingLaunchOwnerText() {
  const rows = marketingLaunchOwnerRows();
  const lines = [
    "IQ Barakah CRM · marketing launch owner",
    marketingLaunchOwnerSummary(rows),
    "Источник: Marketing action owner + UTM builder + channel ranking. Копировать только канал, offer, действие, budget gate, proof и UTM; без токенов, provider payload, private contacts, cookies или ключей.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.step} · ${row.channel}`);
    lines.push(`   Owner: ${row.owner}`);
    lines.push(`   Offer: ${row.offer}`);
    lines.push(`   Action: ${row.action}`);
    lines.push(`   Budget gate: ${row.budgetGate}`);
    lines.push(`   Proof 24ч: ${row.proof}`);
    lines.push(`   UTM: ${row.link}`);
    lines.push(`   Source: ${row.source}`);
  });
  return lines.join("\n");
}

function eventContractPanel() {
  const events = [
    ["site.view", "страница, utm, ref, client_id, ym_client_id"],
    ["cta.click", "кнопка, оффер, utm_campaign, ym_client_id"],
    ["lead.submit", "телефон, имя, источник, ym_client_id"],
    ["checkout.start", "тариф, сумма, invoice_id"],
    ["payment.paid", "ЮKassa payment_id, сумма"],
    ["lesson.progress", "урок, задания, Коран, дела"],
  ];
  return `<div class="activity-list">${events.map(([name, payload]) => `<div class="activity-row"><strong>${name}</strong><span>API</span><small>${payload}</small></div>`).join("")}</div>`;
}

function yandexMetricaPanel() {
  const report = state.yandexMetrica;
  const apiReport = report?.api || {};
  const totals = apiReport.totals || {};
  const eventsWithYm = state.marketingEvents.filter(event => event.ymClientId).length;
  const clientsWithYm = state.clients.filter(client => client.ymClientId).length;
  const linkedCampaigns = new Set(
    state.marketingEvents
      .filter(event => event.ymClientId)
      .map(event => event.utmCampaign || "unknown")
  ).size;
  const statusText = !report
    ? "Загружается"
    : apiReport.status === "ok"
      ? "API подключен"
      : apiReport.status === "api_error"
        ? "Ошибка API"
        : "Нужен токен";
  const sourceRows = (apiReport.sources || []).slice(0, 4).map(row => `
    <div class="activity-row">
      <strong>${row.source}</strong>
      <span>${short.format(row.visits || 0)} визитов</span>
      <small>${short.format(row.users || 0)} посетителей · отказ ${row.bounceRate || 0}%</small>
    </div>
  `).join("");
  const campaignRows = (apiReport.campaigns || []).slice(0, 4).map(row => `
    <div class="activity-row">
      <strong>${row.campaign}</strong>
      <span>${short.format(row.visits || 0)} визитов</span>
      <small>${short.format(row.pageviews || 0)} просмотров · отказ ${row.bounceRate || 0}%</small>
    </div>
  `).join("");
  return panel("Яндекс.Метрика", "Просмотры, цели и рекламные источники", `
    <div class="mini-metrics">
      <article><span>Статус</span><strong>${statusText}</strong><small>${report?.counterId ? `счётчик ${report.counterId}` : "добавить counter id и token"}</small></article>
      <article><span>Визиты</span><strong>${short.format(totals.visits || 0)}</strong><small>${short.format(totals.users || 0)} посетителей</small></article>
      <article><span>Просмотры</span><strong>${short.format(totals.pageviews || 0)}</strong><small>глубина ${totals.pageDepth || 0}</small></article>
      <article><span>Отказы</span><strong>${totals.bounceRate || 0}%</strong><small>${Math.round(totals.avgVisitDurationSeconds || 0)} сек. среднее</small></article>
      <article><span>Клиенты с _ym_uid</span><strong>${clientsWithYm}</strong><small>можно связать с визитами</small></article>
      <article><span>События с _ym_uid</span><strong>${eventsWithYm}</strong><small>${linkedCampaigns} кампаний связаны</small></article>
    </div>
    ${apiReport.status === "ok" ? `
      <div class="section-title"><h3>Источники из Метрики</h3><span>${apiReport.dateRange?.date1 || ""} → ${apiReport.dateRange?.date2 || ""}</span></div>
      <div class="activity-list">${sourceRows || `<div class="activity-row"><strong>Нет источников</strong><span>Метрика</span><small>Проверь период и счётчик</small></div>`}</div>
      <div class="section-title"><h3>UTM-кампании из Метрики</h3><span>top по визитам</span></div>
      <div class="activity-list">${campaignRows || `<div class="activity-row"><strong>Нет UTM</strong><span>кампании</span><small>Добавь utm_campaign в ссылки</small></div>`}</div>
    ` : `
      <div class="activity-row">
        <strong>Следующий шаг</strong>
        <span>${apiReport.status === "api_error" ? "Проверить токен" : "API Метрики"}</span>
        <small>${apiReport.message || "Добавить CRM_YANDEX_METRICA_COUNTER_ID и CRM_YANDEX_METRICA_TOKEN, затем CRM подтянет визиты, источники, кампании, отказы и глубину."}</small>
      </div>
    `}
  `);
}

function clientIdContractPanel() {
  const rows = [
    ["websiteClientId", "локальный браузерный ID", "склеивает повторные заходы и заявки"],
    ["ymClientId", "_ym_uid из Яндекс.Метрики", "склеивает визит, источник, цели и рекламу"],
    ["telegramId", "ID пользователя Telegram", "склеивает сайт, бот и обучение"],
    ["invoiceId", "счёт/оплата", "склеивает деньги с клиентом и рекламой"],
  ];
  return `<div class="activity-list">${rows.map(([name, source, value]) => `<div class="activity-row"><strong>${name}</strong><span>${source}</span><small>${value}</small></div>`).join("")}</div>`;
}

function marketingChannelsPanel() {
  const channels = marketingChannels();
  const maxRevenue = Math.max(...channels.map(channel => channel.revenue), 1);
  return panel("Рейтинг каналов", "Куда пускать рекламу", `
    <div class="bars">${channels.map(channel => `
      <div class="bar-row">
        <strong>${channel.name}</strong>
        <span>${money.format(channel.revenue)} · ROMI ${channel.romi}%</span>
        <i style="--pct:${Math.max(6, channel.revenue / maxRevenue * 100)}%"></i>
      </div>
    `).join("")}</div>
  `);
}

function marketingFunnelPanel() {
  const totals = marketingTotals();
  const base = Math.max(totals.views, totals.clicks, totals.leads, totals.diagnostics, totals.buyers, 1);
  const steps = [
    ["Просмотры", totals.views, totals.views ? totals.views / base * 100 : 0],
    ["Клики", totals.clicks, totals.clicks / base * 100],
    ["Заявки", totals.leads, totals.leads / base * 100],
    ["Диагностики", totals.diagnostics, totals.diagnostics / base * 100],
    ["Оплаты", totals.buyers, totals.buyers / base * 100],
  ];
  return panel("Маркетинговая воронка", "Где выпадают люди", `
    <div class="bars">${steps.map(([name, value, pct]) => `
      <div class="bar-row"><strong>${name}</strong><span>${short.format(value)} · ${Math.round(pct)}%</span><i style="--pct:${Math.max(5, pct)}%"></i></div>
    `).join("")}</div>
  `);
}

function marketingChannels() {
  const eventsBySource = new Map();
  state.marketingEvents.forEach(event => {
    const source = event.utmSource || event.source || "Не указан";
    const row = eventsBySource.get(source) || {
      views: 0,
      clicks: 0,
      leads: 0,
      diagnostics: 0,
      buyers: 0,
      spend: 0,
      revenue: 0,
    };
    if (marketingEventIsView(event)) row.views += 1;
    if (marketingEventIsClick(event)) row.clicks += 1;
    if (marketingEventIsLead(event)) row.leads += 1;
    if (marketingEventType(event) === "diagnostic.submit") row.diagnostics += 1;
    if (marketingEventIsPaid(event)) row.buyers += 1;
    row.spend += Number(event.spend || 0);
    row.revenue += marketingEventValue(event);
    eventsBySource.set(source, row);
  });

  return sources.map((source) => {
    const clients = state.clients.filter(client => client.source === source);
    const events = eventsBySource.get(source) || {};
    const leads = Number(events.leads || 0);
    const buyers = Number(events.buyers || clients.filter(client => client.stage === "Оплачен").length);
    const views = Number(events.views || 0);
    const clicks = Number(events.clicks || 0);
    const spend = Number(events.spend || 0);
    const revenue = Number(events.revenue || totalPaid(clients));
    const ctr = Math.round(clicks / views * 1000) / 10;
    const romi = spend ? Math.round((revenue - spend) / spend * 100) : 0;
    return {
      name: source,
      views,
      clicks,
      ctr: Number.isFinite(ctr) ? ctr : 0,
      leads,
      diagnostics: Number(events.diagnostics || 0),
      buyers,
      spend,
      revenue,
      romi,
      integration: marketingIntegrationName(source),
      decision: romi > 300 ? "масштабировать" : romi > 120 ? "докрутить" : "проверить",
    };
  }).sort((a, b) => b.romi - a.romi);
}

function marketingTotals() {
  const channels = marketingChannels();
  const totals = channels.reduce((acc, channel) => {
    acc.views += channel.views;
    acc.clicks += channel.clicks;
    acc.leads += channel.leads;
    acc.diagnostics += channel.diagnostics;
    acc.buyers += channel.buyers;
    acc.spend += channel.spend;
    acc.revenue += channel.revenue;
    return acc;
  }, { views: 0, clicks: 0, leads: 0, diagnostics: 0, buyers: 0, spend: 0, revenue: 0 });
  const yandex = yandexMetricaTotals();
  totals.yandexVisits = Number(yandex.visits || 0);
  totals.yandexUsers = Number(yandex.users || 0);
  totals.yandexPageviews = Number(yandex.pageviews || 0);
  totals.views = Math.max(totals.views, totals.yandexPageviews, totals.yandexVisits);
  totals.romi = totals.spend ? Math.round((totals.revenue - totals.spend) / totals.spend * 100) : 0;
  return totals;
}

function avgCtr() {
  const totals = marketingTotals();
  return Math.round(totals.clicks / Math.max(totals.views, 1) * 1000) / 10;
}

function yandexMetricaTotals() {
  return state.yandexMetrica?.api?.totals || {};
}

function marketingIntegrationName(source) {
  const map = {
    Telegram: "Telegram Bot API + UTM/ref",
    Instagram: "Meta Ads/UTM импорт",
    "Сайт": "Yandex Metrica + цели",
    "Рекомендации": "Реферальные ссылки",
    YouTube: "YouTube Studio + UTM",
    WhatsApp: "wa.me метки + CRM форма",
    "Офлайн": "QR-коды + промокоды",
  };
  return map[source] || "UTM + CRM";
}

function marketingIntegrations() {
  return [
    ["Сайт и лендинги", "Yandex Metrica / GA4", "Нужны события: view, click CTA, start checkout, submit lead, paid. Передавать utm_source, utm_campaign, ref."],
    ["Реклама", "Meta / VK / Google / Яндекс", "Забирать расходы, показы, клики, кампании и связывать с заявками по UTM."],
    ["Telegram", "Bot API", "Фиксировать переходы из постов, нажатия кнопок, заявки, оплаты и возвращать источник в CRM."],
    ["YouTube", "Studio + UTM", "Отдельные ссылки под ролики: просмотры, переходы, заявки и оплаченные клиенты."],
    ["WhatsApp", "wa.me + метки", "Каждой кнопке WhatsApp нужен источник, чтобы CRM понимала, какой ресурс привёл клиента."],
    ["CRM API", "единый client_id", "Все события должны сходиться в одну карточку клиента: просмотр → клик → заявка → оплата → обучение."],
  ];
}

function botParticipantCount() {
  const active = state.clients.filter(client => client.status === "Активен" || client.stage === "Оплачен").length;
  return Math.max(active, state.clients.length, 0);
}

function botTokenSpend(scenario = "normal") {
  const participants = botParticipantCount();
  const usdPer100 = scenario === "min"
    ? SONNET_PRICING.minMonthlyUsdPer100
    : scenario === "max"
      ? SONNET_PRICING.maxMonthlyUsdPer100
      : SONNET_PRICING.normalMonthlyUsdPer100;
  return Math.round(participants / 100 * usdPer100 * USD_RUB_RATE);
}

function referralStats(client) {
  const codes = new Set([client.referralCode, ...(Array.isArray(client.referralAliases) ? client.referralAliases : [])].filter(Boolean));
  const referred = state.clients.filter(item => String(item.id) !== String(client.id) && codes.has(item.referredBy));
  const paidCount = referred.filter(item => item.paid > 0).length;
  const revenue = totalPaid(referred);
  const payout = Math.round(revenue * .10);
  const charity = Math.round(revenue * .20);
  const deeds = referred.reduce((sum, item) => sum + item.deeds, 0);
  return { referred, count: referred.length, paidCount, revenue, payout, charity, deeds };
}

function referralRows() {
  return state.clients.map(client => ({ client, ...referralStats(client) })).filter(row => row.count > 0 || row.revenue > 0).sort((a, b) => b.revenue - a.revenue);
}

function referralTotals() {
  const rows = referralRows();
  return rows.reduce((acc, row) => {
    acc.referred += row.count;
    acc.paid += row.paidCount;
    acc.revenue += row.revenue;
    acc.payout += row.payout;
    acc.charity += row.charity;
    acc.deeds += row.deeds;
    return acc;
  }, { referred: 0, paid: 0, revenue: 0, payout: 0, charity: 0, deeds: 0 });
}

function influenceLeaderCode(client) {
  return String(client.referralCode || `IQB-${client.id || "lead"}`).replace(/[^\w-]/g, "");
}

function influenceLeaderBotLink(client) {
  return `${telegramBotUrl}?start=ref_${encodeURIComponent(influenceLeaderCode(client))}`;
}

function influenceLeaderStatus(row) {
  if (row.revenue > 0 && row.unpaid > 0) return "Есть оплаты, нужен дожим";
  if (row.revenue > 0) return "Активный партнёр";
  if (row.count > 0) return "Лиды без оплаты";
  return "Готов к запуску";
}

function influenceLeaderNextAction(row) {
  if (row.revenue > 0 && row.unpaid > 0) return "Передать sales неоплативших приглашённых";
  if (row.revenue > 0) return "Сверить выплату и попросить новый прогрев";
  if (row.count > 0) return "Дать лидеру текст дожима после диагностики";
  return "Выдать ref-ссылку и согласовать первый пост";
}

function influenceLeaderRows() {
  return state.clients
    .map(client => {
      const stats = referralStats(client);
      const unpaid = Math.max(0, stats.count - stats.paidCount);
      const hasAudienceSource = ["Telegram", "Instagram", "YouTube"].includes(client.source);
      const leaderScore = stats.revenue + stats.count * 10000 + (hasAudienceSource ? 5000 : 0);
      const row = {
        client,
        ...stats,
        unpaid,
        botLink: influenceLeaderBotLink(client),
        leaderScore,
      };
      row.status = influenceLeaderStatus(row);
      row.nextAction = influenceLeaderNextAction(row);
      return row;
    })
    .filter(row => row.count > 0 || row.revenue > 0 || ["Telegram", "Instagram", "YouTube"].includes(row.client.source))
    .sort((a, b) => b.leaderScore - a.leaderScore || b.paidCount - a.paidCount || String(a.client.name).localeCompare(String(b.client.name), "ru"))
    .slice(0, 18);
}

function influenceLeaderTotals(rows = influenceLeaderRows()) {
  return rows.reduce((acc, row) => {
    acc.leaders += 1;
    acc.referred += row.count;
    acc.paid += row.paidCount;
    acc.revenue += row.revenue;
    acc.payout += row.payout;
    acc.unpaid += row.unpaid;
    return acc;
  }, { leaders: 0, referred: 0, paid: 0, revenue: 0, payout: 0, unpaid: 0 });
}

function influenceLeaderSummary(rows = influenceLeaderRows()) {
  const totals = influenceLeaderTotals(rows);
  if (!rows.length) return "нет лидеров мнений в текущей CRM-базе";
  return `${totals.leaders} лидеров · ${totals.referred} пришло · ${totals.paid} оплатили · ${money.format(totals.revenue)}`;
}

function influenceLeaderCopyStatusLine() {
  if (!state.influenceLeaderCopyStatus) return "";
  return `<small class="task-result muted">Последний план: ${escapeAttribute(influenceLeaderSummary(state.influenceLeaderCopyStatus))}</small>`;
}

function influenceLeaderTaskKey(clientId) {
  return `influence-leader-activation-${clientId}`;
}

function influenceLeaderTaskRows(rows = influenceLeaderRows()) {
  return rows.slice(0, 8).map(row => {
    const autoKey = influenceLeaderTaskKey(row.client.id);
    const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
    const needsPayout = row.revenue > 0;
    const needsSales = row.unpaid > 0 || row.count === 0;
    return {
      ...row,
      autoKey,
      existing,
      title: row.count === 0
        ? `Запустить лидера мнений: ${row.client.name}`
        : row.unpaid > 0
          ? `Дожать лидов от лидера мнений: ${row.client.name}`
          : `Сверить партнёрский результат: ${row.client.name}`,
      assignee: needsPayout && !needsSales ? "Финансы" : "Продажи",
      priority: row.unpaid > 0 || row.count === 0 ? "high" : "medium",
      due: "Сегодня",
      proof: row.count === 0
        ? "ref-ссылка выдана и первый прогрев согласован"
        : row.unpaid > 0
          ? `${row.unpaid} приглашённых доведены до решения или зафиксирован отказ`
          : `${money.format(row.payout)} выплата сверена и следующий прогрев согласован`,
    };
  });
}

function influenceLeaderTaskSummary(rows = state.influenceLeaderTaskStatus || influenceLeaderTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const sales = rows.filter(row => row.assignee === "Продажи").length;
  const finance = rows.filter(row => row.assignee === "Финансы").length;
  return `${created} создано · ${skipped} уже были · ${sales} продажи · ${finance} финансы`;
}

function influenceLeaderTaskStatusLine() {
  if (!state.influenceLeaderTaskStatus) return "";
  return `<small class="task-result muted">Последние задачи: ${escapeAttribute(influenceLeaderTaskSummary(state.influenceLeaderTaskStatus))}</small>`;
}

function influenceLeaderText() {
  const rows = influenceLeaderRows().slice(0, 10);
  const lines = [
    "IQ Barakah CRM · Лидеры мнений",
    influenceLeaderSummary(rows),
    "Задача: выдать ref-ссылки, довести диагностику до оплаты и сверить выплаты без ручной путаницы.",
    "Контакты, токены, cookies, payment links, provider payloads и приватные данные не копируются.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.client.name} · ${row.status}`);
    lines.push(`   Ref: ${row.botLink}`);
    lines.push(`   Метрика: ${row.count} пришло · ${row.paidCount} оплатили · ${row.unpaid} без оплаты`);
    lines.push(`   Деньги: выручка ${money.format(row.revenue)} · выплата ${money.format(row.payout)}`);
    lines.push(`   Следующий шаг: ${row.nextAction}`);
  });
  return lines.join("\n");
}

function influenceLeadersContent() {
  const rows = influenceLeaderRows();
  const totals = influenceLeaderTotals(rows);
  const taskRows = influenceLeaderTaskRows(rows);
  return `
    ${metrics([
      ["Лидеров", totals.leaders, "с ref-ссылкой"],
      ["Пришло", totals.referred, "по их ссылкам"],
      ["Оплатили", totals.paid, "из приглашённых"],
      ["Выручка", compactMoney(totals.revenue), "по лидерам"],
      ["Выплаты", compactMoney(totals.payout), "10%"],
      ["Без оплаты", totals.unpaid, "нужен дожим"],
    ])}
    <section class="panel">
      <div class="section-title">
        <div>
          <h2>План по лидерам мнений</h2>
          <p>Кому выдать ссылку, кого дожать и где проверить выплату.</p>
        </div>
        <div class="copy-status">
          ${influenceLeaderCopyStatusLine()}
          ${influenceLeaderTaskStatusLine()}
          <button class="button button-secondary" data-copy-influence-leaders type="button">Скопировать план</button>
          <button class="button" data-create-influence-leader-tasks type="button">Создать задачи по лидерам</button>
        </div>
      </div>
      <div class="activity-list">
        ${rows.slice(0, 5).map(row => `
          <div class="activity-row workload-row ${row.revenue > 0 ? "" : "warning"}">
            <strong>${escapeAttribute(row.client.name)} · ${escapeAttribute(row.status)}</strong>
            <span>${row.count} пришло · ${row.paidCount} оплатили · ${money.format(row.revenue)} · ${row.unpaid} без оплаты</span>
            <small>${escapeAttribute(row.nextAction)} · ${taskRows.find(taskRow => taskRow.client.id === row.client.id)?.existing ? "задача уже есть" : "готово к задаче"}</small>
          </div>
        `).join("") || `<div class="empty-state"><strong>Пока нет лидеров</strong><span>Когда появятся ref-коды или приглашённые, CRM соберёт их здесь.</span></div>`}
      </div>
    </section>
    <section class="table-card">
      <div class="section-title"><div><h2>База лидеров мнений</h2><p>Telegram ref-ссылка и результат по каждому лидеру</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Лидер</th><th>Ref-ссылка</th><th>Статус</th><th>Пришло</th><th>Оплатили</th><th>Выручка</th><th>Выплата</th><th>Следующий шаг</th><th></th></tr></thead>
          <tbody>${rows.map(row => `
            <tr>
              <td><strong>${escapeAttribute(row.client.name)}</strong><br><span>${escapeAttribute(row.client.source)} · ${escapeAttribute(row.client.referralCode)}</span></td>
              <td><a href="${escapeAttribute(row.botLink)}" target="_blank" rel="noreferrer">${escapeAttribute(row.botLink)}</a></td>
              <td><span class="pill">${escapeAttribute(row.status)}</span></td>
              <td>${row.count}</td>
              <td>${row.paidCount}</td>
              <td>${money.format(row.revenue)}</td>
              <td>${money.format(row.payout)}</td>
              <td>${escapeAttribute(row.nextAction)}</td>
              <td><button class="button button-secondary referral-open" data-referral="${row.client.id}" type="button">Открыть</button></td>
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
    </section>
  `;
}

function referralPayoutRows() {
  return referralRows().map(row => {
    const unpaid = Math.max(0, row.count - row.paidCount);
    let gate = "growth_followup";
    let ownerAction = "дать готовый текст приглашения и назначить follow-up";
    let proof = `${row.count} приглашено · ${row.paidCount} оплатили`;
    if (row.payout > 0 && row.paidCount > 0) {
      gate = unpaid > 0 ? "payout_plus_unpaid_followup" : "payout_ready";
      ownerAction = unpaid > 0
        ? "сверить выплату и добрать неоплативших приглашённых"
        : "подтвердить выплату/садаку перед закрытием периода";
      proof = `${money.format(row.payout)} выплата · ${money.format(row.charity)} садака`;
    } else if (unpaid > 0) {
      gate = "invited_without_payment";
      ownerAction = "передать sales список неоплативших приглашённых без контактов";
      proof = `${unpaid} приглашённых без оплаты`;
    }
    return { ...row, unpaid, gate, ownerAction, proof };
  }).filter(row => row.payout > 0 || row.unpaid > 0).sort((a, b) => {
    const priority = { payout_plus_unpaid_followup: 0, payout_ready: 1, invited_without_payment: 2, growth_followup: 3 };
    return (priority[a.gate] ?? 9) - (priority[b.gate] ?? 9) || b.payout - a.payout || b.unpaid - a.unpaid;
  }).slice(0, 6);
}

function referralPayoutSummary(rows = referralPayoutRows()) {
  if (!rows.length) return "нет реферальных выплат или неоплаченных приглашений";
  const payoutRows = rows.filter(row => row.payout > 0).length;
  const unpaid = rows.reduce((sum, row) => sum + row.unpaid, 0);
  return `${payoutRows} к выплате · ${unpaid} без оплаты`;
}

function referralPayoutStatusLine() {
  if (!state.referralPayoutCopyStatus) return "";
  return `<small class="task-result muted">Последняя referral payout: ${escapeAttribute(referralPayoutSummary(state.referralPayoutCopyStatus))}</small>`;
}

function referralPayoutTaskKey(clientId) {
  return `referral-payout-review-${clientId}`;
}

function referralPayoutTaskRows(rows = referralPayoutRows()) {
  return rows.map(row => {
    const autoKey = referralPayoutTaskKey(row.client.id);
    const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
    const isPayout = row.payout > 0;
    return {
      ...row,
      autoKey,
      existing,
      title: isPayout
        ? `Сверить выплату рефералки: ${row.client.name}`
        : `Дожать оплату по рефералке: ${row.client.name}`,
      assignee: isPayout ? "Финансы" : "Продажи",
      priority: row.gate === "payout_plus_unpaid_followup" ? "high" : "medium",
      due: "Сегодня",
    };
  });
}

function referralPayoutTaskSummary(rows = state.referralPayoutTaskStatus || referralPayoutTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const payout = rows.filter(row => row.payout > 0).length;
  const unpaid = rows.reduce((sum, row) => sum + row.unpaid, 0);
  return `${created} создано · ${skipped} уже были · ${payout} выплат · ${unpaid} без оплаты`;
}

function referralPayoutTaskStatusLine() {
  if (!state.referralPayoutTaskStatus) return "";
  return `<small class="task-result muted">Последние referral tasks: ${escapeAttribute(referralPayoutTaskSummary(state.referralPayoutTaskStatus))}</small>`;
}

function referralPayoutPanel() {
  const rows = referralPayoutRows();
  const taskRows = referralPayoutTaskRows(rows);
  if (!rows.length) {
    return panel("Referral payout owner", "Кому платить, кого дожать и чем подтвердить садаку", `
      <div class="empty-state"><strong>Нет выплат к сверке</strong><span>Когда появятся оплаченные приглашённые или неоплаченные рефералы, owner увидит очередь здесь.</span></div>
    `);
  }
  return panel("Referral payout owner", "Кому платить, кого дожать и чем подтвердить садаку", `
    <div class="copy-status">
      <small>Будет скопировано: ${escapeAttribute(referralPayoutSummary(rows))}</small>
      ${referralPayoutStatusLine()}
      ${referralPayoutTaskStatusLine()}
      <button class="button button-secondary" data-copy-referral-payout-owner type="button">Скопировать payout handoff</button>
      <button class="button" data-create-referral-payout-tasks type="button">Создать задачи payout</button>
    </div>
    <div class="activity-list">
      ${taskRows.map(row => `
        <div class="activity-row workload-row ${row.gate === "payout_ready" ? "" : "warning"}">
          <strong>${escapeAttribute(row.client.name)} · ${escapeAttribute(row.gate)}</strong>
          <span>${row.count} приглашено · ${row.paidCount} оплатили · ${row.unpaid} без оплаты · ${row.existing ? "задача уже есть" : "готово к задаче"}</span>
          <small>${escapeAttribute(row.ownerAction)} · proof: ${escapeAttribute(row.proof)}</small>
        </div>
      `).join("")}
    </div>
  `);
}

function referralPayoutText() {
  const rows = referralPayoutRows();
  const lines = [
    "IQ Barakah CRM · referral payout owner",
    referralPayoutSummary(rows),
    "Источник: Баракат -> Рейтинг рефералок. Browser/click QA считать пройденным только после реального клика по data-copy-referral-payout-owner.",
    "Share URLs, контакты, payment links, provider payloads, access links, cookies, tokens и приватные данные не копируются.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.client.name} · ${row.gate}`);
    lines.push(`   Метрика: ${row.count} приглашено · ${row.paidCount} оплатили · ${row.unpaid} без оплаты`);
    lines.push(`   Деньги: выплата ${money.format(row.payout)} · садака ${money.format(row.charity)}`);
    lines.push(`   Owner action: ${row.ownerAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  return lines.join("\n");
}

function barakahContent() {
  const totals = referralTotals();
  return `
    ${metrics([
      ["Приглашено", totals.referred, "по рефералкам"],
      ["Оплатили", totals.paid, "из приглашённых"],
      ["Выручка", compactMoney(totals.revenue), "по кодам"],
      ["Реф. выплаты", compactMoney(totals.payout), "10%"],
      ["Садака", compactMoney(totals.charity), "20%"],
      ["Благие дела", short.format(totals.deeds), "участников"],
    ])}
    <section class="grid-2">
      ${panel("Общий масштаб", "Как на сайте ecosystem, но с CRM-данными", barakahImpactPanel())}
      ${panel("Что видит ученик", "Будущий блок для mini app", miniAppBarakahPreview())}
    </section>
    ${referralPayoutPanel()}
    <section class="table-card">
      <div class="section-title"><div><h2>Рейтинг рефералок</h2><p>Кто привёл людей и какой вклад получился</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Клиент</th><th>Код</th><th>Пришло</th><th>Оплатили</th><th>Выручка</th><th>Реф. выплата</th><th>Садака</th><th>Благие дела</th><th></th></tr></thead>
          <tbody>${referralRows().map(row => `
            <tr>
              <td><strong>${row.client.name}</strong><br><span>${row.client.username}</span></td>
              <td>${row.client.referralCode}</td>
              <td>${row.count}</td>
              <td>${row.paidCount}</td>
              <td>${money.format(row.revenue)}</td>
              <td>${money.format(row.payout)}</td>
              <td>${money.format(row.charity)}</td>
              <td>${short.format(row.deeds)}</td>
              <td><button class="button button-secondary referral-open" data-referral="${row.client.id}" type="button">Открыть</button></td>
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
    </section>
  `;
}

function barakahImpactPanel() {
  const totals = referralTotals();
  const families = totals.referred * 3;
  const azkar = totals.referred * 30;
  return `<div class="timeline-grid">
    <article><span>Людей пришло</span><strong>${totals.referred}</strong><small>каждый через доверие</small></article>
    <article><span>Азкаров/мес</span><strong>${short.format(azkar)}</strong><small>каждый засчитывается себе</small></article>
    <article><span>Семей затронуто</span><strong>${short.format(families)}</strong><small>муж, жена, дети</small></article>
    <article><span>Садака</span><strong>${money.format(totals.charity)}</strong><small>от имени приглашающих</small></article>
    <article><span>Благие дела</span><strong>${short.format(totals.deeds)}</strong><small>через учеников</small></article>
    <article><span>До 100 000</span><strong>${Math.max(1, Math.round(totals.referred / 1000))}%</strong><small>миссия растёт</small></article>
  </div>`;
}

function miniAppBarakahPreview() {
  const sample = referralRows()[0]?.client || state.clients[0];
  const stats = referralStats(sample);
  return `<div class="timeline-grid">
    <article><span>Мой код</span><strong>${sample.referralCode}</strong><small>кнопка “поделиться”</small></article>
    <article><span>Я привёл</span><strong>${stats.count}</strong><small>людей</small></article>
    <article><span>Благие дела</span><strong>${short.format(stats.deeds)}</strong><small>через меня</small></article>
    <article><span>Садака</span><strong>${money.format(stats.charity)}</strong><small>от моего имени</small></article>
    <article><span>Начислено</span><strong>${money.format(stats.payout)}</strong><small>реферально</small></article>
    <article><span>Следующий уровень</span><strong>${Math.max(1, 3 - stats.count)}</strong><small>до нового бейджа</small></article>
  </div>`;
}

function scopedAlerts() {
  return scopedAllAlerts().filter(alert => alert.status !== "resolved");
}

function scopedAllAlerts() {
  if (state.role === "curator") return state.alerts.filter(alert => alert.owner === roles.curator.user || scopedClients().some(client => client.id === alert.clientId));
  if (state.role === "sales") return state.alerts.filter(alert => ["Продажи", "CMO"].includes(alert.owner) || alert.type.toLowerCase().includes("оплат"));
  if (state.role === "methodologist") return state.alerts.filter(alert => alert.type.includes("занимается") || alert.owner === "Методолог" || scopedClients().some(client => client.id === alert.clientId));
  return state.alerts;
}

function alertCategory(alert) {
  const value = `${alert.type} ${alert.text}`.toLowerCase();
  if (value.includes("оплат") || value.includes("касс") || value.includes("бюджет")) return "finance";
  if (value.includes("маркет") || value.includes("реклам")) return "marketing";
  if (value.includes("заним") || value.includes("учеб") || value.includes("урок")) return "learning";
  if (value.includes("задач") || value.includes("куратор") || value.includes("сотруд")) return "team";
  return "other";
}

function filteredAlerts() {
  return scopedAllAlerts().filter(alert => {
    const resolved = alert.status === "resolved";
    if (state.alertStatus === "active" && resolved) return false;
    if (state.alertStatus === "resolved" && !resolved) return false;
    if (state.alertSeverity !== "all" && alert.severity !== state.alertSeverity) return false;
    if (state.alertCategory !== "all" && alertCategory(alert) !== state.alertCategory) return false;
    return true;
  });
}

function alertDate(value) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function alertSlaHours(alert) {
  if (alert.slaHours) return Number(alert.slaHours);
  if (alert.severity === "danger") return 4;
  if (alert.severity === "warning") return 24;
  return 72;
}

function alertSlaInfo(alert) {
  const slaHours = alertSlaHours(alert);
  const createdAt = alertDate(alert.createdAt);
  const endAt = alertDate(alert.resolvedAt) || new Date();
  const ageHours = createdAt ? Math.max(0, (endAt - createdAt) / 36e5) : Number(alert.ageHours || 0);
  const remaining = Number.isFinite(Number(alert.slaRemainingHours)) ? Number(alert.slaRemainingHours) : slaHours - ageHours;
  let status = alert.slaStatus;
  if (!status) {
    if (alert.status === "resolved") status = ageHours > slaHours ? "breached" : "met";
    else if (remaining <= 0) status = "breached";
    else if (remaining <= Math.max(1, slaHours * 0.25)) status = "due_soon";
    else status = "ok";
  }
  const labelMap = {
    breached: "Просрочено",
    due_soon: "Скоро срок",
    ok: "В норме",
    met: "В срок",
  };
  const chipMap = {
    breached: "danger",
    due_soon: "warning",
    ok: "done",
    met: "done",
  };
  return {
    ageHours,
    remaining,
    label: labelMap[status] || status,
    chip: chipMap[status] || "warning",
    status,
    slaHours,
  };
}

function alertEscalationInfo(alert) {
  const sla = alertSlaInfo(alert);
  let level = alert.escalationLevel;
  if (!level) {
    if (alert.status === "resolved") level = "closed";
    else if (sla.status === "breached" || alert.severity === "danger") level = "executive";
    else if (sla.status === "due_soon") level = "manager";
    else level = "owner";
  }
  const labelMap = {
    executive: "Собственник сейчас",
    manager: "Руководитель сегодня",
    owner: "Ответственный",
    closed: "Закрыто",
  };
  const chipMap = {
    executive: "danger",
    manager: "warning",
    owner: "done",
    closed: "done",
  };
  return {
    level,
    label: alert.escalationOwner || labelMap[level] || "Ответственный",
    action: alert.escalationAction || "Отработать по процессу",
    chip: chipMap[level] || "warning",
  };
}

function alertSlaHandoffRows() {
  return scopedAllAlerts()
    .filter(alert => alert.status !== "resolved")
    .map(alert => {
      const sla = alertSlaInfo(alert);
      const escalation = alertEscalationInfo(alert);
      const rank = sla.status === "breached" ? 0 : sla.status === "due_soon" ? 1 : escalation.level === "executive" ? 2 : 3;
      return {
        alert,
        sla,
        escalation,
        rank,
        owner: alert.owner || escalation.label || "Ответственный",
        ownerAction: escalation.action || alert.action || "Отработать по процессу",
        proof: alert.proof || (alert.severity === "danger" ? "закрытый alert с результатом и ответственным" : "обновлённый статус alert"),
      };
    })
    .filter(row => row.rank < 3)
    .sort((left, right) => left.rank - right.rank || left.owner.localeCompare(right.owner))
    .slice(0, 8);
}

function alertSlaHandoffSummary(rows = alertSlaHandoffRows()) {
  const breached = rows.filter(row => row.sla.status === "breached").length;
  const dueSoon = rows.filter(row => row.sla.status === "due_soon").length;
  const executive = rows.filter(row => row.escalation.level === "executive").length;
  return `${rows.length} SLA handoff · ${breached} просрочено · ${dueSoon} скоро срок · ${executive} owner`;
}

function alertSlaHandoffStatusLine() {
  if (!state.alertSlaHandoffCopyStatus) return "";
  return `<small class="task-result muted">Последняя SLA handoff: ${escapeAttribute(alertSlaHandoffSummary(state.alertSlaHandoffCopyStatus))}</small>`;
}

function alertSlaHandoffPanel() {
  const rows = alertSlaHandoffRows();
  return panel("SLA handoff owner", "Кого спросить первым по просроченным и executive alert", `
    <div class="activity-list">
      ${rows.map(row => `
        <div class="activity-row">
          <strong>${escapeAttribute(row.alert.type)} · ${escapeAttribute(row.owner)}</strong>
          <span><i class="chip ${row.sla.chip}">${escapeAttribute(row.sla.label)}</i><i class="chip ${row.escalation.chip}">${escapeAttribute(row.escalation.label)}</i></span>
          <small>${escapeAttribute(row.ownerAction)} · proof: ${escapeAttribute(row.proof)}</small>
        </div>
      `).join("") || "<div class='empty-state'><strong>SLA спокойно</strong><span>Просроченных или executive alert сейчас нет.</span></div>"}
    </div>
    ${alertSlaHandoffStatusLine()}
    <button class="button button-secondary" data-copy-alert-sla-handoff type="button">Скопировать SLA handoff</button>
    <small class="muted">Копируются только тип, ответственный, SLA, действие и proof. Контакты, access links, provider payloads, cookies, tokens и приватные данные не копируются.</small>
  `);
}

function alertSlaHandoffText() {
  const rows = alertSlaHandoffRows();
  const lines = [
    "IQ Barakah CRM · SLA handoff owner",
    alertSlaHandoffSummary(rows),
    "Источник: Центр реакции. Browser/click QA считать пройденным только после реального клика по data-copy-alert-sla-handoff.",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.alert.type} · ${row.owner}`);
    lines.push(`   SLA: ${row.sla.label} · эскалация: ${row.escalation.label}`);
    lines.push(`   Действие owner: ${row.ownerAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  if (!rows.length) lines.push("Нет просроченных или executive alert по текущей роли.");
  lines.push("Не копировать контакты, access links, provider payloads, cookies, tokens или приватные клиентские данные.");
  return lines.join("\n");
}

function alertsContent() {
  const allAlerts = scopedAllAlerts();
  const activeAlerts = allAlerts.filter(alert => alert.status !== "resolved");
  const resolvedAlerts = allAlerts.filter(alert => alert.status === "resolved");
  const alerts = filteredAlerts();
  const breachedAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "breached");
  const dueSoonAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "due_soon");
  const executiveAlerts = activeAlerts.filter(alert => alertEscalationInfo(alert).level === "executive");
  const avgResolution = resolvedAlerts.length
    ? Math.round(resolvedAlerts.reduce((sum, alert) => sum + alertSlaInfo(alert).ageHours, 0) / resolvedAlerts.length)
    : 0;
  return `
    ${metrics([
      ["В очереди", activeAlerts.length, "требуют реакции"],
      ["Критично", activeAlerts.filter(alert => alert.severity === "danger").length, "приоритет"],
      ["Закрыто", resolvedAlerts.length, "сохранено в истории"],
      ["Отработка", `${allAlerts.length ? Math.round(resolvedAlerts.length / allAlerts.length * 100) : 0}%`, "доля закрытых"],
      ["SLA просрочен", breachedAlerts.length, "нужна эскалация"],
      ["Эскалация", executiveAlerts.length, "собственнику"],
      ["Скоро срок", dueSoonAlerts.length, "контроль сегодня"],
      ["Среднее закрытие", `${avgResolution} ч`, "по истории"],
      ["Учёба", activeAlerts.filter(alert => alertCategory(alert) === "learning").length, "удержание"],
    ])}
    ${alertSlaHandoffPanel()}
    <section class="table-card">
      <div class="section-title">
        <div><h2>Центр реакции</h2><p>Фильтруйте очередь и проверяйте, как команда закрывает риски</p></div>
        <div class="alert-filters">
          <label>Статус
            <select data-alert-filter="status">
              <option value="active" ${state.alertStatus === "active" ? "selected" : ""}>Активные</option>
              <option value="resolved" ${state.alertStatus === "resolved" ? "selected" : ""}>Закрытые</option>
              <option value="all" ${state.alertStatus === "all" ? "selected" : ""}>Все</option>
            </select>
          </label>
          <label>Важность
            <select data-alert-filter="severity">
              <option value="all">Все</option>
              <option value="danger" ${state.alertSeverity === "danger" ? "selected" : ""}>Критично</option>
              <option value="warning" ${state.alertSeverity === "warning" ? "selected" : ""}>Внимание</option>
              <option value="done" ${state.alertSeverity === "done" ? "selected" : ""}>Норма</option>
            </select>
          </label>
          <label>Контур
            <select data-alert-filter="category">
              <option value="all">Все</option>
              <option value="finance" ${state.alertCategory === "finance" ? "selected" : ""}>Финансы</option>
              <option value="learning" ${state.alertCategory === "learning" ? "selected" : ""}>Обучение</option>
              <option value="team" ${state.alertCategory === "team" ? "selected" : ""}>Команда</option>
              <option value="marketing" ${state.alertCategory === "marketing" ? "selected" : ""}>Маркетинг</option>
              <option value="other" ${state.alertCategory === "other" ? "selected" : ""}>Другое</option>
            </select>
          </label>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Тип</th><th>Владелец</th><th>Ситуация</th><th>${state.alertStatus === "resolved" ? "Результат" : "Следующее действие"}</th><th></th></tr></thead>
          <tbody>${alerts.map(alert => `
            <tr>
              <td><span class="chip ${alert.severity}">${alert.type}</span></td>
              <td>${alert.owner}</td>
              <td>${alert.text}</td>
              <td>${alert.status === "resolved"
                ? `<strong>${alert.resolution || "Отработано"}</strong><small class="resolution-meta">${alert.resolvedBy || "Команда"} · ${formatAlertDate(alert.resolvedAt)}</small>`
                : alert.action}</td>
              <td class="row-actions">
                <span class="chip ${alertSlaInfo(alert).chip}" title="SLA ${alertSlaInfo(alert).slaHours} ч">${alertSlaInfo(alert).label}</span>
                <span class="chip ${alertEscalationInfo(alert).chip}" title="${escapeAttribute(alertEscalationInfo(alert).action)}">${escapeAttribute(alertEscalationInfo(alert).label)}</span>
                ${alert.status === "resolved" ? `<span class="chip done">Закрыто</span>` : `
                  <button class="button button-secondary ai-action-btn" data-ai-action="alert_action" data-client="${alert.clientId || ""}" type="button">Задача</button>
                  <button class="button button-secondary" data-resolve-alert="${alert.id}" type="button">Закрыть</button>
                `}
              </td>
            </tr>
          `).join("") || `<tr><td colspan="5"><div class="empty-state"><strong>Нет сигналов</strong><span>По выбранным фильтрам очередь пуста.</span></div></td></tr>`}</tbody>
        </table>
      </div>
    </section>
  `;
}

function formatAlertDate(value) {
  if (!value) return "дата не указана";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function accessReviewRows() {
  const users = state.users || [];
  const activeUsers = users.filter(user => user.active);
  const ownerUsers = users.filter(user => user.role === "owner");
  const blockedUsers = users.filter(user => !user.active);
  const roleCounts = Object.entries(roles).map(([role, config]) => {
    const count = activeUsers.filter(user => user.role === role).length;
    return `${config.label}: ${count}`;
  }).join(" · ");
  const latestCreated = users
    .map(user => user.createdAt)
    .filter(Boolean)
    .sort()
    .slice(-1)[0] || "";
  const hasMultipleOwners = ownerUsers.filter(user => user.active).length > 1;
  return [
    {
      label: "Активные доступы",
      value: `${activeUsers.length} из ${users.length || 0}`,
      action: activeUsers.length ? "сверить, кому реально нужен вход сегодня" : "создать рабочие аккаунты только после решения owner",
      risk: activeUsers.length ? "ok" : "warning",
      proof: roleCounts || "нет пользователей",
    },
    {
      label: "Owner-аккаунты",
      value: `${ownerUsers.filter(user => user.active).length} активных`,
      action: hasMultipleOwners ? "оставить второго owner только при явной необходимости" : "держать owner-доступ минимальным",
      risk: hasMultipleOwners ? "warning" : "ok",
      proof: ownerUsers.map(user => `${user.name} (${user.active ? "активен" : "заблокирован"})`).join(", ") || "owner не найден",
    },
    {
      label: "Заблокированные",
      value: `${blockedUsers.length}`,
      action: blockedUsers.length ? "проверить, не остались ли старые reset/invite ссылки" : "оставить без действия",
      risk: "ok",
      proof: blockedUsers.map(user => user.name).join(", ") || "заблокированных нет",
    },
    {
      label: "Свежий аккаунт",
      value: latestCreated ? formatAlertDate(latestCreated) : "дата не указана",
      action: latestCreated ? "проверить роль и первый вход нового сотрудника" : "после создания аккаунтов сверить дату",
      risk: latestCreated ? "ok" : "warning",
      proof: latestCreated || "createdAt недоступен",
    },
  ];
}

function accessReviewSummary(rows = accessReviewRows()) {
  const warningCount = rows.filter(row => row.risk === "warning").length;
  return `${rows.length} контура · ${warningCount} требуют owner-внимания`;
}

function accessReviewText() {
  const rows = accessReviewRows();
  return [
    "IQ Barakah CRM · ревизия доступов owner",
    `Итог: ${accessReviewSummary(rows)}`,
    "",
    ...rows.map((row, index) => [
      `${index + 1}. ${row.label}: ${row.value}`,
      `   Owner action: ${row.action}`,
      `   Proof: ${row.proof}`,
    ].join("\n")),
    "",
    "Правило: доступы меняются только на экране CRM Доступы; секреты, пароли и одноразовые ссылки не копируются в отчёт.",
  ].join("\n");
}

function accessReviewPanel() {
  const rows = accessReviewRows();
  return `<div class="activity-list access-review-owner">
    <div class="copy-status">
      <small>Последняя ревизия доступов: ${escapeAttribute(accessReviewSummary(state.accessReviewCopyStatus || []))}</small>
      <button class="button button-secondary" data-copy-access-review type="button">Скопировать ревизию</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("")}
  </div>`;
}

function accessHandoffRows() {
  const users = state.users || [];
  const activeUsers = users.filter(user => user.active);
  const ownerCount = activeUsers.filter(user => user.role === "owner").length;
  return users
    .map(user => {
      const role = roles[user.role] || {};
      const isOwner = user.role === "owner";
      const isCurrentUser = user.id === state.currentUser?.id;
      const needsFirstLogin = user.active && !user.lastLoginAt;
      const needsStaleAccessReview = user.active && accessUserIsStale(user);
      const needsOwnerReview = isOwner && ownerCount > 1;
      const action = !user.active
        ? "проверить, что активных сессий нет; при сомнении отозвать inactive_users через owner API"
        : needsOwnerReview
          ? "подтвердить, что второй owner нужен сегодня"
          : needsFirstLogin
            ? "довести первый вход и проверить рабочий экран"
            : needsStaleAccessReview
              ? "подтвердить, что сотрудник всё ещё работает в этой роли"
              : "оставить роль без изменений до следующей ревизии";
      const proof = !user.active
        ? "статус заблокирован в CRM, активную ссылку не копировать, сессии должны быть отозваны"
        : needsFirstLogin
          ? "после входа сотрудник видит только разрешённые экраны"
          : needsStaleAccessReview
            ? `последний вход: ${accessUserLastLoginLabel(user)} · роль подтверждена owner`
            : `${role.routes?.length || 0} экранов разрешено · ${role.note || "роль задана"}`;
      const risk = needsOwnerReview ? "danger" : (!user.active || needsFirstLogin || needsStaleAccessReview ? "warning" : "ok");
      const stage = !user.active
        ? "offboarding"
        : needsFirstLogin
          ? "onboarding"
          : needsOwnerReview
            ? "owner review"
            : needsStaleAccessReview
              ? "stale access"
              : "active";
      return {
        user,
        label: user.name || user.login || "Сотрудник",
        role: roleLabel(user.role),
        status: user.active ? "Активен" : "Заблокирован",
        stage,
        action,
        proof,
        risk,
        lastLogin: accessUserLastLoginLabel(user),
        canEdit: !isCurrentUser,
      };
    })
    .sort((a, b) => {
      const riskOrder = { danger: 0, warning: 1, ok: 2 };
      return (riskOrder[a.risk] ?? 2) - (riskOrder[b.risk] ?? 2)
        || a.role.localeCompare(b.role, "ru")
        || a.label.localeCompare(b.label, "ru");
    });
}

function accessUserLastLoginLabel(user = {}) {
  return user.lastLoginAt ? formatAlertDate(user.lastLoginAt) : "первый вход не подтверждён";
}

function accessUserIsStale(user = {}) {
  if (!user.lastLoginAt) return false;
  const parsed = Date.parse(user.lastLoginAt);
  if (!Number.isFinite(parsed)) return false;
  return Date.now() - parsed > 45 * 24 * 60 * 60 * 1000;
}

function accessHandoffSummary(rows = accessHandoffRows()) {
  const warningCount = rows.filter(row => row.risk === "warning" || row.risk === "danger").length;
  const onboarding = rows.filter(row => row.stage === "onboarding").length;
  const offboarding = rows.filter(row => row.stage === "offboarding").length;
  const stale = rows.filter(row => row.stage === "stale access").length;
  return `${rows.length} сотрудников · ${warningCount} требуют действия · ${onboarding} onboarding · ${offboarding} offboarding · ${stale} stale`;
}

function accessHandoffTaskKey(row = {}) {
  const userId = row.user?.id || row.label || "user";
  return `access-handoff-${userId}-${String(row.stage || "review").replace(/\s+/g, "-")}`;
}

function accessHandoffTaskRows(rows = accessHandoffRows()) {
  return rows
    .filter(row => row.risk === "warning" || row.risk === "danger")
    .map(row => {
      const autoKey = accessHandoffTaskKey(row);
      const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
      const titlePrefix = row.stage === "offboarding"
        ? "Access offboarding"
        : row.stage === "onboarding"
          ? "Access onboarding"
          : row.stage === "owner review"
            ? "Owner access review"
            : "Stale access review";
      return {
        ...row,
        autoKey,
        existing,
        title: `${titlePrefix}: ${row.label}`,
        priority: row.risk === "danger" ? "high" : "medium",
        due: "Сегодня",
      };
    });
}

function accessHandoffTaskSummary(rows = state.accessHandoffTaskStatus || accessHandoffTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped).length;
  const total = rows.length;
  return `${total} access задач · ${created} создано · ${skipped} уже были`;
}

function accessHandoffTaskStatusLine() {
  if (state.accessHandoffTaskStatus) {
    return `<small class="task-result muted">Последние access handoff tasks: ${escapeAttribute(accessHandoffTaskSummary(state.accessHandoffTaskStatus))}</small>`;
  }
  const rows = accessHandoffTaskRows();
  return `<small class="task-result muted">${escapeAttribute(accessHandoffTaskSummary(rows))}</small>`;
}

function accessHandoffText() {
  const rows = accessHandoffRows();
  return [
    "IQ Barakah CRM · передача доступов owner",
    `Итог: ${accessHandoffSummary(rows)}`,
    "",
    ...rows.map((row, index) => [
      `${index + 1}. ${row.label} · ${row.role} · ${row.status}`,
      `   Owner action: ${row.action}`,
      `   Proof: ${row.proof}`,
    ].join("\n")),
    "",
    "Правило: приглашения, reset-ссылки, пароли, токены и приватные данные не копируются; выдача и отзыв выполняются только через экран CRM Доступы.",
  ].join("\n");
}

function accessHandoffPanel() {
  const rows = accessHandoffRows();
  const actionRows = rows.filter(row => row.risk === "warning" || row.risk === "danger");
  const blockedRows = rows.filter(row => row.stage === "offboarding");
  const ownerRows = rows.filter(row => row.stage === "owner review");
  const staleRows = rows.filter(row => row.stage === "stale access");
  const taskRows = accessHandoffTaskRows(rows);
  return `<div class="activity-list access-handoff-owner">
    <div class="copy-status">
      <small>Последняя передача доступов: ${escapeAttribute(accessHandoffSummary(state.accessHandoffCopyStatus || []))}</small>
      <span>${accessHandoffTaskStatusLine()}</span>
      <button class="button button-secondary" data-copy-access-handoff type="button">Скопировать передачу</button>
      ${taskRows.length ? `<button class="button" data-create-access-handoff-tasks type="button">Создать access tasks</button>` : ""}
    </div>
    <div class="mini-metrics">
      <article><span>К действию</span><strong>${actionRows.length}</strong><small>owner review, onboarding/offboarding, stale access</small></article>
      <article><span>Offboarding</span><strong>${blockedRows.length}</strong><small>проверить сессии и старые ссылки</small></article>
      <article><span>Owner review</span><strong>${ownerRows.length}</strong><small>минимизировать owner-доступ</small></article>
      <article><span>Stale access</span><strong>${staleRows.length}</strong><small>45+ дней без входа</small></article>
    </div>
    ${rows.map(row => `
      <div class="activity-row action-row ${row.risk}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.role)} · ${escapeAttribute(row.status)} · ${escapeAttribute(row.stage)} · ${escapeAttribute(row.lastLogin)}</span>
        <small>${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)}</small>
        ${row.canEdit ? `<button class="button button-secondary" data-edit-user="${row.user.id}" type="button">Настроить</button>` : ""}
      </div>
    `).join("") || `<div class="empty-state"><strong>Нет сотрудников</strong><span>Добавь сотрудника только после решения owner.</span></div>`}
  </div>`;
}

function accessContent() {
  const permissions = [
    ["Собственник", "все клиенты", "все финансы", "все задачи", "доступы и API"],
    ["Куратор", "свои ученики", "нет кассы", "свои задачи", "прогресс и сообщения"],
    ["Продажи", "лиды и оплаты", "pipeline", "задачи продаж", "источники и UTM"],
    ["Методолог", "ученики в обучении", "нет кассы", "задачи обучения", "прогресс и контент"],
  ];
  return `
    ${roleAccessPanel()}
    ${panel("Ревизия доступов owner", "Кого проверить перед выдачей или отзывом роли", accessReviewPanel())}
    ${panel("Передача доступов owner", "Onboarding, offboarding и первый вход без копирования секретов", accessHandoffPanel())}
    <section class="table-card">
      <div class="section-title">
        <div><h2>Сотрудники и доступы</h2><p>Реальные аккаунты, роли и статус входа</p></div>
        <button class="button" id="addUserBtn" type="button">Добавить сотрудника</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Сотрудник</th><th>Логин</th><th>Роль</th><th>Статус</th><th></th></tr></thead>
          <tbody>${state.users.map(user => `
            <tr>
              <td><strong>${escapeAttribute(user.name)}</strong></td>
              <td>${escapeAttribute(user.login)}</td>
              <td>${roleLabel(user.role)}</td>
              <td><span class="chip ${user.active ? "done" : "danger"}">${user.active ? "Активен" : "Заблокирован"}</span></td>
              <td class="row-actions">
                <button class="button button-secondary" data-edit-user="${user.id}" type="button">Настроить</button>
                <button class="button button-secondary" data-reset-user="${user.id}" type="button">Сброс-ссылка</button>
                ${user.id === state.currentUser?.id ? "" : `<button class="icon-button" data-toggle-user="${user.id}" type="button" aria-label="${user.active ? "Заблокировать" : "Включить"}" title="${user.active ? "Заблокировать" : "Включить"}">${user.active ? "⊘" : "✓"}</button>`}
              </td>
            </tr>
          `).join("") || `<tr><td colspan="5">${empty()}</td></tr>`}</tbody>
        </table>
      </div>
    </section>
    <section class="table-card">
      <div class="section-title"><div><h2>Матрица прав</h2><p>RBAC для production API</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Роль</th><th>Клиенты</th><th>Финансы</th><th>Задачи</th><th>Разрешения</th></tr></thead>
          <tbody>${permissions.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    </section>
    <section class="grid-2">${panel("API guard", "Проверка на каждом запросе", apiGuardPanel())}${panel("Журнал аудита", "Кто что сделал", auditPanel())}</section>
  `;
}

function roleLabel(role) {
  return roles[role]?.label || role;
}

function apiGuardPanel() {
  return `<div class="activity-list">
    <div class="activity-row"><strong>Сессия</strong><span>работает</span><small>HttpOnly cookie · срок ${12} часов</small></div>
    <div class="activity-row"><strong>Серверные роли</strong><span>работают</span><small>куратор видит только своих учеников</small></div>
    <div class="activity-row"><strong>Журнал аудита</strong><span>работает</span><small>вход, клиенты, импорт, задачи, AI-действия</small></div>
  </div>`;
}

function auditPanel() {
  const rows = state.audit.slice(0, 5);
  return `<div class="activity-list">${rows.map(row => `<div class="activity-row"><strong>${row.actor}</strong><span>${row.action}</span><small>${row.detail}</small></div>`).join("") || "<div class='empty-state'><strong>Пока пусто</strong><span>AI-действия появятся здесь.</span></div>"}</div>`;
}

function financeBars() {
  const categories = [["Продажи", totalPaid()], ["Маркетинг", totalPaid() * .11], ["Кураторы", totalPaid() * .09], ["Методология", totalPaid() * .05], ["Сервисы", totalPaid() * .03]];
  const revenue = Math.max(totalPaid(), 1);
  return `<div class="bars">${categories.map(([name, amount]) => `<div class="bar-row"><strong>${name}</strong><span>${money.format(amount)}</span><i style="--pct:${Math.max(8, amount / revenue * 100)}%"></i></div>`).join("")}</div>`;
}

function calendarList() {
  return `<div class="activity-list">
    <div class="activity-row"><strong>Реклама</strong><span>${money.format(120000)}</span><small>завтра · высокий приоритет</small></div>
    <div class="activity-row"><strong>Кураторы</strong><span>${money.format(280000)}</span><small>пятница · обязательство</small></div>
    <div class="activity-row"><strong>Сервисы</strong><span>${money.format(42000)}</span><small>на неделе · автоплатёж</small></div>
  </div>`;
}

function taskBoard() {
  const visibleTasks = filteredTasks();
  const totalCount = state.tasks.length;
  const scopeCount = scopedTasksByDue().length;
  const searchCount = searchedTasks(scopedTasksByDue()).length;
  const columns = [
    ["todo", "Нужно сделать"],
    ["doing", "В работе"],
    ["done", "Готово"],
  ];
  return `<section class="panel" id="taskQueue">
    <div class="section-head">
      <div>
        <span class="eyebrow">${activeTaskFilterLabel()}</span>
        <h2>Показано ${visibleTasks.length} из ${totalCount} задач</h2>
      </div>
      <div class="task-board-controls">
        <label>Ответственный
          <select data-task-assignee-filter>
            ${taskAssigneeOptions().map(name => `<option value="${escapeAttribute(name)}" ${state.taskAssigneeFilter === name ? "selected" : ""}>${name === "all" ? "Все" : escapeAttribute(name)}</option>`).join("")}
          </select>
        </label>
        <div class="task-due-filters" aria-label="Сроки задач">
          ${taskDueFilterOptions().map(option => `
            <button class="task-due-filter ${state.taskDueFilter === option.id ? "active" : ""}" data-task-due-filter="${option.id}" type="button">
              ${option.label}<span>${option.value}</span>
            </button>
          `).join("")}
        </div>
        <button class="button button-secondary" data-copy-day-plan type="button">Скопировать план</button>
        <button class="button button-secondary" data-copy-week-plan type="button">Скопировать неделю</button>
        <button class="button button-secondary" data-reset-task-filters type="button">Сбросить фильтр</button>
      </div>
    </div>
    ${taskActiveFilterBar(visibleTasks.length, totalCount, scopeCount, searchCount)}
    <div class="task-list">
      ${visibleTasks.map(task => `
        <button class="task-card task-row-card" data-client="${task.clientId}" type="button">
          <strong>${task.title}</strong>
          <span>${task.client || "Без клиента"} · ${task.assignee || "Без ответственного"}</span>
          <small>${task.assignee || "Без ответственного"} · ${task.due || task.dueAt || "Без срока"} · ${task.priority === "high" ? "Высокий" : "Обычный"}</small>
          ${taskHygieneNote(task)}
          ${taskResultNote(task)}
          ${taskMovementNote(task)}
          ${taskStatusActions(task)}
        </button>
      `).join("") || taskEmptyState()}
    </div>
    <div class="kanban">${columns.map(([status, label]) => `
    <article class="kanban-column">
      <span>${label}</span>
      ${visibleTasks.filter(task => task.status === status).map(task => `
        <button class="task-card" data-client="${task.clientId}" type="button">
          <strong>${task.title}</strong>
          <small>${task.client || "Без клиента"}</small>
          <small>${task.assignee || "Без ответственного"} · ${task.due || task.dueAt || "Без срока"} · ${task.priority === "high" ? "Высокий" : "Обычный"}</small>
          ${taskHygieneNote(task)}
          ${taskResultNote(task)}
          ${taskMovementNote(task)}
          ${taskStatusActions(task)}
        </button>
      `).join("") || `<div class="empty-state compact"><strong>Пусто</strong><span>Нет задач в этой колонке.</span></div>`}
    </article>
  `).join("")}</div></section>`;
}

function taskActiveFilterBar(visibleCount, totalCount, scopeCount, searchCount) {
  const assignee = state.taskAssigneeFilter === "all" ? "Все ответственные" : state.taskAssigneeFilter;
  const hiddenCount = Math.max(totalCount - visibleCount, 0);
  const chips = [
    ["Тип", activeTaskFilterLabel()],
    ["Срок", taskDueFilterLabel()],
    ["Ответственный", assignee],
    ["Всего в базе", totalCount],
    ["Скрыто", hiddenCount],
  ];
  if (state.taskHandoffFocus) chips.splice(3, 0, ["Передача", taskHandoffFocusLabel()]);
  const query = taskSearchQuery();
  if (query) chips.push(["Поиск", query], ["После поиска", searchCount]);
  return `<div class="task-active-filter-bar">
    <div>
      <span>Текущий срез</span>
      <strong>${visibleCount} задач в списке</strong>
      <small>${totalCount} всего · ${hiddenCount} скрыто фильтрами · ${scopeCount} после срока и ответственного</small>
    </div>
    <div class="task-active-filter-chips">
      ${chips.map(([label, value]) => `<span>${label}: <b>${escapeAttribute(value)}</b></span>`).join("")}
    </div>
  </div>`;
}

function taskEmptyState() {
  return `<div class="empty-state task-empty-state">
    <strong>По текущим фильтрам задач нет</strong>
    <span>Проверь срок, ответственного или KPI-фильтр. Для полного списка нажми сброс.</span>
    <button class="button button-secondary" data-reset-task-filters type="button">Показать все задачи</button>
  </div>`;
}

function taskStatusActions(task) {
  const ownerSuggestion = taskNeedsOwnerAssignment(task) ? taskOwnerSuggestion(task) : null;
  const dueSuggestion = taskNeedsDueSuggestion(task) ? taskDueSuggestion(task) : null;
  const clientSuggestion = taskNeedsClientSuggestion(task) ? taskClientSuggestion(task) : null;
  const ownerTodayProofAction = taskIsOwnerToday(task) && task.status !== "done" ? ownerTodayProofSuggestion(task) : null;
  const actions = [
    ["todo", "В очередь"],
    ["doing", "В работу"],
    ["done", "Готово"],
  ].filter(([status]) => status !== task.status);
  return `<span class="task-actions">${ownerSuggestion ? `
    <span class="task-status-action" data-task-owner-suggest="${escapeAttribute(task.id)}" data-task-owner="${escapeAttribute(ownerSuggestion.owner)}">Назначить: ${escapeAttribute(ownerSuggestion.owner)}</span>
  ` : ""}${dueSuggestion ? `
    <span class="task-status-action" data-task-due-suggest="${escapeAttribute(task.id)}" data-task-due-at="${escapeAttribute(dueSuggestion.dueAt)}" data-task-due-label="${escapeAttribute(dueSuggestion.due)}">Срок: ${escapeAttribute(dueSuggestion.shortLabel)}</span>
  ` : ""}${clientSuggestion ? `
    <span class="task-status-action" data-task-client-suggest="${escapeAttribute(task.id)}" data-task-client-id="${escapeAttribute(clientSuggestion.client.id)}" data-task-client-name="${escapeAttribute(clientSuggestion.client.name)}">Клиент: ${escapeAttribute(clientSuggestion.client.name)}</span>
  ` : ""}${ownerTodayProofAction ? `
    <span class="task-status-action success" data-owner-today-proof-close="${escapeAttribute(task.id)}">Закрыть proof</span>
  ` : ""}${actions.map(([status, label]) => `
    <span class="task-status-action ${status === "done" ? "success" : ""}" data-task-status="${status}" data-task-id="${escapeAttribute(task.id)}">${label}</span>
  `).join("")}<span class="task-status-action" data-task-result="${escapeAttribute(task.id)}">${task.result ? "Изменить результат" : "Записать результат"}</span></span>`;
}

function taskResultNote(task) {
  const result = String(task.result || "").trim();
  if (!result) {
    return `<small class="task-result muted">Результат ещё не записан</small>`;
  }
  return `<small class="task-result">Результат: ${escapeAttribute(result)}</small>`;
}

function taskHygieneGaps(task = {}) {
  const gaps = [];
  const assignee = String(task.assignee || "").trim();
  const due = String(task.dueAt || task.due || "").trim();
  const clientName = String(task.client || "").trim();
  const clientId = String(task.clientId || "").trim();
  if (!assignee || assignee === "Без ответственного") gaps.push("ответственный");
  if (!due) gaps.push("срок");
  if ((!clientName || clientName === "Без клиента") && !clientId) gaps.push("клиент");
  return gaps;
}

function taskNeedsHygiene(task = {}) {
  return task.status !== "done" && taskHygieneGaps(task).length > 0;
}

function taskHygieneTasks() {
  return taskVisibleBaseTasks()
    .filter(taskNeedsHygiene)
    .filter(task => task.status !== "done");
}

function taskNeedsOwnerAssignment(task = {}) {
  return taskNeedsHygiene(task) && taskHygieneGaps(task).includes("ответственный");
}

function taskNeedsDueSuggestion(task = {}) {
  return taskNeedsHygiene(task) && taskHygieneGaps(task).includes("срок");
}

function taskNeedsClientSuggestion(task = {}) {
  return taskNeedsHygiene(task) && taskHygieneGaps(task).includes("клиент");
}

function taskLinkedClient(task = {}) {
  const clientId = Number(task.clientId || 0);
  if (clientId) {
    return state.clients.find(item => Number(item.id) === clientId) || null;
  }
  const clientName = String(task.client || "").trim().toLowerCase();
  if (!clientName || clientName === "без клиента") return null;
  return state.clients.find(item => String(item.name || "").trim().toLowerCase() === clientName) || null;
}

function taskSuggestionContext(task = {}) {
  const title = String(task.title || "").toLowerCase();
  const client = taskLinkedClient(task);
  const curator = String(client?.curator || "").trim();
  const stage = String(client?.stage || "").trim();
  const paymentSignals = ["оплат", "счет", "счёт", "invoice", "yookassa", "лид", "квалифиц", "заявк", "продаж"];
  const learningSignals = ["урок", "обуч", "учен", "ученик", "прогресс", "куран", "quran", "возврат"];
  const marketingSignals = ["utm", "маркет", "трафик", "реклам", "событ", "бот", "интеграц"];
  return {
    title,
    client,
    curator,
    stage,
    paymentSignals,
    learningSignals,
    marketingSignals,
  };
}

function taskSuggestionWords(value = "") {
  const stopWords = new Set([
    "для", "надо", "нужно", "задача", "задачи", "клиент", "клиента",
    "ученик", "ученика", "лид", "лида", "урок", "оплата", "оплате",
    "проверить", "созвон", "связаться", "написать", "отправить", "сделать",
    "вернуть", "дожать", "новый", "повторно", "срочно", "сегодня", "завтра",
  ]);
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, " ")
    .split(/\s+/)
    .map(word => word.trim())
    .filter(word => word.length >= 3 && !stopWords.has(word));
}

function taskOwnerSuggestion(task = {}) {
  const {
    title,
    client,
    curator,
    stage,
    paymentSignals,
    learningSignals,
    marketingSignals,
  } = taskSuggestionContext(task);
  if (
    paymentSignals.some(signal => title.includes(signal))
    || ["Ожидает оплату", "Лид", "Новый лид"].includes(stage)
  ) {
    return { owner: "Продажи", reason: "задача связана с оплатой или новым лидом" };
  }
  if (
    curator
    && curator !== "Не назначен"
    && (
      learningSignals.some(signal => title.includes(signal))
      || client?.risk
      || clientProgress(client) < 45
    )
  ) {
    return { owner: curator, reason: "по клиенту уже есть куратор и нужен учебный follow-up" };
  }
  if (curator && curator !== "Не назначен") {
    return { owner: curator, reason: "использован куратор клиента как ближайший владелец" };
  }
  if (marketingSignals.some(signal => title.includes(signal))) {
    return { owner: "Рашид", reason: "маркетинг и интеграции сейчас замкнуты на owner-контур" };
  }
  return { owner: "Рашид", reason: "задача без владельца требует owner-разбора" };
}

function taskSuggestedDueValue(daysAhead = 0) {
  const target = new Date();
  target.setHours(0, 0, 0, 0);
  target.setDate(target.getDate() + daysAhead);
  const dueAt = target.toISOString().slice(0, 10);
  if (daysAhead === 0) return { dueAt, due: "Сегодня", shortLabel: "сегодня" };
  if (daysAhead === 1) return { dueAt, due: "Завтра", shortLabel: "завтра" };
  const shortLabel = target.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  return { dueAt, due: shortLabel, shortLabel };
}

function taskDueSuggestion(task = {}) {
  const {
    title,
    client,
    stage,
    paymentSignals,
    learningSignals,
    marketingSignals,
  } = taskSuggestionContext(task);
  if (
    task.priority === "high"
    || paymentSignals.some(signal => title.includes(signal))
    || ["Ожидает оплату", "Лид", "Новый лид"].includes(stage)
  ) {
    return {
      ...taskSuggestedDueValue(0),
      reason: "оплаты, новые лиды и high-priority задачи нельзя оставлять без срока до конца дня",
    };
  }
  if (
    learningSignals.some(signal => title.includes(signal))
    || client?.risk
    || clientProgress(client) < 45
  ) {
    return {
      ...taskSuggestedDueValue(1),
      reason: "учебный или риск-контур требует следующего касания максимум на завтра",
    };
  }
  if (!String(task.client || "").trim() && !String(task.clientId || "").trim()) {
    return {
      ...taskSuggestedDueValue(2),
      reason: "задачу без клиента нужно быстро привязать к контексту или закрыть как лишнюю",
    };
  }
  if (marketingSignals.some(signal => title.includes(signal))) {
    return {
      ...taskSuggestedDueValue(2),
      reason: "маркетинговые и интеграционные задачи лучше закрывать в ближайшие два дня",
    };
  }
  return {
    ...taskSuggestedDueValue(3),
    reason: "у owner-очереди без срока должен появиться понятный ближайший дедлайн на этой неделе",
  };
}

function taskClientSuggestion(task = {}) {
  if (!taskNeedsClientSuggestion(task)) return null;
  const {
    title,
    stage,
    paymentSignals,
    learningSignals,
  } = taskSuggestionContext(task);
  const titleWords = taskSuggestionWords([
    task.title,
    task.detail,
    task.result,
    task.description,
  ].join(" "));
  const assignee = String(task.assignee || "").trim();
  const candidates = state.clients
    .map(client => {
      const name = String(client.name || "").trim();
      if (!name) return null;
      const normalizedName = name.toLowerCase();
      const nameWords = taskSuggestionWords(name);
      const matchedWords = nameWords.filter(word => titleWords.includes(word));
      let score = 0;
      const reasons = [];
      if (title.includes(normalizedName)) {
        score += 8;
        reasons.push("имя клиента уже есть в задаче");
      } else if (matchedWords.length >= 2) {
        score += 6;
        reasons.push("название задачи совпадает с именем клиента");
      } else if (matchedWords.length === 1) {
        score += 2;
        reasons.push(`в задаче есть слово ${matchedWords[0]}`);
      }
      if (assignee && assignee === String(client.curator || "").trim()) {
        score += 1;
        reasons.push("ответственный совпадает с куратором");
      }
      if (
        paymentSignals.some(signal => title.includes(signal))
        && ["Ожидает оплату", "Лид", "Новый лид"].includes(String(client.stage || "").trim())
      ) {
        score += 2;
        reasons.push("клиент в оплате или лидовом контуре");
      }
      if (
        learningSignals.some(signal => title.includes(signal))
        && assignee
        && assignee === String(client.curator || "").trim()
      ) {
        score += 2;
        reasons.push("учебная задача совпадает с кураторским контуром");
      }
      if (task.priority === "high" && String(client.status || "").trim() === "Ожидает") {
        score += 1;
        reasons.push("у клиента есть незакрытое ожидание");
      }
      if (!matchedWords.length && !title.includes(normalizedName) && !reasons.length) return null;
      return { client, score, reasons };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || String(a.client.name || "").localeCompare(String(b.client.name || ""), "ru"));
  const best = candidates[0];
  const runnerUp = candidates[1];
  if (!best || best.score < 4) return null;
  if (runnerUp && best.score - runnerUp.score < 2) return null;
  const reason = best.reasons[0]
    || "это наиболее вероятный клиент по названию задачи";
  if (
    stage
    && ["Ожидает оплату", "Лид", "Новый лид"].includes(stage)
    && !reason.includes("оплат")
    && paymentSignals.some(signal => title.includes(signal))
  ) {
    return { client: best.client, reason: `${reason}; задача про оплату или лид` };
  }
  return { client: best.client, reason };
}

function taskOwnerSuggestionSummary(task = {}) {
  if (!taskNeedsOwnerAssignment(task)) return "";
  const suggestion = taskOwnerSuggestion(task);
  return `Назначить: ${suggestion.owner} · ${suggestion.reason}`;
}

function taskDueSuggestionSummary(task = {}) {
  if (!taskNeedsDueSuggestion(task)) return "";
  const suggestion = taskDueSuggestion(task);
  return `Поставить срок: ${suggestion.due} · ${suggestion.reason}`;
}

function taskClientSuggestionSummary(task = {}) {
  if (!taskNeedsClientSuggestion(task)) return "";
  const suggestion = taskClientSuggestion(task);
  if (!suggestion) return "";
  return `Привязать к клиенту: ${suggestion.client.name} · ${suggestion.reason}`;
}

function taskClientManualGuidance(task = {}) {
  if (!taskNeedsClientSuggestion(task) || taskClientSuggestion(task)) return "";
  const title = String(task.title || "").trim();
  const assignee = String(task.assignee || "").trim();
  if (!title) return "Уточнить клиента вручную: в задаче нет имени или сильного совпадения с CRM";
  if (!assignee || assignee === "Без ответственного") {
    return "Уточнить клиента вручную после назначения ответственного";
  }
  return "Уточнить клиента вручную: безопасного совпадения с CRM не найдено";
}

function taskHygieneSummary(task = {}) {
  const gaps = taskHygieneGaps(task);
  return gaps.length ? `Проверить: ${gaps.join(", ")}` : "Гигиена заполнена";
}

function taskHygieneNote(task = {}) {
  if (!taskNeedsHygiene(task)) return "";
  const ownerLine = taskOwnerSuggestionSummary(task);
  const dueLine = taskDueSuggestionSummary(task);
  const clientLine = taskClientSuggestionSummary(task);
  const manualClientLine = taskClientManualGuidance(task);
  return `<small class="task-result muted">${taskHygieneSummary(task)}</small>${ownerLine ? `<small class="task-result muted">Подсказка владельца: ${escapeAttribute(ownerLine)}</small>` : ""}${dueLine ? `<small class="task-result muted">Подсказка по сроку: ${escapeAttribute(dueLine)}</small>` : ""}${clientLine ? `<small class="task-result muted">Подсказка по клиенту: ${escapeAttribute(clientLine)}</small>` : ""}${manualClientLine ? `<small class="task-result muted">Ручная проверка клиента: ${escapeAttribute(manualClientLine)}</small>` : ""}`;
}

function filteredTasks() {
  const filter = state.taskFilter || "all";
  const tasks = taskVisibleBaseTasks();
  if (filter === "open") return tasks.filter(task => task.status !== "done");
  if (filter === "high") return tasks.filter(task => task.priority === "high");
  if (filter === "today") return tasks.filter(task => task.due === "Сегодня" || task.dueAt === "Сегодня");
  if (filter === "owner-today") return tasks.filter(taskIsOwnerToday);
  if (filter === "stale") return tasks.filter(taskIsStale);
  if (filter === "no-result") return tasks.filter(task => !String(task.result || "").trim());
  if (filter === "hygiene") return tasks.filter(taskNeedsHygiene);
  return tasks;
}

function taskSearchQuery() {
  return state.query.trim().toLowerCase();
}

function searchedTasks(tasks) {
  const query = taskSearchQuery();
  if (!query) return tasks;
  return tasks.filter(task => [
    task.title,
    task.client,
    task.assignee,
    task.due,
    task.dueAt,
    task.priority,
    task.status,
    task.result,
    task.clientId,
  ].join(" ").toLowerCase().includes(query));
}

function taskVisibleBaseTasks() {
  return searchedTasks(scopedTasksByHandoff(scopedTasksByDue()));
}

function scopedTasksByAssignee() {
  const assignee = state.taskAssigneeFilter || "all";
  if (assignee === "all") return [...state.tasks];
  return state.tasks.filter(task => (task.assignee || "Без ответственного") === assignee);
}

function scopedTasksByDue() {
  return scopedTasksByAssignee().filter(taskMatchesDueFilter);
}

function scopedTasksByHandoff(tasks) {
  const focus = String(state.taskHandoffFocus || "").trim();
  if (!focus) return tasks;
  return tasks.filter(task => taskHygieneHandoffTarget(task).owner === focus);
}

function taskHandoffFocusLabel() {
  return state.taskHandoffFocus ? `получатель: ${state.taskHandoffFocus}` : "все получатели";
}

function taskDueFilterOptions() {
  const tasks = scopedTasksByAssignee();
  return [
    { id: "all", label: "Все сроки", value: tasks.length },
    { id: "today", label: "Сегодня", value: tasks.filter(taskIsToday).length },
    { id: "late", label: "Просрочено", value: tasks.filter(taskIsLate).length },
    { id: "week", label: "На неделе", value: tasks.filter(taskIsThisWeek).length },
  ];
}

function taskMatchesDueFilter(task) {
  const filter = state.taskDueFilter || "all";
  if (filter === "today") return taskIsToday(task);
  if (filter === "late") return taskIsLate(task);
  if (filter === "week") return taskIsThisWeek(task);
  return true;
}

function taskDueFilterLabel() {
  return taskDueFilterOptions().find(option => option.id === state.taskDueFilter)?.label || "Все сроки";
}

function taskAssigneeOptions() {
  const names = [...new Set(state.tasks.map(task => task.assignee || "Без ответственного"))]
    .sort((a, b) => a.localeCompare(b, "ru"));
  return ["all", ...names];
}

function activeTaskFilterLabel() {
  return taskFilterOptions().find(option => option.id === state.taskFilter)?.label || "Все задачи";
}

function taskDayPlanText() {
  const tasks = filteredTasks();
  const totalCount = state.tasks.length;
  const scopeCount = scopedTasksByDue().length;
  const searchCount = searchedTasks(scopedTasksByDue()).length;
  const hiddenCount = Math.max(totalCount - tasks.length, 0);
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    `IQ Barakah CRM · план задач`,
    `Фильтр: ${activeTaskFilterLabel()} · срок: ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    `Срез: показано ${tasks.length} из ${totalCount} · скрыто ${hiddenCount} · после срока/ответственного ${scopeCount}`,
    query ? `Поиск: ${query} · после поиска ${searchCount}` : `Поиск: не задан`,
    "",
  ];
  if (!tasks.length) {
    lines.push("Задач по текущему фильтру нет.");
    lines.push("Сбрось фильтры или поиск в CRM, чтобы увидеть полный список.");
    return lines.join("\n");
  }
  tasks.slice(0, 20).forEach((task, index) => {
    const priority = task.priority === "high" ? "высокий" : "обычный";
    const result = String(task.result || "").trim();
    lines.push(`${index + 1}. ${task.title}`);
    lines.push(`   Ответственный: ${task.assignee || "не указан"} · срок: ${task.due || task.dueAt || "не указан"} · приоритет: ${priority}`);
    lines.push(`   Клиент: ${task.client || "без клиента"} · статус: ${taskStatusLabel(task.status)}`);
    lines.push(`   Гигиена: ${taskHygieneSummary(task)}`);
    if (taskNeedsOwnerAssignment(task)) lines.push(`   Подсказка владельца: ${taskOwnerSuggestionSummary(task)}`);
    if (taskNeedsDueSuggestion(task)) lines.push(`   Подсказка по сроку: ${taskDueSuggestionSummary(task)}`);
    if (taskNeedsClientSuggestion(task) && taskClientSuggestion(task)) lines.push(`   Подсказка по клиенту: ${taskClientSuggestionSummary(task)}`);
    if (taskClientManualGuidance(task)) lines.push(`   Ручная проверка клиента: ${taskClientManualGuidance(task)}`);
    lines.push(`   Результат: ${result || "не записан"}`);
    lines.push(`   Движение: ${taskMovementSummary(task)}`);
  });
  if (tasks.length > 20) lines.push(`...ещё ${tasks.length - 20} задач в CRM`);
  return lines.join("\n");
}

function taskDueValue(task = {}) {
  return String(task.dueAt || task.due || "").trim();
}

function formatTaskWeekDate(date) {
  return date.toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function taskDueMeta(task = {}) {
  const raw = taskDueValue(task);
  const normalized = raw.toLowerCase();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const oneDay = 24 * 60 * 60 * 1000;
  if (!raw) {
    return { group: "Без срока", label: "без срока", sortKey: 90 * oneDay };
  }
  if (taskIsLate(task)) {
    return { group: "Просрочено", label: raw, sortKey: -oneDay };
  }
  if (taskIsToday(task)) {
    return { group: "Сегодня", label: raw, sortKey: 0 };
  }
  if (["завтра", "tomorrow"].includes(normalized)) {
    return { group: "Завтра", label: raw, sortKey: oneDay };
  }
  const parsed = Date.parse(raw);
  if (Number.isFinite(parsed)) {
    const dueDate = new Date(parsed);
    dueDate.setHours(0, 0, 0, 0);
    const delta = dueDate.getTime() - today.getTime();
    if (delta === oneDay) {
      return { group: "Завтра", label: formatTaskWeekDate(dueDate), sortKey: delta };
    }
    if (delta > oneDay && delta <= oneDay * 7) {
      return { group: formatTaskWeekDate(dueDate), label: formatTaskWeekDate(dueDate), sortKey: delta };
    }
    if (delta > oneDay * 7) {
      return { group: "Позже", label: formatTaskWeekDate(dueDate), sortKey: delta };
    }
  }
  if (normalized.includes("недел")) {
    return { group: "На неделе", label: raw, sortKey: 6 * oneDay };
  }
  return { group: "Без точной даты", label: raw, sortKey: 30 * oneDay };
}

function taskPlanPriorityWeight(task = {}) {
  return task.priority === "high" ? 0 : 1;
}

function taskWeekPlanGroups(tasks) {
  const groups = new Map();
  tasks.forEach(task => {
    const key = task.assignee || "Без ответственного";
    const row = groups.get(key) || { name: key, tasks: [], late: 0, high: 0 };
    row.tasks.push(task);
    if (taskIsLate(task)) row.late += 1;
    if (task.priority === "high") row.high += 1;
    groups.set(key, row);
  });
  return [...groups.values()]
    .sort((a, b) => b.late - a.late || b.high - a.high || b.tasks.length - a.tasks.length || a.name.localeCompare(b.name, "ru"))
    .map(group => ({
      ...group,
      tasks: [...group.tasks].sort((a, b) => {
        const aMeta = taskDueMeta(a);
        const bMeta = taskDueMeta(b);
        return aMeta.sortKey - bMeta.sortKey
          || taskPlanPriorityWeight(a) - taskPlanPriorityWeight(b)
          || String(a.assignee || "").localeCompare(String(b.assignee || ""), "ru")
          || String(a.title || "").localeCompare(String(b.title || ""), "ru");
      }),
    }));
}

function taskWeekPlanText() {
  const tasks = filteredTasks().filter(task => task.status !== "done");
  const totalCount = state.tasks.length;
  const scopeCount = scopedTasksByDue().length;
  const searchCount = searchedTasks(scopedTasksByDue()).length;
  const hiddenCount = Math.max(totalCount - tasks.length, 0);
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    `IQ Barakah CRM · недельный план задач`,
    `Срез: ${activeTaskFilterLabel()} · срок: ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    `Показано ${tasks.length} открытых из ${totalCount} · скрыто ${hiddenCount} · после срока/ответственного ${scopeCount}`,
    query ? `Поиск: ${query} · после поиска ${searchCount}` : `Поиск: не задан`,
    "",
  ];
  if (!tasks.length) {
    lines.push("Открытых задач по текущему срезу нет.");
    lines.push("Сбрось фильтры или поиск в CRM, чтобы собрать недельный план.");
    return lines.join("\n");
  }
  taskWeekPlanGroups(tasks).forEach(group => {
    lines.push(`${group.name} · ${group.tasks.length} задач${group.late ? ` · ${group.late} просрочено` : ""}`);
    group.tasks.forEach((task, index) => {
      const due = taskDueMeta(task).label || taskDueValue(task) || "без срока";
      const result = String(task.result || "").trim();
      lines.push(`${index + 1}. ${task.title}`);
      lines.push(`   Ответственный: ${task.assignee || "не указан"} · срок: ${due} · приоритет: ${task.priority === "high" ? "высокий" : "обычный"}`);
      lines.push(`   Клиент: ${task.client || "без клиента"} · статус: ${taskStatusLabel(task.status)}`);
      lines.push(`   Гигиена: ${taskHygieneSummary(task)}`);
      if (taskNeedsOwnerAssignment(task)) lines.push(`   Подсказка владельца: ${taskOwnerSuggestionSummary(task)}`);
      if (taskNeedsDueSuggestion(task)) lines.push(`   Подсказка по сроку: ${taskDueSuggestionSummary(task)}`);
      if (taskNeedsClientSuggestion(task) && taskClientSuggestion(task)) lines.push(`   Подсказка по клиенту: ${taskClientSuggestionSummary(task)}`);
      if (taskClientManualGuidance(task)) lines.push(`   Ручная проверка клиента: ${taskClientManualGuidance(task)}`);
      lines.push(`   Результат: ${result || "не записан"}`);
      lines.push(`   Движение: ${taskMovementSummary(task)}`);
    });
    lines.push("");
  });
  return lines.join("\n").trim();
}

function taskHygieneReviewRows() {
  return taskVisibleBaseTasks()
    .filter(taskNeedsHygiene)
    .filter(task => task.status !== "done")
    .map(task => {
      const gaps = taskHygieneGaps(task);
      const manualClient = taskClientManualGuidance(task);
      const owner = taskOwnerSuggestionSummary(task);
      const due = taskDueSuggestionSummary(task);
      const client = taskClientSuggestionSummary(task);
      const nextAction = manualClient
        ? `Ручная проверка клиента: ${manualClient}`
        : client
          ? `Привязать клиента: ${client}`
          : owner
            ? `Назначить владельца: ${owner}`
            : due
              ? `Поставить срок: ${due}`
              : `Проверить: ${taskHygieneSummary(task)}`;
      return {
        task,
        gaps,
        nextAction,
        score: (taskIsLate(task) ? 50 : 0)
          + (taskIsStale(task) ? 30 : 0)
          + (task.priority === "high" ? 20 : 0)
          + (manualClient ? 12 : 0)
          + gaps.length * 5,
      };
    })
    .sort((a, b) => b.score - a.score || b.gaps.length - a.gaps.length || String(a.task.title || "").localeCompare(String(b.task.title || ""), "ru"));
}

function taskHygieneReviewPanel() {
  const rows = taskHygieneReviewRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>Гигиена задач закрыта</strong><span>В текущем срезе нет открытых задач без владельца, срока или клиента.</span></div>`;
  }
  const manualCount = rows.filter(row => taskClientManualGuidance(row.task)).length;
  return `<div class="activity-list hygiene-review-list">
    <div class="activity-row workload-row ${manualCount ? "warning" : ""}">
      <strong>${rows.length} задач требуют управленческой настройки</strong>
      <span>${manualCount ? `${manualCount} ручная проверка клиента` : "без ручной привязки клиента"}</span>
      <small>Сортировка: просрочено, без движения, высокий приоритет, ручная привязка, число пропусков.</small>
      <button class="button button-secondary" data-copy-hygiene-review type="button">Скопировать разбор</button>
    </div>
    ${rows.slice(0, 8).map(({ task, gaps, nextAction }) => `
      <div class="activity-row workload-row ${taskIsLate(task) ? "danger" : taskIsStale(task) || task.priority === "high" ? "warning" : ""}">
        <strong>${escapeAttribute(task.title || "Задача")}</strong>
        <span>${escapeAttribute(task.assignee || "Без ответственного")} · ${escapeAttribute(task.due || task.dueAt || "Без срока")}</span>
        <small>${escapeAttribute(gaps.join(", "))} · ${escapeAttribute(nextAction)}</small>
        <button class="button button-secondary" data-task-assignee-focus="${escapeAttribute(task.assignee || "Без ответственного")}" data-task-hygiene-focus="true" type="button">Показать</button>
      </div>
    `).join("")}
  </div>`;
}

function taskHygieneReviewText() {
  const rows = taskHygieneReviewRows();
  const totalCount = state.tasks.length;
  const scopeCount = scopedTasksByDue().length;
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · разбор гигиены задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    `Найдено ${rows.length} hygiene-задач из ${totalCount} · после срока/ответственного ${scopeCount}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    "",
  ];
  if (!rows.length) {
    lines.push("В текущем срезе нет открытых задач без владельца, срока или клиента.");
    return lines.join("\n");
  }
  rows.slice(0, 20).forEach(({ task, gaps, nextAction }, index) => {
    lines.push(`${index + 1}. ${task.title}`);
    lines.push(`   Пропуски: ${gaps.join(", ")}`);
    lines.push(`   Ответственный: ${task.assignee || "не указан"} · срок: ${task.due || task.dueAt || "не указан"} · клиент: ${task.client || "без клиента"}`);
    lines.push(`   Следующее действие: ${nextAction}`);
  });
  if (rows.length > 20) lines.push(`...ещё ${rows.length - 20} задач в CRM`);
  return lines.join("\n");
}

function taskHygieneHandoffTarget(task = {}) {
  const ownerSuggestion = taskOwnerSuggestion(task);
  const currentAssignee = String(task.assignee || "").trim();
  const assignee = currentAssignee && currentAssignee !== "Без ответственного"
    ? currentAssignee
    : ownerSuggestion.owner;
  if (taskNeedsOwnerAssignment(task)) {
    return {
      owner: ownerSuggestion.owner,
      reason: ownerSuggestion.reason,
      action: `назначить ответственного: ${ownerSuggestion.owner}`,
    };
  }
  if (taskNeedsDueSuggestion(task)) {
    return {
      owner: assignee,
      reason: "у роли уже есть задача, но нет срока исполнения",
      action: taskDueSuggestionSummary(task),
    };
  }
  if (taskNeedsClientSuggestion(task)) {
    const client = taskClientSuggestionSummary(task);
    const manual = taskClientManualGuidance(task);
    return {
      owner: assignee,
      reason: client ? "роль может закрыть клиентский контекст по подсказке CRM" : "роль должна вручную уточнить клиента",
      action: client || `ручная проверка клиента: ${manual}`,
    };
  }
  return {
    owner: assignee || "Рашид",
    reason: "нужна финальная проверка гигиены задачи",
    action: taskHygieneSummary(task),
  };
}

function taskHygieneHandoffRows() {
  const groups = new Map();
  taskVisibleBaseTasks()
    .filter(taskNeedsHygiene)
    .filter(task => task.status !== "done")
    .forEach(task => {
      const target = taskHygieneHandoffTarget(task);
      const key = target.owner || "Рашид";
      const row = groups.get(key) || {
        owner: key,
        tasks: [],
        late: 0,
        stale: 0,
        high: 0,
        manualClient: 0,
        gaps: new Map(),
        reasons: new Map(),
      };
      row.tasks.push({ task, target });
      if (taskIsLate(task)) row.late += 1;
      if (taskIsStale(task)) row.stale += 1;
      if (task.priority === "high") row.high += 1;
      if (taskClientManualGuidance(task)) row.manualClient += 1;
      taskHygieneGaps(task).forEach(gap => row.gaps.set(gap, (row.gaps.get(gap) || 0) + 1));
      row.reasons.set(target.reason, (row.reasons.get(target.reason) || 0) + 1);
      groups.set(key, row);
    });
  return [...groups.values()]
    .map(row => {
      const topGap = [...row.gaps.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))[0];
      const topReason = [...row.reasons.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))[0];
      return {
        ...row,
        topGap: topGap ? `${topGap[0]} · ${topGap[1]}` : "гигиена",
        topReason: topReason ? topReason[0] : "нужна owner-проверка",
        score: row.tasks.length * 10 + row.late * 8 + row.stale * 5 + row.high * 4 + row.manualClient * 3,
      };
    })
    .sort((a, b) => b.score - a.score || b.tasks.length - a.tasks.length || a.owner.localeCompare(b.owner, "ru"));
}

function taskHygieneHandoffCopySummary(rows = taskHygieneHandoffRows()) {
  return {
    recipients: rows.length,
    tasks: rows.reduce((sum, row) => sum + row.tasks.length, 0),
    late: rows.reduce((sum, row) => sum + row.late, 0),
    stale: rows.reduce((sum, row) => sum + row.stale, 0),
    manualClient: rows.reduce((sum, row) => sum + row.manualClient, 0),
    hiddenRecipients: Math.max(rows.length - 12, 0),
  };
}

function taskHygieneHandoffCopySummaryText(summary = taskHygieneHandoffCopySummary()) {
  const risks = [
    summary.late ? `${summary.late} просрочено` : "",
    summary.stale ? `${summary.stale} без движения` : "",
    summary.manualClient ? `${summary.manualClient} ручная проверка клиента` : "",
  ].filter(Boolean).join(" · ") || "без срочных рисков";
  const hidden = summary.hiddenRecipients ? ` · ещё ${summary.hiddenRecipients} получателей в CRM` : "";
  return `${summary.tasks} задач · ${summary.recipients} получателей · ${risks}${hidden}`;
}

function taskHygieneHandoffCopyStatusLine() {
  if (!state.taskHandoffCopyStatus) return "";
  const status = state.taskHandoffCopyStatus;
  return `<small class="task-result muted">Последняя копия: ${escapeAttribute(taskHygieneHandoffCopySummaryText(status))}</small>`;
}

function taskHygieneHandoffPanel() {
  const rows = taskHygieneHandoffRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>Передавать нечего</strong><span>В текущем срезе нет открытых hygiene-задач для ролевой передачи.</span></div>`;
  }
  const copySummary = taskHygieneHandoffCopySummary(rows);
  return `<div class="activity-list hygiene-handoff-list">
    <div class="activity-row workload-row">
      <strong>${rows.reduce((sum, row) => sum + row.tasks.length, 0)} задач готовы к передаче</strong>
      <span>${rows.length} ролей или владельцев</span>
      <small>Группировка показывает, кому owner должен передать настройку владельца, срока или клиента.</small>
      <small class="task-result muted">Будет скопировано: ${escapeAttribute(taskHygieneHandoffCopySummaryText(copySummary))}</small>
      ${taskHygieneHandoffCopyStatusLine()}
      <button class="button button-secondary" data-copy-hygiene-handoff type="button">Скопировать передачу</button>
    </div>
    ${rows.slice(0, 8).map(row => `
      <div class="activity-row workload-row ${row.late ? "danger" : row.stale || row.high || row.manualClient ? "warning" : ""}">
        <strong>${escapeAttribute(row.owner)}</strong>
        <span>${row.tasks.length} задач · ${row.late} просрочено · ${row.stale} без движения</span>
        <small>Фокус: ${escapeAttribute(row.topGap)} · ${escapeAttribute(row.topReason)}</small>
        <button class="button button-secondary" data-task-handoff-focus="${escapeAttribute(row.owner)}" type="button">Открыть срез</button>
      </div>
    `).join("")}
  </div>`;
}

function taskHygieneHandoffText() {
  const rows = taskHygieneHandoffRows();
  const totalCount = state.tasks.length;
  const scopeCount = scopedTasksByDue().length;
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · передача гигиены задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    `Всего задач: ${totalCount} · после срока/ответственного ${scopeCount}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    "",
  ];
  if (!rows.length) {
    lines.push("В текущем срезе нет открытых hygiene-задач для ролевой передачи.");
    return lines.join("\n");
  }
  rows.slice(0, 12).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.owner}`);
    lines.push(`   Задач: ${row.tasks.length} · просрочено: ${row.late} · без движения: ${row.stale} · ручная проверка клиента: ${row.manualClient}`);
    lines.push(`   Фокус: ${row.topGap}`);
    row.tasks.slice(0, 4).forEach(({ task, target }) => {
      lines.push(`   - ${task.title}: ${target.action}`);
    });
    if (row.tasks.length > 4) lines.push(`   ...ещё ${row.tasks.length - 4} задач в CRM`);
  });
  if (rows.length > 12) lines.push(`...ещё ${rows.length - 12} ролей в CRM`);
  return lines.join("\n");
}

function taskHygieneSummaryRows() {
  const tasks = taskVisibleBaseTasks().filter(taskNeedsHygiene).filter(task => task.status !== "done");
  const rows = new Map();
  const ensure = (key, label, kind) => {
    const row = rows.get(key) || {
      key,
      label,
      kind,
      total: 0,
      late: 0,
      stale: 0,
      high: 0,
      manualClient: 0,
      assignees: new Map(),
    };
    rows.set(key, row);
    return row;
  };
  tasks.forEach(task => {
    taskHygieneGaps(task).forEach(gap => {
      const row = ensure(gap, gap, "gap");
      row.total += 1;
      if (taskIsLate(task)) row.late += 1;
      if (taskIsStale(task)) row.stale += 1;
      if (task.priority === "high") row.high += 1;
      if (gap === "клиент" && taskClientManualGuidance(task)) row.manualClient += 1;
      const assignee = task.assignee || "Без ответственного";
      row.assignees.set(assignee, (row.assignees.get(assignee) || 0) + 1);
    });
  });
  taskWorkloadRows()
    .filter(row => row.hygiene)
    .forEach(row => {
      const summary = ensure(`assignee:${row.name}`, row.name, "assignee");
      summary.total = row.hygiene;
      summary.late = row.late;
      summary.stale = row.stale;
      summary.high = 0;
      summary.manualClient = 0;
      summary.assignees.set(row.name, row.hygiene);
    });
  return [...rows.values()]
    .map(row => {
      const topAssignee = [...row.assignees.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ru"))[0];
      return {
        ...row,
        topAssignee: topAssignee ? `${topAssignee[0]} · ${topAssignee[1]}` : "без владельца",
        score: row.total * 10 + row.late * 8 + row.stale * 5 + row.high * 4 + row.manualClient * 3,
      };
    })
    .sort((a, b) => b.score - a.score || b.total - a.total || a.label.localeCompare(b.label, "ru"));
}

function taskHygieneSummaryPanel() {
  const rows = taskHygieneSummaryRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>Разрывов нет</strong><span>В текущем срезе нет открытых задач с hygiene-пропусками.</span></div>`;
  }
  return `<div class="activity-list hygiene-summary-list">
    <div class="activity-row workload-row">
      <strong>${rows.filter(row => row.kind === "gap").reduce((sum, row) => sum + row.total, 0)} пропусков в текущем срезе</strong>
      <span>${rows.filter(row => row.kind === "assignee").length} ответственных затронуто</span>
      <small>Сводка показывает, где чаще всего нет владельца, срока или клиента.</small>
      <button class="button button-secondary" data-copy-hygiene-summary type="button">Скопировать сводку</button>
    </div>
    ${rows.slice(0, 8).map(row => `
      <div class="activity-row workload-row ${row.late ? "danger" : row.stale || row.high || row.manualClient ? "warning" : ""}">
        <strong>${row.kind === "gap" ? `Пропуск: ${escapeAttribute(row.label)}` : `Ответственный: ${escapeAttribute(row.label)}`}</strong>
        <span>${row.total} задач · ${row.late} просрочено · ${row.stale} без движения</span>
        <small>${row.manualClient ? `${row.manualClient} ручная проверка клиента · ` : ""}главный фокус: ${escapeAttribute(row.topAssignee)}</small>
        <button class="button button-secondary" data-task-assignee-focus="${row.kind === "assignee" ? escapeAttribute(row.label) : "all"}" data-task-hygiene-focus="true" type="button">Показать</button>
      </div>
    `).join("")}
  </div>`;
}

function taskHygieneSummaryText() {
  const rows = taskHygieneSummaryRows();
  const totalCount = state.tasks.length;
  const scopeCount = scopedTasksByDue().length;
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · сводка гигиены задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    `Всего задач: ${totalCount} · после срока/ответственного ${scopeCount}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    "",
  ];
  if (!rows.length) {
    lines.push("В текущем срезе нет открытых задач с hygiene-пропусками.");
    return lines.join("\n");
  }
  rows.slice(0, 12).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.kind === "gap" ? `Пропуск: ${row.label}` : `Ответственный: ${row.label}`}`);
    lines.push(`   Задач: ${row.total} · просрочено: ${row.late} · без движения: ${row.stale} · high: ${row.high}`);
    if (row.manualClient) lines.push(`   Ручная проверка клиента: ${row.manualClient}`);
    lines.push(`   Главный фокус: ${row.topAssignee}`);
  });
  if (rows.length > 12) lines.push(`...ещё ${rows.length - 12} строк в CRM`);
  return lines.join("\n");
}

function taskQaChecklistRows() {
  const visible = taskVisibleBaseTasks().filter(task => task.status !== "done");
  const hygiene = visible.filter(taskNeedsHygiene);
  const handoffRows = taskHygieneHandoffRows();
  const ownerSuggestions = hygiene.filter(taskNeedsOwnerAssignment);
  const dueSuggestions = hygiene.filter(taskNeedsDueSuggestion);
  const clientSuggestions = hygiene.filter(task => taskNeedsClientSuggestion(task) && taskClientSuggestion(task));
  const manualClient = hygiene.filter(taskClientManualGuidance);
  const stale = visible.filter(taskIsStale);
  const late = visible.filter(taskIsLate);
  return [
    {
      title: "Открыть срез гигиены",
      detail: `${hygiene.length} задач без владельца, срока или клиента`,
      pass: hygiene.length === 0,
      action: hygiene.length ? "Фильтр Гигиена должен показать тот же объём, что и карточка KPI." : "Гигиена задач уже закрыта в текущем срезе.",
    },
    {
      title: "Проверить передачу по ролям",
      detail: `${handoffRows.length} получателей · ${handoffRows.reduce((sum, row) => sum + row.tasks.length, 0)} задач`,
      pass: handoffRows.length === 0,
      action: handoffRows.length ? "Открыть 1-2 строки Передача гигиены и сверить chip Передача с видимыми задачами." : "Передача не нужна, если нет hygiene-задач.",
    },
    {
      title: "Проверить one-click исправления",
      detail: `${ownerSuggestions.length} владелец · ${dueSuggestions.length} срок · ${clientSuggestions.length} клиент`,
      pass: ownerSuggestions.length + dueSuggestions.length + clientSuggestions.length === 0,
      action: "На тестовой задаче проверить, что Назначить/Срок/Клиент обновляет карточку и не сбрасывает остальные фильтры.",
    },
    {
      title: "Сверить ручную привязку клиента",
      detail: `${manualClient.length} задач требуют ручной проверки клиента`,
      pass: manualClient.length === 0,
      action: manualClient.length ? "Убедиться, что CRM не предлагает слабый клиентский матч и показывает ручную проверку в карточке и копиях." : "Ручной привязки клиента в текущем срезе нет.",
    },
    {
      title: "Скопировать управленческие тексты",
      detail: `${late.length} просрочено · ${stale.length} без движения`,
      pass: false,
      action: "Скопировать сводку, передачу и разбор; сверить todayFocus/Последняя копия и вставить текст в черновик без отправки.",
    },
  ];
}

function taskQaChecklistSummary(rows = taskQaChecklistRows()) {
  const actionable = rows.filter(row => !row.pass).length;
  const passed = rows.length - actionable;
  return `${rows.length} проверок · ${actionable} требуют внимания · ${passed} уже чисто`;
}

function taskQaChecklistStatusLine() {
  if (!state.taskQaChecklistStatus) return "";
  return `<small class="task-result muted">Последняя копия QA: ${escapeAttribute(taskQaChecklistSummary(state.taskQaChecklistStatus))}</small>`;
}

function taskQaChecklistPanel() {
  const rows = taskQaChecklistRows();
  return `<div class="activity-list task-qa-checklist">
    <div class="activity-row workload-row ${rows.some(row => !row.pass) ? "warning" : ""}">
      <strong>${taskQaChecklistSummary(rows)}</strong>
      <span>Для browser/click QA экрана задач, когда runner доступен</span>
      <small>Чеклист собран из текущих фильтров, hygiene-задач, handoff-строк и copy-экспортов.</small>
      ${taskQaChecklistStatusLine()}
      <button class="button button-secondary" data-copy-task-qa-checklist type="button">Скопировать QA</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.pass ? "" : "warning"}">
        <strong>${escapeAttribute(row.title)}</strong>
        <span>${escapeAttribute(row.detail)}</span>
        <small>${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function taskQaChecklistText() {
  const rows = taskQaChecklistRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · QA чеклист задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    taskQaChecklistSummary(rows),
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.title}`);
    lines.push(`   Статус: ${row.pass ? "чисто" : "проверить"} · ${row.detail}`);
    lines.push(`   Действие: ${row.action}`);
  });
  return lines.join("\n");
}

function taskQaReportRows() {
  const visible = taskVisibleBaseTasks().filter(task => task.status !== "done");
  const hygiene = visible.filter(taskNeedsHygiene);
  const manualClient = hygiene.filter(taskClientManualGuidance);
  const oneClick = hygiene.filter(task => taskNeedsOwnerAssignment(task) || taskNeedsDueSuggestion(task) || (taskNeedsClientSuggestion(task) && taskClientSuggestion(task)));
  const stale = visible.filter(taskIsStale);
  const late = visible.filter(taskIsLate);
  const handoffSummary = taskHygieneHandoffCopySummary();
  const checklistRows = taskQaChecklistRows();
  const checklistActionable = checklistRows.filter(row => !row.pass).length;
  return [
    {
      label: "Срез задач",
      value: `${visible.length} открытых · ${hygiene.length} hygiene`,
      status: hygiene.length ? "attention" : "ok",
      note: hygiene.length ? "Owner видит, сколько задач ещё без владельца, срока или клиента." : "В текущем срезе нет открытых hygiene-пропусков.",
    },
    {
      label: "One-click исправления",
      value: `${oneClick.length} доступно · ${manualClient.length} ручная проверка клиента`,
      status: oneClick.length || manualClient.length ? "attention" : "ok",
      note: oneClick.length ? "Перед показом owner стоит прокликать 1-2 безопасных исправления." : "CRM не показывает слабые автоматические исправления в текущем срезе.",
    },
    {
      label: "Давление исполнения",
      value: `${late.length} просрочено · ${stale.length} без движения`,
      status: late.length || stale.length ? "attention" : "ok",
      note: late.length || stale.length ? "Эти задачи должны попасть в копируемые сводки и недельный план." : "В текущем срезе нет просрочки и stale-задач.",
    },
    {
      label: "Передача команде",
      value: `${handoffSummary.recipients} получателей · ${handoffSummary.tasks} задач`,
      status: handoffSummary.tasks ? "attention" : "ok",
      note: handoffSummary.tasks ? "Скопируй передачу и проверь, что строки открывают правильный recipient-срез." : "Передача команде не требуется, если hygiene-задач нет.",
    },
    {
      label: "Browser QA",
      value: `${checklistRows.length} проверок · ${checklistActionable} требуют клика`,
      status: checklistActionable ? "attention" : "ok",
      note: "Фактический браузерный прогон отмечай только после runner/manual click QA.",
    },
  ];
}

function taskQaReportSummary(rows = taskQaReportRows()) {
  const attention = rows.filter(row => row.status === "attention").length;
  return `${rows.length} блоков отчёта · ${attention} требуют внимания · ${rows.length - attention} без сигнала`;
}

function taskQaReportStatusLine() {
  if (!state.taskQaReportStatus) return "";
  return `<small class="task-result muted">Последний QA-отчёт: ${escapeAttribute(taskQaReportSummary(state.taskQaReportStatus))}</small>`;
}

function taskQaReportPanel() {
  const rows = taskQaReportRows();
  return `<div class="activity-list task-qa-report">
    <div class="activity-row workload-row ${rows.some(row => row.status === "attention") ? "warning" : ""}">
      <strong>${taskQaReportSummary(rows)}</strong>
      <span>Короткий owner-итог перед показом или ручным browser QA</span>
      <small>Отчёт не утверждает пройденный браузерный тест; он показывает текущие проверяемые сигналы задач.</small>
      ${taskQaReportStatusLine()}
      <button class="button button-secondary" data-copy-task-qa-report type="button">Скопировать отчёт QA</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "attention" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>${escapeAttribute(row.note)}</small>
      </div>
    `).join("")}
  </div>`;
}

function taskQaReportText() {
  const rows = taskQaReportRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · QA отчёт задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    taskQaReportSummary(rows),
    "Важно: browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "attention" ? "требует внимания" : "без сигнала"}`);
    lines.push(`   Комментарий: ${row.note}`);
  });
  return lines.join("\n");
}

function taskResponsibilityRows() {
  const groups = new Map();
  taskVisibleBaseTasks().forEach(task => {
    const name = task.assignee || "Без ответственного";
    const row = groups.get(name) || {
      name,
      tasks: [],
      open: 0,
      done: 0,
      late: 0,
      stale: 0,
      hygiene: 0,
      noResult: 0,
      high: 0,
      action: "",
      score: 0,
    };
    row.tasks.push(task);
    if (task.status === "done") row.done += 1;
    else row.open += 1;
    if (taskIsLate(task)) row.late += 1;
    if (taskIsStale(task)) row.stale += 1;
    if (taskNeedsHygiene(task)) row.hygiene += 1;
    if (!String(task.result || "").trim()) row.noResult += 1;
    if (task.priority === "high") row.high += 1;
    groups.set(name, row);
  });
  return [...groups.values()]
    .map(row => {
      const action = row.late
        ? "снять просрочку сегодня"
        : row.stale
          ? "получить апдейт по задачам без движения"
          : row.hygiene
            ? "закрыть владельца, срок или клиента"
            : row.noResult
              ? "дописать результат по выполненной работе"
              : row.open
                ? "сверить следующий шаг"
                : "контроль закрыт";
      return {
        ...row,
        action,
        completion: row.tasks.length ? Math.round(row.done / row.tasks.length * 100) : 0,
        score: row.late * 50 + row.stale * 30 + row.hygiene * 20 + row.noResult * 10 + row.high * 6 + row.open,
      };
    })
    .sort((a, b) => b.score - a.score || b.open - a.open || a.name.localeCompare(b.name, "ru"));
}

function taskResponsibilitySummary(rows = taskResponsibilityRows()) {
  const open = rows.reduce((sum, row) => sum + row.open, 0);
  const late = rows.reduce((sum, row) => sum + row.late, 0);
  const stale = rows.reduce((sum, row) => sum + row.stale, 0);
  const hygiene = rows.reduce((sum, row) => sum + row.hygiene, 0);
  return `${rows.length} ответственных · ${open} открыто · ${late} просрочено · ${stale} без движения · ${hygiene} гигиена`;
}

function taskResponsibilityCopyStatusLine() {
  if (!state.taskResponsibilityCopyStatus) return "";
  return `<small class="task-result muted">Последняя копия контроля: ${escapeAttribute(taskResponsibilitySummary(state.taskResponsibilityCopyStatus))}</small>`;
}

function taskResponsibilityPanel() {
  const rows = taskResponsibilityRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>Ответственность чистая</strong><span>В текущем срезе нет задач для управленческого контроля.</span></div>`;
  }
  return `<div class="activity-list responsibility-list">
    <div class="activity-row workload-row ${rows.some(row => row.score) ? "warning" : ""}">
      <strong>${taskResponsibilitySummary(rows)}</strong>
      <span>Owner видит, кого спросить первым и с каким управленческим вопросом.</span>
      <small>Срез учитывает срок, ответственного, поиск и выбранную передачу задач.</small>
      ${taskResponsibilityCopyStatusLine()}
      <button class="button button-secondary" data-copy-task-responsibility type="button">Скопировать контроль</button>
    </div>
    ${rows.slice(0, 8).map(row => `
      <div class="activity-row workload-row ${row.late ? "danger" : row.stale || row.hygiene || row.noResult ? "warning" : ""}">
        <strong>${escapeAttribute(row.name)}</strong>
        <span>${row.open} открыто · ${row.done} готово · ${row.completion}%</span>
        <small>${row.late} просрочено · ${row.stale} без движения · ${row.hygiene} гигиена · ${row.noResult} без результата · ${escapeAttribute(row.action)}</small>
        <button class="button button-secondary" data-task-assignee-focus="${escapeAttribute(row.name)}" type="button">Показать</button>
      </div>
    `).join("")}
  </div>`;
}

function taskResponsibilityText() {
  const rows = taskResponsibilityRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · контроль ответственности задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    taskResponsibilitySummary(rows),
    "",
  ];
  if (!rows.length) {
    lines.push("В текущем срезе нет задач для управленческого контроля.");
    return lines.join("\n");
  }
  rows.slice(0, 12).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name}`);
    lines.push(`   Открыто: ${row.open} · готово: ${row.done} · выполнение: ${row.completion}%`);
    lines.push(`   Риски: ${row.late} просрочено · ${row.stale} без движения · ${row.hygiene} гигиена · ${row.noResult} без результата`);
    lines.push(`   Owner-вопрос: ${row.action}`);
  });
  if (rows.length > 12) lines.push(`...ещё ${rows.length - 12} ответственных в CRM`);
  return lines.join("\n");
}

function reportTaskResponsibilityStatusLine() {
  if (!state.reportTaskResponsibilityCopyStatus) return "";
  return `<small class="task-result muted">Последняя отчётная копия: ${escapeAttribute(taskResponsibilitySummary(state.reportTaskResponsibilityCopyStatus))}</small>`;
}

function reportTaskResponsibilityPanel() {
  const rows = taskResponsibilityRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>Ответственность чистая</strong><span>В текущем отчётном срезе нет задач для управленческого контроля.</span></div>`;
  }
  return `<div class="activity-list report-responsibility">
    <div class="activity-row workload-row ${rows.some(row => row.score) ? "warning" : ""}">
      <strong>${taskResponsibilitySummary(rows)}</strong>
      <span>Отчётный срез ответственности для owner: кого спросить первым и почему.</span>
      <small>Синхронизирован с фильтрами задач по сроку, ответственному, поиску и передаче.</small>
      ${reportTaskResponsibilityStatusLine()}
      <button class="button button-secondary" data-copy-report-task-responsibility type="button">Скопировать в отчёт</button>
    </div>
    ${rows.slice(0, 5).map(row => `
      <div class="activity-row workload-row ${row.late ? "danger" : row.stale || row.hygiene || row.noResult ? "warning" : ""}">
        <strong>${escapeAttribute(row.name)}</strong>
        <span>${row.open} открыто · ${row.late} просрочено · ${row.stale} без движения · ${row.hygiene} гигиена</span>
        <small>Owner-вопрос: ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportTaskResponsibilityText() {
  const lines = taskResponsibilityText().split("\n");
  lines[0] = "IQ Barakah CRM · отчёт ответственности задач";
  lines.splice(5, 0, "Назначение: вставить в еженедельный/дневной owner-отчёт по исполнению.");
  return lines.join("\n");
}

function taskAuditRows() {
  return state.audit
    .filter(row => row.entityType === "task" || String(row.action || "").toLowerCase().includes("задач"))
    .map(row => {
      const rawTime = row.createdAt || row.at || row.updatedAt || "";
      const timestamp = Date.parse(String(rawTime || "").trim());
      return {
        ...row,
        actor: row.actor || "CRM",
        action: row.action || "Задача",
        detail: row.detail || "без деталей",
        rawTime,
        timestamp: Number.isFinite(timestamp) ? timestamp : 0,
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
}

function reportTaskMovementRows() {
  const actors = new Map();
  taskAuditRows().forEach(row => {
    const actor = row.actor || "CRM";
    const item = actors.get(actor) || {
      actor,
      count: 0,
      done: 0,
      result: 0,
      status: 0,
      latest: "",
      latestAt: 0,
      lastDetail: "",
    };
    const action = String(row.action || "").toLowerCase();
    const detail = String(row.detail || "").toLowerCase();
    item.count += 1;
    if (action.includes("результ") || detail.includes("результ")) item.result += 1;
    if (action.includes("статус") || detail.includes("статус")) item.status += 1;
    if (detail.includes("done") || detail.includes("готов") || action.includes("готов")) item.done += 1;
    if (row.timestamp >= item.latestAt) {
      item.latestAt = row.timestamp;
      item.latest = formatTaskAuditTime(row.rawTime);
      item.lastDetail = row.detail;
    }
    actors.set(actor, item);
  });
  return [...actors.values()]
    .sort((a, b) => b.latestAt - a.latestAt || b.count - a.count || a.actor.localeCompare(b.actor, "ru"));
}

function reportTaskMovementSummary(rows = reportTaskMovementRows()) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const results = rows.reduce((sum, row) => sum + row.result, 0);
  const statuses = rows.reduce((sum, row) => sum + row.status, 0);
  const last = rows[0]?.latest || "нет движения";
  return `${total} движений · ${rows.length} участников · ${results} результатов · ${statuses} смен статуса · последнее ${last}`;
}

function reportTaskMovementStatusLine() {
  if (!state.reportTaskMovementCopyStatus) return "";
  return `<small class="task-result muted">Последний отчёт движения: ${escapeAttribute(reportTaskMovementSummary(state.reportTaskMovementCopyStatus))}</small>`;
}

function reportTaskMovementPanel() {
  const rows = reportTaskMovementRows();
  if (!rows.length) {
    return `<div class="empty-state"><strong>Движений задач пока нет</strong><span>Когда команда меняет статус или пишет результат, отчёт покажет активность по участникам.</span></div>`;
  }
  return `<div class="activity-list report-task-movement">
    <div class="activity-row workload-row">
      <strong>${reportTaskMovementSummary(rows)}</strong>
      <span>Owner видит, кто реально двигал задачи, а не только у кого они висят.</span>
      <small>Источник: task audit journal. Это факт движения, а не оценка качества результата.</small>
      ${reportTaskMovementStatusLine()}
      <button class="button button-secondary" data-copy-report-task-movement type="button">Скопировать движение</button>
    </div>
    ${rows.slice(0, 6).map(row => `
      <div class="activity-row workload-row ${row.result || row.done ? "" : "warning"}">
        <strong>${escapeAttribute(row.actor)}</strong>
        <span>${row.count} движений · ${row.result} результатов · ${row.done} закрытий</span>
        <small>Последнее: ${escapeAttribute(row.latest || "нет даты")} · ${escapeAttribute(row.lastDetail || "без деталей")}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportTaskMovementText() {
  const rows = reportTaskMovementRows();
  const lines = [
    "IQ Barakah CRM · отчёт движения задач",
    reportTaskMovementSummary(rows),
    "Источник: task audit journal. Не считать browser/click QA пройденным по этому отчёту.",
    "",
  ];
  if (!rows.length) {
    lines.push("Движений задач пока нет.");
    return lines.join("\n");
  }
  rows.slice(0, 12).forEach((row, index) => {
    lines.push(`${index + 1}. ${row.actor}`);
    lines.push(`   Движений: ${row.count} · результатов: ${row.result} · смен статуса: ${row.status} · закрытий: ${row.done}`);
    lines.push(`   Последнее: ${row.latest || "нет даты"} · ${row.lastDetail || "без деталей"}`);
  });
  if (rows.length > 12) lines.push(`...ещё ${rows.length - 12} участников в CRM`);
  return lines.join("\n");
}

function auditFreshnessAgeLabel(timestamp) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "дата не зафиксирована";
  const diffHours = Math.floor((Date.now() - timestamp) / 3600000);
  if (diffHours <= 0) return "меньше часа назад";
  if (diffHours < 24) return `${diffHours} ч. назад`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} дн. назад`;
}

function auditFreshnessRows() {
  const rows = state.audit
    .map(row => {
      const rawTime = row.createdAt || row.at || row.updatedAt || "";
      const timestamp = Date.parse(String(rawTime || "").trim());
      const action = String(row.action || row.type || "audit").trim();
      const entityType = String(row.entityType || row.entity || "").trim();
      return {
        ...row,
        rawTime,
        timestamp: Number.isFinite(timestamp) ? timestamp : 0,
        action: action || "audit",
        entityType,
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
  const within = days => rows.filter(row => timestampWithinWindow(row.rawTime, days));
  const last = rows[0];
  const taskRows = rows.filter(row => row.entityType === "task" || String(row.action || "").toLowerCase().includes("задач"));
  const aiRows = rows.filter(row => String(row.id || "").startsWith("audit-ai-") || row.aiActionType || String(row.action || "").toLowerCase().includes("ai"));
  const accessRows = rows.filter(row => {
    const text = `${row.action || ""} ${row.entityType || ""}`.toLowerCase();
    return text.includes("sign") || text.includes("login") || text.includes("session") || text.includes("password") || text.includes("user") || text.includes("доступ");
  });
  const integrationRows = rows.filter(row => {
    const text = `${row.action || ""} ${row.entityType || ""}`.toLowerCase();
    return text.includes("payment") || text.includes("invoice") || text.includes("webhook") || text.includes("sync") || text.includes("интеграц");
  });
  return [
    {
      label: "Последний audit fact",
      value: last ? `${auditFreshnessAgeLabel(last.timestamp)} · ${last.action}` : "audit journal пуст",
      status: !last ? "danger" : timestampWithinWindow(last.rawTime, 7) ? "ok" : "warning",
      action: last ? "использовать как proof свежести операционного журнала" : "проверить, почему audit journal не наполняется",
      evidence: "state.audit",
    },
    {
      label: "Окно 24 часа",
      value: `${within(1).length} audit events за сутки`,
      status: within(1).length ? "ok" : "warning",
      action: within(1).length ? "проверить свежие изменения перед owner review" : "сверить, были ли реальные действия вне CRM",
      evidence: "audit timestamps",
    },
    {
      label: "Окно 7 дней",
      value: `${within(7).length} audit events за неделю`,
      status: within(7).length ? "ok" : "warning",
      action: "сравнить недельный audit pulse с задачами, оплатами и доступами",
      evidence: "audit timestamps",
    },
    {
      label: "Задачи",
      value: `${taskRows.length} task audit events · последнее ${auditFreshnessAgeLabel(taskRows[0]?.timestamp || 0)}`,
      status: taskRows.length ? "ok" : "warning",
      action: taskRows.length ? "использовать рядом с Движение задач" : "попросить команду фиксировать статус или результат задач",
      evidence: "task audit journal",
    },
    {
      label: "AI / Джарвас",
      value: `${aiRows.length} AI audit events · последнее ${auditFreshnessAgeLabel(aiRows[0]?.timestamp || 0)}`,
      status: aiRows.length ? "ok" : "warning",
      action: aiRows.length ? "сверить AI-created tasks и follow-up" : "не считать AI-контур доказанным без audit rows",
      evidence: "AI audit rows",
    },
    {
      label: "Доступы и интеграции",
      value: `${accessRows.length} access events · ${integrationRows.length} integration/payment events`,
      status: accessRows.length || integrationRows.length ? "ok" : "warning",
      action: "если свежих событий нет, не заявлять live-integrations proof без отдельной проверки",
      evidence: "audit rows without private payloads",
    },
  ];
}

function reportAuditFreshnessSummary(rows = auditFreshnessRows()) {
  const warning = rows.filter(row => row.status === "warning").length;
  const danger = rows.filter(row => row.status === "danger").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} audit freshness сигналов · ${danger} критично · ${warning} требуют внимания · первый: ${first?.label || "нет"}`;
}

function reportAuditFreshnessStatusLine() {
  if (!state.reportAuditFreshnessCopyStatus) return "";
  return `<small class="task-result muted">Последняя свежесть аудита: ${escapeAttribute(reportAuditFreshnessSummary(state.reportAuditFreshnessCopyStatus))}</small>`;
}

function reportAuditFreshnessPanel() {
  const rows = auditFreshnessRows();
  return `<div class="activity-list report-audit-freshness">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportAuditFreshnessSummary(rows)}</strong>
      <span>Owner видит, насколько свежий audit journal лежит под задачами, AI, доступами и интеграциями.</span>
      <small>Источник: агрегированный audit log без приватных payloads. Это операционный proof, не browser/click QA.</small>
      ${reportAuditFreshnessStatusLine()}
      <button class="button button-secondary" data-copy-report-audit-freshness type="button">Скопировать свежесть аудита</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Действие: ${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportAuditFreshnessText() {
  const rows = auditFreshnessRows();
  const lines = [
    "IQ Barakah CRM · свежесть аудита owner",
    reportAuditFreshnessSummary(rows),
    "Источник: агрегированный audit log без приватных payloads. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Действие owner: ${row.action}`);
    lines.push(`   Proof: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportOwnerProofBoardRows() {
  const auditRows = auditFreshnessRows();
  const taskMovementRows = reportTaskMovementRows();
  const integrationRows = reportIntegrationQaRows();
  const qaClosureRows = reportOwnerQaClosureRows();
  const aiRows = aiTaskSourceSummaryRows();
  const latestAudit = auditRows[0];
  const taskMovement = taskMovementRows.reduce((sum, row) => sum + row.count, 0);
  const taskResults = taskMovementRows.reduce((sum, row) => sum + row.result, 0);
  const integrationRisk = integrationRows.filter(row => row.risk !== "низкий").length;
  const qaOpen = qaClosureRows.filter(row => row.status !== "ok").length;
  const auditWarning = auditRows.some(row => row.status === "danger" || row.status === "warning");
  return [
    {
      contour: "Задачи",
      proof: `${taskMovement} audit movement · ${taskResults} result events`,
      status: taskMovement && taskResults ? "ok" : taskMovement ? "warning" : "danger",
      next: taskResults ? "сверить результат с Итог недели задач" : "попросить результат по открытым task movements",
      source: "Движение задач",
    },
    {
      contour: "Аудит",
      proof: latestAudit ? `${latestAudit.label}: ${latestAudit.value}` : "audit freshness пуст",
      status: auditWarning ? "warning" : "ok",
      next: auditWarning ? "обновить proof-события перед weekly review" : "использовать как текущий proof baseline",
      source: "Свежесть аудита owner",
    },
    {
      contour: "AI / Джарвас",
      proof: `${aiRows.length} AI source contours · ${aiRows[0]?.label || "источник не найден"}`,
      status: aiRows.length ? "ok" : "warning",
      next: aiRows.length ? "проверить follow-up owner для AI-задач" : "не заявлять AI-контур без созданных AI-задач",
      source: "AI по экранам",
    },
    {
      contour: "Интеграции",
      proof: `${integrationRows.length} внешних направления · ${integrationRisk} требуют QA внимания`,
      status: integrationRisk ? "warning" : "ok",
      next: integrationRisk ? "вынести первый риск в Следующий weekly review" : "оставить integration QA в baseline",
      source: "Интеграционный контроль owner",
    },
    {
      contour: "QA",
      proof: `${qaClosureRows.length} closure сигнал(а) · ${qaOpen} требуют клика`,
      status: qaOpen ? "warning" : "ok",
      next: qaOpen ? "закрыть первый click gap только реальным browser/click прогоном" : "зафиксировать закрытый QA baseline",
      source: "QA closure owner",
    },
  ];
}

function reportOwnerProofBoardSummary(rows = reportOwnerProofBoardRows()) {
  const warning = rows.filter(row => row.status === "warning").length;
  const danger = rows.filter(row => row.status === "danger").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} proof-контуров · ${danger} критично · ${warning} требуют внимания · первый: ${first?.contour || "нет"}`;
}

function reportOwnerProofBoardStatusLine() {
  if (!state.reportOwnerProofBoardCopyStatus) return "";
  return `<small class="task-result muted">Последний proof board owner: ${escapeAttribute(reportOwnerProofBoardSummary(state.reportOwnerProofBoardCopyStatus))}</small>`;
}

function reportOwnerProofBoardPanel() {
  const rows = reportOwnerProofBoardRows();
  return `<div class="activity-list report-owner-proof-board">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerProofBoardSummary(rows)}</strong>
      <span>Owner видит, какие контуры имеют доказательство сейчас, а где нужен следующий факт до review.</span>
      <small>Источник: задачи, audit freshness, AI/Jarvas, integration QA и QA closure. Это proof board, не browser/click pass.</small>
      ${reportOwnerProofBoardStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-proof-board type="button">Скопировать proof board</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.contour)} · ${escapeAttribute(row.source)}</strong>
        <span>${escapeAttribute(row.proof)}</span>
        <small>Следующий факт: ${escapeAttribute(row.next)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerProofBoardText() {
  const rows = reportOwnerProofBoardRows();
  const lines = [
    "IQ Barakah CRM · proof board owner",
    reportOwnerProofBoardSummary(rows),
    "Источник: задачи, audit freshness, AI/Jarvas, integration QA и QA closure. Browser/click QA считать пройденным только после реального клика.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.contour} · ${row.source}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Следующий факт: ${row.next}`);
  });
  return lines.join("\n");
}

function reportOwnerReviewPacketRows() {
  const proofRows = reportOwnerProofBoardRows();
  const riskRows = reportOwnerRiskDigestRows();
  const reviewRows = reportOwnerWeeklyReviewRows();
  const followUpRows = reportOwnerFollowUpRows();
  const qaRows = reportOwnerQaClosureRows();
  const firstProofGap = proofRows.find(row => row.status !== "ok") || proofRows[0];
  const firstRisk = riskRows.find(row => row.status === "danger") || riskRows.find(row => row.status === "warning") || riskRows[0];
  const firstReview = reviewRows[0];
  const firstFollowUp = followUpRows.find(row => row.status !== "ok") || followUpRows[0];
  const firstQaGap = qaRows.find(row => row.status !== "ok") || qaRows[0];
  return [
    {
      step: "Proof board",
      value: reportOwnerProofBoardSummary(proofRows),
      status: firstProofGap?.status || "ok",
      action: firstProofGap?.next || "оставить proof board как baseline",
      evidence: firstProofGap ? `${firstProofGap.contour} · ${firstProofGap.source}` : "proof board пуст",
    },
    {
      step: "Risk digest",
      value: reportOwnerRiskDigestSummary(riskRows),
      status: firstRisk?.status || "ok",
      action: firstRisk?.action || "оставить регулярный risk review",
      evidence: firstRisk?.evidence || "risk digest",
    },
    {
      step: "Weekly review",
      value: reportOwnerWeeklyReviewSummary(reviewRows),
      status: firstReview?.status || "ok",
      action: firstReview?.ownerQuestion || firstReview?.action || "провести weekly review по текущей повестке",
      evidence: firstReview?.proof || firstReview?.label || "weekly review agenda",
    },
    {
      step: "Follow-up",
      value: reportOwnerFollowUpSummary(followUpRows),
      status: firstFollowUp?.status || "ok",
      action: firstFollowUp?.ask || firstFollowUp?.next || "закрепить ответственного за следующий факт",
      evidence: firstFollowUp ? `${firstFollowUp.owner} · ${firstFollowUp.due}` : "follow-up owner",
    },
    {
      step: "QA closure",
      value: reportOwnerQaClosureSummary(qaRows),
      status: firstQaGap?.status || "ok",
      action: firstQaGap?.ownerStep || firstQaGap?.next || "не считать click QA закрытым без реального клика",
      evidence: firstQaGap?.selector || firstQaGap?.contour || "QA closure owner",
    },
  ];
}

function reportOwnerReviewPacketSummary(rows = reportOwnerReviewPacketRows()) {
  const warning = rows.filter(row => row.status === "warning").length;
  const danger = rows.filter(row => row.status === "danger").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} review шагов · ${danger} критично · ${warning} требуют внимания · первый: ${first?.step || "нет"}`;
}

function reportOwnerReviewPacketStatusLine() {
  if (!state.reportOwnerReviewPacketCopyStatus) return "";
  return `<small class="task-result muted">Последний review packet owner: ${escapeAttribute(reportOwnerReviewPacketSummary(state.reportOwnerReviewPacketCopyStatus))}</small>`;
}

function reportOwnerReviewPacketPanel() {
  const rows = reportOwnerReviewPacketRows();
  return `<div class="activity-list report-owner-review-packet">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerReviewPacketSummary(rows)}</strong>
      <span>Owner получает один пакет для weekly review: proof, risk, agenda, follow-up и QA closure.</span>
      <small>Источник: существующие owner reports. Это review packet, не browser/click pass.</small>
      ${reportOwnerReviewPacketStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-review-packet type="button">Скопировать review packet</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.step)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Owner action: ${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerReviewPacketText() {
  const rows = reportOwnerReviewPacketRows();
  const lines = [
    "IQ Barakah CRM · review packet owner",
    reportOwnerReviewPacketSummary(rows),
    "Источник: Proof board, Risk digest, Weekly review, Follow-up и QA closure. Browser/click QA считать пройденным только после реального клика.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.step}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Действие owner: ${row.action}`);
    lines.push(`   Proof: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportOwnerReviewMinutesRows() {
  const reviewRows = reportOwnerWeeklyReviewRows();
  const followUpRows = reportOwnerFollowUpRows();
  const packetRows = reportOwnerReviewPacketRows();
  return reviewRows.map((row, index) => {
    const followUp = followUpRows[index] || followUpRows[0] || {};
    const packet = packetRows[index] || packetRows[0] || {};
    return {
      agenda: row.label,
      decision: row.action,
      status: row.status,
      owner: followUp.owner || "Owner",
      due: followUp.due || row.checkpoint || "weekly review",
      evidence: followUp.evidence || row.proof,
      proof: packet.evidence || row.proof,
      next: followUp.followUp || packet.action || "зафиксировать следующий факт",
    };
  });
}

function reportOwnerReviewMinutesSummary(rows = reportOwnerReviewMinutesRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const today = rows.filter(row => row.due === "сегодня").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} решений review · ${today} сегодня · ${danger} критично · ${warning} требуют внимания · первый: ${first?.owner || "нет"}`;
}

function reportOwnerReviewMinutesStatusLine() {
  if (!state.reportOwnerReviewMinutesCopyStatus) return "";
  return `<small class="task-result muted">Последний протокол review owner: ${escapeAttribute(reportOwnerReviewMinutesSummary(state.reportOwnerReviewMinutesCopyStatus))}</small>`;
}

function reportOwnerReviewMinutesPanel() {
  const rows = reportOwnerReviewMinutesRows();
  return `<div class="activity-list report-owner-review-minutes">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerReviewMinutesSummary(rows)}</strong>
      <span>Owner фиксирует итоги weekly review: решение, ответственный, срок, ожидаемый факт и proof.</span>
      <small>Источник: Review packet, Weekly review и Follow-up owner. Это протокол решений, не browser/click pass.</small>
      ${reportOwnerReviewMinutesStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-review-minutes type="button">Скопировать протокол review</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.agenda)} · ${escapeAttribute(row.owner)} · ${escapeAttribute(row.due)}</strong>
        <span>${escapeAttribute(row.decision)}</span>
        <small>Факт: ${escapeAttribute(row.evidence)} · proof: ${escapeAttribute(row.proof)} · next: ${escapeAttribute(row.next)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerReviewMinutesText() {
  const rows = reportOwnerReviewMinutesRows();
  const lines = [
    "IQ Barakah CRM · протокол review owner",
    reportOwnerReviewMinutesSummary(rows),
    "Источник: Review packet, Weekly review и Follow-up owner. Browser/click QA считать пройденным только после реального клика.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.agenda}`);
    lines.push(`   Решение: ${row.decision}`);
    lines.push(`   Ответственный: ${row.owner}`);
    lines.push(`   Срок: ${row.due}`);
    lines.push(`   Ожидаемый факт: ${row.evidence}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Next: ${row.next}`);
  });
  return lines.join("\n");
}

function reportWeeklyExecutionRows() {
  const responsibilityRows = taskResponsibilityRows();
  const movementRows = reportTaskMovementRows();
  const open = responsibilityRows.reduce((sum, row) => sum + row.open, 0);
  const late = responsibilityRows.reduce((sum, row) => sum + row.late, 0);
  const stale = responsibilityRows.reduce((sum, row) => sum + row.stale, 0);
  const hygiene = responsibilityRows.reduce((sum, row) => sum + row.hygiene, 0);
  const noResult = responsibilityRows.reduce((sum, row) => sum + row.noResult, 0);
  const movement = movementRows.reduce((sum, row) => sum + row.count, 0);
  const results = movementRows.reduce((sum, row) => sum + row.result, 0);
  const closed = movementRows.reduce((sum, row) => sum + row.done, 0);
  const topAssignee = responsibilityRows[0]?.name || "нет ответственного";
  const topActor = movementRows[0]?.actor || "нет движения";
  return [
    {
      label: "Открытое давление",
      value: `${open} открыто · ${late} просрочено · ${stale} без движения`,
      status: late || stale ? "danger" : open ? "warning" : "ok",
      action: late
        ? "снять просрочки до следующего отчёта"
        : stale
          ? "получить апдейты по задачам без движения"
          : open
            ? "сверить следующий шаг по открытым задачам"
            : "зафиксировать чистый срез",
    },
    {
      label: "Гигиена исполнения",
      value: `${hygiene} гигиена · ${noResult} без результата`,
      status: hygiene || noResult ? "warning" : "ok",
      action: hygiene
        ? "закрыть владельца, срок или клиента"
        : noResult
          ? "дописать результат по выполненной работе"
          : "оставить как контроль нормы",
    },
    {
      label: "Факт движения",
      value: `${movement} движений · ${results} результатов · ${closed} закрытий`,
      status: movement ? "ok" : "warning",
      action: movement ? `проверить качество последних движений: ${topActor}` : "попросить команду записать движение задач",
    },
    {
      label: "Главный owner-вопрос",
      value: `${topAssignee}: ${responsibilityRows[0]?.action || "нет открытого вопроса"}`,
      status: responsibilityRows[0]?.score ? "warning" : "ok",
      action: `начать еженедельный разбор с ${topAssignee}`,
    },
  ];
}

function reportWeeklyExecutionSummary(rows = reportWeeklyExecutionRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  return `${rows.length} блока · ${danger} критично · ${warning} требуют внимания`;
}

function reportWeeklyExecutionStatusLine() {
  if (!state.reportWeeklyExecutionCopyStatus) return "";
  return `<small class="task-result muted">Последний итог недели: ${escapeAttribute(reportWeeklyExecutionSummary(state.reportWeeklyExecutionCopyStatus))}</small>`;
}

function reportWeeklyExecutionPanel() {
  const rows = reportWeeklyExecutionRows();
  return `<div class="activity-list report-weekly-execution">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportWeeklyExecutionSummary(rows)}</strong>
      <span>Owner получает один недельный вывод по ответственности, движению и незакрытым рискам задач.</span>
      <small>Собрано из текущего task slice и task audit journal; browser/click QA этим не подтверждается.</small>
      ${reportWeeklyExecutionStatusLine()}
      <button class="button button-secondary" data-copy-report-weekly-execution type="button">Скопировать итог недели</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Следующее действие: ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportWeeklyExecutionText() {
  const rows = reportWeeklyExecutionRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · недельный итог исполнения задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    reportWeeklyExecutionSummary(rows),
    "Источник: responsibility control + task audit journal. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Следующее действие: ${row.action}`);
  });
  return lines.join("\n");
}

function timestampWithinWindow(value, days) {
  const parsed = Date.parse(String(value || "").trim());
  if (!Number.isFinite(parsed)) return false;
  const date = new Date(parsed);
  const today = new Date();
  if (days === 1) {
    return date.getFullYear() === today.getFullYear()
      && date.getMonth() === today.getMonth()
      && date.getDate() === today.getDate();
  }
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  return parsed >= start.getTime() && parsed <= today.getTime() + 86400000;
}

function reportTaskTrendRows() {
  const tasks = taskVisibleBaseTasks();
  const auditRows = taskAuditRows();
  const windows = [
    { label: "Сегодня", days: 1 },
    { label: "7 дней", days: 7 },
    { label: "30 дней", days: 30 },
  ];
  return windows.map(window => {
    const created = tasks.filter(task => timestampWithinWindow(task.createdAt, window.days)).length;
    const touched = tasks.filter(task => timestampWithinWindow(task.updatedAt || task.resultAt || task.createdAt, window.days)).length;
    const results = tasks.filter(task => timestampWithinWindow(task.resultAt, window.days) || (
      String(task.result || "").trim()
      && timestampWithinWindow(task.updatedAt || task.createdAt, window.days)
    )).length;
    const closed = tasks.filter(task => task.status === "done" && timestampWithinWindow(task.updatedAt || task.resultAt || task.createdAt, window.days)).length;
    const movements = auditRows.filter(row => timestampWithinWindow(row.rawTime, window.days)).length;
    const statusMovements = auditRows.filter(row => {
      const action = String(row.action || "").toLowerCase();
      const detail = String(row.detail || "").toLowerCase();
      return timestampWithinWindow(row.rawTime, window.days) && (action.includes("статус") || detail.includes("статус"));
    }).length;
    const stale = tasks.filter(task => task.status !== "done" && taskIsStale(task)).length;
    const late = tasks.filter(task => taskIsLate(task)).length;
    const score = movements * 3 + touched * 2 + results * 4 + closed * 5 - stale * 2 - late * 3;
    const action = late
      ? "снять просрочки и записать результат"
      : stale
        ? "попросить апдейт по задачам без движения"
        : movements || touched
          ? "сверить качество последних движений"
          : "запланировать движение и зафиксировать следующий шаг";
    return {
      ...window,
      created,
      touched,
      results,
      closed,
      movements,
      statusMovements,
      stale,
      late,
      score,
      action,
      status: late ? "danger" : stale || (!movements && !touched) ? "warning" : "ok",
    };
  });
}

function reportTaskTrendSummary(rows = reportTaskTrendRows()) {
  const movement = rows.reduce((sum, row) => sum + row.movements, 0);
  const touched = rows.reduce((sum, row) => sum + row.touched, 0);
  const results = rows.reduce((sum, row) => sum + row.results, 0);
  const danger = rows.filter(row => row.status === "danger").length;
  return `${rows.length} окна · ${movement} движений · ${touched} обновлений · ${results} результатов · ${danger} критично`;
}

function reportTaskTrendStatusLine() {
  if (!state.reportTaskTrendCopyStatus) return "";
  return `<small class="task-result muted">Последний тренд задач: ${escapeAttribute(reportTaskTrendSummary(state.reportTaskTrendCopyStatus))}</small>`;
}

function reportTaskTrendPanel() {
  const rows = reportTaskTrendRows();
  return `<div class="activity-list report-task-trend">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportTaskTrendSummary(rows)}</strong>
      <span>Owner видит короткие окна исполнения: сегодня, 7 дней и 30 дней.</span>
      <small>Источник: текущий task slice + task audit journal; browser/click QA этим не подтверждается.</small>
      ${reportTaskTrendStatusLine()}
      <button class="button button-secondary" data-copy-report-task-trend type="button">Скопировать тренд</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${row.created} создано · ${row.touched} обновлено · ${row.movements} движений · ${row.results} результатов · ${row.closed} закрытий</span>
        <small>${row.statusMovements} смен статуса · ${row.late} просрочено сейчас · ${row.stale} без движения сейчас · ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportTaskTrendText() {
  const rows = reportTaskTrendRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · тренд исполнения задач",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    reportTaskTrendSummary(rows),
    "Источник: текущий task slice + task audit journal. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}`);
    lines.push(`   Создано: ${row.created} · обновлено: ${row.touched} · движений: ${row.movements} · результатов: ${row.results} · закрытий: ${row.closed}`);
    lines.push(`   Сейчас: ${row.late} просрочено · ${row.stale} без движения · смен статуса в окне: ${row.statusMovements}`);
    lines.push(`   Следующее действие: ${row.action}`);
  });
  return lines.join("\n");
}

function reportOwnerActionPlanRows() {
  const responsibilityRows = taskResponsibilityRows();
  const movementRows = reportTaskMovementRows();
  const weeklyRows = reportWeeklyExecutionRows();
  const trendRows = reportTaskTrendRows();
  const topResponsibility = responsibilityRows[0];
  const topMovement = movementRows[0];
  const todayTrend = trendRows[0];
  const weekTrend = trendRows[1];
  const overdue = responsibilityRows.reduce((sum, row) => sum + row.late, 0);
  const stale = responsibilityRows.reduce((sum, row) => sum + row.stale, 0);
  const hygiene = responsibilityRows.reduce((sum, row) => sum + row.hygiene, 0);
  const noResult = responsibilityRows.reduce((sum, row) => sum + row.noResult, 0);
  const rows = [
    {
      label: "Первый разговор",
      value: topResponsibility
        ? `${topResponsibility.name}: ${topResponsibility.open} открыто · ${topResponsibility.late} просрочено · ${topResponsibility.stale} без движения`
        : "нет ответственного с открытым давлением",
      status: topResponsibility?.late ? "danger" : topResponsibility?.score ? "warning" : "ok",
      action: topResponsibility?.action || "зафиксировать чистый срез ответственности",
    },
    {
      label: "Что закрыть сегодня",
      value: `${overdue} просрочено · ${stale} без движения · ${hygiene} гигиена · ${noResult} без результата`,
      status: overdue ? "danger" : stale || hygiene || noResult ? "warning" : "ok",
      action: overdue
        ? "снять просрочки до конца дня"
        : stale
          ? "получить апдейты по задачам без движения"
          : hygiene || noResult
            ? "закрыть поля гигиены и результаты"
            : "оставить как контроль нормы",
    },
    {
      label: "Факт исполнения",
      value: topMovement
        ? `${topMovement.actor}: ${topMovement.count} движений · ${topMovement.result} результатов · ${topMovement.done} закрытий`
        : "в audit journal нет движения задач",
      status: topMovement ? (topMovement.result || topMovement.done ? "ok" : "warning") : "warning",
      action: topMovement ? `проверить качество последнего движения: ${topMovement.lastDetail || "без деталей"}` : "попросить команду записать движение задач",
    },
    {
      label: "Темп недели",
      value: weekTrend
        ? `${weekTrend.movements} движений за 7 дней · ${todayTrend?.movements || 0} сегодня · ${weekTrend.results} результатов`
        : "нет окна тренда",
      status: weekTrend?.status || "warning",
      action: weekTrend?.action || "запланировать движение задач на неделю",
    },
  ];
  const criticalWeekly = weeklyRows.find(row => row.status === "danger");
  if (criticalWeekly) {
    rows.unshift({
      label: "Критичный вывод недели",
      value: criticalWeekly.value,
      status: "danger",
      action: criticalWeekly.action,
    });
  }
  return rows;
}

function reportOwnerActionPlanSummary(rows = reportOwnerActionPlanRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} решений · ${danger} критично · ${warning} требуют внимания · фокус: ${first?.label || "нет"}`;
}

function reportOwnerActionPlanStatusLine() {
  if (!state.reportOwnerActionPlanCopyStatus) return "";
  return `<small class="task-result muted">Последний план owner: ${escapeAttribute(reportOwnerActionPlanSummary(state.reportOwnerActionPlanCopyStatus))}</small>`;
}

function reportOwnerActionPlanPanel() {
  const rows = reportOwnerActionPlanRows();
  return `<div class="activity-list report-owner-action-plan">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerActionPlanSummary(rows)}</strong>
      <span>Owner получает короткий план управленческих решений из ответственности, движения, недели и тренда.</span>
      <small>Источник: текущий task slice + task audit journal; browser/click QA этим не подтверждается.</small>
      ${reportOwnerActionPlanStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-action-plan type="button">Скопировать план owner</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Решение: ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerActionPlanText() {
  const rows = reportOwnerActionPlanRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · план действий owner по задачам",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    reportOwnerActionPlanSummary(rows),
    "Источник: responsibility control + weekly execution + task trend + task audit journal. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Решение owner: ${row.action}`);
  });
  return lines.join("\n");
}

function reportOwnerCommitmentRows() {
  const planRows = reportOwnerActionPlanRows();
  const movementRows = reportTaskMovementRows();
  const movementTotal = movementRows.reduce((sum, row) => sum + row.count, 0);
  const resultTotal = movementRows.reduce((sum, row) => sum + row.result, 0);
  const openRows = planRows.filter(row => row.status !== "ok");
  const rows = (openRows.length ? openRows : planRows.slice(0, 2)).map((row, index) => {
    const needsResult = row.status !== "ok" || /результ|движ|апдейт|просроч/i.test(row.action);
    const evidence = needsResult
      ? (resultTotal ? "нужен свежий результат в task audit journal" : "нужен записанный результат или статус в задаче")
      : "достаточно оставить в недельном контроле";
    return {
      label: row.label,
      value: row.value,
      action: row.action,
      status: row.status,
      evidence,
      ownerCheckpoint: index === 0 ? "сегодня" : "до следующего owner-отчёта",
    };
  });
  if (!rows.length) {
    return [{
      label: "Решений нет",
      value: `Движений задач: ${movementTotal}`,
      action: "оставить контроль решений пустым",
      status: "ok",
      evidence: "новых owner-обязательств нет",
      ownerCheckpoint: "следующий отчёт",
    }];
  }
  return rows;
}

function reportOwnerCommitmentSummary(rows = reportOwnerCommitmentRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status !== "ok") || rows[0];
  return `${rows.length} обязательств · ${danger} критично · ${warning} под контролем · первый чек: ${first?.ownerCheckpoint || "нет"}`;
}

function reportOwnerCommitmentStatusLine() {
  if (!state.reportOwnerCommitmentCopyStatus) return "";
  return `<small class="task-result muted">Последний контроль решений: ${escapeAttribute(reportOwnerCommitmentSummary(state.reportOwnerCommitmentCopyStatus))}</small>`;
}

function reportOwnerCommitmentPanel() {
  const rows = reportOwnerCommitmentRows();
  return `<div class="activity-list report-owner-commitments">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerCommitmentSummary(rows)}</strong>
      <span>Owner видит, какие решения из плана ещё требуют факта закрытия.</span>
      <small>Источник: План действий owner + task audit journal; это контроль обязательств, не browser/click QA.</small>
      ${reportOwnerCommitmentStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-commitments type="button">Скопировать контроль решений</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>${escapeAttribute(row.ownerCheckpoint)} · доказательство: ${escapeAttribute(row.evidence)} · ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerCommitmentText() {
  const rows = reportOwnerCommitmentRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · контроль решений owner по задачам",
    `Срез: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск: ${query}` : "Поиск: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача: ${taskHandoffFocusLabel()}` : "Передача: все получатели",
    reportOwnerCommitmentSummary(rows),
    "Источник: План действий owner + task audit journal. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Решение owner: ${row.action}`);
    lines.push(`   Чек: ${row.ownerCheckpoint} · доказательство закрытия: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportOwnerWeeklySummaryRows() {
  const planRows = reportOwnerActionPlanRows();
  const commitmentRows = reportOwnerCommitmentRows();
  const activeAlerts = scopedAllAlerts().filter(alert => alert.status !== "resolved");
  const breachedAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "breached");
  const criticalAlerts = activeAlerts.filter(alert => alert.severity === "danger");
  const finance = financeModel();
  const budgetRisk = budgetRows().find(row => row.status === "danger") || budgetRows().find(row => row.status === "warning");
  const channels = marketingChannels();
  const topChannel = channels[0];
  const weakChannel = [...channels].reverse().find(channel => channel.views || channel.clicks || channel.leads || channel.buyers) || channels[channels.length - 1];
  const totals = marketingTotals();
  const firstTaskRisk = commitmentRows.find(row => row.status !== "ok") || planRows.find(row => row.status !== "ok") || planRows[0];
  return [
    {
      label: "Задачи owner",
      value: firstTaskRisk
        ? `${reportOwnerActionPlanSummary(planRows)} · чек: ${reportOwnerCommitmentSummary(commitmentRows)}`
        : "задачи под контролем",
      status: firstTaskRisk?.status || "ok",
      action: firstTaskRisk?.action || "оставить недельный контроль без эскалации",
    },
    {
      label: "Алерты и SLA",
      value: `${activeAlerts.length} активных · ${criticalAlerts.length} критичных · ${breachedAlerts.length} SLA просрочено`,
      status: criticalAlerts.length || breachedAlerts.length ? "danger" : activeAlerts.length ? "warning" : "ok",
      action: breachedAlerts.length
        ? "закрыть просроченные SLA и поднять owner-эскалации"
        : criticalAlerts.length
          ? "разобрать критичные сигналы до конца дня"
          : activeAlerts.length
            ? "проверить очередь предупреждений и назначить владельцев"
            : "очередь уведомлений в норме",
    },
    {
      label: "Финансы недели",
      value: `${money.format(finance.freeCash)} свободно · runway ${finance.runway} мес · дебиторка ${money.format(finance.receivables)}`,
      status: finance.runway < 1.5 || finance.freeCash <= 0 ? "danger" : budgetRisk ? budgetRisk.status : "ok",
      action: finance.runway < 1.5 || finance.freeCash <= 0
        ? "заморозить лишние расходы и собрать дебиторку"
        : budgetRisk
          ? `${budgetRisk.owner}: ${budgetRisk.advice}`
          : "работать по плану и держать резерв",
    },
    {
      label: "Маркетинг недели",
      value: topChannel
        ? `${topChannel.name}: ROMI ${topChannel.romi}% · лиды ${topChannel.leads} · оплаты ${topChannel.buyers}`
        : "маркетинговых сигналов пока нет",
      status: weakChannel && weakChannel.romi < 120 ? "warning" : totals.buyers ? "ok" : "warning",
      action: weakChannel && weakChannel.romi < 120
        ? `${weakChannel.name}: ${weakChannel.decision} и сверить путь до оплаты`
        : topChannel
          ? `${topChannel.name}: ${topChannel.decision}`
          : "проверить интеграции сайта, UTM и оплаты",
    },
  ];
}

function reportOwnerWeeklySummarySummary(rows = reportOwnerWeeklySummaryRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} контурa · ${danger} критично · ${warning} требуют внимания · фокус: ${first?.label || "нет"}`;
}

function reportOwnerWeeklySummaryStatusLine() {
  if (!state.reportOwnerWeeklySummaryCopyStatus) return "";
  return `<small class="task-result muted">Последняя недельная сводка: ${escapeAttribute(reportOwnerWeeklySummarySummary(state.reportOwnerWeeklySummaryCopyStatus))}</small>`;
}

function reportOwnerWeeklySummaryPanel() {
  const rows = reportOwnerWeeklySummaryRows();
  return `<div class="activity-list report-owner-weekly-summary">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerWeeklySummarySummary(rows)}</strong>
      <span>Owner получает один weekly summary по задачам, алертам, деньгам и маркетингу.</span>
      <small>Источник: task reports + alerts + finance + marketing. Browser/click QA этим не подтверждается.</small>
      ${reportOwnerWeeklySummaryStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-weekly-summary type="button">Скопировать weekly summary</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Решение: ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerWeeklySummaryText() {
  const rows = reportOwnerWeeklySummaryRows();
  const query = taskSearchQuery();
  const assignee = state.taskAssigneeFilter === "all" ? "вся команда" : state.taskAssigneeFilter;
  const lines = [
    "IQ Barakah CRM · недельная сводка owner",
    `Срез задач: срок ${taskDueFilterLabel()} · ответственный: ${assignee}`,
    query ? `Поиск задач: ${query}` : "Поиск задач: не задан",
    taskHandoffFocusLabel() !== "все получатели" ? `Передача задач: ${taskHandoffFocusLabel()}` : "Передача задач: все получатели",
    reportOwnerWeeklySummarySummary(rows),
    "Источник: task reports + alerts + finance + marketing. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Решение owner: ${row.action}`);
  });
  return lines.join("\n");
}

function reportOwnerRiskDigestRows() {
  const summaryRows = reportOwnerWeeklySummaryRows();
  const integrationRows = reportIntegrationQaRows();
  const activeAlerts = scopedAllAlerts().filter(alert => alert.status !== "resolved");
  const breachedAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "breached");
  const dueSoonAlerts = activeAlerts.filter(alert => alertSlaInfo(alert).status === "due_soon");
  const criticalAlerts = activeAlerts.filter(alert => alert.severity === "danger");
  const finance = financeModel();
  const budgetRisk = budgetRows().find(row => row.status === "danger") || budgetRows().find(row => row.status === "warning");
  const marketingDecisions = marketingSpendDecisionRows();
  const marketingRisk = marketingDecisions.find(row => row.action !== "scale") || marketingDecisions[0];
  const taskRisk = summaryRows.find(row => row.label === "Задачи owner") || summaryRows[0];
  const integrationRisk = integrationRows.find(row => row.status !== "ok") || integrationRows[0];
  const rows = [
    {
      label: "Первый риск owner",
      value: taskRisk ? `${taskRisk.label}: ${taskRisk.value}` : "операционный риск не найден",
      status: taskRisk?.status || "ok",
      action: taskRisk?.action || "оставить регулярный weekly review",
      evidence: "Недельная сводка owner + Контроль решений owner",
      checkpoint: taskRisk?.status === "danger" ? "сегодня" : taskRisk?.status === "warning" ? "48 часов" : "weekly review",
    },
    {
      label: "SLA и алерты",
      value: `${activeAlerts.length} активных · ${criticalAlerts.length} критичных · ${breachedAlerts.length} просрочено · ${dueSoonAlerts.length} скоро SLA`,
      status: criticalAlerts.length || breachedAlerts.length ? "danger" : dueSoonAlerts.length || activeAlerts.length ? "warning" : "ok",
      action: breachedAlerts.length
        ? "закрыть просроченные SLA и записать результат"
        : criticalAlerts.length
          ? "разобрать критичные алерты до конца дня"
          : dueSoonAlerts.length
            ? "назначить владельцев до нарушения SLA"
            : activeAlerts.length
              ? "проверить очередь предупреждений"
              : "алерты без эскалации",
      evidence: "Центр уведомлений + alert SLA",
      checkpoint: breachedAlerts.length || criticalAlerts.length ? "сегодня" : dueSoonAlerts.length ? "24 часа" : "weekly review",
    },
    {
      label: "Деньги и резерв",
      value: `${money.format(finance.freeCash)} свободно · runway ${finance.runway} мес · резерв ${money.format(finance.reserves)}`,
      status: finance.runway < 1.5 || finance.freeCash <= 0 ? "danger" : budgetRisk ? budgetRisk.status : "ok",
      action: finance.runway < 1.5 || finance.freeCash <= 0
        ? "стоп необязательным расходам и сбор дебиторки"
        : budgetRisk
          ? `${budgetRisk.owner}: ${budgetRisk.advice}`
          : "подтвердить резерв перед новыми расходами",
      evidence: "Финансы + проверка резерва",
      checkpoint: finance.runway < 1.5 || finance.freeCash <= 0 ? "сегодня" : "до нового бюджета",
    },
    {
      label: "Маркетинг и атрибуция",
      value: marketingRisk
        ? `${marketingRisk.name}: ${marketingRisk.decision} · ${marketingRisk.reason}`
        : "нет маркетингового решения",
      status: marketingRisk && marketingRisk.action !== "scale" ? "warning" : "ok",
      action: marketingRisk
        ? `${marketingRisk.name}: ${marketingRisk.decision} перед масштабированием`
        : "проверить UTM, заявки и оплаты",
      evidence: "Куда лить рекламу + CRM/Yandex linkage",
      checkpoint: marketingRisk && marketingRisk.action !== "scale" ? "48 часов" : "weekly review",
    },
    {
      label: "Внешние контракты",
      value: integrationRisk
        ? `${integrationRisk.name}: ${integrationRisk.qaRisk}`
        : "интеграционный QA пуст",
      status: integrationRisk?.status === "ok" ? "ok" : "warning",
      action: integrationRisk?.ownerDecision || "выбрать первый CRM smoke",
      evidence: "Интеграционный контроль owner",
      checkpoint: integrationRisk?.status === "ok" ? "weekly review" : "следующий smoke",
    },
  ];
  return rows;
}

function reportOwnerRiskDigestSummary(rows = reportOwnerRiskDigestRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} рисков · ${danger} критично · ${warning} требуют внимания · первый: ${first?.label || "нет"}`;
}

function reportOwnerRiskDigestStatusLine() {
  if (!state.reportOwnerRiskDigestCopyStatus) return "";
  return `<small class="task-result muted">Последний риск-дайджест owner: ${escapeAttribute(reportOwnerRiskDigestSummary(state.reportOwnerRiskDigestCopyStatus))}</small>`;
}

function reportOwnerRiskDigestPanel() {
  const rows = reportOwnerRiskDigestRows();
  return `<div class="activity-list report-owner-risk-digest">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerRiskDigestSummary(rows)}</strong>
      <span>Owner получает короткую очередь рисков перед weekly review: что проверить, чем доказать и когда ждать факт.</span>
      <small>Источник: weekly summary + alerts + finance + marketing + integration QA. Browser/click QA этим не подтверждается.</small>
      ${reportOwnerRiskDigestStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-risk-digest type="button">Скопировать риск-дайджест</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.checkpoint)} · ${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Действие: ${escapeAttribute(row.action)} · доказательство: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerRiskDigestText() {
  const rows = reportOwnerRiskDigestRows();
  const lines = [
    "IQ Barakah CRM · риск-дайджест owner",
    reportOwnerRiskDigestSummary(rows),
    "Источник: weekly summary + alerts + finance + marketing + integration QA. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.checkpoint} · ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Действие owner: ${row.action}`);
    lines.push(`   Доказательство: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportOwnerTodayActionRows() {
  const riskRows = reportOwnerRiskDigestRows();
  const followUpRows = reportOwnerFollowUpRows();
  const weeklyRows = reportOwnerWeeklySummaryRows();
  const aiOpenRows = aiTasks()
    .filter(task => aiTaskFollowUpStatus(task) !== "closed")
    .map(task => ({
      label: task.title || "AI-задача",
      value: `${aiTaskSourceLabel(task)} · ${aiActionLabel(aiTaskActionType(task))} · ${task.assignee || "без владельца"}`,
      status: aiTaskFollowUpStatus(task) === "overdue" ? "danger" : "warning",
      action: aiTaskFollowUpStatus(task) === "no_result"
        ? "попросить результат по AI-задаче и закрыть follow-up"
        : aiTaskFollowUpStatus(task) === "overdue"
          ? "снять просрочку AI-задачи сегодня"
          : "довести AI-задачу до факта",
      proof: task.result ? `результат: ${task.result}` : "нужен результат в задаче или audit fact",
      owner: task.assignee || "Owner",
      source: "AI follow-up",
    }));
  const firstRisk = riskRows.find(row => row.status === "danger") || riskRows.find(row => row.status === "warning") || riskRows[0];
  const firstFollowUp = followUpRows.find(row => row.due === "сегодня") || followUpRows.find(row => row.status !== "ok") || followUpRows[0];
  const firstWeekly = weeklyRows.find(row => row.status === "danger") || weeklyRows.find(row => row.status === "warning") || weeklyRows[0];
  const firstAi = aiOpenRows[0];
  const rows = [
    {
      label: "Первый owner-рычаг",
      value: firstRisk ? `${firstRisk.label}: ${firstRisk.value}` : "рисковый контур не найден",
      status: firstRisk?.status || "ok",
      action: firstRisk?.action || "оставить регулярный контроль без эскалации",
      proof: firstRisk?.evidence || "риск-дайджест owner",
      owner: "Owner",
      source: "Риск-дайджест owner",
    },
    {
      label: "Кому поставить факт",
      value: firstFollowUp ? `${firstFollowUp.owner}: ${firstFollowUp.label} · ${firstFollowUp.value}` : "follow-up очередь пустая",
      status: firstFollowUp?.status || "ok",
      action: firstFollowUp?.followUp || "не назначать новый follow-up без сигнала",
      proof: firstFollowUp?.evidence || "follow-up owner",
      owner: firstFollowUp?.owner || "Owner",
      source: "Follow-up owner",
    },
    {
      label: "AI без результата",
      value: firstAi ? firstAi.value : "открытых AI follow-up нет",
      status: firstAi?.status || "ok",
      action: firstAi?.action || "не создавать новую AI-задачу без доказанного эффекта",
      proof: firstAi?.proof || "AI follow-up закрыт или пуст",
      owner: firstAi?.owner || "Owner",
      source: firstAi?.source || "AI follow-up",
    },
    {
      label: "Контур дня",
      value: firstWeekly ? `${firstWeekly.label}: ${firstWeekly.value}` : "weekly summary пустой",
      status: firstWeekly?.status || "ok",
      action: firstWeekly?.action || "держать текущий weekly rhythm",
      proof: "weekly summary + task/finance/marketing signals",
      owner: "Owner",
      source: "Недельная сводка owner",
    },
  ];
  return rows.sort((a, b) => ({ danger: 0, warning: 1, ok: 2 }[a.status] - { danger: 0, warning: 1, ok: 2 }[b.status]));
}

function reportOwnerTodayActionSummary(rows = reportOwnerTodayActionRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} действия · ${danger} критично · ${warning} требуют внимания · первое: ${first?.label || "нет"}`;
}

function reportOwnerTodayActionStatusLine() {
  const lines = [];
  if (state.reportOwnerTodayActionCopyStatus) {
    lines.push(`Последний план на сегодня owner: ${reportOwnerTodayActionSummary(state.reportOwnerTodayActionCopyStatus)}`);
  }
  if (state.reportOwnerTodayTaskStatus) {
    lines.push(`Последнее создание задач: ${reportOwnerTodayTaskSummary(state.reportOwnerTodayTaskStatus)}`);
  }
  if (!lines.length) return "";
  return `<small class="task-result muted">${lines.map(escapeAttribute).join(" · ")}</small>`;
}

function reportOwnerTodayTaskKey(row = {}, index = 0) {
  const source = slugifyUtm(row.source || "owner-today");
  const label = slugifyUtm(row.label || `action-${index + 1}`);
  return `owner-today-${source}-${label}`;
}

function reportOwnerTodayExistingTask(autoKey) {
  return state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === String(autoKey));
}

function reportOwnerTodayTaskRows(rows = reportOwnerTodayActionRows()) {
  return rows.map((row, index) => {
    const autoKey = reportOwnerTodayTaskKey(row, index);
    const existing = reportOwnerTodayExistingTask(autoKey);
    const owner = String(row.owner || "Owner").trim() || "Owner";
    const title = `${row.label}: ${row.action}`;
    return {
      autoKey,
      existing,
      title,
      clientId: "",
      client: "",
      assignee: owner,
      priority: row.status === "danger" || row.status === "warning" ? "high" : "normal",
      status: "todo",
      due: "Сегодня",
      source: "owner_today",
      aiActionType: "owner_today_action",
      aiSourceScreen: "reports",
      followUpStatus: "no_result",
      detail: `${row.value} · proof: ${row.proof} · источник: ${row.source}`,
      reason: `${row.source}: ${row.value}`,
      proof: row.proof,
      ownerAction: row.action,
      reportStatus: row.status,
    };
  });
}

function taskIsOwnerToday(task = {}) {
  const autoKey = String(task.autoKey || "");
  return task.source === "owner_today"
    || task.aiActionType === "owner_today_action"
    || autoKey.startsWith("owner-today-");
}

function ownerTodayProofSuggestion(task = {}) {
  const proof = String(task.proof || task.detail || "факт закрыт в CRM").trim();
  const action = String(task.ownerAction || task.title || "задача owner today").trim();
  const source = String(task.reason || task.source || "План на сегодня owner").trim();
  return `Proof: ${proof}. Действие: ${action}. Источник: ${source}`.slice(0, 320);
}

function ownerTodayProofRows() {
  return state.tasks
    .filter(taskIsOwnerToday)
    .map(task => ({
      ...task,
      proofResult: String(task.result || "").trim() || ownerTodayProofSuggestion(task),
    }))
    .sort((a, b) => (a.status === "done") - (b.status === "done") || String(a.due || "").localeCompare(String(b.due || "")));
}

function ownerTodayProofSummary(rows = ownerTodayProofRows()) {
  const open = rows.filter(row => row.status !== "done").length;
  const done = rows.filter(row => row.status === "done").length;
  const noResult = rows.filter(row => !String(row.result || "").trim()).length;
  return `${rows.length} owner_today задач · ${open} открыто · ${done} закрыто · ${noResult} без результата`;
}

function ownerTodayProofStatusLine() {
  if (!state.ownerTodayProofCloseStatus) return "";
  return `<small class="task-result muted">Последнее закрытие proof: ${escapeAttribute(ownerTodayProofSummary(state.ownerTodayProofCloseStatus))}</small>`;
}

function ownerTodayProofPanel() {
  const rows = ownerTodayProofRows();
  if (!rows.length) {
    return `<div class="empty-state">
      <strong>Задач из плана owner пока нет</strong>
      <span>Открой Отчёты и нажми «Создать задачи на сегодня», чтобы здесь появился контроль результата.</span>
    </div>`;
  }
  return `<div class="activity-list owner-today-proof-list">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "done" && !String(row.result || "").trim()) ? "warning" : ""}">
      <strong>${ownerTodayProofSummary(rows)}</strong>
      <span>Этот блок закрывает рекомендации фактами: результат записывается в задачу, статус становится «Готово».</span>
      <small>Proof берётся из безопасного owner action/proof текста без контактов, токенов, ссылок доступа и provider payloads.</small>
      ${ownerTodayProofStatusLine()}
      <button class="button button-secondary" data-owner-today-task-focus type="button">Показать owner_today</button>
    </div>
    ${rows.slice(0, 8).map(row => `
      <div class="activity-row workload-row ${row.status === "done" ? "" : !String(row.result || "").trim() ? "warning" : ""}">
        <strong>${escapeAttribute(row.title || "Owner today")}</strong>
        <span>${escapeAttribute(row.assignee || "Owner")} · ${escapeAttribute(row.due || row.dueAt || "без срока")} · ${taskStatusLabel(row.status)}</span>
        <small>${row.result ? `Результат: ${escapeAttribute(row.result)}` : `Proof к закрытию: ${escapeAttribute(row.proofResult)}`}</small>
        ${row.status === "done" ? "" : `<button class="button button-secondary" data-owner-today-proof-close="${escapeAttribute(row.id)}" type="button">Закрыть proof</button>`}
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerDigestRows() {
  const proposedRows = reportOwnerTodayActionRows();
  const tasks = ownerTodayProofRows();
  const taskRows = tasks.map(task => {
    const result = String(task.result || "").trim();
    const closed = task.status === "done";
    return {
      title: task.title || "Owner today",
      owner: task.assignee || "Owner",
      status: closed && result ? "closed_with_proof" : closed ? "closed_no_proof" : "open",
      proof: result || task.proof || task.proofResult || "proof ещё не записан",
      action: task.ownerAction || task.title || "закрыть owner_today задачу",
      due: task.due || task.dueAt || "без срока",
      source: task.reason || task.source || "План на сегодня owner",
    };
  });
  const proposedOnly = proposedRows
    .filter(row => !taskRows.some(task => String(task.action || "").includes(String(row.action || ""))))
    .map(row => ({
      title: row.label,
      owner: row.owner || "Owner",
      status: "proposed",
      proof: row.proof || "proof из плана owner",
      action: row.action || "создать задачу owner_today",
      due: "Сегодня",
      source: row.source || "План на сегодня owner",
    }));
  return [...taskRows, ...proposedOnly].slice(0, 12);
}

function reportOwnerDigestSummary(rows = reportOwnerDigestRows()) {
  const proposed = rows.filter(row => row.status === "proposed").length;
  const created = rows.filter(row => row.status !== "proposed").length;
  const closed = rows.filter(row => row.status === "closed_with_proof").length;
  const noProof = rows.filter(row => row.status === "closed_no_proof" || row.status === "open").length;
  const tomorrow = rows.filter(row => row.status === "open" || row.status === "proposed").length;
  return `${rows.length} пунктов · ${proposed} предложено · ${created} задач · ${closed} закрыто proof · ${noProof} без proof · ${tomorrow} добить завтра`;
}

function reportOwnerDigestStatusLine() {
  if (!state.reportOwnerDigestCopyStatus) return "";
  return `<small class="task-result muted">Последний owner digest: ${escapeAttribute(reportOwnerDigestSummary(state.reportOwnerDigestCopyStatus))}</small>`;
}

function reportOwnerDigestPanel() {
  const rows = reportOwnerDigestRows();
  const tomorrow = rows.filter(row => row.status === "open" || row.status === "proposed").slice(0, 4);
  return `<div class="activity-list report-owner-digest">
    <div class="activity-row workload-row ${tomorrow.length ? "warning" : ""}">
      <strong>${reportOwnerDigestSummary(rows)}</strong>
      <span>Digest отвечает собственнику: что CRM предложила, что стало задачей, что закрыто фактом и что завтра добить.</span>
      <small>Экспортирует только безопасные поля: действие, владелец, статус, proof и источник без контактов, токенов, ссылок доступа и provider payloads.</small>
      ${reportOwnerDigestStatusLine()}
      <div class="owner-action-buttons">
        <button class="button button-secondary" data-copy-report-owner-digest type="button">Скопировать owner digest</button>
        <button class="button button-secondary" data-owner-today-task-focus type="button">Показать owner_today</button>
      </div>
    </div>
    ${rows.slice(0, 8).map(row => `
      <div class="activity-row workload-row ${row.status === "closed_with_proof" ? "" : "warning"}">
        <strong>${escapeAttribute(row.title)} · ${escapeAttribute(row.owner)}</strong>
        <span>${escapeAttribute(reportOwnerDigestStatusLabel(row.status))} · ${escapeAttribute(row.due)}</span>
        <small>Действие: ${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)} · источник: ${escapeAttribute(row.source)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerDigestStatusLabel(status) {
  if (status === "closed_with_proof") return "закрыто proof";
  if (status === "closed_no_proof") return "закрыто без proof";
  if (status === "proposed") return "предложено";
  return "открыто";
}

function reportOwnerTodayTaskSummary(rows = state.reportOwnerTodayTaskStatus || reportOwnerTodayTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const first = rows.find(row => row.created) || rows.find(row => row.skipped || row.existing) || rows[0];
  return `${created} создано · ${skipped} уже были · первый: ${first?.title || "нет"}`;
}

function reportOwnerTodayActionPanel() {
  const rows = reportOwnerTodayActionRows();
  return `<div class="activity-list report-owner-today-action">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerTodayActionSummary(rows)}</strong>
      <span>Owner видит не отчёт ради отчёта, а сегодняшнюю очередь: что решить, кому поручить и каким proof закрыть.</span>
      <small>Источник: риск-дайджест + follow-up + AI-задачи + weekly summary. Не копирует контакты, ссылки доступа, payloads, токены или private data.</small>
      ${reportOwnerTodayActionStatusLine()}
      <div class="owner-action-buttons">
        <button class="button button-secondary" data-copy-report-owner-today-action type="button">Скопировать план на сегодня</button>
        <button class="button" data-create-report-owner-today-tasks type="button">Создать задачи на сегодня</button>
      </div>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)} · ${escapeAttribute(row.owner)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Действие: ${escapeAttribute(row.action)} · proof: ${escapeAttribute(row.proof)} · источник: ${escapeAttribute(row.source)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerTodayActionText() {
  const rows = reportOwnerTodayActionRows();
  const lines = [
    "IQ Barakah CRM · план owner на сегодня",
    reportOwnerTodayActionSummary(rows),
    "Источник: риск-дайджест + follow-up + AI-задачи + weekly summary. Текст не включает контакты, ссылки доступа, provider payloads, токены или private data.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label} · ${row.owner}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Действие owner: ${row.action}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Источник: ${row.source}`);
  });
  return lines.join("\n");
}

function reportOwnerDigestText() {
  const rows = reportOwnerDigestRows();
  const lines = [
    "IQ Barakah CRM · owner digest export",
    reportOwnerDigestSummary(rows),
    "Источник: План на сегодня owner + owner_today задачи + proof закрытия. Browser/click QA считать пройденным только после реального прогона.",
    "",
    "Что CRM предложила / что создано / что закрыто / что добить:",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.title} · ${row.owner} · ${reportOwnerDigestStatusLabel(row.status)}`);
    lines.push(`   Действие: ${row.action}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Срок/источник: ${row.due} · ${row.source}`);
  });
  const tomorrow = rows.filter(row => row.status === "open" || row.status === "proposed").slice(0, 4);
  lines.push("");
  lines.push("Добить завтра:");
  if (tomorrow.length) {
    tomorrow.forEach((row, index) => lines.push(`${index + 1}. ${row.owner}: ${row.action} · proof: ${row.proof}`));
  } else {
    lines.push("1. Все owner_today пункты закрыты proof-ом. Дальше создавать новые задачи только после review результата.");
  }
  return lines.join("\n");
}

function reportOwnerWeeklyReviewRows() {
  const summaryRows = reportOwnerWeeklySummaryRows();
  const commitmentRows = reportOwnerCommitmentRows();
  const integrationRows = reportIntegrationQaRows();
  const integrationRiskRows = integrationRows.filter(row => row.status !== "ok");
  const firstIntegrationRisk = integrationRiskRows[0] || integrationRows[0];
  const dangerRows = summaryRows.filter(row => row.status === "danger");
  const warningRows = summaryRows.filter(row => row.status === "warning");
  const firstRisk = dangerRows[0] || warningRows[0] || summaryRows[0];
  const firstCommitment = commitmentRows.find(row => row.status !== "ok") || commitmentRows[0];
  const rows = [
    {
      label: "Открыть обзор",
      value: firstRisk ? `${firstRisk.label}: ${firstRisk.value}` : "критичных контуров нет",
      status: firstRisk?.status || "ok",
      proof: "недельная сводка owner",
      action: firstRisk?.action || "подтвердить, что неделя идёт по плану",
      checkpoint: "первые 5 минут",
    },
    {
      label: "Проверить закрытие решений",
      value: firstCommitment ? `${firstCommitment.label}: ${firstCommitment.value}` : "открытых обязательств нет",
      status: firstCommitment?.status || "ok",
      proof: firstCommitment?.evidence || "обязательств к закрытию нет",
      action: firstCommitment?.action || "оставить контроль решений без эскалации",
      checkpoint: "после task review",
    },
    {
      label: "Разобрать критичные контуры",
      value: `${dangerRows.length} критично · ${warningRows.length} требуют внимания`,
      status: dangerRows.length ? "danger" : warningRows.length ? "warning" : "ok",
      proof: "алерты, финансы, маркетинг и задачи в summary",
      action: dangerRows.length
        ? `начать с ${dangerRows[0].label}: ${dangerRows[0].action}`
        : warningRows.length
          ? `разобрать ${warningRows[0].label}: ${warningRows[0].action}`
          : "оставить weekly review как контрольный ритуал",
      checkpoint: "до конца обзора",
    },
    {
      label: "Проверить integration QA",
      value: firstIntegrationRisk
        ? `${integrationRiskRows.length} требуют QA · первый: ${firstIntegrationRisk.name}: ${firstIntegrationRisk.qaRisk}`
        : "интеграционный QA-контур пока пуст",
      status: integrationRiskRows.length ? "warning" : "ok",
      proof: "Интеграционный контроль owner",
      action: firstIntegrationRisk
        ? firstIntegrationRisk.ownerDecision
        : "добавить первый CRM-контракт для внешних направлений",
      checkpoint: "после интеграционного отчёта",
    },
    {
      label: "Назначить следующий чек",
      value: firstRisk ? `следующий фокус: ${firstRisk.label}` : "следующий чек без эскалации",
      status: firstRisk?.status || "ok",
      proof: "следующий owner-отчёт должен показать статус и результат",
      action: firstRisk ? `попросить ответственного принести факт по: ${firstRisk.action}` : "зафиксировать следующий регулярный обзор",
      checkpoint: "следующая неделя",
    },
  ];
  return rows;
}

function reportOwnerWeeklyReviewSummary(rows = reportOwnerWeeklyReviewRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} шага обзора · ${danger} критично · ${warning} требуют внимания · старт: ${first?.label || "нет"}`;
}

function reportOwnerWeeklyReviewStatusLine() {
  if (!state.reportOwnerWeeklyReviewCopyStatus) return "";
  return `<small class="task-result muted">Последний weekly review: ${escapeAttribute(reportOwnerWeeklyReviewSummary(state.reportOwnerWeeklyReviewCopyStatus))}</small>`;
}

function reportOwnerWeeklyReviewPanel() {
  const rows = reportOwnerWeeklyReviewRows();
  return `<div class="activity-list report-owner-weekly-review">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerWeeklyReviewSummary(rows)}</strong>
      <span>Owner получает короткую повестку следующего weekly review с ожидаемыми доказательствами.</span>
      <small>Источник: недельная сводка owner + контроль решений. Browser/click QA этим не подтверждается.</small>
      ${reportOwnerWeeklyReviewStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-weekly-review type="button">Скопировать weekly review</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.checkpoint)} · ${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Доказательство: ${escapeAttribute(row.proof)} · действие: ${escapeAttribute(row.action)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerWeeklyReviewText() {
  const rows = reportOwnerWeeklyReviewRows();
  const lines = [
    "IQ Barakah CRM · повестка weekly review owner",
    reportOwnerWeeklyReviewSummary(rows),
    "Источник: недельная сводка owner + контроль решений. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.checkpoint} · ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Доказательство: ${row.proof}`);
    lines.push(`   Действие owner: ${row.action}`);
  });
  return lines.join("\n");
}

function reportOwnerFollowUpRows() {
  const reviewRows = reportOwnerWeeklyReviewRows();
  const responsibilityRows = taskResponsibilityRows();
  const topAssignee = responsibilityRows.find(row => row.open || row.late || row.stale || row.hygiene || row.noResult) || responsibilityRows[0];
  const fallbackOwner = topAssignee?.name || "Owner";
  return reviewRows.map((row, index) => {
    const isClosure = /закрыт|решен|решени/i.test(row.label);
    const owner = isClosure && topAssignee ? topAssignee.name : "Owner";
    const due = row.status === "danger"
      ? "сегодня"
      : row.status === "warning"
        ? "48 часов"
        : index === reviewRows.length - 1
          ? "следующая неделя"
          : "weekly review";
    const followUp = isClosure && topAssignee
      ? `${topAssignee.name}: ${topAssignee.action}`
      : row.status === "danger"
        ? `Owner держит лично: ${row.action}`
        : row.status === "warning"
          ? `${fallbackOwner}: подтвердить следующий факт`
          : "оставить как регулярный контроль";
    return {
      label: row.label,
      value: row.value,
      status: row.status,
      owner,
      due,
      action: row.action,
      evidence: row.proof,
      followUp,
    };
  });
}

function reportOwnerFollowUpSummary(rows = reportOwnerFollowUpRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const today = rows.filter(row => row.due === "сегодня").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} follow-up · ${today} сегодня · ${danger} критично · ${warning} требуют внимания · первый: ${first?.owner || "нет"}`;
}

function reportOwnerFollowUpStatusLine() {
  if (!state.reportOwnerFollowUpCopyStatus) return "";
  return `<small class="task-result muted">Последний follow-up owner: ${escapeAttribute(reportOwnerFollowUpSummary(state.reportOwnerFollowUpCopyStatus))}</small>`;
}

function reportOwnerFollowUpPanel() {
  const rows = reportOwnerFollowUpRows();
  return `<div class="activity-list report-owner-follow-up">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerFollowUpSummary(rows)}</strong>
      <span>Owner получает очередь follow-up после weekly review: кто отвечает, когда принести факт и какое доказательство нужно.</span>
      <small>Источник: Следующий weekly review + Контроль ответственности. Это план follow-up, не browser/click QA.</small>
      ${reportOwnerFollowUpStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-follow-up type="button">Скопировать follow-up</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.due)} · ${escapeAttribute(row.owner)}</strong>
        <span>${escapeAttribute(row.label)}: ${escapeAttribute(row.value)}</span>
        <small>Follow-up: ${escapeAttribute(row.followUp)} · доказательство: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerFollowUpText() {
  const rows = reportOwnerFollowUpRows();
  const lines = [
    "IQ Barakah CRM · follow-up owner после weekly review",
    reportOwnerFollowUpSummary(rows),
    "Источник: Следующий weekly review + Контроль ответственности. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.due} · ${row.owner}: ${row.label}`);
    lines.push(`   Сигнал: ${row.value}`);
    lines.push(`   Follow-up: ${row.followUp}`);
    lines.push(`   Доказательство: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportOwnerWeeklyPulseRows() {
  const weeklyRows = reportOwnerWeeklySummaryRows();
  const trendRows = reportTaskTrendRows();
  const followRows = reportOwnerFollowUpRows();
  const integrationRows = reportIntegrationQaRows();
  const qaBaselineRows = reportOwnerQaBaselineRows();
  const firstWeeklyRisk = weeklyRows.find(row => row.status === "danger") || weeklyRows.find(row => row.status === "warning") || weeklyRows[0];
  const firstTrendRisk = trendRows.find(row => row.status === "danger") || trendRows.find(row => row.status === "warning") || trendRows[0];
  const firstFollowUp = followRows.find(row => row.status === "danger") || followRows.find(row => row.status === "warning") || followRows[0];
  const firstIntegrationRisk = integrationRows.find(row => row.status !== "ok") || integrationRows[0];
  const firstQaGap = qaBaselineRows.find(row => row.status !== "ok") || qaBaselineRows[0];
  return [
    {
      label: "Первый owner-фокус",
      value: firstWeeklyRisk ? `${firstWeeklyRisk.label}: ${firstWeeklyRisk.value}` : "weekly summary без сигналов",
      status: firstWeeklyRisk?.status || "ok",
      action: firstWeeklyRisk?.action || "оставить weekly review как регулярный контроль",
      evidence: "Недельная сводка owner",
    },
    {
      label: "Движение исполнения",
      value: firstTrendRisk ? `${firstTrendRisk.label}: ${firstTrendRisk.value}` : "тренд задач пуст",
      status: firstTrendRisk?.status || "ok",
      action: firstTrendRisk?.action || "проверить короткие окна задач на weekly review",
      evidence: "Тренд исполнения задач",
    },
    {
      label: "Follow-up недели",
      value: firstFollowUp ? `${firstFollowUp.owner} · ${firstFollowUp.due}: ${firstFollowUp.label}` : "follow-up очередь пуста",
      status: firstFollowUp?.status || "ok",
      action: firstFollowUp?.followUp || "оставить регулярный контроль",
      evidence: firstFollowUp?.evidence || "Follow-up owner",
    },
    {
      label: "Интеграционный блокер",
      value: firstIntegrationRisk ? `${firstIntegrationRisk.name}: ${firstIntegrationRisk.qaRisk}` : "интеграционный QA пуст",
      status: firstIntegrationRisk?.status === "ok" ? "ok" : "warning",
      action: firstIntegrationRisk?.ownerDecision || "выбрать первый CRM smoke",
      evidence: "Интеграционный контроль owner",
    },
    {
      label: "QA базовая готовность",
      value: firstQaGap ? `${firstQaGap.screen}: ${firstQaGap.verified}/${firstQaGap.total} · ${firstQaGap.gap}` : "QA baseline пуст",
      status: firstQaGap?.status === "ok" ? "ok" : "warning",
      action: firstQaGap?.next || "держать verified controls как baseline",
      evidence: "QA baseline owner",
    },
  ];
}

function reportOwnerWeeklyPulseSummary(rows = reportOwnerWeeklyPulseRows()) {
  const danger = rows.filter(row => row.status === "danger").length;
  const warning = rows.filter(row => row.status === "warning").length;
  const first = rows.find(row => row.status === "danger") || rows.find(row => row.status === "warning") || rows[0];
  return `${rows.length} сигналов недели · ${danger} критично · ${warning} требуют внимания · первый: ${first?.label || "нет"}`;
}

function reportOwnerWeeklyPulseStatusLine() {
  if (!state.reportOwnerWeeklyPulseCopyStatus) return "";
  return `<small class="task-result muted">Последний пульс недели owner: ${escapeAttribute(reportOwnerWeeklyPulseSummary(state.reportOwnerWeeklyPulseCopyStatus))}</small>`;
}

function reportOwnerWeeklyPulsePanel() {
  const rows = reportOwnerWeeklyPulseRows();
  return `<div class="activity-list report-owner-weekly-pulse">
    <div class="activity-row workload-row ${rows.some(row => row.status === "danger") ? "danger" : rows.some(row => row.status === "warning") ? "warning" : ""}">
      <strong>${reportOwnerWeeklyPulseSummary(rows)}</strong>
      <span>Owner получает компактный executive pulse: weekly summary, task trend, follow-up, integration QA и durable QA baseline в одном срезе.</span>
      <small>Источник: существующие owner reports. Это управленческая сводка, не новый browser/click QA pass.</small>
      ${reportOwnerWeeklyPulseStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-weekly-pulse type="button">Скопировать пульс недели</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "danger" ? "danger" : row.status === "warning" ? "warning" : ""}">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Действие: ${escapeAttribute(row.action)} · доказательство: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerWeeklyPulseText() {
  const rows = reportOwnerWeeklyPulseRows();
  const lines = [
    "IQ Barakah CRM · пульс недели owner",
    reportOwnerWeeklyPulseSummary(rows),
    "Источник: Недельная сводка owner + Тренд исполнения задач + Follow-up owner + Интеграционный контроль owner + QA baseline owner. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label}: ${row.value}`);
    lines.push(`   Статус: ${row.status === "danger" ? "критично" : row.status === "warning" ? "требует внимания" : "норма"}`);
    lines.push(`   Действие owner: ${row.action}`);
    lines.push(`   Доказательство: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportOwnerQaDebtRows() {
  return [
    {
      label: "Главная daily pulse",
      selector: "data-copy-owner-daily-pulse",
      screen: "Главная",
      expected: "Последний daily pulse + todayFocus",
      status: state.ownerDailyPulseCopyStatus ? "ok" : "warning",
      action: "кликнуть daily pulse и подтвердить видимую последнюю копию",
      evidence: state.ownerDailyPulseCopyStatus
        ? ownerDailyPulseSummary(state.ownerDailyPulseCopyStatus)
        : "browser/click pass не записан в текущей сессии",
    },
    {
      label: "QA daily pulse",
      selector: "data-copy-owner-daily-pulse-qa",
      screen: "Главная",
      expected: "Последний QA daily pulse + todayFocus",
      status: state.ownerDailyPulseQaCopyStatus ? "ok" : "warning",
      action: "кликнуть QA checklist и сверить, что чеклист копируется",
      evidence: state.ownerDailyPulseQaCopyStatus
        ? ownerDailyPulseQaSummary(state.ownerDailyPulseQaCopyStatus)
        : "ожидает реальный browser/click runner",
    },
    {
      label: "Evidence daily pulse",
      selector: "data-copy-owner-daily-pulse-evidence",
      screen: "Главная",
      expected: "Последний evidence daily pulse + todayFocus",
      status: state.ownerDailyPulseEvidenceCopyStatus ? "ok" : "warning",
      action: "кликнуть evidence window и проверить proof summary",
      evidence: state.ownerDailyPulseEvidenceCopyStatus
        ? ownerDailyPulseEvidenceSummary(state.ownerDailyPulseEvidenceCopyStatus)
        : "статический proof есть, click evidence не закрыт",
    },
    {
      label: "Контроль ответственности задач",
      selector: "data-copy-task-responsibility",
      screen: "Задачи",
      expected: "Последняя копия контроля + todayFocus",
      status: state.taskResponsibilityCopyStatus ? "ok" : "warning",
      action: "кликнуть контроль ответственности и сверить owner-вопросы по людям",
      evidence: state.taskResponsibilityCopyStatus
        ? taskResponsibilitySummary(state.taskResponsibilityCopyStatus)
        : "ожидает отдельный browser/click pass экрана задач",
    },
    {
      label: "QA задач",
      selector: "data-copy-task-qa-checklist",
      screen: "Задачи",
      expected: "Последняя копия QA + todayFocus",
      status: state.taskQaChecklistStatus ? "ok" : "warning",
      action: "кликнуть QA задач и подтвердить чеклист hygiene/handoff/copy controls",
      evidence: state.taskQaChecklistStatus
        ? taskQaChecklistSummary(state.taskQaChecklistStatus)
        : "ожидает отдельный browser/click pass экрана задач",
    },
    {
      label: "QA отчёт задач",
      selector: "data-copy-task-qa-report",
      screen: "Задачи",
      expected: "Последний QA-отчёт + todayFocus",
      status: state.taskQaReportStatus ? "ok" : "warning",
      action: "кликнуть QA отчёт задач и сверить owner summary перед показом",
      evidence: state.taskQaReportStatus
        ? taskQaReportSummary(state.taskQaReportStatus)
        : "ожидает отдельный browser/click pass экрана задач",
    },
    {
      label: "Риск-дайджест owner",
      selector: "data-copy-report-owner-risk-digest",
      screen: "Отчёты",
      expected: "Последний риск-дайджест owner + todayFocus",
      status: state.reportOwnerRiskDigestCopyStatus ? "ok" : "warning",
      action: "кликнуть риск-дайджест и подтвердить copied status",
      evidence: state.reportOwnerRiskDigestCopyStatus
        ? reportOwnerRiskDigestSummary(state.reportOwnerRiskDigestCopyStatus)
        : "AppleScript/Playwright runner не дошёл до DOM assertions",
    },
    {
      label: "Weekly review owner",
      selector: "data-copy-report-owner-weekly-review",
      screen: "Отчёты",
      expected: "Последний weekly review + todayFocus",
      status: state.reportOwnerWeeklyReviewCopyStatus ? "ok" : "warning",
      action: "кликнуть weekly review и сверить повестку",
      evidence: state.reportOwnerWeeklyReviewCopyStatus
        ? reportOwnerWeeklyReviewSummary(state.reportOwnerWeeklyReviewCopyStatus)
        : "ожидает click QA вместе с отчётными блоками",
    },
    {
      label: "Follow-up owner",
      selector: "data-copy-report-owner-follow-up",
      screen: "Отчёты",
      expected: "Последний follow-up owner + todayFocus",
      status: state.reportOwnerFollowUpCopyStatus ? "ok" : "warning",
      action: "кликнуть follow-up и подтвердить очередь фактов",
      evidence: state.reportOwnerFollowUpCopyStatus
        ? reportOwnerFollowUpSummary(state.reportOwnerFollowUpCopyStatus)
        : "ожидает click QA вместе с weekly review",
    },
    {
      label: "Integration smoke",
      selector: "data-copy-integration-smoke",
      screen: "Интеграции",
      expected: "Последний integration smoke + todayFocus",
      status: state.integrationQaSmokeCopyStatus ? "ok" : "warning",
      action: "кликнуть next smoke и проверить no-edit boundary",
      evidence: state.integrationQaSmokeCopyStatus
        ? integrationQaSmokeSummary(state.integrationQaSmokeCopyStatus)
        : "должен оставаться без редактирования внешних зон",
    },
    {
      label: "Integration boundary",
      selector: "data-copy-integration-boundary",
      screen: "Интеграции",
      expected: "Последний integration boundary + todayFocus",
      status: state.integrationBoundaryCopyStatus ? "ok" : "warning",
      action: "кликнуть boundary и подтвердить no-edit правило для внешних зон",
      evidence: state.integrationBoundaryCopyStatus
        ? integrationBoundarySummary(state.integrationBoundaryCopyStatus)
        : "ждёт отдельного browser/click подтверждения",
    },
  ];
}

function reportOwnerQaCoverageRows(qaRows = reportOwnerQaDebtRows()) {
  const groups = [
    {
      screen: "Главная",
      label: "Dashboard owner",
      rows: qaRows.filter(row => row.screen === "Главная"),
      proof: "daily pulse, QA daily pulse и evidence daily pulse",
      next: "держать daily pulse baseline для новых owner-срезов",
    },
    {
      screen: "Задачи",
      label: "Task cockpit owner",
      rows: qaRows.filter(row => row.screen === "Задачи"),
      proof: "контроль ответственности, QA задач и QA отчёт задач",
      next: "закрыть отдельный реальный click pass экрана задач",
    },
    {
      screen: "Отчёты",
      label: "Reports owner",
      rows: qaRows.filter(row => row.screen === "Отчёты"),
      proof: "риск-дайджест, weekly review и follow-up owner",
      next: "подтверждать новые отчётные блоки после каждого owner-среза",
    },
    {
      screen: "Интеграции",
      label: "Integrations owner",
      rows: qaRows.filter(row => row.screen === "Интеграции"),
      proof: "integration smoke и integration boundary",
      next: "добавлять только CRM-evidence без правок внешних зон",
    },
  ];
  return groups
    .filter(group => group.rows.length)
    .map(group => {
      const verified = group.rows.filter(row => row.status === "ok").length;
      const total = group.rows.length;
      const missing = group.rows.filter(row => row.status !== "ok");
      return {
        screen: group.screen,
        label: group.label,
        verified,
        total,
        status: verified === total ? "ok" : verified > 0 ? "partial" : "warning",
        proof: group.proof,
        gap: missing.length
          ? `${missing[0].label} [${missing[0].selector}]`
          : "новых click gaps нет",
        next: verified === total ? "держать как QA baseline" : group.next,
      };
    });
}

function reportOwnerQaBaselineRows() {
  return [
    {
      screen: "Главная",
      label: "Dashboard baseline",
      verified: 3,
      total: 3,
      proof: "Chrome DOM-click 2026-06-30",
      verifiedSelectors: [
        "data-copy-owner-daily-pulse",
        "data-copy-owner-daily-pulse-qa",
        "data-copy-owner-daily-pulse-evidence",
      ],
      gap: "новых gap в базовом dashboard-контуре нет",
      next: "держать daily pulse контур как устойчивый baseline",
      status: "ok",
    },
    {
      screen: "Задачи",
      label: "Task cockpit baseline",
      verified: 3,
      total: 3,
      proof: "Chrome DOM-click 2026-06-29/30",
      verifiedSelectors: [
        "data-copy-task-responsibility",
        "data-copy-task-qa-checklist",
        "data-copy-task-qa-report",
      ],
      gap: "новых gap в базовом task-контуре нет",
      next: "использовать как baseline для следующих task owner-срезов",
      status: "ok",
    },
    {
      screen: "Отчёты",
      label: "Weekly review baseline",
      verified: 4,
      total: 4,
      proof: "Chrome DOM-click 2026-06-30",
      verifiedSelectors: [
        "data-copy-report-owner-risk-digest",
        "data-copy-report-owner-weekly-review",
        "data-copy-report-owner-follow-up",
        "data-copy-report-owner-qa-debt",
      ],
      gap: "новые QA helper-блоки ещё не входят в baseline до отдельного click pass",
      next: "добавлять новые report-helper controls в baseline только после реального клика",
      status: "ok",
    },
    {
      screen: "Интеграции",
      label: "Integration boundary baseline",
      verified: 2,
      total: 3,
      proof: "Chrome DOM-click 2026-06-30 + runner blocker на boundary",
      verifiedSelectors: [
        "data-copy-integration-qa",
        "data-copy-integration-smoke",
      ],
      gap: "data-copy-integration-boundary ждёт отдельный click pass",
      next: "первым делом закрыть boundary, когда runner снова стабилен",
      status: "partial",
    },
  ];
}

function reportOwnerQaBaselineSummary(rows = reportOwnerQaBaselineRows()) {
  const verified = rows.reduce((sum, row) => sum + row.verified, 0);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const open = rows.filter(row => row.status !== "ok").length;
  const firstGap = rows.find(row => row.status !== "ok");
  return `${verified}/${total} durable QA baseline · ${open} контур(а) с gap · первый: ${firstGap?.screen || "нет"}`;
}

function reportOwnerQaBaselineStatusLine() {
  if (!state.reportOwnerQaBaselineCopyStatus) return "";
  return `<small class="task-result muted">Последний QA baseline owner: ${escapeAttribute(reportOwnerQaBaselineSummary(state.reportOwnerQaBaselineCopyStatus))}</small>`;
}

function reportOwnerQaBaselinePanel() {
  const rows = reportOwnerQaBaselineRows();
  return `<div class="activity-list report-owner-qa-baseline">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "ok") ? "warning" : ""}">
      <strong>${reportOwnerQaBaselineSummary(rows)}</strong>
      <span>Owner видит устойчивую QA-базу из уже подтверждённых Chrome DOM-проходов, даже если текущая сессия пуста.</span>
      <small>Источник: ранее подтверждённые owner copy controls на Главной, Задачах, Отчётах и Интеграциях. Это durable baseline, не доказательство нового прогона.</small>
      ${reportOwnerQaBaselineStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-qa-baseline type="button">Скопировать QA baseline</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "ok" ? "" : "warning"}">
        <strong>${escapeAttribute(row.screen)} · ${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(`${row.verified}/${row.total} подтверждено · gap: ${row.gap}`)}</span>
        <small>Proof: ${escapeAttribute(row.proof)} · selectors: ${escapeAttribute(row.verifiedSelectors.join(", "))} · next: ${escapeAttribute(row.next)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerQaBaselineText() {
  const rows = reportOwnerQaBaselineRows();
  const lines = [
    "IQ Barakah CRM · QA baseline owner",
    reportOwnerQaBaselineSummary(rows),
    "Источник: ранее подтверждённые Chrome DOM-click evidence. Это durable baseline, а не новый browser/click прогон текущей сессии.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.screen} · ${row.label}`);
    lines.push(`   Подтверждено: ${row.verified}/${row.total}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Selectors: ${row.verifiedSelectors.join(", ")}`);
    lines.push(`   Gap: ${row.gap}`);
    lines.push(`   Next: ${row.next}`);
  });
  return lines.join("\n");
}

function reportOwnerQaCoverageSummary(rows = reportOwnerQaCoverageRows()) {
  const verified = rows.reduce((sum, row) => sum + row.verified, 0);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const partial = rows.filter(row => row.status === "partial").length;
  const open = rows.filter(row => row.status !== "ok").length;
  return `${verified}/${total} QA кликов подтверждено · ${partial} частично · ${open} контур(а) с gap`;
}

function reportOwnerQaCoverageStatusLine() {
  if (!state.reportOwnerQaCoverageCopyStatus) return "";
  return `<small class="task-result muted">Последнее QA покрытие owner: ${escapeAttribute(reportOwnerQaCoverageSummary(state.reportOwnerQaCoverageCopyStatus))}</small>`;
}

function reportOwnerQaCoveragePanel() {
  const rows = reportOwnerQaCoverageRows();
  return `<div class="activity-list report-owner-qa-coverage">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "ok") ? "warning" : ""}">
      <strong>${reportOwnerQaCoverageSummary(rows)}</strong>
      <span>Owner видит, какие copy controls уже подтверждены в текущей сессии и где остаётся browser/click gap.</span>
      <small>Источник: session evidence из dashboard/tasks/reports/integrations. Это coverage ledger, а не замена QA долгу.</small>
      ${reportOwnerQaCoverageStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-qa-coverage type="button">Скопировать QA покрытие</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "ok" ? "" : "warning"}">
        <strong>${escapeAttribute(row.screen)} · ${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(`${row.verified}/${row.total} подтверждено · gap: ${row.gap}`)}</span>
        <small>Proof: ${escapeAttribute(row.proof)} · next: ${escapeAttribute(row.next)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerQaCoverageText() {
  const rows = reportOwnerQaCoverageRows();
  const lines = [
    "IQ Barakah CRM · QA покрытие owner",
    reportOwnerQaCoverageSummary(rows),
    "Источник: текущие session evidence dashboard/tasks/reports/integrations. Это owner coverage ledger поверх QA долга.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.screen} · ${row.label}`);
    lines.push(`   Подтверждено: ${row.verified}/${row.total}`);
    lines.push(`   Proof: ${row.proof}`);
    lines.push(`   Gap: ${row.gap}`);
    lines.push(`   Next: ${row.next}`);
  });
  return lines.join("\n");
}

function reportOwnerQaPlanRows(qaRows = reportOwnerQaDebtRows()) {
  const openRows = qaRows.filter(row => row.status !== "ok");
  const sourceRows = openRows.length ? openRows : qaRows;
  const priorityByScreen = {
    "Задачи": 1,
    "Интеграции": 2,
    "Главная": 3,
    "Отчёты": 4,
  };
  return sourceRows
    .map(row => ({
      ...row,
      priority: priorityByScreen[row.screen] || 9,
      ownerStep: row.status === "ok"
        ? "держать как QA baseline"
        : `${row.screen}: ${row.action}`,
      proof: row.status === "ok"
        ? row.evidence
        : `Нужно увидеть ${row.expected}`,
    }))
    .sort((left, right) => left.priority - right.priority || left.label.localeCompare(right.label))
    .slice(0, 5);
}

function reportOwnerQaPlanSummary(rows = reportOwnerQaPlanRows()) {
  const open = reportOwnerQaDebtRows().filter(row => row.status !== "ok").length;
  const first = rows[0];
  return `${rows.length} QA шаг(ов) в плане · ${open} gap открыто · первый: ${first?.screen || "нет"} / ${first?.label || "нет"}`;
}

function reportOwnerQaPlanStatusLine() {
  if (!state.reportOwnerQaPlanCopyStatus) return "";
  return `<small class="task-result muted">Последний QA план owner: ${escapeAttribute(reportOwnerQaPlanSummary(state.reportOwnerQaPlanCopyStatus))}</small>`;
}

function reportOwnerQaPlanPanel() {
  const rows = reportOwnerQaPlanRows();
  return `<div class="activity-list report-owner-qa-plan">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "ok") ? "warning" : ""}">
      <strong>${reportOwnerQaPlanSummary(rows)}</strong>
      <span>Owner получает очередность закрытия QA gaps: сначала Tasks, затем Integrations, затем остальные контуры.</span>
      <small>Источник: QA долг owner + QA покрытие owner. Это план закрытия, не browser-pass evidence.</small>
      ${reportOwnerQaPlanStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-qa-plan type="button">Скопировать QA план</button>
    </div>
    ${rows.map((row, index) => `
      <div class="activity-row workload-row ${row.status === "ok" ? "" : "warning"}">
        <strong>${index + 1}. ${escapeAttribute(row.screen)} · ${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.ownerStep)}</span>
        <small>Селектор: [${escapeAttribute(row.selector)}] · доказательство: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerQaPlanText() {
  const rows = reportOwnerQaPlanRows();
  const lines = [
    "IQ Barakah CRM · QA план owner",
    reportOwnerQaPlanSummary(rows),
    "Источник: QA долг owner + QA покрытие owner. Закрывать только реальным browser/click прогоном.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.screen} · ${row.label}`);
    lines.push(`   Селектор: [${row.selector}]`);
    lines.push(`   Шаг owner: ${row.ownerStep}`);
    lines.push(`   Доказательство: ${row.proof}`);
  });
  return lines.join("\n");
}

function reportOwnerQaClosureRows() {
  const baselineRows = reportOwnerQaBaselineRows();
  const coverageRows = reportOwnerQaCoverageRows();
  const planRows = reportOwnerQaPlanRows();
  const debtRows = reportOwnerQaDebtRows();
  const firstOpen = planRows.find(row => row.status !== "ok") || debtRows.find(row => row.status !== "ok") || planRows[0];
  const firstBaselineGap = baselineRows.find(row => row.status !== "ok") || baselineRows[0];
  const firstCoverageGap = coverageRows.find(row => row.status !== "ok") || coverageRows[0];
  return [
    {
      label: "Первый click gap",
      value: firstOpen ? `${firstOpen.screen} · ${firstOpen.label}` : "open click gaps нет",
      status: firstOpen?.status === "ok" ? "ok" : "warning",
      selector: firstOpen?.selector || "нет",
      ownerStep: firstOpen?.ownerStep || firstOpen?.action || "держать QA baseline",
      proof: firstOpen?.proof || firstOpen?.expected || "новых доказательств не требуется",
      source: "QA план owner",
    },
    {
      label: "Durable baseline",
      value: firstBaselineGap ? `${firstBaselineGap.screen}: ${firstBaselineGap.verified}/${firstBaselineGap.total}` : "baseline пуст",
      status: firstBaselineGap?.status === "ok" ? "ok" : "warning",
      selector: firstBaselineGap?.verifiedSelectors?.join(", ") || "нет",
      ownerStep: firstBaselineGap?.next || "использовать подтверждённый baseline",
      proof: firstBaselineGap?.gap || "baseline gap нет",
      source: "QA baseline owner",
    },
    {
      label: "Session coverage",
      value: firstCoverageGap ? `${firstCoverageGap.screen}: ${firstCoverageGap.verified}/${firstCoverageGap.total}` : "session coverage пуст",
      status: firstCoverageGap?.status === "ok" ? "ok" : "warning",
      selector: firstCoverageGap?.gap || "нет",
      ownerStep: firstCoverageGap?.next || "обновить session evidence после кликов",
      proof: firstCoverageGap?.proof || "session evidence",
      source: "QA покрытие owner",
    },
    {
      label: "Долг после closure",
      value: reportOwnerQaDebtSummary(debtRows),
      status: debtRows.some(row => row.status !== "ok") ? "warning" : "ok",
      selector: firstOpen?.selector || "нет",
      ownerStep: debtRows.some(row => row.status !== "ok")
        ? "после первого клика обновить visible evidence и повторить по следующему gap"
        : "зафиксировать, что QA debt закрыт",
      proof: "QA долг owner",
      source: "QA долг owner",
    },
  ];
}

function reportOwnerQaClosureSummary(rows = reportOwnerQaClosureRows()) {
  const warning = rows.filter(row => row.status !== "ok").length;
  const first = rows.find(row => row.status !== "ok") || rows[0];
  return `${rows.length} closure сигнал(а) · ${warning} требуют клика · первый: ${first?.label || "нет"}`;
}

function reportOwnerQaClosureStatusLine() {
  if (!state.reportOwnerQaClosureCopyStatus) return "";
  return `<small class="task-result muted">Последний QA closure owner: ${escapeAttribute(reportOwnerQaClosureSummary(state.reportOwnerQaClosureCopyStatus))}</small>`;
}

function reportOwnerQaClosurePanel() {
  const rows = reportOwnerQaClosureRows();
  return `<div class="activity-list report-owner-qa-closure">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "ok") ? "warning" : ""}">
      <strong>${reportOwnerQaClosureSummary(rows)}</strong>
      <span>Owner получает короткую повестку закрытия QA: первый click gap, durable baseline, session coverage и остаток долга.</span>
      <small>Источник: QA baseline owner + QA покрытие owner + QA план owner + QA долг owner. Это closure handoff, не новый browser/click pass.</small>
      ${reportOwnerQaClosureStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-qa-closure type="button">Скопировать QA closure</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "ok" ? "" : "warning"}">
        <strong>${escapeAttribute(row.label)} · ${escapeAttribute(row.source)}</strong>
        <span>${escapeAttribute(row.value)}</span>
        <small>Селектор/контур: [${escapeAttribute(row.selector)}] · шаг: ${escapeAttribute(row.ownerStep)} · доказательство: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerQaClosureText() {
  const rows = reportOwnerQaClosureRows();
  const lines = [
    "IQ Barakah CRM · QA closure owner",
    reportOwnerQaClosureSummary(rows),
    "Источник: QA baseline owner + QA покрытие owner + QA план owner + QA долг owner. Закрывать только реальным browser/click прогоном и видимой last-copy evidence.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label} · ${row.source}`);
    lines.push(`   Значение: ${row.value}`);
    lines.push(`   Селектор/контур: [${row.selector}]`);
    lines.push(`   Шаг owner: ${row.ownerStep}`);
    lines.push(`   Доказательство: ${row.proof}`);
  });
  return lines.join("\n");
}

function reportOwnerQaDebtSummary(rows = reportOwnerQaDebtRows()) {
  const open = rows.filter(row => row.status !== "ok").length;
  const first = rows.find(row => row.status !== "ok") || rows[0];
  return `${rows.length} QA кликов · ${open} открыто · первый: ${first?.label || "нет"}`;
}

function reportOwnerQaDebtStatusLine() {
  if (!state.reportOwnerQaDebtCopyStatus) return "";
  return `<small class="task-result muted">Последний QA долг owner: ${escapeAttribute(reportOwnerQaDebtSummary(state.reportOwnerQaDebtCopyStatus))}</small>`;
}

function reportOwnerQaDebtPanel() {
  const rows = reportOwnerQaDebtRows();
  return `<div class="activity-list report-owner-qa-debt">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "ok") ? "warning" : ""}">
      <strong>${reportOwnerQaDebtSummary(rows)}</strong>
      <span>Owner видит единый список browser/click проверок, которые нельзя считать закрытыми без реального клика.</span>
      <small>Источник: текущие copy controls dashboard/tasks/reports/integrations. Это QA-долг, не browser-pass evidence.</small>
      ${reportOwnerQaDebtStatusLine()}
      <button class="button button-secondary" data-copy-report-owner-qa-debt type="button">Скопировать QA долг</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "ok" ? "" : "warning"}">
        <strong>${escapeAttribute(row.screen)} · ${escapeAttribute(row.label)}</strong>
        <span>${escapeAttribute(row.expected)}</span>
        <small>Селектор: [${escapeAttribute(row.selector)}] · действие: ${escapeAttribute(row.action)} · факт: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportOwnerQaDebtText() {
  const rows = reportOwnerQaDebtRows();
  const lines = [
    "IQ Barakah CRM · QA долг owner",
    reportOwnerQaDebtSummary(rows),
    "Источник: текущие copy controls dashboard/tasks/reports/integrations. Закрывать только реальным browser/click прогоном.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.screen} · ${row.label}`);
    lines.push(`   Селектор: [${row.selector}]`);
    lines.push(`   Ожидаемо: ${row.expected}`);
    lines.push(`   Статус: ${row.status === "ok" ? "есть session evidence" : "открыто"}`);
    lines.push(`   Действие: ${row.action}`);
    lines.push(`   Факт: ${row.evidence}`);
  });
  return lines.join("\n");
}

function reportIntegrationQaRows() {
  return integrationQaRows().map(row => {
    const status = row.status === "working" ? "ok" : "warning";
    return {
      ...row,
      status,
      ownerDecision: row.status === "working"
        ? `${row.name}: зафиксировать доказательство и не менять внешний код`
        : row.status === "partial"
          ? `${row.name}: закрыть следующий smoke step через thread ${row.thread.slice(-6)}`
          : `${row.name}: запросить Claude/strategy owner на первый проверяемый flow`,
      qaRisk: row.status === "working"
        ? "контракт виден в CRM"
        : row.status === "partial"
          ? "есть частичный CRM-сигнал, нужен полный smoke"
          : "нет достаточного CRM-доказательства",
    };
  });
}

function reportIntegrationQaSummary(rows = reportIntegrationQaRows()) {
  const needsQa = rows.filter(row => row.status !== "ok").length;
  const first = rows.find(row => row.status !== "ok") || rows[0];
  return `${rows.length} направления · ${needsQa} требуют QA · первый: ${first?.name || "нет"}`;
}

function reportIntegrationQaStatusLine() {
  if (!state.reportIntegrationQaCopyStatus) return "";
  return `<small class="task-result muted">Последний integration QA owner: ${escapeAttribute(reportIntegrationQaSummary(state.reportIntegrationQaCopyStatus))}</small>`;
}

function reportIntegrationQaPanel() {
  const rows = reportIntegrationQaRows();
  return `<div class="activity-list report-integration-qa">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "ok") ? "warning" : ""}">
      <strong>${reportIntegrationQaSummary(rows)}</strong>
      <span>Owner видит Site, Bot, Mini App и Presentations как weekly QA-контур рядом с задачами, деньгами и маркетингом.</span>
      <small>Источник: QA направлений Claude из Интеграций. Внешние зоны не редактируются, browser/click QA этим не подтверждается.</small>
      ${reportIntegrationQaStatusLine()}
      <button class="button button-secondary" data-copy-report-integration-qa type="button">Скопировать integration QA</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status !== "ok" ? "warning" : ""}">
        <strong>${escapeAttribute(row.name)} · ${integrationStatusLabel(row.status === "ok" ? "working" : row.status)}</strong>
        <span>${escapeAttribute(row.qaRisk)} · thread ${escapeAttribute(row.thread.slice(-6))}</span>
        <small>Owner decision: ${escapeAttribute(row.ownerDecision)} · evidence: ${escapeAttribute(row.evidence)}</small>
      </div>
    `).join("")}
  </div>`;
}

function reportIntegrationQaText() {
  const rows = reportIntegrationQaRows();
  const lines = [
    "IQ Barakah CRM · integration QA owner",
    reportIntegrationQaSummary(rows),
    "Источник: QA направлений Claude из Интеграций. Внешние зоны не редактировать без явной команды. Browser/click QA считать пройденным только после реального прогона.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name} · ${integrationStatusLabel(row.status === "ok" ? "working" : row.status)}`);
    lines.push(`   Контракт: ${row.contract}`);
    lines.push(`   Риск QA: ${row.qaRisk}`);
    lines.push(`   Доказательство: ${row.evidence}`);
    lines.push(`   Owner decision: ${row.ownerDecision}`);
    lines.push(`   Thread: ${row.thread}`);
  });
  return lines.join("\n");
}

function tasksContent() {
  return `
    ${taskBoard()}
    ${taskCommandCenter()}
    ${panel("Proof закрытия owner", "Закрыть созданные из Reports задачи фактами", ownerTodayProofPanel())}
    ${panel("Контроль ответственности", "Кого owner должен спросить первым по текущему срезу", taskResponsibilityPanel())}
    ${panel("Сводка гигиены", "Где чаще всего нет владельца, срока или клиента", taskHygieneSummaryPanel())}
    ${panel("Передача гигиены", "Кому owner должен передать настройку задач", taskHygieneHandoffPanel())}
    ${panel("Разбор гигиены", "Что владельцу нужно назначить, досрочить или проверить вручную", taskHygieneReviewPanel())}
    ${panel("QA задач", "Что проверить кликом перед показом owner-инструмента", taskQaChecklistPanel())}
    ${panel("QA отчёт задач", "Что owner должен знать перед показом или ручным QA", taskQaReportPanel())}
    <section class="grid-2">
      ${panel("Автозадачи", "Что CRM предлагает поставить команде прямо сейчас", autoTaskSuggestionsPanel())}
      ${panel("Дисциплина исполнения", "Просрочки, ответственные и фокус дня", taskDisciplinePanel())}
    </section>
    ${panel("Журнал задач", "Кто двигал работу и что изменилось", taskAuditPanel())}
  `;
}

function taskCommandCenter() {
  const tasks = taskVisibleBaseTasks();
  const open = tasks.filter(task => task.status !== "done");
  const late = open.filter(task => taskIsLate(task));
  const stale = open.filter(task => taskIsStale(task));
  const hygiene = open.filter(taskNeedsHygiene);
  const clientManual = open.filter(taskClientManualGuidance);
  const today = open.filter(task => task.due === "Сегодня" || task.dueAt === "Сегодня");
  return `<section class="mini-metrics">
    ${statCard("Открыто", open.length, "что должно двигаться")}
    ${statCard("Просрочено", late.length, "требует реакции")}
    ${statCard("Без движения", stale.length, "нет апдейта 3+ дня")}
    ${statCard("Гигиена", hygiene.length, clientManual.length ? `${clientManual.length} требуют ручной привязки клиента` : "нет владельца/срока/клиента")}
    ${statCard("Сегодня", today.length, "фокус планёрки")}
  </section>`;
}

function taskAuditPanel() {
  const rows = state.audit
    .filter(row => row.entityType === "task" || String(row.action || "").toLowerCase().includes("задач"))
    .slice(0, 8);
  if (!rows.length) {
    return `<div class="empty-state"><strong>Движений пока нет</strong><span>Когда команда создаст или закроет задачу, это появится здесь.</span></div>`;
  }
  return `<div class="activity-list task-audit-list">${rows.map(row => `
    <div class="activity-row">
      <strong>${row.actor || "CRM"}</strong>
      <span>${row.action || "Задача"}</span>
      <small>${row.detail || "без деталей"} · ${formatTaskAuditTime(row.createdAt || row.at)}</small>
    </div>
  `).join("")}</div>`;
}

function formatTaskAuditTime(value) {
  if (!value) return "только что";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function autoTaskTypeLabel(row = {}) {
  if (String(row.id || "").startsWith("auto-pay-")) return "оплата";
  if (String(row.id || "").startsWith("auto-risk-")) return "удержание";
  if (String(row.id || "").startsWith("auto-lead-")) return "лид";
  return "операция";
}

function autoTaskCriticalRows(rows = autoTaskSuggestions()) {
  return rows.filter(row => row.priority === "high").slice(0, 5);
}

function autoTaskCriticalSummary(rows = autoTaskCriticalRows()) {
  const payments = rows.filter(row => autoTaskTypeLabel(row) === "оплата").length;
  const retention = rows.filter(row => autoTaskTypeLabel(row) === "удержание").length;
  const leads = rows.filter(row => autoTaskTypeLabel(row) === "лид").length;
  const first = rows[0];
  return `${rows.length} критичных · оплаты ${payments} · удержание ${retention} · лиды ${leads} · первый: ${first?.assignee || "нет"}`;
}

function autoTaskCriticalBatchSummary(status = state.autoTaskCriticalBatchStatus) {
  if (!status) return "";
  return `${status.created} создано · ${status.skipped} уже были · ${status.total} критичных`;
}

function autoTaskCriticalStatusLine() {
  const lines = [];
  if (state.autoTaskCriticalCopyStatus) {
    lines.push(`<small class="task-result muted">Последний critical handoff: ${escapeAttribute(autoTaskCriticalSummary(state.autoTaskCriticalCopyStatus))}</small>`);
  }
  if (state.autoTaskCriticalBatchStatus) {
    lines.push(`<small class="task-result muted">Последний critical batch: ${escapeAttribute(autoTaskCriticalBatchSummary(state.autoTaskCriticalBatchStatus))}</small>`);
  }
  return lines.join("");
}

function autoTaskCriticalText(rows = autoTaskCriticalRows()) {
  const lines = [
    "IQ Barakah CRM · critical auto tasks owner",
    autoTaskCriticalSummary(rows),
    "Копировать только задачу, ответственного, срок, клиента и причину. Контакты, access links, cookies, tokens, provider payloads и приватные данные не выводятся.",
    "",
  ];
  if (!rows.length) {
    lines.push("Критичных автозадач на сейчас нет.");
    return lines.join("\n");
  }
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.title} · ${row.assignee}`);
    lines.push(`   Тип: ${autoTaskTypeLabel(row)} · срок: ${row.due}`);
    lines.push(`   Клиент: ${row.client || "не задан"}`);
    lines.push(`   Причина: ${row.reason}`);
  });
  return lines.join("\n");
}

function autoTaskSuggestionsPanel() {
  const rows = autoTaskSuggestions();
  const criticalRows = autoTaskCriticalRows(rows);
  if (!rows.length) {
    return `<div class="empty-state"><strong>Критичных автозадач нет</strong><span>Новые предложения появятся из лидов, оплат, рисков и просрочек.</span></div>`;
  }
  return `<div class="activity-list">
    <div class="activity-row workload-row ${criticalRows.length ? "warning" : ""}">
      <strong>${autoTaskCriticalSummary(criticalRows)}</strong>
      <span>Owner может одним действием создать красный минимум на сегодня вместо поштучного клика по каждой рекомендации.</span>
      <small>Копируются только задача, ответственный, срок, клиент и причина. Контакты, access links, cookies, tokens, provider payloads и приватные данные не выводятся.</small>
      ${autoTaskCriticalStatusLine()}
      <div class="form-actions">
        <button class="button button-secondary" data-copy-auto-task-critical type="button">Скопировать critical handoff</button>
        ${criticalRows.length ? `<button class="button" data-create-auto-task-critical type="button">Создать критичное</button>` : ""}
      </div>
    </div>
    ${rows.map(row => `
    <div class="activity-row">
      <strong>${row.title}</strong>
      <span>${row.assignee} · ${row.priority === "high" ? "высокий" : "обычный"} · ${autoTaskTypeLabel(row)}</span>
      <small>${row.reason}</small>
      <button class="button button-secondary" data-auto-task="${row.id}" type="button">Создать</button>
    </div>
  `).join("")}</div>`;
}

function autoTaskSuggestions() {
  const existing = new Set(state.tasks.filter(task => task.status !== "done").map(task => String(task.autoKey || task.id || "")));
  const suggestions = [];
  const add = (item) => {
    if (!item?.id || existing.has(item.id)) return;
    suggestions.push(item);
  };
  state.clients
    .filter(client => client.status === "Ожидает" || client.stage === "Ожидает оплату")
    .slice(0, 6)
    .forEach(client => add({
      id: `auto-pay-${client.id}`,
      title: "Дожать оплату",
      clientId: client.id,
      client: client.name,
      assignee: "Продажи",
      priority: "high",
      status: "todo",
      due: "Сегодня",
      reason: `${client.name}: счёт или решение по оплате не закрыты`,
    }));
  state.clients
    .filter(client => client.risk || clientProgress(client) < 45)
    .slice(0, 6)
    .forEach(client => add({
      id: `auto-risk-${client.id}`,
      title: "Вернуть ученика в обучение",
      clientId: client.id,
      client: client.name,
      assignee: client.curator || "Куратор",
      priority: "high",
      status: "todo",
      due: "Сегодня",
      reason: `${client.name}: прогресс ${clientProgress(client)}%, нужен контакт куратора`,
    }));
  state.leads
    .filter(lead => !state.tasks.some(task => task.clientId === lead.clientId && task.title?.includes("Квалифицировать")))
    .slice(0, 6)
    .forEach(lead => {
      const client = state.clients.find(item => item.id === lead.clientId);
      add({
        id: `auto-lead-${lead.clientId}`,
        title: "Квалифицировать новый лид",
        clientId: lead.clientId,
        client: client?.name || "Лид",
        assignee: "Продажи",
        priority: "normal",
        status: "todo",
        due: "Сегодня",
        reason: `${lead.source || "Источник"} · ${lead.utmCampaign || "без кампании"}: нужен следующий шаг`,
      });
    });
  return suggestions.slice(0, 10);
}

function taskDisciplinePanel() {
  const rows = taskWorkloadRows().slice(0, 8);
  return `<div class="activity-list workload-list">${rows.map(row => `
    <div class="activity-row workload-row ${row.late ? "danger" : row.stale || row.noResult || row.hygiene ? "warning" : ""}">
      <strong>${row.name}</strong>
      <span>${row.open} открыто · ${row.done} готово · ${row.completion}%</span>
      <small>${row.late ? `${row.late} просрочено` : "без просрочек"} · ${row.stale} без движения · ${row.noResult} без результата · ${row.hygiene} гигиена</small>
      <button class="button button-secondary" data-task-assignee-focus="${escapeAttribute(row.name)}" type="button">Показать</button>
    </div>
  `).join("") || `<div class="empty-state"><strong>Задач нет</strong><span>Создай первый фокус дня.</span></div>`}</div>`;
}

function taskWorkloadRows() {
  const assignees = new Map();
  state.tasks.forEach(task => {
    const key = task.assignee || "Без ответственного";
    const row = assignees.get(key) || { name: key, open: 0, late: 0, stale: 0, done: 0, noResult: 0, hygiene: 0, total: 0, completion: 0 };
    row.total += 1;
    if (task.status === "done") row.done += 1;
    else row.open += 1;
    if (taskIsLate(task)) row.late += 1;
    if (taskIsStale(task)) row.stale += 1;
    if (!String(task.result || "").trim()) row.noResult += 1;
    if (taskNeedsHygiene(task)) row.hygiene += 1;
    assignees.set(key, row);
  });
  return [...assignees.values()]
    .map(row => ({ ...row, completion: row.total ? Math.round(row.done / row.total * 100) : 0 }))
    .sort((a, b) => b.late - a.late || b.stale - a.stale || b.hygiene - a.hygiene || b.noResult - a.noResult || b.open - a.open);
}

function taskLastTouchTimestamp(task = {}) {
  const timestamps = [task.updatedAt, task.resultAt, task.createdAt]
    .map(value => Date.parse(String(value || "").trim()))
    .filter(value => Number.isFinite(value));
  if (!timestamps.length) return NaN;
  return Math.max(...timestamps);
}

function taskStaleDays(task = {}) {
  const touchedAt = taskLastTouchTimestamp(task);
  if (!Number.isFinite(touchedAt)) return NaN;
  const diff = Date.now() - touchedAt;
  return Math.floor(diff / 86400000);
}

function taskIsStale(task = {}) {
  if (task.status === "done") return false;
  const staleDays = taskStaleDays(task);
  return Number.isFinite(staleDays) && staleDays >= 3;
}

function taskMovementSummary(task = {}) {
  const staleDays = taskStaleDays(task);
  if (!Number.isFinite(staleDays)) return "дата движения не зафиксирована";
  if (staleDays <= 0) return "обновлялась сегодня";
  if (staleDays === 1) return "обновлялась вчера";
  if (taskIsStale(task)) return `без движения ${staleDays} дн.`;
  return `последний апдейт ${staleDays} дн. назад`;
}

function taskMovementNote(task = {}) {
  return `<small class="task-result ${taskIsStale(task) ? "muted" : ""}">Движение: ${taskMovementSummary(task)}</small>`;
}

function taskIsLate(task = {}) {
  if (task.status === "done") return false;
  const value = String(task.dueAt || task.due || "").trim().toLowerCase();
  if (!value) return false;
  if (["сегодня", "today"].includes(value)) return false;
  if (["вчера", "yesterday", "просрочено"].includes(value)) return true;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parsed < today.getTime();
}

function taskIsToday(task = {}) {
  const value = String(task.dueAt || task.due || "").trim().toLowerCase();
  if (!value) return false;
  if (["сегодня", "today"].includes(value)) return true;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return false;
  const today = new Date();
  const day = new Date(parsed);
  return day.getFullYear() === today.getFullYear()
    && day.getMonth() === today.getMonth()
    && day.getDate() === today.getDate();
}

function taskIsThisWeek(task = {}) {
  if (task.status === "done") return false;
  const value = String(task.dueAt || task.due || "").trim().toLowerCase();
  if (!value) return false;
  if (["сегодня", "today", "завтра", "tomorrow"].includes(value)) return true;
  if (value.includes("недел")) return true;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + 7);
  return parsed >= today.getTime() && parsed <= weekEnd.getTime();
}

async function createAutoTask(id) {
  const suggestion = autoTaskSuggestions().find(item => item.id === id);
  if (!suggestion) return;
  const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === suggestion.id);
  if (existing) {
    qs("#todayFocus").textContent = `Автозадача уже открыта: ${suggestion.title}`;
    render();
    return;
  }
  const task = {
    ...suggestion,
    id: `task-${suggestion.id}-${Date.now()}`,
    autoKey: suggestion.id,
  };
  state.tasks.unshift(task);
  await persistTask(task);
  qs("#todayFocus").textContent = `Создана задача: ${task.title}`;
  renderNav();
  render();
}

async function copyAutoTaskCritical() {
  const rows = autoTaskCriticalRows();
  const text = autoTaskCriticalText(rows);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.autoTaskCriticalCopyStatus = rows;
  qs("#todayFocus").textContent = `Critical handoff скопирован: ${autoTaskCriticalSummary(rows)}`;
  render();
}

async function createAutoTaskCriticalBatch() {
  const rows = autoTaskCriticalRows();
  if (!rows.length) {
    qs("#todayFocus").textContent = "Critical batch не нужен: красных автозадач нет";
    render();
    return;
  }
  let created = 0;
  let skipped = 0;
  for (const row of rows) {
    const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === row.id);
    if (existing) {
      skipped += 1;
      continue;
    }
    const task = {
      ...row,
      id: `task-${row.id}-${Date.now()}-${created + 1}`,
      autoKey: row.id,
    };
    state.tasks.unshift(task);
    await persistTask(task);
    created += 1;
  }
  state.autoTaskCriticalBatchStatus = {
    created,
    skipped,
    total: rows.length,
  };
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  qs("#todayFocus").textContent = `Critical batch создан: ${autoTaskCriticalBatchSummary()}`;
  renderNav();
  render();
}

async function updateTaskStatus(taskId, status) {
  const allowed = new Set(["todo", "doing", "done"]);
  if (!taskId || !allowed.has(status)) return;
  const task = state.tasks.find(item => String(item.id) === String(taskId));
  if (!task) return;
  const previousStatus = task.status;
  task.status = status;
  task.updatedAt = new Date().toISOString();
  if (task.source === "ai" || String(task.id || "").startsWith("task-ai-")) {
    task.followUpStatus = aiTaskFollowUpStatus(task);
  }
  await persistTaskStatus(task, status);
  if (status === "done") {
    state.alerts = state.alerts.map(alert => alert.id === `alert-task-${task.id}` ? {
      ...alert,
      status: "resolved",
      resolved: true,
      resolution: "Задача закрыта из CRM",
    } : alert);
  }
  qs("#todayFocus").textContent = `${task.title}: ${taskStatusLabel(previousStatus)} → ${taskStatusLabel(status)}`;
  renderNav();
  render();
}

async function updateTaskResult(taskId) {
  const task = state.tasks.find(item => String(item.id) === String(taskId));
  if (!task) return;
  const current = String(task.result || "");
  const result = window.prompt("Что сделано по задаче? Коротко зафиксируй результат для собственника.", current);
  if (result === null) return;
  const cleaned = result.trim().slice(0, 320);
  task.result = cleaned;
  task.resultAt = new Date().toISOString();
  task.resultBy = state.user?.name || state.userName || "CRM";
  if (task.source === "ai" || String(task.id || "").startsWith("task-ai-")) {
    task.followUpStatus = aiTaskFollowUpStatus(task);
  }
  await persistTaskResult(task, cleaned);
  qs("#todayFocus").textContent = cleaned ? `Результат записан: ${task.title}` : `Результат очищен: ${task.title}`;
  render();
}

async function closeOwnerTodayTaskWithProof(taskId) {
  const task = state.tasks.find(item => String(item.id) === String(taskId));
  if (!task || !taskIsOwnerToday(task)) return;
  const proof = String(task.result || "").trim() || ownerTodayProofSuggestion(task);
  task.result = proof;
  task.resultAt = new Date().toISOString();
  task.resultBy = state.user?.name || state.userName || "CRM";
  task.status = "done";
  task.updatedAt = new Date().toISOString();
  task.followUpStatus = aiTaskFollowUpStatus(task);
  await persistTaskResult(task, proof);
  await persistTaskStatus(task, "done");
  state.ownerTodayProofCloseStatus = ownerTodayProofRows();
  state.alerts = state.alerts.map(alert => alert.id === `alert-task-${task.id}` ? {
    ...alert,
    status: "resolved",
    resolved: true,
    resolution: "Owner today proof закрыт из CRM",
  } : alert);
  qs("#todayFocus").textContent = `Задача закрыта proof: ${task.title}`;
  renderNav();
  render();
}

async function updateTaskAssignee(taskId, assignee) {
  const cleanedAssignee = String(assignee || "").trim();
  if (!taskId || !cleanedAssignee) return;
  const task = state.tasks.find(item => String(item.id) === String(taskId));
  if (!task) return;
  task.assignee = cleanedAssignee;
  task.updatedAt = new Date().toISOString();
  try {
    await apiRequest(`/tasks/${encodeURIComponent(task.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ assignee: cleanedAssignee }),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка задачи");
    console.error("Could not update task assignee", error);
  }
  qs("#todayFocus").textContent = `Ответственный назначен: ${cleanedAssignee}`;
  renderNav();
  render();
}

async function updateTaskDue(taskId, dueAt, dueLabel) {
  const cleanedDueAt = String(dueAt || "").trim();
  const cleanedDueLabel = String(dueLabel || "").trim() || cleanedDueAt;
  if (!taskId || !cleanedDueAt) return;
  const task = state.tasks.find(item => String(item.id) === String(taskId));
  if (!task) return;
  task.dueAt = cleanedDueAt;
  task.due = cleanedDueLabel;
  task.updatedAt = new Date().toISOString();
  try {
    await apiRequest(`/tasks/${encodeURIComponent(task.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ dueAt: cleanedDueAt, due: cleanedDueLabel }),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка задачи");
    console.error("Could not update task due date", error);
  }
  qs("#todayFocus").textContent = `Срок поставлен: ${cleanedDueLabel}`;
  renderNav();
  render();
}

async function updateTaskClient(taskId, clientId, clientName) {
  const numericClientId = Number(clientId || 0);
  const cleanedClientName = String(clientName || "").trim();
  if (!taskId || !numericClientId || !cleanedClientName) return;
  const task = state.tasks.find(item => String(item.id) === String(taskId));
  if (!task) return;
  task.clientId = numericClientId;
  task.client = cleanedClientName;
  task.updatedAt = new Date().toISOString();
  try {
    await apiRequest(`/tasks/${encodeURIComponent(task.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ clientId: numericClientId, client: cleanedClientName }),
    });
  } catch (error) {
    setApiStatus("offline", "Ошибка задачи");
    console.error("Could not update task client", error);
  }
  qs("#todayFocus").textContent = `К задаче привязан клиент: ${cleanedClientName}`;
  renderNav();
  render();
}

async function copyTaskDayPlan() {
  const text = taskDayPlanText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  qs("#todayFocus").textContent = "План задач скопирован";
}

async function copyTaskWeekPlan() {
  const text = taskWeekPlanText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  qs("#todayFocus").textContent = "Недельный план скопирован";
}

async function copyTaskHygieneReview() {
  const text = taskHygieneReviewText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  qs("#todayFocus").textContent = "Разбор гигиены скопирован";
}

async function copyTaskHygieneSummary() {
  const text = taskHygieneSummaryText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  qs("#todayFocus").textContent = "Сводка гигиены скопирована";
}

async function copyTaskHygieneHandoff() {
  const text = taskHygieneHandoffText();
  const rows = taskHygieneHandoffRows();
  const summary = taskHygieneHandoffCopySummary(rows);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.taskHandoffCopyStatus = { ...summary, copiedAt: new Date().toISOString() };
  qs("#todayFocus").textContent = `Передача гигиены скопирована: ${taskHygieneHandoffCopySummaryText(summary)}`;
  render();
}

async function copyTaskQaChecklist() {
  const text = taskQaChecklistText();
  const rows = taskQaChecklistRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.taskQaChecklistStatus = rows;
  qs("#todayFocus").textContent = `QA задач скопирован: ${taskQaChecklistSummary(rows)}`;
  render();
}

async function copyTaskQaReport() {
  const text = taskQaReportText();
  const rows = taskQaReportRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.taskQaReportStatus = rows;
  qs("#todayFocus").textContent = `QA отчёт задач скопирован: ${taskQaReportSummary(rows)}`;
  render();
}

async function copyTaskResponsibility() {
  const text = taskResponsibilityText();
  const rows = taskResponsibilityRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.taskResponsibilityCopyStatus = rows;
  qs("#todayFocus").textContent = `Контроль ответственности скопирован: ${taskResponsibilitySummary(rows)}`;
  render();
}

async function copyReportTaskResponsibility() {
  const text = reportTaskResponsibilityText();
  const rows = taskResponsibilityRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportTaskResponsibilityCopyStatus = rows;
  qs("#todayFocus").textContent = `Отчёт ответственности скопирован: ${taskResponsibilitySummary(rows)}`;
  render();
}

async function copyReportTaskMovement() {
  const text = reportTaskMovementText();
  const rows = reportTaskMovementRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportTaskMovementCopyStatus = rows;
  qs("#todayFocus").textContent = `Отчёт движения задач скопирован: ${reportTaskMovementSummary(rows)}`;
  render();
}

async function copyReportAuditFreshness() {
  const text = reportAuditFreshnessText();
  const rows = auditFreshnessRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportAuditFreshnessCopyStatus = rows;
  qs("#todayFocus").textContent = `Свежесть аудита скопирована: ${reportAuditFreshnessSummary(rows)}`;
  render();
}

async function copyReportOwnerProofBoard() {
  const text = reportOwnerProofBoardText();
  const rows = reportOwnerProofBoardRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerProofBoardCopyStatus = rows;
  qs("#todayFocus").textContent = `Proof board owner скопирован: ${reportOwnerProofBoardSummary(rows)}`;
  render();
}

async function copyReportOwnerReviewPacket() {
  const text = reportOwnerReviewPacketText();
  const rows = reportOwnerReviewPacketRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerReviewPacketCopyStatus = rows;
  qs("#todayFocus").textContent = `Review packet owner скопирован: ${reportOwnerReviewPacketSummary(rows)}`;
  render();
}

async function copyReportOwnerReviewMinutes() {
  const text = reportOwnerReviewMinutesText();
  const rows = reportOwnerReviewMinutesRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerReviewMinutesCopyStatus = rows;
  qs("#todayFocus").textContent = `Протокол review owner скопирован: ${reportOwnerReviewMinutesSummary(rows)}`;
  render();
}

async function copyAccessReview() {
  const text = accessReviewText();
  const rows = accessReviewRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.accessReviewCopyStatus = rows;
  qs("#todayFocus").textContent = `Ревизия доступов скопирована: ${accessReviewSummary(rows)}`;
  render();
}

async function copyAccessHandoff() {
  const text = accessHandoffText();
  const rows = accessHandoffRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.accessHandoffCopyStatus = rows;
  qs("#todayFocus").textContent = `Передача доступов скопирована: ${accessHandoffSummary(rows)}`;
  render();
}

async function copyFinancePaymentControl() {
  const text = financePaymentControlText();
  const rows = financePaymentControlRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.financePaymentControlCopyStatus = rows;
  qs("#todayFocus").textContent = `Контроль оплат скопирован: ${financePaymentControlSummary(rows)}`;
  render();
}

async function createFinancePaymentTasks() {
  const rows = financePaymentTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Finance tasks не нужны: критичных payment gaps нет";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.client?.id || "",
      client: row.client?.name || row.title,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      dueAt: new Date().toISOString().slice(0, 10),
      source: "finance_control",
      aiActionType: "finance_payment_control",
      aiSourceScreen: "finance",
      followUpStatus: row.riskType,
      detail: `${money.format(row.amount)} · ${row.status} · ${row.riskType}`,
      reason: `${row.dueAt} · ${row.nextAction}`,
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.financePaymentTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Finance tasks созданы: ${financePaymentTaskSummary(results)}`;
  renderNav();
  render();
}

async function copyFinanceMoneyFocus() {
  const text = financeMoneyFocusText();
  const rows = financeMoneyFocusRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.financeMoneyFocusCopyStatus = rows;
  qs("#todayFocus").textContent = `Денежный фокус скопирован: ${financeMoneyFocusSummary(rows)}`;
  render();
}

async function copyFinanceReconciliation() {
  const text = financeReconciliationText();
  const rows = financeReconciliationRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.financeReconciliationCopyStatus = rows;
  qs("#todayFocus").textContent = `Сверка оплат скопирована: ${financeReconciliationSummary(rows)}`;
  render();
}

async function copyReferralPayoutOwner() {
  const text = referralPayoutText();
  const rows = referralPayoutRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.referralPayoutCopyStatus = rows;
  qs("#todayFocus").textContent = `Referral payout owner скопирован: ${referralPayoutSummary(rows)}`;
  render();
}

async function copyInfluenceLeaders() {
  const text = influenceLeaderText();
  const rows = influenceLeaderRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.influenceLeaderCopyStatus = rows;
  qs("#todayFocus").textContent = `План лидеров мнений скопирован: ${influenceLeaderSummary(rows)}`;
  render();
}

async function copyAiSalesWriter() {
  const rows = aiSalesRows();
  const text = aiSalesWriterText(rows);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.aiSalesWriterCopyStatus = rows;
  state.aiSalesWriterMessageStatus = null;
  qs("#todayFocus").textContent = `AI-продажник подготовил пакет: ${aiSalesSummary(rows)}`;
  render();
}

async function copyAiSalesMessage(index) {
  const rows = aiSalesRows();
  const row = rows[Number(index)];
  if (!row) return;
  const text = aiSalesMessage(row);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.aiSalesWriterCopyStatus = rows;
  state.aiSalesWriterMessageStatus = `AI-продажник подготовил сообщение: ${row.client.name} · ${row.title}`;
  qs("#todayFocus").textContent = state.aiSalesWriterMessageStatus;
  render();
}

async function queueAiSalesTelegram(index) {
  const rows = aiSalesRows();
  const row = rows[Number(index)];
  if (!row) return;
  const telegramId = aiSalesTelegramTarget(row);
  if (!telegramId) {
    state.aiSalesTelegramStatus = `Telegram не поставлен: у ${row.client.name} нет Telegram ID`;
    qs("#todayFocus").textContent = state.aiSalesTelegramStatus;
    render();
    return;
  }
  if (!api.online) {
    state.aiSalesTelegramStatus = "Telegram outbox недоступен: CRM API сейчас не подключен";
    qs("#todayFocus").textContent = state.aiSalesTelegramStatus;
    render();
    return;
  }
  try {
    const result = await apiRequest("/sales/telegram/outbox", {
      method: "POST",
      body: JSON.stringify({
        clientId: row.client.id,
        title: row.title,
        message: aiSalesMessage(row),
        actionType: row.type,
      }),
    });
    const status = result.created ? "поставлено" : "уже было в очереди";
    state.aiSalesTelegramStatus = `Telegram ${status}: ${row.client.name} · ${row.title}`;
    state.aiSalesWriterCopyStatus = rows;
    state.aiSalesWriterMessageStatus = null;
    qs("#todayFocus").textContent = state.aiSalesTelegramStatus;
    if (result.notification) {
      const notifications = state.integrationInbox.notifications || { items: [], statuses: {} };
      notifications.items = [result.notification, ...(notifications.items || []).filter(item => item.id !== result.notification.id)].slice(0, 12);
      notifications.statuses = { ...(notifications.statuses || {}), pending: Number(notifications.statuses?.pending || 0) + (result.created ? 1 : 0) };
      state.integrationInbox.notifications = notifications;
    }
  } catch (error) {
    const messages = {
      telegram_target_required: "Telegram не поставлен: сначала добавь Telegram ID в карточку клиента",
      client_not_found: "Telegram не поставлен: клиент не найден",
      message_required: "Telegram не поставлен: нет текста сообщения",
      message_too_long: "Telegram не поставлен: текст длиннее лимита Telegram",
    };
    state.aiSalesTelegramStatus = messages[error.payload?.error] || "Telegram не поставлен: ошибка CRM API";
    qs("#todayFocus").textContent = state.aiSalesTelegramStatus;
  }
  render();
}

async function createInfluenceLeaderTasks() {
  const rows = influenceLeaderTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Задачи по лидерам не нужны: нет строк для запуска";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.client.id,
      client: row.client.name,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      source: "influence_leaders",
      aiActionType: "influence_leader_activation",
      aiSourceScreen: "leaders",
      followUpStatus: row.status,
      detail: `${row.count} пришло · ${row.paidCount} оплатили · ${row.unpaid} без оплаты`,
      reason: `${money.format(row.revenue)} выручка · ${money.format(row.payout)} выплата`,
      proof: row.proof,
      ownerAction: row.nextAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.influenceLeaderTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Задачи по лидерам созданы: ${influenceLeaderTaskSummary(results)}`;
  renderNav();
  render();
}

async function createReferralPayoutTasks() {
  const rows = referralPayoutTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Referral payout tasks не нужны: выплат или неоплаченных приглашений нет";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.client.id,
      client: row.client.name,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      source: "referral_payout",
      aiActionType: "referral_payout_review",
      aiSourceScreen: "barakah",
      followUpStatus: row.gate,
      detail: `${row.count} приглашено · ${row.paidCount} оплатили · ${row.unpaid} без оплаты`,
      reason: `Выплата ${money.format(row.payout)} · садака ${money.format(row.charity)}`,
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.referralPayoutTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Referral payout задачи созданы: ${referralPayoutTaskSummary(results)}`;
  renderNav();
  render();
}

async function createSalesPipelineTasks() {
  const rows = salesPipelineNextStepRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Sales next step не нужен: воронка уже покрыта задачами";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.client.id,
      client: row.client.name,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      dueAt: new Date().toISOString().slice(0, 10),
      source: "sales_pipeline",
      aiActionType: "sales_next_step",
      aiSourceScreen: "funnel",
      followUpStatus: row.risk,
      detail: `${row.client.stage} · ${row.openTasks} open tasks · ${row.openPayments} open payments`,
      reason: `${row.risk}: ${row.action}`,
      proof: row.proof,
      ownerAction: row.action,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.salesPipelineTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Sales next step задачи созданы: ${salesPipelineNextStepSummary(results)}`;
  renderNav();
  render();
}

async function copyTeamReview() {
  const text = teamReviewText();
  const rows = teamReviewRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.teamReviewCopyStatus = rows;
  qs("#todayFocus").textContent = `Team review owner скопирован: ${teamReviewSummary(rows)}`;
  render();
}

async function createTeamLearningRecoveryTasks() {
  const rows = teamLearningRecoveryTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Learning recovery не нужен: учебные риски уже закрыты";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.client.id,
      client: row.client.name,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      dueAt: new Date().toISOString().slice(0, 10),
      source: "team_learning",
      aiActionType: "learning_recovery",
      aiSourceScreen: "team",
      followUpStatus: row.risk,
      detail: `progress ${Number(row.progress.progress || 0)}% · retention ${row.risk}`,
      reason: "Team review нашёл learning-risk клиента без свежего recovery proof.",
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.teamLearningTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Learning recovery задачи созданы: ${teamLearningTaskSummary(results)}`;
  renderNav();
  render();
}

async function createAccessHandoffTasks() {
  const rows = accessHandoffTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Access handoff tasks не нужны: все роли без срочного действия";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      assignee: "Собственник",
      priority: row.priority,
      status: "todo",
      due: row.due,
      dueAt: new Date().toISOString().slice(0, 10),
      source: "access_handoff",
      aiActionType: "access_review",
      aiSourceScreen: "access",
      followUpStatus: row.stage,
      detail: `${row.role} · ${row.status} · ${row.stage} · ${row.lastLogin}`,
      reason: row.action,
      proof: row.proof,
      ownerAction: row.action,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.accessHandoffTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Access handoff задачи созданы: ${accessHandoffTaskSummary(results)}`;
  renderNav();
  render();
}

async function copyTeamRoleLoad() {
  const text = teamRoleLoadText();
  const rows = teamRoleLoadRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.teamRoleCopyStatus = rows;
  qs("#todayFocus").textContent = `Role load owner скопирован: ${teamRoleLoadSummary(rows)}`;
  render();
}

async function copyClientFollowUp() {
  const text = clientFollowUpText();
  const rows = clientFollowUpRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.clientFollowUpCopyStatus = rows;
  qs("#todayFocus").textContent = `Клиентский follow-up скопирован: ${clientFollowUpSummary(rows)}`;
  render();
}

async function createClientNextTouchTasks() {
  const rows = clientNextTouchRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Next touch batch не нужен: у клиентов уже есть ближайший контакт";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.client.id,
      client: row.client.name,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      source: "client_followup",
      aiActionType: "client_next_touch",
      aiSourceScreen: "clients",
      followUpStatus: "needs_next_touch",
      detail: `${row.riskType}: ${row.action}`,
      reason: `Нет dated next touch; прогресс ${row.progress}%, активность ${row.lastActivityAge} дн.`,
      proof: row.proof,
      ownerAction: "Назначить следующий контакт, владельца и proof в CRM",
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.clientNextTouchTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Next touch задачи созданы: ${clientNextTouchTaskSummary(results)}`;
  renderNav();
  render();
}

async function createNotificationDeliveryTasks() {
  const notifications = (state.integrationInbox?.notifications || {}).items || [];
  const rows = notificationDeliveryTaskRows(notifications);
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Telegram delivery task не нужен: failed/stale pending gaps не найдены";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: "Сегодня",
      dueAt: new Date().toISOString().slice(0, 10),
      source: "integration_outbox",
      aiActionType: "telegram_delivery",
      aiSourceScreen: "integrations",
      followUpStatus: "needs_delivery_proof",
      detail: `${row.risk}: ${row.item.title || row.item.id || "Telegram notification"}`,
      reason: `Telegram outbox ${row.item.status || "pending"} · alert ${row.item.alertId || "без alert"}`,
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.notificationDeliveryTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Telegram delivery tasks созданы: ${notificationDeliveryTaskSummary(results)}`;
  renderNav();
  render();
}

async function copyClientHandoff(clientId) {
  const client = state.clients.find(item => Number(item.id) === Number(clientId));
  if (!client) return;
  const lead = state.leads.find(item => Number(item.clientId) === Number(client.id));
  const paymentRows = state.payments.filter(item => Number(item.clientId) === Number(client.id));
  const progress = state.progress.find(item => Number(item.clientId) === Number(client.id));
  const taskRows = state.tasks.filter(item => Number(item.clientId) === Number(client.id));
  const row = clientHandoffRow(client, lead, paymentRows, progress, taskRows);
  const text = clientHandoffText(row);
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.clientHandoffCopyStatus = {
    clientId: client.id,
    summary: clientHandoffSummary(row),
  };
  qs("#todayFocus").textContent = `Передача клиента скопирована: ${clientHandoffSummary(row)}`;
  openClient(client.id);
}

async function copyJarvasFollowUp() {
  const text = jarvasFollowUpText();
  const rows = jarvasVisibleAiTasks();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.jarvasFollowUpCopyStatus = rows;
  qs("#todayFocus").textContent = `AI follow-up скопирован: ${jarvasFollowUpSummary(rows)}`;
  render();
}

async function createJarvasFollowUpTasks() {
  const rows = jarvasFollowUpTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "AI follow-up tasks не нужны: текущий AI-срез закрыт";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.task.clientId || "",
      client: row.task.client || row.task.clientName || row.title,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      dueAt: new Date().toISOString().slice(0, 10),
      source: "ai",
      aiActionType: "jarvas_follow_up",
      aiSourceScreen: "jarvas",
      followUpStatus: row.status,
      detail: `${aiTaskSourceLabel(row.task)} · ${aiActionLabel(row.actionType)} · ${aiTaskFollowUpLabel(row.status)}`,
      reason: row.ownerAction,
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.jarvasFollowUpTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `AI follow-up tasks созданы: ${jarvasFollowUpTaskSummary(results)}`;
  renderNav();
  render();
}

async function copyOwnerCockpitLaunch() {
  const text = ownerCockpitLaunchText();
  const rows = ownerCockpitLaunchRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.ownerCockpitCopyStatus = rows;
  qs("#todayFocus").textContent = `Обзор собственника скопирован: ${ownerCockpitLaunchSummary(rows)}`;
  render();
}

async function copyReportWeeklyExecution() {
  const text = reportWeeklyExecutionText();
  const rows = reportWeeklyExecutionRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportWeeklyExecutionCopyStatus = rows;
  qs("#todayFocus").textContent = `Недельный итог задач скопирован: ${reportWeeklyExecutionSummary(rows)}`;
  render();
}

async function copyReportTaskTrend() {
  const text = reportTaskTrendText();
  const rows = reportTaskTrendRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportTaskTrendCopyStatus = rows;
  qs("#todayFocus").textContent = `Тренд исполнения задач скопирован: ${reportTaskTrendSummary(rows)}`;
  render();
}

async function copyReportOwnerActionPlan() {
  const text = reportOwnerActionPlanText();
  const rows = reportOwnerActionPlanRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerActionPlanCopyStatus = rows;
  qs("#todayFocus").textContent = `План действий owner скопирован: ${reportOwnerActionPlanSummary(rows)}`;
  render();
}

async function copyReportOwnerCommitments() {
  const text = reportOwnerCommitmentText();
  const rows = reportOwnerCommitmentRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerCommitmentCopyStatus = rows;
  qs("#todayFocus").textContent = `Контроль решений owner скопирован: ${reportOwnerCommitmentSummary(rows)}`;
  render();
}

async function copyReportOwnerWeeklySummary() {
  const text = reportOwnerWeeklySummaryText();
  const rows = reportOwnerWeeklySummaryRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerWeeklySummaryCopyStatus = rows;
  qs("#todayFocus").textContent = `Недельная сводка owner скопирована: ${reportOwnerWeeklySummarySummary(rows)}`;
  render();
}

async function copyReportOwnerRiskDigest() {
  const text = reportOwnerRiskDigestText();
  const rows = reportOwnerRiskDigestRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerRiskDigestCopyStatus = rows;
  qs("#todayFocus").textContent = `Риск-дайджест owner скопирован: ${reportOwnerRiskDigestSummary(rows)}`;
  render();
}

async function copyReportOwnerTodayAction() {
  const text = reportOwnerTodayActionText();
  const rows = reportOwnerTodayActionRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerTodayActionCopyStatus = rows;
  qs("#todayFocus").textContent = `План на сегодня owner скопирован: ${reportOwnerTodayActionSummary(rows)}`;
  render();
}

async function copyReportOwnerDigest() {
  const text = reportOwnerDigestText();
  const rows = reportOwnerDigestRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerDigestCopyStatus = rows;
  qs("#todayFocus").textContent = `Owner digest скопирован: ${reportOwnerDigestSummary(rows)}`;
  render();
}

async function createReportOwnerTodayTasks() {
  const rows = reportOwnerTodayTaskRows();
  const results = [];
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      clientId: row.clientId,
      client: row.client,
      assignee: row.assignee,
      priority: row.priority,
      status: row.status,
      due: row.due,
      source: row.source,
      aiActionType: row.aiActionType,
      aiSourceScreen: row.aiSourceScreen,
      followUpStatus: row.followUpStatus,
      detail: row.detail,
      reason: row.reason,
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: row.reportStatus,
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.reportOwnerTodayTaskStatus = results;
  state.taskFilter = "owner-today";
  state.taskDueFilter = "today";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Задачи на сегодня созданы: ${reportOwnerTodayTaskSummary(results)}`;
  renderNav();
  render();
}

function focusOwnerTodayTasks() {
  state.taskFilter = "owner-today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Фокус owner_today: ${ownerTodayProofSummary(ownerTodayProofRows())}`;
  renderNav();
  render();
}

async function copyReportOwnerWeeklyReview() {
  const text = reportOwnerWeeklyReviewText();
  const rows = reportOwnerWeeklyReviewRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerWeeklyReviewCopyStatus = rows;
  qs("#todayFocus").textContent = `Повестка weekly review скопирована: ${reportOwnerWeeklyReviewSummary(rows)}`;
  render();
}

async function copyReportOwnerFollowUp() {
  const text = reportOwnerFollowUpText();
  const rows = reportOwnerFollowUpRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerFollowUpCopyStatus = rows;
  qs("#todayFocus").textContent = `Follow-up owner скопирован: ${reportOwnerFollowUpSummary(rows)}`;
  render();
}

async function copyReportOwnerWeeklyPulse() {
  const text = reportOwnerWeeklyPulseText();
  const rows = reportOwnerWeeklyPulseRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerWeeklyPulseCopyStatus = rows;
  qs("#todayFocus").textContent = `Пульс недели owner скопирован: ${reportOwnerWeeklyPulseSummary(rows)}`;
  render();
}

async function copyReportOwnerQaDebt() {
  const text = reportOwnerQaDebtText();
  const rows = reportOwnerQaDebtRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerQaDebtCopyStatus = rows;
  qs("#todayFocus").textContent = `QA долг owner скопирован: ${reportOwnerQaDebtSummary(rows)}`;
  render();
}

async function copyReportOwnerQaBaseline() {
  const text = reportOwnerQaBaselineText();
  const rows = reportOwnerQaBaselineRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerQaBaselineCopyStatus = rows;
  qs("#todayFocus").textContent = `QA baseline owner скопирован: ${reportOwnerQaBaselineSummary(rows)}`;
  render();
}

async function copyReportOwnerQaCoverage() {
  const text = reportOwnerQaCoverageText();
  const rows = reportOwnerQaCoverageRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerQaCoverageCopyStatus = rows;
  qs("#todayFocus").textContent = `QA покрытие owner скопировано: ${reportOwnerQaCoverageSummary(rows)}`;
  render();
}

async function copyReportOwnerQaPlan() {
  const text = reportOwnerQaPlanText();
  const rows = reportOwnerQaPlanRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerQaPlanCopyStatus = rows;
  qs("#todayFocus").textContent = `QA план owner скопирован: ${reportOwnerQaPlanSummary(rows)}`;
  render();
}

async function copyReportOwnerQaClosure() {
  const text = reportOwnerQaClosureText();
  const rows = reportOwnerQaClosureRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportOwnerQaClosureCopyStatus = rows;
  qs("#todayFocus").textContent = `QA closure owner скопирован: ${reportOwnerQaClosureSummary(rows)}`;
  render();
}

async function copyReportIntegrationQa() {
  const text = reportIntegrationQaText();
  const rows = reportIntegrationQaRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.reportIntegrationQaCopyStatus = rows;
  qs("#todayFocus").textContent = `Integration QA owner скопирован: ${reportIntegrationQaSummary(rows)}`;
  render();
}

async function copyOwnerDailyPulse() {
  const text = ownerDailyPulseText();
  const rows = ownerDailyPulseRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.ownerDailyPulseCopyStatus = rows;
  qs("#todayFocus").textContent = `Фокус дня скопирован: ${ownerDailyPulseSummary(rows)}`;
  render();
}

async function copyOwnerDailyPulseQa() {
  const text = ownerDailyPulseQaText();
  const rows = ownerDailyPulseQaRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.ownerDailyPulseQaCopyStatus = rows;
  qs("#todayFocus").textContent = `QA daily pulse скопирован: ${ownerDailyPulseQaSummary(rows)}`;
  render();
}

async function copyOwnerDailyPulseEvidence() {
  const text = ownerDailyPulseEvidenceText();
  const rows = ownerDailyPulseEvidenceRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.ownerDailyPulseEvidenceCopyStatus = rows;
  qs("#todayFocus").textContent = `Evidence daily pulse скопирован: ${ownerDailyPulseEvidenceSummary(rows)}`;
  render();
}

async function copyAlertSlaHandoff() {
  const rows = alertSlaHandoffRows();
  const text = alertSlaHandoffText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
  state.alertSlaHandoffCopyStatus = rows;
  qs("#todayFocus").textContent = `SLA handoff owner скопирован: ${alertSlaHandoffSummary(rows)}`;
  render();
}

async function copyIntegrationQa() {
  const text = integrationQaText();
  const rows = integrationQaRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.integrationQaCopyStatus = rows;
  qs("#todayFocus").textContent = `QA направлений скопирован: ${integrationQaSummary(rows)}`;
  render();
}

async function copyIntegrationQaSmoke() {
  const text = integrationQaSmokeText();
  const row = integrationQaSmokeRow();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.integrationQaSmokeCopyStatus = row;
  qs("#todayFocus").textContent = `Integration smoke скопирован: ${row.name} · ${row.next}`;
  render();
}

async function copyIntegrationBoundary() {
  const text = integrationBoundaryText();
  const rows = integrationBoundaryRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.integrationBoundaryCopyStatus = rows;
  qs("#todayFocus").textContent = `Integration boundary скопирован: ${integrationBoundarySummary(rows)}`;
  render();
}

async function copyIntegrationConnectors() {
  const text = integrationConnectorText();
  const rows = integrationConnectorRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.integrationConnectorCopyStatus = rows;
  qs("#todayFocus").textContent = `Integration connectors скопирован: ${integrationConnectorSummary(rows)}`;
  render();
}

async function copyIntegrationRegressionGuard() {
  const text = integrationRegressionGuardText();
  const rows = integrationRegressionGuardRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.integrationRegressionGuardCopyStatus = rows;
  qs("#todayFocus").textContent = `Regression guard скопирован: ${integrationRegressionGuardSummary(rows)}`;
  render();
}

async function copyMarketingActionOwner() {
  const text = marketingActionOwnerText();
  const rows = marketingActionOwnerRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.marketingActionCopyStatus = rows;
  qs("#todayFocus").textContent = `Marketing action owner скопирован: ${marketingActionOwnerSummary(rows)}`;
  render();
}

async function createMarketingActionTasks() {
  const rows = marketingActionTaskRows();
  const results = [];
  if (!rows.length) {
    qs("#todayFocus").textContent = "Marketing tasks не нужны: action queue пустая";
    render();
    return;
  }
  for (const row of rows) {
    if (row.existing) {
      results.push({ ...row, skipped: true, taskId: row.existing.id });
      continue;
    }
    const task = {
      id: `task-${row.autoKey}-${Date.now()}-${results.length + 1}`,
      autoKey: row.autoKey,
      title: row.title,
      assignee: row.assignee,
      priority: row.priority,
      status: "todo",
      due: row.due,
      dueAt: new Date().toISOString().slice(0, 10),
      source: "marketing_action",
      aiActionType: "marketing_owner_action",
      aiSourceScreen: "marketing",
      followUpStatus: slugify(row.label || "marketing"),
      detail: `${row.channel} · ${row.label}`,
      reason: `${row.action} · Gate: ${row.gate}`,
      proof: row.proof,
      ownerAction: row.ownerAction,
      reportStatus: "needs_owner_action",
      createdAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    await persistTask(task);
    results.push({ ...row, created: true, taskId: task.id });
  }
  state.marketingActionTaskStatus = results;
  state.taskFilter = "today";
  state.taskDueFilter = "all";
  state.taskAssigneeFilter = "all";
  state.taskHandoffFocus = "";
  state.route = "tasks";
  location.hash = "tasks";
  qs("#todayFocus").textContent = `Marketing tasks созданы: ${marketingActionTaskSummary(results)}`;
  renderNav();
  render();
}

async function copyMarketingLaunchOwner() {
  const text = marketingLaunchOwnerText();
  const rows = marketingLaunchOwnerRows();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  state.marketingLaunchCopyStatus = rows;
  qs("#todayFocus").textContent = `Marketing launch owner скопирован: ${marketingLaunchOwnerSummary(rows)}`;
  render();
}

function taskStatusLabel(status) {
  return {
    todo: "в очереди",
    doing: "в работе",
    done: "готово",
  }[status] || "обновлено";
}

function teamReviewRows() {
  const names = new Set(curators);
  state.clients.forEach(client => {
    if (client.curator) names.add(client.curator);
  });
  state.tasks.forEach(task => {
    if (task.assignee) names.add(task.assignee);
  });
  state.alerts.forEach(alert => {
    if (alert.owner) names.add(alert.owner);
  });
  const rows = [...names].map(name => {
    const clients = state.clients.filter(client => client.curator === name);
    const personTasks = state.tasks.filter(task => task.assignee === name);
    const openTasks = personTasks.filter(task => task.status !== "done");
    const overdueTasks = openTasks.filter(taskIsLate);
    const missingResultTasks = openTasks.filter(task => !String(task.result || "").trim());
    const doneWithoutResultTasks = personTasks.filter(task => task.status === "done" && !String(task.result || "").trim());
    const paymentRiskClients = clients.filter(client => state.payments.some(payment => {
      const status = String(payment.status || "").toLowerCase();
      return payment.clientId === client.id && status !== "paid" && status !== "refunded" && Number(payment.amount || 0) > 0;
    }));
    const learningRiskClients = clients.filter(client => state.progress.some(progress => (
      progress.clientId === client.id && ["high", "critical"].includes(String(progress.retentionRisk || "").toLowerCase())
    )));
    const openAlerts = state.alerts.filter(alert => alert.owner === name && alert.status !== "resolved");
    const riskScore = overdueTasks.length * 4
      + missingResultTasks.length * 2
      + doneWithoutResultTasks.length * 3
      + paymentRiskClients.length * 3
      + learningRiskClients.length * 3
      + openAlerts.length * 2;
    let ownerAction = "Оставить в обычном team review.";
    let proof = "нет критичного операционного разрыва по сотруднику.";
    if (overdueTasks.length) {
      ownerAction = "Разобрать просроченные задачи на ближайшем team review.";
      proof = "due/status/result обновлены по просроченным задачам.";
    } else if (paymentRiskClients.length) {
      ownerAction = "Передать сотруднику контроль оплат и следующий контакт.";
      proof = "payment/status или следующий follow-up зафиксирован.";
    } else if (learningRiskClients.length) {
      ownerAction = "Попросить куратора записать учебный план восстановления.";
      proof = "learning progress и next task обновлены.";
    } else if (doneWithoutResultTasks.length) {
      ownerAction = "Вернуть закрытые задачи без результата на proof review.";
      proof = "result записан или задача переоткрыта с новым due.";
    } else if (missingResultTasks.length) {
      ownerAction = "Дописать результаты по открытым задачам.";
      proof = "result заполнен перед закрытием недели.";
    }
    return {
      name,
      clients,
      openTasks,
      overdueTasks,
      missingResultTasks,
      doneWithoutResultTasks,
      paymentRiskClients,
      learningRiskClients,
      openAlerts,
      riskScore,
      ownerAction,
      proof,
    };
  });
  return rows.sort((a, b) => b.riskScore - a.riskScore || b.overdueTasks.length - a.overdueTasks.length || a.name.localeCompare(b.name, "ru"));
}

function teamReviewSummary(rows = teamReviewRows()) {
  const hot = rows.filter(row => row.riskScore > 0).length;
  const overdue = rows.reduce((sum, row) => sum + row.overdueTasks.length, 0);
  const proofGap = rows.reduce((sum, row) => sum + row.doneWithoutResultTasks.length, 0);
  const payments = rows.reduce((sum, row) => sum + row.paymentRiskClients.length, 0);
  return `${hot} в фокусе · ${overdue} просрочено · ${proofGap} closed/no result · ${payments} payment risk`;
}

function teamLearningTaskKey(clientId) {
  return `team-learning-recovery-${clientId}`;
}

function teamLearningRecoveryTaskRows(rows = teamReviewRows()) {
  const recoveryRows = [];
  rows.forEach(row => {
    row.learningRiskClients.forEach(client => {
      const progress = state.progress.find(item => Number(item.clientId) === Number(client.id)) || {};
      const risk = String(progress.retentionRisk || client.risk || "learning").toLowerCase();
      const autoKey = teamLearningTaskKey(client.id);
      const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
      recoveryRows.push({
        client,
        progress,
        risk,
        autoKey,
        existing,
        assignee: row.name || client.curator || "Методолог",
        title: "Вернуть учебный прогресс",
        priority: risk === "critical" ? "high" : "normal",
        due: "Сегодня",
        ownerAction: "Записать план восстановления обучения и следующий учебный контакт.",
        proof: "learning progress, next learning task или retention plan обновлены.",
      });
    });
  });
  return recoveryRows
    .sort((a, b) => {
      const priority = { critical: 0, high: 1, medium: 2, learning: 3 };
      return (priority[a.risk] ?? 9) - (priority[b.risk] ?? 9)
        || Number(a.client.id) - Number(b.client.id);
    })
    .slice(0, 8);
}

function teamLearningTaskSummary(rows = state.teamLearningTaskStatus || teamLearningRecoveryTaskRows()) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  const critical = rows.filter(row => row.risk === "critical").length;
  return `${created} создано · ${skipped} уже были · ${critical} critical learning`;
}

function teamLearningTaskStatusLine() {
  if (!state.teamLearningTaskStatus) return "";
  return `<small class="task-result muted">Последние learning recovery tasks: ${escapeAttribute(teamLearningTaskSummary(state.teamLearningTaskStatus))}</small>`;
}

function teamReviewStatusLine() {
  if (!state.teamReviewCopyStatus) return "";
  return `<small class="task-result muted">Последний team review: ${escapeAttribute(teamReviewSummary(state.teamReviewCopyStatus))}</small>`;
}

function teamReviewPanel() {
  const rows = teamReviewRows();
  const hotRows = rows.filter(row => row.riskScore > 0).slice(0, 6);
  const learningRows = teamLearningRecoveryTaskRows(rows);
  return `
    <div class="section-title">
      <div><h2>Team review owner</h2><p>Кого спросить первым по задачам, оплатам и обучению</p></div>
      <div class="button-row">
        <button class="button button-secondary" data-copy-team-review type="button">Скопировать team review</button>
        ${learningRows.length ? `<button class="button" data-create-team-learning-tasks type="button">Создать learning recovery</button>` : ""}
      </div>
    </div>
    <div class="mini-metrics">
      <article><span>Фокус</span><strong>${short.format(rows.filter(row => row.riskScore > 0).length)}</strong><small>сотрудников</small></article>
      <article><span>Просрочено</span><strong>${short.format(rows.reduce((sum, row) => sum + row.overdueTasks.length, 0))}</strong><small>задач</small></article>
      <article><span>Proof gap</span><strong>${short.format(rows.reduce((sum, row) => sum + row.doneWithoutResultTasks.length, 0))}</strong><small>closed/no result</small></article>
      <article><span>Оплаты</span><strong>${short.format(rows.reduce((sum, row) => sum + row.paymentRiskClients.length, 0))}</strong><small>клиентов</small></article>
      <article><span>Учёба</span><strong>${short.format(rows.reduce((sum, row) => sum + row.learningRiskClients.length, 0))}</strong><small>risk clients</small></article>
    </div>
    <div class="activity-list">${hotRows.length ? hotRows.map(row => `
      <div class="activity-row">
        <strong>${escapeAttribute(row.name)}</strong>
        <span>${short.format(row.riskScore)} risk · ${short.format(row.openTasks.length)} open · ${short.format(row.doneWithoutResultTasks.length)} closed/no result</span>
        <small>${escapeAttribute(row.ownerAction)} Proof: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("") : emptyState("Team review чистый", "Нет критичных разрывов по задачам, оплатам и обучению.")}</div>
    ${teamLearningTaskStatusLine()}
    ${teamReviewStatusLine()}
    <small class="muted">Learning recovery создаёт задачи только из client id, curator, progress %, retention risk и proof. Контакты, payment links, access links, provider payloads и credential material не копируются.</small>
  `;
}

function teamReviewText() {
  const rows = teamReviewRows();
  const hotRows = rows.filter(row => row.riskScore > 0).slice(0, 8);
  const lines = [
    "IQ Barakah CRM · team review owner",
    teamReviewSummary(rows),
    "Кого спросить первым:",
  ];
  if (!hotRows.length) {
    lines.push("1. Критичных разрывов по команде сейчас нет. Повторить после новых задач, оплат и progress updates.");
  }
  hotRows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name}`);
    lines.push(`   Риск: ${row.riskScore} · open tasks ${row.openTasks.length} · overdue ${row.overdueTasks.length} · closed/no result ${row.doneWithoutResultTasks.length} · payment risk ${row.paymentRiskClients.length} · learning risk ${row.learningRiskClients.length}`);
    lines.push(`   Действие owner: ${row.ownerAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  lines.push("Контакты, payment links, access links, provider payloads и credential material не копируются.");
  return lines.join("\n");
}

function teamRoleForName(name = "") {
  const value = String(name || "").trim();
  const user = (state.users || []).find(item => (
    String(item.name || "").trim() === value || String(item.login || "").trim() === value
  ));
  if (user?.role) return user.role;
  if (value === roles.owner.user || value === "Owner") return "owner";
  if (value === roles.sales.user || value === "CMO") return "sales";
  if (value === roles.methodologist.user) return "methodologist";
  if (curators.includes(value)) return "curator";
  return "external_or_unmapped";
}

function teamRoleLoadRows() {
  const users = state.users || [];
  const reviewRows = teamReviewRows();
  const roleKeys = [...new Set([...Object.keys(roles), "external_or_unmapped"])];
  return roleKeys.map(roleKey => {
    const role = roles[roleKey] || {
      label: "Внешние/не назначены",
      routes: [],
      note: "есть работа без явной CRM-роли",
    };
    const roleUsers = users.filter(user => user.role === roleKey);
    const activeUsers = roleUsers.filter(user => user.active);
    const inactiveUsers = roleUsers.filter(user => !user.active);
    const peopleRows = reviewRows.filter(row => teamRoleForName(row.name) === roleKey);
    const assignedClients = state.clients.filter(client => teamRoleForName(client.curator) === roleKey);
    const openTasks = state.tasks.filter(task => task.status !== "done" && teamRoleForName(task.assignee) === roleKey);
    const overdueTasks = openTasks.filter(taskIsLate);
    const openAlerts = state.alerts.filter(alert => alert.status !== "resolved" && teamRoleForName(alert.owner) === roleKey);
    const paymentRisk = peopleRows.reduce((sum, row) => sum + row.paymentRiskClients.length, 0);
    const learningRisk = peopleRows.reduce((sum, row) => sum + row.learningRiskClients.length, 0);
    const proofGap = peopleRows.reduce((sum, row) => sum + row.doneWithoutResultTasks.length, 0);
    const riskScore = overdueTasks.length * 4
      + paymentRisk * 3
      + learningRisk * 3
      + proofGap * 3
      + openAlerts.length * 2
      + (roleKey !== "external" && !activeUsers.length && (openTasks.length || assignedClients.length) ? 6 : 0)
      + (inactiveUsers.length && (openTasks.length || assignedClients.length) ? 4 : 0)
      + (roleKey === "owner" && activeUsers.length > 1 ? 5 : 0);
    let ownerAction = "Оставить роль без изменений до следующей ревизии.";
    let proof = `${activeUsers.length} active users · ${role.routes.length} screens allowed.`;
    if (roleKey === "external_or_unmapped" && (openTasks.length || assignedClients.length || openAlerts.length)) {
      ownerAction = "Привязать внешнюю работу к CRM-роли или переназначить ответственному.";
      proof = "у каждой задачи, клиента и alert есть сотрудник с понятной CRM-ролью.";
    } else if (!activeUsers.length && (openTasks.length || assignedClients.length)) {
      ownerAction = "Назначить активного сотрудника на роль или перенести работу.";
      proof = "роль имеет активного пользователя либо workload переназначен.";
    } else if (roleKey === "owner" && activeUsers.length > 1) {
      ownerAction = "Минимизировать owner-доступ и оставить только бизнес-необходимый.";
      proof = "owner-role подтверждён в access audit, лишний owner снят или объяснён.";
    } else if (overdueTasks.length || proofGap) {
      ownerAction = "Закрыть task proof по роли до расширения доступа.";
      proof = "overdue/result обновлены, закрытые задачи имеют результат.";
    } else if (paymentRisk || learningRisk) {
      ownerAction = "Проверить, хватает ли роли доступа для закрытия риска.";
      proof = "payment/learning risk закрыт или передан роли с нужным экраном.";
    } else if (inactiveUsers.length && (openTasks.length || assignedClients.length)) {
      ownerAction = "Проверить offboarding и переназначить хвосты.";
      proof = "inactive user не владеет открытой работой или доступ отозван.";
    }
    return {
      roleKey,
      label: role.label,
      routes: role.routes,
      note: role.note,
      activeUsers,
      inactiveUsers,
      peopleRows,
      assignedClients,
      openTasks,
      overdueTasks,
      openAlerts,
      paymentRisk,
      learningRisk,
      proofGap,
      riskScore,
      ownerAction,
      proof,
    };
  }).sort((a, b) => b.riskScore - a.riskScore || b.openTasks.length - a.openTasks.length || a.label.localeCompare(b.label, "ru"));
}

function teamRoleLoadSummary(rows = teamRoleLoadRows()) {
  const hot = rows.filter(row => row.riskScore > 0).length;
  const uncovered = rows.filter(row => !row.activeUsers.length && (row.openTasks.length || row.assignedClients.length)).length;
  const overdue = rows.reduce((sum, row) => sum + row.overdueTasks.length, 0);
  const proofGap = rows.reduce((sum, row) => sum + row.proofGap, 0);
  return `${hot} ролей в фокусе · ${uncovered} без активного владельца · ${overdue} overdue · ${proofGap} proof gap`;
}

function teamRoleLoadStatusLine() {
  if (!state.teamRoleCopyStatus) return "";
  return `<small class="task-result muted">Последний role load: ${escapeAttribute(teamRoleLoadSummary(state.teamRoleCopyStatus))}</small>`;
}

function teamRoleLoadPanel() {
  const rows = teamRoleLoadRows();
  const hotRows = rows.filter(row => row.riskScore > 0).slice(0, 6);
  return `
    <div class="section-title">
      <div><h2>Role load owner</h2><p>Какая роль перегружена, не покрыта или требует access review</p></div>
      <button class="button button-secondary" data-copy-team-role-load type="button">Скопировать role handoff</button>
    </div>
    <div class="mini-metrics">
      <article><span>Роли в фокусе</span><strong>${short.format(rows.filter(row => row.riskScore > 0).length)}</strong><small>по workload/access</small></article>
      <article><span>Без владельца</span><strong>${short.format(rows.filter(row => !row.activeUsers.length && (row.openTasks.length || row.assignedClients.length)).length)}</strong><small>есть работа, нет active user</small></article>
      <article><span>Overdue</span><strong>${short.format(rows.reduce((sum, row) => sum + row.overdueTasks.length, 0))}</strong><small>по ролям</small></article>
      <article><span>Proof gap</span><strong>${short.format(rows.reduce((sum, row) => sum + row.proofGap, 0))}</strong><small>closed/no result</small></article>
      <article><span>Extra owner</span><strong>${short.format(Math.max(0, (rows.find(row => row.roleKey === "owner")?.activeUsers.length || 0) - 1))}</strong><small>минимизировать</small></article>
    </div>
    <div class="activity-list">${hotRows.length ? hotRows.map(row => `
      <div class="activity-row">
        <strong>${escapeAttribute(row.label)}</strong>
        <span>${short.format(row.riskScore)} risk · ${short.format(row.activeUsers.length)} active · ${short.format(row.openTasks.length)} open · ${short.format(row.routes.length)} screens</span>
        <small>${escapeAttribute(row.ownerAction)} Proof: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("") : emptyState("Role load чистый", "Нет ролей с явной перегрузкой, пустым владельцем или proof-разрывом.")}</div>
    ${teamRoleLoadStatusLine()}
    <small class="muted">Копируются только роль, workload, owner action и proof. Контакты, access links, invite/reset links, cookies, tokens, provider payloads и credential material не копируются.</small>
  `;
}

function teamRoleLoadText() {
  const rows = teamRoleLoadRows();
  const hotRows = rows.filter(row => row.riskScore > 0).slice(0, 8);
  const lines = [
    "IQ Barakah CRM · role load owner",
    teamRoleLoadSummary(rows),
    "Источник: Команда + Доступы + задачи + клиенты + alerts.",
    "Роли к owner review:",
  ];
  if (!hotRows.length) {
    lines.push("1. Явных role/workload разрывов нет. Повторить после новых задач, доступов и client ownership изменений.");
  }
  hotRows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.label} · ${row.roleKey}`);
    lines.push(`   Workload: active users ${row.activeUsers.length} · screens ${row.routes.length} · clients ${row.assignedClients.length} · open tasks ${row.openTasks.length} · overdue ${row.overdueTasks.length} · proof gap ${row.proofGap} · payment risk ${row.paymentRisk} · learning risk ${row.learningRisk}`);
    lines.push(`   Owner action: ${row.ownerAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  lines.push("Копировать только агрегаты роли, workload, owner action и proof. Не копировать контакты, access links, invite/reset links, cookies, tokens, provider payloads или credential material.");
  return lines.join("\n");
}

function teamContent() {
  return `
  ${panel("Team review owner", "Кого спросить первым по задачам, оплатам и обучению", teamReviewPanel())}
  ${panel("Role load owner", "Роли, нагрузка и доступы без копирования секретов", teamRoleLoadPanel())}
  <section class="grid-3">${curators.map(curator => {
    const clients = state.clients.filter(client => client.curator === curator);
    const done = teamCompletion(curator);
    return panel(curator, `${clients.length} клиентов · ${done}% задач`, `
      <div class="bars">
        <div class="bar-row"><strong>Клиенты</strong><span>${clients.length}</span><i style="--pct:${clients.length / 25 * 100}%"></i></div>
        <div class="bar-row"><strong>Выручка</strong><span>${money.format(totalPaid(clients))}</span><i style="--pct:${Math.min(100, totalPaid(clients) / Math.max(totalPaid(), 1) * 180)}%"></i></div>
        <div class="bar-row"><strong>Дисциплина</strong><span>${done}%</span><i style="--pct:${done}%"></i></div>
      </div>
    `);
  }).join("")}</section>`;
}

function reportsContent() {
  return `
    ${panel("План на сегодня owner", "Что сделать сейчас: решение, ответственный и proof", reportOwnerTodayActionPanel())}
    ${panel("Owner digest export", "Что предложено, закрыто proof-ом и что добить завтра", reportOwnerDigestPanel())}
    <section class="grid-2">${sourcePanel()}${panel("Программы", "Где больше денег", programBars())}</section>
    <section class="grid-2">${panel("Ответственность задач", "Кого owner должен спросить первым", reportTaskResponsibilityPanel())}${panel("Движение задач", "Кто реально менял задачи", reportTaskMovementPanel())}</section>
    ${panel("Свежесть аудита owner", "Насколько свежие proof-события лежат под CRM", reportAuditFreshnessPanel())}
    ${panel("Proof board owner", "Какие контуры имеют доказательство сейчас", reportOwnerProofBoardPanel())}
    ${panel("Review packet owner", "Что owner копирует перед weekly review", reportOwnerReviewPacketPanel())}
    ${panel("Протокол review owner", "Что зафиксировать после weekly review", reportOwnerReviewMinutesPanel())}
    ${panel("Итог недели задач", "Что owner должен вынести из ответственности и движения", reportWeeklyExecutionPanel())}
    ${panel("Тренд исполнения задач", "Как менялось движение в коротких окнах", reportTaskTrendPanel())}
    ${panel("План действий owner", "Какие решения принять по задачам сейчас", reportOwnerActionPlanPanel())}
    ${panel("Контроль решений owner", "Какие решения требуют факта закрытия", reportOwnerCommitmentPanel())}
    ${panel("Недельная сводка owner", "Что собственник должен увидеть одним взглядом", reportOwnerWeeklySummaryPanel())}
    ${panel("Риск-дайджест owner", "Что проверить до weekly review", reportOwnerRiskDigestPanel())}
    ${panel("Интеграционный контроль owner", "Какие внешние направления требуют QA", reportIntegrationQaPanel())}
    ${panel("Следующий weekly review", "Как owner проведёт следующий обзор", reportOwnerWeeklyReviewPanel())}
    ${panel("Follow-up owner", "Кто и когда приносит факт после review", reportOwnerFollowUpPanel())}
    ${panel("Пульс недели owner", "Что owner должен увидеть перед обзором", reportOwnerWeeklyPulsePanel())}
    ${panel("QA baseline owner", "Что уже доказано вне текущей QA-сессии", reportOwnerQaBaselinePanel())}
    ${panel("QA покрытие owner", "Что уже подтверждено в текущей QA-сессии", reportOwnerQaCoveragePanel())}
    ${panel("QA план owner", "В каком порядке закрывать QA gaps", reportOwnerQaPlanPanel())}
    ${panel("QA closure owner", "Что закрывать первым и каким proof", reportOwnerQaClosurePanel())}
    ${panel("QA долг owner", "Какие клики ещё требуют реального browser QA", reportOwnerQaDebtPanel())}
    <section class="grid-2">${panel("Уровни", "Сегментация обучения", levelBars())}${riskPanel()}</section>
    <section class="grid-3">
      ${panel("AI по экранам", "Откуда собственник или команда вызвали AI-действие", aiSummaryBars(aiTaskSourceSummaryRows(), "AI-экранов пока нет", "После первого AI-действия здесь появится разрез по источнику."))}
      ${panel("Типы AI-действий", "Какие управленческие команды Джарвас создаёт чаще всего", aiSummaryBars(aiTaskActionSummaryRows(), "AI-типов пока нет", "Создай хотя бы одно AI-действие, чтобы увидеть типы."))}
      ${panel("AI follow-up", "Где у AI-задач нет результата, где нужен дожим, а где цикл уже закрыт", aiSummaryBars(aiTaskFollowUpSummaryRows(), "AI follow-up пока пуст", "Здесь появится дисциплина исполнения по AI-задачам."))}
    </section>
  `;
}

function programBars() {
  const rows = groupRows("program");
  return `<div class="bars">${rows.map(row => `<div class="bar-row"><strong>${row.name}</strong><span>${money.format(row.amount)}</span><i style="--pct:${row.pct}%"></i></div>`).join("")}</div>`;
}

function levelBars() {
  return `<div class="bars">${["I", "II", "III"].map(level => {
    const clients = state.clients.filter(client => client.level === level);
    return `<div class="bar-row"><strong>Уровень ${level}</strong><span>${clients.length} · ${money.format(totalPaid(clients))}</span><i style="--pct:${clients.length / clientCount() * 100}%"></i></div>`;
  }).join("")}</div>`;
}

function integrationsContent() {
  const inbox = state.integrationInbox || {};
  const totals = inbox.totals || {};
  const events = inbox.events || [];
  const notifications = inbox.notifications || { items: [], statuses: {} };
  const notificationStatuses = notifications.statuses || {};
  return `
    ${metrics([
      ["API-события", totals.integrationEvents || 0, "входящий поток"],
      ["Маркетинг", totals.marketingEvents || 0, "видимость каналов"],
      ["Лиды", totals.leads || 0, "в CRM"],
      ["Оплаты", totals.payments || 0, "записи платежей"],
      ["Telegram outbox", totals.notificationOutbox || 0, `${notificationStatuses.pending || 0} ждут`],
      ["Источники", Object.keys(inbox.sources || {}).length, "каналов"],
      ["Последние", events.length, "в inbox"],
    ])}
    ${botSyncPanel()}
    ${pwaUsersPanel()}
    ${panel("QA направлений Claude", "Что Codex проверяет как интеграционный штаб", integrationQaPanel())}
    ${panel("Следующий integration smoke", "Какой внешний контракт owner проверяет первым", integrationQaSmokePanel())}
    ${panel("Connector diagnostics owner", "Что проверить в API и коннекторах без вывода секретов", integrationConnectorPanel())}
    ${panel("Regression guard owner", "Что нельзя считать закрытым без свежего proof", integrationRegressionGuardPanel())}
    ${panel("Integration boundary owner", "Где Codex проверяет, но не редактирует внешние зоны", integrationBoundaryPanel())}
    <section class="grid-3">${(inbox.connectors || []).map(connector => panel(
      connector.name,
      integrationStatusLabel(connector.status),
      `<div class="integration-card-body"><strong>${short.format(connector.metric || 0)}</strong><p>${connector.hint}</p></div>`
    )).join("")}</section>
    <section class="grid-2">
      ${panel("Типы событий", "Что реально приходит", integrationBars(inbox.counts || {}))}
      ${panel("Источники", "Откуда идут сигналы", integrationBars(inbox.sources || {}))}
    </section>
    <section class="grid-2">
      ${panel("Исходящие Telegram", "Что CRM уже поставила в отправку", `
        <div class="role-strip">
          <article><span>Ждут</span><strong>${short.format(notificationStatuses.pending || 0)}</strong><small>надо отправить ботом</small></article>
          <article><span>Отправлены</span><strong>${short.format(notificationStatuses.sent || 0)}</strong><small>есть provider id</small></article>
          <article><span>Ошибки</span><strong>${short.format(notificationStatuses.failed || 0)}</strong><small>нужна проверка bridge</small></article>
          <article><span>Отменены</span><strong>${short.format(notificationStatuses.cancelled || 0)}</strong><small>проблема закрыта раньше</small></article>
        </div>
      `)}
      ${panel("Последние уведомления", "Очередь для будущей отправки в бот", notificationOutboxRows(notifications.items || []))}
    </section>
    <section class="table-card">
      <div class="section-title"><div><h2>Входящие события</h2><p>Последние сигналы от сайта, бота, Mini App, оплат и API</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Тип</th><th>Источник</th><th>Кампания</th><th>Реф</th><th>Страница</th><th>Время</th></tr></thead>
          <tbody>${events.map(event => `
            <tr>
              <td><span class="chip done">${escapeAttribute(event.type)}</span></td>
              <td>${escapeAttribute(event.source)}</td>
              <td>${escapeAttribute(event.campaign || "—")}</td>
              <td>${escapeAttribute(event.ref || "—")}</td>
              <td>${escapeAttribute(event.page || "—")}</td>
              <td>${escapeAttribute(String(event.createdAt || ""))}</td>
            </tr>
          `).join("") || `<tr><td colspan="6">${empty()}</td></tr>`}</tbody>
        </table>
      </div>
    </section>
  `;
}

function integrationQaRows() {
  const inbox = state.integrationInbox || {};
  const totals = inbox.totals || {};
  const events = inbox.events || [];
  const botSynced = state.lastBotSync?.status === "synced";
  const siteEvents = events.filter(event => ["site", "website", "iq-barakah.ru", "www.iq-barakah.ru"].some(source => String(event.source || "").toLowerCase().includes(source)));
  const leadEvents = events.filter(event => String(event.type || "").toLowerCase().includes("lead"));
  return [
    {
      name: "Site",
      owner: "Claude",
      thread: "019f1403-909c-79e0-aa1c-bab954579c2b",
      status: leadEvents.length || totals.leads ? "working" : siteEvents.length || totals.integrationEvents ? "partial" : "waiting",
      contract: "site view/click/lead -> CRM integration inbox, lead, task, attribution",
      evidence: leadEvents.length || totals.leads
        ? `${short.format(totals.leads || leadEvents.length)} лидов/lead-сигналов видно в CRM`
        : siteEvents.length
          ? `${siteEvents.length} site-событий есть, нужен lead smoke`
          : "нужен live-domain lead smoke",
      next: "проверить путь сайт -> CRM lead -> sales task -> attribution",
    },
    {
      name: "Bot",
      owner: "Claude",
      thread: "019f1403-fafc-7ca2-8bbf-a3a5926b371c",
      status: botSynced ? "working" : state.lastBotSync ? "partial" : "waiting",
      contract: "bot users/participants/bot_payments -> CRM clients, progress, payments, attribution",
      evidence: botSynced
        ? `последний sync: ${short.format(state.lastBotSync.clients || 0)} клиентов, ${short.format(state.lastBotSync.paidPayments || state.lastBotSync.payments || 0)} paid`
        : "бот не редактируем; проверяем безопасное чтение/sync",
      next: "сверить paid rows отдельно от технических bot_payments",
    },
    {
      name: "Mini App",
      owner: "Claude",
      thread: "019f1403-c2bd-7c73-af82-e6009aefaec7",
      status: "waiting",
      contract: "student identity/progress/referrals/payment intent -> CRM Client 360",
      evidence: "ожидает event/API contract перед правками Mini App",
      next: "описать first flow ученик -> прогресс -> CRM Client 360",
    },
    {
      name: "Presentations",
      owner: "Codex",
      thread: "019f1404-2cb9-7e83-b681-0a96ea75cc12",
      status: "partial",
      contract: "CRM state + site/bot/Mini App contracts -> стратегия и owner update",
      evidence: "стратегия строится из verified CRM state и planned интеграций",
      next: "собрать IQ Barakah Operating System outline без claims сверх проверенного",
    },
  ];
}

function integrationQaSummary(rows = integrationQaRows()) {
  const working = rows.filter(row => row.status === "working").length;
  const partial = rows.filter(row => row.status === "partial").length;
  const waiting = rows.filter(row => row.status === "waiting").length;
  return `${rows.length} направления · ${working} работают · ${partial} частично · ${waiting} ждут QA`;
}

function integrationQaSmokeRow(rows = integrationQaRows()) {
  const row = rows.find(item => item.status !== "working") || rows[0];
  const qaReason = row.status === "partial"
    ? "есть частичный CRM-сигнал, нужен полный smoke до результата в CRM"
    : row.status === "waiting"
      ? "нет достаточного CRM-доказательства, нужен первый проверяемый flow"
      : "контракт виден в CRM, нужно зафиксировать доказательство без внешних правок";
  const ownerAction = row.status === "working"
    ? "зафиксировать текущее доказательство и не менять внешний код"
    : row.status === "partial"
      ? `закрыть следующий smoke через thread ${row.thread.slice(-6)}`
      : `запросить у ${row.owner} первый проверяемый сценарий`;
  return {
    ...row,
    qaReason,
    ownerAction,
    proof: `${row.contract} · ${row.evidence}`,
  };
}

function integrationQaSmokeStatusLine() {
  if (!state.integrationQaSmokeCopyStatus) return "";
  const row = state.integrationQaSmokeCopyStatus;
  return `<small class="task-result muted">Последний integration smoke: ${escapeAttribute(row.name)} · ${escapeAttribute(row.next)}</small>`;
}

function integrationQaSmokePanel() {
  const row = integrationQaSmokeRow();
  return `<div class="activity-list integration-qa-list">
    <div class="activity-row workload-row ${row.status === "working" ? "" : "warning"}">
      <strong>${escapeAttribute(row.name)} · следующий smoke</strong>
      <span>${escapeAttribute(row.qaReason)}</span>
      <small>Owner action: ${escapeAttribute(row.ownerAction)} · proof: ${escapeAttribute(row.proof)}</small>
      ${integrationQaSmokeStatusLine()}
      <button class="button button-secondary" data-copy-integration-smoke type="button">Скопировать integration smoke</button>
    </div>
  </div>`;
}

function integrationQaStatusLine() {
  if (!state.integrationQaCopyStatus) return "";
  return `<small class="task-result muted">Последняя копия QA направлений: ${escapeAttribute(integrationQaSummary(state.integrationQaCopyStatus))}</small>`;
}

function integrationQaPanel() {
  const rows = integrationQaRows();
  return `<div class="activity-list integration-qa-list">
    <div class="activity-row workload-row ${rows.some(row => row.status === "waiting") ? "warning" : ""}">
      <strong>${integrationQaSummary(rows)}</strong>
      <span>Claude собирает site/bot/Mini App; Codex проверяет контракты и CRM-эффект.</span>
      <small>Правило: не редактировать внешние зоны без явной команды owner.</small>
      ${integrationQaStatusLine()}
      <button class="button button-secondary" data-copy-integration-qa type="button">Скопировать QA направлений</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "waiting" ? "warning" : ""}">
        <strong>${escapeAttribute(row.name)} · ${integrationStatusLabel(row.status)}</strong>
        <span>${escapeAttribute(row.owner)} · thread ${escapeAttribute(row.thread.slice(-6))}</span>
        <small>${escapeAttribute(row.contract)} · ${escapeAttribute(row.evidence)} · next: ${escapeAttribute(row.next)}</small>
      </div>
    `).join("")}
  </div>`;
}

function integrationQaText() {
  const rows = integrationQaRows();
  const lines = [
    "IQ Barakah CRM · QA направлений Claude",
    integrationQaSummary(rows),
    "Правило: Claude собирает site/bot/Mini App; Codex проверяет контракты и CRM-эффект, не редактирует внешние зоны без явной команды.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name} (${integrationStatusLabel(row.status)})`);
    lines.push(`   Owner: ${row.owner} · thread: ${row.thread}`);
    lines.push(`   Контракт: ${row.contract}`);
    lines.push(`   Проверено/статус: ${row.evidence}`);
    lines.push(`   Next: ${row.next}`);
  });
  return lines.join("\n");
}

function integrationQaSmokeText() {
  const row = integrationQaSmokeRow();
  return [
    "IQ Barakah CRM · следующий integration smoke",
    `${row.name} · ${integrationStatusLabel(row.status)}`,
    `Thread: ${row.thread}`,
    `Почему сейчас: ${row.qaReason}`,
    `Owner action: ${row.ownerAction}`,
    `Контракт: ${row.contract}`,
    `Доказательство сейчас: ${row.evidence}`,
    `Next: ${row.next}`,
    "Правило: не редактировать site/bot/Mini App/Presentations без явной команды owner. Browser/click QA считать пройденным только после реального прогона.",
  ].join("\n");
}

function integrationBoundaryRows() {
  return integrationQaRows().map(row => ({
    ...row,
    crmRole: row.name === "Presentations"
      ? "Codex собирает verified/planned контекст для стратегии без claims сверх CRM evidence"
      : "Codex проверяет CRM-контракт, smoke evidence и owner follow-up",
    externalBoundary: row.name === "Presentations"
      ? "strategy thread не должен превращать planned интеграции в verified"
      : `${row.name} code остается за Claude; CRM не правит внешнюю зону без явной команды`,
    proofNeeded: row.status === "working"
      ? "зафиксировать текущее CRM-доказательство и дату проверки"
      : row.status === "partial"
        ? "закрыть полный smoke до CRM evidence"
        : "получить первый проверяемый сценарий и ожидание результата в CRM",
  }));
}

function integrationBoundarySummary(rows = integrationBoundaryRows()) {
  const external = rows.filter(row => row.name !== "Presentations").length;
  const open = rows.filter(row => row.status !== "working").length;
  return `${external} внешние зоны без правок · ${open} требуют CRM-доказательство`;
}

function integrationBoundaryStatusLine() {
  if (!state.integrationBoundaryCopyStatus) return "";
  return `<small class="task-result muted">Последний integration boundary: ${escapeAttribute(integrationBoundarySummary(state.integrationBoundaryCopyStatus))}</small>`;
}

function integrationBoundaryPanel() {
  const rows = integrationBoundaryRows();
  return `<div class="activity-list integration-qa-list">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "working") ? "warning" : ""}">
      <strong>${integrationBoundarySummary(rows)}</strong>
      <span>Owner видит, где CRM проверяет внешний контур, а где нужна команда перед правкой.</span>
      <small>Boundary: Codex работает внутри ACTIVE/crm; site/bot/Mini App остаются внешними Claude-направлениями.</small>
      ${integrationBoundaryStatusLine()}
      <button class="button button-secondary" data-copy-integration-boundary type="button">Скопировать integration boundary</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "working" ? "" : "warning"}">
        <strong>${escapeAttribute(row.name)} · ${integrationStatusLabel(row.status)}</strong>
        <span>${escapeAttribute(row.crmRole)}</span>
        <small>${escapeAttribute(row.externalBoundary)} · proof needed: ${escapeAttribute(row.proofNeeded)}</small>
      </div>
    `).join("")}
  </div>`;
}

function integrationBoundaryText() {
  const rows = integrationBoundaryRows();
  const lines = [
    "IQ Barakah CRM · integration boundary owner",
    integrationBoundarySummary(rows),
    "Правило: Codex меняет только ACTIVE/crm. Site, Bot, Mini App и внешние презентационные claims не редактируются/не подтверждаются без явной команды owner.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name} · ${integrationStatusLabel(row.status)}`);
    lines.push(`   CRM роль: ${row.crmRole}`);
    lines.push(`   Boundary: ${row.externalBoundary}`);
    lines.push(`   Proof needed: ${row.proofNeeded}`);
    lines.push(`   Evidence now: ${row.evidence}`);
  });
  return lines.join("\n");
}

function integrationConnectorRows() {
  const inbox = state.integrationInbox || {};
  const totals = inbox.totals || {};
  const notifications = inbox.notifications || { statuses: {} };
  const notificationStatuses = notifications.statuses || {};
  const yandex = state.yandexMetrica || {};
  const yandexApi = yandex.api || {};
  const ymClients = state.clients.filter(client => client.ymClientId).length;
  const ymEvents = state.marketingEvents.filter(event => event.ymClientId).length;
  const pendingPayments = state.payments.filter(payment => !payment_is_paid_frontend(payment));
  const checkoutPayments = pendingPayments.filter(payment => payment.providerMode === "yookassa" || payment.checkoutUrl || payment.invoiceId);
  const botSync = state.lastBotSync || {};
  const siteLeadEvents = (inbox.events || []).filter(event => String(event.type || "").toLowerCase().includes("lead"));
  const rows = [
    {
      name: "Yandex Metrica",
      status: yandexApi.status === "ok" ? "working" : ymClients || ymEvents ? "partial" : "waiting",
      gate: yandexApi.status === "ok" ? "scale_ready" : ymClients || ymEvents ? "config_gate" : "tracking_gate",
      signal: yandexApi.status === "ok"
        ? `${short.format(yandexApi.totals?.visits || 0)} визитов · ${short.format(yandexApi.totals?.users || 0)} посетителей`
        : `${ymClients} клиентов с _ym_uid · ${ymEvents} событий с _ym_uid`,
      ownerAction: yandexApi.status === "ok"
        ? "сверить top sources с CRM заявками и оплатами"
        : "проверить наличие counter id/token в окружении без вывода значений",
      proof: yandexApi.status === "ok" ? "/api/marketing/yandex вернул api.status=ok" : "CRM хранит только наличие связи _ym_uid, не токен",
    },
    {
      name: "YooKassa payments",
      status: checkoutPayments.length ? "partial" : pendingPayments.length ? "waiting" : "working",
      gate: checkoutPayments.length ? "status_sync_gate" : pendingPayments.length ? "invoice_gate" : "money_monitoring",
      signal: `${pendingPayments.length} открытых платежей · ${checkoutPayments.length} со счётом/checkout`,
      ownerAction: checkoutPayments.length
        ? "нажать Проверить YooKassa по первому открытому счёту и ждать webhook/status"
        : pendingPayments.length
          ? "создать корректный invoice/checkout перед сверкой"
          : "оставить контроль оплат в finance baseline",
      proof: "используются только invoice/status признаки; ключи и payload провайдера не копируются",
    },
    {
      name: "Telegram bot sync",
      status: botSync.status === "synced" ? "working" : state.lastBotSync ? "partial" : "waiting",
      gate: botSync.status === "synced" ? "paid_rows_monitoring" : state.lastBotSync ? "sync_review_gate" : "owner_sync_gate",
      signal: botSync.status === "synced"
        ? `${short.format(botSync.clients || 0)} клиентов · ${short.format(botSync.paidPayments || botSync.payments || 0)} paid`
        : "owner-only safe read ещё не дал synced status",
      ownerAction: "запустить sync только owner-сессией и сверить paid rows отдельно от technical bot_payments",
      proof: "CRM читает users/participants/bot_payments, не меняя код бота",
    },
    {
      name: "Site/API inbox",
      status: totals.integrationEvents || siteLeadEvents.length ? "working" : "waiting",
      gate: totals.integrationEvents || siteLeadEvents.length ? "lead_attribution_monitoring" : "live_lead_gate",
      signal: `${short.format(totals.integrationEvents || 0)} API событий · ${short.format(siteLeadEvents.length || totals.leads || 0)} lead-сигналов`,
      ownerAction: totals.integrationEvents || siteLeadEvents.length
        ? "проверить свежий lead smoke и связку client_id/utm"
        : "сделать live lead smoke с сайта в CRM inbox",
      proof: "показываются агрегаты inbox; приватные payload и контакты не копируются",
    },
    {
      name: "Telegram outbox",
      status: notificationStatuses.failed ? "partial" : notificationStatuses.pending ? "waiting" : "working",
      gate: notificationStatuses.failed ? "failed_delivery_gate" : notificationStatuses.pending ? "delivery_bridge_gate" : "delivery_monitoring",
      signal: `${short.format(notificationStatuses.pending || 0)} ждут · ${short.format(notificationStatuses.sent || 0)} отправлены · ${short.format(notificationStatuses.failed || 0)} ошибок`,
      ownerAction: notificationStatuses.failed
        ? "разобрать failed provider response без вывода токенов"
        : notificationStatuses.pending
          ? "передать pending в bot bridge и дождаться sent/provider id"
          : "оставить outbox в мониторинге",
      proof: "CRM показывает статусы очереди, не Telegram token",
    },
  ];
  const statusWeight = { partial: 0, waiting: 1, working: 2 };
  return rows.sort((left, right) => statusWeight[left.status] - statusWeight[right.status] || left.name.localeCompare(right.name));
}

function integrationConnectorSummary(rows = integrationConnectorRows()) {
  const working = rows.filter(row => row.status === "working").length;
  const partial = rows.filter(row => row.status === "partial").length;
  const waiting = rows.filter(row => row.status === "waiting").length;
  const first = rows.find(row => row.status !== "working") || rows[0];
  const gated = rows.filter(row => row.gate && !String(row.gate).includes("monitoring")).length;
  return `${rows.length} connector checks · ${working} работают · ${partial} частично · ${waiting} ждут · ${gated} gate · первый: ${first?.name || "нет"}`;
}

function integrationConnectorGateLabel(gate = "") {
  return ({
    config_gate: "сначала env/config proof",
    delivery_bridge_gate: "сначала delivery bridge proof",
    failed_delivery_gate: "сначала failed delivery разбор",
    invoice_gate: "сначала invoice/checkout proof",
    live_lead_gate: "сначала live lead proof",
    owner_sync_gate: "сначала owner sync proof",
    scale_ready: "можно сверять масштабирование",
    status_sync_gate: "сначала YooKassa status proof",
    sync_review_gate: "сначала sync review proof",
    tracking_gate: "сначала tracking proof",
  })[gate] || "monitoring";
}

function integrationConnectorStatusLine() {
  if (!state.integrationConnectorCopyStatus) return "";
  return `<small class="task-result muted">Последние connector diagnostics: ${escapeAttribute(integrationConnectorSummary(state.integrationConnectorCopyStatus))}</small>`;
}

function integrationConnectorPanel() {
  const rows = integrationConnectorRows();
  return `<div class="activity-list integration-connector-list">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "working") ? "warning" : ""}">
      <strong>${integrationConnectorSummary(rows)}</strong>
      <span>Owner видит следующий безопасный smoke для Yandex, YooKassa, bot sync, site/API inbox и Telegram outbox.</span>
      <small>Правило: копируются только агрегаты, статусы и следующие действия; токены, ключи, payload провайдера и приватные контакты не выводятся.</small>
      ${integrationConnectorStatusLine()}
      <button class="button button-secondary" data-copy-integration-connectors type="button">Скопировать connector diagnostics</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "working" ? "" : "warning"}">
        <strong>${escapeAttribute(row.name)} · ${integrationStatusLabel(row.status)}</strong>
        <span>${escapeAttribute(row.signal)}</span>
        <small>Gate: ${escapeAttribute(integrationConnectorGateLabel(row.gate))} · Next: ${escapeAttribute(row.ownerAction)} · proof: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("")}
  </div>`;
}

function integrationConnectorText() {
  const rows = integrationConnectorRows();
  const lines = [
    "IQ Barakah CRM · connector diagnostics owner",
    integrationConnectorSummary(rows),
    "Правило: копировать только агрегаты, статусы, owner action и proof. Не выводить токены, ключи, provider payload, приватные контакты, access links или credentials.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name} · ${integrationStatusLabel(row.status)}`);
    lines.push(`   Gate: ${integrationConnectorGateLabel(row.gate)}`);
    lines.push(`   Сигнал: ${row.signal}`);
    lines.push(`   Owner action: ${row.ownerAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  return lines.join("\n");
}

function integrationRegressionGuardRows() {
  const connectorRows = integrationConnectorRows();
  const qaRows = integrationQaRows();
  const openConnectors = connectorRows.filter(row => row.status !== "working");
  const openQa = qaRows.filter(row => row.status !== "working");
  const copiedConnectors = Boolean(state.integrationConnectorCopyStatus);
  const copiedBoundary = Boolean(state.integrationBoundaryCopyStatus);
  const copiedSmoke = Boolean(state.integrationQaSmokeCopyStatus);
  return [
    {
      name: "Production assets",
      status: "waiting",
      signal: "Direct CSS fetch for owner-qa-20260701u is still not verified in this browserless/DNS-limited run",
      ownerAction: "retry /api/ready, live HTML, live JS, and direct CSS marker checks before claiming production parity",
      proof: "curl live HTML/JS/CSS markers with current physical asset filenames",
    },
    {
      name: "Browser click QA",
      status: "waiting",
      signal: "gstack browse returned NEEDS_SETUP and Playwright is unavailable in Node/Python/CLI",
      ownerAction: "run authenticated click QA only after a real browser runner/session is available",
      proof: "visible last-copy evidence after clicking the target data-copy selector",
    },
    {
      name: "Connector diagnostics",
      status: openConnectors.length ? "partial" : "working",
      signal: `${openConnectors.length} connector rows still need smoke/action · copied this session: ${copiedConnectors ? "yes" : "no"}`,
      ownerAction: openConnectors[0]?.ownerAction || "keep connector baseline in monitoring",
      proof: "Connector diagnostics owner without tokens, keys, provider payloads, private contacts, access links, or credentials",
    },
    {
      name: "Integration boundaries",
      status: openQa.length || !copiedBoundary ? "partial" : "working",
      signal: `${openQa.length} integration directions are not fully working · boundary copied this session: ${copiedBoundary ? "yes" : "no"}`,
      ownerAction: openQa.length ? `close CRM proof for ${openQa[0].name}` : "keep external-zone edit boundary explicit",
      proof: "Integration boundary owner plus CRM-only product-history evidence",
    },
    {
      name: "Next smoke handoff",
      status: copiedSmoke ? "partial" : "waiting",
      signal: `integration smoke copied this session: ${copiedSmoke ? "yes" : "no"}`,
      ownerAction: "copy the next smoke before handing work to site/bot/Mini App threads",
      proof: "Следующий integration smoke names one thread, expected CRM evidence, and no external code edits",
    },
  ];
  const statusWeight = { waiting: 0, partial: 1, working: 2 };
  return rows.sort((left, right) => statusWeight[left.status] - statusWeight[right.status] || left.name.localeCompare(right.name));
}

function integrationRegressionGuardSummary(rows = integrationRegressionGuardRows()) {
  const waiting = rows.filter(row => row.status === "waiting").length;
  const partial = rows.filter(row => row.status === "partial").length;
  const working = rows.filter(row => row.status === "working").length;
  const first = rows.find(row => row.status !== "working") || rows[0];
  return `${rows.length} regression guards · ${waiting} ждут proof · ${partial} частично · ${working} закрыты · первый: ${first?.name || "нет"}`;
}

function integrationRegressionGuardStatusLine() {
  if (!state.integrationRegressionGuardCopyStatus) return "";
  return `<small class="task-result muted">Последний regression guard: ${escapeAttribute(integrationRegressionGuardSummary(state.integrationRegressionGuardCopyStatus))}</small>`;
}

function integrationRegressionGuardPanel() {
  const rows = integrationRegressionGuardRows();
  return `<div class="activity-list integration-regression-list">
    <div class="activity-row workload-row ${rows.some(row => row.status !== "working") ? "warning" : ""}">
      <strong>${integrationRegressionGuardSummary(rows)}</strong>
      <span>Owner видит, какие regression/proof gaps нельзя закрывать статикой или устаревшим deploy marker.</span>
      <small>Правило: не заявлять live parity, browser/click QA или внешний smoke без свежего проверенного evidence.</small>
      ${integrationRegressionGuardStatusLine()}
      <button class="button button-secondary" data-copy-integration-regression-guard type="button">Скопировать regression guard</button>
    </div>
    ${rows.map(row => `
      <div class="activity-row workload-row ${row.status === "working" ? "" : "warning"}">
        <strong>${escapeAttribute(row.name)} · ${integrationStatusLabel(row.status)}</strong>
        <span>${escapeAttribute(row.signal)}</span>
        <small>Next: ${escapeAttribute(row.ownerAction)} · proof: ${escapeAttribute(row.proof)}</small>
      </div>
    `).join("")}
  </div>`;
}

function integrationRegressionGuardText() {
  const rows = integrationRegressionGuardRows();
  const lines = [
    "IQ Barakah CRM · regression guard owner",
    integrationRegressionGuardSummary(rows),
    "Правило: не закрывать live parity, browser/click QA, external smoke или product-history без свежего проверенного proof.",
    "",
  ];
  rows.forEach((row, index) => {
    lines.push(`${index + 1}. ${row.name} · ${integrationStatusLabel(row.status)}`);
    lines.push(`   Сигнал: ${row.signal}`);
    lines.push(`   Owner action: ${row.ownerAction}`);
    lines.push(`   Proof: ${row.proof}`);
  });
  return lines.join("\n");
}

function botSyncPanel() {
  const sync = state.lastBotSync;
  const canSync = state.role === "owner";
  const paidPayments = sync?.paidPayments ?? sync?.payments ?? 0;
  const paymentRecords = sync?.paymentRecords ?? sync?.payments ?? 0;
  return panel("Telegram bot → CRM", "Подтянуть реальных учеников, оплаты и прогресс из бота", `
    <div class="mini-metrics">
      <article><span>Клиенты</span><strong>${short.format(sync?.clients ?? 0)}</strong><small>${sync ? "последняя синхронизация" : "после запуска sync"}</small></article>
      <article><span>Оплачено</span><strong>${short.format(paidPayments)}</strong><small>только status=paid</small></article>
      <article><span>Записей</span><strong>${short.format(paymentRecords)}</strong><small>все строки bot_payments</small></article>
      <article><span>Таблицы</span><strong>${sync?.tables?.bot_payments ? "OK" : "—"}</strong><small>бот не трогаем, только читаем</small></article>
    </div>
    <div class="form-actions">
      ${canSync ? `<button class="button" data-sync-bot type="button">Синхронизировать бот</button>` : ""}
      <span class="muted">${sync?.status === "synced" ? "Готово: данные бота обновлены в CRM" : "Owner-only: безопасное чтение users, participants и bot_payments"}</span>
    </div>
    ${sync?.errors?.length ? `<div class="import-note">Ошибки: ${escapeAttribute(sync.errors.map(error => error.error || error).join("; "))}</div>` : ""}
  `);
}

function pwaUserRows() {
  return state.clients
    .filter(client => client.telegramId || String(client.source || "").toLowerCase() === "telegram")
    .map(client => {
      const progress = clientProgress(client);
      const lastActivity = String(client.lastActivity || client.createdAt || "").trim();
      const timestamp = Date.parse(lastActivity);
      const activityAge = Number.isFinite(timestamp)
        ? Math.max(0, Math.floor((Date.now() - timestamp) / 86400000))
        : null;
      return { client, progress, lastActivity, activityAge };
    })
    .sort((left, right) => (left.activityAge ?? 9999) - (right.activityAge ?? 9999));
}

function pwaActivityLabel(row) {
  if (!row.lastActivity) return "активность не записана";
  const timestamp = Date.parse(row.lastActivity);
  if (!Number.isFinite(timestamp)) return "активность есть, дата не распознана";
  return new Date(timestamp).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function pwaUsersPanel() {
  const rows = pwaUserRows();
  const activeSevenDays = rows.filter(row => row.activityAge !== null && row.activityAge <= 7).length;
  const withProgress = rows.filter(row => row.progress > 0).length;
  const withoutProgress = rows.filter(row => row.progress <= 0).length;
  const visibleRows = rows.slice(0, 8);
  return panel("Пользователи приложения", "Кто пришёл из Telegram и что происходит с обучением", `
    <div class="mini-metrics">
      <article><span>Всего пользователей</span><strong>${short.format(rows.length)}</strong><small>связаны с CRM</small></article>
      <article><span>Активны за 7 дней</span><strong>${short.format(activeSevenDays)}</strong><small>по доступной активности</small></article>
      <article><span>Есть прогресс</span><strong>${short.format(withProgress)}</strong><small>прошли хотя бы шаг</small></article>
      <article><span>Без прогресса</span><strong>${short.format(withoutProgress)}</strong><small>нужен первый контакт</small></article>
    </div>
    <div class="form-actions">
      ${state.role === "owner" ? `<button class="button button-secondary" data-pwa-sync type="button">Обновить пользователей</button>` : ""}
      <span class="muted">Источник: синхронизированные users/participants бота. Открытие PWA считается подтверждённым только при наличии события активности.</span>
    </div>
    <div class="activity-list pwa-users-list">
      ${visibleRows.map(row => `
        <button class="activity-row action-row" data-client="${escapeAttribute(row.client.id)}" type="button">
          <strong>${escapeAttribute(row.client.name || "Без имени")}</strong>
          <span>${escapeAttribute(`${row.client.level || "Без уровня"} · шаг ${clientGlobalStep(row.client)} · ${row.progress}%`)}</span>
          <small>${escapeAttribute(`${pwaActivityLabel(row)} · ${row.client.status || "статус не указан"}`)}</small>
        </button>
      `).join("") || `<div class="empty-state"><strong>Пользователи ещё не синхронизированы</strong><span>Запустите обновление данных из Telegram-бота.</span></div>`}
    </div>
    ${rows.length > visibleRows.length ? `<small class="muted">Показаны 8 последних по активности · остальных откройте через раздел Клиенты.</small>` : ""}
  `);
}

function notificationOutboxRows(items) {
  if (!items.length) {
    return `<div class="empty-state"><strong>Пока пусто</strong><span>Критичные уведомления появятся после просрочек, задач или кассовых сигналов.</span></div>`;
  }
  const deliveryRows = notificationDeliveryTaskRows(items);
  return `<div class="activity-list">
    <div class="activity-row workload-row ${deliveryRows.length ? "warning" : ""}">
      <strong>Telegram delivery tasks</strong>
      <span>${escapeAttribute(notificationDeliveryTaskSummary(deliveryRows))}</span>
      <small>Owner task создаётся только для failed или pending старше 24 часов; payload, body, token и contacts не копируются.</small>
      ${notificationDeliveryTaskStatusLine()}
      <button class="button button-secondary" data-create-notification-delivery-tasks type="button">Создать delivery task</button>
    </div>
    ${items.map(item => `
    <div class="activity-row">
      <strong>${escapeAttribute(item.title || "Telegram")}</strong>
      <span><i class="chip ${notificationStatusClass(item.status)}">${notificationStatusLabel(item.status)}</i></span>
      <small>${escapeAttribute(item.targetName || "Команда")} · ${escapeAttribute(item.updatedAt || item.createdAt || "")}</small>
    </div>
  `).join("")}</div>`;
}

function notificationDeliveryTaskKey(item = {}) {
  return `notification-delivery-${item.id || item.alertId || item.recordId || "unknown"}`;
}

function notificationDeliveryTaskRows(items = []) {
  const now = Date.now();
  return items
    .map(item => {
      const status = String(item.status || "pending").toLowerCase();
      const updatedAt = item.updatedAt || item.createdAt || "";
      const updatedMs = Date.parse(updatedAt);
      const ageHours = Number.isFinite(updatedMs)
        ? Math.max((now - updatedMs) / 36e5, 0)
        : 0;
      const stalePending = status === "pending" && ageHours >= 24;
      if (status !== "failed" && !stalePending) return null;
      const autoKey = notificationDeliveryTaskKey(item);
      const existing = state.tasks.find(task => task.status !== "done" && String(task.autoKey || "") === autoKey);
      const risk = status === "failed" ? "failed_delivery" : "stale_pending";
      return {
        item,
        autoKey,
        existing,
        risk,
        title: status === "failed" ? "Разобрать failed Telegram delivery" : "Проверить stale Telegram pending",
        assignee: item.targetName || item.targetRole || "Интеграции",
        priority: status === "failed" ? "high" : "normal",
        ownerAction: status === "failed"
          ? "Проверить bridge/provider ошибку без вывода токенов и повторить отправку после исправления"
          : "Проверить, почему bot bridge не забрал pending уведомление старше 24 часов",
        proof: "notification_outbox status/attempts обновлены после bridge smoke",
      };
    })
    .filter(Boolean);
}

function notificationDeliveryTaskSummary(rows = state.notificationDeliveryTaskStatus || notificationDeliveryTaskRows((state.integrationInbox?.notifications || {}).items || [])) {
  const created = rows.filter(row => row.created).length;
  const skipped = rows.filter(row => row.skipped || row.existing).length;
  return `${created} создано · ${skipped} уже были · ${rows.length} delivery gaps`;
}

function notificationDeliveryTaskStatusLine() {
  if (!state.notificationDeliveryTaskStatus) return "";
  return `<small class="task-result muted">Последние delivery tasks: ${escapeAttribute(notificationDeliveryTaskSummary(state.notificationDeliveryTaskStatus))}</small>`;
}

function notificationStatusClass(status) {
  return {
    pending: "warning",
    sent: "done",
    failed: "danger",
    cancelled: "done",
  }[status] || "warning";
}

function notificationStatusLabel(status) {
  return {
    pending: "Ждёт",
    sent: "Отправлено",
    failed: "Ошибка",
    cancelled: "Отменено",
  }[status] || status || "—";
}

function integrationStatusLabel(status) {
  return {
    working: "Работает",
    partial: "Частично",
    waiting: "Ожидает",
  }[status] || status;
}

function integrationBars(items) {
  const rows = Object.entries(items).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(([, value]) => value), 1);
  if (!rows.length) return `<div class="empty-state"><strong>Пока пусто</strong><span>События появятся после подключения сайта или API.</span></div>`;
  return `<div class="bars">${rows.map(([name, value]) => `
    <div class="bar-row"><strong>${escapeAttribute(name)}</strong><span>${short.format(value)}</span><i style="--pct:${Math.max(8, value / max * 100)}%"></i></div>
  `).join("")}</div>`;
}

function bindScreenEvents() {
  qsa("[data-referral]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    openReferral(Number(item.dataset.referral));
  }));
  qsa("[data-finance-tab]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.financeTab = item.dataset.financeTab;
    render();
  }));
  qsa("[data-finance-reserve-check]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    checkFinanceReserve(Number(item.dataset.financeReserveCheck || 100000));
  }));
  qsa("[data-copy-finance-payment-control]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyFinancePaymentControl();
  }));
  qsa("[data-create-finance-payment-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createFinancePaymentTasks();
  }));
  qsa("[data-copy-finance-money-focus]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyFinanceMoneyFocus();
  }));
  qsa("[data-copy-finance-reconciliation]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyFinanceReconciliation();
  }));
  qsa("[data-copy-referral-payout-owner]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReferralPayoutOwner();
  }));
  qsa("[data-create-referral-payout-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createReferralPayoutTasks();
  }));
  qsa("[data-copy-influence-leaders]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyInfluenceLeaders();
  }));
  qsa("[data-create-influence-leader-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createInfluenceLeaderTasks();
  }));
  qsa("[data-copy-ai-sales-writer]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyAiSalesWriter();
  }));
  qsa("[data-copy-ai-sales-message]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyAiSalesMessage(item.dataset.copyAiSalesMessage);
  }));
  qsa("[data-queue-ai-sales-telegram]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    queueAiSalesTelegram(item.dataset.queueAiSalesTelegram);
  }));
  qsa("[data-create-sales-next-step-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createSalesPipelineTasks();
  }));
  qsa("[data-copy-team-review]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyTeamReview();
  }));
  qsa("[data-create-team-learning-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createTeamLearningRecoveryTasks();
  }));
  qsa("[data-copy-team-role-load]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyTeamRoleLoad();
  }));
  qsa("[data-copy-client-follow-up]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyClientFollowUp();
  }));
  qsa("[data-create-client-next-touch]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createClientNextTouchTasks();
  }));
  qsa("[data-copy-owner-cockpit-launch]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyOwnerCockpitLaunch();
  }));
  qsa("[data-copy-jarvas-follow-up]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyJarvasFollowUp();
  }));
  qsa("[data-create-jarvas-follow-up-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createJarvasFollowUpTasks();
  }));
  qs("[data-sync-bot]")?.addEventListener("click", syncBotRecords);
  qsa("[data-pwa-sync]").forEach(item => item.addEventListener("click", syncBotRecords));
  qsa("[data-client]").forEach(item => item.addEventListener("click", event => {
    if (item.classList.contains("ai-action-btn")) return;
    if (event.target.closest("[data-open-invoice]")) return;
    if (event.target.closest("[data-sync-payment]")) return;
    if (event.target.closest("[data-task-status]")) return;
    if (event.target.closest("[data-task-result]")) return;
    if (event.target.closest("[data-task-owner-suggest]")) return;
    if (event.target.closest("[data-task-due-suggest]")) return;
    if (event.target.closest("[data-task-client-suggest]")) return;
    if (event.target.closest("[data-owner-today-proof-close]")) return;
    if (event.target.closest("[data-owner-today-task-focus]")) return;
    if (event.target.closest("[data-queue-ai-sales-telegram]")) return;
    if (event.target.closest("[data-personal-telegram]")) return;
    const id = Number(item.dataset.client);
    if (id) openClient(id);
  }));
  qsa("[data-client-funnel-more]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    openClientFunnelMore(item.dataset.clientFunnelMore || "");
  }));
  qsa("[data-open-invoice]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    openInvoiceForm(Number(item.dataset.openInvoice));
  }));
  qsa("[data-sync-payment]").forEach(item => {
    if (item.closest("#recordDrawer")) return;
    item.addEventListener("click", event => {
    event.stopPropagation();
    syncYookassaPayment(Number(item.dataset.syncPayment), item.dataset.invoice || "");
    });
  });
  qsa("[data-ai-action]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    handleAiAction(item.dataset.aiAction, Number(item.dataset.client || 0));
  }));
  qsa("[data-copy-auto-task-critical]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyAutoTaskCritical();
  }));
  qsa("[data-create-auto-task-critical]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createAutoTaskCriticalBatch();
  }));
  qsa("[data-auto-task]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createAutoTask(item.dataset.autoTask);
  }));
  qsa("[data-task-status]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    updateTaskStatus(item.dataset.taskId, item.dataset.taskStatus);
  }));
  qsa("[data-task-result]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    updateTaskResult(item.dataset.taskResult);
  }));
  qsa("[data-task-owner-suggest]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    updateTaskAssignee(item.dataset.taskOwnerSuggest, item.dataset.taskOwner);
  }));
  qsa("[data-task-due-suggest]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    updateTaskDue(item.dataset.taskDueSuggest, item.dataset.taskDueAt, item.dataset.taskDueLabel);
  }));
  qsa("[data-task-client-suggest]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    updateTaskClient(item.dataset.taskClientSuggest, item.dataset.taskClientId, item.dataset.taskClientName);
  }));
  qsa("[data-owner-today-proof-close]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    closeOwnerTodayTaskWithProof(item.dataset.ownerTodayProofClose);
  }));
  qsa("[data-owner-today-task-focus]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    focusOwnerTodayTasks();
  }));
  qsa("[data-copy-report-owner-weekly-summary]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerWeeklySummary();
  }));
  qsa("[data-copy-report-owner-risk-digest]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerRiskDigest();
  }));
  qsa("[data-copy-report-owner-today-action]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerTodayAction();
  }));
  qsa("[data-copy-report-owner-digest]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerDigest();
  }));
  qsa("[data-create-report-owner-today-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createReportOwnerTodayTasks();
  }));
  qsa("[data-copy-report-owner-weekly-review]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerWeeklyReview();
  }));
  qsa("[data-copy-report-owner-follow-up]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerFollowUp();
  }));
  qsa("[data-copy-report-owner-weekly-pulse]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerWeeklyPulse();
  }));
  qsa("[data-copy-report-owner-qa-baseline]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerQaBaseline();
  }));
  qsa("[data-copy-report-owner-qa-coverage]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerQaCoverage();
  }));
  qsa("[data-copy-report-owner-qa-plan]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerQaPlan();
  }));
  qsa("[data-copy-report-owner-qa-closure]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerQaClosure();
  }));
  qsa("[data-copy-report-owner-qa-debt]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerQaDebt();
  }));
  qsa("[data-copy-report-audit-freshness]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportAuditFreshness();
  }));
  qsa("[data-copy-report-owner-proof-board]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerProofBoard();
  }));
  qsa("[data-copy-report-owner-review-packet]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerReviewPacket();
  }));
  qsa("[data-copy-report-owner-review-minutes]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerReviewMinutes();
  }));
  qsa("[data-copy-access-review]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyAccessReview();
  }));
  qsa("[data-copy-access-handoff]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyAccessHandoff();
  }));
  qsa("[data-create-access-handoff-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createAccessHandoffTasks();
  }));
  qsa("[data-copy-report-integration-qa]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyReportIntegrationQa();
  }));
  qsa("[data-copy-owner-daily-pulse]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyOwnerDailyPulse();
  }));
  qsa("[data-copy-owner-daily-pulse-qa]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyOwnerDailyPulseQa();
  }));
  qsa("[data-copy-owner-daily-pulse-evidence]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyOwnerDailyPulseEvidence();
  }));
  qsa("[data-copy-integration-qa]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationQa();
  }));
  qsa("[data-copy-integration-smoke]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationQaSmoke();
  }));
  qsa("[data-copy-integration-boundary]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationBoundary();
  }));
  qsa("[data-copy-integration-connectors]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationConnectors();
  }));
  qsa("[data-copy-integration-regression-guard]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationRegressionGuard();
  }));
  qsa("[data-create-notification-delivery-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createNotificationDeliveryTasks();
  }));
  qsa("[data-task-filter]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.taskFilter = item.dataset.taskFilter || "all";
    render();
    requestAnimationFrame(() => qs("#taskQueue")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }));
  qsa("[data-task-due-filter]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.taskDueFilter = item.dataset.taskDueFilter || "all";
    render();
    requestAnimationFrame(() => qs("#taskQueue")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }));
  qsa("[data-reset-task-filters]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.taskFilter = "all";
    state.taskDueFilter = "all";
    state.taskAssigneeFilter = "all";
    state.taskHandoffFocus = "";
    state.query = "";
    qs("#globalSearch").value = "";
    render();
    requestAnimationFrame(() => qs("#taskQueue")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }));
  qs("[data-task-assignee-filter]")?.addEventListener("change", event => {
    state.taskAssigneeFilter = event.target.value || "all";
    state.taskHandoffFocus = "";
    render();
    requestAnimationFrame(() => qs("#taskQueue")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  });
  qsa("[data-task-assignee-focus]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.taskAssigneeFilter = item.dataset.taskAssigneeFocus || "all";
    state.taskFilter = item.dataset.taskHygieneFocus === "true" ? "hygiene" : "all";
    state.taskDueFilter = "all";
    state.taskHandoffFocus = "";
    render();
    requestAnimationFrame(() => qs("#taskQueue")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }));
  qsa("[data-task-handoff-focus]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.taskHandoffFocus = item.dataset.taskHandoffFocus || "";
    state.taskAssigneeFilter = "all";
    state.taskFilter = "hygiene";
    state.taskDueFilter = "all";
    render();
    requestAnimationFrame(() => qs("#taskQueue")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }));
  qs("[data-copy-day-plan]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskDayPlan();
  });
  qs("[data-copy-week-plan]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskWeekPlan();
  });
  qs("[data-copy-hygiene-review]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskHygieneReview();
  });
  qs("[data-copy-hygiene-summary]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskHygieneSummary();
  });
  qs("[data-copy-hygiene-handoff]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskHygieneHandoff();
  });
  qs("[data-copy-task-qa-checklist]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskQaChecklist();
  });
  qs("[data-copy-task-qa-report]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskQaReport();
  });
  qs("[data-copy-task-responsibility]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyTaskResponsibility();
  });
  qs("[data-copy-report-task-responsibility]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportTaskResponsibility();
  });
  qs("[data-copy-report-task-movement]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportTaskMovement();
  });
  qs("[data-copy-report-weekly-execution]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportWeeklyExecution();
  });
  qs("[data-copy-report-task-trend]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportTaskTrend();
  });
  qs("[data-copy-report-owner-action-plan]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerActionPlan();
  });
  qs("[data-copy-report-owner-commitments]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportOwnerCommitments();
  });
  qs("[data-copy-report-integration-qa]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyReportIntegrationQa();
  });
  qs("[data-copy-integration-boundary]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationBoundary();
  });
  qs("[data-copy-integration-connectors]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationConnectors();
  });
  qs("[data-copy-integration-regression-guard]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyIntegrationRegressionGuard();
  });
  qsa("[data-jarvas-followup-filter]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    state.jarvasFollowUpFilter = item.dataset.jarvasFollowupFilter || "all";
    render();
  }));
  qs("[data-jarvas-source-filter]")?.addEventListener("change", event => {
    state.jarvasSourceFilter = event.target.value || "all";
    render();
  });
  qsa("[data-resolve-alert]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    resolveAlert(item.dataset.resolveAlert);
  }));
  qs("[data-copy-alert-sla-handoff]")?.addEventListener("click", event => {
    event.stopPropagation();
    copyAlertSlaHandoff();
  });
  qsa("[data-alert-filter]").forEach(item => item.addEventListener("change", () => {
    const filter = item.dataset.alertFilter;
    if (filter === "status") state.alertStatus = item.value;
    if (filter === "severity") state.alertSeverity = item.value;
    if (filter === "category") state.alertCategory = item.value;
    render();
  }));
  qsa("#utmBuilder select, #utmBuilder input").forEach(item => {
    item.addEventListener("change", updateUtmBuilder);
    item.addEventListener("input", updateUtmBuilder);
  });
  qs("#copyUtmLink")?.addEventListener("click", async () => {
    updateUtmBuilder();
    const input = qs("#utmResult");
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      document.execCommand("copy");
    }
    qs("#todayFocus").textContent = "UTM-ссылка скопирована";
  });
  qsa("[data-copy-marketing-action-owner]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyMarketingActionOwner();
  }));
  qsa("[data-create-marketing-action-tasks]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    createMarketingActionTasks();
  }));
  qsa("[data-copy-marketing-launch-owner]").forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    copyMarketingLaunchOwner();
  }));
  qs("#addClientBtn")?.addEventListener("click", () => openClientForm());
  qs("#importClientsBtn")?.addEventListener("click", () => qs("#clientCsvInput")?.click());
  qs("#clientCsvInput")?.addEventListener("change", importClientsCsv);
  qsa("[data-client-sort]").forEach(button => button.addEventListener("click", () => {
    const key = button.dataset.clientSort;
    if (state.clientSortKey === key) {
      state.clientSortDirection = state.clientSortDirection === "asc" ? "desc" : "asc";
    } else {
      state.clientSortKey = key;
      state.clientSortDirection = clientSortDefaultDirection(key);
    }
    render();
  }));
  qs("#programFilter")?.addEventListener("change", event => {
    state.clientProgramFilter = event.target.value;
    renderClientsAndKeepTableVisible();
  });
  qs("#statusFilter")?.addEventListener("change", event => {
    state.clientStatusFilter = event.target.value;
    renderClientsAndKeepTableVisible();
  });
  qs("#sourceFilter")?.addEventListener("change", event => {
    state.clientSourceFilter = event.target.value;
    renderClientsAndKeepTableVisible();
  });
  qs("#resetFilters")?.addEventListener("click", () => {
    state.query = "";
    state.clientProgramFilter = "";
    state.clientStatusFilter = "";
    state.clientSourceFilter = "";
    qs("#globalSearch").value = "";
    renderClientsAndKeepTableVisible();
  });
  qs("#addUserBtn")?.addEventListener("click", () => openUserForm());
  qsa("[data-edit-user]").forEach(button => button.addEventListener("click", () => openUserForm(button.dataset.editUser)));
  qsa("[data-reset-user]").forEach(button => button.addEventListener("click", () => createResetLink(button.dataset.resetUser)));
  qsa("[data-toggle-user]").forEach(button => button.addEventListener("click", () => toggleUser(button.dataset.toggleUser)));
}

async function syncBotRecords(event) {
  const button = event?.currentTarget;
  if (button) {
    button.disabled = true;
    button.textContent = "Синхронизирую...";
  }
  try {
    const result = await apiRequest("/admin/sync/bot", {
      method: "POST",
      body: JSON.stringify({}),
    });
    state.lastBotSync = result;
    await refreshFromApi();
    state.lastBotSync = result;
    qs("#todayFocus").textContent = `Бот синхронизирован: ${result.clients || 0} клиентов, ${result.paidPayments ?? result.payments ?? 0} оплачено, ${result.paymentRecords ?? result.payments ?? 0} записей платежей`;
    render();
  } catch (error) {
    qs("#todayFocus").textContent = error.status === 403
      ? "Синхронизация бота доступна только собственнику"
      : "Не удалось синхронизировать бот";
    if (button) {
      button.disabled = false;
      button.textContent = "Синхронизировать бот";
    }
  }
}

async function resolveAlert(alertId) {
  try {
    await apiRequest(`/alerts/${alertId}/resolve`, {
      method: "POST",
      body: JSON.stringify({ resolution: "Закрыто из центра уведомлений" }),
    });
    await refreshFromApi();
    qs("#todayFocus").textContent = "Уведомление закрыто";
  } catch (error) {
    qs("#todayFocus").textContent = error.status === 404
      ? "Уведомление уже закрыто или недоступно"
      : "Не удалось закрыть уведомление";
  }
}

async function checkFinanceReserve(reserveFloor) {
  try {
    const result = await apiRequest("/finance/check", {
      method: "POST",
      body: JSON.stringify({ reserveFloor }),
    });
    state.financeReserveCheck = result;
    await refreshFromApi();
    state.financeReserveCheck = result;
    qs("#todayFocus").textContent = result.alert?.status === "open"
      ? "Кассовый риск открыт"
      : "Кассовый резерв в норме";
    if (result.alert?.status === "open") {
      location.hash = "#alerts";
    } else {
      render();
    }
  } catch (error) {
    qs("#todayFocus").textContent = error.status === 403
      ? "Недостаточно прав для проверки кассы"
      : "Не удалось проверить кассовый резерв";
  }
}

function openUserForm(userId = "") {
  const user = state.users.find(item => item.id === userId) || {};
  const editing = Boolean(user.id);
  qs("#drawerKicker").textContent = editing ? "Управление доступом" : "Новый сотрудник";
  qs("#drawerTitle").textContent = editing ? user.name : "Добавить сотрудника";
  qs("#drawerBody").innerHTML = `
    <form class="client-form" id="userForm">
      <div class="form-grid">
        ${clientFormField("Имя сотрудника *", "name", user.name, "text", "required")}
        ${clientFormField("Логин *", "login", user.login, "text", editing ? "disabled" : "required")}
        <label>Роль
          <select name="role">
            ${["owner", "curator", "sales", "methodologist"].map(value => `<option value="${value}" ${user.role === value ? "selected" : ""}>${roleLabel(value)}</option>`).join("")}
          </select>
        </label>
        ${clientFormField(editing ? "Новый пароль" : "Пароль", "password", "", "password", editing ? "minlength='10' placeholder='Оставь пустым, чтобы не менять'" : "minlength='10' placeholder='Можно оставить пустым для приглашения'")}
        ${editing ? "" : `<label class="checkbox-field"><input name="invite" type="checkbox" checked><span>Создать одноразовую ссылку-приглашение</span></label>`}
        ${editing ? `<label class="checkbox-field"><input name="active" type="checkbox" ${user.active ? "checked" : ""}><span>Доступ активен</span></label>` : ""}
      </div>
      <div class="import-note">Минимум 10 символов. При приглашении сотрудник сам задаёт пароль по одноразовой ссылке. При смене пароля или блокировке все активные сессии сотрудника завершатся.</div>
      <div class="form-actions">
        <button class="button button-secondary" id="cancelUserForm" type="button">Отмена</button>
        <button class="button" type="submit">${editing ? "Сохранить доступ" : "Создать аккаунт"}</button>
      </div>
    </form>
  `;
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  qs("#cancelUserForm").addEventListener("click", () => qs("#recordDrawer").close());
  qs("#userForm").addEventListener("submit", event => saveUserForm(event, user.id));
}

async function saveUserForm(event, userId = "") {
  event.preventDefault();
  const button = event.currentTarget.querySelector('[type="submit"]');
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  if (userId) values.active = event.currentTarget.elements.active.checked;
  if (!userId) values.invite = Boolean(values.invite);
  if (!values.password) delete values.password;
  button.disabled = true;
  button.textContent = "Сохраняю...";
  try {
    const response = await apiRequest(userId ? `/users/${userId}` : "/users", {
      method: userId ? "PATCH" : "POST",
      body: JSON.stringify(values),
    });
    await refreshFromApi();
    if (response.invitation?.url) {
      showAccessLink("Приглашение создано", response.invitation.url, response.invitation.expiresAt);
      qs("#todayFocus").textContent = "Приглашение сотрудника создано";
    } else {
      qs("#recordDrawer").close();
      qs("#todayFocus").textContent = userId ? "Доступ сотрудника обновлён" : "Сотрудник добавлен";
    }
  } catch (error) {
    button.disabled = false;
    button.textContent = "Повторить";
    const messages = {
      login_already_exists: "Такой логин уже используется.",
      password_too_short: "Пароль должен содержать минимум 10 символов.",
      cannot_disable_current_user: "Нельзя отключить собственный активный аккаунт.",
    };
    qs("#todayFocus").textContent = messages[error.payload?.error] || "Не удалось сохранить доступ";
  }
}

async function createResetLink(userId) {
  const user = state.users.find(item => item.id === userId);
  if (!user) return;
  try {
    const response = await apiRequest(`/users/${userId}/reset-link`, {
      method: "POST",
      body: "{}",
    });
    showAccessLink(`Сброс пароля · ${user.name}`, response.url, response.expiresAt);
    qs("#todayFocus").textContent = "Ссылка сброса пароля создана";
  } catch (error) {
    qs("#todayFocus").textContent = "Не удалось создать ссылку сброса";
  }
}

function showAccessLink(title, url, expiresAt) {
  qs("#drawerKicker").textContent = "Доступ сотрудника";
  qs("#drawerTitle").textContent = title;
  qs("#drawerBody").innerHTML = `
    <section class="panel access-link-panel">
      <div class="section-title"><div><h2>Одноразовая ссылка</h2><p>Действует до ${escapeAttribute(String(expiresAt || ""))}</p></div></div>
      <div class="copy-field">
        <input id="accessLinkInput" readonly value="${escapeAttribute(url)}">
        <button class="button" id="copyAccessLink" type="button">Скопировать</button>
      </div>
      <div class="import-note">Отправь ссылку сотруднику в защищённом канале. После установки пароля ссылка станет недействительной.</div>
    </section>
  `;
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  qs("#copyAccessLink").addEventListener("click", async () => {
    const input = qs("#accessLinkInput");
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      document.execCommand("copy");
    }
    qs("#todayFocus").textContent = "Ссылка скопирована";
  });
}

async function toggleUser(userId) {
  const user = state.users.find(item => item.id === userId);
  if (!user) return;
  try {
    await apiRequest(`/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ active: !user.active }),
    });
    await refreshFromApi();
    qs("#todayFocus").textContent = user.active ? "Доступ заблокирован" : "Доступ восстановлен";
  } catch (error) {
    qs("#todayFocus").textContent = "Не удалось изменить доступ";
  }
}

function openReferral(id) {
  const client = state.clients.find(item => item.id === id);
  if (!client) return;
  qs("#drawerKicker").textContent = `Реферальный код · ${client.referralCode}`;
  qs("#drawerTitle").textContent = `Рефералка ${client.name}`;
  qs("#drawerBody").innerHTML = referralDetail(client);
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  bindDrawerEvents();
}

async function handleAiAction(action, clientId = 0) {
  if (api.online) {
    try {
      const result = await apiRequest("/ai/recommendation", {
        method: "POST",
        body: JSON.stringify({
          action,
          clientId,
          screen: state.route,
          create: true,
        }),
      });
      await refreshFromApi();
      qs("#todayFocus").textContent = result.task?.title || "AI создал задачу";
      if (qs("#recordDrawer").open && result.task?.clientId) openClient(Number(result.task.clientId));
      return;
    } catch (error) {
      console.warn("Server AI action failed, using local fallback", error);
    }
  }
  const client = state.clients.find(item => item.id === clientId) || state.clients.find(item => item.status === "Ожидает") || state.clients[0];
  const actionMap = {
    freeze_budget: ["Зафиксировать лимит бюджета", "CFO", "Проверить расходы и запретить внеплановые оплаты"],
    audit_marketing: ["Сверить маркетинг с оплатами", "CMO", "Собрать канал, UTM, заявки, оплаты и ROMI"],
    collect_debt: ["Дожать ожидающие оплаты", "Продажи", "Написать клиентам со стадией ожидания оплаты"],
    message_client: ["Отправить мягкое сообщение", client.curator, `Подготовить текст для ${client.name}`],
    scale_channel: ["Проверить масштабирование канала", "CMO", "Запустить тест с отдельной UTM-ссылкой"],
    pause_channel: ["Проверить слабый канал", "CMO", "Поставить паузу или новый оффер"],
    connect_events: ["Подключить события аналитики", "Операции", "view/click/lead/checkout/paid/progress"],
    daily_focus: ["Фокус дня собственника", "Рашид", "Начать с денег, рисков и задач"],
    clean_tasks: ["Проверить задачи без результата", "COO", "У каждой задачи должен быть клиент, срок и сумма/результат"],
    client_followup: ["Вернуть клиента в движение", client.curator, `Связаться с ${client.name} и поставить следующий шаг`],
    referral_followup: ["Активировать реферальную ссылку", "Продажи", `Показать ${client.name} личный вклад, ссылку и механику садаки`],
    alert_action: ["Закрыть уведомление", activeRole().user, `Отработать ситуацию по ${client.name}`],
  };
  const [title, assignee, detail] = actionMap[action] || ["AI действие", activeRole().user, "Создано из рекомендации"];
  const task = {
    id: `task-ai-${Date.now()}`,
    title,
    clientId: client.id,
    client: client.name,
    assignee,
    priority: action.includes("freeze") || action.includes("debt") || action.includes("alert") ? "high" : "normal",
    status: "todo",
    due: "Сегодня",
    source: "ai",
    aiActionType: action,
    aiSourceScreen: state.route,
    followUpStatus: "no_result",
  };
  const alert = {
    id: `alert-ai-${Date.now()}`,
    type: "AI создал действие",
    severity: task.priority === "high" ? "warning" : "done",
    owner: assignee,
    clientId: client.id,
    text: `${title} · ${client.name}`,
    action: detail,
    aiActionType: action,
    aiSourceScreen: state.route,
  };
  const audit = {
    id: `audit-ai-${Date.now()}`,
    at: new Date().toISOString(),
    actor: activeRole().user,
    action: title,
    detail,
    clientId: client.id,
    screen: state.route,
    aiActionType: action,
    aiSourceScreen: state.route,
  };
  state.tasks.unshift(task);
  state.alerts.unshift(alert);
  state.audit.unshift(audit);
  persistAction(task, alert, audit);
  qs("#todayFocus").textContent = "AI создал задачу";
  renderNav();
  if (qs("#recordDrawer").open) openClient(client.id);
  else render();
}

function openClient(id) {
  const client = state.clients.find(item => item.id === id);
  if (!client) return;
  const lead = state.leads.find(item => item.clientId === client.id);
  const paymentRows = state.payments.filter(item => item.clientId === client.id);
  const progress = state.progress.find(item => item.clientId === client.id);
  const taskRows = state.tasks.filter(item => item.clientId === client.id);
  const handoff = clientHandoffRow(client, lead, paymentRows, progress, taskRows);
  qs("#drawerKicker").textContent = `${cleanProgramName(client.program)} · уровень ${client.level} · шаг ${clientGlobalStep(client)}`;
  qs("#drawerTitle").textContent = client.name;
  qs("#drawerBody").innerHTML = `
    <section class="detail-grid">
      <article><span>Оплата</span><strong>${money.format(client.paid)}</strong></article>
      <article><span>Прогресс</span><strong>${clientProgress(client)}%</strong></article>
      <article><span>Статус</span><strong>${client.status}</strong></article>
      <article><span>Источник</span><strong>${client.source}</strong></article>
      <article><span>Куратор</span><strong>${client.curator}</strong></article>
      <article><span>Шаг</span><strong>${clientGlobalStep(client)}</strong></article>
    </section>
    ${panel("Карточка 360", "Источник, путь, оплата и обучение", client360(client, lead, paymentRows, progress, taskRows))}
    ${clientAccountPanel(client, progress)}
    ${clientHandoffPanel(handoff)}
    ${paymentActionPanel(client, paymentRows)}
    ${panel("Рефералка и вклад", "Кто пришёл через клиента и какой баракат получился", referralMiniPanel(client))}
    ${clientAiPanel(client)}
    ${panel("Следующее действие", "Что должна сделать команда", `<p>${client.nextAction}. Проверить задания: ${client.tasksDone}, Коран: ${client.quranPages} стр., благие дела: ${client.deeds}.</p>`)}
    ${clientContactsPanel(client)}
    <button class="button button-secondary" data-edit-client="${client.id}" type="button">Редактировать клиента</button>
  `;
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  bindDrawerEvents();
}

const TRACKER_TASK_NAMES = {"А:1:I:0": "🕐 Практика дня: Один раз в день делай трёхсекундную паузу перед делом и спроси себя: «Ради чего я это делаю?» Просто замечай ответ — без оценок.", "А:1:I:1": "📿 Маленький зикр: Перед едой произнеси «Бисмиллях» — осознанно, не на автомате. Вспомни в этот миг, что эта еда — дар.", "А:1:I:2": "📖 Коран: Послушай Суру Аль-Фатиха (Сура 1) один раз — спокойно, вдумчиво.", "А:1:I:3": "🌙 Вечером: Перед сном задай себе один вопрос: «Что хорошего я сегодня сделал?»", "А:1:II:0": "🕐 Инструмент «3 секунды»: Делай паузу с ниятом перед каждым переключением дел. Цель — хотя бы 10 раз за день.", "А:1:II:1": "🌅 Утренний ният: Утром, до того как взять телефон, скажи: «О Аллах, я посвящаю этот день Тебе. Помоги мне прожить его хорошо и искренне».", "А:1:II:2": "📖 Коран: Читай каждое утро Суру Аль-Фатиха (1) — спокойно, понимая смысл.", "А:1:II:3": "📝 Дневник нията: Каждое утро записывай 3 главных дела дня и рядом — короткий ният к каждому: ради чего ты это делаешь.", "А:1:III:0": "🤫 Тайное дело: Соверши одно значимое доброе дело так, чтобы об этом не узнал никто, кроме Аллаха.", "А:1:III:1": "✨ Ният аль-ихляс: Старайся весь день держать намерение искренности — перед делами тихо обновляй: «Только ради Аллаха».", "А:1:III:2": "📖 Углублённо: Прочитай толкование хадиса о намерениях в книге Ибн Раджаба аль-Ханбали «Джами' аль-'улюм ва-ль-хикам».", "А:1:III:3": "🤝 Передай дальше: Объясни смысл нията одному близкому человеку — простыми словами, на примерах из жизни.", "А:2:I:0": "⏰ Тихое утро: Встань на 10 минут раньше обычного. Не включай телефон. Просто посиди в тишине — почувствуй утро без спешки.", "А:2:I:1": "🌤 Первое слово дня: Пусть первым словом после пробуждения будет «Альхамдулиллях» (Хвала Аллаху). Семь дней подряд.", "А:2:I:2": "🤲 Дуа пробуждения: Произнеси хотя бы раз: «Альхамдулилляхи-ллязи ахьяна ба'да ма аматана ва иляйхи-н-нушур».", "А:2:I:3": "📖 Коран: Послушай или прочитай Суру Аль-Фатиха (1) сразу после пробуждения — один раз, спокойно.", "А:2:II:0": "📵 Утро без телефона: Первые 20 минут после пробуждения — без телефона. Только тишина, вода, спокойствие. Семь дней подряд.", "А:2:II:1": "⚓ Утренний якорь: Выбери одно утреннее действие и делай его каждое утро.", "А:2:II:2": "📖 Коран: Прочитай и осмысли Суру Аль-Исра, аят 78 (17:78) — о рассвете.", "А:2:II:3": "📝 Дневник утра: Каждый вечер коротко отмечай: совершил ли утренний якорь? Что изменилось в настроении дня?", "А:2:III:0": "🌙 Тахаджуд: Попробуй один раз за неделю встать за час до Фаджра, совершить два неспешных ракаата и сделать дуа своими словами.", "А:2:III:1": "📖 Углублённо: Изучи толкование Суры Аль-Исра, аят 78 (17:78) — о значении рассветного времени.", "А:2:III:2": "🤝 Передай дальше: Расскажи одному человеку простыми словами, почему утро задаёт тон всему дню.", "А:2:III:3": "📓 Дневник Фаджра: Веди неделю наблюдений: как утро влияет на настроение, продуктивность и состояние сердца.", "А:3:I:0": "🌙 Вечерний разговор: Перед сном хотя бы раз за неделю скажи своими словами: «О Аллах, прости меня. Я хочу быть ближе. Помоги мне».", "А:3:I:1": "📿 Маленький зикр: Произноси «Астагфируллах» 10 раз перед сном — спокойно, не торопясь.", "А:3:I:2": "📖 Коран: Прочитай перевод Суры Аз-Зумар, аят 53 (39:53) — «не отчаивайтесь в милости Аллаха». Перечитай несколько раз.", "А:3:I:3": "✍️ Символический шаг: Напиши на бумаге одну вещь, которую хочешь оставить в прошлом, — и порви этот лист.", "А:3:II:0": "📿 Утренний истигфар: Каждое утро 7 дней — «Астагфируллах» минимум 33 раза, осознанно, как тихий разговор.", "А:3:II:1": "📖 Коран: Прочитай и осмысли Суру Нух, аяты 10–12 (71:10–12) — о связи прощения и баракта в жизни.", "А:3:II:2": "✅ Незакрытое дело: Есть дело, которое ты откладывал из-за стыда или вины? Сделай его на этой неделе.", "А:3:II:3": "📬 Письмо себе: Напиши короткое письмо себе прошлому — себе год или пять лет назад. Что бы ты ему сказал?", "А:3:III:0": "🌙 Вечерняя мухасаба: Каждый вечер 10 минут письменного самоотчёта: где было присутствие, где небрежность, что изменю завтра.", "А:3:III:1": "📖 Углублённо: Изучи три условия принятой таубы и понятие тауба насух (66:8) по книгам учёных.", "А:3:III:2": "🗺 План возвращения: Выбери одну привычку, которую хочешь оставить. Распиши: какой триггер её запускает, чем заменишь, кто поддержит.", "А:3:III:3": "🤝 Передай дальше: Помоги одному человеку почувствовать, что Аллах прощает. Передай аят 39:53 так, чтобы человек ощутил надежду, а не страх.", "А:4:I:0": "🛑 Пауза перед реакцией: Когда почувствуешь раздражение или желание сорваться — остановись. Скажи «АстагфируЛлах» три раза. Сделай вдох-выдох. Только потом отвечай.", "А:4:I:1": "📖 Коран: Прочитай перевод Суры Аль-Инширах (94:1-8) — это сура про облегчение после трудности.", "А:4:I:2": "💬 Фраза недели: Запомни и повторяй себе при трудностях: «Это тоже пройдёт. Следующий шаг».", "А:4:I:3": "🌙 Вечерняя проверка: Перед сном вспомни: был ли сегодня момент, когда ты мог сорваться — но удержался?", "А:4:II:0": "📓 Дневник сабра: Каждый вечер записывай: где я держался? (где проявил терпение?) Где не держался? (где сорвался?)", "А:4:II:1": "⏱ Трудная задача — малыми шагами: Выбери одну задачу, которую откладываешь. Делай её по 15 минут каждый день, 7 дней подряд.", "А:4:II:2": "📖 Коран: Прочитай и осмысли Сура Аль-Бакара, аят 153 (2:153) и Сура Аз-Зумар, аят 10 (39:10).", "А:4:II:3": "🤲 Дуа при трудностях: Выучи и произноси: «Инна лиллахи ва инна иляйхи раджи'ун» — Сура 2, аят 156.", "А:4:III:0": "📚 Углублённое изучение: Изучи три вида сабра по книге Ибн аль-Каййима «'Удда ас-сабирин».", "А:4:III:1": "📖 Коран: Изучи историю Пророка Айюба (мир ему): Сура 21, аяты 83-84 и Сура 38, аяты 41-44.", "А:4:III:2": "✍️ Манифест устойчивости: Напиши свой личный «Манифест устойчивости» — как буду вести себя в трудности, к каким аятам обращусь, кто моя поддержка.", "А:4:III:3": "🤝 Передача силы: Найди человека, которому сейчас тяжело. Будь рядом. Выслушай. Поддержи.", "А:5:I:0": "📿 Зикр-якорь: Выбери один зикр и привяжи к частому действию: «АльхамдулиЛлях» каждый раз, когда пьёшь воду.", "А:5:I:1": "📖 Коран: Прочитай Суру Ар-Ра'д, аят 28 (13:28) — «Поистине, поминанием Аллаха успокаиваются сердца».", "А:5:I:2": "📱 Напоминания: Поставь 3 напоминания на телефоне в течение дня. В каждом просто слово: «Аллах».", "А:5:I:3": "🎧 Прослушивание: Послушай азкары утра или вечера из книги «Хисн аль-Муслим» (Крепость мусульманина).", "А:5:II:0": "📿 Утренние и вечерние азкары: Читай полностью утренние и вечерние азкары из «Хисн аль-Муслим» каждый день, 7 дней подряд.", "А:5:II:1": "🔢 Истигфар × 100: «АстагфируЛлах» × 100 раз в день. Можешь разбить на части (утром 50, вечером 50).", "А:5:II:2": "📖 Коран: Читай и осмысливай Суру Аль-Каф, аят 16 (50:16) — о близости Аллаха к человеку.", "А:5:II:3": "📚 Изучение: Выучи азкары для 3 ситуаций из «Хисн аль-Муслим»: перед едой, при выходе из дома, перед сном.", "А:5:III:0": "📖 Полное изучение: Изучи книгу «Хисн аль-Муслим» полностью — пойми смысл каждого азкара.", "А:5:III:1": "📖 Углублённое изучение: Изучи хадис Джибриля об ихсане — Сахих аль-Бухари №50, Сахих Муслим №8.", "А:5:III:2": "🗓 Составь личный вирд: Создай свой ежедневный вирд: утро / день / вечер — конкретные слова, количество, привязка к намазам.", "А:5:III:3": "🤝 Передача знания: Передай один важный азкар близкому человеку. Объясни смысл, не просто слова.", "А:6:I:0": "📝 Три изменения: Запиши 3 изменения, которые ты заметил в себе за 6 недель. Даже самые маленькие считаются.", "А:6:I:1": "🎯 Выбери одно: Из пяти практик (ният, Фаджр, тауба, сабр, зикр) выбери одну, которую продолжишь делать каждый день.", "А:6:I:2": "📖 Коран: Прочитай Суру Аль-Инширах (94:1-8) полностью — как благодарность Аллаху за пройденный путь.", "А:6:I:3": "✍️ Одно намерение: Напиши одно намерение (ният) на следующий месяц. Одна фраза.", "А:6:II:0": "🕌 Расписание дня: Составь своё расписание дня на основе 5 намазов — блоки между ними: что делаю? Намазы — это столбы, между которыми ты планируешь жизнь.", "А:6:II:1": "📖 Коран: Прочитай Суру Ар-Ра'д, аят 11 (13:11) — «Аллах не изменит положение людей, пока они сами не изменят то, что в их душах».", "А:6:II:2": "📋 Три привычки: Выбери 3 привычки из курса. Запиши, как ты будешь их поддерживать дальше. Конкретно: когда, где, сколько.", "А:6:II:3": "📬 Письмо себе будущему: Напиши письмо себе, которое откроешь через 6 месяцев. Каким хочешь быть? Поставь напоминание.", "А:6:III:0": "📖 Углублённое изучение: Изучи Суру Фуссилат, аят 30 (41:30) — о том, что ангелы нисходят к стойким.", "А:6:III:1": "📖 Хадис об истикама: Прочитай хадис Суфьяна ас-Сакафи (Сахих Муслим №38) и тафсир к нему. Что значит «быть стойким»?", "А:6:III:2": "📊 Мини-отчёт: Напиши для себя: что изменилось за 6 недель? что было самым трудным? что было самым ценным? что возьму с собой?", "А:6:III:3": "🤝 Передача пользы: Поделись одним главным инсайтом из этих 6 недель с кем-то близким. Расскажи свою историю.", "Б:1:I:0": "🕐 Практика дня: выбери 3 обычных дела. Перед каждым: «О Аллах, я делаю это ради Тебя». Делай 7 дней подряд.", "Б:1:I:1": "📿 Зикр: произноси «Бисмиллях» + короткий ният перед 3 повседневными делами (работа, еда, дорога).", "Б:1:I:2": "📖 Коран: прочитай перевод Суры Аль-Ан'ам, аят 162 (6:162).", "Б:1:I:3": "🌙 Вечером: «Какое дело сегодня я сделал с искренним ниятом ради Аллаха?»", "Б:1:II:0": "📓 Аудит нията каждый вечер: где был ихляс, где была показуха, что завтра сделаешь иначе.", "Б:1:II:1": "🌅 Утро до телефона — развёрнутый ният на день: «О Аллах, я посвящаю этот день Тебе. Очисти моё сердце от показухи».", "Б:1:II:2": "📖 Коран: Аль-Фатиха (1:1–7) + Аятуль-Курси (2:255) + Аль-Ихляс (112:1–4) — сура об искренности.", "Б:1:II:3": "📝 Дневник нията: 5 главных дел дня + точный ният рядом с каждым.", "Б:1:III:0": "🔒 Тайное дело: одно значимое доброе дело, о котором никто не узнает (анонимная садака, ночной намаз).", "Б:1:III:1": "✨ Практика мурокаба: один день полного присутствия перед Аллахом — «Аллах видит меня прямо сейчас» перед каждым действием.", "Б:1:III:2": "🤝 Передача знания: объясни смысл ихляса одному близкому. Расскажи о трёх уровнях ихляса.", "Б:1:III:3": "📓 Дневник ихляса 7 дней: где был чистый ихляс, где примесь рия, что завтра сделаешь иначе.", "Б:1:III:4": "📖 Изучи тафсир хадиса «Иннамаль-а'малю бин-ниййат» у имама Ибн Раджаба аль-Ханбали.", "Б:2:I:0": "📝 Запиши 3 фразы «Я — ...» (не «Я хочу», а «Я есть»): «Я — чтец Корана», «Я — заботливый отец», «Я — дисциплинированный человек».", "Б:2:I:1": "✅ Для каждой фразы — одно маленькое действие сегодня (2 минуты Корана, 10 минут без телефона с ребёнком).", "Б:2:I:2": "📖 Прочитай Суру Аль-Бакара, аят 30 (2:30) — о наместнике на земле.", "Б:2:I:3": "🌤 Каждое утро читай вслух свои 3 декларации «Я — ...».", "Б:2:II:0": "📊 Веди «счётчик голосов»: сколько раз выбрал новую личность, сколько сорвался. Цель — большинство, не идеал.", "Б:2:II:1": "🌅 Утро до телефона: «О Аллах, Ты создал меня с фитрой. Помоги мне сегодня жить из этой фитры».", "Б:2:II:2": "📖 Читай Суру Ар-Рум, аят 30 (30:30) + Суру Аль-Ихляс (112:1–4).", "Б:2:II:3": "🔄 Перепиши одну негативную фразу о себе в позитивную идентичность. Докажи одним действием.", "Б:2:III:0": "🧘 Каждое утро 5 минут: дуа + визуализация фитры. Затем одно действие, соответствующее ей.", "Б:2:III:1": "🤝 Объясни концепцию фитры одному близкому. Помоги человеку увидеть свою истинную суть.", "Б:2:III:2": "📓 Дневник идентичности 7 дней: когда действовал из фитры, когда из эго, что завтра сделаешь иначе.", "Б:2:III:3": "🔬 Аудит убеждений: выпиши негативные убеждения о себе, рядом — истину фитры.", "Б:2:III:4": "📖 Изучи «Аль-Фикх аль-Акбар» имама Абу Ханифы о фитре + тафсир Суры Ар-Рум, аят 30.", "Б:3:I:0": "📊 Аудит окружения: выпиши 5 человек, с которыми проводишь больше всего времени. Рядом: «Приближает к Аллаху или отдаляет?»", "Б:3:I:1": "🤝 Проведи минимум 1 час с человеком, который тянет тебя вверх (встреча, звонок, совместный намаз).", "Б:3:I:2": "📖 Прочитай Суру Ат-Тауба, аят 119 (9:119) — «Будьте с правдивыми».", "Б:3:I:3": "🏠 Убери один плохой триггер из среды. Добавь один хороший (Коран на видное место).", "Б:3:II:0": "🏗 Архитектура пространства в одном месте: убери триггеры плохого + добавь триггеры хорошего.", "Б:3:II:1": "📊 Нарисуй три круга, распредели людей из жизни. Одно изменение: добавь праведного в Круг 1 или перемести негативного в Круг 2.", "Б:3:II:2": "📖 Читай Суру Ат-Тауба, аят 119 каждое утро.", "Б:3:II:3": "🔄 Выбери одного человека из Круга 1 и отметь, как время с ним влияет на твоё состояние.", "Б:3:III:0": "🔬 Аудит цифровой среды: подписки, музыка, видео. Удали всё, что отдаляет от Аллаха. Подпишись на праведных учёных.", "Б:3:III:1": "🏠 Создай сакральное пространство в доме — только для поклонения: чисто, спокойно, напоминания об Аллахе.", "Б:3:III:2": "🤝 Найди наставника (шейха, старшего брата в вере). Обратись с просьбой о встрече.", "Б:3:III:3": "📓 Дневник окружения 7 дней: с кем был, как это повлияло, что завтра изменю.", "Б:3:III:4": "📖 Изучи тафсир Суры Ат-Тауба, аят 119 у классических учёных.", "Б:4:I:0": "🎯 Один час одного дела каждый день — телефон в другой комнате. 7 дней.", "Б:4:I:1": "📿 Когда ум убегает в намазе или деле — мягко возвращай «СубханАллах». Без раздражения.", "Б:4:I:2": "📖 Прочитай Суру Аль-Ма'ун, аяты 4–5 (107:4–5) — о небрежности в молитве.", "Б:4:I:3": "🌙 Вечером: был ли сегодня момент, когда я был полностью в одном деле? Как это ощущалось?", "Б:4:II:0": "🧱 Блоки присутствия: Фаджр→Зухр — глубокая работа, Зухр→Аср — коммуникации, Аср→Магриб — семья. Не переключайся внутри блока.", "Б:4:II:1": "📵 Один час глубокой работы — дверь закрыта, телефон вне комнаты, одно дело. 7 дней.", "Б:4:II:2": "📖 Читай Суру Аль-Аср (103:1–3) каждое утро.", "Б:4:II:3": "📝 Дневник внимания: сколько раз переключался без причины? Когда фокус был самым чистым?", "Б:4:III:0": "🧘 Тафаккур: 20 минут осознанного размышления ежедневно — над аятом, именем Аллаха или прожитым днём.", "Б:4:III:1": "📿 Мурокаба: несколько раз в день останавливайся и вспоминай «И Он с вами, где бы вы ни были» (57:4).", "Б:4:III:2": "🤝 Объясни одному человеку разницу между молитвой тела и присутствием сердца. Передай хадис об ихсане.", "Б:4:III:3": "📖 Изучи тафсир Суры Аль-Аср (103) — почему Аллах клянётся именно временем?", "Б:5:I:0": "📵 Один день — без соцсетей до обеда. Телефон заряжается вне спальни.", "Б:5:I:1": "📿 Начинай день с дуа пробуждения — до того, как взять телефон.", "Б:5:I:2": "📖 Прочитай Суру Ат-Таляк, аят 3 (65:3) — «тому, кто уповает на Аллаха, достаточно Его».", "Б:5:I:3": "🌙 Вечером: было ли утро без ленты тише внутри? Что ты почувствовал?", "Б:5:II:0": "🌅 Утренний протокол офлайн: запиши и следуй — дуа → омовение → намаз → азкары → намерение → Коран. 7 дней.", "Б:5:II:1": "📵 Соцсети не раньше Зухра — всю неделю.", "Б:5:II:2": "📖 Читай последние два аята Суры Аль-Бакара (2:285–286) каждое утро.", "Б:5:II:3": "📝 Дневник детокса: сколько раз брал телефон без реальной причины? Что чувствовал?", "Б:5:III:0": "📿 Полные утренние и вечерние азкары по «Хисн аль-Муслим» — офлайн, по памяти. 7 дней.", "Б:5:III:1": "🧠 Начни хифз новой суры — заполни освободившееся внимание Кораном.", "Б:5:III:2": "💬 Каждый раз при тревоге и тяге взять телефон: «Хасбияллаху ва ни'маль-вакиль».", "Б:5:III:3": "🤝 Расскажи одному человеку о таваккуле — что это не пассивность, а «привяжи верблюда и уповай».", "Б:6:I:0": "🧹 Наведи полный порядок в одной комнате — с ниятом «делаю это место пригодным для поклонения».", "Б:6:I:1": "📿 Во время уборки произноси «СубханАллах» — преврати наведение порядка в зикр.", "Б:6:I:2": "📖 Прочитай Суру Аль-Бакара, аят 222 (2:222) — «Аллах любит очищающихся».", "Б:6:I:3": "🌙 Вечером: как изменилось моё состояние, когда вокруг стало чисто?", "Б:6:II:0": "🌙 Правило вечера: каждый вечер 10 минут — пространство в порядок. 7 дней.", "Б:6:II:1": "🗂 Пятничная ревизия: 30 минут на расхламление рабочего места и цифрового дома.", "Б:6:II:2": "📖 Читай Суру Ат-Тауба, аят 108 (9:108) — о тех, кто любит очищаться.", "Б:6:II:3": "✅ Практикуй «одно касание»: взятая вещь возвращается на место сразу.", "Б:6:III:0": "💧 День тахары: гусль + чистое пространство + Коран + тишина + мухасаба.", "Б:6:III:1": "🔬 Цифровая тахара: разбери телефон, удали лишнее, отпишись от того, что тянет вниз.", "Б:6:III:2": "🤍 Мухасаба внутренней тахары: что в сердце нуждается в очищении? Назови и принеси тауба.", "Б:6:III:3": "📖 Изучи тафсир аятов о тахаре — почему «половина веры»?", "Б:7:I:0": "🚶 Каждый день — минимум 10 минут ходьбы. После намаза, по дороге или вечером с семьёй.", "Б:7:I:1": "🤲 Каждое утро: «Аллахумма инни ас'алюка-ль-'афия» — прошу у Аллаха благополучия.", "Б:7:I:2": "📖 Прочитай Суру Аль-Бакара, аят 195 (2:195) — о бережном отношении к себе.", "Б:7:I:3": "🌙 Вечером: дало ли движение больше сил телу и ясности уму?", "Б:7:II:0": "⚡ Пик энергии: самые важные дела — на утро. Рутину — на спад. Отмечай результат.", "Б:7:II:1": "🛌 Режим сна: отбой после Иша, подъём на Фаджр. 7 дней.", "Б:7:II:2": "🚶 Доведи до 10 000 шагов в день. Каждый шаг — с зикром.", "Б:7:II:3": "📖 Читай Суру Ат-Тахрим, аят 6 (66:6) — «оберегайте себя и свои семьи».", "Б:7:III:0": "🍎 Питание как аманат: убери одно вредное, добавь одно полезное на этой неделе.", "Б:7:III:1": "💪 Осознанная нагрузка с ниятом «возвращаю силу для служения Аллаху».", "Б:7:III:2": "🤝 Садака джария: расскажи одному человеку об инструменте программы, который реально повлиял.", "Б:7:III:3": "📖 Изучи хадис Сахих аль-Бухари №6412 о двух милостях — здоровье и свободное время.", "Б:8:I:0": "📿 «Астагфируллах» 10 раз перед сном — осознанно, не на автомате.", "Б:8:I:1": "📖 Прочитай Суру Аз-Зумар, аят 53 (39:53) — «не отчаивайтесь в милости Аллаха».", "Б:8:I:2": "🤝 Сделай шаг к примирению с одним человеком, с которым в ссоре.", "Б:8:I:3": "🌙 Перед сном своими словами: «О Аллах, прости меня за то, что сделал. Помоги мне быть лучше».", "Б:8:II:0": "📿 «Астагфируллах» × 100 в день, осознанно. Разбей на утро и вечер.", "Б:8:II:1": "📝 Генеральная тауба письменно: что оставляю навсегда + какие обиды отпускаю ради Аллаха.", "Б:8:II:2": "📖 Прочитай Суру Нух, аяты 10–12 (71:10–12) — о связи истигфара и бараката.", "Б:8:II:3": "✅ Закрой одно незавершённое дело, которое откладывал — звонок, извинение, возврат долга.", "Б:8:III:0": "🤲 Тауба насух: возмести права людей — закрой одну несправедливость, один долг или попроси прощения.", "Б:8:III:1": "💼 Аудит совести в делах: есть ли сомнительное в заработке? Закрой хотя бы одну пробоину.", "Б:8:III:2": "📜 Напиши итоговое письмо Сезона 1: кем был 14 недель назад и кем стал. Три главных сдвига.", "Б:8:III:3": "📖 Изучи три условия принятой таубы и понятие тауба насух (66:8) по книгам учёных.", "В:1:I:0": "📝 Карточка привычек: каждый вечер — одна привычка «+», одна «−», одна «=». Просто наблюдай. 7 дней.", "В:1:I:1": "📿 При первом признаке дурного автоматизма говори «Аузу биллях».", "В:1:I:2": "📖 Прочитай Суру Аль-Бакара, аят 168 (2:168) — о «стопах шайтана».", "В:1:I:3": "🌙 Вечером: какой сигнал сегодня запустил мою худшую привычку?", "В:1:II:0": "🎯 Выпиши 3 главных триггера дурных привычек — что именно (время/место/эмоция) их запускает.", "В:1:II:1": "🔄 Для каждого триггера — конкретное действие-замена. Начни применять.", "В:1:II:2": "📖 Читай Суру Ан-Нас (114) каждое утро — о наущении, отступающем перед зикром.", "В:1:II:3": "📓 Журнал одного триггера: каждый раз записывай, что было сигналом. 7 дней.", "В:1:III:0": "🗺 Карта триггеров: сигнал из прошлого → реакция сегодня → исламское противоядие.", "В:1:III:1": "⚔️ Два фронта: перекрой одно дурное кольцо и запусти одно благое — за эту неделю.", "В:1:III:2": "🤝 Объясни одному человеку петлю привычки: сигнал → действие → вознаграждение.", "В:1:III:3": "📖 Изучи хадис о чёрной точке на сердце (Сунан ат-Тирмизи №3334).", "В:2:I:0": "🧱 Одна привычка с якорем: «После [якорь] — я делаю [привычка]». Держи 7 дней.", "В:2:I:1": "📿 Привяжи один зикр к одному ежедневному действию (например, «СубханАллах» × 10 после машины).", "В:2:I:2": "📖 Прочитай Суру Аль-Му'минун, аяты 1–2 (23:1–2) — о постоянных в молитве.", "В:2:I:3": "🌙 Вечером: выполнил ли сегодня свою привычку-слой? Что помогло или помешало?", "В:2:II:0": "🧱 Три формулы наслоения «После [якорь] — я делаю [привычка]». Размести список на видном месте.", "В:2:II:1": "📊 Трекер 7 дней — отмечай каждое выполнение. Не разрывай цепочку.", "В:2:II:2": "📖 Читай одну страницу Корана сразу после Фаджра — не вставая с коврика.", "В:2:II:3": "📝 Вечером: какой якорь сработал надёжно, какой подвёл — и почему?", "В:2:III:0": "🗓 Личный вирд: полный порядок, привязанный к пяти намазам. Держи 7 дней без разрыва.", "В:2:III:1": "⚖️ Честная проверка меры: сможешь нести вирд в самый тяжёлый день? Если нет — уменьши.", "В:2:III:2": "🤝 Помоги одному человеку составить одну привычку-слой с якорем.", "В:2:III:3": "📖 Изучи смысл истикамы. Почему постоянство важнее величины?", "В:3:I:0": "🔍 Выпиши 3 ситуации, когда задело сильнее повода. По каждой: откуда эта реакция, не из прошлого ли?", "В:3:I:1": "📿 «Ля иляха илляллах» × 100 в день — очищение сердца через таухид.", "В:3:I:2": "📖 Прочитай Суру Аш-Шамс, аяты 7–10 (91:7–10) — о душе и её очищении.", "В:3:I:3": "🌙 Вечером: какая реакция была «на автомате» и несоразмерна поводу?", "В:3:II:0": "📊 Аудит триггеров: 5 повторяющихся триггеров. По каждому: что чувствую, где впервые, какова взрослая реакция.", "В:3:II:1": "🪞 Зеркало раздражения: что злит в других — и нет ли этого в тебе самом?", "В:3:II:2": "🤲 «Аллахумма ати нафси такваха ва заккиха» — произноси после каждого намаза.", "В:3:II:3": "📖 Читай Суру Аль-Каф, аят 16 (50:16) — о близости Аллаха к душе.", "В:3:III:0": "🗺 Один главный корень: описание (где зародился, как проявляется, противоядие). Работай с ним всю неделю.", "В:3:III:1": "⚔️ Тазкия в каждом намазе: проси очищения конкретного корня — осознанно, не формально.", "В:3:III:2": "🤝 Объясни одному человеку: важно бить по корню, а не по листьям, и делать это с Аллахом.", "В:3:III:3": "📖 Изучи три состояния нафса (аммара, ляввама, мутма'инна) по книгам о тазкият ан-нафс.", "В:4:I:0": "🤲 Каждое утро — «Аллахумма хассин хулюки» (О Аллах, сделай прекрасным мой нрав).", "В:4:I:1": "🛑 В одной ситуации в день, где сорвался бы, — не сорвись. Замечай момент перед реакцией.", "В:4:I:2": "📖 Прочитай Суру Аль-Калам, аят 4 (68:4) — о великом нраве Пророка ﷺ.", "В:4:I:3": "🌙 Вечером: был ли момент, когда мог сорваться — и удержался?", "В:4:II:0": "⏸ Протокол «Зазор» при гневе: поймать импульс → «Аузу» → вдох и смена позы → молчание → ответ.", "В:4:II:1": "🏠 Семь дней без крика дома. Каждый вечер отмечай результат.", "В:4:II:2": "📚 Собери 5 хадисов о благом нраве и сдерживании гнева.", "В:4:II:3": "📖 Читай Суру Аль-Фуркан, аяты 63 и 72 (25:63, 25:72) — о нраве рабов Милостивого.", "В:4:III:0": "💎 Перековка одной черты: отмечай каждое проявление и каждую победу всю неделю.", "В:4:III:1": "🪞 Честная оценка близких: спроси семью, каким они видят твой нрав. Выслушай без защиты.", "В:4:III:2": "📖 Изучи 10 хадисов о благом нраве. Почему нрав — тяжелейшее на Весах?", "В:4:III:3": "🤝 Передай одному человеку: совершеннее в вере тот, кто лучше нравом.", "В:5:I:0": "🙏 Искренне, лично, конкретно поблагодари одного сотрудника или помощника — за что именно.", "В:5:I:1": "🤲 При выходе на работу проси Аллаха помочь быть справедливым руководителем.", "В:5:I:2": "📖 Прочитай Суру Ан-Нахль, аят 90 (16:90) — «Аллах велит справедливость и благодеяние».", "В:5:I:3": "🌙 Вечером: был ли я справедлив со всеми, кто от меня зависел?", "В:5:II:0": "🤲 Дуа за команду поимённо каждый день — «О Аллах, помоги [имя], облегчи его дела».", "В:5:II:1": "🗣 Спроси команду прямо: «Каков я как руководитель? Что улучшить?» Выслушай без защиты.", "В:5:II:2": "📋 Проверь ясность задач: где туман — устрани.", "В:5:II:3": "📖 Читай Суру Ан-Ниса, аят 58 (4:58) — о возвращении доверенного и суде по справедливости.", "В:5:III:0": "📜 Устав справедливого руководителя: 5–7 принципов. Подпиши. Это договор с Аллахом.", "В:5:III:1": "🔍 Найди в деле одно нарушение справедливости (задержка оплаты, унижение) — закрой.", "В:5:III:2": "📖 Изучи хадис о семи под тенью Аллаха (Сахих аль-Бухари №660) и о мольбе притеснённого.", "В:5:III:3": "🤝 Передай одному руководителю: руководство — это аманат и отчёт, а не власть.", "В:6:I:0": "✅ Выполни одно обещание, которое давно откладывал.", "В:6:I:1": "🤲 Произноси «Аллахумма арина-ль-хакка хаккан ва-рзукна-ттибаах».", "В:6:I:2": "📖 Прочитай начало Суры Аль-Бакара, аят 282 (2:282) — о записи договоров.", "В:6:I:3": "🌙 Вечером: сдержал ли все слова, которые дал сегодня?", "В:6:II:0": "📝 Все важные устные договорённости недели переводи в письменные — в делах и в быту.", "В:6:II:1": "🏠 Проговори с семьёй ожидания и зоны ответственности на неделю.", "В:6:II:2": "📋 Выпиши все незакрытые обещания. Начни закрывать по одному.", "В:6:II:3": "📖 Читай Суру Аль-Маида, аят 1 (5:1) — «исполняйте обязательства».", "В:6:III:0": "📊 Полный аудит обязательств: закрыть / зафиксировать / честно пересмотреть. Разбери половину.", "В:6:III:1": "💼 Аудит договоров дела: отсутствие рибы, ясность условий, справедливость сторон.", "В:6:III:2": "📖 Изучи тафсир аята 282. Почему самый длинный аят Корана — о договоре?", "В:6:III:3": "🤝 Передай одному человеку: ясность договорённости — это богобоязненность, а не недоверие.", "В:7:I:0": "🌾 Дай садака — любую, даже символическую. Почувствуй сам акт отдачи.", "В:7:I:1": "🤲 Произноси «Аллахумма барик ляна» — проси баракта в том, что есть.", "В:7:I:2": "📖 Прочитай Суру Аль-Бакара, аят 276 (2:276) — «Аллах приумножает садаку».", "В:7:I:3": "🌙 Вечером: что я почувствовал, когда отдал, а не оставил себе?", "В:7:II:0": "🧮 Посчитай свой закят правильно (при необходимости — со знающим человеком).", "В:7:II:1": "🔁 Настрой постоянную автоматическую садаку — фиксированную сумму или процент.", "В:7:II:2": "👨‍👧 Сделай садака видимой для детей — пусть ребёнок сам её совершит.", "В:7:II:3": "📖 Читай Суру Аль-Бакара, аят 261 (2:261) — притча о зерне и семистах.", "В:7:III:0": "🏛 Система закята и садаки на годы: расчёт закята + механизм регулярной садаки + надёжные каналы. Запусти.", "В:7:III:1": "💼 Встрой садаку в финансовую систему дела как первую статью, а не остаток.", "В:7:III:2": "📖 Изучи понятие «прекрасный заём Аллаху» (2:245) и аяты о садаке.", "В:7:III:3": "🤝 Передай одному человеку: садака не уменьшает имущество, а очищает и взращивает его.", "В:8:I:0": "🙋 В одной ситуации, где тянешь всё сам, — попроси о помощи.", "В:8:I:1": "🤲 При напряжении «всё на мне» — «Хасбияллаху ва ни'маль-вакиль».", "В:8:I:2": "📖 Прочитай Суру Али Имран, аят 159 (3:159) — о совете и уповании.", "В:8:I:3": "🌙 Вечером: что делал сам сегодня, хотя мог бы доверить другому?", "В:8:II:0": "🗂 Матрица приоритетов: раздели дела на 4 поля. Найди «срочное и неважное».", "В:8:II:1": "📤 Делегируй одну задачу полностью — с правом решения и ошибки. Не переделывай.", "В:8:II:2": "📝 Дневник делегирования: где удалось отпустить, а где рука снова потянулась контролировать.", "В:8:II:3": "📖 Читай Суру Аш-Шура, аят 38 (42:38) — об общине совета.", "В:8:III:0": "📋 Список делегирования: всё, что делаешь сам, но мог бы не ты. Кому передать + первый шаг. Делегируй одну позицию.", "В:8:III:1": "🏝 Выйди из операционки на 2–3 дня — проверь, держится ли система без тебя.", "В:8:III:2": "📖 Изучи, как делегировал Пророк ﷺ — кому поручал, как ставил задачи.", "В:8:III:3": "🤝 Передай одному руководителю: делегирование — это сунна и таваккуль, а не слабость.", "Г:1:I:0": "📝 Инвентаризация (начало): выпиши по 5 ситуаций с мамой и с папой — факты без оценок.", "Г:1:I:1": "📞 Позвони родителям просто так — услышать голос, сказать доброе слово.", "Г:1:I:2": "📿 «Раббирхамхума кама раббаяни сагира» — произноси после каждого намаза.", "Г:1:I:3": "📖 Прочитай Суру Аль-Исра, аяты 23–24 (17:23–24) — о добре к родителям.", "Г:1:II:0": "🗂 Шаги 1 и 2: инвентаризация (факты + чувства) и позиция взрослого — для обоих родителей.", "Г:1:II:1": "🤲 Дуа Ибрахима за родителей (14:41) — после каждого намаза.", "Г:1:II:2": "🤝 Одно конкретное дело добра для родителей на этой неделе.", "Г:1:II:3": "📖 Читай Суру Ан-Ниса, аят 36 (4:36) — добро к родителям сразу после таухида.", "Г:1:III:0": "🗝️ Полный инструмент «Целостность»: все три шага письменно. «Дар моей мамы — ...», «Дар моего папы — ...».", "Г:1:III:1": "✍️ Напиши родителям письмо — за что благодарен конкретно (отправлять необязательно).", "Г:1:III:2": "🤝 Объясни одному человеку: благо к родителям — путь к Раю, а очищение сердца — ради Аллаха.", "Г:1:III:3": "📖 Собери все аяты Корана о родителях. Изучи хадис «Родитель — срединные врата Рая».", "Г:2:I:0": "💞 Сделай супруге что-то приятное без повода — слово, помощь, подарок, искренний вопрос.", "Г:2:I:1": "🤲 Произноси «Аллахумма аллиф байна кулюбина» — о сближении сердец.", "Г:2:I:2": "📖 Прочитай Суру Ар-Рум, аят 21 (30:21) — о покое, любви и милости в браке.", "Г:2:I:3": "🌙 Вечером: что сегодня я сделал для покоя в своём доме?", "Г:2:II:0": "📵 Вечер присутствия: один вечер целиком без телефона — супруге и семье.", "Г:2:II:1": "🔁 Ежедневный ритуал внимания: одно маленькое действие для супруги каждый день. 7 дней.", "Г:2:II:2": "📚 Изучи хадис недели и хадисы о том, что лучший к семье — лучший из людей.", "Г:2:II:3": "📖 Читай Суру Ат-Тахрим, аят 6 (66:6) — «оберегайте себя и свои семьи».", "Г:2:III:0": "✍️ Напиши супруге письмо — за что конкретно ты благодарен.", "Г:2:III:1": "🗓 Выдели в расписании неприкосновенный блок для семьи — твёрдый, как намаз.", "Г:2:III:2": "📖 Изучи права супругов по Корану и сунне.", "Г:2:III:3": "🤝 Передай одному человеку: добро к семье — садака, а дом — арена религии.", "Г:3:I:0": "🪴 20 минут полного присутствия с ребёнком — без телефона, в его игре и темпе.", "Г:3:I:1": "🤲 Дуа за каждого ребёнка перед его сном — своими словами.", "Г:3:I:2": "📖 Прочитай Суру Лукман, аят 13 (31:13) — начало наставления сыну.", "Г:3:I:3": "🌙 Вечером: что ребёнок усвоил сегодня, наблюдая меня?", "Г:3:II:0": "🪞 Запиши 3 качества, которые ребёнок усваивает от тебя прямо сейчас — те, что демонстрируешь.", "Г:3:II:1": "🕌 Соверши намаз при детях с объяснением — что и зачем ты делаешь.", "Г:3:II:2": "📖 Читай Суру Лукман, аяты 13–19 (31:13–19) — карта отцовского воспитания.", "Г:3:II:3": "🤲 Выучи дуа «Раббиджʼальни мукима-с-салят ва мин зурриййати» (14:40).", "Г:3:III:0": "📋 Составь план тарбии для каждого ребёнка с учётом возраста — по карте Лукмана.", "Г:3:III:1": "🪞 Аудит разрыва: по 3 качествам — где сам не демонстрируешь. Это твоя работа недели.", "Г:3:III:2": "📖 Изучи тафсир наставления Лукмана (31:12–19). Разбери с детьми по возрасту.", "Г:3:III:3": "🤝 Передай одному родителю: дети копируют поведение, а не слушают наставления.", "Г:4:I:0": "📞 Восстанови связь с одним родственником, с которым давно не общался.", "Г:4:I:1": "📿 Делай дуа за родственников — живых и ушедших.", "Г:4:I:2": "📖 Прочитай Суру Ан-Ниса, аят 36 (4:36) — круги заботы: родители, родня, соседи.", "Г:4:I:3": "🌙 Вечером: какую связь сегодня я укрепил?", "Г:4:II:0": "🌳 Карта рода: связи живые / истончившиеся / порванные. По каждой проблемной — один шаг.", "Г:4:II:1": "🏠 Выпиши 2–3 семейные традиции, которые хочешь укоренить. Одну — начни на этой неделе.", "Г:4:II:2": "🤝 Если есть холод с родственником — сделай первый шаг к примирению.", "Г:4:II:3": "📖 Читай Суру Ар-Раʼд, аят 21 (13:21) — о тех, кто соединяет то, что велено соединять.", "Г:4:III:0": "🌳 Заверши карту рода, восстанови минимум одну связь, укорени одну традицию.", "Г:4:III:1": "🤲 Дуа и садака за ушедших из твоего рода.", "Г:4:III:2": "📖 Изучи хадисы о силат ар-рахим — почему «рахим» привязано к имени ар-Рахман?", "Г:4:III:3": "🤝 Передай одному человеку: поддержание родственных связей расширяет удел и продлевает жизнь.", "Г:5:I:0": "🤐 Один день — полностью без резких, унижающих слов.", "Г:5:I:1": "📿 При первом признаке гнева — «Аузу билляхи мина-ш-шайтани-р-раджим».", "Г:5:I:2": "📖 Прочитай Суру Али Имран, аяты 133–134 (3:133–134) — о сдерживающих гнев.", "Г:5:I:3": "🌙 Вечером: был ли момент, когда гнев поднялся — и я совладал с ним?", "Г:5:II:0": "🌊 Протокол волны при гневе: распознать → «Аузу» → смена позы → молчание → омовение → ответ.", "Г:5:II:1": "🏠 Семь дней без крика — особенно дома. Отмечай каждый вечер.", "Г:5:II:2": "🤲 Выучи 2–3 дуа от гнева.", "Г:5:II:3": "📖 Читай Суру Аш-Шура, аят 37 (42:37) — о тех, кто прощает, когда гневается.", "Г:5:III:0": "👑 Устав владения собой: личный протокол, фразы, аяты, правило «никаких решений в гневе».", "Г:5:III:1": "🤍 Рида: лови гнев-спор с реальностью и говори «Кадаруллахи ва ма ша'а фа'аль».", "Г:5:III:2": "📖 Изучи хадисы о сдерживании гнева и о награде за это.", "Г:5:III:3": "🤝 Передай одному человеку протокол совладания с гневом по сунне.", "Г:6:I:0": "🌿 Одно тайное доброе дело — никто не должен узнать, кроме Аллаха.", "Г:6:I:1": "🤲 Произноси «Аллахумма-нфаʼни бима ʼалламтани» — о пользе от знания.", "Г:6:I:2": "📖 Прочитай Суру Аль-Маʼун (107) — о том, кто отказывает в малой помощи.", "Г:6:I:3": "🌙 Вечером: кому я сегодня принёс пользу? Был ли рекой или болотом?", "Г:6:II:0": "🤝 Системное служение: выбери одного человека и помоги ему системно решить реальную трудность.", "Г:6:II:1": "🔁 Добавь постоянную тайную садаку.", "Г:6:II:2": "🏠 Спроси: полностью ли я служу тем, кто уже доверен мне дома? Сделай один шаг.", "Г:6:II:3": "📖 Читай Суру Аль-Инсан, аяты 8–9 (76:8–9) — кормящие ради Лика Аллаха.", "Г:6:III:0": "🌿 Проект служения: выбери постоянное служение за пределами программы. Первый шаг — сегодня.", "Г:6:III:1": "💼 Найди способ сделать своё дело более полезным для людей — и внедри.", "Г:6:III:2": "📖 Изучи хадисы о пользе людям. Почему «рука дающего выше»?", "Г:6:III:3": "🤝 Передай одному человеку образ реки и болота: отдающая жизнь остаётся живой.", "Г:7:I:0": "🧭 Напиши миссию своей жизни одним предложением: для чего ты здесь, что хочешь оставить.", "Г:7:I:1": "🤲 Произноси дуа Мусы «Рабби-шрах ли садри ва йассир ли амри» (20:25–26).", "Г:7:I:2": "📖 Прочитай Суру Аз-Зарийят, аят 56 (51:56) — зачем создан человек.", "Г:7:I:3": "🌙 Вечером: что из сделанного сегодня останется после меня?", "Г:7:II:0": "🌱 Семя садака джария: определи своё «семечко» (знание, проект, вклад) и сделай реальный первый шаг.", "Г:7:II:1": "🎯 Каждый день проверяй одно крупное решение: приближает к миссии или уводит?", "Г:7:II:2": "📖 Читай Суру Аль-Хашр, аят 18 (59:18) — «пусть душа посмотрит, что приготовила».", "Г:7:II:3": "📚 Изучи хадис о трёх источниках награды после смерти и его тафсир.", "Г:7:III:0": "🧭 Окончательная миссия (одно предложение, на видное место). Проект вечности — первый шаг сейчас.", "Г:7:III:1": "🗓 Составь годовой план с духовными вехами по календарю хиджры.", "Г:7:III:2": "📖 Изучи, как имамы открыли вечный счёт, работающий до сих пор.", "Г:7:III:3": "🤝 Помоги одному человеку сформулировать его миссию одним предложением.", "Г:8:I:0": "🏔️ Выбери ОДНУ практику из 30 недель — и реши: это навсегда.", "Г:8:I:1": "📖 Выучи Суру «Аль-Аср» (103) наизусть — со смыслом каждого слова.", "Г:8:I:2": "📿 Выбери один азкар, который будешь делать каждый день до конца жизни. Запиши.", "Г:8:I:3": "🌙 Вечером: кем я стал за этот путь? Рассказать одному человеку о своём изменении.", "Г:8:II:0": "📜 Составь и подпиши договор истикамы: три минимума + протокол отката + дата.", "Г:8:II:1": "📿 Закрепи навсегда полные утренние и вечерние азкары.", "Г:8:II:2": "🔁 Переведи доказавшие себя практики в постоянные системы (утро, фокус, мухасаба).", "Г:8:II:3": "📖 Читай Суру Аль-Фатиха каждое утро осознанно — особенно «Веди нас прямым путём».", "Г:8:III:0": "🏔️ Финальный вирд навсегда: составь постоянный личный порядок на всю жизнь.", "Г:8:III:1": "🏠 Семейная истикама: намазы, дуа, чтение, неприкосновенный семейный вечер — закрепи.", "Г:8:III:2": "📜 Финальное письмо себе: кем был до программы и кем стал; три минимума; миссия.", "Г:8:III:3": "🤝 Садака джария: передай одному человеку то, что изменило твою жизнь. Заверши хатм Корана."};
function trackerHistoryName(bucket, key) {
  const names = {"fajr": "Фаджр", "zuhr": "Зухр", "asr": "Аср", "maghrib": "Магриб", "isha": "Иша", "azkar_m": "Утреннее поминание", "dhuhr": "Обеденный намаз", "azkar_e": "Вечернее поминание", "quran": "Коран", "deed": "Доброе дело", "muhasaba": "Самоотчёт", "lesson": "Урок недели", "call": "Живой созвон", "guest": "Пятничный гость", "mirror": "Зеркало прогресса", "letter": "Письмо себе", "anchor": "Брат/сестра по пути"};
  if (bucket === 'tasks') {
    if (/^\d+$/.test(key)) return `Неоднозначно · Задание ${Number(key) + 1} · архив: урок не сохранён`;
    return TRACKER_TASK_NAMES[key] || 'Архивное задание · название недоступно';
  }
  return names[key] || key;
}
const TRACKER_LESSON_NAMES = {"А:1":"Намерение (Ният)","А:2":"Утро","А:3":"Ритм — планировать день вокруг ритма, а не хаоса","А:4":"Внимание — ослабить власть телефона и рассеивания","А:5":"Вечерний отчёт — благодарность, пробоина, следующий шаг","А:6":"Постоянство — закрепить систему и выбрать следующий уровень","Б:1":"Тайный разговор (Ният — продолжение)","Б:2":"Возвращение домой (Фитра)","Б:3":"Среда формирует","Б:4":"Фокус (Ихсан)","Б:5":"Детокс (Таваккуль)","Б:6":"Порядок (Тахара)","Б:7":"Тело (Аманат)","Б:8":"Тауба (Генеральная уборка души)","В:1":"Петля привычки (Триггер → Действие)","В:2":"Наслоение (Постоянство малого)","В:3":"Нафс и корни (Джихад с источником)","В:4":"Характер (Ахляк)","В:5":"Команда (Справедливость)","В:6":"Договор (Самый длинный аят)","В:7":"Закят (Партнёрство с Аллахом)","В:8":"Делегирование (Синдром Атланта)","Г:1":"Целостность (Ключи от Рая)","Г:2":"Супруга (Сакина)","Г:3":"Дети (Тарбия примером)","Г:4":"Род (Узы родства)","Г:5":"Зрелость (Король без короны)","Г:6":"Служение (Река и болото)","Г:7":"Миссия (Открытый счёт)","Г:8":"Истикама (Договор с будущим)"};
function taskTitleEvidence(entry = {}) {
  const prefix = `${entry.level}:${entry.week}:`;
  const index = String(entry.taskIndex);
  const key = `${prefix}${entry.skill}:${index}`;
  if (entry.skill && TRACKER_TASK_NAMES[key]) return {confirmed:true, titles:[TRACKER_TASK_NAMES[key]], reason:"урок, сложность и задание сохранены"};
  const titles = [...new Set(Object.entries(TRACKER_TASK_NAMES).filter(([id]) => id.startsWith(prefix) && id.split(':')[3] === index).map(([,title]) => title))];
  return {confirmed:titles.length === 1, titles, reason:titles.length === 1 ? "название одинаково для всех уровней сложности" : "сложность задания в истории не сохранена"};
}
function clientLearningHistory(data = {}) {
  const history = data.learningHistory || [];
  if (!data.learningHistoryAvailable) return "<p>История завершений пока недоступна.</p>";
  const rows = history.map(entry => {
    const step = clientGlobalStep({level:entry.level,week:entry.week});
    const lessonName = TRACKER_LESSON_NAMES[`${entry.level}:${entry.week}`] || 'Название урока недоступно';
    const context = `Шаг ${step} · ${lessonName} · ${entry.level}/${entry.week} · ${String(entry.at).slice(0,19).replace('T',' ')}`;
    if (entry.kind === 'lesson') return `<li>✓ Урок завершён · ${escapeAttribute(context)} <small>(week_acks)</small></li>`;
    const evidence = taskTitleEvidence(entry);
    return `<li><strong>${evidence.confirmed ? 'Подтверждённое название' : 'Неоднозначное название'}</strong> · ${escapeAttribute(context)} · задание ${Number(entry.taskIndex)+1}<br>${escapeAttribute(evidence.reason)}${evidence.titles.length ? `<ul>${evidence.titles.map(title=>`<li>${escapeAttribute(title)}</li>`).join('')}</ul>` : '<p>Названия в каталоге не найдены.</p>'}<small>task_completions · ${escapeAttribute(entry.level)}:${entry.week}:${escapeAttribute(entry.skill || '?')}:${entry.taskIndex}</small></li>`;
  }).join('');
  const legacy = (data.trackerRecords || []).flatMap(record => Object.keys(record.habits?.tasks || {}).filter(key=>/^\d+$/.test(key)).map(key=>({date:record.date,key})));
  return `<details><summary>История завершения уроков и заданий · ${history.length} записей</summary><p>Источники: подтверждения уроков и отдельные завершения заданий. Снятые задания удалялись из истории завершений; это не полный журнал действий.</p><ul>${rows || '<li>Записей завершений нет.</li>'}</ul></details><details><summary>Неоднозначные старые отметки · ${legacy.length}</summary><p>Цифровой индекс не сохранял урок и сложность. Дата отметки могла быть выбрана задним числом. Совпадение даты с завершением урока само по себе не подтверждает название.</p><ul>${legacy.map(row=>`<li>${escapeAttribute(row.date)} · задание ${Number(row.key)+1} · требуется подтверждение урока и сложности</li>`).join('')}</ul></details>`;
}
function clientTrackerDetails(data = {}) {
  const records = data.trackerRecords || [];
  const labels = {namaz:"Намаз",daily:"Ежедневные",weekly:"На неделю",onetime:"Один раз",tasks:"Задания"};
  const names = {fajr:"Фаджр",zuhr:"Зухр",asr:"Аср",maghrib:"Магриб",isha:"Иша",azkar_m:"Утреннее поминание",dhuhr:"Обеденный намаз",azkar_e:"Вечернее поминание",morning:"Утреннее поминание",afternoon:"Обеденный намаз",evening:"Вечернее поминание",quran:"Коран",deed:"Доброе дело",muhasaba:"Самоотчёт"};
  if (!records.length) return "<p>Записей трекера нет.</p>";
  return `<details><summary>Все отметки трекера · ${records.length} дней</summary><p>✓ — выполнено; ○ — сохранено снятие. Отсутствующий пункт не является сохранённым снятием.</p>${records.map(record => `<details><summary>${escapeAttribute(record.date)}</summary>${Object.entries(record.habits || {}).map(([bucket,items]) => `<h4>${escapeAttribute(labels[bucket] || bucket)}</h4><ul>${Object.entries(items || {}).filter(([,v])=>typeof v === "boolean").map(([key,value])=>`<li>${value ? "✓ Выполнено" : "○ Снято"} · ${escapeAttribute(trackerHistoryName(bucket, key))} <small>(${escapeAttribute(bucket)}:${escapeAttribute(key)})</small></li>`).join("")}</ul>`).join("")}</details>`).join("")}</details>`;
}

function clientAccountPanel(client, progress) {
  const data = progress || client;
  if (!client.telegramId) return "";
  const sectors = ["Вера (Иман)", "Намаз", "Семья", "Здоровье", "Финансы", "Знание", "Ахляк (нрав)", "Умма"];
  const scores = data.wheelScores;
  const savedWheel = scores && typeof scores === "object";
  const wheelText = !data.wheelAvailable ? "Данные пока недоступны" : !savedWheel ? "Оценка ещё не сохранена" :
    sectors.map(label => `${escapeAttribute(label)}: ${Number.isFinite(scores[label]) ? scores[label] : "—"}`).join(" · ");
  const dateText = value => value ? escapeAttribute(String(value).slice(0, 10)) : "—";
  return panel("Аккаунт ученика", "Общие данные Telegram и приложения", `
    <div class="timeline-grid">
      <article><span>Благие дела</span><strong>${short.format(data.deeds || 0)}</strong><small>дни с выполненной отметкой</small></article>
      <article><span>Дни трекера</span><strong>${data.trackerDays ?? (data.trackerRecords || []).length}</strong><small>последняя запись: ${dateText(data.trackerLastDate)}</small></article>
      <article><span>Мухасаба</span><strong>${data.muhasabaAvailable ? short.format(data.muhasabaCount || 0) : "Нет данных"}</strong><small>последняя: ${dateText(data.muhasabaLastAt)}</small></article>
    </div>
    ${clientLearningHistory(data)}
    ${clientTrackerDetails(data)}
    <p><strong>Колесо баланса</strong> · ${wheelText}</p>
    ${savedWheel ? `<p>Сохранено: ${dateText(data.wheelUpdatedAt)}</p>` : ""}
  `);
}

function referralMiniPanel(client) {
  const stats = referralStats(client);
  return `
    <div class="timeline-grid">
      <article><span>Код</span><strong>${escapeAttribute(client.referralCode)}</strong><small>для сайта, бота и mini app</small></article>
      <article><span>Пришло</span><strong>${stats.count} человек</strong><small>${stats.paidCount} оплатили</small></article>
      <article><span>Оплаты</span><strong>${money.format(stats.revenue)}</strong><small>по рефералке</small></article>
      <article><span>Выплата</span><strong>${money.format(stats.payout)}</strong><small>10% партнёрская часть</small></article>
      <article><span>Садака</span><strong>${money.format(stats.charity)}</strong><small>20% от оплат привлечённых</small></article>
      <article><span>Благие дела</span><strong>${short.format(stats.deeds)}</strong><small>через приглашённых учеников</small></article>
    </div>
    <button class="button button-secondary ai-action-btn" data-ai-action="referral_followup" data-client="${client.id}" type="button">Создать задачу по рефералке</button>
  `;
}

function referralDetail(client) {
  const stats = referralStats(client);
  return `
    ${metrics([
      ["Пришло", stats.count, "по коду"],
      ["Оплатили", stats.paidCount, "учеников"],
      ["Выручка", compactMoney(stats.revenue), "по рефералке"],
      ["Выплата", compactMoney(stats.payout), "реферальные"],
      ["Садака", compactMoney(stats.charity), "от имени клиента"],
      ["Благие дела", short.format(stats.deeds), "суммарно"],
    ])}
    ${panel("Личная ссылка", "Для сайта, бота и mini app", `<p>https://iq-barakah.ru/iq-barakah.html?ref=${client.referralCode}</p>`)}
    <section class="table-card">
      <div class="section-title"><div><h2>Кто пришёл</h2><p>${stats.referred.length} клиентов по реферальному коду</p></div></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Клиент</th><th>Программа</th><th>Оплата</th><th>Благие дела</th><th>Статус</th></tr></thead>
          <tbody>${stats.referred.map(item => `<tr><td>${item.name}</td><td>${cleanProgramName(item.program)}</td><td>${money.format(item.paid)}</td><td>${item.deeds}</td><td>${item.status}</td></tr>`).join("") || "<tr><td colspan='5'>Пока никто не пришёл по этой ссылке</td></tr>"}</tbody>
        </table>
      </div>
    </section>
    ${panel("Что показать в mini app", "Личный вклад ученика", `<div class="journey"><span class="done">${stats.count} приглашено</span><span class="done">${short.format(stats.deeds)} благих дел</span><span class="done">${money.format(stats.charity)} садака</span><span>${money.format(stats.payout)} реф. начисление</span></div>`)}
  `;
}

function bindDrawerEvents() {
  qsa("[data-ai-action]", qs("#recordDrawer")).forEach(item => item.addEventListener("click", event => {
    event.stopPropagation();
    handleAiAction(item.dataset.aiAction, Number(item.dataset.client || 0));
  }));
  qs("[data-edit-client]", qs("#recordDrawer"))?.addEventListener("click", event => {
    event.stopPropagation();
    openClientForm(Number(event.currentTarget.dataset.editClient));
  });
  qs("[data-open-invoice]", qs("#recordDrawer"))?.addEventListener("click", event => {
    event.stopPropagation();
    openInvoiceForm(Number(event.currentTarget.dataset.openInvoice));
  });
  qs("[data-sync-payment]", qs("#recordDrawer"))?.addEventListener("click", event => {
    event.stopPropagation();
    syncYookassaPayment(Number(event.currentTarget.dataset.syncPayment), event.currentTarget.dataset.invoice || "");
  });
  qs("[data-client]", qs("#recordDrawer"))?.addEventListener("click", event => {
    event.stopPropagation();
    const id = Number(event.currentTarget.dataset.client || 0);
    if (id) openClient(id);
  });
  qs("[data-copy-client-handoff]", qs("#recordDrawer"))?.addEventListener("click", event => {
    event.stopPropagation();
    copyClientHandoff(Number(event.currentTarget.dataset.copyClientHandoff || 0));
  });
}

function paymentActionPanel(client, payments) {
  const latest = payments.slice().reverse().find(payment => payment.invoiceId || payment.paymentUrl);
  const canInvoice = ["owner", "sales"].includes(state.role);
  const canSyncPayment = canInvoice && latest?.providerMode === "checkout" && latest?.status !== "paid";
  const visibleAmount = latest?.amount || client.paid || 0;
  return panel("Оплата", "Счёт, статус и ссылка", `
    <div class="timeline-grid">
      <article><span>Статус</span><strong>${client.stage}</strong><small>${client.paymentDue ? `до ${client.paymentDue}` : "срок не задан"}</small></article>
      <article><span>Последний счёт</span><strong>${latest?.invoiceId || client.lastInvoiceId || "нет"}</strong><small>${latest?.status || "не выставлялся"}</small></article>
      <article><span>Сумма</span><strong>${invoiceAmountLabel(visibleAmount)}</strong><small>${latest?.provider || "создай счёт"}</small></article>
      <article><span>Ссылка</span><strong>${latest?.paymentUrl || client.lastPaymentUrl ? "есть" : "нет"}</strong><small>${latest?.paymentUrl || client.lastPaymentUrl || "создай счёт"}</small></article>
    </div>
    <div class="form-actions">
      ${canInvoice ? `<button class="button button-secondary" data-open-invoice="${client.id}" type="button">Выставить счёт</button>` : ""}
      ${canSyncPayment ? `<button class="button" data-sync-payment="${client.id}" data-invoice="${escapeAttribute(latest.invoiceId || "")}" type="button">Проверить оплату</button>` : ""}
    </div>
    ${canInvoice ? "" : `<div class="import-note">Выставлять и проверять счета могут собственник и продажи.</div>`}
  `);
}

function openInvoiceForm(clientId) {
  const client = state.clients.find(item => item.id === clientId);
  if (!client) return;
  const suggestedAmount = suggestedInvoiceAmount(client);
  const dueDate = client.paymentDue || new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  qs("#drawerKicker").textContent = "Счёт на оплату";
  qs("#drawerTitle").textContent = client.name;
  qs("#drawerBody").innerHTML = `
    <form class="client-form" id="invoiceForm">
      <div class="form-grid">
        ${clientFormField("Сумма, ₽", "amount", suggestedAmount, "number", "min='1' step='100' placeholder='выбери сумму' required")}
        ${clientFormField("Оплатить до", "dueAt", dueDate, "date", "required")}
        ${clientFormField("Назначение", "purpose", invoicePurpose(client), "text", "placeholder='например: Путь IQ Barakah' required")}
      </div>
      <div class="import-note">CRM создаст pending-счёт, переведёт клиента в ожидание оплаты и запишет событие invoice.created. После webhook ЮKassa этот же счёт закроется как paid.</div>
      <div class="form-actions">
        <button class="button button-secondary" id="cancelInvoiceForm" type="button">Отмена</button>
        <button class="button" type="submit">Создать счёт</button>
      </div>
    </form>
  `;
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  qs("#cancelInvoiceForm").addEventListener("click", () => openClient(client.id));
  qs("#invoiceForm").addEventListener("submit", event => saveInvoiceForm(event, client.id));
}

async function saveInvoiceForm(event, clientId) {
  event.preventDefault();
  const submit = event.currentTarget.querySelector('[type="submit"]');
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  values.clientId = clientId;
  values.amount = Number(values.amount || 0);
  submit.disabled = true;
  submit.textContent = "Создаю...";
  try {
    const result = await apiRequest("/payments/invoice", {
      method: "POST",
      body: JSON.stringify(values),
    });
    await refreshFromApi();
    showInvoiceLink(result);
    qs("#todayFocus").textContent = "Счёт создан";
  } catch (error) {
    submit.disabled = false;
    submit.textContent = "Повторить";
    qs("#todayFocus").textContent = error.status === 403
      ? "Нет прав выставлять счёт"
      : "Не удалось создать счёт";
  }
}

function showInvoiceLink(result) {
  const payment = result.payment || {};
  const isRealCheckout = payment.providerMode === "checkout";
  qs("#drawerKicker").textContent = "Счёт создан";
  qs("#drawerTitle").textContent = result.client?.name || payment.client || "Клиент";
  qs("#drawerBody").innerHTML = `
    <section class="panel access-link-panel">
      <div class="section-title"><div><h2>${money.format(payment.amount || 0)}</h2><p>${payment.purpose || "IQ Barakah"} · ${payment.dueAt || "срок не задан"}</p></div><span class="chip ${isRealCheckout ? "success" : "warning"}">${isRealCheckout ? "ЮKassa checkout" : "CRM placeholder"}</span></div>
      <div class="copy-field">
        <input id="invoiceLinkInput" readonly value="${escapeAttribute(result.paymentUrl || payment.paymentUrl || "")}">
        <button class="button" id="copyInvoiceLink" type="button">Скопировать</button>
      </div>
      <div class="import-note">${isRealCheckout ? "Отправь ссылку клиенту. Когда придёт YooKassa webhook, CRM обновит оплату, клиента, маркетинг и аудит." : "Это временная CRM-ссылка. Для настоящей оплаты добавь CRM_YOOKASSA_SHOP_ID и CRM_YOOKASSA_SECRET_KEY на сервере."}</div>
      <div class="form-actions">
        <button class="button button-secondary" data-client="${payment.clientId || result.client?.id || ""}" type="button">Открыть карточку</button>
      </div>
    </section>
  `;
  qs("#copyInvoiceLink").addEventListener("click", async () => {
    const input = qs("#invoiceLinkInput");
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      document.execCommand("copy");
    }
    qs("#todayFocus").textContent = "Ссылка на оплату скопирована";
  });
  bindDrawerEvents();
}

async function syncYookassaPayment(clientId, invoiceId = "") {
  const button = qs(`[data-sync-payment="${clientId}"]`, qs("#recordDrawer"));
  if (button) {
    button.disabled = true;
    button.textContent = "Проверяю...";
  }
  try {
    const result = await apiRequest("/payments/sync-yookassa", {
      method: "POST",
      body: JSON.stringify({ clientId, invoiceId }),
    });
    await refreshFromApi();
    const client = state.clients.find(item => Number(item.id) === Number(clientId));
    if (client) openClient(client.id);
    qs("#todayFocus").textContent = result.paid
      ? "Оплата подтверждена"
      : "Статус оплаты обновлён";
  } catch (error) {
    if (button) {
      button.disabled = false;
      button.textContent = "Проверить оплату";
    }
    qs("#todayFocus").textContent = error.status === 502
      ? "ЮKassa временно не ответила"
      : "Не удалось проверить оплату";
  }
}

function client360(client, lead, payments, progress, tasks) {
  return `
    <div class="timeline-grid">
      <article><span>Первый источник</span><strong>${lead?.source || client.source}</strong><small>${lead?.utmCampaign || client.utmCampaign}</small></article>
      <article><span>Страница</span><strong>${lead?.page || "/iq-barakah.html"}</strong><small>${lead?.utmMedium || "organic"}</small></article>
      <article><span>Оплаты</span><strong>${payments.length}</strong><small>${payments.map(payment => `${money.format(payment.amount)} ${payment.status}`).join(" · ")}</small></article>
      <article><span>Обучение</span><strong>${progress?.lessonsDone || 0} уроков</strong><small>${progress?.tasksDone || 0} отметок заданий · ${progress?.quranPages || 0} стр. Корана · ${progress?.deeds || 0} дел</small></article>
      <article><span>Реферал</span><strong>${escapeAttribute(client.referralCode)}</strong><small>${client.referredBy ? `пришёл от ${client.referredBy}` : "можно выдать ссылку"}</small></article>
      <article><span>Задачи</span><strong>${tasks.length}</strong><small>${tasks.map(task => task.title).join(" · ") || "нет открытых задач"}</small></article>
      <article><span>Первый вход в бот</span><strong>${client.botUtmSource || "нет"}</strong><small>не перезаписывается</small></article>
      <article><span>Последний вход в бот</span><strong>${client.botLastUtmSource || "нет"}</strong><small>последний start-код</small></article>
    </div>
    <div class="journey">
      ${["view", "click", "lead", client.stage, "learning"].map((step, index) => `<span class="${index < 3 || client.stage === "Оплачен" ? "done" : ""}">${step}</span>`).join("")}
    </div>
  `;
}

function clientAiPanel(client) {
  const isThinking = client.status === "Ожидает" || client.stage === "Ожидает оплату";
  const isRisk = client.risk || client.status === "Внимание";
  const firstName = String(client.name || "друг").split(" ")[0] || "друг";
  const message = isThinking
    ? `Ассаляму алейкум, ${firstName}. Видел, что вы пока думаете. Давайте сверим вашу цель, формат обучения и оплату, чтобы решение было спокойным. Вам удобнее голосом на 5 минут или сообщением?`
    : isRisk
      ? `Ассаляму алейкум, ${firstName}. Заметил, что темп обучения снизился. Давайте выберем маленький шаг на сегодня: один урок, несколько страниц Корана или короткое задание. Что легче начать?`
      : `Ассаляму алейкум, ${firstName}. Вы хорошо держите темп. Следующий шаг: закрепить урок и отметить задания, страницы Корана и благие дела на текущем шаге.`;
  const action = isThinking ? "созвон/сообщение сегодня, затем счёт или рассрочка" : isRisk ? "мягкий контакт куратора и маленькое задание" : "поддержать прогресс и предложить следующий уровень";
  return `<section class="panel ai-panel">
    <div class="section-title"><div><h2>AI по клиенту</h2><p>Что написать и какое действие поставить</p></div><span class="ai-pill">скрипт</span></div>
    <div class="ai-grid">
      <article class="ai-card"><span>Действие</span><strong>${escapeAttribute(action)}</strong><p>Ответственный: ${escapeAttribute(client.curator)}. Статус: ${escapeAttribute(client.status)}. Этап: ${escapeAttribute(client.stage)}.</p><button class="button button-secondary ai-action-btn" data-ai-action="client_followup" data-client="${escapeAttribute(client.id)}" type="button">Создать задачу</button></article>
      <article class="ai-card script-card"><span>Что написать клиенту</span><strong>Готовый текст</strong><p>${escapeAttribute(message)}</p><button class="button button-secondary ai-action-btn" data-ai-action="message_client" data-client="${escapeAttribute(client.id)}" type="button">Сохранить текст</button></article>
    </div>
  </section>`;
}

function escapeAttribute(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function cleanProgramName(program = "") {
  const value = String(program || "").trim();
  const normalized = value.toLowerCase();
  if (!value) return programPlaceholder;
  if (["iq barakah", "telegram бот", "telegram bot", "vakt", "вакт"].includes(normalized)) return "IQ Barakah Старт";
  if (normalized === "джамаат") return "Поток";
  if (/^сезон\s*(i|ii|iii|1|2|3)$/i.test(value)) return "Путь IQ Barakah - 5 000 ₽/мес";
  return value;
}

function clientProgress(client = {}) {
  const value = Number(client.progress);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clientGlobalStep(client = {}) {
  const offsets = {"А": 0, "Б": 6, "В": 14, "Г": 22};
  return Math.min(30, (offsets[client.level] || 0) + clientLearningStep(client));
}

function clientLearningStep(client = {}) {
  const value = Number(client.step || client.week || 1);
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.round(value);
}

function suggestedInvoiceAmount(client = {}) {
  const paid = Number(client.paid || 0);
  if (paid > 0) return paid;
  return programPrices[client.program] || programPrices[cleanProgramName(client.program)] || "";
}

function invoiceAmountLabel(amount) {
  const value = Number(amount || 0);
  return value > 0 ? money.format(value) : "не задана";
}

function invoicePurpose(client = {}) {
  const purpose = String(client.paymentPurpose || "").trim();
  if (purpose) return purpose;
  const program = cleanProgramName(client.program);
  return program === programPlaceholder ? "" : program;
}

function clientFormField(label, name, value = "", type = "text", extra = "") {
  return `<label>${label}<input name="${name}" type="${type}" value="${escapeAttribute(value)}" ${extra}></label>`;
}

function openClientForm(clientId = 0) {
  const client = state.clients.find(item => item.id === clientId) || {};
  const editing = Boolean(client.id);
  qs("#drawerKicker").textContent = editing ? `ID ${client.id}` : "Новая запись";
  qs("#drawerTitle").textContent = editing ? "Редактировать клиента" : "Добавить клиента";
  qs("#drawerBody").innerHTML = `
    <form class="client-form" id="clientForm">
      <div class="form-grid">
        ${clientFormField("Имя и фамилия *", "name", client.name, "text", "required")}
        ${clientFormField("Телефон", "phone", client.phone, "tel")}
        ${clientFormField("Telegram username", "username", client.username)}
        ${clientFormField("Telegram ID", "telegramId", client.telegramId, "number")}
        <label>Пол
          <select name="gender">
            ${["Не указан", "Женщины", "Мужчины"].map(value => `<option ${client.gender === value ? "selected" : ""}>${value}</option>`).join("")}
          </select>
        </label>
        <label>Программа
          <select name="program">${programs.map(value => `<option ${client.program === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        </label>
        <label>Уровень
          <select name="level">${["I", "II", "III"].map(value => `<option ${client.level === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        </label>
        ${clientFormField("Шаг", "week", clientLearningStep(client), "number", "min='1' max='52'")}
        ${clientFormField("Оплачено, ₽", "paid", client.paid || 0, "number", "min='0' step='100'")}
        <label>Источник
          <select name="source">${sources.map(value => `<option ${client.source === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        </label>
        <label>Куратор
          <select name="curator">${curators.map(value => `<option ${client.curator === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        </label>
        <label>Этап
          <select name="stage">${stages.map(value => `<option ${client.stage === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        </label>
        <label>Статус
          <select name="status">${["Активен", "Ожидает", "Внимание"].map(value => `<option ${client.status === value ? "selected" : ""}>${value}</option>`).join("")}</select>
        </label>
        ${clientFormField("Реферальный код пригласившего", "referredBy", client.referredBy)}
        ${clientFormField("UTM-кампания", "utmCampaign", client.utmCampaign)}
      </div>
      <div class="import-note">После сохранения CRM создаст клиенту ID, карточку источника, запись прогресса и оплату, если сумма больше нуля.</div>
      <div class="form-actions">
        <button class="button button-secondary" id="cancelClientForm" type="button">Отмена</button>
        <button class="button" type="submit">${editing ? "Сохранить изменения" : "Создать клиента"}</button>
      </div>
    </form>
  `;
  if (!qs("#recordDrawer").open) qs("#recordDrawer").showModal();
  qs("#cancelClientForm").addEventListener("click", () => qs("#recordDrawer").close());
  qs("#clientForm").addEventListener("submit", event => saveClientForm(event, client.id));
}

async function saveClientForm(event, clientId = 0) {
  event.preventDefault();
  const submit = event.currentTarget.querySelector('[type="submit"]');
  submit.disabled = true;
  submit.textContent = "Сохраняю...";
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  values.week = Number(values.week || 1);
  values.step = values.week;
  values.paid = Number(values.paid || 0);
  try {
    await apiRequest(clientId ? `/clients/${clientId}` : "/clients", {
      method: clientId ? "PATCH" : "POST",
      body: JSON.stringify(values),
    });
    await refreshFromApi();
    qs("#recordDrawer").close();
    qs("#todayFocus").textContent = clientId ? "Клиент обновлён" : "Новый клиент добавлен";
  } catch (error) {
    submit.disabled = false;
    submit.textContent = "Повторить";
    setApiStatus("offline", "Ошибка сохранения");
    console.error("Could not save client", error);
  }
}

function parseCsvLine(line, delimiter) {
  const cells = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === delimiter && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }
  cells.push(current.trim());
  return cells;
}

function csvHeaderKey(value) {
  const key = String(value).trim().toLowerCase().replaceAll("ё", "е");
  const aliases = {
    "имя": "name", "фио": "name", "name": "name",
    "телефон": "phone", "phone": "phone",
    "username": "username", "telegram": "username", "телеграм": "username",
    "telegram id": "telegramId", "telegram_id": "telegramId", "telegramid": "telegramId",
    "пол": "gender", "gender": "gender",
    "источник": "source", "source": "source",
    "программа": "program", "program": "program",
    "уровень": "level", "level": "level",
    "шаг": "week", "step": "week", "неделя": "week", "week": "week",
    "оплата": "paid", "оплачено": "paid", "paid": "paid",
    "статус": "status", "status": "status",
    "этап": "stage", "stage": "stage",
    "куратор": "curator", "curator": "curator",
    "реф": "referredBy", "реферал": "referredBy", "referredby": "referredBy",
    "utm": "utmCampaign", "utm_campaign": "utmCampaign",
  };
  return aliases[key] || key;
}

function parseClientsCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
  if (lines.length < 2) return [];
  const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const headers = parseCsvLine(lines[0], delimiter).map(csvHeaderKey);
  return lines.slice(1).map(line => {
    const cells = parseCsvLine(line, delimiter);
    const row = Object.fromEntries(headers.map((header, index) => [header, cells[index] || ""]));
    row.week = Number(row.week || 1);
    row.paid = Number(String(row.paid || "0").replace(/[^\d,.-]/g, "").replace(",", ".")) || 0;
    return row;
  }).filter(row => row.name);
}

async function importClientsCsv(event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  try {
    const clients = parseClientsCsv(await file.text());
    if (!clients.length) throw new Error("CSV does not contain clients");
    const result = await apiRequest("/clients/import", {
      method: "POST",
      body: JSON.stringify({ clients }),
    });
    await refreshFromApi();
    qs("#todayFocus").textContent = `Импортировано: ${result.imported.length}`;
  } catch (error) {
    setApiStatus("offline", "Ошибка импорта");
    console.error("Could not import clients", error);
  }
}

function openQuickTask() {
  const client = state.clients.find(item => item.risk) || state.clients[0];
  const task = {
    id: `task-${Date.now()}`,
    title: "Новая задача собственника",
    clientId: client.id,
    client: client.name,
    assignee: "Рашид",
    priority: "high",
    status: "todo",
    due: "Сегодня",
  };
  state.tasks.unshift(task);
  persistTask(task);
  state.route = "tasks";
  location.hash = "tasks";
  renderNav();
  render();
}

function exportSnapshot() {
  const payload = {
    createdAt: new Date().toISOString(),
    clients: state.clients.length,
    revenue: totalPaid(),
    pipeline: pipeline(),
    tasks: state.tasks.length,
    risk: riskClients(),
  };
  navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
  qs("#todayFocus").textContent = "Сводка скопирована";
}

function groupRows(field) {
  const map = new Map();
  state.clients.forEach(client => {
    const key = client[field];
    const row = map.get(key) || { name: key, count: 0, amount: 0 };
    row.count += 1;
    row.amount += Number(client.paid || 0);
    map.set(key, row);
  });
  const max = Math.max(...[...map.values()].map(row => row.amount), 1);
  return [...map.values()].sort((a, b) => b.amount - a.amount).map(row => ({ ...row, pct: Math.max(6, row.amount / max * 100) }));
}

function countBy(field, value) {
  return state.clients.filter(client => client[field] === value).length;
}

function countStage(stage) {
  return state.clients.filter(client => client.stage === stage).length;
}

function activeClients() {
  return state.clients.filter(client => client.status === "Активен").length;
}

function riskClients() {
  return state.clients.filter(client => client.risk).length;
}

function conversion() {
  return Math.round(state.clients.filter(client => client.stage === "Оплачен").length / clientCount() * 100);
}

function compactMoney(value) {
  if (value >= 1_000_000) return `${short.format(Math.round(value / 1_000_000))} млн`;
  if (value >= 1000) return `${short.format(Math.round(value / 1000))} тыс`;
  return short.format(value);
}

function bestSource() {
  return groupRows("source")[0];
}

function bestProgram() {
  return groupRows("program")[0];
}

function teamCompletion(curator) {
  const tasks = state.tasks.filter(task => task.assignee === curator);
  if (!tasks.length) return 80;
  return Math.round(tasks.filter(task => task.status === "done").length / tasks.length * 100);
}

function empty() {
  return qs("#emptyState").innerHTML;
}

init();
