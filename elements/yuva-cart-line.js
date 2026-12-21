import { css, html } from "/@/runtime/temel-element.js";
import { StoreElement } from "./shared/store-element.js";
import {
  PRICE_LABEL_SLOTS,
  PRODUCT_FIELDS,
  productAmount,
  productPageHref,
  productPath,
  showPrice,
} from "./shared/product-fields.js";
import {
  readCart,
  setQuantity,
  changeQuantity,
  money,
  readCurrency,
} from "./shared/store-preferences.js";

const styles = css`
  :host { padding-block: var(--space-8); border-block-end: var(--border-width) solid var(--border-subtle); }
  :host(:not(:state(in-cart))) { display: none; }
  .line { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) auto; gap: var(--space-5) var(--space-7); align-items: start; }
  .image { grid-row: span 3; isolation: isolate; background: light-dark(#e3e0da, #d8d3cb); aspect-ratio: 1; overflow: clip; }
  .image slot { display: block; inline-size: 100%; block-size: 100%; }
  ::slotted(:is(img, temel-picture)) { box-sizing: border-box; aspect-ratio: 1; object-fit: contain; padding: var(--space-4); mix-blend-mode: multiply; }
  .copy { grid-column: 2 / -1; display: grid; gap: var(--space-2); justify-items: start; }
  .copy slot, .status slot, slot.unit, .controls slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  button slot { display: inline-block; }
  ::slotted([slot="title"]) { font: inherit; margin: 0; }
  ::slotted([slot="brand"]) { color: var(--text-secondary); font: var(--type-ui); }
  .title-link { color: var(--text-primary); font: var(--weight-semibold) var(--text-lg)/var(--leading-snug) var(--font-ui); text-decoration: none; }
  .title-link:hover { text-decoration: underline; text-underline-offset: 0.2em; }
  .title-link span { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  ::slotted([slot="display-name"]) { font: inherit; margin: 0; }
  .copy button[value="remove"] { min-block-size: var(--h-control); padding: 0; background: transparent; border: 0; color: var(--text-secondary); font: var(--type-ui); text-decoration: underline; text-underline-offset: var(--space-2); }
  .copy button[value="remove"]:hover { color: var(--text-primary); }
  .unit { grid-column: 2; align-self: center; color: var(--text-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; margin: 0; }
  .unit[hidden] { display: none; }
  .controls { grid-column: 2; display: flex; align-items: center; }
  .controls button, .controls input { border-radius: 0; }
  .controls button { inline-size: var(--h-control); padding: 0; }
  .controls button[aria-busy="true"] { cursor: progress; }
  input { inline-size: 3.5rem; border-inline: 0; background: var(--surface-input); color: var(--text-primary); text-align: center; font-variant-numeric: tabular-nums; appearance: textfield; }
  input[aria-invalid="true"] { border-color: var(--status-error); }
  input::-webkit-inner-spin-button, input::-webkit-outer-spin-button { appearance: none; margin: 0; }
  .total { grid-column: 3; grid-row: 2 / span 2; align-self: center; justify-self: end; font: var(--weight-semibold) var(--text-lg)/var(--leading-snug) var(--font-ui); font-variant-numeric: tabular-nums; margin: 0; }
  .status { grid-column: 2 / -1; }
  .status.is-error { color: var(--status-error); }
  .status:empty { display: none; }
  @container (min-width: 46rem) {
    .line { grid-template-columns: 7rem minmax(0, 1fr) 7rem 10rem 7rem; column-gap: var(--space-8); align-items: center; }
    .image { grid-row: auto; }
    .copy { grid-column: 2; }
    .unit { grid-column: 3; justify-self: end; color: var(--text-primary); }
    .controls { grid-column: 4; justify-self: center; }
    .total { grid-column: 5; grid-row: auto; }
  }
`;

export function getReferences() {
  return {
    source: {
      fields: [
        "path",
        "image",
        "title",
        "display-name",
        "category",
        "brand",
        "price",
      ],
      headingTag: "h2",
      targets: ["yuva-product"],
    },
  };
}

/** One projected product with cart-owned quantity and removal controls. */
export class YuvaCartLine extends StoreElement {
  static temelSlots = [
    ...PRODUCT_FIELDS,
    ...PRICE_LABEL_SLOTS,
    "display-name",
    "quantity",
    "increase",
    "decrease",
    "increase-label",
    "decrease-label",
    "remove",
    "updated",
    "error",
    "provenance",
  ];
  static styles = [...super.styles, styles];
  static template = html`
    <div class="line">
      <div class="image"><slot name="image"></slot></div>
      <div class="copy">
        <a class="title-link">
          <span id="display-name" class="display-name"><slot name="display-name"></slot></span>
          <span id="catalogue-title" class="catalogue-title"><slot name="title"></slot></span>
        </a>
        <slot name="brand"></slot>
        <button type="button" value="remove" aria-labelledby="remove-label catalogue-title">
          <span id="remove-label"><slot name="remove"></slot></span>
        </button>
      </div>
      <slot name="price" class="unit"></slot>
      <p class="unit" data-price hidden></p>
      <div class="controls">
        <span id="quantity-label" class="sr-only"><slot name="quantity"></slot></span>
        <span id="decrease-label" class="sr-only"><slot name="decrease-label"></slot></span>
        <span id="increase-label" class="sr-only"><slot name="increase-label"></slot></span>
        <button type="button" value="decrease" aria-labelledby="decrease-label catalogue-title">
          <span aria-hidden="true"><slot name="decrease"></slot></span>
        </button>
        <input type="number" min="1" step="1" aria-labelledby="quantity-label catalogue-title">
        <button type="button" value="increase" aria-labelledby="increase-label catalogue-title">
          <span aria-hidden="true"><slot name="increase"></slot></span>
        </button>
      </div>
      <p class="total"></p>
      <div id="line-status" role="status" aria-live="polite" aria-atomic="true" class="status"></div>
    </div>
    <div hidden>
      <slot name="regular-price-label"></slot>
      <slot name="reduced-price-label"></slot>
      <slot name="price-error"></slot>
    </div>
    <slot name="provenance"></slot>
  `;
  #input;
  #decrease;
  #increase;
  #remove;
  #total;
  #status;
  #displayNameWrap;
  #catalogueTitleWrap;
  #isPending = false;
  #titleLink;
  constructor() {
    super();
    this.#titleLink = this.shadowRoot.querySelector(".title-link");
    this.#displayNameWrap = this.shadowRoot.querySelector("#display-name");
    this.#catalogueTitleWrap = this.shadowRoot.querySelector("#catalogue-title");
    this.#remove = this.shadowRoot.querySelector('button[value="remove"]');
    this.#decrease = this.shadowRoot.querySelector('button[value="decrease"]');
    this.#input = this.shadowRoot.querySelector("input");
    this.#increase = this.shadowRoot.querySelector('button[value="increase"]');
    this.#total = this.shadowRoot.querySelector(".total");
    this.#status = this.shadowRoot.querySelector(".status");
    this.shadowRoot.addEventListener(
      "click",
      this.handleQuantityClick.bind(this),
    );
    this.#input.addEventListener(
      "change",
      this.handleQuantityChange.bind(this),
    );
  }

  get productPath() {
    return productPath(this);
  }
  get quantity() {
    return (
      readCart().find((item) => item.path === this.productPath)?.quantity ?? 0
    );
  }
  get amount() {
    return productAmount(this);
  }

  update() {
    const hasDisplayName = Boolean(this.text("display-name"));
    const activeTitleId = hasDisplayName ? "display-name" : "catalogue-title";
    this.#displayNameWrap.hidden = !hasDisplayName;
    this.#catalogueTitleWrap.hidden = hasDisplayName;
    this.#titleLink.setAttribute("aria-labelledby", activeTitleId);
    this.#remove.setAttribute("aria-labelledby", `remove-label ${activeTitleId}`);
    this.#decrease.setAttribute("aria-labelledby", `decrease-label ${activeTitleId}`);
    this.#input.setAttribute("aria-labelledby", `quantity-label ${activeTitleId}`);
    this.#increase.setAttribute("aria-labelledby", `increase-label ${activeTitleId}`);
    const path = this.productPath;
    if (path) this.#titleLink.setAttribute("href", productPageHref(this));
    else this.#titleLink.removeAttribute("href");
    const quantity =
      readCart().find((item) => item.path === path)?.quantity ?? 0;
    this.setState("in-cart", quantity > 0);
    this.#input.value = String(quantity);
    this.#input.readOnly = this.#isPending;
    this.#input.setAttribute("aria-busy", String(this.#isPending));
    const isDecreaseDisabled = this.#isPending || quantity <= 1;
    this.#decrease.setAttribute("aria-disabled", String(isDecreaseDisabled));
    this.#decrease.setAttribute("aria-busy", String(this.#isPending));
    this.#increase.setAttribute("aria-disabled", String(this.#isPending));
    this.#increase.setAttribute("aria-busy", String(this.#isPending));
    this.#remove.setAttribute("aria-disabled", String(this.#isPending));
    this.#remove.setAttribute("aria-busy", String(this.#isPending));
    if (!this.#isPending && quantity === 0) {
      this.#clearValidationError();
      this.#status.textContent = "";
      this.#status.classList.remove("is-error");
    }
    const currency = readCurrency(this);
    showPrice(this, { currency });
    const amount = productAmount(this, currency);
    const total = amount === null ? NaN : amount * quantity;
    this.#total.textContent = Number.isSafeInteger(total)
      ? money(total, currency, this)
      : "";
  }

  async handleQuantityClick(event) {
    const button = event
      .composedPath()
      .find((entry) => entry instanceof HTMLButtonElement);
    if (!button) return;
    if (this.#isPending || button.getAttribute("aria-disabled") === "true") {
      return;
    }
    const wasDecreaseFocused = this.shadowRoot.activeElement === this.#decrease;
    const previousQuantity = this.quantity;
    const change =
      button.value === "remove"
        ? { quantity: 0 }
        : { delta: button.value === "increase" ? 1 : -1 };
    await this.#commitQuantity(change);
    if (
      button.value === "decrease" &&
      wasDecreaseFocused &&
      previousQuantity === 2 &&
      this.quantity === 1
    ) {
      this.#input.focus({ preventScroll: true });
    }
  }

  async handleQuantityChange() {
    if (this.#isPending) return;
    if (!this.#input.checkValidity()) {
      this.#input.setAttribute("aria-invalid", "true");
      this.#input.setAttribute("aria-describedby", "line-status");
      this.#status.classList.add("is-error");
      this.#status.textContent = this.text("error");
      this.#input.reportValidity();
      return;
    }
    this.#clearValidationError();
    await this.#commitQuantity({ quantity: this.#input.valueAsNumber });
  }

  #clearValidationError() {
    this.#input.removeAttribute("aria-invalid");
    this.#input.removeAttribute("aria-describedby");
  }

  async #commitQuantity(change) {
    const productTitle = this.text("display-name") || this.text("title");
    this.#isPending = true;
    this.update();
    try {
      if ("delta" in change)
        await changeQuantity(this.productPath, change.delta);
      else await setQuantity(this.productPath, change.quantity);
      this.#clearValidationError();
      this.#status.classList.remove("is-error");
      const updated = this.text("updated");
      this.#status.textContent =
        updated && productTitle ? `${updated} ${productTitle}` : updated;
      if (change.quantity === 0)
        this.dispatchEvent(
          new CustomEvent("cart-item-removed", {
            bubbles: true,
            composed: true,
            detail: { path: this.productPath, title: productTitle },
          }),
        );
    } catch (cause) {
      this.#input.setAttribute("aria-invalid", "true");
      this.#input.setAttribute("aria-describedby", "line-status");
      this.#status.classList.add("is-error");
      this.#status.textContent = this.text("error");
      this.dispatchEvent(
        new CustomEvent("cart-error", {
          bubbles: true,
          composed: true,
          detail: cause,
        }),
      );
    } finally {
      this.#isPending = false;
      this.update();
    }
  }
}
customElements.define("yuva-cart-line", YuvaCartLine);
