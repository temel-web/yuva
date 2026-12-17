import { TemelElement, css, html } from "/@/runtime/temel-element.js";
import "/@/runtime/temel-provenance.js";
import {
  CATEGORY_LABELS,
  PRICE_CURRENCIES,
  PRODUCT_CATEGORIES,
  ProductCatalogIndex,
  buildProductFragmentHtml,
  formatCurrencyAmount,
  hasActiveReduction,
  isValidItemId,
  parseAmountText,
  readPriceBookEntries,
  slugifyProductName,
} from "./shared/price-book-catalog.js";

const PAGE_SIZE = 24;
const UNLINKED_FILTER = "__unlinked__";

const styles = css`
  :host {
    display: block;
    container-type: inline-size;
    box-sizing: border-box;
    padding: var(--space-9);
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
    display: grid;
    gap: var(--space-8);
  }
  .header {
    display: grid;
    gap: var(--space-5);
    padding-block-end: var(--space-7);
    border-block-end: var(--border-width) solid var(--border-subtle);
  }
  .header-top {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-6);
  }
  .heading-copy {
    display: grid;
    gap: var(--space-3);
  }
  h1 {
    margin: 0;
    font: var(--weight-regular) clamp(var(--text-3xl), 4cqi, var(--text-4xl)) / 1.05
      var(--font-display);
    letter-spacing: var(--tracking-snug);
  }
  .lead {
    margin: 0;
    max-inline-size: 68ch;
    color: var(--text-secondary);
    line-height: var(--leading-body);
  }
  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
  .stat {
    display: inline-flex;
    align-items: center;
    padding: var(--space-2) var(--space-5);
    background: var(--surface-panel);
    color: var(--text-secondary);
    font: var(--type-caption);
    font-variant-numeric: tabular-nums;
  }
  .stat.is-accent {
    background: var(--accent);
    color: var(--text-on-accent);
    font-weight: var(--weight-semibold);
  }
  .stat.is-warning {
    background: var(--status-warning-bg);
    color: var(--status-warning);
    font-weight: var(--weight-semibold);
  }
  .toolbar {
    display: grid;
    gap: var(--space-5);
  }
  .search-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-5);
  }
  .search-box {
    position: relative;
    flex: 1 1 20rem;
    min-inline-size: 0;
  }
  .search-box input {
    inline-size: 100%;
    min-block-size: var(--h-control);
    padding: var(--space-4) var(--space-6);
    border: var(--border-width) solid var(--border-default);
    border-radius: var(--radius-xs);
    background: var(--surface-input);
    color: var(--text-primary);
    font: var(--type-ui);
  }
  .search-box input::placeholder {
    color: var(--text-muted);
  }
  .result-summary {
    margin: 0;
    color: var(--text-muted);
    font: var(--type-caption);
    font-variant-numeric: tabular-nums;
  }
  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4) var(--space-6);
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
  .reduced-filter {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    min-block-size: 2rem;
    color: var(--text-secondary);
    font: var(--type-caption);
    font-weight: var(--weight-medium);
    cursor: pointer;
    user-select: none;
  }
  .reduced-filter input {
    margin: 0;
    inline-size: 1rem;
    block-size: 1rem;
    accent-color: var(--text-primary);
    cursor: pointer;
  }
  .reduced-filter:has(input:disabled) {
    color: var(--text-muted);
    cursor: default;
  }
  .reduced-filter input:disabled {
    cursor: default;
  }
  .filter-pill {
    border: var(--border-width) solid var(--border-subtle);
    background: var(--surface-card);
    color: var(--text-secondary);
    font: var(--type-caption);
    font-weight: var(--weight-medium);
    padding: var(--space-2) var(--space-5);
    min-block-size: 2rem;
    cursor: pointer;
    transition: var(--transition-control);
  }
  .filter-pill:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }
  .filter-pill[aria-pressed="true"] {
    background: var(--surface-selected);
    border-color: var(--border-strong);
    color: var(--text-primary);
    font-weight: var(--weight-semibold);
  }
  .workspace {
    display: grid;
    gap: var(--space-8);
    align-items: start;
  }
  @container (min-width: 58rem) {
    .workspace {
      grid-template-columns: minmax(0, 1.15fr) minmax(22rem, 1fr);
    }
    .detail-pane {
      position: sticky;
      inset-block-start: var(--space-7);
    }
  }
  .lookup-pane {
    display: grid;
    gap: var(--space-5);
  }
  .product-grid {
    display: grid;
    gap: var(--space-4);
    grid-template-columns: minmax(0, 1fr);
  }
  @container (min-width: 34rem) {
    .product-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .product-card {
    display: grid;
    grid-template-columns: 4.5rem minmax(0, 1fr);
    gap: var(--space-5);
    align-items: center;
    inline-size: 100%;
    padding: var(--space-4);
    text-align: start;
    border: var(--border-width) solid var(--border-subtle);
    border-radius: var(--radius-md);
    background: var(--surface-card);
    color: var(--text-primary);
    font: inherit;
    cursor: pointer;
    transition: var(--transition-control);
  }
  .product-card:hover {
    background: var(--surface-hover);
    border-color: var(--border-strong);
  }
  .product-card[aria-pressed="true"] {
    background: var(--surface-selected);
    border-color: var(--text-primary);
  }
  .thumb {
    inline-size: 4.5rem;
    block-size: 4.5rem;
    background: light-dark(#e3e0da, #d8d3cb);
    display: grid;
    place-items: center;
    overflow: hidden;
    flex-shrink: 0;
  }
  .thumb img {
    inline-size: 100%;
    block-size: 100%;
    object-fit: contain;
    padding: var(--space-2);
    mix-blend-mode: multiply;
    display: block;
  }
  .thumb img:not([src]),
  .thumb img[src=""] {
    display: none;
  }
  .thumb-fallback {
    color: #5b4860;
    font: var(--type-caption);
    font-weight: var(--weight-semibold);
    text-transform: uppercase;
    letter-spacing: var(--tracking-caps);
  }
  .card-body {
    display: grid;
    gap: var(--space-2);
    min-inline-size: 0;
  }
  .card-title {
    font: var(--type-ui-strong);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .card-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    color: var(--text-muted);
    font: var(--type-caption);
  }
  .item-code {
    font: var(--type-code);
    font-size: var(--text-xs);
    color: var(--text-muted);
  }
  .card-prices {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    font: var(--type-caption);
    font-variant-numeric: tabular-nums;
    color: var(--text-secondary);
  }
  .card-prices strong {
    color: var(--text-primary);
    font-weight: var(--weight-semibold);
  }
  .sale-chip {
    display: inline-flex;
    align-items: center;
    padding: 0 var(--space-2);
    background: var(--accent);
    color: var(--text-on-accent);
    font-weight: var(--weight-semibold);
  }
  .missing-chip {
    display: inline-flex;
    align-items: center;
    padding: 0 var(--space-2);
    background: var(--status-warning-bg);
    color: var(--status-warning);
    font-weight: var(--weight-semibold);
  }
  .show-more {
    justify-self: start;
    border: var(--border-width) solid var(--border-default);
    background: var(--surface-card);
    color: var(--text-primary);
    font: var(--type-ui-strong);
    padding: var(--space-4) var(--space-7);
    min-block-size: var(--h-control);
    cursor: pointer;
  }
  .show-more:hover {
    background: var(--surface-hover);
  }
  .detail-pane {
    border: var(--border-width) solid var(--border-subtle);
    border-radius: var(--radius-md);
    background: var(--surface-card);
    padding: var(--space-7);
    display: grid;
    gap: var(--space-7);
  }
  .empty-detail {
    display: grid;
    gap: var(--space-4);
    padding-block: var(--space-9);
    text-align: center;
    justify-items: center;
    color: var(--text-secondary);
  }
  .empty-detail h2 {
    margin: 0;
    font: var(--type-title);
    color: var(--text-primary);
  }
  .empty-detail p {
    margin: 0;
    max-inline-size: 38ch;
    line-height: var(--leading-body);
  }
  .selected-head {
    display: grid;
    grid-template-columns: 5.5rem minmax(0, 1fr);
    gap: var(--space-6);
    align-items: center;
  }
  .selected-head .thumb {
    inline-size: 5.5rem;
    block-size: 5.5rem;
  }
  .selected-meta {
    display: grid;
    gap: var(--space-2);
    min-inline-size: 0;
  }
  .selected-meta h2 {
    margin: 0;
    font: var(--type-title);
    line-height: 1.15;
  }
  .selected-catalog-title {
    margin: 0;
    color: var(--text-secondary);
    font: var(--type-caption);
  }
  .selected-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3) var(--space-4);
    margin-block-start: var(--space-2);
  }
  .selected-code,
  .selected-path {
    font: var(--type-code);
    font-size: var(--text-xs);
    color: var(--text-muted);
    background: var(--surface-inline-code);
    padding: var(--space-1) var(--space-3);
    overflow-wrap: anywhere;
  }
  .link-button {
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--text-link);
    font: var(--type-caption);
    font-weight: var(--weight-semibold);
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }
  .product-link {
    color: var(--text-link);
    font: var(--type-caption);
    font-weight: var(--weight-semibold);
    text-underline-offset: 0.2em;
  }
  .create-fragment-panel {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    border: var(--border-width) solid var(--border-default);
    border-radius: var(--radius-xs);
    background: var(--surface-panel);
  }
  .create-fragment-panel h3 {
    margin: 0;
    font: var(--type-ui-strong);
  }
  .create-fragment-copy {
    margin: 0;
    color: var(--text-secondary);
    font: var(--type-caption);
    line-height: var(--leading-body);
  }
  .create-preview-path {
    margin: 0;
    color: var(--text-muted);
    font: var(--type-code);
    font-size: var(--text-xs);
    overflow-wrap: anywhere;
  }
  .currency-grid {
    display: grid;
    gap: var(--space-5);
  }
  .currency-card {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    border: var(--border-width) solid var(--border-subtle);
    background: var(--surface-editor);
  }
  .currency-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
  }
  .currency-code {
    font: var(--type-ui-strong);
    letter-spacing: var(--tracking-wide);
  }
  .currency-preview {
    font: var(--weight-regular) var(--text-xl) / 1 var(--font-display);
    font-variant-numeric: tabular-nums;
    display: inline-flex;
    align-items: baseline;
    gap: var(--space-3);
  }
  .currency-preview del {
    color: var(--text-muted);
    font-size: var(--text-md);
  }
  .currency-preview ins {
    padding: var(--space-1) var(--space-3);
    background: var(--accent);
    color: var(--text-on-accent);
    text-decoration: none;
  }
  .field-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }
  .field {
    display: grid;
    gap: var(--space-2);
  }
  .field span {
    color: var(--text-secondary);
    font: var(--type-caption);
  }
  .field input,
  .field select {
    inline-size: 100%;
    min-block-size: var(--h-control);
    padding: var(--space-3) var(--space-5);
    border: var(--border-width) solid var(--border-default);
    border-radius: var(--radius-xs);
    background: var(--surface-input);
    color: var(--text-primary);
    font: var(--type-ui);
  }
  .field input {
    font-variant-numeric: tabular-nums;
  }
  .field input[readonly] {
    background: var(--surface-panel);
    color: var(--text-secondary);
  }
  .field input[aria-invalid="true"] {
    border-color: var(--status-error);
  }
  .error-banner {
    margin: 0;
    padding: var(--space-4) var(--space-5);
    background: var(--status-error-bg);
    color: var(--status-error);
    font: var(--type-caption);
    font-weight: var(--weight-medium);
  }
  .status-banner {
    margin: 0;
    color: var(--status-success);
    font: var(--type-caption);
    font-weight: var(--weight-medium);
  }
  .readonly-note {
    margin: 0;
    color: var(--text-muted);
    font: var(--type-caption);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-4);
  }
  .actions button,
  .create-button,
  .add-price-button {
    min-block-size: var(--h-control);
    padding: var(--space-4) var(--space-6);
    border: var(--border-width) solid var(--border-default);
    border-radius: var(--radius-xs);
    background: transparent;
    color: var(--text-primary);
    font: var(--type-ui-strong);
    cursor: pointer;
    transition: var(--transition-control);
  }
  .actions button:hover:not(:disabled),
  .create-button:hover:not(:disabled),
  .add-price-button:hover:not(:disabled) {
    background: var(--surface-hover);
  }
  .actions button.primary,
  .create-button,
  .add-price-button {
    background: var(--text-primary);
    border-color: var(--text-primary);
    color: var(--background-color);
  }
  .actions button.primary:hover:not(:disabled),
  .create-button:hover:not(:disabled),
  .add-price-button:hover:not(:disabled) {
    opacity: 0.9;
  }
  .actions button.danger {
    border-color: var(--status-error);
    color: var(--status-error);
    margin-inline-start: auto;
  }
  .actions button.danger:hover:not(:disabled) {
    background: var(--status-error-bg);
  }
  .actions button.danger-solid {
    background: var(--status-error);
    border-color: var(--status-error);
    color: var(--background-color);
  }
  .actions button.danger-solid:hover:not(:disabled) {
    opacity: 0.9;
  }
  .remove-panel {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    border: var(--border-width) solid var(--status-error);
    border-radius: var(--radius-xs);
    background: var(--status-error-bg);
  }
  .remove-message {
    margin: 0;
    color: var(--status-error);
    font: var(--type-caption);
    font-weight: var(--weight-medium);
    line-height: var(--leading-body);
  }
  .actions button:disabled,
  .create-button:disabled,
  .add-price-button:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .add-panel-head {
    display: grid;
    gap: var(--space-2);
  }
  .add-panel-head h2 {
    margin: 0;
    font: var(--type-title);
  }
  .add-panel-head p,
  .add-match-hint {
    margin: 0;
    color: var(--text-secondary);
    font: var(--type-caption);
    line-height: var(--leading-body);
  }
  .empty-results {
    margin: 0;
    padding: var(--space-8);
    border: var(--border-width) solid var(--border-subtle);
    background: var(--surface-card);
    color: var(--text-secondary);
    text-align: center;
  }
  :focus-visible {
    outline: var(--focus-ring-width) solid var(--border-focus);
    outline-offset: var(--focus-ring-offset);
  }
  @container (max-width: 30rem) {
    :host {
      padding: var(--space-6);
    }
    .field-row {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;

const shellTemplate = html`
  <div class="shell">
    <header class="header">
      <div class="header-top">
        <div class="heading-copy">
          <h1>Product pricing</h1>
          <p class="lead">
            Prices are keyed by source item ID so external pricing feeds never depend on fragment
            paths. Select any item to edit EUR, USD, and CHF prices or create a missing product
            fragment.
          </p>
        </div>
        <button type="button" class="add-price-button" data-action="start-add" hidden>
          Add price
        </button>
      </div>
      <div class="stats" aria-live="polite">
        <span class="stat" data-stat="products"></span>
        <span class="stat">EUR · USD · CHF</span>
        <span class="stat" data-stat="reduced"></span>
        <span class="stat is-warning" data-stat="missing" hidden></span>
      </div>
    </header>

    <section class="toolbar" aria-label="Find a product">
      <div class="search-row">
        <label class="search-box">
          <input
            type="search"
            data-search
            aria-label="Search by product name, category, or item ID"
            placeholder="Search by product name, category, or item ID..."
          />
        </label>
        <p class="result-summary" data-result-summary></p>
      </div>
      <div class="filter-bar">
        <div class="filters" role="group" aria-label="Filter by category" data-filters></div>
        <label class="reduced-filter">
          <input type="checkbox" data-reduced-only />
          <span data-reduced-label>Only discounted (0)</span>
        </label>
      </div>
    </section>

    <div class="workspace" data-view="lookup">
      <section class="lookup-pane" aria-label="Product lookup results">
        <div class="product-grid" data-product-grid></div>
        <p class="empty-results" data-empty-lookup hidden>
          No price entries match this filter. Try another name, item ID, or category.
        </p>
        <button type="button" class="show-more" data-show-more hidden>Show more products</button>
      </section>

      <aside class="detail-pane" aria-label="Selected product prices" data-detail-pane></aside>
    </div>
  </div>
  <slot hidden></slot>
  <slot name="provenance"></slot>
`;

const productCardTemplate = html`
  <button type="button" class="product-card">
    <div class="thumb">
      <img alt="" loading="lazy" />
      <span class="thumb-fallback" aria-hidden="true"></span>
    </div>
    <div class="card-body">
      <span class="card-title"></span>
      <span class="card-meta"></span>
      <span class="card-prices"></span>
    </div>
  </button>
`;

const filterPillTemplate = html`<button type="button" class="filter-pill"></button>`;

const emptyDetailTemplate = html`
  <div class="empty-detail">
    <h2>Find a product to edit</h2>
    <p>
      Search by name, category, or source item ID on the left, then select an entry to update its
      EUR, USD, and CHF prices or create a missing product fragment.
    </p>
  </div>
`;

const selectedDetailTemplate = html`
  <div class="selected-head">
    <div class="thumb">
      <img alt="" />
      <span class="thumb-fallback" aria-hidden="true"></span>
    </div>
    <div class="selected-meta">
      <h2></h2>
      <p class="selected-catalog-title"></p>
      <div class="selected-links">
        <code class="selected-code"></code>
        <code class="selected-path" hidden></code>
        <button type="button" class="link-button" data-action="open-product" hidden>
          Edit product
        </button>
        <a class="product-link" target="_blank" rel="noopener" hidden>View live page</a>
      </div>
    </div>
  </div>
  <section class="create-fragment-panel" data-create-panel hidden>
    <h3>No product fragment yet</h3>
    <p class="create-fragment-copy">
      Create a product fragment linked to this source item ID so storefront pages can display it
      with these prices.
    </p>
    <div class="field-row">
      <label class="field">
        <span>Category</span>
        <select data-create-category></select>
      </label>
      <label class="field">
        <span>Product name</span>
        <input
          type="text"
          autocomplete="off"
          placeholder="e.g. Oslo oak bench"
          data-create-name
        />
      </label>
    </div>
    <p class="create-preview-path" data-create-preview></p>
    <p class="error-banner" role="alert" data-create-error hidden></p>
    <div class="actions">
      <button type="button" class="create-button" data-action="create-fragment">
        Create product fragment
      </button>
    </div>
  </section>
  <div class="currency-grid"></div>
  <p class="error-banner" role="alert" data-price-error hidden></p>
  <p class="status-banner" role="status" hidden></p>
  <section class="remove-panel" data-remove-panel hidden>
    <p class="remove-message" role="alert" data-remove-message></p>
    <div class="actions">
      <button type="button" class="danger-solid" data-action="confirm-remove" hidden>
        Confirm removal
      </button>
      <button type="button" data-action="cancel-remove">Cancel</button>
    </div>
  </section>
  <p class="readonly-note" hidden>
    Read-only view. Open this file in the Temel Editor with edit access to change prices.
  </p>
  <div class="actions" data-primary-actions>
    <button type="button" class="primary" data-action="save">Save prices</button>
    <button type="button" data-action="reset">Reset</button>
    <button type="button" data-action="clear-reduced">Clear reductions</button>
    <button type="button" class="danger" data-action="remove">Remove price</button>
  </div>
`;

const addPriceTemplate = html`
  <div class="add-panel-head">
    <h2>Add price</h2>
    <p>
      Enter a source item ID and whole-number EUR, USD, and CHF prices. Use letters, digits,
      hyphens, or underscores (no file paths).
    </p>
  </div>
  <label class="field">
    <span>Source item ID</span>
    <input
      type="text"
      autocomplete="off"
      placeholder="e.g. B09NEWITEM1"
      list="unpriced-item-ids"
      data-new-item-id
    />
    <datalist id="unpriced-item-ids"></datalist>
  </label>
  <p class="add-match-hint" data-add-match-hint></p>
  <div class="currency-grid"></div>
  <p class="error-banner" role="alert" data-add-error hidden></p>
  <div class="actions">
    <button type="button" class="primary" data-action="commit-add">Add price</button>
    <button type="button" data-action="cancel-add">Cancel</button>
  </div>
`;

const currencyCardTemplate = html`
  <div class="currency-card">
    <div class="currency-head">
      <span class="currency-code"></span>
      <output class="currency-preview"></output>
    </div>
    <div class="field-row">
      <label class="field">
        <span class="regular-label"></span>
        <input type="text" inputmode="numeric" autocomplete="off" data-kind="regular" />
      </label>
      <label class="field">
        <span class="reduced-label"></span>
        <input
          type="text"
          inputmode="numeric"
          autocomplete="off"
          placeholder="None"
          data-kind="reduced"
        />
      </label>
    </div>
  </div>
`;

/**
 * Custom Yuva pricing editor backed by three `<temel-data-list>` children keyed by Source item ID
 * (`data-item-id`). Discovers product fragments from the active workspace so price data never
 * stores product paths, and creates missing product fragments directly from unlinked price entries.
 */
export class YuvaPriceBook extends TemelElement(HTMLElement) {
  static temelSlots = ["", "provenance"];
  static styles = [styles];
  static template = shellTemplate;

  #entries = [];
  #listsById = new Map();
  #recordsByItemId = new Map();
  #query = "";
  #lastRouteQuery = "";
  #category = "all";
  #reducedOnly = false;
  #visibleLimit = PAGE_SIZE;
  #selectedItemId = null;
  #isAdding = false;
  #addDraft = null;
  #addError = "";
  #draft = null;
  #draftError = "";
  #statusMessage = "";
  #createCategory = PRODUCT_CATEGORIES[0].id;
  #createName = "";
  #createError = "";
  #isCreatingFragment = false;
  #removePhase = "idle";
  #removeMessage = "";
  #removeToken = 0;
  #isComposing = false;
  #editorBridge = null;
  #events = null;
  #catalog = new ProductCatalogIndex(this.handleCatalogUpdated.bind(this));

  #addPriceButton;
  #searchInput;
  #resultSummary;
  #filtersEl;
  #reducedCheckbox;
  #reducedLabel;
  #statProducts;
  #statReduced;
  #statMissing;
  #productGrid;
  #emptyLookup;
  #showMoreButton;
  #detailPane;

  constructor() {
    super();
    const root = this.shadowRoot;
    this.#addPriceButton = root.querySelector('[data-action="start-add"]');
    this.#searchInput = root.querySelector("[data-search]");
    this.#resultSummary = root.querySelector("[data-result-summary]");
    this.#filtersEl = root.querySelector("[data-filters]");
    this.#reducedCheckbox = root.querySelector("[data-reduced-only]");
    this.#reducedLabel = root.querySelector("[data-reduced-label]");
    this.#statProducts = root.querySelector('[data-stat="products"]');
    this.#statReduced = root.querySelector('[data-stat="reduced"]');
    this.#statMissing = root.querySelector('[data-stat="missing"]');
    this.#productGrid = root.querySelector("[data-product-grid]");
    this.#emptyLookup = root.querySelector("[data-empty-lookup]");
    this.#showMoreButton = root.querySelector("[data-show-more]");
    this.#detailPane = root.querySelector("[data-detail-pane]");
  }

  connectedCallback() {
    super.connectedCallback();
    this.#events?.abort();
    this.#events = new AbortController();
    const options = { signal: this.#events.signal };
    this.shadowRoot.addEventListener("click", this.handleShadowClick.bind(this), options);
    this.shadowRoot.addEventListener("input", this.handleShadowInput.bind(this), options);
    this.shadowRoot.addEventListener("change", this.handleShadowChange.bind(this), options);
    this.shadowRoot.addEventListener("keydown", this.handleShadowKeydown.bind(this), options);
    this.shadowRoot.addEventListener(
      "compositionstart",
      this.handleCompositionStart.bind(this),
      options,
    );
    this.shadowRoot.addEventListener(
      "compositionend",
      this.handleCompositionEnd.bind(this),
      options,
    );
    this.addEventListener("temel-changed", this.handleContentChange.bind(this), options);
    this.#catalog.connect(this.#editorBridge);
    this.#syncFromDom();
  }

  disconnectedCallback() {
    this.#events?.abort();
    this.#catalog.disconnect();
    super.disconnectedCallback();
  }

  onTemel() {
    this.#syncFromDom();
  }

  /** Called by `yuva-price-book.author.js` `connect()` to wire Editor transactions and catalog reads. */
  attachEditorBridge(bridge) {
    this.#editorBridge = bridge;
    this.#syncSearchFromBridge(bridge);
    this.#catalog.connect(bridge);
    this.#syncFromDom();
  }

  /** Called when the Editor context updates (permissions, Undo/Redo, suspension, source change). */
  updateEditorBridge(bridge) {
    this.#editorBridge = bridge;
    this.#syncSearchFromBridge(bridge);
    this.#catalog.connect(bridge);
    this.#syncFromDom();
  }

  detachEditorBridge() {
    this.#editorBridge = null;
    this.#catalog.disconnect();
    this.#isAdding = false;
    this.#addDraft = null;
    this.#addError = "";
    this.#draft = null;
    this.#draftError = "";
    this.#resetRemoveState();
    this.#renderHeaderActions();
    this.#renderDetailPane();
  }

  #syncSearchFromBridge(bridge) {
    const routeQuery = bridge?.hash?.q ?? "";
    if (routeQuery === this.#lastRouteQuery) return;
    this.#lastRouteQuery = routeQuery;
    if (this.#query === routeQuery) return;
    this.#query = routeQuery;
    this.#visibleLimit = PAGE_SIZE;
    if (this.#searchInput && this.#searchInput.value !== routeQuery) {
      this.#searchInput.value = routeQuery;
    }
  }

  #syncSearchHash() {
    const nextQuery = this.#query.trim();
    if (nextQuery === this.#lastRouteQuery) return;
    this.#lastRouteQuery = nextQuery;
    this.#editorBridge?.setHash?.({ q: nextQuery || null });
  }

  /** Settle or discard any unsaved draft before Save, Undo/Redo, navigation, or suspension. */
  prepareToLeave({ reason } = {}) {
    if (reason === "discard") {
      this.#isAdding = false;
      this.#addDraft = null;
      this.#addError = "";
      this.#resetDraftFromRecord();
      this.#statusMessage = "";
      this.#publishDraftState();
      this.#renderDetailPane();
      return true;
    }
    if (this.#isComposing) return false;
    if (this.#isAdding) {
      if (!this.#hasDirtyAddDraft()) {
        this.#cancelAddPrice();
        return true;
      }
      return this.#commitAddPrice();
    }
    if (!this.#hasDirtyDraft()) return true;
    return this.#commitDraft();
  }

  get #isEditable() {
    return Boolean(
      this.#editorBridge && !this.#editorBridge.isReadOnly && !this.#editorBridge.isSuspended,
    );
  }

  get #canCreateFragment() {
    return Boolean(this.#editorBridge?.canCreateDocument && !this.#isCreatingFragment);
  }

  handleContentChange() {
    this.#syncFromDom();
  }

  handleCatalogUpdated() {
    this.#renderStats();
    this.#renderFilters();
    this.#renderProductList();
    if (this.#isAdding) this.#updateAddPricePreviews();
    else this.#syncDetailCatalogState();
  }

  handleCompositionStart() {
    this.#isComposing = true;
  }

  handleCompositionEnd() {
    this.#isComposing = false;
  }

  handleShadowClick(event) {
    const filterButton = event.target.closest?.("[data-filter]");
    if (filterButton) {
      this.#applyFilter(filterButton.dataset.filter);
      return;
    }
    if (event.target.closest?.("[data-show-more]")) {
      this.#visibleLimit += PAGE_SIZE;
      this.#renderProductList();
      return;
    }
    const cardButton = event.target.closest?.(".product-card[data-item-id]");
    if (cardButton) {
      this.#selectItem(cardButton.dataset.itemId, { toggle: true });
      return;
    }
    const actionButton = event.target.closest?.("[data-action]");
    if (actionButton) {
      this.#handleEditorAction(actionButton.dataset.action);
    }
  }

  handleShadowChange(event) {
    if (event.target === this.#reducedCheckbox) {
      this.#reducedOnly = this.#reducedCheckbox.checked;
      this.#visibleLimit = PAGE_SIZE;
      this.#renderProductList();
      return;
    }
    if (event.target?.matches?.("[data-create-category]")) {
      this.#createCategory = event.target.value;
      this.#createError = "";
      this.#updateCreateFragmentPreview();
    }
  }

  handleShadowInput(event) {
    const target = event.target;
    if (target === this.#searchInput) {
      this.#query = target.value;
      this.#visibleLimit = PAGE_SIZE;
      this.#syncSearchHash();
      this.#renderProductList();
      return;
    }
    if (target?.matches?.("[data-create-name]")) {
      this.#createName = target.value;
      this.#createError = "";
      this.#updateCreateFragmentPreview();
      return;
    }
    if (target?.matches?.("[data-new-item-id]") && this.#addDraft) {
      this.#addDraft.itemId = target.value;
      this.#addError = "";
      this.#publishDraftState();
      this.#updateAddPricePreviews();
      return;
    }
    if (target?.matches?.("input[data-currency][data-kind]") && this.#isAdding && this.#addDraft) {
      const currency = target.dataset.currency;
      const kind = target.dataset.kind;
      this.#addDraft[kind][currency] = target.value;
      this.#addError = "";
      this.#publishDraftState();
      this.#updateAddPricePreviews();
      return;
    }
    if (target?.matches?.("input[data-currency][data-kind]") && this.#draft) {
      const currency = target.dataset.currency;
      const kind = target.dataset.kind;
      this.#draft[kind][currency] = target.value;
      this.#draftError = "";
      this.#statusMessage = "";
      if (this.#removePhase !== "idle") {
        this.#resetRemoveState();
        this.#updateRemovePanel();
      }
      this.#publishDraftState();
      this.#updateLiveCurrencyPreviews();
    }
  }

  handleShadowKeydown(event) {
    if (event.isComposing || this.#isComposing) return;
    if (event.key === "Escape" && this.#removePhase !== "idle") {
      event.preventDefault();
      event.stopPropagation();
      this.#cancelRemovePrice({ restoreFocus: true });
      return;
    }
    if (event.target?.matches?.("[data-create-name]") && event.key === "Enter") {
      event.preventDefault();
      void this.#createMissingProductFragment();
      return;
    }
    if (this.#isAdding && event.target?.matches?.("[data-new-item-id], input[data-currency][data-kind]")) {
      if (event.key === "Enter") {
        event.preventDefault();
        this.#commitAddPrice();
      } else if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.#cancelAddPrice();
      }
      return;
    }
    const input = event.target?.closest?.("input[data-currency][data-kind]");
    if (!input) return;
    if (event.key === "Enter") {
      event.preventDefault();
      this.#commitDraft();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      this.#resetDraftFromRecord();
      this.#statusMessage = "";
      this.#publishDraftState();
      this.#renderDetailPane();
    }
  }

  #syncFromDom() {
    const { listsById, entries, recordsByItemId } = readPriceBookEntries(this);
    this.#listsById = listsById;
    this.#entries = entries;
    this.#recordsByItemId = recordsByItemId;
    if (this.#selectedItemId && !recordsByItemId.has(this.#selectedItemId)) {
      this.#selectedItemId = null;
      this.#draft = null;
      this.#draftError = "";
      this.#resetRemoveState();
    } else if (this.#selectedItemId && !this.#hasDirtyDraft()) {
      this.#resetDraftFromRecord();
    }
    this.#renderHeaderActions();
    this.#renderStats();
    this.#renderFilters();
    this.#renderProductList();
    if (!this.#isAdding) this.#renderDetailPane();
    else this.#updateAddPricePreviews();
    this.#publishDraftState();
  }

  #renderHeaderActions() {
    if (!this.#addPriceButton) return;
    this.#addPriceButton.hidden = !this.#isEditable;
    this.#addPriceButton.setAttribute("aria-pressed", String(this.#isAdding));
  }

  #applyFilter(filterValue) {
    this.#category = filterValue;
    this.#visibleLimit = PAGE_SIZE;
    this.#renderFilters();
    this.#renderProductList();
  }

  #selectItem(itemId, options = {}) {
    if (this.#isAdding) {
      if (this.#hasDirtyAddDraft() && !this.#commitAddPrice()) return;
      this.#isAdding = false;
      this.#addDraft = null;
      this.#addError = "";
    }
    if (itemId === this.#selectedItemId) {
      if (options.toggle) {
        this.#clearSelection(itemId);
      }
      return;
    }
    if (this.#hasDirtyDraft() && !this.#commitDraft()) return;
    this.#selectedItemId = itemId;
    this.#statusMessage = "";
    this.#createName = "";
    this.#createError = "";
    this.#resetRemoveState();
    this.#resetDraftFromRecord();
    const product = this.#catalog.getByItemId(itemId);
    if (product?.imageRef) {
      this.#catalog.requestImages([product.imageRef], { prioritize: true });
    }
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
  }

  #clearSelection(restoreFocusItemId = null) {
    if (this.#hasDirtyDraft() && !this.#commitDraft()) return;
    const shouldRestoreFocus =
      restoreFocusItemId !== null &&
      this.shadowRoot.activeElement?.closest?.(".product-card[data-item-id]")?.dataset.itemId ===
        restoreFocusItemId;
    this.#selectedItemId = null;
    this.#draft = null;
    this.#draftError = "";
    this.#statusMessage = "";
    this.#createError = "";
    this.#resetRemoveState();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
    if (shouldRestoreFocus) {
      const card = [...this.#productGrid.querySelectorAll(".product-card[data-item-id]")].find(
        (element) => element.dataset.itemId === restoreFocusItemId,
      );
      card?.focus();
    }
  }

  #handleEditorAction(action) {
    if (action === "start-add") {
      this.#startAddPrice();
      return;
    }
    if (action === "commit-add") {
      this.#commitAddPrice();
      return;
    }
    if (action === "cancel-add") {
      this.#cancelAddPrice();
      return;
    }
    if (action === "open-product") {
      const product = this.#selectedItemId ? this.#catalog.getByItemId(this.#selectedItemId) : null;
      if (product?.path && this.#editorBridge?.openDocument) {
        void this.#editorBridge.openDocument(product.path);
      }
      return;
    }
    if (action === "create-fragment") {
      void this.#createMissingProductFragment();
      return;
    }
    if (!this.#isEditable || !this.#selectedItemId) return;
    if (action === "save") {
      this.#commitDraft();
      return;
    }
    if (action === "reset") {
      this.#resetDraftFromRecord();
      this.#resetRemoveState();
      this.#statusMessage = "";
      this.#publishDraftState();
      this.#renderDetailPane();
      return;
    }
    if (action === "clear-reduced" && this.#draft) {
      for (const { code } of PRICE_CURRENCIES) this.#draft.reduced[code] = "";
      this.#draftError = "";
      this.#resetRemoveState();
      this.#commitDraft("Clear campaign reductions");
      return;
    }
    if (action === "remove") {
      void this.#startRemoveSelectedPrice();
      return;
    }
    if (action === "confirm-remove") {
      this.#confirmRemoveSelectedPrice();
      return;
    }
    if (action === "cancel-remove") {
      this.#cancelRemovePrice({ restoreFocus: true });
    }
  }

  #resetRemoveState() {
    this.#removeToken += 1;
    this.#removePhase = "idle";
    this.#removeMessage = "";
  }

  #cancelRemovePrice({ restoreFocus = false } = {}) {
    this.#resetRemoveState();
    this.#updateRemovePanel();
    this.#updateLiveCurrencyPreviews();
    if (restoreFocus) {
      this.#detailPane.querySelector('[data-action="remove"]')?.focus();
    }
  }

  async #startRemoveSelectedPrice() {
    if (!this.#isEditable || !this.#selectedItemId || this.#removePhase === "checking") return;
    const itemId = this.#selectedItemId;
    const record = this.#recordsByItemId.get(itemId);
    if (!record) return;
    const token = ++this.#removeToken;
    this.#removePhase = "checking";
    this.#removeMessage = `Checking whether any documents use ${itemId}...`;
    this.#statusMessage = "";
    this.#updateRemovePanel();
    this.#updateLiveCurrencyPreviews();
    try {
      const referrers = await this.#findReferrersForItem(itemId);
      if (token !== this.#removeToken || this.#selectedItemId !== itemId) return;
      if (referrers.length > 0) {
        const sample = referrers.slice(0, 3).join(", ");
        const overflow = referrers.length > 3 ? `, and ${referrers.length - 3} more` : "";
        const noun = referrers.length === 1 ? "document" : "documents";
        this.#removePhase = "refused";
        this.#removeMessage = `Cannot remove ${itemId}: used by ${referrers.length} ${noun} (${sample}${overflow}).`;
      } else {
        this.#removePhase = "confirm";
        this.#removeMessage = `Remove EUR, USD, and CHF prices for ${itemId}? No document references this item.`;
      }
      this.#updateRemovePanel();
      this.#updateLiveCurrencyPreviews();
      if (this.#removePhase === "confirm") {
        this.#detailPane.querySelector('[data-action="cancel-remove"]')?.focus();
      }
    } catch (error) {
      if (token !== this.#removeToken || this.#selectedItemId !== itemId) return;
      this.#removePhase = "error";
      this.#removeMessage =
        error instanceof Error
          ? `Could not verify references before removing: ${error.message}`
          : "Could not verify references before removing.";
      this.#updateRemovePanel();
      this.#updateLiveCurrencyPreviews();
    }
  }

  #confirmRemoveSelectedPrice() {
    if (!this.#isEditable || !this.#selectedItemId || this.#removePhase !== "confirm") return;
    const itemId = this.#selectedItemId;
    const record = this.#recordsByItemId.get(itemId);
    if (!record) return;
    this.#editorBridge.transact({
      label: `Remove price for ${itemId}`,
      apply: (mutation) => {
        for (const { code } of PRICE_CURRENCIES) {
          const node = record.nodes[code];
          if (node?.isConnected) mutation.deleteElement(node);
        }
      },
    });
    this.#resetRemoveState();
    this.#selectedItemId = null;
    this.#draft = null;
    this.#draftError = "";
    this.#statusMessage = "";
    this.#syncFromDom();
  }

  async #findReferrersForItem(itemId) {
    if (this.#editorBridge?.canInspectDocuments && this.#editorBridge?.findDataListReferrers) {
      return this.#editorBridge.findDataListReferrers({
        listIds: PRICE_CURRENCIES.map((currency) => currency.listId),
        value: itemId,
      });
    }
    const product = this.#catalog.getByItemId(itemId);
    return product ? [product.path.replace(/^\/+/u, "")] : [];
  }

  #startAddPrice() {
    if (!this.#isEditable) return;
    if (this.#isAdding) {
      this.#detailPane.querySelector("[data-new-item-id]")?.focus();
      return;
    }
    if (this.#hasDirtyDraft() && !this.#commitDraft()) return;
    this.#selectedItemId = null;
    this.#draft = null;
    this.#draftError = "";
    this.#statusMessage = "";
    this.#resetRemoveState();
    this.#isAdding = true;
    this.#addError = "";
    this.#addDraft = {
      itemId: "",
      regular: { eur: "", usd: "", chf: "" },
      reduced: { eur: "", usd: "", chf: "" },
    };
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
    this.#detailPane.querySelector("[data-new-item-id]")?.focus();
  }

  #cancelAddPrice() {
    this.#isAdding = false;
    this.#addDraft = null;
    this.#addError = "";
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
  }

  #hasDirtyAddDraft() {
    if (!this.#isAdding || !this.#addDraft) return false;
    if (this.#addDraft.itemId.trim() !== "") return true;
    return PRICE_CURRENCIES.some(
      ({ code }) =>
        this.#addDraft.regular[code].trim() !== "" || this.#addDraft.reduced[code].trim() !== "",
    );
  }

  #validateAddDraft() {
    if (!this.#addDraft) return null;
    const itemId = this.#addDraft.itemId.trim();
    if (!itemId) return "Enter a source item ID.";
    if (!isValidItemId(itemId)) {
      return "Use letters, digits, hyphens, or underscores for the source item ID (no slashes or spaces).";
    }
    if (this.#recordsByItemId.has(itemId)) {
      return `Source item ID ${itemId} already exists. Select it from the list to edit.`;
    }
    for (const { code, label } of PRICE_CURRENCIES) {
      if (parseAmountText(this.#addDraft.regular[code]) === null) {
        return `Enter a whole-number ${label} regular price (0 or higher).`;
      }
      const reducedRaw = this.#addDraft.reduced[code].trim();
      if (reducedRaw !== "" && reducedRaw !== "-" && parseAmountText(reducedRaw) === null) {
        return `Enter a whole-number ${label} reduced price, or leave blank for no reduction.`;
      }
    }
    return null;
  }

  #commitAddPrice() {
    if (!this.#isAdding || !this.#addDraft) return true;
    if (!this.#isEditable) return false;
    const error = this.#validateAddDraft();
    if (error) {
      this.#addError = error;
      this.#publishDraftState();
      this.#updateAddPricePreviews();
      return false;
    }
    const itemId = this.#addDraft.itemId.trim();
    const draft = this.#addDraft;
    this.#editorBridge.transact({
      label: `Add price for ${itemId}`,
      apply: (mutation) => {
        for (const currency of PRICE_CURRENCIES) {
          const regularText = String(parseAmountText(draft.regular[currency.code]));
          const reducedParsed = parseAmountText(draft.reduced[currency.code]);
          const reducedAttr = reducedParsed === null ? null : String(reducedParsed);
          this.#writeCurrencyEntry(
            mutation,
            currency.listId,
            null,
            itemId,
            regularText,
            reducedAttr,
          );
        }
      },
    });
    this.#isAdding = false;
    this.#addDraft = null;
    this.#addError = "";
    this.#selectedItemId = itemId;
    this.#createName = "";
    this.#createError = "";
    this.#statusMessage = "Price added.";
    this.#draftError = "";
    this.#query = "";
    this.#category = "all";
    this.#reducedOnly = false;
    if (this.#searchInput) this.#searchInput.value = "";
    this.#syncSearchHash();
    this.#syncFromDom();
    return true;
  }

  async #createMissingProductFragment() {
    if (!this.#selectedItemId || !this.#canCreateFragment) return;
    const itemId = this.#selectedItemId;
    const displayName = this.#createName.trim();
    const slug = slugifyProductName(displayName);
    if (!displayName || !slug) {
      this.#createError = "Enter a product name using letters or numbers.";
      this.#updateCreateFragmentPreview();
      return;
    }
    if (this.#hasDirtyDraft() && !this.#commitDraft()) return;
    const htmlSource = buildProductFragmentHtml({
      itemId,
      category: this.#createCategory,
      slug,
      displayName,
    });
    this.#isCreatingFragment = true;
    this.#createError = "";
    this.#updateCreateFragmentPreview();
    try {
      await this.#editorBridge.createDocument({
        folder: `/products/${this.#createCategory}`,
        name: slug,
        html: htmlSource,
        open: true,
      });
    } catch (error) {
      this.#isCreatingFragment = false;
      this.#createError =
        error instanceof Error ? error.message : "Could not create product fragment.";
      this.#updateCreateFragmentPreview();
    }
  }

  #resetDraftFromRecord() {
    const record = this.#selectedItemId ? this.#recordsByItemId.get(this.#selectedItemId) : null;
    if (!record) {
      this.#draft = null;
      this.#draftError = "";
      return;
    }
    this.#draft = {
      regular: { ...record.regularRaw },
      reduced: { ...record.reducedRaw },
    };
    this.#draftError = "";
  }

  #hasDirtyDraft() {
    if (!this.#selectedItemId || !this.#draft) return false;
    const record = this.#recordsByItemId.get(this.#selectedItemId);
    if (!record) return false;
    return PRICE_CURRENCIES.some(
      ({ code }) =>
        this.#draft.regular[code].trim() !== record.regularRaw[code] ||
        this.#draft.reduced[code].trim() !== record.reducedRaw[code],
    );
  }

  #validateDraft() {
    if (!this.#draft) return null;
    for (const { code, label } of PRICE_CURRENCIES) {
      if (parseAmountText(this.#draft.regular[code]) === null) {
        return `Enter a whole-number ${label} regular price (0 or higher).`;
      }
      const reducedRaw = this.#draft.reduced[code].trim();
      if (reducedRaw !== "" && reducedRaw !== "-" && parseAmountText(reducedRaw) === null) {
        return `Enter a whole-number ${label} reduced price, or leave blank for no reduction.`;
      }
    }
    return null;
  }

  #commitDraft(customLabel = null) {
    if (!this.#selectedItemId || !this.#draft) return true;
    if (!this.#isEditable) return false;
    const error = this.#validateDraft();
    if (error) {
      this.#draftError = error;
      this.#publishDraftState();
      this.#renderDetailPane();
      return false;
    }
    if (!this.#hasDirtyDraft()) {
      this.#draftError = "";
      this.#publishDraftState();
      return true;
    }
    const record = this.#recordsByItemId.get(this.#selectedItemId);
    if (!record) return false;
    const label = customLabel ?? `Update prices for ${this.#displayTitle(record)}`;
    this.#editorBridge.transact({
      label,
      apply: (mutation) => {
        for (const currency of PRICE_CURRENCIES) {
          const regularText = String(parseAmountText(this.#draft.regular[currency.code]));
          const reducedParsed = parseAmountText(this.#draft.reduced[currency.code]);
          const reducedAttr = reducedParsed === null ? null : String(reducedParsed);
          this.#writeCurrencyEntry(
            mutation,
            currency.listId,
            record.nodes[currency.code],
            record.itemId,
            regularText,
            reducedAttr,
          );
        }
      },
    });
    this.#statusMessage = "Prices saved.";
    this.#draftError = "";
    this.#syncFromDom();
    return true;
  }

  #writeCurrencyEntry(mutation, listId, existingNode, itemId, regularText, reducedAttr) {
    if (existingNode) {
      if ((existingNode.textContent?.trim() ?? "") !== regularText) {
        mutation.updateElementText(existingNode, regularText);
      }
      const currentReduced = existingNode.getAttribute("data-reduced");
      if (currentReduced !== reducedAttr) {
        mutation.updateElementAttributes(existingNode, { "data-reduced": reducedAttr });
      }
      return;
    }
    const listElement = this.#listsById.get(listId);
    if (!listElement) return;
    const attrs =
      reducedAttr === null ? { value: itemId } : { value: itemId, "data-reduced": reducedAttr };
    const position = sortedInsertPosition(listElement, itemId);
    mutation.insertElement(
      {
        tag: "data",
        attrs,
        children: [{ type: "text", textContent: regularText }],
      },
      listElement,
      position,
    );
  }

  #publishDraftState() {
    if (!this.#editorBridge) return;
    if (this.#isAdding) {
      if (this.#addError) this.#editorBridge.setDraftState("invalid");
      else if (this.#hasDirtyAddDraft()) this.#editorBridge.setDraftState("pending");
      else this.#editorBridge.setDraftState(null);
      return;
    }
    if (this.#draftError) this.#editorBridge.setDraftState("invalid");
    else if (this.#hasDirtyDraft()) this.#editorBridge.setDraftState("pending");
    else this.#editorBridge.setDraftState(null);
  }

  #missingFragmentCount() {
    if (!this.#catalog.isReady) return 0;
    return this.#entries.filter((record) => !this.#catalog.getByItemId(record.itemId)).length;
  }

  #matchingEntries() {
    const tokens = this.#query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
    const matches = this.#entries.filter((record) => {
      const product = this.#catalog.getByItemId(record.itemId);
      if (this.#category === UNLINKED_FILTER) {
        if (!this.#catalog.isReady || product) return false;
      } else if (this.#category !== "all" && product?.category !== this.#category) {
        return false;
      }
      if (this.#reducedOnly && !hasActiveReduction(record)) return false;
      if (tokens.length === 0) return true;
      const haystack = [
        record.itemId,
        product?.path ?? "",
        product?.categoryLabel ?? "",
        product?.slugTitle ?? "",
        product?.displayName ?? "",
        product?.title ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
    return matches.toSorted((left, right) => {
      const leftMissing = this.#catalog.isReady && !this.#catalog.getByItemId(left.itemId);
      const rightMissing = this.#catalog.isReady && !this.#catalog.getByItemId(right.itemId);
      if (leftMissing !== rightMissing) return leftMissing ? -1 : 1;
      return this.#displayTitle(left).localeCompare(this.#displayTitle(right));
    });
  }

  #displayTitle(record) {
    const product = this.#catalog.getByItemId(record.itemId);
    return product?.displayName || product?.title || product?.slugTitle || record.itemId;
  }

  #imageFor(product) {
    if (!product) return { src: "", alt: "" };
    if (product.directImageSrc) return { src: product.directImageSrc, alt: product.imageAlt };
    const cached = this.#catalog.getImage(product.imageRef);
    return {
      src: cached?.src ?? "",
      alt: product.imageAlt || cached?.alt || product.displayName || product.title || "",
    };
  }

  #renderStats() {
    const total = this.#entries.length;
    const reducedCount = this.#entries.filter(hasActiveReduction).length;
    const missingCount = this.#missingFragmentCount();
    this.#statProducts.textContent = `${total} ${total === 1 ? "product" : "products"}`;
    this.#statReduced.textContent =
      reducedCount > 0
        ? `${reducedCount} active ${reducedCount === 1 ? "reduction" : "reductions"}`
        : "No active reductions";
    this.#statReduced.classList.toggle("is-accent", reducedCount > 0);
    this.#statMissing.hidden = missingCount === 0;
    if (missingCount > 0) {
      this.#statMissing.textContent = `${missingCount} missing ${
        missingCount === 1 ? "fragment" : "fragments"
      }`;
    }
  }

  #renderFilters() {
    const categories = [
      ...new Set(
        this.#entries
          .map((record) => this.#catalog.getByItemId(record.itemId)?.category ?? "")
          .filter(Boolean),
      ),
    ];
    const reducedCount = this.#entries.filter(hasActiveReduction).length;
    const missingCount = this.#missingFragmentCount();
    if (reducedCount === 0 && this.#reducedOnly) this.#reducedOnly = false;
    if (missingCount === 0 && this.#category === UNLINKED_FILTER) this.#category = "all";
    const pills = [
      this.#createFilterPill("all", "All", this.#category === "all"),
      ...(missingCount > 0
        ? [
            this.#createFilterPill(
              UNLINKED_FILTER,
              `No fragment (${missingCount})`,
              this.#category === UNLINKED_FILTER,
            ),
          ]
        : []),
      ...categories.map((category) =>
        this.#createFilterPill(
          category,
          CATEGORY_LABELS[category] ?? category,
          this.#category === category,
        ),
      ),
    ];
    this.#filtersEl.replaceChildren(...pills);
    this.#reducedCheckbox.checked = this.#reducedOnly;
    this.#reducedCheckbox.disabled = reducedCount === 0;
    this.#reducedLabel.textContent = `Only discounted (${reducedCount})`;
  }

  #createFilterPill(value, label, isPressed) {
    const pill = /** @type {HTMLButtonElement} */ (
      filterPillTemplate.content.firstElementChild.cloneNode(true)
    );
    pill.dataset.filter = value;
    pill.textContent = label;
    pill.setAttribute("aria-pressed", String(isPressed));
    return pill;
  }

  #renderProductList() {
    const matches = this.#matchingEntries();
    const loadingSuffix = this.#catalog.isLoading ? " (loading catalog...)" : "";
    this.#resultSummary.textContent = `Showing ${matches.length} of ${this.#entries.length} products${loadingSuffix}`;
    const visible = matches.slice(0, this.#visibleLimit);
    this.#catalog.requestImages(
      visible
        .map((record) => this.#catalog.getByItemId(record.itemId)?.imageRef ?? "")
        .filter(Boolean),
      { prioritize: Boolean(this.#query.trim()) || this.#category !== "all" },
    );
    this.#emptyLookup.hidden = visible.length > 0;
    this.#showMoreButton.hidden = matches.length <= visible.length;
    if (!this.#showMoreButton.hidden) {
      const remaining = matches.length - visible.length;
      this.#showMoreButton.textContent = `Show ${Math.min(PAGE_SIZE, remaining)} more (${remaining} left)`;
    }
    const cards = visible.map((record) => this.#buildProductCard(record));
    this.#productGrid.replaceChildren(...cards);
  }

  #buildProductCard(record) {
    const card = /** @type {HTMLButtonElement} */ (
      productCardTemplate.content.firstElementChild.cloneNode(true)
    );
    const product = this.#catalog.getByItemId(record.itemId);
    const title = this.#displayTitle(record);
    card.dataset.itemId = record.itemId;
    card.setAttribute("aria-pressed", String(record.itemId === this.#selectedItemId));
    this.#populateThumb(
      card.querySelector(".thumb"),
      this.#imageFor(product),
      product ? product.categoryLabel.slice(0, 3) : "NEW",
    );
    card.querySelector(".card-title").textContent = title;
    const meta = card.querySelector(".card-meta");
    meta.replaceChildren();
    if (product) {
      meta.append(document.createTextNode(product.categoryLabel));
    } else if (this.#catalog.isReady) {
      const missingChip = document.createElement("span");
      missingChip.className = "missing-chip";
      missingChip.textContent = "No fragment";
      meta.append(missingChip);
    }
    const code = document.createElement("code");
    code.className = "item-code";
    code.textContent = record.itemId;
    meta.append(code);
    if (hasActiveReduction(record)) {
      const chip = document.createElement("span");
      chip.className = "sale-chip";
      chip.textContent = "Reduced";
      meta.append(chip);
    }
    const pricesEl = card.querySelector(".card-prices");
    for (const { code: currencyCode } of PRICE_CURRENCIES) {
      const item = document.createElement("span");
      const regular = record.regular[currencyCode];
      const reduced = record.reduced[currencyCode];
      if (reduced !== null) {
        const strong = document.createElement("strong");
        strong.textContent = formatCurrencyAmount(reduced, currencyCode, this);
        item.append(strong);
      } else {
        item.textContent = formatCurrencyAmount(regular, currencyCode, this);
      }
      pricesEl.append(item);
    }
    return card;
  }

  #renderDetailPane() {
    if (this.#isAdding && this.#addDraft) {
      this.#renderAddPricePane();
      return;
    }
    const record = this.#selectedItemId ? this.#recordsByItemId.get(this.#selectedItemId) : null;
    if (!record || !this.#draft) {
      this.#detailPane.replaceChildren(emptyDetailTemplate.content.cloneNode(true));
      return;
    }
    const fragment = /** @type {DocumentFragment} */ (
      selectedDetailTemplate.content.cloneNode(true)
    );
    const categorySelect = fragment.querySelector("[data-create-category]");
    for (const category of PRODUCT_CATEGORIES) {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.label;
      categorySelect.append(option);
    }
    categorySelect.value = this.#createCategory;
    fragment.querySelector("[data-create-name]").value = this.#createName;

    const grid = fragment.querySelector(".currency-grid");
    for (const currency of PRICE_CURRENCIES) {
      const card = /** @type {HTMLElement} */ (
        currencyCardTemplate.content.firstElementChild.cloneNode(true)
      );
      card.querySelector(".currency-code").textContent =
        currency.label === currency.symbol
          ? currency.label
          : `${currency.label} (${currency.symbol})`;
      card.querySelector(".regular-label").textContent = `Regular (${currency.label})`;
      card.querySelector(".reduced-label").textContent = `Reduced (${currency.label})`;
      const regularInput = card.querySelector('input[data-kind="regular"]');
      regularInput.dataset.currency = currency.code;
      regularInput.value = this.#draft.regular[currency.code];
      regularInput.readOnly = !this.#isEditable;
      const reducedInput = card.querySelector('input[data-kind="reduced"]');
      reducedInput.dataset.currency = currency.code;
      reducedInput.value = this.#draft.reduced[currency.code];
      reducedInput.readOnly = !this.#isEditable;
      card.querySelector(".currency-preview").dataset.previewCurrency = currency.code;
      grid.append(card);
    }

    const errorEl = fragment.querySelector("[data-price-error]");
    errorEl.hidden = !this.#draftError;
    errorEl.textContent = this.#draftError;

    const statusEl = fragment.querySelector(".status-banner");
    statusEl.hidden = !this.#statusMessage;
    statusEl.textContent = this.#statusMessage;

    fragment.querySelector(".readonly-note").hidden = this.#isEditable;
    this.#detailPane.replaceChildren(fragment);
    this.#syncDetailCatalogState();
    this.#updateRemovePanel();
    this.#updateLiveCurrencyPreviews();
  }

  #updateRemovePanel() {
    const panel = this.#detailPane.querySelector("[data-remove-panel]");
    if (!panel) return;
    const messageEl = panel.querySelector("[data-remove-message]");
    const confirmBtn = panel.querySelector('[data-action="confirm-remove"]');
    const cancelBtn = panel.querySelector('[data-action="cancel-remove"]');
    const primaryActions = this.#detailPane.querySelector("[data-primary-actions]");
    const isActive = this.#removePhase !== "idle";
    panel.hidden = !isActive;
    if (messageEl) messageEl.textContent = this.#removeMessage;
    if (confirmBtn) confirmBtn.hidden = this.#removePhase !== "confirm";
    if (cancelBtn) {
      cancelBtn.textContent = this.#removePhase === "refused" ? "Dismiss" : "Cancel";
    }
    if (primaryActions) {
      primaryActions.hidden = this.#removePhase === "checking" || this.#removePhase === "confirm";
    }
  }

  #renderAddPricePane() {
    const fragment = /** @type {DocumentFragment} */ (addPriceTemplate.content.cloneNode(true));
    const itemIdInput = fragment.querySelector("[data-new-item-id]");
    itemIdInput.value = this.#addDraft.itemId;
    const datalist = fragment.querySelector("#unpriced-item-ids");
    for (const product of this.#catalog.allProducts()) {
      if (this.#recordsByItemId.has(product.itemId)) continue;
      const option = document.createElement("option");
      option.value = product.itemId;
      option.label = product.displayName || product.title || product.slugTitle;
      datalist.append(option);
    }
    const grid = fragment.querySelector(".currency-grid");
    for (const currency of PRICE_CURRENCIES) {
      const card = /** @type {HTMLElement} */ (
        currencyCardTemplate.content.firstElementChild.cloneNode(true)
      );
      card.querySelector(".currency-code").textContent =
        currency.label === currency.symbol
          ? currency.label
          : `${currency.label} (${currency.symbol})`;
      card.querySelector(".regular-label").textContent = `Regular (${currency.label})`;
      card.querySelector(".reduced-label").textContent = `Reduced (${currency.label})`;
      const regularInput = card.querySelector('input[data-kind="regular"]');
      regularInput.dataset.currency = currency.code;
      regularInput.value = this.#addDraft.regular[currency.code];
      const reducedInput = card.querySelector('input[data-kind="reduced"]');
      reducedInput.dataset.currency = currency.code;
      reducedInput.value = this.#addDraft.reduced[currency.code];
      card.querySelector(".currency-preview").dataset.previewCurrency = currency.code;
      grid.append(card);
    }
    this.#detailPane.replaceChildren(fragment);
    this.#updateAddPricePreviews();
  }

  #updateAddPricePreviews() {
    if (!this.#isAdding || !this.#addDraft) return;
    const itemId = this.#addDraft.itemId.trim();
    const itemIdInput = this.#detailPane.querySelector("[data-new-item-id]");
    const hintEl = this.#detailPane.querySelector("[data-add-match-hint]");
    const errorEl = this.#detailPane.querySelector("[data-add-error]");
    const commitBtn = this.#detailPane.querySelector('[data-action="commit-add"]');
    const isDuplicate = itemId !== "" && this.#recordsByItemId.has(itemId);
    const isInvalidId = itemId !== "" && (!isValidItemId(itemId) || isDuplicate);
    if (itemIdInput) itemIdInput.setAttribute("aria-invalid", String(isInvalidId));
    if (hintEl) {
      if (!itemId) {
        hintEl.textContent =
          "Matches any product fragment using this price key (or data-item-id if unpriced).";
      } else if (isDuplicate) {
        hintEl.textContent = `Source item ID ${itemId} already has prices.`;
      } else if (!isValidItemId(itemId)) {
        hintEl.textContent = "Use letters, digits, hyphens, or underscores only.";
      } else {
        const matched = this.#catalog.getByItemId(itemId);
        hintEl.textContent = matched
          ? `Matches existing product: ${matched.displayName || matched.title || matched.slugTitle} (${matched.path})`
          : "No product fragment with this ID yet. After saving, you can create one here.";
      }
    }
    for (const { code } of PRICE_CURRENCIES) {
      const previewEl = this.#detailPane.querySelector(`[data-preview-currency="${code}"]`);
      const regular = parseAmountText(this.#addDraft.regular[code]);
      const reduced = parseAmountText(this.#addDraft.reduced[code]);
      if (previewEl) this.#renderFormattedPrice(previewEl, regular, reduced, code);
      const regularInput = this.#detailPane.querySelector(
        `input[data-currency="${code}"][data-kind="regular"]`,
      );
      const reducedInput = this.#detailPane.querySelector(
        `input[data-currency="${code}"][data-kind="reduced"]`,
      );
      if (regularInput) {
        const raw = this.#addDraft.regular[code].trim();
        regularInput.setAttribute("aria-invalid", String(raw !== "" && regular === null));
      }
      if (reducedInput) {
        const raw = this.#addDraft.reduced[code].trim();
        reducedInput.setAttribute(
          "aria-invalid",
          String(raw !== "" && raw !== "-" && reduced === null),
        );
      }
    }
    if (errorEl) {
      errorEl.hidden = !this.#addError;
      errorEl.textContent = this.#addError;
    }
    if (commitBtn) {
      commitBtn.disabled = !this.#isEditable || this.#validateAddDraft() !== null;
    }
  }

  #syncDetailCatalogState() {
    if (!this.#selectedItemId) return;
    const record = this.#recordsByItemId.get(this.#selectedItemId);
    const head = this.#detailPane.querySelector(".selected-head");
    if (!record || !head) return;
    const product = this.#catalog.getByItemId(record.itemId);
    this.#populateThumb(
      head.querySelector(".thumb"),
      this.#imageFor(product),
      product ? product.categoryLabel.slice(0, 3) : "NEW",
    );
    head.querySelector("h2").textContent = this.#displayTitle(record);
    const catalogTitle = head.querySelector(".selected-catalog-title");
    if (product) {
      catalogTitle.textContent =
        product.title && product.title !== this.#displayTitle(record)
          ? product.title
          : product.categoryLabel;
    } else if (this.#catalog.isLoading) {
      catalogTitle.textContent = "Checking product catalog...";
    } else {
      catalogTitle.textContent = "Unlinked price entry";
    }
    head.querySelector(".selected-code").textContent = record.itemId;
    const pathEl = head.querySelector(".selected-path");
    const openBtn = head.querySelector('[data-action="open-product"]');
    const liveLink = head.querySelector(".product-link");
    pathEl.hidden = !product;
    openBtn.hidden = !product || !this.#editorBridge?.openDocument;
    liveLink.hidden = !product;
    if (product) {
      pathEl.textContent = product.path;
      liveLink.href = product.path;
    }
    const createPanel = this.#detailPane.querySelector("[data-create-panel]");
    if (createPanel) {
      createPanel.hidden = !this.#catalog.isReady || Boolean(product);
      if (!createPanel.hidden) {
        this.#updateCreateFragmentPreview();
      }
    }
  }

  #updateCreateFragmentPreview() {
    const panel = this.#detailPane.querySelector("[data-create-panel]");
    if (!panel || panel.hidden) return;
    const previewEl = panel.querySelector("[data-create-preview]");
    const errorEl = panel.querySelector("[data-create-error]");
    const button = panel.querySelector('[data-action="create-fragment"]');
    const slug = slugifyProductName(this.#createName);
    previewEl.textContent = slug
      ? `Creates /products/${this.#createCategory}/${slug}.html`
      : `Creates /products/${this.#createCategory}/<product-name>.html`;
    errorEl.hidden = !this.#createError;
    errorEl.textContent = this.#createError;
    button.disabled = !this.#canCreateFragment || !slug;
    button.textContent = this.#isCreatingFragment ? "Creating..." : "Create product fragment";
  }

  #updateLiveCurrencyPreviews() {
    if (!this.#draft) return;
    const isDirty = this.#hasDirtyDraft();
    const hasReduced = PRICE_CURRENCIES.some(
      ({ code }) => parseAmountText(this.#draft.reduced[code]) !== null,
    );
    for (const { code } of PRICE_CURRENCIES) {
      const previewEl = this.#detailPane.querySelector(`[data-preview-currency="${code}"]`);
      if (!previewEl) continue;
      const regular = parseAmountText(this.#draft.regular[code]);
      const reduced = parseAmountText(this.#draft.reduced[code]);
      this.#renderFormattedPrice(previewEl, regular, reduced, code);
      const regularInput = this.#detailPane.querySelector(
        `input[data-currency="${code}"][data-kind="regular"]`,
      );
      const reducedInput = this.#detailPane.querySelector(
        `input[data-currency="${code}"][data-kind="reduced"]`,
      );
      if (regularInput) regularInput.setAttribute("aria-invalid", String(regular === null));
      if (reducedInput) {
        const raw = this.#draft.reduced[code].trim();
        const invalidReduced = raw !== "" && raw !== "-" && reduced === null;
        reducedInput.setAttribute("aria-invalid", String(invalidReduced));
      }
    }
    const isBusy = this.#removePhase === "checking";
    const saveButton = this.#detailPane.querySelector('[data-action="save"]');
    const resetButton = this.#detailPane.querySelector('[data-action="reset"]');
    const clearButton = this.#detailPane.querySelector('[data-action="clear-reduced"]');
    const removeButton = this.#detailPane.querySelector('[data-action="remove"]');
    if (saveButton) saveButton.disabled = !this.#isEditable || !isDirty || isBusy;
    if (resetButton) resetButton.disabled = !this.#isEditable || !isDirty || isBusy;
    if (clearButton) clearButton.disabled = !this.#isEditable || !hasReduced || isBusy;
    if (removeButton) {
      removeButton.disabled = !this.#isEditable || isBusy;
      removeButton.textContent = "Remove price";
    }
  }

  #renderFormattedPrice(container, regular, reduced, currency) {
    if (reduced !== null && regular !== null) {
      const del = document.createElement("del");
      del.textContent = formatCurrencyAmount(regular, currency, this);
      const ins = document.createElement("ins");
      ins.textContent = formatCurrencyAmount(reduced, currency, this);
      container.replaceChildren(del, ins);
      return;
    }
    container.textContent = formatCurrencyAmount(reduced ?? regular, currency, this);
  }

  #populateThumb(thumb, image, fallbackText) {
    const img = thumb.querySelector("img");
    const fallback = thumb.querySelector(".thumb-fallback");
    if (image?.src) {
      img.hidden = false;
      img.src = image.src;
      img.alt = image.alt ?? "";
      fallback.hidden = true;
    } else {
      img.hidden = true;
      img.removeAttribute("src");
      img.alt = "";
      fallback.hidden = false;
      fallback.textContent = fallbackText;
    }
  }
}

/** @param {Element} listElement @param {string} itemId */
function sortedInsertPosition(listElement, itemId) {
  let index = 0;
  for (const child of listElement.children) {
    if (child.localName === "data") {
      const value = child.getAttribute("value")?.trim() ?? "";
      if (value.localeCompare(itemId) > 0) return index;
    }
    index += 1;
  }
  return Infinity;
}

customElements.define("yuva-price-book", YuvaPriceBook);
