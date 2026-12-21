import { languagePath } from "/@/runtime/language-paths.js";
import { css, html } from "/@/runtime/temel-element.js";

import { StoreElement } from "./shared/store-element.js";
import { addProduct, readCart } from "./shared/store-preferences.js";
import {
  buttonSizeVariables,
  buttonVariantVariables,
} from "/@temel/elements/page-essentials/page-essential-element.js";

const styles = css`
  :host { container-type: normal; }
  button { inline-size: 100%; ${buttonSizeVariables("l")} ${buttonVariantVariables("accent")} }
  button:disabled { pointer-events: none; opacity: 0.55; }
  :host([size="s"]) button { ${buttonSizeVariables("s")} }
  :host([size="m"]) button { ${buttonSizeVariables("m")} }
  :host([size="xl"]) button { ${buttonSizeVariables("xl")} }
  :host([size="xxl"]) button { ${buttonSizeVariables("xxl")} }
  :host([variant="outline"]) button { ${buttonVariantVariables("outline")} }
  :host([variant="quiet"]) button { ${buttonVariantVariables("quiet")} }
  button { display: flex; justify-content: space-between; align-items: center; gap: var(--space-6); border-radius: 0; }
  button::after { content: ""; inline-size: var(--space-4); block-size: var(--space-4); flex: none; background: linear-gradient(currentColor, currentColor) center / 100% var(--border-width-thick) no-repeat, linear-gradient(currentColor, currentColor) center / var(--border-width-thick) 100% no-repeat; transition: rotate var(--dur-base) var(--ease-out); }
  :host(:state(added)) button::after { background: none; border-inline-end: var(--border-width-thick) solid currentColor; border-block-end: var(--border-width-thick) solid currentColor; inline-size: var(--space-3); rotate: 45deg; }
  :host([label-display="hidden"]) > button { inline-size: var(--h-control-lg); block-size: var(--h-control-lg); min-block-size: 0; padding: 0; justify-content: center; border: none; }
  :host([label-display="hidden"]) > button:focus-visible { outline: var(--focus-ring-width) solid #2a1830; outline-offset: var(--space-2); box-shadow: 0 0 0 calc(var(--space-2) + var(--focus-ring-width) + 2px) #f7f5f2; }
  :host([label-display="hidden"]) :is(.label, .pending-label) { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  :host([label-display="hidden"]) > button::after { inline-size: var(--space-7); block-size: var(--space-7); }
  :host([label-display="hidden"]:state(added)) > button::after { inline-size: var(--space-4); block-size: var(--space-6); }
  .pending-label { display: none; }
  :host(:state(pending)) .label { display: none; }
  :host(:state(pending)) .pending-label { display: block; }
  :host(:state(pending)) > button::after { background: none; border: var(--border-width-thick) solid currentColor; border-inline-end-color: transparent; border-radius: var(--radius-pill); rotate: 0deg; animation: saving 700ms linear infinite; }
  :host(:state(pending)) > button { opacity: 1; cursor: progress; }
  :host(:state(pending)) { cursor: progress; }
  .confirmation { position: fixed; inset: auto var(--space-7) var(--space-7) auto; margin: 0; inline-size: min(28rem, calc(100% - 2 * var(--space-7))); max-block-size: calc(100% - 2 * var(--space-7)); overflow: auto; padding: var(--space-8); border: var(--border-width) solid var(--border-default); border-radius: 0; background: var(--surface-overlay); color: var(--text-primary); box-shadow: var(--shadow-dialog); container-type: inline-size; }
  .confirmation-heading { display: flex; align-items: center; gap: var(--space-4); margin: 0 0 var(--space-7); font: var(--weight-semibold) var(--text-xl)/var(--leading-snug) var(--font-ui); }
  .confirmation-heading::before { content: ""; flex: none; inline-size: var(--space-3); block-size: var(--space-5); border-inline-end: var(--border-width-thick) solid var(--accent-text); border-block-end: var(--border-width-thick) solid var(--accent-text); rotate: 45deg; margin-inline: var(--space-2); }
  .product-summary { display: grid; grid-template-columns: clamp(5rem, 25cqi, 7rem) minmax(0, 1fr); gap: var(--space-6); align-items: center; }
  .product-summary > :is(img, temel-picture) { inline-size: 100%; aspect-ratio: 4 / 5; block-size: auto; min-block-size: 0; align-self: start; overflow: clip; object-fit: contain; background: white; padding: var(--space-3); }
  .product-summary temel-picture > picture { display: contents; object-fit: inherit; }
  .product-summary temel-picture > picture > img { display: block; inline-size: 100%; block-size: 100%; object-fit: inherit; }
  .product-summary .title { margin: 0; font: var(--weight-semibold) var(--text-lg)/var(--leading-snug) var(--font-ui); overflow-wrap: anywhere; }
  .quantity { display: flex; justify-content: space-between; gap: var(--space-4); margin-block: var(--space-6) var(--space-7); padding-block-start: var(--space-6); border-block-start: var(--border-width) solid var(--border-subtle); font: var(--type-ui); }
  .quantity-value, .cart-count { font-variant-numeric: tabular-nums; }
  .quantity-value:empty, .cart-count:empty { display: none; }
  .view-cart { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); min-block-size: var(--space-11); padding: var(--space-4) var(--space-6); background: var(--accent); color: var(--text-on-accent); text-decoration: none; font: var(--type-ui-strong); }
  .view-cart:hover { background: var(--accent-hover); }
  .cart-count { min-inline-size: var(--space-7); text-align: end; }
  .confirmation .dismiss { justify-content: center; ${buttonVariantVariables("quiet")} border: none; text-decoration: underline; text-underline-offset: var(--space-2); margin-block-start: var(--space-3); }
  .dismiss::after { display: none; }
  slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .error-message { margin-block-start: var(--space-3); color: var(--status-error); font: var(--type-caption); }
  .error-message:empty { display: none; }
  @keyframes saving { to { rotate: 360deg; } }
  @media (prefers-reduced-motion: no-preference) {
    .confirmation[popover="auto"] { opacity: 0; translate: 0 var(--space-7); transition: opacity var(--dur-slowest) var(--ease-out), translate var(--dur-slowest) var(--ease-out), display var(--dur-slowest) allow-discrete, overlay var(--dur-slowest) allow-discrete; }
    .confirmation[popover="auto"]:popover-open { opacity: 1; translate: 0 0; }
    @starting-style { .confirmation[popover="auto"]:popover-open { opacity: 0; translate: 0 var(--space-7); } }
  }
  @media (prefers-reduced-motion: reduce) {
    button::after { transition: none; animation: none; }
    :host(:state(pending)) > button::after { border-inline-end-color: currentColor; opacity: 0.75; }
  }
`;

const previewTitleTemplate = html`<p class="title"></p>`;

/** An accessible command that adds one product to the visitor's cart. */
export class YuvaAddToCart extends StoreElement {
  static preferenceTopics = Object.freeze(["cart"]);
  static temelSlots = [
    "",
    "pending",
    "added",
    "quantity",
    "view-cart",
    "dismiss",
    "error",
    "provenance",
  ];
  static observedAttributes = ["size", "variant", "disabled", "label-display"];
  static styles = [...super.styles, styles];
  static template = html`
    <button type="button" class="add" aria-controls="cart-confirmation" aria-expanded="false">
      <span class="label"><slot></slot></span>
      <span class="pending-label"><slot name="pending"></slot></span>
      <span class="sr-only product-name"></span>
    </button>
    <div role="status" class="status sr-only" aria-live="polite" aria-atomic="true"></div>
    <div role="alert" class="error-message" aria-atomic="true"></div>
    <div hidden><slot name="error"></slot></div>
    <div id="cart-confirmation" role="dialog" class="confirmation" popover="auto" aria-labelledby="confirmation-heading">
      <p id="confirmation-heading" class="confirmation-heading"><slot name="added"></slot></p>
      <div class="product-summary" hidden></div>
      <div class="quantity">
        <slot name="quantity"></slot>
        <span class="quantity-value"></span>
      </div>
      <a class="view-cart">
        <slot name="view-cart"></slot>
        <span class="cart-count"></span>
      </a>
      <button type="button" class="dismiss"><slot name="dismiss"></slot></button>
    </div>
    <slot name="provenance"></slot>
  `;
  #button;
  #productName;
  #message;
  #errorMessage;
  #confirmation;
  #preview;
  #quantity;
  #cartCount;
  #isPending = false;
  /** @type {"ready" | "pending" | "added" | "error"} */
  #currentStatus = "ready";
  productPath = "";
  /** @type {{title: string, image: Element | null}} */
  productSummary = { title: "", image: null };

  constructor() {
    super();
    this.#button = this.shadowRoot.querySelector(".add");
    this.#productName = this.shadowRoot.querySelector(".product-name");
    this.#message = this.shadowRoot.querySelector(".status");
    this.#errorMessage = this.shadowRoot.querySelector(".error-message");
    this.#confirmation = this.shadowRoot.querySelector("#cart-confirmation");
    this.#preview = this.shadowRoot.querySelector(".product-summary");
    this.#quantity = this.shadowRoot.querySelector(".quantity-value");
    this.#cartCount = this.shadowRoot.querySelector(".cart-count");
    this.shadowRoot
      .querySelector(".view-cart")
      .setAttribute("href", languagePath("/cart/", this.ownerDocument));
    const dismiss = this.shadowRoot.querySelector(".dismiss");
    this.#button.addEventListener("click", this.handleAddClick.bind(this));
    dismiss.addEventListener("click", this.handleDismissClick.bind(this));
    this.#confirmation.addEventListener(
      "toggle",
      this.handleConfirmationToggle.bind(this),
    );
    this.shadowRoot.addEventListener(
      "keydown",
      this.handleConfirmationKeydown.bind(this),
    );
  }

  connectedCallback() {
    super.connectedCallback();
    if (
      this.#currentStatus === "added" &&
      this.#confirmation.getAttribute("popover") === "manual" &&
      !this.#confirmation.matches(":popover-open")
    ) {
      this.#confirmation.showPopover();
    }
  }

  attributeChangedCallback() {
    this.update();
  }

  /** The drawn command state; changing it never adds a product or triggers visitor workflows. */
  get status() {
    return this.#currentStatus;
  }

  /** @param {"ready" | "pending" | "added" | "error"} status */
  set status(status) {
    this.#applyStatus(status);
    if (status === "added") {
      this.#confirmation.setAttribute("popover", "manual");
      if (this.isConnected && !this.#confirmation.matches(":popover-open")) {
        this.#confirmation.showPopover();
      }
    } else {
      this.#closeConfirmation();
    }
    this.update();
  }

  update() {
    if (!this.#button) return;
    const isPending = this.#isPending || this.status === "pending";
    const isStaticallyDisabled =
      this.hasAttribute("disabled") || !this.productPath;
    this.#button.disabled = isStaticallyDisabled;
    if (isPending && !isStaticallyDisabled) {
      this.#button.setAttribute("aria-disabled", "true");
    } else {
      this.#button.removeAttribute("aria-disabled");
    }
    this.#button.setAttribute("aria-busy", String(isPending));
    this.#button.setAttribute(
      "aria-expanded",
      String(this.#confirmation.matches(":popover-open")),
    );
    const title = this.productSummary?.title?.trim() ?? "";
    this.#productName.textContent = title ? `: ${title}` : "";
    if (this.#confirmation.matches(":popover-open")) this.#updateCounts();
  }

  async handleAddClick() {
    if (
      this.#button.disabled ||
      this.#isPending ||
      this.#button.getAttribute("aria-disabled") === "true"
    ) {
      return;
    }
    const wasFocused = this.shadowRoot.activeElement === this.#button;
    this.#isPending = true;
    this.#applyStatus("pending");
    this.#closeConfirmation();
    this.update();
    try {
      await addProduct(this.productPath);
      this.#applyStatus("added");
      const qty =
        readCart().find((item) => item.path === this.productPath)?.quantity ??
        1;
      const addedText = this.text("added");
      const title = this.productSummary?.title?.trim() ?? "";
      this.#message.textContent = addedText
        ? title
          ? `${addedText}: ${title} (${qty})`
          : `${addedText} (${qty})`
        : "";
    } catch (cause) {
      this.#applyStatus("error");
      this.#closeConfirmation();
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
      if (
        wasFocused &&
        this.isConnected &&
        [this, this.ownerDocument.body].includes(
          this.ownerDocument.activeElement,
        )
      ) {
        this.#button.focus({ preventScroll: true });
      }
    }
    if (this.isConnected && this.status === "added") {
      this.#showConfirmation();
    }
  }

  handleDismissClick() {
    if (this.#confirmation.getAttribute("popover") === "manual") return;
    if (this.#confirmation.matches(":popover-open"))
      this.#confirmation.hidePopover();
    this.#button.focus({ preventScroll: true });
  }

  handleConfirmationToggle() {
    this.#button.setAttribute(
      "aria-expanded",
      String(this.#confirmation.matches(":popover-open")),
    );
  }

  disconnectedCallback() {
    if (this.#confirmation.matches(":popover-open"))
      this.#confirmation.hidePopover();
    super.disconnectedCallback();
  }

  handleConfirmationKeydown(event) {
    if (
      event.key !== "Escape" ||
      this.#confirmation.getAttribute("popover") === "manual" ||
      !this.#confirmation.matches(":popover-open")
    ) {
      return;
    }
    event.preventDefault();
    this.handleDismissClick();
  }

  /** @param {"ready" | "pending" | "added" | "error"} status */
  #applyStatus(status) {
    this.#currentStatus = status;
    this.setState("pending", status === "pending");
    this.setState("added", status === "added");
    this.#errorMessage.textContent = status === "error" ? this.text("error") : "";
  }

  #closeConfirmation() {
    if (this.#confirmation.matches(":popover-open")) {
      this.#confirmation.hidePopover();
    }
    this.#confirmation.setAttribute("popover", "auto");
  }

  #showConfirmation() {
    const title = /** @type {HTMLElement} */ (
      previewTitleTemplate.content.firstElementChild.cloneNode(true)
    );
    title.textContent = this.productSummary.title;
    const image = /** @type {Element | null} */ (
      this.productSummary.image?.cloneNode(true) ?? null
    );
    if (image) {
      if (image.localName === "img") image.setAttribute("alt", "");
      else {
        image.setAttribute("alt", "");
        for (const inner of image.querySelectorAll("img")) {
          inner.setAttribute("alt", "");
        }
      }
    }
    this.#preview.replaceChildren(...(image ? [image, title] : [title]));
    this.#preview.hidden = !image && !title.textContent;
    this.#updateCounts();
    this.#confirmation.setAttribute("popover", "auto");
    this.#confirmation.showPopover({ source: this.#button });
  }

  #updateCounts() {
    let items = [];
    try {
      items = readCart();
    } catch {}
    this.#quantity.textContent = String(
      items.find((item) => item.path === this.productPath)?.quantity ?? 0,
    );
    this.#cartCount.textContent = String(
      items.reduce((total, item) => total + item.quantity, 0),
    );
  }
}
customElements.define("yuva-add-to-cart", YuvaAddToCart);
