import { css, html } from "/@/runtime/temel-element.js";

import { CART_LINK_TAG, pageElement, pageText } from "./shared/page-texts.js";
import { StoreElement } from "./shared/store-element.js";
import { addProduct } from "./shared/store-preferences.js";
import {
  buttonSizeVariables,
  buttonVariantVariables,
} from "/@temel/elements/page-essentials/page-essential-element.js";
import "./yuva-cart-link.js";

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
  :host(:state(pending)) .label:has(+ .pending-label:not(:empty)) { display: none; }
  :host(:state(pending)) .pending-label { display: block; }
  :host(:state(pending)) > button::after { background: none; border: var(--border-width-thick) solid currentColor; border-inline-end-color: transparent; border-radius: var(--radius-pill); rotate: 0deg; animation: saving 700ms linear infinite; }
  :host(:state(pending)) > button { opacity: 1; cursor: progress; }
  :host(:state(pending)) { cursor: progress; }
  slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .error-message { margin-block-start: var(--space-3); color: var(--status-error); font: var(--type-caption); }
  .error-message:empty { display: none; }
  @keyframes saving { to { rotate: 360deg; } }
  @media (prefers-reduced-motion: reduce) {
    button::after { transition: none; animation: none; }
    :host(:state(pending)) > button::after { border-inline-end-color: currentColor; opacity: 0.75; }
  }
`;

/**
 * An accessible command that adds one product to the visitor's cart. The page's cart link holds its
 * messages and confirms the added product.
 */
export class YuvaAddToCart extends StoreElement {
  static preferenceTopics = Object.freeze([]);
  static temelSlots = ["", "provenance"];
  static observedAttributes = ["size", "variant", "disabled", "label-display"];
  static styles = [...super.styles, styles];
  static template = html`
    <button type="button" class="add" aria-haspopup="dialog">
      <span class="label"><slot></slot></span>
      <span class="pending-label"></span>
    </button>
    <div role="alert" class="error-message" aria-atomic="true"></div>
    <slot name="provenance"></slot>
  `;
  #button;
  #pendingLabel;
  #errorMessage;
  /** @type {"ready" | "pending" | "added" | "error"} */
  #status = "ready";
  productPath = "";
  /** @type {{title: string, image: Element | null}} */
  productSummary = { title: "", image: null };

  constructor() {
    super();
    this.#button = this.shadowRoot.querySelector(".add");
    this.#pendingLabel = this.shadowRoot.querySelector(".pending-label");
    this.#errorMessage = this.shadowRoot.querySelector(".error-message");
    this.#button.addEventListener("click", this.handleAddClick.bind(this));
  }

  attributeChangedCallback() {
    this.update();
  }

  update() {
    if (!this.#button) return;
    const isPending = this.#status === "pending";
    const isStaticallyDisabled =
      this.hasAttribute("disabled") || !this.productPath;
    this.#button.disabled = isStaticallyDisabled;
    if (isPending && !isStaticallyDisabled) {
      this.#button.setAttribute("aria-disabled", "true");
    } else {
      this.#button.removeAttribute("aria-disabled");
    }
    this.#button.setAttribute("aria-busy", String(isPending));
    this.#pendingLabel.textContent = isPending
      ? pageText(this, CART_LINK_TAG, "pending")
      : "";
    this.#nameButton(this.#pendingLabel.textContent || this.text(""));
  }

  /** Name the product too, since a page has one button for each. @param {string} label */
  #nameButton(label) {
    const title = this.productSummary.title.trim();
    if (label && title) this.#button.setAttribute("aria-label", `${label}: ${title}`);
    else this.#button.removeAttribute("aria-label");
  }

  async handleAddClick() {
    if (this.#button.disabled || this.#status === "pending") return;
    const cartLink = /** @type {import("./yuva-cart-link.js").YuvaCartLink | null} */ (
      pageElement(this, CART_LINK_TAG)
    );
    const wasFocused = this.shadowRoot.activeElement === this.#button;
    this.#applyStatus("pending");
    cartLink?.closeConfirmation();
    this.update();
    try {
      await addProduct(this.productPath);
      this.#applyStatus("added");
    } catch (cause) {
      this.#applyStatus("error");
      this.dispatchEvent(
        new CustomEvent("cart-error", {
          bubbles: true,
          composed: true,
          detail: cause,
        }),
      );
    } finally {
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
    if (this.isConnected && this.#status === "added") {
      cartLink?.confirmAddition({
        ...this.productSummary,
        path: this.productPath,
        source: this.#button,
      });
    }
  }

  /** @param {"ready" | "pending" | "added" | "error"} status */
  #applyStatus(status) {
    this.#status = status;
    this.setState("pending", status === "pending");
    this.setState("added", status === "added");
    this.#errorMessage.textContent =
      status === "error" ? pageText(this, CART_LINK_TAG, "error") : "";
  }
}
customElements.define("yuva-add-to-cart", YuvaAddToCart);
