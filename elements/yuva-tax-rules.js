import { TemelElement, css, html } from "/@/runtime/temel-element.js";
import "/@/runtime/temel-provenance.js";
import { countryNames, listCountries, listCurrency } from "./shared/price-book-catalog.js";

const RATE_PATTERN = /^\d{1,2}(?:\.\d{1,2})?$/u;
const LANGUAGE_NAMES = new Intl.DisplayNames("en", {
  type: "language",
  languageDisplay: "standard",
});

const styles = css`
  :host {
    display: block;
    container-type: inline-size;
    box-sizing: border-box;
    padding: 0 var(--space-9) var(--space-9);
    color: var(--text-primary);
    font: var(--type-ui);
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  [hidden] {
    display: none !important;
  }
  .shell {
    max-inline-size: 78rem;
    margin-inline: auto;
    padding-block-start: var(--space-8);
    border-block-start: var(--border-width) solid var(--border-subtle);
    display: grid;
    gap: var(--space-6);
  }
  h2 {
    margin: 0;
    font: var(--type-title);
  }
  p {
    margin: 0;
    color: var(--text-secondary);
    font: var(--type-caption);
  }
  .error {
    padding: var(--space-4) var(--space-5);
    background: var(--status-error-bg);
    color: var(--status-error);
    font-weight: var(--weight-medium);
  }
  table {
    inline-size: 100%;
    border-collapse: collapse;
  }
  :is(th, td) {
    padding: var(--space-4) var(--space-5) var(--space-4) 0;
    border-block-end: var(--border-width) solid var(--border-subtle);
    text-align: start;
    vertical-align: middle;
  }
  th {
    font: var(--type-ui-strong);
  }
  .fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 4rem 1ch;
    align-items: center;
    gap: var(--space-3);
  }
  input {
    inline-size: 100%;
    min-inline-size: 0;
    min-block-size: var(--h-control);
    padding: var(--space-3) var(--space-5);
    border: var(--border-width) solid var(--border-input);
    border-radius: var(--radius-xs);
    background: var(--surface-input);
    color: var(--text-primary);
    font: var(--type-ui);
  }
  input[data-kind="rate"] {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
  input[readonly] {
    background: var(--surface-panel);
    color: var(--text-secondary);
  }
  input[aria-invalid="true"] {
    border-color: var(--status-error);
  }
  :focus-visible {
    outline: var(--focus-ring-width) solid var(--border-focus);
    outline-offset: var(--focus-ring-offset);
  }
  @container (max-width: 56rem) {
    :is(table, tbody, tr, th, td) {
      display: block;
    }
    thead {
      display: none;
    }
    :is(th, td) {
      padding: var(--space-3) 0;
      border: 0;
    }
    tr {
      padding-block: var(--space-4);
      border-block-end: var(--border-width) solid var(--border-subtle);
    }
    td::before {
      content: attr(data-label);
      display: block;
      padding-block-end: var(--space-2);
      color: var(--text-secondary);
      font: var(--type-caption);
    }
  }
`;

const shellTemplate = html`
  <section class="shell" aria-labelledby="tax-heading">
    <h2 id="tax-heading">Tax</h2>
    <p data-campaign-note hidden>Tax applies to every campaign. Change it on main.</p>
    <table aria-labelledby="tax-heading">
      <thead>
        <tr><th scope="col">Page</th></tr>
      </thead>
      <tbody></tbody>
    </table>
    <p id="tax-error" class="error" role="alert" hidden></p>
  </section>
  <slot hidden></slot>
  <slot name="provenance"></slot>
`;

const columnTemplate = html`<th scope="col"></th>`;
const rowTemplate = html`<tr><th scope="row"></th></tr>`;
const cellTemplate = html`
  <td>
    <div class="fields">
      <input type="text" autocomplete="off" data-kind="note" />
      <input type="text" inputmode="decimal" autocomplete="off" data-kind="rate" />
      <span aria-hidden="true">%</span>
    </div>
  </td>
`;

/**
 * How tax applies to the prices of each country, edited as one table: a `<temel-data-list>` child
 * for each country or set of countries, with an entry for each language the pages have.
 */
export class YuvaTaxRules extends TemelElement(HTMLElement) {
  static temelSlots = ["", "provenance"];
  static styles = [styles];
  static template = shellTemplate;

  #columns = this.shadowRoot.querySelector("thead tr");
  #rows = this.shadowRoot.querySelector("tbody");
  #error = this.shadowRoot.querySelector("#tax-error");
  #campaignNote = this.shadowRoot.querySelector("[data-campaign-note]");
  #editorBridge = null;
  #events = null;

  connectedCallback() {
    super.connectedCallback();
    this.#events = new AbortController();
    const options = { signal: this.#events.signal };
    this.shadowRoot.addEventListener("input", this.handleFieldInput.bind(this), options);
    this.shadowRoot.addEventListener("change", this.handleFieldChange.bind(this), options);
    this.addEventListener("temel-changed", this.handleListsChange.bind(this), options);
    this.#render();
  }

  disconnectedCallback() {
    this.#events.abort();
    super.disconnectedCallback();
  }

  onTemel() {
    this.#render();
  }

  handleListsChange() {
    this.#render();
  }

  /** Wires the Editor's transactions, permissions, and draft state, or none. */
  set editorBridge(bridge) {
    this.#editorBridge = bridge;
    this.#render();
  }

  /** Save or drop what is typed before the Editor saves, undoes, or leaves. */
  prepareToLeave({ reason } = {}) {
    const field = this.#editedField();
    if (reason === "discard") {
      if (field) this.#showStored(field);
      this.#showError("");
      this.#editorBridge.setDraftState(null);
      return true;
    }
    return field === null || this.#commit(field);
  }

  handleFieldInput() {
    this.#editorBridge.setDraftState(this.#editedField() === null ? null : "pending");
  }

  handleFieldChange(event) {
    this.#commit(event.target);
  }

  get #isEditable() {
    const bridge = this.#editorBridge;
    return Boolean(bridge && !bridge.isReadOnly && !bridge.isSuspended && !bridge.dataOverrides);
  }

  #lists() {
    return Array.from(this.children).filter(
      (child) => child.localName === "temel-data-list" && !child.hidden,
    );
  }

  /** The entry a field edits, or none where the language has no entry in this list yet. */
  #entry({ dataset }) {
    const list = this.#lists().find(({ id }) => id === dataset.list);
    return Array.from(list?.children ?? []).find(
      (entry) => entry.localName === "data" && entry.getAttribute("value") === dataset.language,
    );
  }

  #storedValue(field) {
    const entry = this.#entry(field);
    if (field.dataset.kind === "rate") return entry?.getAttribute("data-rate") ?? "";
    return entry?.textContent.trim() ?? "";
  }

  #showStored(field) {
    field.value = this.#storedValue(field);
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  }

  /** @returns {HTMLInputElement | null} */
  #editedField() {
    const fields = Array.from(this.#rows.querySelectorAll("input"));
    return fields.find((field) => field.value.trim() !== this.#storedValue(field)) ?? null;
  }

  #commit(field) {
    if (!this.#isEditable) return false;
    const value = editedValue(field);
    if (field.dataset.kind === "rate" && value !== "" && !RATE_PATTERN.test(value)) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", "tax-error");
      this.#showError("Enter the rate as a number such as 8.1, or leave it empty.");
      this.#editorBridge.setDraftState("invalid");
      field.focus();
      return false;
    }
    if (value !== this.#storedValue(field)) this.#store(field, value);
    this.#showStored(field);
    this.#showError("");
    this.#editorBridge.setDraftState(null);
    return true;
  }

  #store(field, value) {
    const { kind, language, list } = field.dataset;
    const entry = this.#entry(field);
    const attributes = { "data-rate": value === "" ? null : value };
    this.#editorBridge.transact({
      label: `Update tax for ${languageName(language)}`,
      apply: (mutation) => {
        if (entry === undefined) {
          const added = kind === "rate" ? { attrs: attributes } : { textContent: value };
          mutation.insertElement(
            { tag: "data", ...added, attrs: { value: language, ...added.attrs } },
            this.#lists().find(({ id }) => id === list),
            Infinity,
          );
        } else if (kind === "rate") mutation.updateElementAttributes(entry, attributes);
        else mutation.updateElementText(entry, value);
      },
    });
  }

  #showError(message) {
    this.#error.hidden = message === "";
    this.#error.textContent = message;
  }

  /** Draw the table again only when its lists or languages changed, so a field keeps its focus. */
  #render() {
    const lists = this.#lists();
    const languages = [...new Set(lists.flatMap(entryLanguages))];
    const layout = JSON.stringify([
      languages,
      lists.map((list) => [list.id, listCountries(list), listCurrency(list)]),
    ]);
    if (this.#rows.dataset.layout !== layout) {
      this.#rows.dataset.layout = layout;
      this.#drawTable(lists, languages);
    }
    const isEditable = this.#isEditable;
    this.#campaignNote.hidden = !this.#editorBridge?.dataOverrides;
    for (const field of this.#rows.querySelectorAll("input")) {
      field.readOnly = !isEditable;
      if (field !== this.shadowRoot.activeElement) this.#showStored(field);
    }
  }

  #drawTable(lists, languages) {
    const columns = lists.map((list) => ({
      listId: list.id,
      label: `${countryNames(listCountries(list)) || list.id} (${listCurrency(list)})`,
    }));
    this.#columns.replaceChildren(
      this.#columns.firstElementChild,
      ...columns.map(({ label }) => {
        const heading = columnTemplate.content.firstElementChild.cloneNode(true);
        heading.textContent = label;
        return heading;
      }),
    );
    this.#rows.replaceChildren(...languages.map((language) => taxRow(language, columns)));
  }
}

/** @param {Element} list @returns {string[]} */
function entryLanguages(list) {
  return Array.from(list.children, (entry) => entry.getAttribute("value") ?? "").filter(Boolean);
}

/** A key that is no language code is shown as it is written. @param {string} language */
function languageName(language) {
  try {
    return LANGUAGE_NAMES.of(language);
  } catch {
    return language;
  }
}

/** @param {HTMLInputElement} field a rate may be typed with a decimal comma */
function editedValue(field) {
  const value = field.value.trim();
  return field.dataset.kind === "rate" ? value.replace(",", ".") : value;
}

/** @param {string} language @param {readonly {listId: string, label: string}[]} columns */
function taxRow(language, columns) {
  const row = /** @type {HTMLElement} */ (rowTemplate.content.firstElementChild.cloneNode(true));
  const rowLabel = languageName(language);
  row.querySelector("th").textContent = rowLabel;
  for (const { label, listId } of columns) {
    const cell = /** @type {HTMLElement} */ (cellTemplate.content.firstElementChild.cloneNode(true));
    cell.dataset.label = label;
    for (const field of cell.querySelectorAll("input")) {
      Object.assign(field.dataset, { language, list: listId });
      const name = field.dataset.kind === "rate" ? "Rate in percent" : "Note";
      field.setAttribute("aria-label", `${name}: ${rowLabel}, ${label}`);
    }
    row.append(cell);
  }
  return row;
}

customElements.define("yuva-tax-rules", YuvaTaxRules);
