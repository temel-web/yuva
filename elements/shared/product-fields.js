import { languagePath } from "/@/runtime/language-paths.js";
import { html } from "/@/runtime/temel-element.js";

import { defaultCurrency, money, readCurrency } from "./store-preferences.js";

const reducedPriceTemplate = html`<del></del> <ins></ins>`;

const PRODUCT_PATH_PATTERN =
  /^\/products\/[a-z0-9-]+\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/u;
const INTEGER_AMOUNT_PATTERN = /^\d+$/u;
const RUNTIME_PRICES_URL = "/data/pricing/prices.e.html";
const RUNTIME_PRICES_TIMEOUT_MS = 15_000;

export const PRICE_SLOTS = Object.freeze(["price"]);

export const PRODUCT_FIELDS = Object.freeze([
  "path",
  "image",
  "title",
  "category",
  "brand",
  ...PRICE_SLOTS,
  "price-error",
]);

/** @type {"idle" | "loading" | "ready" | "error"} */
let runtimePricesStatus = "idle";
/** @type {Map<string, Map<string, {regular: number, reduced: number | null}>> | null} */
let runtimePricesByCurrency = null;
let lastRequestedCurrency = "";

/** Product identity is separate from its visible heading. @param {HTMLElement} host */
export function productPath(host) {
  const value =
    host.querySelector(":scope > data[slot='path']")?.getAttribute("value") ??
    "";
  return PRODUCT_PATH_PATTERN.test(value) ? value : "";
}

/**
 * The product's page in the language of the page showing it; the cart and prices keep the
 * product's identity, its source-language path.
 * @param {HTMLElement} host
 */
export function productPageHref(host) {
  const path = productPath(host);
  return path === "" ? "" : languagePath(path, host.ownerDocument);
}

/** @param {string | null | undefined} raw @returns {number | null} */
function parseWholeAmount(raw) {
  const trimmed = raw?.trim() ?? "";
  if (!INTEGER_AMOUNT_PATTERN.test(trimmed)) return null;
  const amount = Number(trimmed);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

/**
 * Read the locale-resolved `<data slot="price">` already present in the initial DOM (delivered
 * directly on `<data>`, or inside `<span class="temel-ref">` on the Editor canvas).
 * @param {HTMLElement} host
 */
function domPriceRecord(host) {
  const dataElement = host.querySelector(":scope > data[slot='price']");
  if (!dataElement) return null;
  const key = dataElement.getAttribute("value")?.trim() ?? "";
  const metadataSource = dataElement.hasAttribute("data-currency")
    ? dataElement
    : dataElement.querySelector(".temel-ref");
  const currency = (metadataSource?.getAttribute("data-currency") ?? "")
    .trim()
    .toLowerCase();
  const regular = parseWholeAmount(dataElement.textContent);
  const reduced = parseWholeAmount(metadataSource?.getAttribute("data-reduced"));
  return { key, currency, regular, reduced };
}

/**
 * Lazily fetch the pure-data `.e.html` price fragment only when a visitor selects a currency
 * different from the page's initial locale currency. Parses inert `<temel-data-list>` elements
 * without loading any authoring custom element modules.
 */
function ensureRuntimePrices() {
  if (runtimePricesStatus === "loading" || runtimePricesStatus === "ready") {
    return;
  }
  runtimePricesStatus = "loading";
  void fetchRuntimePrices();
}

async function fetchRuntimePrices() {
  try {
    const response = await fetch(RUNTIME_PRICES_URL, {
      credentials: "same-origin",
      headers: { accept: "text/html" },
      signal: AbortSignal.timeout(RUNTIME_PRICES_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Price data returned HTTP ${response.status}.`);
    const htmlText = await response.text();
    const parsed = parseRuntimePriceLists(htmlText);
    if (parsed.size === 0) throw new Error("Price data contains no currency lists.");
    runtimePricesByCurrency = parsed;
    runtimePricesStatus = "ready";
  } catch {
    runtimePricesStatus = "error";
  }
  document.dispatchEvent(new CustomEvent("currency-change"));
}

/** @param {string} htmlText */
function parseRuntimePriceLists(htmlText) {
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  /** @type {Map<string, Map<string, {regular: number, reduced: number | null}>>} */
  const byCurrency = new Map();
  for (const list of doc.querySelectorAll("temel-data-list[data-currency]")) {
    const currency = (list.getAttribute("data-currency") ?? "")
      .trim()
      .toLowerCase();
    if (!currency) continue;
    /** @type {Map<string, {regular: number, reduced: number | null}>} */
    const entries = new Map();
    for (const item of list.children) {
      if (item.localName !== "data") continue;
      const key = item.getAttribute("value")?.trim() ?? "";
      const regular = parseWholeAmount(item.textContent);
      if (!key || regular === null) continue;
      const reduced = parseWholeAmount(item.getAttribute("data-reduced"));
      entries.set(key, { regular, reduced });
    }
    byCurrency.set(currency, entries);
  }
  return byCurrency;
}

/**
 * Resolve price state for `currency`: synchronous from initial DOM for the locale's own currency,
 * or lazily fetched from `/data/pricing/prices.e.html` when toggled to another currency. Missing
 * entries stay cleanly absent without breaking the page.
 * @param {HTMLElement} host @param {string} currency
 * @returns {{status: "ready" | "loading" | "missing", regular: number | null, reduced: number | null}}
 */
function resolvedPriceState(host, currency) {
  const dom = domPriceRecord(host);
  if (!dom) return { status: "missing", regular: null, reduced: null };
  if (dom.currency === currency && dom.regular !== null) {
    return { status: "ready", regular: dom.regular, reduced: dom.reduced };
  }
  if (dom.currency === "" && dom.regular === null && currency === defaultCurrency(host)) {
    return { status: "missing", regular: null, reduced: null };
  }
  if (!dom.key) return { status: "missing", regular: null, reduced: null };
  if (currency !== lastRequestedCurrency && runtimePricesStatus === "error") {
    runtimePricesStatus = "idle";
  }
  lastRequestedCurrency = currency;
  if (runtimePricesStatus === "ready") {
    const entry = runtimePricesByCurrency?.get(currency)?.get(dom.key) ?? null;
    if (!entry) return { status: "missing", regular: null, reduced: null };
    return { status: "ready", regular: entry.regular, reduced: entry.reduced };
  }
  if (runtimePricesStatus === "error") {
    return { status: "missing", regular: null, reduced: null };
  }
  ensureRuntimePrices();
  return { status: "loading", regular: null, reduced: null };
}

/** Effective price amount for a product or projected line: reduced if present, else regular.
 * @param {HTMLElement} host @param {string} [currency] @returns {number | null} */
export function productAmount(host, currency = readCurrency(host)) {
  const state = resolvedPriceState(host, currency);
  if (state.status !== "ready") return null;
  return state.reduced ?? state.regular;
}

/** Regular price amount when a reduced campaign price is active; null otherwise.
 * @param {HTMLElement} host @param {string} [currency] @returns {number | null} */
export function regularProductAmount(host, currency = readCurrency(host)) {
  const state = resolvedPriceState(host, currency);
  if (state.status !== "ready" || state.reduced === null) return null;
  return state.regular;
}

/** @param {HTMLElement} host @param {{currency?: string}} [options] */
export function showPrice(host, options = {}) {
  const output = host.shadowRoot.querySelector("[data-price]");
  const priceSlot = host.shadowRoot.querySelector('slot[name="price"]');
  const priceElement = host.field?.("price") ?? host.querySelector(':scope > [slot="price"]');
  const isTemplatePlaceholder = Boolean(priceElement && !priceElement.hasAttribute("value"));
  const currency = options.currency ?? readCurrency(host);
  const state = resolvedPriceState(host, currency);
  if (state.status === "loading") {
    if (priceSlot) priceSlot.hidden = true;
    output.hidden = false;
    output.setAttribute("aria-busy", "true");
    return;
  }
  output.removeAttribute("aria-busy");
  const amount = state.status === "ready" ? (state.reduced ?? state.regular) : null;
  if (amount === null) {
    output.replaceChildren();
    output.hidden = true;
    if (priceSlot) priceSlot.hidden = !isTemplatePlaceholder;
    return;
  }
  if (priceSlot) priceSlot.hidden = true;
  output.hidden = false;
  if (state.reduced === null) {
    output.textContent = money(amount, currency, host);
    return;
  }
  const fragment = /** @type {DocumentFragment} */ (
    reducedPriceTemplate.content.cloneNode(true)
  );
  fragment.querySelector("del").textContent = money(
    /** @type {number} */ (state.regular),
    currency,
    host,
  );
  fragment.querySelector("ins").textContent = money(amount, currency, host);
  output.replaceChildren(fragment);
}
