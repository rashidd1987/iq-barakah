(function () {
  const STORAGE_KEY = "iqb_crm_context";
  const EVENT_KEY = "iqb_crm_events";
  const API_BASE = window.IQB_CRM_API || (
    ["127.0.0.1", "localhost"].includes(location.hostname)
      ? "http://127.0.0.1:8765/api"
      : "https://crm.iq-barakah.ru/api"
  );
  const EVENT_ENDPOINT = window.IQB_CRM_ENDPOINT || `${API_BASE}/events`;
  const LEAD_ENDPOINT = window.IQB_CRM_LEAD_ENDPOINT || `${API_BASE}/site/leads`;
  const params = new URLSearchParams(window.location.search);
  const memoryStore = {};

  function getStored(key, fallback) {
    try {
      if (window.localStorage) return localStorage.getItem(key) || fallback;
    } catch {}
    return memoryStore[key] || fallback;
  }

  function setStored(key, value) {
    memoryStore[key] = value;
    try {
      if (window.localStorage) localStorage.setItem(key, value);
    } catch {}
  }

  function readContext() {
    try {
      return JSON.parse(getStored(STORAGE_KEY, "{}"));
    } catch {
      return {};
    }
  }

  function saveContext(context) {
    setStored(STORAGE_KEY, JSON.stringify(context));
  }

  function cryptoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return `web_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function directSource() {
    if (!document.referrer) return "direct";
    try {
      return new URL(document.referrer).hostname.replace(/^www\./, "");
    } catch {
      return "referrer";
    }
  }

  function readCookie(name) {
    const prefix = `${name}=`;
    return document.cookie
      .split(";")
      .map(item => item.trim())
      .find(item => item.startsWith(prefix))
      ?.slice(prefix.length) || "";
  }

  function readYandexClientId() {
    const cookieValue = decodeURIComponent(readCookie("_ym_uid") || "");
    if (cookieValue) return cookieValue;
    try {
      if (window.Ya && window.Ya.Metrika2) return String(window.Ya.Metrika2.counters?.()[0]?.id || "");
    } catch {}
    return "";
  }

  function isTestAttribution(value) {
    const text = String(value || "").toLowerCase();
    return text.includes("codex") || text.includes("smoke") || text.includes("iqb-live-bridge");
  }

  function cleanAttribution(value, fallback) {
    const text = String(value || "").trim();
    if (!text || isTestAttribution(text)) return fallback || "";
    return text;
  }

  function buildContext() {
    const previous = readContext();
    const source = cleanAttribution(params.get("utm_source"), "") ||
      cleanAttribution(previous.utm_source, "") ||
      directSource();
    const context = {
      client_id: previous.client_id || cryptoId(),
      first_url: previous.first_url || location.href,
      landing_page: previous.landing_page || location.pathname || "/",
      ref: cleanAttribution(params.get("ref"), "") || cleanAttribution(previous.ref, ""),
      utm_source: cleanAttribution(source, directSource()),
      utm_medium: cleanAttribution(params.get("utm_medium"), "") || cleanAttribution(previous.utm_medium, "") || "site",
      utm_campaign: cleanAttribution(params.get("utm_campaign"), "") || cleanAttribution(previous.utm_campaign, "") || "organic",
      utm_content: cleanAttribution(params.get("utm_content"), "") || cleanAttribution(previous.utm_content, ""),
      utm_term: cleanAttribution(params.get("utm_term"), "") || cleanAttribution(previous.utm_term, ""),
      ym_client_id: readYandexClientId() || previous.ym_client_id || "",
      last_url: location.href,
      updated_at: new Date().toISOString(),
    };
    saveContext(context);
    return context;
  }

  const context = buildContext();

  function storedEvents() {
    try {
      return JSON.parse(getStored(EVENT_KEY, "[]"));
    } catch {
      return [];
    }
  }

  function storeEvent(event) {
    const events = storedEvents();
    events.push(event);
    setStored(EVENT_KEY, JSON.stringify(events.slice(-120)));
  }

  function sendJson(url, payload, preferBeacon) {
    const body = JSON.stringify(payload);
    if (preferBeacon && navigator.sendBeacon) {
      try {
        const queued = navigator.sendBeacon(url, new Blob([body], { type: "application/json" }));
        if (queued) return Promise.resolve(null);
      } catch {}
    }
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => null);
  }

  function sendEvent(type, payload, preferBeacon) {
    const event = {
      type,
      source: "site",
      page: location.pathname || "/",
      title: document.title,
      context,
      payload: payload || {},
      created_at: new Date().toISOString(),
    };
    storeEvent(event);
    sendJson(EVENT_ENDPOINT, event, preferBeacon);
    return event;
  }

  function cleanText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function inferProgram(data) {
    const explicit = data.program || data.course || data.product;
    if (explicit) return explicit;
    const label = `${data.label || ""} ${data.button || ""} ${data.offer || ""}`.toLowerCase();
    if (label.includes("потенциал") || label.includes("диагност")) return "Диагностика";
    if (label.includes("iq barakah старт") || label.includes("старт") || label.includes("вакт")) return "IQ Barakah Старт";
    if (label.includes("путь iq barakah")) return "Путь IQ Barakah";
    if (label.includes("поток")) return "Поток";
    if (label.includes("лидер уммы")) return "Лидер Уммы";
    if (label.includes("джамаат")) return "Джамаат";
    if (label.includes("iq barakah")) return "IQ Barakah";
    if (label.includes("бот") || label.includes("telegram")) return "Telegram бот";
    const text = `${location.pathname} ${document.title} ${data.href || ""}`.toLowerCase();
    if (text.includes("лидер уммы") || text.includes("premium")) return "Лидер Уммы";
    if (text.includes("джамаат") || text.includes("jamat")) return "Джамаат";
    if (text.includes("iq barakah") || text.includes("трансформация")) return "IQ Barakah";
    if (text.includes("диагност")) return "Диагностика";
    return "IQ Barakah Старт";
  }

  function normalizeLeadPayload(payload) {
    const data = payload || {};
    return {
      ...data,
      label: cleanText(data.label),
      button: cleanText(data.button || data.label),
      offer: cleanText(data.offer || data.label || document.title),
      href: data.href || "",
      program: inferProgram(data),
      page: location.pathname || "/",
      pageTitle: document.title,
      websiteClientId: context.client_id,
    };
  }

  function postLead(event, preferBeacon) {
    sendJson(LEAD_ENDPOINT, event, preferBeacon).then(response => {
      if (!response || !response.ok) return null;
      return response.json();
    }).then(result => {
      if (result && result.client && result.client.id) {
        context.crm_client_id = result.client.id;
        saveContext(context);
      }
    }).catch(() => {});
  }

  function sendLead(type, payload, options) {
    const leadPayload = normalizeLeadPayload(payload);
    const event = {
      type,
      source: "site",
      page: location.pathname || "/",
      title: document.title,
      context,
      payload: leadPayload,
      created_at: new Date().toISOString(),
    };
    storeEvent(event);
    postLead(event, Boolean(options && options.beacon));
    return event;
  }

  function sendIntent(payload) {
    return sendEvent("cta.intent", normalizeLeadPayload(payload), false);
  }

  function decorateReferralLinks() {
    if (!context.ref) return;
    document.querySelectorAll("a[href]").forEach(link => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("tel:") || href.startsWith("mailto:")) return;
      try {
        const url = new URL(href, location.href);
        if (url.hostname !== location.hostname) return;
        if (!url.searchParams.get("ref")) url.searchParams.set("ref", context.ref);
        link.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
      } catch {}
    });
  }

  function isLeadIntent(label, href, target) {
    const text = `${href} ${label}`.toLowerCase();
    return (
      /t\.me|telegram|wa\.me|whatsapp|diagnostic|checkout|оплат|начать|записаться|тариф/.test(text) ||
      target.matches(".nav-cta,.btn-hero,.btn-hero-ghost,.product-btn,.fab-item")
    );
  }

  function bindClicks() {
    document.addEventListener("click", event => {
      const target = event.target.closest("a,button");
      if (!target) return;
      const label = cleanText(target.textContent || target.getAttribute("aria-label")).slice(0, 140);
      const href = target.getAttribute("href") || "";
      const payload = {
        label,
        href,
        button: label,
        cta: target.matches(".nav-cta,.btn-hero,.btn-hero-ghost,.product-btn,.fab-item"),
      };
      sendEvent("click", payload, false);
      if (isLeadIntent(label, href, target)) {
        sendIntent(payload);
      }
    }, { capture: true });
  }

  function bindForms() {
    document.addEventListener("submit", event => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const data = Object.fromEntries(new FormData(form).entries());
      sendLead("lead.submit", data, { beacon: false });
    }, { capture: true });
  }

  window.IQBarakahCRM = {
    context,
    event: sendEvent,
    lead: payload => sendLead("lead.submit", payload),
    diagnostic: payload => sendLead("diagnostic.submit", payload),
    intent: payload => sendIntent(payload),
    storedEvents,
  };

  document.documentElement.dataset.iqbCrmBridge = "ready";
  decorateReferralLinks();
  bindClicks();
  bindForms();
  sendEvent("view", { viewport: `${window.innerWidth}x${window.innerHeight}` }, false);
})();
