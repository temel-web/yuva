/**
 * One price list: the countries it applies to, and how their prices are written.
 * @typedef {{listId: string, label: string, currency: string, locale: string}} PriceList
 */

const COUNTRY_NAMES = new Intl.DisplayNames("en", { type: "region" });
const COUNTRY_PATTERN = /^[A-Z]{2}$/u;

export const PRODUCT_CATEGORIES = Object.freeze([
  { id: "seating", label: "Seating" },
  { id: "tables", label: "Tables" },
  { id: "lighting", label: "Lighting" },
  { id: "rugs", label: "Rugs" },
  { id: "decor", label: "Decor" },
  { id: "bedroom", label: "Bedroom & storage" },
]);

export const CATEGORY_LABELS = Object.freeze(
  Object.fromEntries(PRODUCT_CATEGORIES.map(({ id, label }) => [id, label])),
);

const INTEGER_AMOUNT_PATTERN = /^\d+$/u;
const ITEM_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/u;
const MAX_CONCURRENT_READS = 8;

/**
 * Parse the price lists inside `<yuva-price-book>`, one for each country or set of countries, into
 * price records keyed strictly by Source item ID (`data-item-id`). Price entries never store
 * product fragment paths.
 *
 * @param {HTMLElement} host
 */
export function readPriceBookEntries(host) {
  const listElements = Array.from(host.children).filter(
    (child) => child.localName === "temel-data-list" && child.id && !child.hidden,
  );
  const listsById = new Map(listElements.map((element) => [element.id, element]));
  const priceLists = listElements.map(priceListOf);
  /** @type {Map<string, any>} */
  const recordsByItemId = new Map();
  for (const element of listElements) indexPriceList(element, priceLists, recordsByItemId);
  const entries = [...recordsByItemId.values()].toSorted((left, right) =>
    left.itemId.localeCompare(right.itemId),
  );
  return { listsById, priceLists, entries, recordsByItemId };
}

/** @param {Element} element @returns {PriceList} */
function priceListOf(element) {
  const countries = listCountries(element);
  return {
    listId: element.id,
    label: countryNames(countries) || element.id,
    currency: listCurrency(element),
    locale: priceLocale(countries[0] ?? "US"),
  };
}

/**
 * How prices are written in a country: in CLDR's likely language for it. For Switzerland that is
 * the spoken Swiss German, and prices there are written in German. @param {string} country
 */
function priceLocale(country) {
  const { language } = new Intl.Locale(`und-${country}`).maximize();
  return `${language === "gsw" ? "de" : language}-${country}`;
}

/** The countries a list names, without words that are no country code yet. @param {Element} list */
export function listCountries(list) {
  const codes = (list.getAttribute("data-countries") ?? "").toUpperCase().split(/\s+/u);
  return codes.filter((code) => COUNTRY_PATTERN.test(code));
}

/** @param {Element} list */
export function listCurrency(list) {
  return (list.getAttribute("data-currency") ?? "").trim().toUpperCase();
}

/** @param {readonly string[]} countries */
export function countryNames(countries) {
  return countries.map((country) => COUNTRY_NAMES.of(country)).join(", ");
}

function indexPriceList(listElement, priceLists, recordsByItemId) {
  const listId = listElement.id;
  for (const entry of listElement.children) {
    if (entry.localName !== "data" || entry.hidden) continue;
    const itemId = entry.getAttribute("value")?.trim() ?? "";
    if (!itemId) continue;
    let record = recordsByItemId.get(itemId);
    if (!record) {
      record = createPriceRecord(itemId, priceLists);
      recordsByItemId.set(itemId, record);
    }
    const amountAttr = entry.getAttribute("data-amount")?.trim() ?? "";
    const delRaw = digitsOfText(entry.querySelector("del")?.textContent ?? "");
    const insRaw = digitsOfText(entry.querySelector("ins")?.textContent ?? "");
    const textRaw = digitsOfText(entry.textContent ?? "");
    const regularRaw = amountAttr || delRaw || textRaw;
    const reducedRaw = entry.getAttribute("data-reduced")?.trim() || insRaw;
    record.regular[listId] = parseAmountText(regularRaw);
    record.regularRaw[listId] = regularRaw;
    record.reduced[listId] = parseAmountText(reducedRaw);
    record.reducedRaw[listId] = reducedRaw;
    record.nodes[listId] = entry;
  }
}

function digitsOfText(raw) {
  return raw.replace(/[^\d]/gu, "");
}

/** @param {string} itemId @param {readonly PriceList[]} priceLists */
function createPriceRecord(itemId, priceLists) {
  return {
    itemId,
    regular: valueByList(priceLists, null),
    regularRaw: valueByList(priceLists, ""),
    reduced: valueByList(priceLists, null),
    reducedRaw: valueByList(priceLists, ""),
    nodes: valueByList(priceLists, null),
  };
}

/** @param {readonly PriceList[]} priceLists @param {any} value @returns {Record<string, any>} */
export function valueByList(priceLists, value) {
  return Object.fromEntries(priceLists.map(({ listId }) => [listId, value]));
}

/** @param {string} raw @returns {boolean} */
export function isValidItemId(raw) {
  return ITEM_ID_PATTERN.test(raw.trim());
}

/** @param {string} raw @returns {number | null} */
export function parseAmountText(raw) {
  const trimmed = raw.trim();
  if (!INTEGER_AMOUNT_PATTERN.test(trimmed)) return null;
  const amount = Number(trimmed);
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null;
}

/** @param {any} record */
export function hasActiveReduction(record) {
  return Object.values(record.reduced).some((reduced) => reduced !== null);
}

/**
 * Canonical pre-formatted price text stored in `data/pricing/prices.html` (e.g. `$99`, `89 €`,
 * `CHF 89`) so pages can slot light-DOM prices directly without client-side formatting.
 * @param {number} amount
 * @param {PriceList} priceList
 */
export function formatCanonicalPrice(amount, { currency, locale }) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    })
      .format(amount)
      .replace(/[\u00a0\u202f]/gu, " ");
  } catch {
    return `${currency} ${amount}`;
  }
}

/**
 * Format one amount for display inside the price book.
 * @param {number | null} amount
 * @param {PriceList} priceList
 */
export function formatPriceAmount(amount, priceList) {
  if (amount === null) return "-";
  return formatCanonicalPrice(amount, priceList);
}

/** @param {string} productPath */
export function productCategoryFromPath(productPath) {
  const normalized = productPath.replace(/^\/+/u, "");
  const parts = normalized.split("/").filter(Boolean);
  return parts[0] === "products" && parts.length >= 3 ? parts[1] : "";
}

/** @param {string} productPath */
export function slugTitleFromPath(productPath) {
  const fileName = productPath.split("/").pop() ?? productPath;
  const slug = fileName.replace(/\.html$/u, "");
  return humanizeSegment(slug);
}

/** @param {string} value */
export function slugifyProductName(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
}

/**
 * Build canonical HTML for a new `<yuva-product>` fragment bound to `itemId` via `data-item-id`
 * and `<data slot="price">`. Category and price list bindings are inherited from Yuva's folder
 * templates automatically.
 *
 * @param {{ itemId: string, category: string, slug: string, displayName: string }} product
 */
export function buildProductFragmentHtml({ itemId, category, slug, displayName }) {
  const doc = document.implementation.createHTMLDocument("");
  const root = doc.createElement("temel-elements");
  const element = doc.createElement("yuva-product");
  element.setAttribute("data-item-id", itemId);

  const title = doc.createElement("p");
  title.setAttribute("slot", "title");
  title.textContent = displayName;

  const heading = doc.createElement("h1");
  heading.setAttribute("slot", "display-name");
  heading.textContent = displayName;

  const pathData = doc.createElement("data");
  pathData.setAttribute("slot", "path");
  pathData.setAttribute("value", `/products/${category}/${slug}.html`);

  const priceData = doc.createElement("data");
  priceData.setAttribute("slot", "price");
  priceData.setAttribute("value", itemId);

  element.append(title, heading, pathData, priceData);
  root.append(element);
  return root.outerHTML;
}

function humanizeSegment(value) {
  return value
    .split("-")
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

function isProductFragmentPath(documentPath) {
  const normalized = documentPath.replace(/^\/+/u, "");
  if (!normalized.startsWith("products/")) return false;
  if (!normalized.endsWith(".html")) return false;
  if (normalized.endsWith("/page.html") || normalized === "products/page.html") return false;
  if (normalized.includes("/templates/") || normalized.endsWith(".overrides.html")) return false;
  return normalized.split("/").length === 3;
}

/**
 * Discovers Yuva product fragments from the active Editor workspace (`products/<category>/*.html`)
 * and indexes linked products strictly by their `<data slot="price" value="...">` key so removing
 * a product's price slot immediately marks the product as unpriced and the price entry as unlinked.
 * Thumbnail images resolve lazily on demand for visible and selected products.
 */
export class ProductCatalogIndex {
  #onUpdate;
  #bridge = null;
  #allProducts = [];
  #byPriceKey = new Map();
  #bySourceItemId = new Map();
  #byPath = new Map();
  #imageCache = new Map();
  #imageQueue = [];
  #imageQueued = new Set();
  #activeImages = 0;
  #abort = null;
  #notifyFrame = 0;
  #status = "idle";
  #errorMessage = "";

  /** @param {() => void} onUpdate */
  constructor(onUpdate) {
    this.#onUpdate = onUpdate;
  }

  get isReady() {
    return this.#status === "ready";
  }

  get isLoading() {
    return this.#status === "loading";
  }

  get errorMessage() {
    return this.#errorMessage;
  }

  /**
   * First product fragment whose `<data slot="price" value="...">` explicitly references `priceKey`.
   * Never falls back to `data-item-id` alone.
   * @param {string} priceKey
   */
  getLinkedProduct(priceKey) {
    return (this.#byPriceKey.get(priceKey) ?? [])[0] ?? null;
  }

  /**
   * All product fragments whose `<data slot="price" value="...">` explicitly references `priceKey`.
   * @param {string} priceKey
   */
  getLinkedProducts(priceKey) {
    return this.#byPriceKey.get(priceKey) ?? [];
  }

  /**
   * First product fragment carrying `data-item-id === sourceItemId` (informational only; does not
   * imply the product has a `<data slot="price">` slot).
   * @param {string} sourceItemId
   */
  getBySourceItemId(sourceItemId) {
    return (this.#bySourceItemId.get(sourceItemId) ?? [])[0] ?? null;
  }

  /** @param {string} path */
  getByPath(path) {
    return this.#byPath.get(path) ?? null;
  }

  allProducts() {
    return this.#allProducts;
  }

  /**
   * Product fragments that either have no `<data slot="price" value="...">` or reference a price
   * key not present in `pricedKeys`.
   * @param {ReadonlyMap<string, unknown> | ReadonlySet<string>} pricedKeys
   */
  unpricedProducts(pricedKeys) {
    return this.#allProducts.filter(
      (product) => !product.priceKey || !pricedKeys.has(product.priceKey),
    );
  }

  /** @param {string} imageRef */
  getImage(imageRef) {
    return imageRef ? (this.#imageCache.get(imageRef) ?? null) : null;
  }

  /** @param {Record<string, any> | null} bridge */
  connect(bridge) {
    if (!bridge?.listDocuments || !bridge?.readDocument) return;
    const isSameSession =
      this.#bridge?.documentId === bridge.documentId &&
      this.#status !== "idle" &&
      this.#status !== "error";
    this.#bridge = bridge;
    if (isSameSession) return;
    this.reload();
  }

  reload() {
    if (!this.#bridge?.listDocuments || !this.#bridge?.readDocument) return;
    this.#abort?.abort();
    const controller = new AbortController();
    this.#abort = controller;
    this.#status = "loading";
    this.#errorMessage = "";
    this.#scheduleNotify();
    void this.#scanProducts(controller.signal);
  }

  disconnect() {
    this.#abort?.abort();
    this.#abort = null;
    this.#bridge = null;
    cancelAnimationFrame(this.#notifyFrame);
    this.#notifyFrame = 0;
    this.#imageQueue.length = 0;
    this.#imageQueued.clear();
    this.#activeImages = 0;
  }

  /** @param {readonly string[]} imageRefs @param {{ prioritize?: boolean }} [options] */
  requestImages(imageRefs, options = {}) {
    for (const ref of imageRefs) {
      if (!ref || this.#imageCache.has(ref)) continue;
      if (this.#imageQueued.has(ref)) {
        if (options.prioritize) {
          const index = this.#imageQueue.indexOf(ref);
          if (index > 0) {
            this.#imageQueue.splice(index, 1);
            this.#imageQueue.unshift(ref);
          }
        }
        continue;
      }
      this.#imageQueued.add(ref);
      if (options.prioritize) this.#imageQueue.unshift(ref);
      else this.#imageQueue.push(ref);
    }
    this.#drainImages();
  }

  #scheduleNotify() {
    if (this.#notifyFrame !== 0) return;
    this.#notifyFrame = requestAnimationFrame(() => {
      this.#notifyFrame = 0;
      if (this.#abort && !this.#abort.signal.aborted) this.#onUpdate();
    });
  }

  /** @param {AbortSignal} signal */
  async #scanProducts(signal) {
    try {
      const documents = await this.#bridge.listDocuments("products");
      if (signal.aborted) return;
      const productDocs = documents.filter((doc) => isProductFragmentPath(doc.path));
      const nextAll = [];
      const nextByPriceKey = new Map();
      const nextBySourceItemId = new Map();
      const nextByPath = new Map();
      let cursor = 0;
      const workerCount = Math.min(MAX_CONCURRENT_READS, Math.max(1, productDocs.length));
      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (!signal.aborted && cursor < productDocs.length) {
            const doc = productDocs[cursor++];
            const summary = await this.#readProductSummary(doc.path, signal);
            if (!summary) continue;
            nextAll.push(summary);
            nextByPath.set(summary.path, summary);
            if (summary.priceKey) {
              const linked = nextByPriceKey.get(summary.priceKey) ?? [];
              linked.push(summary);
              nextByPriceKey.set(summary.priceKey, linked);
            }
            if (summary.sourceItemId) {
              const sourced = nextBySourceItemId.get(summary.sourceItemId) ?? [];
              sourced.push(summary);
              nextBySourceItemId.set(summary.sourceItemId, sourced);
            }
          }
        }),
      );
      if (signal.aborted) return;
      nextAll.sort((left, right) => left.path.localeCompare(right.path));
      this.#allProducts = nextAll;
      this.#byPriceKey = nextByPriceKey;
      this.#bySourceItemId = nextBySourceItemId;
      this.#byPath = nextByPath;
      this.#status = "ready";
      this.#errorMessage = "";
      this.#scheduleNotify();
    } catch (error) {
      if (signal.aborted) return;
      this.#status = "error";
      this.#errorMessage =
        error instanceof Error ? error.message : "Could not load product catalog.";
      this.#scheduleNotify();
    }
  }

  /** @param {string} documentPath @param {AbortSignal} signal */
  async #readProductSummary(documentPath, signal) {
    try {
      const content = await this.#bridge.readDocument(documentPath);
      if (signal.aborted || !content?.html) return null;
      return parseProductFragmentSummary(documentPath, content.html);
    } catch {
      return null;
    }
  }

  #drainImages() {
    if (!this.#abort || this.#abort.signal.aborted || !this.#bridge?.readDocument) return;
    while (this.#activeImages < MAX_CONCURRENT_READS && this.#imageQueue.length > 0) {
      const ref = this.#imageQueue.shift();
      if (!ref || this.#imageCache.has(ref)) continue;
      this.#activeImages += 1;
      void this.#loadImage(ref, this.#abort.signal);
    }
  }

  /** @param {string} imageRef @param {AbortSignal} signal */
  async #loadImage(imageRef, signal) {
    try {
      const resolved = await resolveImageRef(this.#bridge, imageRef, signal);
      if (signal.aborted) return;
      this.#imageCache.set(imageRef, resolved);
      this.#scheduleNotify();
    } catch {
      if (signal.aborted) return;
      this.#imageCache.set(imageRef, { src: "", alt: "" });
    } finally {
      this.#imageQueued.delete(imageRef);
      this.#activeImages = Math.max(0, this.#activeImages - 1);
      this.#drainImages();
    }
  }
}

/** @param {string} documentPath @param {string} html */
function parseProductFragmentSummary(documentPath, html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const product = doc.querySelector("yuva-product");
  if (!product) return null;
  const priceData = [...product.children].find(
    (node) => node.localName === "data" && node.getAttribute("slot") === "price",
  );
  const priceKey = priceData?.getAttribute("value")?.trim() ?? "";
  const sourceItemId = product.getAttribute("data-item-id")?.trim() ?? "";
  const normalizedPath = `/${documentPath.replace(/^\/+/u, "")}`;
  const category = productCategoryFromPath(normalizedPath);
  const displayName = directSlotText(product, "display-name");
  const title = directSlotText(product, "title");
  const imageSlot = [...product.children].find((node) => node.getAttribute("slot") === "image");
  const directImg = imageSlot
    ? imageSlot.localName === "img"
      ? imageSlot
      : imageSlot.querySelector("img")
    : null;
  const directSrc = directImg?.getAttribute("src") ?? "";
  const imageRef = directSrc ? "" : (imageSlot?.getAttribute("src") ?? "");
  const imageAlt = imageSlot?.getAttribute("alt") ?? directImg?.getAttribute("alt") ?? "";
  return {
    priceKey,
    sourceItemId,
    path: normalizedPath,
    category,
    categoryLabel: CATEGORY_LABELS[category] ?? humanizeSegment(category || "catalog"),
    slugTitle: slugTitleFromPath(normalizedPath),
    displayName,
    title,
    directImageSrc: directSrc,
    imageRef,
    imageAlt,
  };
}

function directSlotText(host, slotName) {
  const child = [...host.children].find((node) => node.getAttribute("slot") === slotName);
  return child?.textContent?.replace(/\s+/gu, " ").trim() ?? "";
}

/** @param {Record<string, any>} bridge @param {string} imageRef @param {AbortSignal} signal */
async function resolveImageRef(bridge, imageRef, signal) {
  if (!imageRef.endsWith(".image.html")) return { src: imageRef, alt: "" };
  const content = await bridge.readDocument(imageRef);
  if (signal.aborted || !content?.html) return { src: "", alt: "" };
  const fragment = new DOMParser().parseFromString(content.html, "text/html");
  const img = fragment.querySelector("img");
  return {
    src: img?.getAttribute("src") ?? "",
    alt: img?.getAttribute("alt") ?? "",
  };
}
