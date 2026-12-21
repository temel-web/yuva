import { languagePath } from "/@/runtime/language-paths.js";
import { PageContextLinkController } from "/@/runtime/page-context.js";
import { css, html } from "/@/runtime/temel-element.js";

import { StoreElement } from "./shared/store-element.js";
import { contentLanguage, readCart } from "./shared/store-preferences.js";

const styles = css`
  :host { container-type: normal; display: inline-block; }
  a { display: inline-flex; align-items: center; gap: var(--space-4); padding: var(--space-4); min-block-size: var(--space-11); min-inline-size: var(--space-11); max-inline-size: 100%; color: var(--text-primary); text-decoration: none; font: var(--type-ui-strong); }
  a:hover { color: var(--text-link); }
  a[aria-current="page"] { background: var(--surface-selected); }
  a:hover .label { text-decoration: underline; text-underline-offset: var(--space-2); }
  svg { flex: none; inline-size: var(--space-7); block-size: var(--space-7); fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
  .label { max-inline-size: 12ch; overflow-wrap: anywhere; }
  .label slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .count { font: var(--type-ui); font-variant-numeric: tabular-nums; color: var(--text-secondary); }
  @container (max-width: 40rem) {
    a { gap: var(--space-3); padding-inline: var(--space-2); }
    .label { position: absolute; inline-size: var(--space-1); block-size: var(--space-1); overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .count { font: var(--type-caption); font-variant-numeric: tabular-nums; }
  }
`;

/** The cart destination and its live quantity count. */
export class YuvaCartLink extends StoreElement {
  static preferenceTopics = Object.freeze(["cart"]);
  static observedAttributes = ["href"];
  static styles = [...super.styles, styles];
  static template = html`
    <a>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M5 7h14l1 14H4L5 7ZM8 8V6a4 4 0 0 1 8 0v2"></path>
      </svg>
      <span class="label"><slot></slot></span>
      <span class="count" aria-hidden="true"></span>
      <span class="sr-only"></span>
    </a>
    <slot name="provenance"></slot>
  `;
  #link;
  #count;
  #accessibleCount;
  #pageContextLinks;
  constructor() {
    super();
    this.#link = this.shadowRoot.querySelector("a");
    this.#count = this.shadowRoot.querySelector(".count");
    this.#accessibleCount = this.shadowRoot.querySelector(".sr-only");
    this.#pageContextLinks = new PageContextLinkController(this);
  }
  connectedCallback() {
    super.connectedCallback();
    this.#syncPageContextLink();
  }
  disconnectedCallback() {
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
