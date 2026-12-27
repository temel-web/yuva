import { languagePath } from "/@/runtime/language-paths.js";
import { html } from "/@/runtime/temel-element.js";

import { CURRENCY_SWITCHER_TAG, pageText } from "./page-texts.js";
import {
  contentRegion,
  defaultCurrency,
  money,
  readCurrency,
} from "./store-preferences.js";

/**
 * @typedef {{label: string, regular: number, reduced: number | null, regularText: string, reducedText: string}} PriceEntry
 * @typedef {{note: string, rate: number | null}} TaxEntry
 * @typedef {{prices: CountryList<PriceEntry>[], taxes: CountryList<TaxEntry>[]}} RuntimeLists
 */
/**
 * @template T
 * @typedef {{currency: string, countries: string[], entries: Map<string, T>}} CountryList
 */

const reducedPriceTemplate = html`<span class="sr-only price-regular-label"></span><del></del> <span class="sr-only price-reduced-label"></span><ins></ins>`;

/** The page's price labels, which its currency switcher holds. @param {HTMLElement} host */
function pagePriceLabels(host) {
  return {
    regular: pageText(host, CURRENCY_SWITCHER_TAG, "regular-price-label"),
    reduced: pageText(host, CURRENCY_SWITCHER_TAG, "reduced-price-label"),
    unavailable: pageText(host, CURRENCY_SWITCHER_TAG, "price-error"),
  };
}

/**
 * @param {HTMLElement} output
 * @param {{ regular: string, reduced: string }} labels
 * @param {string} regularText @param {string} reducedText
 */
function renderReducedPrice(output, labels, regularText, reducedText) {
  const fragment = /** @type {DocumentFragment} */ (
    reducedPriceTemplate.content.cloneNode(true)
  );
  const regularLabel = fragment.querySelector(".price-regular-label");
  const reducedLabel = fragment.querySelector(".price-reduced-label");
  if (labels.regular) regularLabel.textContent = `${labels.regular} `;
  else regularLabel.remove();
  fragment.querySelector("del").textContent = regularText;
  if (labels.reduced) reducedLabel.textContent = `${labels.reduced} `;
  else reducedLabel.remove();
  fragment.querySelector("ins").textContent = reducedText;
  output.replaceChildren(fragment);
}

const PRODUCT_PATH_PATTERN =
  /^\/products\/[a-z0-9-]+\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/u;
const INTEGER_AMOUNT_PATTERN = /^\d+$/u;
const TAX_RATE_PATTERN = /^\d{1,2}(?:\.\d+)?$/u;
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
]);

/** @type {"idle" | "loading" | "ready" | "error"} */
let runtimePricesStatus = "idle";
/** @type {RuntimeLists | null} */
let runtimeLists = null;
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
  const label = dataElement.textContent?.trim() ?? "";
  const regular =
    parseWholeAmount(metadataSource?.getAttribute("data-amount")) ??
    parseWholeAmount(label);
  const reduced = parseWholeAmount(metadataSource?.getAttribute("data-reduced"));
  const regularText = dataElement.querySelector("del")?.textContent?.trim() ?? "";
  const reducedText = dataElement.querySelector("ins")?.textContent?.trim() ?? "";
  return { key, currency, label, regular, reduced, regularText, reducedText };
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
    const parsed = parseRuntimeLists(htmlText);
    if (parsed.prices.length === 0) throw new Error("Price data contains no price lists.");
    runtimeLists = parsed;
    runtimePricesStatus = "ready";
  } catch {
    runtimePricesStatus = "error";
  }
  document.dispatchEvent(new CustomEvent("currency-change"));
}

/** @param {string} htmlText @returns {RuntimeLists} */
function parseRuntimeLists(htmlText) {
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  return {
    prices: countryLists(doc, "prices-", priceEntry),
    taxes: countryLists(doc, "taxes-", taxEntry),
  };
}

/**
 * The lists of one kind with the countries and currency each one names.
 * @template T
 * @param {Document} doc @param {string} idPrefix @param {(item: Element) => T | null} readEntry
 * @returns {CountryList<T>[]}
 */
function countryLists(doc, idPrefix, readEntry) {
  const selector = `temel-data-list[id^="${idPrefix}"][data-currency]`;
  return Array.from(doc.querySelectorAll(selector), function countryList(list) {
    const entries = new Map();
    for (const item of list.children) {
      const key = item.getAttribute("value")?.trim() ?? "";
      const entry = item.localName === "data" && key ? readEntry(item) : null;
      if (entry !== null) entries.set(key, entry);
    }
    return {
      currency: list.getAttribute("data-currency").trim().toLowerCase(),
      countries: (list.getAttribute("data-countries") ?? "").split(/\s+/u),
      entries,
    };
  });
}

/** @param {Element} item @returns {PriceEntry | null} */
function priceEntry(item) {
  const label = item.textContent.trim();
  const regular = parseWholeAmount(item.getAttribute("data-amount")) ?? parseWholeAmount(label);
  if (regular === null) return null;
  return {
    label,
    regular,
    reduced: parseWholeAmount(item.getAttribute("data-reduced")),
    regularText: item.querySelector("del")?.textContent.trim() ?? "",
    reducedText: item.querySelector("ins")?.textContent.trim() ?? "",
  };
}

/** @param {Element} item @returns {TaxEntry} */
function taxEntry(item) {
  return { note: item.textContent.trim(), rate: taxRate(item) };
}

/**
 * The tax rate in percent that the prices include; none where they include no tax, or where the
 * country and so the rate is unknown. @param {Element} source @returns {number | null}
 */
function taxRate(source) {
  const raw = source.getAttribute("data-rate")?.trim() ?? "";
  return TAX_RATE_PATTERN.test(raw) ? Number(raw) : null;
}

/**
 * The entry of a list in this currency: the list of the page's own country where that has one,
 * otherwise the first list in the currency.
 * @template T
 * @param {readonly CountryList<T>[]} lists
 * @param {{currency: string, host: HTMLElement, key: string}} wanted
 * @returns {T | null}
 */
function countryEntry(lists, { currency, host, key }) {
  const country = contentRegion(host);
  const inCurrency = lists.filter((list) => list.currency === currency);
  const list = inCurrency.find(({ countries }) => countries.includes(country)) ?? inCurrency[0];
  return list?.entries.get(key) ?? null;
}

/** @returns {"idle" | "loading" | "ready" | "error"} */
export function getRuntimePricesStatus() {
  return runtimePricesStatus;
}

/**
 * Resolve price state for `currency`: synchronous from initial DOM for the locale's own currency,
 * or lazily fetched from `/data/pricing/prices.e.html` when toggled to another currency. Missing
 * entries stay cleanly absent without breaking the page.
 * @param {HTMLElement} host @param {string} currency
 * @returns {{status: "ready" | "loading" | "missing" | "error", label: string, regular: number | null, reduced: number | null, regularText: string, reducedText: string}}
 */
function resolvedPriceState(host, currency) {
  const empty = { status: "missing", label: "", regular: null, reduced: null, regularText: "", reducedText: "" };
  const dom = domPriceRecord(host);
  if (!dom) return empty;
  if (dom.currency === currency && (dom.regular !== null || dom.label !== "")) {
    return {
      status: "ready",
      label: dom.label,
      regular: dom.regular,
      reduced: dom.reduced,
      regularText: dom.regularText,
      reducedText: dom.reducedText,
    };
  }
  if (dom.currency === "" && dom.label === "" && currency === defaultCurrency(host)) return empty;
  if (!dom.key) return empty;
  const lists = requestedLists(currency);
  if (lists === null) {
    return { ...empty, status: runtimePricesStatus === "error" ? "error" : "loading" };
  }
  const entry = countryEntry(lists.prices, { currency, host, key: dom.key });
  return entry === null ? empty : { status: "ready", ...entry };
}

/**
 * The fetched lists, or `null` while they load or after they failed. Choosing another currency
 * tries again after a failure.
 * @param {string} currency @returns {RuntimeLists | null}
 */
function requestedLists(currency) {
  if (currency !== lastRequestedCurrency && runtimePricesStatus === "error") {
    runtimePricesStatus = "idle";
  }
  lastRequestedCurrency = currency;
  if (runtimePricesStatus === "ready") return runtimeLists;
  if (runtimePricesStatus !== "error") ensureRuntimePrices();
  return null;
}

/**
 * How tax applies to the prices `host` shows in `currency`, from its `<data slot="tax">`: the note
 * of the page's own country, or of the country the currency belongs to. Nothing is said while the
 * lists load, and nothing about prices that are not shown.
 * @param {HTMLElement} host @param {string} [currency] @returns {TaxEntry | null}
 */
export function productTax(host, currency = readCurrency(host)) {
  const dataElement = host.querySelector(":scope > data[slot='tax']");
  const key = dataElement?.getAttribute("value")?.trim() ?? "";
  if (key === "") return null;
  const source = dataElement.hasAttribute("data-currency")
    ? dataElement
    : dataElement.querySelector(".temel-ref");
  if (source?.getAttribute("data-currency")?.trim().toLowerCase() === currency) {
    return { note: dataElement.textContent.trim(), rate: taxRate(source) };
  }
  const lists = requestedLists(currency);
  return lists === null ? null : countryEntry(lists.taxes, { currency, host, key });
}

/**
 * Show the slotted tax note while it applies to the active currency, and the other country's note
 * in its place once the visitor chose another currency.
 * @param {HTMLElement} host
 */
export function showTaxNote(host) {
  const output = /** @type {HTMLElement} */ (host.shadowRoot.querySelector("[data-tax]"));
  const slot = /** @type {HTMLSlotElement} */ (host.shadowRoot.querySelector('slot[name="tax"]'));
  const authoredNote = host.querySelector(":scope > data[slot='tax']")?.textContent.trim() ?? "";
  const note = productTax(host)?.note ?? "";
  const isAuthored = note === authoredNote;
  slot.hidden = !isAuthored;
  output.hidden = isAuthored;
  output.textContent = isAuthored ? "" : note;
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

/**
 * Show the slotted light-DOM price directly whenever it already matches the active currency,
 * avoiding client-side text manipulation on initial load. Only populate `[data-price]` when a
 * visitor switches to another currency.
 * @param {HTMLElement} host @param {{currency?: string}} [options]
 */
export function showPrice(host, options = {}) {
  const output = host.shadowRoot.querySelector("[data-price]");
  const priceSlot = host.shadowRoot.querySelector('slot[name="price"]');
  const priceElement = host.field?.("price") ?? host.querySelector(':scope > [slot="price"]');
  const isTemplatePlaceholder = Boolean(priceElement && !priceElement.hasAttribute("value"));
  const dom = domPriceRecord(host);
  const currency = options.currency ?? readCurrency(host);
  const labels = pagePriceLabels(host);
  if (dom && dom.currency === currency && dom.label !== "") {
    if (dom.reduced === null) {
      output.removeAttribute("aria-busy");
      output.removeAttribute("data-price-error");
      output.replaceChildren();
      output.hidden = true;
      if (priceSlot) priceSlot.hidden = false;
      return;
    }
    output.removeAttribute("aria-busy");
    output.removeAttribute("data-price-error");
    if (priceSlot) priceSlot.hidden = true;
    output.hidden = false;
    renderReducedPrice(
      output,
      labels,
      dom.regularText || money(/** @type {number} */ (dom.regular), currency, host),
      dom.reducedText || money(/** @type {number} */ (dom.reduced), currency, host),
    );
    return;
  }
  if (!dom?.key) {
    output.removeAttribute("aria-busy");
    output.removeAttribute("data-price-error");
    output.replaceChildren();
    output.hidden = true;
    if (priceSlot) priceSlot.hidden = !(isTemplatePlaceholder && dom?.label);
    return;
  }
  const state = resolvedPriceState(host, currency);
  if (state.status === "loading") {
    if (priceSlot) priceSlot.hidden = true;
    output.removeAttribute("data-price-error");
    output.hidden = false;
    output.setAttribute("aria-busy", "true");
    return;
  }
  output.removeAttribute("aria-busy");
  if (state.status === "error") {
    if (priceSlot) priceSlot.hidden = true;
    output.hidden = false;
    output.setAttribute("data-price-error", "true");
    output.textContent = labels.unavailable;
    return;
  }
  output.removeAttribute("data-price-error");
  const amount = state.status === "ready" ? (state.reduced ?? state.regular) : null;
  if (amount === null && state.label === "") {
    output.replaceChildren();
    output.hidden = true;
    if (priceSlot) priceSlot.hidden = dom.currency !== currency;
    return;
  }
  if (priceSlot) priceSlot.hidden = true;
  output.hidden = false;
  if (state.reduced === null) {
    output.textContent = state.label || money(/** @type {number} */ (amount), currency, host);
    return;
  }
  renderReducedPrice(
    output,
    labels,
    state.regularText || money(/** @type {number} */ (state.regular), currency, host),
    state.reducedText || money(/** @type {number} */ (amount), currency, host),
  );
}
