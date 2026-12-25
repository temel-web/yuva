import { AnimationController } from "/@/runtime/animation-controller.js";
import { css, html } from "/@/runtime/temel-element.js";
import { StoreElement } from "./shared/store-element.js";

// Published pages name files by version, as in /@/v/b-40481ba25b87/assets/….
const SPIN_ATLAS_PATH_PATTERN = /^\/(?!\/)[a-z0-9@/._-]+\.webp$/u;

const styles = css`
  canvas { display: block; inline-size: 100%; max-block-size: 65vh; object-fit: contain; aspect-ratio: 320 / 405; touch-action: pan-y; cursor: grab; background: white; }
  .controls { display: flex; gap: var(--space-4); justify-content: center; margin-block: var(--space-6); }
  .controls button slot { display: inline-block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  #spin-label { display: block; font: var(--type-caption); color: var(--text-muted); margin-block-end: var(--space-4); }
  #spin-label slot, .status slot { display: block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  .status.is-error { color: var(--status-error); }
  .status:empty { display: none; }
`;

/** A lazy 36-frame turntable with one owned animation clock. */
export class YuvaSpinViewer extends StoreElement {
  static preferenceTopics = Object.freeze([]);
  static temelSlots = [
    "",
    "previous",
    "next",
    "pause",
    "play",
    "degree-unit",
    "loading",
    "error",
    "provenance",
  ];
  static observedAttributes = ["src"];
  static styles = [...super.styles, styles];
  static template = html`
    <span id="spin-label"><slot></slot></span>
    <canvas
      width="320"
      height="405"
      tabindex="0"
      role="slider"
      aria-labelledby="spin-label"
      aria-valuemin="0"
      aria-valuemax="350"
      aria-valuenow="0"
    ></canvas>
    <div class="controls">
      <button type="button" value="previous"><slot name="previous"></slot></button>
      <button type="button" value="toggle"></button>
      <button type="button" value="next"><slot name="next"></slot></button>
    </div>
    <div hidden>
      <slot name="degree-unit"></slot>
      <slot name="loading"></slot>
      <slot name="error"></slot>
    </div>
    <div role="status" aria-live="polite" aria-atomic="true" class="status"></div>
    <slot name="provenance"></slot>
  `;
  #canvas;
  #context;
  #image = null;
  #frame = 0;
  #phase = 0;
  #dragX = null;
  #loadId = 0;
  #loadedSrc = "";
  #isLoading = false;
  #status;
  #previousButton;
  #nextButton;
  #toggle;
  #controls;
  #controlSubscriptions;
  #animation = new AnimationController({
    element: this,
    drawFrame: this.drawFrame.bind(this),
  });
  #motionPreference = this.ownerDocument.defaultView.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  #visibility = new IntersectionObserver(
    this.handleVisibilityChange.bind(this),
  );

  constructor() {
    super();
    this.#canvas = this.shadowRoot.querySelector("canvas");
    this.#context = this.#canvas.getContext("2d");
    this.#controls = this.shadowRoot.querySelector(".controls");
    this.#previousButton = this.shadowRoot.querySelector(
      'button[value="previous"]',
    );
    this.#nextButton = this.shadowRoot.querySelector('button[value="next"]');
    this.#toggle = this.shadowRoot.querySelector('button[value="toggle"]');
    this.#status = this.shadowRoot.querySelector(".status");
    this.shadowRoot.addEventListener(
      "click",
      this.handleControlClick.bind(this),
    );
    this.#canvas.addEventListener(
      "keydown",
      this.handleCanvasKeydown.bind(this),
    );
    this.#canvas.addEventListener(
      "pointerdown",
      this.handleCanvasPointerdown.bind(this),
    );
    this.#canvas.addEventListener(
      "pointermove",
      this.handleCanvasPointermove.bind(this),
    );
    this.#canvas.addEventListener(
      "pointerup",
      this.handleCanvasPointerup.bind(this),
    );
    this.#canvas.addEventListener(
      "pointercancel",
      this.handleCanvasPointerup.bind(this),
    );
    this.#animation.pause("unloaded");
  }

  get animation() {
    return this.#animation;
  }
  get selectedFrame() {
    return this.#frame;
  }
  connectedCallback() {
    super.connectedCallback();
    this.#animation.connect();
    this.#visibility.observe(this);
    this.#controlSubscriptions = new AbortController();
    const options = { signal: this.#controlSubscriptions.signal };
    document.addEventListener(
      "visibilitychange",
      this.handleAnimationStateChange.bind(this),
      options,
    );
    this.#motionPreference.addEventListener(
      "change",
      this.handleAnimationStateChange.bind(this),
      options,
    );
    this.#syncSliderValue();
  }
  disconnectedCallback() {
    this.#loadId += 1;
    this.#isLoading = false;
    this.#visibility.disconnect();
    this.#controlSubscriptions.abort();
    this.#animation.disconnect();
    this.#image = null;
    this.#loadedSrc = "";
    this.#animation.pause("unloaded");
    super.disconnectedCallback();
  }
  attributeChangedCallback() {
    if (this.isConnected) this.#visibility.observe(this);
  }
  update() {
    this.#syncToggle();
    this.#syncSliderValue();
  }

  handleAnimationStateChange() {
    this.#syncToggle();
  }

  async handleVisibilityChange(entries) {
    if (!entries.some((entry) => entry.isIntersecting)) {
      this.#animation.pause("offscreen");
      this.#syncToggle();
      return;
    }
    this.#animation.resume("offscreen");
    this.#syncToggle();
    const src = this.getAttribute("src");
    if (!src || src === this.#loadedSrc) return;
    await this.#loadAtlas(src);
  }

  async #loadAtlas(src) {
    if (!SPIN_ATLAS_PATH_PATTERN.test(src)) {
      this.#isLoading = false;
      this.#setStatus(this.text("error"), true);
      this.#syncToggle();
      return;
    }
    const loadId = ++this.#loadId;
    this.#loadedSrc = src;
    this.#isLoading = true;
    this.#animation.pause("unloaded");
    this.#setStatus(this.text("loading"), false);
    this.#syncToggle();
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
      if (!this.isConnected || loadId !== this.#loadId) return;
      this.#image = image;
      this.#isLoading = false;
      this.#setStatus("", false);
      this.#animation.resume("unloaded");
      this.#animation.redraw();
      this.#syncSliderValue();
      this.#syncToggle();
    } catch (cause) {
      if (!this.isConnected || loadId !== this.#loadId) return;
      this.#isLoading = false;
      this.#setStatus(this.text("error"), true);
      this.#syncToggle();
      this.dispatchEvent(
        new CustomEvent("spin-error", {
          bubbles: true,
          composed: true,
          detail: cause,
        }),
      );
    }
  }

  #setStatus(message, isError) {
    this.#status.textContent = message;
    this.#status.classList.toggle("is-error", isError);
    this.#status.setAttribute("role", isError ? "alert" : "status");
  }

  drawFrame({ delta }) {
    if (!this.#image) return;
    this.#phase = (this.#phase + delta * 4) % 36;
    this.#frame = Math.floor(this.#phase);
    const cellWidth = this.#image.width / 6;
    const cellHeight = this.#image.height / 6;
    this.#context.drawImage(
      this.#image,
      (this.#frame % 6) * cellWidth,
      Math.floor(this.#frame / 6) * cellHeight,
      cellWidth,
      cellHeight,
      0,
      0,
      320,
      405,
    );
  }

  #syncSliderValue() {
    if (!this.#canvas) return;
    const degrees = this.#frame * 10;
    const unit = this.text("degree-unit");
    this.#canvas.setAttribute("aria-valuenow", String(degrees));
    this.#canvas.setAttribute("aria-valuetext", unit ? `${degrees} ${unit}` : `${degrees}°`);
  }

  #setFrame(frameIndex) {
    this.#animation.pause("interaction");
    this.#phase = ((frameIndex % 36) + 36) % 36;
    this.#frame = Math.floor(this.#phase);
    this.#animation.redraw();
    this.#syncSliderValue();
    this.#syncToggle();
  }

  #turn(amount) {
    this.#setFrame(this.#frame + amount);
  }

  #togglePlayback() {
    if (!this.#image) return;
    if (this.#animation.isPlaying) {
      this.#animation.pause("interaction");
    } else {
      this.#animation.resume("reduced-motion");
      this.#animation.resume("interaction");
    }
    this.#syncToggle();
  }

  #syncToggle() {
    if (!this.#toggle) return;
    const isUnavailable = !this.#image || this.#isLoading;
    this.#toggle.replaceChildren(
      this.temelSlot(this.#animation.isPlaying ? "pause" : "play"),
    );
    this.#toggle.disabled = isUnavailable;
    if (this.#previousButton) this.#previousButton.disabled = isUnavailable;
    if (this.#nextButton) this.#nextButton.disabled = isUnavailable;
    this.#canvas.setAttribute("aria-busy", String(this.#isLoading));
    this.#controls?.setAttribute("aria-busy", String(this.#isLoading));
    this.setState("playing", this.#animation.isPlaying);
  }

  handleControlClick(event) {
    const button = event
      .composedPath()
      .find((entry) => entry instanceof HTMLButtonElement);
    if (!button || button.disabled) return;
    if (button.value === "previous") this.#turn(-1);
    else if (button.value === "next") this.#turn(1);
    else this.#togglePlayback();
  }

  handleCanvasKeydown(event) {
    if (!this.#image) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      this.#turn(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      this.#turn(1);
    } else if (event.key === "PageDown") {
      event.preventDefault();
      this.#turn(-3);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      this.#turn(3);
    } else if (event.key === "Home") {
      event.preventDefault();
      this.#setFrame(0);
    } else if (event.key === "End") {
      event.preventDefault();
      this.#setFrame(35);
    } else if (event.key === " ") {
      event.preventDefault();
      this.#togglePlayback();
    }
  }
  handleCanvasPointerdown(event) {
    this.#dragX = event.clientX;
    this.#canvas.setPointerCapture(event.pointerId);
    this.#animation.pause("interaction");
    this.#syncToggle();
  }
  handleCanvasPointermove(event) {
    if (this.#dragX === null) return;
    const steps = Math.trunc((event.clientX - this.#dragX) / 10);
    if (steps === 0) return;
    this.#dragX = event.clientX;
    this.#turn(steps);
  }
  handleCanvasPointerup(event) {
    this.#dragX = null;
    if (this.#canvas.hasPointerCapture(event.pointerId))
      this.#canvas.releasePointerCapture(event.pointerId);
  }
}
customElements.define("yuva-spin-viewer", YuvaSpinViewer);
