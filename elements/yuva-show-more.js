import { css, html } from "/@/runtime/temel-element.js";
import { StoreElement } from "./shared/store-element.js";
import {
  buttonSizeVariables,
  buttonVariantVariables,
} from "/@temel/elements/page-essentials/page-essential-element.js";

const styles = css`
  :host { display: grid; justify-items: center; gap: var(--space-3); padding-block-start: var(--space-6); }
  :host([hidden]) { display: none; }
  button { ${buttonSizeVariables("l")} ${buttonVariantVariables("outline")} }
  button slot { display: inline-block; min-inline-size: var(--space-1); min-block-size: var(--space-1); }
  :host(.loading) button, button[aria-busy="true"] { cursor: progress; opacity: 0.6; }
  .error { margin: 0; color: var(--status-error); }
  .error:empty { display: none; }
`;

/**
 * Shows more results of the query that contains it. The query loads the next batch when the button
 * is activated, marks this element `loading` / `aria-busy` / `aria-disabled` meanwhile and `error`
 * after a failed load, and hides it when no results remain.
 */
export class YuvaShowMore extends StoreElement {
  static preferenceTopics = Object.freeze([]);
  static observedAttributes = ["aria-busy", "aria-disabled", "class"];
  static styles = [...super.styles, styles];
  static template = html`
    <button type="button"><slot></slot></button>
    <div hidden><slot name="error"></slot></div>
    <p class="error status" role="alert" aria-atomic="true"></p>
    <slot name="provenance"></slot>
  `;
  #button;
  #error;

  constructor() {
    super();
    this.#button = this.shadowRoot.querySelector("button");
    this.#error = this.shadowRoot.querySelector(".error");
  }

  attributeChangedCallback() {
    this.#syncControlState();
  }

  update() {
    this.#syncControlState();
  }

  #syncControlState() {
    if (!this.#button || !this.#error) return;
    const isBusy =
      this.getAttribute("aria-busy") === "true" ||
      this.classList.contains("loading");
    const isDisabled =
      this.getAttribute("aria-disabled") === "true" || isBusy;
    if (isBusy) this.#button.setAttribute("aria-busy", "true");
    else this.#button.removeAttribute("aria-busy");
    if (isDisabled) this.#button.setAttribute("aria-disabled", "true");
    else this.#button.removeAttribute("aria-disabled");
    const hasError = this.classList.contains("error");
    this.#error.textContent = hasError ? this.text("error") : "";
  }
}
customElements.define("yuva-show-more", YuvaShowMore);
