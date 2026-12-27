const CART_KEY = "yuva.cart.v1";
const CURRENCY_KEY = "yuva.currency.v1";
export const CURRENCIES = Object.freeze(["eur", "usd", "chf"]);
export const PRODUCT_PATH_PATTERN =
  /^\/products\/[a-z0-9-]+\/[a-z0-9][a-z0-9._-]*\.html$/u;

/** @param {string} value */
export function isProductPath(value) {
  if (!PRODUCT_PATH_PATTERN.test(value)) return false;
  if (value.includes("..") || value.includes("/templates/")) return false;
  return !value.endsWith("/page.html") && !value.endsWith(".overrides.html");
}

/** @typedef {{path: string, quantity: number}} CartItem */
/** @typedef {{currency: string, locale: string}} CurrencyChoice */

/** Validate untrusted browser preferences before using them. @returns {CartItem[]} */
export function readCart() {
  const stored = localStorage.getItem(CART_KEY);
  if (stored === null) return [];
  let items;
  try {
    items = JSON.parse(stored);
  } catch {
    localStorage.removeItem(CART_KEY);
    return [];
  }
  if (!Array.isArray(items) || !isCart(items)) {
    localStorage.removeItem(CART_KEY);
    return [];
  }
  return items;
}

/** @param {unknown[]} items */
function isCart(items) {
  const paths = new Set();
  let total = 0;
  for (const item of items) {
    if (!item || typeof item !== "object") return false;
    const { path, quantity } = item;
    if (typeof path !== "string" || !isProductPath(path)) return false;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || paths.has(path)) return false;
    paths.add(path);
    total += quantity;
    if (!Number.isSafeInteger(total)) return false;
  }
  return true;
}

/** @param {(items: CartItem[]) => CartItem[]} change */
export async function changeCart(change) {
  if (!navigator.locks) {
    throw new Error("Cart updates require browser lock support (navigator.locks).");
  }
  await navigator.locks.request("yuva-cart", function writeCart() {
    const items = change(readCart());
    if (!isCart(items))
      throw new Error(
        "Cart products must use .html URLs and quantities must remain positive safe integers.",
      );
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent("cart-change"));
  });
}

/** @param {string} path */
export async function addProduct(path) {
  await changeCart(function add(items) {
    const item = items.find((entry) => entry.path === path);
    if (item) item.quantity += 1;
    else items.push({ path, quantity: 1 });
    return items;
  });
}

/** @param {string} path @param {number} quantity */
export async function setQuantity(path, quantity) {
  await changeCart(function replace(items) {
    return items.flatMap(function updateItem(item) {
      if (item.path !== path) return [item];
      return quantity === 0 ? [] : [{ path, quantity }];
    });
  });
}

/** Apply a relative control change to the latest quantity while holding the shared cart lock.
 * @param {string} path @param {number} delta */
export async function changeQuantity(path, delta) {
  await changeCart(function increment(items) {
    return items.map((item) =>
      item.path === path ? { path, quantity: item.quantity + delta } : item,
    );
  });
}

/** Whether prices leave the visitor's stored choice aside, as they do in the Editor. */
let isStoredCurrencyIgnored = false;

/**
 * Show every price in the currency of its content's region, never in a stored choice. Authoring
 * modules call it, so in the Editor a page shows the currency its region's visitors first see,
 * whatever currency the author picked as a visitor.
 */
export function ignoreStoredCurrency() {
  isStoredCurrencyIgnored = true;
}

/**
 * Default currency for the region of the content showing `element`, ignoring stored preferences.
 * @param {Element} element
 * @returns {string}
 */
export function defaultCurrency(element) {
  return regionCurrency(contentRegion(element));
}

/** The country of the content showing `element`. @param {Element} element @returns {string | undefined} */
export function contentRegion(element) {
  return safeLocaleRegion(contentLanguage(element));
}

/**
 * Current visitor preference, independent of an audience: the currency they chose in this page's
 * locale, otherwise that of the region of the content showing `element`. A language that names no
 * region has its default locale, CLDR's likely region for it, so French and German pages show EUR,
 * Swiss pages CHF, and English pages USD.
 * @param {Element} element the element that shows the price
 * @returns {string}
 */
export function readCurrency(element) {
  const choice = isStoredCurrencyIgnored ? null : currencyChoice();
  return choice?.locale === pageLocale() ? choice.currency : defaultCurrency(element);
}

/**
 * Forget a currency chosen in another locale, so a visitor who changes the language or country
 * starts with its own currency, also when they return to the earlier one.
 */
export function resetCurrencyOfOtherLocale() {
  const choice = currencyChoice();
  if (choice === null || choice.locale === pageLocale()) return;
  try {
    localStorage.removeItem(CURRENCY_KEY);
  } catch {}
}

/** The language and country of the page, as its root element declares them. */
function pageLocale() {
  return document.documentElement.lang;
}

/** Validate the untrusted stored choice before using it. @returns {CurrencyChoice | null} */
function currencyChoice() {
  try {
    const stored = localStorage.getItem(CURRENCY_KEY);
    if (stored === null) return null;
    const choice = parsedChoice(stored);
    if (choice === null) localStorage.removeItem(CURRENCY_KEY);
    return choice;
  } catch {
    return null;
  }
}

/** @param {string} stored @returns {CurrencyChoice | null} */
function parsedChoice(stored) {
  try {
    const choice = JSON.parse(stored);
    return CURRENCIES.includes(choice?.currency) ? choice : null;
  } catch {
    return null;
  }
}

/** @param {string} language */
function safeLocaleRegion(language) {
  for (const candidate of [language, navigator.language, "en"]) {
    if (!candidate) continue;
    try {
      return new Intl.Locale(candidate).maximize().region;
    } catch {}
  }
  return undefined;
}

/**
 * The currency the store prices a region in: USD in the United States, CHF in Switzerland and
 * Liechtenstein, and EUR everywhere else.
 * @param {string | undefined} region
 */
function regionCurrency(region) {
  if (region === "US") return "usd";
  if (region === "CH" || region === "LI") return "chf";
  return "eur";
}

/**
 * The language of the content showing `element`: its nearest `lang`, through the shadow roots it
 * sits in. Delivery declares it on the page's root element, and the Editor on the content it shows,
 * because the Editor's own document is in the Editor's language.
 * @param {Element} element
 */
export function contentLanguage(element) {
  /** @type {Element | null} */
  let current = element;
  while (current !== null) {
    const lang = current.closest("[lang]")?.getAttribute("lang");
    if (lang) return lang;
    const root = current.getRootNode();
    current = root instanceof ShadowRoot ? root.host : null;
  }
  return navigator.language;
}

/** Show prices in this currency until the visitor changes the language or country. @param {string} currency */
export function setCurrency(currency) {
  if (!CURRENCIES.includes(currency)) throw new Error("Select EUR, USD, or CHF.");
  localStorage.setItem(CURRENCY_KEY, JSON.stringify({ currency, locale: pageLocale() }));
  document.dispatchEvent(new CustomEvent("currency-change"));
}

/**
 * @param {number} amount @param {string} currency
 * @param {Element} element the element that shows the amount
 * @param {number} [fractionDigits] prices are whole amounts; the tax in them is not
 */
export function money(amount, currency, element, fractionDigits = 0) {
  const options = {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  };
  for (const candidate of [contentLanguage(element), navigator.language, "en"]) {
    if (!candidate) continue;
    try {
      return new Intl.NumberFormat(candidate, options).format(amount);
    } catch {}
  }
  return `${currency.toUpperCase()} ${amount}`;
}
