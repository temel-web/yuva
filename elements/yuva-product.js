import { css, html } from "/@/runtime/temel-element.js";
import { StoreElement } from "./shared/store-element.js";
import {
  PRICE_LABEL_SLOTS,
  PRODUCT_FIELDS,
  productPath,
  showPrice,
  showTaxNote,
} from "./shared/product-fields.js";
import "./yuva-spin-viewer.js";
import "./yuva-add-to-cart.js";
import { isRoomPhotograph } from "./shared/photograph-kind.js";
import {
  photoFallbackImage,
  syncThumbnailImage,
} from "./shared/product-gallery-images.js";

const styles = css`
  :host { padding: var(--space-9) max(clamp(var(--space-7), 4%, var(--space-11)), calc((100% - 80rem) / 2)) var(--space-13); }
  article { display: grid; gap: var(--space-8); align-items: start; }
  .heading { display: grid; gap: var(--space-6); }
  .media { min-inline-size: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
  .preview { position: relative; isolation: isolate; background: light-dark(#e3e0da, #d8d3cb); aspect-ratio: 4 / 5; overflow: clip; }
  .preview slot { display: block; position: absolute; inset: 0; pointer-events: none; }
  .preview slot::slotted(:is(img, temel-picture)) { display: none; position: absolute; inset: 0; box-sizing: border-box; inline-size: 100%; block-size: 100%; object-fit: contain; padding: clamp(var(--space-8), 8cqi, var(--space-12)); mix-blend-mode: multiply; pointer-events: auto; }
  :host(:state(room)) .preview slot::slotted(:is(img, temel-picture)) { object-fit: cover; padding: 0; mix-blend-mode: normal; }
  .thumbnails { display: grid; grid-template-columns: repeat(4, minmax(0, 5rem)); gap: var(--space-4); margin-block: 0; align-content: start; }
  .thumbnails button { aspect-ratio: 1; min-block-size: 0; overflow: clip; padding: 0; background: light-dark(#e3e0da, #d8d3cb); border-color: transparent; border-width: var(--border-width-thick); border-radius: 0; }
  .thumbnails button[aria-pressed="true"] { border-color: var(--text-primary); }
  .thumbnails img { display: block; inline-size: 100%; block-size: 100%; aspect-ratio: 1; object-fit: cover; mix-blend-mode: multiply; }
  .thumbnails img:not([src]) { opacity: 0; }
  .modes { display: flex; flex-wrap: wrap; gap: 0; }
  .modes button { display: inline-flex; align-items: center; gap: var(--space-4); border-radius: 0; background: transparent; border-color: var(--text-primary); padding-inline: var(--space-7); }
  .modes button + button { border-inline-start: 0; }
  .modes button[aria-pressed="true"] { background: var(--text-primary); color: var(--background-color); }
  .modes button[value="spin"]::before { content: ""; inline-size: var(--size-icon-lg); block-size: var(--size-icon-lg); background: currentColor; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4'/%3E%3Cpath d='m9 13 3 3-3 3'/%3E%3C/svg%3E") center / contain no-repeat; }
  .copy { display: grid; gap: var(--space-7); min-inline-size: 0; }
  .copy slot, .heading slot, .meta slot, .catalogue slot, .fact slot, .spin-stage slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .modes button slot { display: inline-block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .catalogue { color: var(--text-muted); font: var(--type-caption); padding-block-start: var(--space-7); border-block-start: var(--border-width) solid var(--border-subtle); }
  .catalogue slot::slotted(*) { font: inherit; margin: 0; }
  .meta { order: -1; display: flex; flex-wrap: wrap; gap: var(--space-6); font: var(--weight-medium) var(--text-ui)/var(--leading-ui) var(--font-ui); color: var(--text-secondary); }
  .copy slot[hidden], .price[hidden], .tax[hidden] { display: none; }
  .heading slot::slotted(:is([slot="title"], [slot^="title@"], [slot="display-name"], [slot^="display-name@"])) { margin: 0; font: var(--weight-regular) clamp(var(--text-4xl), 6.4cqi, 5rem)/0.96 var(--font-display); letter-spacing: -0.01em; text-wrap: balance; }
  ::slotted(:is([slot="summary"], [slot^="summary@"])) { font: var(--weight-regular) var(--text-xl)/var(--leading-body) var(--font-ui); color: var(--text-primary); max-inline-size: 46ch; }
  ::slotted(:is([slot="notice"], [slot^="notice@"])) { font: var(--type-ui); font-size: var(--text-sm); color: var(--text-muted); }
  .price { margin: 0; font: var(--weight-regular) var(--text-4xl)/1 var(--font-display); font-variant-numeric: tabular-nums; }
  .pricing { display: grid; gap: var(--space-4); }
  .tax { margin: 0; color: var(--text-secondary); font: var(--type-ui); }
  .facts { display: grid; margin: 0; border-block-start: var(--border-width) solid var(--text-primary); }
  .facts[hidden], .fact[hidden], .modes[hidden] { display: none; }
  .fact { display: grid; grid-template-columns: minmax(7rem, 1fr) minmax(0, 2.4fr); gap: var(--space-7); padding-block: var(--space-6); border-block-end: var(--border-width) solid var(--border-subtle); }
  .fact dt { color: var(--text-secondary); }
  .fact dd { margin: 0; }
  .fact dd slot::slotted(*) { margin: 0; }
  @container (min-width: 52rem) {
    article { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); grid-template-rows: auto 1fr; column-gap: var(--space-12); row-gap: var(--space-8); }
    .media { grid-column: 1; grid-row: 1 / span 2; }
    .media { grid-template-columns: 4.5rem minmax(0, 1fr); align-items: start; }
    .preview, .spin-stage { grid-column: 2; grid-row: 2; }
    .thumbnails { grid-column: 1; grid-row: 2; grid-template-columns: minmax(0, 1fr); }
    .modes { grid-column: 2; grid-row: 1; }
    .heading { grid-column: 2; grid-row: 1; padding-block-start: var(--space-11); }
    .copy { grid-column: 2; grid-row: 2; }
  }
`;

const thumbnailTemplate = html`<button type="button"><img></button>`;

/** Product source, visitor gallery, and resolved illustrative prices. */
export class YuvaProduct extends StoreElement {
  static preferenceTopics = Object.freeze(["currency"]);
  static temelSlots = [
    ...PRODUCT_FIELDS,
    ...PRICE_LABEL_SLOTS,
    "tax",
    "display-name",
    "summary",
    "description",
    "color",
    "material",
    "dimensions",
    "color-label",
    "material-label",
    "dimensions-label",
    "views-label",
    "photo-label",
    "gallery",
    "spin",
    "spin-label",
    "photos-label",
    "action",
    "notice",
    "provenance",
  ];
  static styles = [...super.styles, styles];
  static template = html`
    <article>
      <header class="heading">
        <slot name="display-name"></slot>
        <slot name="title"></slot>
        <div class="meta">
          <slot name="brand"></slot>
          <slot name="category"></slot>
        </div>
      </header>
      <div class="media">
        <span id="views-label" class="sr-only"><slot name="views-label"></slot></span>
        <div class="modes" role="group" aria-labelledby="views-label">
          <button type="button" value="photos" aria-controls="product-photos-panel"><slot name="photos-label"></slot></button>
          <button type="button" value="spin" aria-controls="product-spin-panel"><slot name="spin-label"></slot></button>
        </div>
        <div id="product-photos-panel" class="preview">
          <slot name="image"></slot>
          <slot name="gallery"></slot>
        </div>
        <div id="product-spin-panel" class="spin-stage" hidden>
          <slot name="spin"></slot>
        </div>
        <div class="thumbnails"></div>
      </div>
      <div class="copy">
        <slot name="summary"></slot>
        <div class="pricing">
          <slot name="price" class="price"></slot>
          <p class="price" data-price hidden></p>
          <slot name="tax" class="tax"></slot>
          <p class="tax" data-tax hidden></p>
        </div>
        <slot name="action"></slot>
        <slot name="notice"></slot>
        <dl class="facts">
          <div class="fact" data-fact="color">
            <dt><slot name="color-label"></slot></dt>
            <dd><slot name="color"></slot></dd>
          </div>
          <div class="fact" data-fact="material">
            <dt><slot name="material-label"></slot></dt>
            <dd><slot name="material"></slot></dd>
          </div>
          <div class="fact" data-fact="dimensions">
            <dt><slot name="dimensions-label"></slot></dt>
            <dd><slot name="dimensions"></slot></dd>
          </div>
        </dl>
        <slot name="description"></slot>
        <div class="catalogue"></div>
      </div>
    </article>
    <div hidden>
      <slot name="photo-label"></slot>
      <slot name="regular-price-label"></slot>
      <slot name="reduced-price-label"></slot>
      <slot name="price-error"></slot>
    </div>
    <slot name="provenance"></slot>
  `;
  #heading;
  #catalogue;
  #modes;
  #facts;
  #preview;
  #thumbnails;
  #spin;
  #photosButton;
  #spinButton;
  #selectedImage = 0;
  #isSpinSelected = false;
  #images = [];
  #thumbnailByImage = new Map();
  #photoStyles = new CSSStyleSheet();
  #visibleImageChildIndex;
  #photoStyleRoot;
  #gallerySubscriptions;
  #mainImage;
  #imagePaintFrame;
  #isMainImagePainted = false;
  #visibleThumbnails = new Set();
  #revealedThumbnails = new WeakSet();
  #photoByThumbnail = new WeakMap();
  #thumbnailObserver = new IntersectionObserver(
    this.handleThumbnailVisibilityChange.bind(this),
  );

  constructor() {
    super();
    this.#heading = this.shadowRoot.querySelector(".heading");
    this.#catalogue = this.shadowRoot.querySelector(".catalogue");
    this.#modes = this.shadowRoot.querySelector(".modes");
    this.#facts = this.shadowRoot.querySelector(".facts");
    this.#preview = this.shadowRoot.querySelector(".preview");
    this.#thumbnails = this.shadowRoot.querySelector(".thumbnails");
    this.#spin = this.shadowRoot.querySelector(".spin-stage");
    this.#photosButton = this.shadowRoot.querySelector(
      '.modes button[value="photos"]',
    );
    this.#spinButton = this.shadowRoot.querySelector(
      '.modes button[value="spin"]',
    );
    this.shadowRoot.addEventListener(
      "click",
      this.handleGalleryClick.bind(this),
    );
    this.shadowRoot.adoptedStyleSheets = [
      ...this.shadowRoot.adoptedStyleSheets,
      this.#photoStyles,
    ];
  }

  connectedCallback() {
    this.#gallerySubscriptions = new AbortController();
    this.#photoStyleRoot = this.getRootNode();
    this.#photoStyleRoot.adoptedStyleSheets = [
      ...this.#photoStyleRoot.adoptedStyleSheets,
      this.#photoStyles,
    ];
    super.connectedCallback();
  }

  disconnectedCallback() {
    this.#gallerySubscriptions.abort();
    this.#thumbnailObserver.disconnect();
    cancelAnimationFrame(this.#imagePaintFrame);
    this.#visibleThumbnails.clear();
    this.#mainImage = null;
    this.#isMainImagePainted = false;
    this.#photoStyleRoot.adoptedStyleSheets =
      this.#photoStyleRoot.adoptedStyleSheets.filter(
        (sheet) => sheet !== this.#photoStyles,
      );
    super.disconnectedCallback();
  }

  get selectedImage() {
    return this.#selectedImage;
  }
  set selectedImage(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.#images.length)
      throw new RangeError("Select an available product image.");
    this.#selectedImage = index;
    this.#isSpinSelected = false;
    this.#renderGallery();
    this.dispatchEvent(
      new CustomEvent("gallery-change", {
        bubbles: true,
        composed: true,
        detail: { selectedImage: index },
      }),
    );
  }

  update() {
    const hasDisplayName = Boolean(this.text("display-name"));
    const titleOwner = hasDisplayName ? this.#catalogue : this.#heading;
    const titleSlot = this.slotFor("title");
    if (titleSlot && titleSlot.parentElement !== titleOwner)
      titleOwner.append(titleSlot);
    this.#catalogue.hidden = !hasDisplayName;
    this.#images = Array.from(
      this.querySelectorAll(
        ":scope > :is(img, temel-picture)[slot='image'], :scope > :is(img, temel-picture)[slot='gallery']",
      ),
    );
    if (this.#selectedImage >= this.#images.length) this.#selectedImage = 0;
    this.#syncFacts();
    this.#syncThumbnails();
    this.#renderGallery();
    this.#watchMainImage();
    showPrice(this);
    showTaxNote(this);
    const action = this.querySelector(":scope > yuva-add-to-cart");
    if (action) {
      action.productPath = productPath(this);
      action.productSummary = {
        title: this.text("display-name") || this.text("title"),
        image: this.field("image"),
      };
      action.update();
    }
  }

  #syncFacts() {
    let anyFilled = false;
    for (const name of ["color", "material", "dimensions"]) {
      const row = this.#facts.querySelector(`.fact[data-fact="${name}"]`);
      const hasValue = Boolean(this.text(name));
      if (row) row.hidden = !hasValue;
      anyFilled ||= hasValue;
    }
    this.#facts.hidden = !anyFilled;
  }

  #thumbnailLabel(index, alt) {
    const photoLabel = this.text("photo-label");
    const total = this.#images.length;
    const prefix = photoLabel
      ? `${photoLabel} ${index + 1}/${total}`
      : `${index + 1}/${total}`;
    return alt ? `${prefix}: ${alt}` : prefix;
  }

  #syncThumbnails() {
    for (const [image, button] of this.#thumbnailByImage) {
      if (this.#images.includes(image)) continue;
      button.remove();
      this.#thumbnailObserver.unobserve(button);
      this.#visibleThumbnails.delete(button);
      this.#thumbnailByImage.delete(image);
    }
    for (const [index, image] of this.#images.entries()) {
      let button = this.#thumbnailByImage.get(image);
      if (!button) {
        button = /** @type {HTMLButtonElement} */ (
          thumbnailTemplate.content.firstElementChild.cloneNode(true)
        );
        this.#thumbnailByImage.set(image, button);
        this.#photoByThumbnail.set(button, image);
      }
      const thumbImg = button.querySelector("img");
      syncThumbnailImage(image, thumbImg, {
        isRevealed: this.#revealedThumbnails.has(button),
      });
      const alt = thumbImg.alt.trim();
      thumbImg.alt = "";
      button.setAttribute("aria-label", this.#thumbnailLabel(index, alt));
      if (this.isConnected && !this.#revealedThumbnails.has(button)) {
        this.#thumbnailObserver.observe(button);
      }
      button.value = String(index);
      const current = this.#thumbnails.children[index];
      if (current !== button)
        this.#thumbnails.insertBefore(button, current ?? null);
    }
  }

  #watchMainImage() {
    if (!this.isConnected) return;
    const image = photoFallbackImage(this.#images[0]);
    if (!image || image === this.#mainImage) return;
    this.#mainImage = image;
    const options = { signal: this.#gallerySubscriptions.signal };
    image.addEventListener(
      "load",
      this.handleMainImageLoad.bind(this),
      options,
    );
    image.addEventListener(
      "error",
      this.handleMainImageLoad.bind(this),
      options,
    );
    if (image.complete) this.handleMainImageLoad();
  }

  async handleMainImageLoad() {
    const image = this.#mainImage;
    try {
      await image.decode();
    } catch {
      // A failed main photo must still leave the other gallery choices available.
    }
    if (!this.isConnected || image !== this.#mainImage) return;
    cancelAnimationFrame(this.#imagePaintFrame);
    this.#imagePaintFrame = requestAnimationFrame(
      this.handleMainImageDecodeFrame.bind(this),
    );
  }

  handleMainImageDecodeFrame() {
    // Leave a complete paint frame after decoding before requesting secondary images.
    this.#imagePaintFrame = requestAnimationFrame(
      this.handleThumbnailRevealFrame.bind(this),
    );
  }

  handleThumbnailRevealFrame() {
    this.#imagePaintFrame = requestAnimationFrame(
      this.handleMainImagePaint.bind(this),
    );
  }

  handleMainImagePaint() {
    this.#isMainImagePainted = true;
    for (const button of this.#visibleThumbnails) this.#revealThumbnail(button);
  }

  handleThumbnailVisibilityChange(entries) {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        this.#visibleThumbnails.delete(entry.target);
        continue;
      }
      this.#visibleThumbnails.add(entry.target);
      if (this.#isMainImagePainted) this.#revealThumbnail(entry.target);
    }
  }

  #revealThumbnail(button) {
    const thumbImg = button.querySelector("img");
    syncThumbnailImage(
      this.#photoByThumbnail.get(button),
      thumbImg,
      {
        isRevealed: true,
      },
    );
    const alt = thumbImg.alt.trim();
    thumbImg.alt = "";
    const index = Number(button.value);
    if (Number.isInteger(index) && index >= 0) {
      button.setAttribute("aria-label", this.#thumbnailLabel(index, alt));
    }
    this.#revealedThumbnails.add(button);
    this.#thumbnailObserver.unobserve(button);
    this.#visibleThumbnails.delete(button);
  }

  #renderGallery() {
    const image = this.#images[this.#selectedImage];
    const childIndex = Array.from(this.children).indexOf(image) + 1;
    if (childIndex !== this.#visibleImageChildIndex) {
      if (this.#visibleImageChildIndex !== undefined) {
        this.setState(`photo-${this.#visibleImageChildIndex}`, false);
      }
      this.setState(`photo-${childIndex}`, true);
      this.#photoStyles.replaceSync(
        `.preview slot::slotted(:is(img, temel-picture):nth-child(${childIndex})) { display: block; }
         yuva-product > temel-picture[slot="gallery"] { display: none; }
         yuva-product:state(photo-${childIndex}) > temel-picture:nth-child(${childIndex}) { display: block; }
         yuva-product > temel-picture[slot="gallery"] { inline-size: 100%; block-size: 100%; object-fit: contain; }
         yuva-product:state(room) > temel-picture[slot="gallery"] { object-fit: cover; }
         yuva-product > [slot="dimensions"] p { margin: 0; }
         yuva-product > [slot="description"] :is(ul, ol) { margin: 0; padding-inline-start: 1.2em; }
         yuva-product > [slot="description"] li + li { margin-block-start: var(--space-3); }`,
      );
      this.#visibleImageChildIndex = childIndex;
    }
    this.#showPhotographKind();
    for (const [index, image] of this.#images.entries()) {
      this.#thumbnailByImage
        .get(image)
        .setAttribute("aria-pressed", String(index === this.#selectedImage));
    }
    const hasSpin = Boolean(this.field("spin"));
    if (!hasSpin) this.#isSpinSelected = false;
    this.#modes.hidden = !hasSpin;
    this.#preview.hidden = this.#isSpinSelected;
    this.#thumbnails.hidden = this.#isSpinSelected || this.#images.length <= 1;
    this.#spin.hidden = !this.#isSpinSelected;
    this.#photosButton.setAttribute(
      "aria-pressed",
      String(!this.#isSpinSelected),
    );
    this.#spinButton.setAttribute("aria-pressed", String(this.#isSpinSelected));
    this.setState("spin", this.#isSpinSelected);
  }
  /** A room photograph fills the stage; a cutout on white sits inside it. */
  #showPhotographKind() {
    const photograph = photoFallbackImage(this.#images[this.#selectedImage]);
    const isDecoded = Boolean(
      photograph?.complete && photograph.naturalWidth > 0,
    );
    this.setState("room", false);
    if (!photograph) return;
    if (isDecoded) {
      this.#showRoomKind(photograph);
      return;
    }
    photograph.addEventListener("load", this.handlePhotographLoad.bind(this), {
      once: true,
    });
  }
  /** The visitor can choose another photograph before this one's kind is known. */
  async #showRoomKind(photograph) {
    const isRoom = await isRoomPhotograph(photograph);
    if (photoFallbackImage(this.#images[this.#selectedImage]) !== photograph) return;
    this.setState("room", isRoom);
  }
  handlePhotographLoad() {
    this.#showPhotographKind();
  }
  handleGalleryClick(event) {
    const button = event
      .composedPath()
      .find((entry) => entry instanceof HTMLButtonElement);
    if (!button) return;
    if (button.value === "spin" || button.value === "photos") {
      this.#isSpinSelected = button.value === "spin";
      this.#renderGallery();
    } else if (button.parentElement === this.#thumbnails)
      this.selectedImage = Number(button.value);
  }
}
customElements.define("yuva-product", YuvaProduct);
