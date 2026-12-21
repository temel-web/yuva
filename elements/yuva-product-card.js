import { css, html } from "/@/runtime/temel-element.js";
import { StoreElement } from "./shared/store-element.js";
import {
  PRICE_LABEL_SLOTS,
  PRODUCT_FIELDS,
  productPageHref,
  productPath,
  showPrice,
} from "./shared/product-fields.js";
import { isRoomPhotograph } from "./shared/photograph-kind.js";
import "./yuva-add-to-cart.js";

const styles = css`
  :host { display: flex; flex-direction: column; background: transparent; }
  :host(:focus-visible) { outline: var(--focus-ring-width) solid var(--border-focus); outline-offset: var(--space-2); }
  .item { display: flex; flex-direction: column; flex: 1 1 auto; min-block-size: 0; }
  .card { display: grid; grid-template-rows: minmax(0, 1fr) auto; flex: 1 1 auto; min-block-size: 0; }
  .image-link { grid-area: 1 / 1; display: block; position: relative; min-inline-size: 0; isolation: isolate; background: light-dark(#e3e0da, #d8d3cb); aspect-ratio: 4 / 5; overflow: clip; }
  .image-link slot { display: block; inline-size: 100%; block-size: 100%; }
  ::slotted(:is(img, temel-picture)) { position: absolute; inset: 0; box-sizing: border-box; inline-size: 100%; block-size: 100%; object-fit: contain; padding: var(--space-8); mix-blend-mode: multiply; transition: transform var(--dur-slowest) var(--ease-out); }
  :host(:state(room)) ::slotted(:is(img, temel-picture)) { object-fit: cover; padding: 0; mix-blend-mode: normal; }
  .action { grid-area: 1 / 1; align-self: end; justify-self: end; margin: var(--space-6); z-index: 1; }
  .action slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .heading { grid-area: 2 / 1; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-2) var(--space-6); align-items: baseline; padding-block-start: var(--space-7); }
  .meta { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: var(--space-3) var(--space-5); font: var(--type-ui); font-size: var(--text-sm); color: var(--text-secondary); }
  .meta slot, slot.price { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .title-link { display: inline-flex; align-items: center; min-block-size: max(var(--h-control-sm), 24px); color: var(--text-primary); text-decoration: none; font: var(--weight-semibold) var(--text-lg)/var(--leading-snug) var(--font-ui); text-wrap: pretty; }
  .title-link:hover { text-decoration: underline; text-underline-offset: 0.2em; }
  .title-link span, .title-link slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  ::slotted(:is([slot="title"], [slot^="title@"], [slot="display-name"], [slot^="display-name@"])) { margin: 0; font: inherit; }
  .price { align-self: start; margin: 0; font: var(--weight-medium) var(--text-md)/var(--leading-snug) var(--font-ui); font-variant-numeric: tabular-nums; white-space: nowrap; }
  @container (max-width: 14rem) { .heading { grid-template-columns: minmax(0, 1fr); } }
  @container (min-width: 28rem) {
    .image-link { aspect-ratio: auto; min-block-size: 20rem; }
    .title-link { font: var(--weight-regular) var(--text-3xl)/1.1 var(--font-display); }
    .price { font-size: var(--text-xl); }
    .meta { font-size: var(--text-ui); }
  }
  @media (prefers-reduced-motion: no-preference) {
    :host(:hover) .image-link slot::slotted(:is(img, temel-picture)),
    :host(:focus-within) .image-link slot::slotted(:is(img, temel-picture)) { transform: scale(1.04); }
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
      imageAttributes: { loading: "lazy" },
      targets: ["yuva-product"],
    },
  };
}

/** A compact projection of one product's source fields. */
export class YuvaProductCard extends StoreElement {
  static preferenceTopics = Object.freeze(["currency"]);
  static temelSlots = [
    ...PRODUCT_FIELDS,
    ...PRICE_LABEL_SLOTS,
    "display-name",
    "action",
    "provenance",
  ];
  static styles = [...super.styles, styles];
  static template = html`
    <div class="item">
      <article class="card" aria-labelledby="catalogue-title">
        <a class="image-link" tabindex="-1" aria-hidden="true">
          <slot name="image"></slot>
        </a>
        <div class="heading">
          <a class="title-link" aria-labelledby="catalogue-title">
            <span id="display-name" class="display-name"><slot name="display-name"></slot></span>
            <span id="catalogue-title" class="catalogue-title"><slot name="title"></slot></span>
          </a>
          <slot name="price" class="price"></slot>
          <p class="price" data-price hidden></p>
          <div class="meta">
            <slot name="brand"></slot>
            <slot name="category"></slot>
          </div>
        </div>
        <div class="action">
          <slot name="action"></slot>
        </div>
      </article>
    </div>
    <div hidden>
      <slot name="regular-price-label"></slot>
      <slot name="reduced-price-label"></slot>
      <slot name="price-error"></slot>
    </div>
    <slot name="provenance"></slot>
  `;
  #item;
  #card;
  #link;
  #titleLink;
  #displayNameWrap;
  #catalogueTitleWrap;

  constructor() {
    super();
    this.#item = this.shadowRoot.querySelector(".item");
    this.#card = this.shadowRoot.querySelector(".card");
    this.#link = this.shadowRoot.querySelector(".image-link");
    this.#titleLink = this.shadowRoot.querySelector(".title-link");
    this.#displayNameWrap = this.shadowRoot.querySelector("#display-name");
    this.#catalogueTitleWrap = this.shadowRoot.querySelector("#catalogue-title");
  }

  /** @param {boolean} isListItem */
  setListItem(isListItem) {
    if (isListItem) this.#item.setAttribute("role", "listitem");
    else this.#item.removeAttribute("role");
  }

  update() {
    const hasDisplayName = Boolean(this.text("display-name"));
    const activeTitleId = hasDisplayName ? "display-name" : "catalogue-title";
    this.#displayNameWrap.hidden = !hasDisplayName;
    this.#catalogueTitleWrap.hidden = hasDisplayName;
    this.#titleLink.setAttribute("aria-labelledby", activeTitleId);
    this.#card.setAttribute("aria-labelledby", activeTitleId);
    const path = productPath(this);
    const href = productPageHref(this);
    this.#link.href = href || "#";
    if (href) this.#titleLink.setAttribute("href", href);
    else this.#titleLink.removeAttribute("href");
    const action = this.querySelector(":scope > yuva-add-to-cart");
    if (action) {
      action.productPath = path;
      action.productSummary = {
        title: this.text("display-name") || this.text("title"),
        image: this.field("image"),
      };
      action.update();
    }
    showPrice(this);
    this.#showPhotographKind();
  }

  /** A room photograph fills the stage; a cutout on white sits inside it. */
  #showPhotographKind() {
    const photograph = this.#photograph;
    if (!photograph) return;
    if (photograph.complete && photograph.naturalWidth > 0) {
      isRoomPhotograph(photograph).then(this.setState.bind(this, "room"));
      return;
    }
    photograph.addEventListener("load", this.handlePhotographLoad.bind(this), {
      once: true,
    });
  }

  handlePhotographLoad() {
    this.#showPhotographKind();
  }

  /** @returns {HTMLImageElement | null} */
  get #photograph() {
    const image = this.field("image");
    if (!image) return null;
    return /** @type {HTMLImageElement | null} */ (
      image.localName === "img" ? image : image.querySelector("img")
    );
  }
}
customElements.define("yuva-product-card", YuvaProductCard);
