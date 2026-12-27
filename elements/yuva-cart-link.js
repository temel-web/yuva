import { languagePath } from "/@/runtime/language-paths.js";
import { PageContextLinkController } from "/@/runtime/page-context.js";
import { css, html } from "/@/runtime/temel-element.js";

import {
  buttonSizeVariables,
  buttonVariantVariables,
} from "/@temel/elements/page-essentials/page-essential-element.js";
import { StoreElement } from "./shared/store-element.js";
import { contentLanguage, readCart } from "./shared/store-preferences.js";

/** @typedef {{path: string, title: string, image: Element | null, source: HTMLElement}} CartAddition */

const styles = css`
  :host { container-type: normal; display: inline-block; }
  .destination { display: inline-flex; align-items: center; gap: var(--space-4); padding: var(--space-4); min-block-size: var(--space-11); min-inline-size: var(--space-11); max-inline-size: 100%; color: var(--text-primary); text-decoration: none; font: var(--type-ui-strong); }
  .destination:hover { color: var(--text-link); }
  .destination[aria-current="page"] { background: var(--surface-selected); }
  .destination:hover .label { text-decoration: underline; text-underline-offset: var(--space-2); }
  svg { flex: none; inline-size: var(--space-7); block-size: var(--space-7); fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  .label { max-inline-size: 12ch; overflow-wrap: anywhere; }
  .label slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .count { font: var(--type-ui); font-variant-numeric: tabular-nums; color: var(--text-secondary); }
  @container (max-width: 40rem) {
    .destination { gap: var(--space-3); padding-inline: var(--space-2); }
    .label { position: absolute; inline-size: var(--space-1); block-size: var(--space-1); overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .count { font: var(--type-caption); font-variant-numeric: tabular-nums; }
  }
  .confirmation, .message { position: fixed; inset: auto var(--space-7) var(--space-7) auto; margin: 0; inline-size: min(28rem, calc(100% - 2 * var(--space-7))); max-block-size: calc(100% - 2 * var(--space-7)); overflow: auto; padding: var(--space-8); border: var(--border-width) solid var(--border-default); border-radius: 0; background: var(--surface-overlay); color: var(--text-primary); box-shadow: var(--shadow-dialog); container-type: inline-size; }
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
  .dismiss { ${buttonSizeVariables("l")} ${buttonVariantVariables("quiet")} display: flex; justify-content: center; align-items: center; inline-size: 100%; margin-block-start: var(--space-3); border: none; border-radius: 0; text-decoration: underline; text-underline-offset: var(--space-2); }
  .message { font: var(--type-ui); }
  .message p { margin: 0; }
  .message .error { color: var(--status-error); }
  :is(.confirmation, .message) slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  @media (prefers-reduced-motion: no-preference) {
    .confirmation[popover="auto"] { opacity: 0; translate: 0 var(--space-7); transition: opacity var(--dur-slowest) var(--ease-out), translate var(--dur-slowest) var(--ease-out), display var(--dur-slowest) allow-discrete, overlay var(--dur-slowest) allow-discrete; }
    .confirmation[popover="auto"]:popover-open { opacity: 1; translate: 0 0; }
    @starting-style { .confirmation[popover="auto"]:popover-open { opacity: 0; translate: 0 var(--space-7); } }
  }
`;

const previewTitleTemplate = html`<p class="title"></p>`;

/**
 * The cart destination and its live quantity count. It also holds the cart's messages for the whole
 * page and confirms every product a visitor adds.
 */
export class YuvaCartLink extends StoreElement {
  static preferenceTopics = Object.freeze(["cart"]);
  static observedAttributes = ["href"];
  static styles = [...super.styles, styles];
  static template = html`
    <a class="destination">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M5 7h14l1 14H4L5 7ZM8 8V6a4 4 0 0 1 8 0v2"></path>
      </svg>
      <span class="label"><slot></slot></span>
      <span class="count" aria-hidden="true"></span>
      <span class="accessible-count sr-only"></span>
    </a>
    <div role="status" class="announcement sr-only" aria-live="polite" aria-atomic="true"></div>
    <div class="message" popover="manual">
      <p class="pending"><slot name="pending"></slot></p>
      <p class="error"><slot name="error"></slot></p>
    </div>
    <div role="dialog" class="confirmation" popover="auto" aria-labelledby="confirmation-heading">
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
  #link;
  #count;
  #accessibleCount;
  #pageContextLinks;
  #announcement;
  #message;
  #confirmation;
  #preview;
  #viewCart;
  #quantity;
  #cartCount;
  /** @type {CartAddition | null} */
  #addition = null;
  /** @type {"ready" | "pending" | "added" | "error"} */
  #status = "ready";
  constructor() {
    super();
    this.#link = this.shadowRoot.querySelector(".destination");
    this.#count = this.shadowRoot.querySelector(".count");
    this.#accessibleCount = this.shadowRoot.querySelector(".accessible-count");
    this.#announcement = this.shadowRoot.querySelector(".announcement");
    this.#message = this.shadowRoot.querySelector(".message");
    this.#confirmation = this.shadowRoot.querySelector(".confirmation");
    this.#preview = this.shadowRoot.querySelector(".product-summary");
    this.#viewCart = this.shadowRoot.querySelector(".view-cart");
    this.#quantity = this.shadowRoot.querySelector(".quantity-value");
    this.#cartCount = this.shadowRoot.querySelector(".cart-count");
    this.#pageContextLinks = new PageContextLinkController(this);
    this.shadowRoot
      .querySelector(".dismiss")
      .addEventListener("click", this.handleDismissClick.bind(this));
    this.#confirmation.addEventListener(
      "beforetoggle",
      this.handleConfirmationToggle.bind(this),
    );
  }
  connectedCallback() {
    super.connectedCallback();
    this.#syncPageContextLink();
    this.#drawStatus();
  }
  disconnectedCallback() {
    this.#closeMessages();
    this.#pageContextLinks.disconnect();
    super.disconnectedCallback();
  }
  attributeChangedCallback() {
    this.update();
  }
  update() {
    if (!this.#link) return;
    const href = languagePath(
      this.getAttribute("href") ?? "/cart/",
      this.ownerDocument,
    );
    this.#link.href = href;
    this.#viewCart.href = href;
    if (this.isConnected) this.#syncPageContextLink();
    let items = [];
    try {
      items = readCart();
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
    }
    const count = items.reduce((total, item) => total + item.quantity, 0);
    const formatter = new Intl.NumberFormat(contentLanguage(this) || undefined, {
      notation: "compact",
      maximumSignificantDigits: 2,
      useGrouping: false,
    });
    this.#count.textContent =
      count < 1000 ? String(count) : formatter.format(count);
    this.#accessibleCount.textContent = ` (${count})`;
    this.setState("empty", count === 0);
    const isConfirming = this.#addition !== null || this.#status === "added";
    this.#cartCount.textContent = isConfirming ? String(count) : "";
    this.#quantity.textContent = isConfirming ? String(this.#addedQuantity(items)) : "";
  }

  /**
   * Announce and show a product a visitor just added, beside the button that added it in the tab
   * order.
   * @param {CartAddition} addition
   */
  confirmAddition(addition) {
    this.#addition = addition;
    this.update();
    const added = this.text("added");
    const product = `${addition.title} (${this.#quantity.textContent})`.trim();
    this.#announcement.textContent = added ? `${added} ${product}` : "";
    this.#renderPreview(addition);
    this.#confirmation.showPopover({ source: addition.source });
  }

  closeConfirmation() {
    if (this.#confirmation.matches(":popover-open")) this.#confirmation.hidePopover();
  }

  /**
   * The message drawn without a visitor's action. Changing it adds no product and leaves the focus
   * where it is.
   */
  get status() {
    return this.#status;
  }

  /** @param {"ready" | "pending" | "added" | "error"} status */
  set status(status) {
    this.#closeMessages();
    this.#status = status;
    this.#confirmation.setAttribute("popover", status === "added" ? "manual" : "auto");
    this.update();
    if (this.isConnected) this.#drawStatus();
  }

  #drawStatus() {
    if (this.#status === "ready") return;
    if (this.#status === "added") {
      this.#confirmation.showPopover();
      return;
    }
    this.#message.querySelector(".pending").hidden = this.#status !== "pending";
    this.#message.querySelector(".error").hidden = this.#status !== "error";
    this.#message.showPopover();
  }

  #closeMessages() {
    this.closeConfirmation();
    if (this.#message.matches(":popover-open")) this.#message.hidePopover();
  }

  /**
   * Return the focus from the closing confirmation to the button that added the product. Chromium
   * does not do so for a button in another shadow tree.
   * @param {Event} event
   */
  handleConfirmationToggle(event) {
    const isClosing = /** @type {ToggleEvent} */ (event).newState === "closed";
    if (isClosing && this.#confirmation.contains(this.shadowRoot.activeElement)) {
      this.#addition?.source.focus({ preventScroll: true });
    }
  }

  handleDismissClick() {
    if (this.#status === "added") return;
    this.closeConfirmation();
    this.#addition?.source.focus({ preventScroll: true });
  }

  /** @param {readonly import("./shared/store-preferences.js").CartItem[]} items */
  #addedQuantity(items) {
    return items.find((item) => item.path === this.#addition?.path)?.quantity ?? 0;
  }

  /** @param {CartAddition} addition */
  #renderPreview({ title, image }) {
    const heading = /** @type {HTMLElement} */ (
      previewTitleTemplate.content.firstElementChild.cloneNode(true)
    );
    heading.textContent = title;
    const photo = /** @type {Element | null} */ (image?.cloneNode(true) ?? null);
    for (const picture of photo ? [photo, ...photo.querySelectorAll("img")] : []) {
      picture.setAttribute("alt", "");
    }
    this.#preview.replaceChildren(...(photo ? [photo, heading] : [heading]));
    this.#preview.hidden = !photo && !title;
  }

  #syncPageContextLink() {
    try {
      this.#pageContextLinks.update();
    } catch (error) {
      if (error?.code !== "page_context_unavailable" && error?.code !== "page_context_invalid") {
        throw error;
      }
    }
  }
}
customElements.define("yuva-cart-link", YuvaCartLink);
