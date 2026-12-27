import { css, html } from "/@/runtime/temel-element.js";
import { StoreElement } from "./shared/store-element.js";
import { getRuntimePricesStatus, productTax } from "./shared/product-fields.js";
import {
  money,
  readCart,
  readCurrency,
  setQuantity,
} from "./shared/store-preferences.js";
import { CartContentController } from "./shared/cart-content-controller.js";
import "./yuva-cart-line.js";

const documentStyles = css`
  yuva-cart > [slot="empty"] a {
    display: inline-flex; align-items: center; min-block-size: var(--space-11);
    padding-block: var(--space-4); color: var(--text-primary); font: var(--type-ui-strong);
    text-decoration-thickness: var(--border-width); text-underline-offset: var(--space-2);
  }
  yuva-cart > [slot="empty"] a:focus-visible {
    outline: var(--border-width-thick) solid var(--border-focus); outline-offset: var(--space-2);
  }
`;

const styles = css`
  :host { padding: var(--space-11) max(clamp(var(--space-7), 4%, var(--space-11)), calc((100% - 80rem) / 2)) var(--space-13); min-block-size: 50svh; }
  slot:not([name^="provenance"]) { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  ::slotted([slot="heading"]) { font: var(--weight-regular) clamp(var(--text-5xl), 7cqi, var(--text-6xl))/0.96 var(--font-display); letter-spacing: -0.01em; margin-block: 0 var(--space-7); }
  ::slotted([slot="notice"]) { color: var(--text-secondary); }
  ::slotted([slot="empty"]) { display: grid; gap: var(--space-7); max-inline-size: 42ch; padding-block: var(--space-11); }
  .loading[hidden] { display: none; }
  .columns { display: none; }
  .items { list-style: none; padding: 0; margin: var(--space-9) 0 0; border-block-start: var(--border-width) solid var(--text-primary); }
  .items:empty { border: 0; }
  .summary { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-7); padding-block-start: var(--space-8); font: var(--weight-regular) var(--text-xl)/var(--leading-snug) var(--font-ui); }
  .summary .subtotal-value { font: var(--weight-regular) var(--text-4xl)/1 var(--font-display); font-variant-numeric: tabular-nums; margin: 0; }
  .tax { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-7); padding-block-start: var(--space-4); color: var(--text-secondary); font: var(--type-ui); }
  .tax[hidden] { display: none; }
  .tax-value { font-variant-numeric: tabular-nums; }
  .unavailable { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-6); padding-block: var(--space-8); }
  .unavailable span { flex: 1; overflow-wrap: anywhere; }
  .status { margin-block-start: var(--space-5); color: var(--status-error); }
  .status:empty { display: none; }
  @container (min-width: 46rem) {
    .columns { display: grid; grid-template-columns: 7rem minmax(0, 1fr) 7rem 10rem 7rem; column-gap: var(--space-8); margin-block-start: var(--space-9); padding-block-end: var(--space-5); color: var(--text-secondary); font: var(--type-ui); }
    .columns:has(+ .items:empty) { display: none; }
    .columns > :nth-child(1) { grid-column: 1 / 3; }
    .columns > :is(:nth-child(2), :nth-child(4)) { justify-self: end; }
    .columns > :nth-child(3) { justify-self: center; }
    .items { margin-block-start: 0; }
  }
`;

const rowTemplate = html`<li></li>`;
const unavailableTemplate = html`<div class="unavailable"><span></span><button type="button"></button></div>`;
const retryButtonTemplate = html`<button type="button"></button>`;

/** Read saved product documents and compose their cart rows in the browser. */
export class YuvaCart extends StoreElement {
  static temelSlots = [
    "",
    "heading",
    "empty",
    "subtotal",
    "tax",
    "item-label",
    "price-label",
    "quantity-label",
    "total-label",
    "loading",
    "unavailable",
    "content-error",
    "retry",
    "remove",
    "removed",
    "error",
    "notice",
    "provenance",
  ];
  static styles = [...super.styles, styles];
  static template = html`
    <slot name="heading"></slot>
    <slot name="notice"></slot>
    <div tabindex="-1" class="loading" hidden>
      <slot name="loading"></slot>
    </div>
    <div class="empty" tabindex="-1" hidden>
      <slot name="empty"></slot>
    </div>
    <div hidden>
      <slot></slot>
    </div>
    <div class="columns" aria-hidden="true">
      <slot name="item-label"></slot>
      <slot name="price-label"></slot>
      <slot name="quantity-label"></slot>
      <slot name="total-label"></slot>
    </div>
    <ul class="items" role="list"></ul>
    <div hidden>
      <slot name="unavailable"></slot>
      <slot name="content-error"></slot>
      <slot name="retry"></slot>
      <slot name="remove"></slot>
      <slot name="removed"></slot>
      <slot name="error"></slot>
    </div>
    <div class="summary" hidden>
      <span id="subtotal-label"><slot name="subtotal"></slot></span>
      <span class="subtotal-value"></span>
    </div>
    <div class="tax" hidden>
      <span class="tax-note"></span>
      <span class="tax-value"></span>
    </div>
    <div hidden>
      <slot name="tax"></slot>
    </div>
    <div class="status"></div>
    <div class="sr-only live-status" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="sr-only live-alert" role="alert" aria-atomic="true"></div>
    <slot name="provenance"></slot>
  `;
  #empty;
  #summary;
  #total;
  #tax;
  #loading;
  #items;
  #status;
  #liveStatus;
  #liveAlert;
  #wasLoading = false;
  #unresolvedCounter = 0;
  #rowsByPath = new Map();
  #observedLines = new WeakSet();
  #initialReady = Promise.withResolvers();
  #content = new CartContentController({
    ownerDocument: this.ownerDocument,
    onChange: this.update.bind(this),
  });

  /** Resolves once initial saved items and prices settle so later regions wait in order. */
  get ready() {
    return this.#initialReady.promise;
  }

  constructor() {
    super();
    this.#loading = this.shadowRoot.querySelector(".loading");
    this.#empty = this.shadowRoot.querySelector(".empty");
    this.#items = this.shadowRoot.querySelector(".items");
    this.#summary = this.shadowRoot.querySelector(".summary");
    this.#total = this.shadowRoot.querySelector(".summary .subtotal-value");
    this.#tax = this.shadowRoot.querySelector(".tax");
    this.#status = this.shadowRoot.querySelector(".status");
    this.#liveStatus = this.shadowRoot.querySelector(".live-status");
    this.#liveAlert = this.shadowRoot.querySelector(".live-alert");
    this.shadowRoot.addEventListener(
      "cart-item-removed",
      this.handleItemRemoved.bind(this),
    );
  }

  connectedCallback() {
    const root = this.getRootNode();
    if (!root.adoptedStyleSheets.includes(documentStyles)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, documentStyles];
    }
    this.#content.connect();
    super.connectedCallback();
  }

  disconnectedCallback() {
    this.#content.disconnect();
    this.#settleInitialReady();
    super.disconnectedCallback();
  }

  update() {
    if (!this.isConnected) return;
    let items;
    try {
      items = readCart();
    } catch (cause) {
      this.#showStorageFailure(cause);
      return;
    }
    const content = this.#content.synchronize(items.map((item) => item.path));
    const isLoading = content.some((entry) =>
      ["queued", "loading"].includes(entry.status),
    );
    const wasLoadingFocused = this.shadowRoot.activeElement === this.#loading;
    this.#loading.hidden = !isLoading;
    if (isLoading && !this.#wasLoading) {
      this.#liveStatus.textContent = this.text("loading");
    }
    this.#wasLoading = isLoading;
    this.#items.setAttribute("aria-busy", String(isLoading));
    this.#empty.hidden = items.length > 0;
    this.#renderItems(
      content.filter((entry) => !["queued", "loading"].includes(entry.status)),
    );
    this.#updateSubtotal(items, content);
    if (wasLoadingFocused && !isLoading)
      this.#focusItem(this.#items.firstElementChild);
    this.setState("empty", items.length === 0);
    if (!isLoading) this.#settleInitialReady();
  }

  #settleInitialReady() {
    this.#initialReady.resolve();
  }

  /** @param {import("./shared/cart-content-controller.js").CartContent[]} content */
  #renderItems(content) {
    const paths = new Set(content.map((entry) => entry.path));
    let removedFocusIndex = -1;
    const orderedRows = Array.from(this.#items.children);
    for (const [path, row] of this.#rowsByPath) {
      if (paths.has(path)) continue;
      const active = this.shadowRoot.activeElement;
      if (active && row.contains(active)) {
        removedFocusIndex = orderedRows.indexOf(row);
      }
      row.remove();
      this.#rowsByPath.delete(path);
    }
    let previous = null;
    for (const entry of content) {
      let row = this.#rowsByPath.get(entry.path);
      if (!row) {
        row = /** @type {HTMLElement} */ (
          rowTemplate.content.firstElementChild.cloneNode(true)
        );
        this.#rowsByPath.set(entry.path, row);
      }
      const next = previous ? previous.nextSibling : this.#items.firstChild;
      if (next !== row) this.#items.insertBefore(row, next);
      previous = row;
      this.#updateRow(row, entry);
    }
    if (removedFocusIndex >= 0) {
      const remaining = Array.from(this.#items.children);
      const targetRow =
        remaining[Math.min(removedFocusIndex, remaining.length - 1)] ?? null;
      this.#focusItem(targetRow);
    }
  }

  /** @param {HTMLElement} row
   * @param {import("./shared/cart-content-controller.js").CartContent} entry */
  #updateRow(row, entry) {
    const hasFocus = row.contains(this.shadowRoot.activeElement);
    if (entry.status === "ready") {
      if (!this.#observedLines.has(entry.line)) {
        const template = this.field("");
        const populatedSlots = new Set(
          Array.from(entry.line.children, (child) => child.slot),
        );
        const labels = Array.from(template?.children ?? []).filter(
          (child) => !populatedSlots.has(child.slot),
        );
        entry.line.append(...labels.map((child) => child.cloneNode(true)));
        this.#observedLines.add(entry.line);
      }
      if (row.firstChild !== entry.line) row.replaceChildren(entry.line);
      entry.line.update();
    } else {
      if (row.dataset.status !== entry.status) {
        row.replaceChildren(this.#unresolvedItem(entry));
      }
      const message =
        entry.status === "missing" ? "unavailable" : "content-error";
      row.querySelector("span").textContent = this.text(message);
      row.querySelector("button").textContent = this.text("remove");
      const retry = row.querySelector("button + button");
      if (retry) retry.textContent = this.text("retry");
    }
    row.dataset.status = entry.status;
    if (hasFocus && !row.contains(this.shadowRoot.activeElement))
      this.#focusItem(row);
  }

  /** @param {import("./shared/cart-content-controller.js").CartContent} entry */
  #unresolvedItem(entry) {
    const isFailed = entry.status === "failed";
    const isMissing = entry.status === "missing";
    const container = /** @type {HTMLElement} */ (
      unavailableTemplate.content.firstElementChild.cloneNode(true)
    );
    const messageId = `unresolved-message-${++this.#unresolvedCounter}`;
    const message = container.querySelector("span");
    message.id = messageId;
    message.textContent = this.text(
      isMissing ? "unavailable" : "content-error",
    );
    const remove = container.querySelector("button");
    remove.textContent = this.text("remove");
    remove.dataset.path = entry.path;
    remove.setAttribute("aria-describedby", messageId);
    remove.addEventListener("click", this.handleUnavailableRemove.bind(this));
    if (isFailed) {
      const retry = /** @type {HTMLButtonElement} */ (
        retryButtonTemplate.content.firstElementChild.cloneNode(true)
      );
      retry.textContent = this.text("retry");
      retry.dataset.path = entry.path;
      retry.setAttribute("aria-describedby", messageId);
      retry.addEventListener("click", this.handleContentRetry.bind(this));
      container.append(retry);
    }
    return container;
  }

  /** @param {import("./shared/store-preferences.js").CartItem[]} items
   * @param {import("./shared/cart-content-controller.js").CartContent[]} content */
  #updateSubtotal(items, content) {
    const hasContent = content.every((entry) => entry.status === "ready");
    const lines = content.map((entry) => entry.line);
    const hasPrices =
      hasContent && lines.every((line) => line.amount !== null);
    const subtotal = hasPrices
      ? items.reduce(
          (total, item, index) => total + item.quantity * lines[index].amount,
          0,
        )
      : 0;
    const hasSubtotal = hasPrices && Number.isSafeInteger(subtotal);
    this.#total.textContent = hasSubtotal
      ? money(subtotal, readCurrency(this), this)
      : "";
    this.#summary.hidden = items.length === 0 || !hasSubtotal;
    this.#updateTax(this.#summary.hidden ? null : subtotal);
    const isPriceFetchError =
      items.length > 0 &&
      hasContent &&
      !hasPrices &&
      getRuntimePricesStatus() === "error";
    const shouldReport =
      (items.length > 0 && hasPrices && !hasSubtotal) || isPriceFetchError;
    const errorMessage = shouldReport ? this.text("error") : "";
    if (this.#status.textContent !== errorMessage) {
      this.#status.textContent = errorMessage;
      this.#liveAlert.textContent = errorMessage;
    }
  }

  /**
   * How tax applies to the subtotal, with its amount where the prices include a known rate. The
   * amount is taken from the subtotal and rounded once. @param {number | null} subtotal
   */
  #updateTax(subtotal) {
    const currency = readCurrency(this);
    const tax = subtotal === null ? null : productTax(this, currency);
    const hasAmount = tax !== null && tax.rate !== null;
    this.#tax.hidden = tax === null;
    this.#tax.querySelector(".tax-note").textContent = tax?.note ?? "";
    this.#tax.querySelector(".tax-value").textContent = hasAmount
      ? money((subtotal * tax.rate) / (100 + tax.rate), currency, this, 2)
      : "";
  }

  /** @param {Error} cause */
  #showStorageFailure(cause) {
    this.#content.synchronize([]);
    this.#items.replaceChildren();
    this.#rowsByPath.clear();
    this.#empty.hidden = true;
    this.#loading.hidden = true;
    this.#summary.hidden = true;
    this.#updateTax(null);
    const message = this.text("error");
    this.#status.textContent = message;
    this.#liveAlert.textContent = message;
    this.#settleInitialReady();
    this.dispatchEvent(
      new CustomEvent("cart-error", {
        bubbles: true,
        composed: true,
        detail: cause,
      }),
    );
  }

  handleContentRetry(event) {
    this.#content.retry(event.currentTarget.dataset.path);
  }

  async handleUnavailableRemove(event) {
    const row = event.currentTarget.closest("li");
    const rowIndex = row ? Array.from(this.#items.children).indexOf(row) : -1;
    try {
      await setQuantity(event.currentTarget.dataset.path, 0);
      this.#announceRemoval("");
      if (rowIndex >= 0) {
        const remaining = Array.from(this.#items.children);
        const target =
          remaining[Math.min(rowIndex, remaining.length - 1)] ?? null;
        this.#focusItem(target);
      }
    } catch (cause) {
      const message = this.text("error");
      this.#status.textContent = message;
      this.#liveAlert.textContent = message;
      this.dispatchEvent(
        new CustomEvent("cart-error", {
          bubbles: true,
          composed: true,
          detail: cause,
        }),
      );
    }
  }

  handleItemRemoved(event) {
    const title = event?.detail?.title ?? "";
    this.#announceRemoval(title);
    const active = this.shadowRoot.activeElement;
    if (!active || !this.#items.contains(active)) {
      this.#focusItem(this.#items.firstElementChild);
    }
  }

  /** @param {string} title */
  #announceRemoval(title) {
    const removed = this.text("removed");
    this.#liveStatus.textContent =
      removed && title ? `${title}: ${removed}` : removed;
  }

  /** @param {Element | null} row */
  #focusItem(row) {
    const input = row
      ?.querySelector("yuva-cart-line")
      ?.shadowRoot?.querySelector("input");
    const button = row?.querySelector("button");
    const target =
      input ??
      button ??
      (this.#loading.hidden ? this.#empty : this.#loading);
    target.focus();
  }
}
customElements.define("yuva-cart", YuvaCart);
