import { TemelElement, css, html } from "/@/runtime/temel-element.js";
import "/@/runtime/temel-provenance.js";
import {
  CATEGORY_LABELS,
  PRODUCT_CATEGORIES,
  ProductCatalogIndex,
  buildProductFragmentHtml,
  formatCanonicalPrice,
  formatPriceAmount,
  hasActiveReduction,
  isValidItemId,
  parseAmountText,
  readPriceBookEntries,
  slugifyProductName,
  valueByList,
} from "./shared/price-book-catalog.js";

const PAGE_SIZE = 24;
const UNPRICED_FILTER = "__unpriced__";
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
  .override-banner {
    margin: 0;
    padding: var(--space-3) var(--space-5);
    background: var(--surface-panel);
    color: var(--text-secondary);
    font: var(--type-caption);
  }
  .override-banner.is-warning {
    background: var(--status-warning-bg);
    color: var(--status-warning);
    font-weight: var(--weight-medium);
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
    border: var(--border-width) solid var(--border-input);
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
    border: var(--border-width) solid var(--border-input);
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
    border: var(--border-width) solid var(--border-input);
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
  .override-chip {
    display: inline-flex;
    align-items: center;
    padding: 0 var(--space-2);
    border: var(--border-width) solid var(--border-default);
    background: var(--surface-panel);
    color: var(--text-primary);
    font-weight: var(--weight-semibold);
  }
  .override-chip.is-warning {
    border-color: var(--status-warning);
    background: var(--status-warning-bg);
    color: var(--status-warning);
  }
  .card-prices.is-unpriced {
    color: var(--status-warning);
    font-weight: var(--weight-medium);
  }
  .source-match-note {
    margin: 0;
    padding: var(--space-4) var(--space-5);
    border: var(--border-width) solid var(--border-subtle);
    background: var(--surface-card);
    color: var(--text-secondary);
    font: var(--type-caption);
    line-height: var(--leading-body);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }
  .source-match-note code {
    font: var(--type-code);
    font-size: var(--text-xs);
    color: var(--text-primary);
  }
  .show-more {
    justify-self: start;
    border: var(--border-width) solid var(--border-input);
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
    display: inline-flex;
    align-items: center;
    min-block-size: 24px;
    border: 0;
    padding: var(--space-1) 0;
    background: transparent;
    color: var(--text-link);
    font: var(--type-caption);
    font-weight: var(--weight-semibold);
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }
  .product-link {
    display: inline-flex;
    align-items: center;
    min-block-size: 24px;
    padding: var(--space-1) 0;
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
  .price-list-grid {
    display: grid;
    gap: var(--space-5);
  }
  .price-list-card {
    display: grid;
    gap: var(--space-4);
    padding: var(--space-5);
    border: var(--border-width) solid var(--border-subtle);
    background: var(--surface-editor);
  }
  .price-list-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-4);
  }
  .list-label {
    font: var(--type-ui-strong);
    letter-spacing: var(--tracking-wide);
  }
  .price-preview {
    font: var(--weight-regular) var(--text-xl) / 1 var(--font-display);
    font-variant-numeric: tabular-nums;
    display: inline-flex;
    align-items: baseline;
    gap: var(--space-3);
  }
  .price-preview del {
    color: var(--text-muted);
    font-size: var(--text-md);
  }
  .price-preview ins {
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
    border: var(--border-width) solid var(--border-input);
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
  .override-banner {
    margin: 0;
    padding: var(--space-4) var(--space-5);
    border: var(--border-width) solid var(--border-default);
    border-radius: var(--radius-xs);
    background: var(--surface-panel);
    color: var(--text-primary);
    font: var(--type-caption);
    font-weight: var(--weight-medium);
    line-height: var(--leading-body);
  }
  .override-banner.is-warning {
    border-color: var(--status-warning);
    background: var(--status-warning-bg);
    color: var(--status-warning);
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
    border: var(--border-width) solid var(--border-input);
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
    color: light-dark(#ffffff, #1b1020);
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
  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    margin: 0;
    border: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  :focus-visible {
    outline: var(--focus-ring-width) solid var(--border-focus);
    outline-offset: var(--focus-ring-offset);
  }
  @media (forced-colors: active) {
    .filter-pill[aria-pressed="true"],
    .product-card[aria-pressed="true"],
    .actions button.primary,
    .actions button.danger-solid,
    .create-button,
    .add-price-button,
    .sale-chip,
    .price-preview ins {
      border: 2px solid Highlight;
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }
    .missing-chip,
    .override-chip,
    .override-banner,
    .error-banner,
    .remove-panel {
      border: 1px solid CanvasText;
    }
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
    <div class="header">
      <div class="header-top">
        <div class="heading-copy">
          <h1>Product pricing</h1>
          <p class="lead">
            Prices are keyed by source item ID so external pricing feeds never depend on fragment
            paths. Select any item to edit its price in each country or create a missing product
            fragment.
          </p>
        </div>
        <button type="button" class="add-price-button" data-action="start-add" aria-pressed="false" hidden>
          Add price
        </button>
      </div>
      <div class="stats">
        <span class="stat" data-stat="products"></span>
        <span class="stat" data-stat="lists"></span>
        <span class="stat" data-stat="reduced"></span>
        <span class="stat is-warning" data-stat="unpriced" hidden></span>
        <span class="stat is-warning" data-stat="missing" hidden></span>
      </div>
    </div>

    <section class="toolbar" aria-label="Find a product">
      <div class="search-row">
        <div class="search-box">
          <input
            type="search"
            data-search
            aria-label="Search by product name, category, or item ID"
            placeholder="Search by product name, category, or item ID..."
          />
        </div>
        <p class="result-summary" role="status" aria-live="polite" aria-atomic="true" data-result-summary></p>
      </div>
      <div class="filter-bar">
        <div class="filters" role="group" aria-label="Filter by category" data-filters></div>
        <label class="reduced-filter">
          <input type="checkbox" data-reduced-only />
          <span data-reduced-label>Only discounted (0)</span>
        </label>
      </div>
    </section>

    <p class="error-banner" data-catalog-error hidden></p>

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
    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-live-status></div>
    <div class="sr-only" role="alert" aria-atomic="true" data-live-alert></div>
  </div>
  <slot hidden></slot>
  <slot name="provenance"></slot>
`;

const productCardTemplate = html`
  <button type="button" class="product-card">
    <span class="thumb">
      <img alt="" loading="lazy" />
      <span class="thumb-fallback" aria-hidden="true"></span>
    </span>
    <span class="card-body">
      <span class="card-title"></span>
      <span class="card-meta"></span>
      <span class="card-prices"></span>
    </span>
  </button>
`;

const filterPillTemplate = html`<button type="button" class="filter-pill"></button>`;

const emptyDetailTemplate = html`
  <div class="empty-detail">
    <h2 tabindex="-1">Find a product to edit</h2>
    <p>
      Search by name, category, or source item ID in the catalog list, then select an entry to
      update its price in each country or create a missing product fragment.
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
      <h2 tabindex="-1"></h2>
      <p class="selected-catalog-title"></p>
      <div class="selected-links">
        <code class="selected-code"></code>
        <code class="selected-path" hidden></code>
        <button type="button" class="link-button" data-action="open-product" hidden>
          Open product file
        </button>
        <a class="product-link" target="_blank" rel="noopener" hidden>View live page<span class="sr-only"> (opens in a new tab)</span></a>
      </div>
    </div>
  </div>
  <section class="create-fragment-panel" data-create-panel hidden>
    <h3>No product fragment linked</h3>
    <p class="source-match-note" data-source-match-note hidden>
      <span data-source-match-text></span>
      <button type="button" class="link-button" data-action="open-source-match">
        Open matching product
      </button>
    </p>
    <p class="create-fragment-copy">
      Create a new product fragment linked to this price key so storefront pages can display it with
      these prices.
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
    <p id="create-error-banner" class="error-banner" data-create-error hidden></p>
    <div class="actions">
      <button type="button" class="create-button" data-action="create-fragment">
        Create product fragment
      </button>
    </div>
  </section>
  <p class="override-banner" data-override-banner hidden></p>
  <div class="price-list-grid"></div>
  <p id="price-error-banner" class="error-banner" data-price-error hidden></p>
  <p class="status-banner" hidden></p>
  <section class="remove-panel" data-remove-panel hidden>
    <p class="remove-message" data-remove-message></p>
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
    <button type="button" data-action="reset-override" hidden>Reset to main</button>
    <button type="button" data-action="clear-reduced">Clear reductions</button>
    <button type="button" class="danger" data-action="remove">Remove price</button>
  </div>
`;

const unpricedDetailTemplate = html`
  <div class="selected-head">
    <div class="thumb">
      <img alt="" />
      <span class="thumb-fallback" aria-hidden="true"></span>
    </div>
    <div class="selected-meta">
      <h2 tabindex="-1"></h2>
      <p class="selected-catalog-title"></p>
      <div class="selected-links">
        <code class="selected-code" hidden></code>
        <code class="selected-path"></code>
        <button type="button" class="link-button" data-action="open-unpriced-product" hidden>
          Open product file
        </button>
        <a class="product-link" target="_blank" rel="noopener">View live page<span class="sr-only"> (opens in a new tab)</span></a>
      </div>
    </div>
  </div>
  <section class="create-fragment-panel" data-unpriced-panel>
    <h3 data-unpriced-heading>No price on product fragment</h3>
    <p class="create-fragment-copy" data-unpriced-copy></p>
    <div class="actions">
      <button type="button" class="primary" data-action="open-unpriced-product" hidden>
        Edit product fragment
      </button>
      <button type="button" data-action="select-suggested-price" hidden></button>
      <button type="button" data-action="add-for-unpriced" hidden></button>
    </div>
  </section>
`;

const addPriceTemplate = html`
  <div class="add-panel-head">
    <h2 tabindex="-1">Add price</h2>
    <p>
      Enter a source item ID and a whole-number price for each country. Use letters, digits, hyphens,
      or underscores (no file paths).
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
  <div class="price-list-grid"></div>
  <p id="add-error-banner" class="error-banner" data-add-error hidden></p>
  <div class="actions">
    <button type="button" class="primary" data-action="commit-add">Save new price</button>
    <button type="button" data-action="cancel-add">Cancel</button>
  </div>
`;

const priceListCardTemplate = html`
  <div class="price-list-card">
    <div class="price-list-head">
      <span class="list-label"></span>
      <span class="price-preview" role="group"></span>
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
 * Custom Yuva pricing editor backed by one `<temel-data-list>` child for each country or set of
 * countries, keyed by Source item ID (`data-item-id`). Discovers product fragments from the active workspace so price data never
 * stores product paths, and creates missing product fragments directly from unlinked price entries.
 */
export class YuvaPriceBook extends TemelElement(HTMLElement) {
  static temelSlots = ["", "provenance"];
  static styles = [styles];
  static template = shellTemplate;

  #entries = [];
  #listsById = new Map();
  /** @type {readonly import("./shared/price-book-catalog.js").PriceList[]} */
  #priceLists = [];
  #recordsByItemId = new Map();
  #query = "";
  #lastRouteQuery = "";
  #category = "all";
  #reducedOnly = false;
  #visibleLimit = PAGE_SIZE;
  #selectedItemId = null;
  #selectedUnpricedPath = null;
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
  #statLists;
  #statReduced;
  #statUnpriced;
  #statMissing;
  #productGrid;
  #emptyLookup;
  #showMoreButton;
  #detailPane;
  #catalogError;
  #liveStatus;
  #liveAlert;
  #lastCatalogError = "";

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
    this.#statLists = root.querySelector('[data-stat="lists"]');
    this.#statReduced = root.querySelector('[data-stat="reduced"]');
    this.#statUnpriced = root.querySelector('[data-stat="unpriced"]');
    this.#statMissing = root.querySelector('[data-stat="missing"]');
    this.#productGrid = root.querySelector("[data-product-grid]");
    this.#emptyLookup = root.querySelector("[data-empty-lookup]");
    this.#showMoreButton = root.querySelector("[data-show-more]");
    this.#detailPane = root.querySelector("[data-detail-pane]");
    this.#catalogError = root.querySelector("[data-catalog-error]");
    this.#liveStatus = root.querySelector("[data-live-status]");
    this.#liveAlert = root.querySelector("[data-live-alert]");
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
    this.ownerDocument.addEventListener(
      "visibilitychange",
      this.handleVisibilityChange.bind(this),
      options,
    );
    this.#catalog.connect(this.#editorBridge);
    this.#syncFromDom();
  }

  handleVisibilityChange() {
    if (this.ownerDocument.visibilityState === "visible" && this.#catalog.isReady) {
      this.#catalog.reload();
    }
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

  #announceStatus(message) {
    if (!this.#liveStatus) return;
    this.#liveStatus.textContent = "";
    if (message) this.#liveStatus.textContent = message;
  }

  #announceAlert(message) {
    if (!this.#liveAlert) return;
    this.#liveAlert.textContent = "";
    if (message) this.#liveAlert.textContent = message;
  }

  #syncCatalogError() {
    if (!this.#catalogError) return;
    const message = this.#catalog.errorMessage?.trim() ?? "";
    this.#catalogError.hidden = !message;
    this.#catalogError.textContent = message;
    if (message && message !== this.#lastCatalogError) {
      this.#announceAlert(message);
    }
    this.#lastCatalogError = message;
  }

  handleCatalogUpdated() {
    if (this.#selectedUnpricedPath) {
      const product = this.#catalog.getByPath(this.#selectedUnpricedPath);
      const stillUnpriced = Boolean(
        product && (!product.priceKey || !this.#recordsByItemId.has(product.priceKey)),
      );
      if (!stillUnpriced) {
        this.#selectedUnpricedPath = null;
      }
    }
    this.#syncCatalogError();
    this.#renderStats();
    this.#renderFilters();
    this.#renderProductList();
    if (this.#isAdding) this.#updateAddPricePreviews();
    else if (this.#selectedUnpricedPath) this.#renderDetailPane();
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
      const previousCount = this.#productGrid.children.length;
      this.#visibleLimit += PAGE_SIZE;
      this.#renderProductList({ focusIndex: previousCount });
      return;
    }
    const cardButton = event.target.closest?.(".product-card[data-item-id]");
    if (cardButton) {
      this.#selectItem(cardButton.dataset.itemId, { toggle: true });
      return;
    }
    const unpricedButton = event.target.closest?.(".product-card[data-unpriced-path]");
    if (unpricedButton) {
      this.#selectUnpricedProduct(unpricedButton.dataset.unpricedPath, { toggle: true });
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
    if (target?.matches?.("input[data-list][data-kind]") && this.#isAdding && this.#addDraft) {
      const { list } = target.dataset;
      const kind = target.dataset.kind;
      this.#addDraft[kind][list] = target.value;
      this.#addError = "";
      this.#publishDraftState();
      this.#updateAddPricePreviews();
      return;
    }
    if (target?.matches?.("input[data-list][data-kind]") && this.#draft) {
      const { list } = target.dataset;
      const kind = target.dataset.kind;
      this.#draft[kind][list] = target.value;
      this.#draftError = "";
      this.#statusMessage = "";
      if (this.#removePhase !== "idle") {
        this.#resetRemoveState();
        this.#updateRemovePanel();
      }
      this.#publishDraftState();
      this.#updateLivePreviews();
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
    if (this.#isAdding && event.target?.matches?.("[data-new-item-id], input[data-list][data-kind]")) {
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
    const input = event.target?.closest?.("input[data-list][data-kind]");
    if (!input) return;
    if (event.key === "Enter") {
      event.preventDefault();
      this.#commitDraft();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      const focusKey = { list: input.dataset.list, kind: input.dataset.kind };
      this.#resetDraftFromRecord();
      this.#statusMessage = "";
      this.#publishDraftState();
      this.#renderDetailPane();
      this.#detailPane
        .querySelector(`input[data-list="${focusKey.list}"][data-kind="${focusKey.kind}"]`)
        ?.focus();
    }
  }

  #syncFromDom() {
    const { listsById, priceLists, entries, recordsByItemId } = readPriceBookEntries(this);
    this.#listsById = listsById;
    this.#priceLists = priceLists;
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
    this.#selectedUnpricedPath = null;
    this.#selectedItemId = itemId;
    this.#statusMessage = "";
    this.#createName = "";
    this.#createError = "";
    this.#resetRemoveState();
    this.#resetDraftFromRecord();
    const product = this.#catalog.getLinkedProduct(itemId);
    if (product?.imageRef) {
      this.#catalog.requestImages([product.imageRef], { prioritize: true });
    }
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
  }

  #selectUnpricedProduct(productPath, options = {}) {
    if (this.#isAdding) {
      if (this.#hasDirtyAddDraft() && !this.#commitAddPrice()) return;
      this.#isAdding = false;
      this.#addDraft = null;
      this.#addError = "";
    }
    if (productPath === this.#selectedUnpricedPath) {
      if (options.toggle) {
        this.#clearUnpricedSelection(productPath);
      }
      return;
    }
    if (this.#hasDirtyDraft() && !this.#commitDraft()) return;
    this.#selectedItemId = null;
    this.#selectedUnpricedPath = productPath;
    this.#draft = null;
    this.#draftError = "";
    this.#statusMessage = "";
    this.#createError = "";
    this.#resetRemoveState();
    const product = this.#catalog.getByPath(productPath);
    if (product?.imageRef) {
      this.#catalog.requestImages([product.imageRef], { prioritize: true });
    }
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
  }

  #clearUnpricedSelection(restoreFocusPath = null) {
    const shouldRestoreFocus =
      restoreFocusPath !== null &&
      this.shadowRoot.activeElement?.closest?.(".product-card[data-unpriced-path]")?.dataset
        .unpricedPath === restoreFocusPath;
    this.#selectedUnpricedPath = null;
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
    if (shouldRestoreFocus) {
      const card = [...this.#productGrid.querySelectorAll(".product-card[data-unpriced-path]")].find(
        (element) => element.dataset.unpricedPath === restoreFocusPath,
      );
      card?.focus();
    }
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
      const product = this.#selectedItemId
        ? this.#catalog.getLinkedProduct(this.#selectedItemId)
        : null;
      if (product?.path && this.#editorBridge?.openDocument) {
        void this.#editorBridge.openDocument(product.path);
      }
      return;
    }
    if (action === "open-source-match") {
      const product = this.#selectedItemId
        ? this.#catalog.getBySourceItemId(this.#selectedItemId)
        : null;
      if (product?.path && this.#editorBridge?.openDocument) {
        void this.#editorBridge.openDocument(product.path);
      }
      return;
    }
    if (action === "open-unpriced-product") {
      const product = this.#selectedUnpricedPath
        ? this.#catalog.getByPath(this.#selectedUnpricedPath)
        : null;
      if (product?.path && this.#editorBridge?.openDocument) {
        void this.#editorBridge.openDocument(product.path);
      }
      return;
    }
    if (action === "select-suggested-price") {
      const product = this.#selectedUnpricedPath
        ? this.#catalog.getByPath(this.#selectedUnpricedPath)
        : null;
      if (product?.sourceItemId && this.#recordsByItemId.has(product.sourceItemId)) {
        this.#selectItem(product.sourceItemId);
      }
      return;
    }
    if (action === "add-for-unpriced") {
      const product = this.#selectedUnpricedPath
        ? this.#catalog.getByPath(this.#selectedUnpricedPath)
        : null;
      const suggestedId = product?.priceKey || product?.sourceItemId || "";
      this.#startAddPrice(suggestedId);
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
      this.#detailPane.querySelector('input[data-kind="regular"]')?.focus();
      return;
    }
    if (action === "reset-override") {
      this.#resetSelectedOverride();
      return;
    }
    if (action === "clear-reduced" && this.#draft) {
      for (const { listId } of this.#priceLists) this.#draft.reduced[listId] = "";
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

  #resetSelectedOverride() {
    if (!this.#isEditable || !this.#selectedItemId || !this.#editorBridge?.dataOverrides) return;
    const itemId = this.#selectedItemId;
    const record = this.#recordsByItemId.get(itemId);
    if (!record) return;
    const dataOverrides = this.#editorBridge.dataOverrides;
    let didChange = false;
    this.#editorBridge.transact({
      label: `Reset price override for ${itemId}`,
      apply: (mutation) => {
        for (const { listId } of this.#priceLists) {
          const node = record.nodes[listId];
          if (!node?.isConnected) continue;
          const state = dataOverrides.entryState(node);
          if (state?.kind === "added") {
            mutation.deleteElement(node);
            didChange = true;
          } else if (mutation.resetEntry(node)) {
            didChange = true;
          }
        }
      },
    });
    if (!didChange) return;
    this.#resetRemoveState();
    this.#draft = null;
    this.#draftError = "";
    this.#statusMessage = `Reset ${itemId} to baseline prices.`;
    this.#syncFromDom();
    this.#announceStatus(this.#statusMessage);
  }

  #resetRemoveState() {
    this.#removeToken += 1;
    this.#removePhase = "idle";
    this.#removeMessage = "";
  }

  #cancelRemovePrice({ restoreFocus = false } = {}) {
    this.#resetRemoveState();
    this.#updateRemovePanel();
    this.#updateLivePreviews();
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
    this.#announceStatus(this.#removeMessage);
    this.#updateRemovePanel();
    this.#updateLivePreviews();
    try {
      const referrers = await this.#findReferrersForItem(itemId);
      if (token !== this.#removeToken || this.#selectedItemId !== itemId) return;
      if (referrers.length > 0) {
        const sample = referrers.slice(0, 3).join(", ");
        const overflow = referrers.length > 3 ? `, and ${referrers.length - 3} more` : "";
        const noun = referrers.length === 1 ? "document" : "documents";
        this.#removePhase = "refused";
        this.#removeMessage = `Cannot remove ${itemId}: used by ${referrers.length} ${noun} (${sample}${overflow}).`;
        this.#announceAlert(this.#removeMessage);
      } else {
        this.#removePhase = "confirm";
        this.#removeMessage = `Remove the prices for ${itemId} in every country? No document references this item.`;
        this.#announceStatus(this.#removeMessage);
      }
      this.#updateRemovePanel();
      this.#updateLivePreviews();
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
      this.#announceAlert(this.#removeMessage);
      this.#updateRemovePanel();
      this.#updateLivePreviews();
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
        for (const { listId } of this.#priceLists) {
          const node = record.nodes[listId];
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
    this.#announceStatus(`Removed prices for ${itemId}.`);
    const nextFocus = this.#productGrid.querySelector(".product-card") ?? this.#searchInput;
    if (nextFocus instanceof HTMLElement) nextFocus.focus();
  }

  async #findReferrersForItem(itemId) {
    if (this.#editorBridge?.canInspectDocuments && this.#editorBridge?.findDataListReferrers) {
      return this.#editorBridge.findDataListReferrers({
        listIds: this.#priceLists.map((priceList) => priceList.listId),
        value: itemId,
      });
    }
    return this.#catalog.getLinkedProducts(itemId).map((product) => product.path.replace(/^\/+/u, ""));
  }

  #startAddPrice(initialItemId = "") {
    if (!this.#isEditable) return;
    if (this.#isAdding) {
      if (!initialItemId && !this.#hasDirtyAddDraft()) {
        this.#cancelAddPrice();
        return;
      }
      if (initialItemId && this.#addDraft) {
        this.#addDraft.itemId = initialItemId;
        this.#renderDetailPane();
      }
      this.#detailPane.querySelector("[data-new-item-id]")?.focus();
      return;
    }
    if (this.#hasDirtyDraft() && !this.#commitDraft()) return;
    this.#selectedItemId = null;
    this.#selectedUnpricedPath = null;
    this.#draft = null;
    this.#draftError = "";
    this.#statusMessage = "";
    this.#resetRemoveState();
    this.#isAdding = true;
    this.#addError = "";
    this.#addDraft = {
      itemId: initialItemId,
      regular: valueByList(this.#priceLists, ""),
      reduced: valueByList(this.#priceLists, ""),
    };
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
    this.#detailPane.querySelector("[data-new-item-id]")?.focus();
  }

  #cancelAddPrice() {
    const wasAdding = this.#isAdding;
    this.#isAdding = false;
    this.#addDraft = null;
    this.#addError = "";
    this.#renderHeaderActions();
    this.#renderProductList();
    this.#renderDetailPane();
    this.#publishDraftState();
    if (wasAdding && this.#addPriceButton && !this.#addPriceButton.hidden) {
      this.#addPriceButton.focus();
    }
  }

  #hasDirtyAddDraft() {
    if (!this.#isAdding || !this.#addDraft) return false;
    if (this.#addDraft.itemId.trim() !== "") return true;
    return this.#priceLists.some(
      ({ listId }) =>
        this.#addDraft.regular[listId].trim() !== "" || this.#addDraft.reduced[listId].trim() !== "",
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
    for (const { label, listId } of this.#priceLists) {
      const regularAmount = parseAmountText(this.#addDraft.regular[listId]);
      if (regularAmount === null) {
        return `Enter a whole-number regular price for ${label} (0 or higher).`;
      }
      const reducedRaw = this.#addDraft.reduced[listId].trim();
      const reducedAmount =
        reducedRaw !== "" && reducedRaw !== "-" ? parseAmountText(reducedRaw) : null;
      if (reducedRaw !== "" && reducedRaw !== "-" && reducedAmount === null) {
        return `Enter a whole-number reduced price for ${label}, or leave blank for no reduction.`;
      }
      if (reducedAmount !== null && reducedAmount >= regularAmount) {
        return reducedPriceRangeMessage(label);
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
      this.#announceAlert(error);
      this.#detailPane.querySelector('[aria-invalid="true"]')?.focus();
      return false;
    }
    const itemId = this.#addDraft.itemId.trim();
    const draft = this.#addDraft;
    this.#editorBridge.transact({
      label: `Add price for ${itemId}`,
      apply: (mutation) => {
        for (const priceList of this.#priceLists) {
          const regularAmount = parseAmountText(draft.regular[priceList.listId]);
          const reducedAmount = parseAmountText(draft.reduced[priceList.listId]);
          this.#writeEntry(
            mutation,
            priceList,
            null,
            itemId,
            /** @type {number} */ (regularAmount),
            reducedAmount,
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
    this.#announceStatus(`Price added for ${itemId}.`);
    this.#detailPane.querySelector("h2")?.focus();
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
      this.#announceAlert(this.#createError);
      this.#detailPane.querySelector("[data-create-name]")?.focus();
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
      this.#announceAlert(this.#createError);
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
    return this.#priceLists.some(
      ({ listId }) =>
        this.#draft.regular[listId].trim() !== record.regularRaw[listId] ||
        this.#draft.reduced[listId].trim() !== record.reducedRaw[listId],
    );
  }

  #validateDraft() {
    if (!this.#draft) return null;
    for (const { label, listId } of this.#priceLists) {
      const regularAmount = parseAmountText(this.#draft.regular[listId]);
      if (regularAmount === null) {
        return `Enter a whole-number regular price for ${label} (0 or higher).`;
      }
      const reducedRaw = this.#draft.reduced[listId].trim();
      const reducedAmount =
        reducedRaw !== "" && reducedRaw !== "-" ? parseAmountText(reducedRaw) : null;
      if (reducedRaw !== "" && reducedRaw !== "-" && reducedAmount === null) {
        return `Enter a whole-number reduced price for ${label}, or leave blank for no reduction.`;
      }
      if (reducedAmount !== null && reducedAmount >= regularAmount) {
        return reducedPriceRangeMessage(label);
      }
    }
    return null;
  }

  #commitDraft(customLabel = null) {
    if (!this.#selectedItemId || !this.#draft) return true;
    if (!this.#isEditable) return false;
    const active = this.shadowRoot.activeElement;
    const focusedInput = active?.matches?.("input[data-list][data-kind]")
      ? { list: active.dataset.list, kind: active.dataset.kind }
      : null;
    const error = this.#validateDraft();
    if (error) {
      this.#draftError = error;
      this.#publishDraftState();
      this.#renderDetailPane();
      this.#announceAlert(error);
      this.#detailPane.querySelector('input[aria-invalid="true"]')?.focus();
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
        for (const priceList of this.#priceLists) {
          const regularAmount = parseAmountText(this.#draft.regular[priceList.listId]);
          const reducedAmount = parseAmountText(this.#draft.reduced[priceList.listId]);
          this.#writeEntry(
            mutation,
            priceList,
            record.nodes[priceList.listId],
            record.itemId,
            /** @type {number} */ (regularAmount),
            reducedAmount,
          );
        }
      },
    });
    this.#statusMessage = "Prices saved.";
    this.#draftError = "";
    this.#syncFromDom();
    this.#announceStatus("Prices saved.");
    if (focusedInput) {
      this.#detailPane
        .querySelector(
          `input[data-list="${focusedInput.list}"][data-kind="${focusedInput.kind}"]`,
        )
        ?.focus();
    } else if (active instanceof HTMLElement && this.#detailPane.contains(active) === false) {
      this.#detailPane.querySelector("h2")?.focus();
    }
    return true;
  }

  #writeEntry(mutation, priceList, existingNode, itemId, regularAmount, reducedAmount) {
    const amountAttr = String(regularAmount);
    const regularLabel = formatCanonicalPrice(regularAmount, priceList);
    const reducedAttr = reducedAmount === null ? null : String(reducedAmount);
    const reducedLabel =
      reducedAmount === null ? null : formatCanonicalPrice(reducedAmount, priceList);
    const desiredHtml =
      reducedLabel === null ? regularLabel : `<del>${regularLabel}</del> <ins>${reducedLabel}</ins>`;
    const children =
      reducedLabel === null
        ? [{ type: "text", textContent: regularLabel }]
        : [
            { tag: "del", children: [{ type: "text", textContent: regularLabel }] },
            { type: "text", textContent: " " },
            { tag: "ins", children: [{ type: "text", textContent: reducedLabel }] },
          ];
    if (existingNode) {
      if (existingNode.innerHTML.trim() !== desiredHtml) {
        if (reducedLabel === null) mutation.updateElementText(existingNode, regularLabel);
        else mutation.updateElementChildren(existingNode, children);
      }
      const attrPatch = {};
      if (existingNode.getAttribute("data-amount") !== amountAttr) {
        attrPatch["data-amount"] = amountAttr;
      }
      if (existingNode.getAttribute("data-reduced") !== reducedAttr) {
        attrPatch["data-reduced"] = reducedAttr;
      }
      if (Object.keys(attrPatch).length > 0) {
        mutation.updateElementAttributes(existingNode, attrPatch);
      }
      return;
    }
    const listElement = this.#listsById.get(priceList.listId);
    if (!listElement) return;
    const attrs =
      reducedAttr === null
        ? { value: itemId, "data-amount": amountAttr }
        : { value: itemId, "data-amount": amountAttr, "data-reduced": reducedAttr };
    const position = sortedInsertPosition(listElement, itemId);
    mutation.insertElement({ tag: "data", attrs, children }, listElement, position);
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
    return this.#entries.filter((record) => !this.#catalog.getLinkedProduct(record.itemId)).length;
  }

  #unpricedProducts() {
    if (!this.#catalog.isReady) return [];
    return this.#catalog.unpricedProducts(this.#recordsByItemId);
  }

  #matchingItems() {
    const tokens = this.#query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
    const items = [];

    if (!this.#reducedOnly && this.#category !== UNLINKED_FILTER) {
      for (const product of this.#unpricedProducts()) {
        if (
          this.#category !== "all" &&
          this.#category !== UNPRICED_FILTER &&
          product.category !== this.#category
        ) {
          continue;
        }
        if (tokens.length > 0 && !matchesProductSearch(product, tokens, true)) continue;
        items.push({ kind: "unpriced", product });
      }
    }

    if (this.#category !== UNPRICED_FILTER) {
      for (const record of this.#entries) {
        const product = this.#catalog.getLinkedProduct(record.itemId);
        if (this.#category === UNLINKED_FILTER) {
          if (!this.#catalog.isReady || product) continue;
        } else if (this.#category !== "all" && product?.category !== this.#category) {
          continue;
        }
        if (this.#reducedOnly && !hasActiveReduction(record)) continue;
        if (tokens.length > 0 && !matchesRecordSearch(record, product, tokens)) continue;
        items.push({ kind: "priced", record, product });
      }
    }

    return items.toSorted((left, right) => {
      const leftRank = itemSortRank(left, this.#catalog.isReady);
      const rightRank = itemSortRank(right, this.#catalog.isReady);
      if (leftRank !== rightRank) return leftRank - rightRank;
      return this.#itemTitle(left).localeCompare(this.#itemTitle(right));
    });
  }

  #itemTitle(item) {
    if (item.kind === "unpriced") {
      return item.product.displayName || item.product.title || item.product.slugTitle || item.product.path;
    }
    return this.#displayTitle(item.record);
  }

  #displayTitle(record) {
    const product = this.#catalog.getLinkedProduct(record.itemId);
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
    const unpricedCount = this.#unpricedProducts().length;
    const missingCount = this.#missingFragmentCount();
    this.#statLists.textContent = this.#priceLists
      .map(({ currency, label }) => `${label} (${currency})`)
      .join(" · ");
    this.#statProducts.textContent = `${total} ${total === 1 ? "price entry" : "price entries"}`;
    this.#statReduced.textContent =
      reducedCount > 0
        ? `${reducedCount} active ${reducedCount === 1 ? "reduction" : "reductions"}`
        : "No active reductions";
    this.#statReduced.classList.toggle("is-accent", reducedCount > 0);
    this.#statUnpriced.hidden = unpricedCount === 0;
    if (unpricedCount > 0) {
      this.#statUnpriced.textContent = `${unpricedCount} without price`;
    }
    this.#statMissing.hidden = missingCount === 0;
    if (missingCount > 0) {
      this.#statMissing.textContent = `${missingCount} unlinked ${
        missingCount === 1 ? "price" : "prices"
      }`;
    }
  }

  #renderFilters() {
    const unpriced = this.#unpricedProducts();
    const categories = [
      ...new Set([
        ...this.#entries
          .map((record) => this.#catalog.getLinkedProduct(record.itemId)?.category ?? "")
          .filter(Boolean),
        ...unpriced.map((product) => product.category).filter(Boolean),
      ]),
    ];
    const reducedCount = this.#entries.filter(hasActiveReduction).length;
    const unpricedCount = unpriced.length;
    const missingCount = this.#missingFragmentCount();
    if (reducedCount === 0 && this.#reducedOnly) this.#reducedOnly = false;
    if (unpricedCount === 0 && this.#category === UNPRICED_FILTER) this.#category = "all";
    if (missingCount === 0 && this.#category === UNLINKED_FILTER) this.#category = "all";
    const pills = [
      this.#createFilterPill("all", "All", this.#category === "all"),
      ...(unpricedCount > 0
        ? [
            this.#createFilterPill(
              UNPRICED_FILTER,
              `No price (${unpricedCount})`,
              this.#category === UNPRICED_FILTER,
            ),
          ]
        : []),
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
    const activeFilter =
      this.shadowRoot.activeElement?.closest?.("[data-filter]")?.dataset.filter ?? null;
    this.#filtersEl.replaceChildren(...pills);
    if (activeFilter) {
      const restore =
        this.#filtersEl.querySelector(`[data-filter="${CSS.escape(activeFilter)}"]`) ??
        this.#filtersEl.querySelector('[data-filter="all"]');
      if (restore instanceof HTMLElement) restore.focus({ preventScroll: true });
    }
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

  #renderProductList({ focusIndex = null } = {}) {
    const active = this.shadowRoot.activeElement;
    const focusedCard = active?.closest?.(".product-card");
    const focusedItemId = focusedCard?.dataset.itemId ?? null;
    const focusedUnpricedPath = focusedCard?.dataset.unpricedPath ?? null;
    const matches = this.#matchingItems();
    const unpricedCount = this.#unpricedProducts().length;
    const totalCount = this.#entries.length + unpricedCount;
    const loadingSuffix = this.#catalog.isLoading ? " (loading catalog...)" : "";
    this.#resultSummary.textContent =
      this.#category === UNPRICED_FILTER
        ? `Showing ${matches.length} ${matches.length === 1 ? "product" : "products"} without price${loadingSuffix}`
        : `Showing ${matches.length} of ${totalCount} ${totalCount === 1 ? "item" : "items"}${loadingSuffix}`;
    const visible = matches.slice(0, this.#visibleLimit);
    this.#catalog.requestImages(
      visible
        .map((item) =>
          item.kind === "unpriced"
            ? item.product.imageRef
            : (item.product?.imageRef ?? ""),
        )
        .filter(Boolean),
      { prioritize: Boolean(this.#query.trim()) || this.#category !== "all" },
    );
    this.#emptyLookup.hidden = visible.length > 0;
    this.#showMoreButton.hidden = matches.length <= visible.length;
    if (!this.#showMoreButton.hidden) {
      const remaining = matches.length - visible.length;
      this.#showMoreButton.textContent = `Show ${Math.min(PAGE_SIZE, remaining)} more (${remaining} left)`;
    }
    const cards = visible.map((item) =>
      item.kind === "unpriced"
        ? this.#buildUnpricedCard(item.product)
        : this.#buildProductCard(item.record),
    );
    this.#productGrid.replaceChildren(...cards);
    if (focusIndex !== null && cards[focusIndex] instanceof HTMLElement) {
      cards[focusIndex].focus();
    } else if (focusedItemId) {
      const restored = cards.find((card) => card.dataset.itemId === focusedItemId);
      if (restored instanceof HTMLElement) restored.focus({ preventScroll: true });
    } else if (focusedUnpricedPath) {
      const restored = cards.find(
        (card) => card.dataset.unpricedPath === focusedUnpricedPath,
      );
      if (restored instanceof HTMLElement) restored.focus({ preventScroll: true });
    }
  }

  #buildUnpricedCard(product) {
    const card = /** @type {HTMLButtonElement} */ (
      productCardTemplate.content.firstElementChild.cloneNode(true)
    );
    const title = product.displayName || product.title || product.slugTitle || product.path;
    card.dataset.unpricedPath = product.path;
    card.setAttribute("aria-pressed", String(product.path === this.#selectedUnpricedPath));
    this.#populateThumb(
      card.querySelector(".thumb"),
      this.#imageFor(product),
      product.categoryLabel.slice(0, 3),
    );
    card.querySelector(".card-title").textContent = `${title} `;
    const meta = card.querySelector(".card-meta");
    meta.replaceChildren(document.createTextNode(`${product.categoryLabel} `));
    const chip = document.createElement("span");
    chip.className = "missing-chip";
    chip.textContent = "No price";
    meta.append(chip);
    const codeValue = product.priceKey || product.sourceItemId;
    if (codeValue) {
      const code = document.createElement("code");
      code.className = "item-code";
      code.textContent = codeValue;
      meta.append(document.createTextNode(" "), code);
    }
    const pricesEl = card.querySelector(".card-prices");
    pricesEl.classList.add("is-unpriced");
    pricesEl.textContent = product.priceKey
      ? ` Price key ${product.priceKey} not found`
      : " No price authored in fragment";
    return card;
  }

  #buildProductCard(record) {
    const card = /** @type {HTMLButtonElement} */ (
      productCardTemplate.content.firstElementChild.cloneNode(true)
    );
    const product = this.#catalog.getLinkedProduct(record.itemId);
    const title = this.#displayTitle(record);
    card.dataset.itemId = record.itemId;
    card.setAttribute("aria-pressed", String(record.itemId === this.#selectedItemId));
    this.#populateThumb(
      card.querySelector(".thumb"),
      this.#imageFor(product),
      product ? product.categoryLabel.slice(0, 3) : "NEW",
    );
    card.querySelector(".card-title").textContent = `${title} `;
    const meta = card.querySelector(".card-meta");
    meta.replaceChildren();
    if (product) {
      meta.append(document.createTextNode(`${product.categoryLabel} `));
    } else if (this.#catalog.isReady) {
      const missingChip = document.createElement("span");
      missingChip.className = "missing-chip";
      missingChip.textContent = "No fragment";
      meta.append(missingChip, document.createTextNode(" "));
    }
    const code = document.createElement("code");
    code.className = "item-code";
    code.textContent = record.itemId;
    meta.append(code);
    if (hasActiveReduction(record)) {
      const chip = document.createElement("span");
      chip.className = "sale-chip";
      chip.textContent = "Reduced";
      meta.append(document.createTextNode(" "), chip);
    }
    const overrideBadge = this.#recordOverrideBadge(record);
    if (overrideBadge) {
      const chip = document.createElement("span");
      chip.className = overrideBadge.isWarning ? "override-chip is-warning" : "override-chip";
      chip.textContent = overrideBadge.label;
      meta.append(document.createTextNode(" "), chip);
    }
    const pricesEl = card.querySelector(".card-prices");
    for (const [index, priceList] of this.#priceLists.entries()) {
      if (index > 0) pricesEl.append(document.createTextNode(" "));
      const item = document.createElement("span");
      const regular = record.regular[priceList.listId];
      const reduced = record.reduced[priceList.listId];
      if (reduced !== null) {
        const strong = document.createElement("strong");
        strong.textContent = formatPriceAmount(reduced, priceList);
        item.append(strong);
      } else {
        item.textContent = formatPriceAmount(regular, priceList);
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
    if (this.#selectedUnpricedPath) {
      this.#renderUnpricedDetailPane();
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

    const grid = fragment.querySelector(".price-list-grid");
    for (const priceList of this.#priceLists) {
      const card = /** @type {HTMLElement} */ (
        priceListCardTemplate.content.firstElementChild.cloneNode(true)
      );
      card.querySelector(".list-label").textContent = `${priceList.label} (${priceList.currency})`;
      card.querySelector(".regular-label").textContent = `Regular (${priceList.currency})`;
      card.querySelector(".reduced-label").textContent = `Reduced (${priceList.currency})`;
      const regularInput = card.querySelector('input[data-kind="regular"]');
      regularInput.dataset.list = priceList.listId;
      regularInput.value = this.#draft.regular[priceList.listId];
      regularInput.readOnly = !this.#isEditable;
      const reducedInput = card.querySelector('input[data-kind="reduced"]');
      reducedInput.dataset.list = priceList.listId;
      reducedInput.value = this.#draft.reduced[priceList.listId];
      reducedInput.readOnly = !this.#isEditable;
      const preview = card.querySelector(".price-preview");
      preview.dataset.previewList = priceList.listId;
      preview.setAttribute("aria-label", `Price in ${priceList.label}`);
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
    this.#updateLivePreviews();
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

  #renderUnpricedDetailPane() {
    const product = this.#selectedUnpricedPath
      ? this.#catalog.getByPath(this.#selectedUnpricedPath)
      : null;
    if (!product) {
      this.#selectedUnpricedPath = null;
      this.#detailPane.replaceChildren(emptyDetailTemplate.content.cloneNode(true));
      return;
    }
    const fragment = /** @type {DocumentFragment} */ (
      unpricedDetailTemplate.content.cloneNode(true)
    );
    const title = product.displayName || product.title || product.slugTitle || product.path;
    const head = fragment.querySelector(".selected-head");
    this.#populateThumb(
      head.querySelector(".thumb"),
      this.#imageFor(product),
      product.categoryLabel.slice(0, 3),
    );
    head.querySelector("h2").textContent = title;
    head.querySelector(".selected-catalog-title").textContent =
      product.title && product.title !== title ? product.title : product.categoryLabel;
    const codeEl = head.querySelector(".selected-code");
    const shownCode = product.priceKey || product.sourceItemId;
    codeEl.hidden = !shownCode;
    if (shownCode) codeEl.textContent = shownCode;
    head.querySelector(".selected-path").textContent = product.path;
    head.querySelector(".product-link").href = product.path;
    const canOpen = Boolean(this.#editorBridge?.openDocument);
    for (const btn of fragment.querySelectorAll('[data-action="open-unpriced-product"]')) {
      btn.hidden = !canOpen;
    }

    const headingEl = fragment.querySelector("[data-unpriced-heading]");
    const copyEl = fragment.querySelector("[data-unpriced-copy]");
    const viewPriceBtn = fragment.querySelector('[data-action="select-suggested-price"]');
    const addPriceBtn = fragment.querySelector('[data-action="add-for-unpriced"]');
    const existingPrice =
      !product.priceKey && product.sourceItemId && this.#recordsByItemId.has(product.sourceItemId)
        ? product.sourceItemId
        : null;

    if (product.priceKey) {
      headingEl.textContent = "Price key not found in this file";
      copyEl.textContent = `This product fragment references price key ${product.priceKey}, which is missing from prices.html. Add a price entry for ${product.priceKey} here, or edit the product fragment to pick another price.`;
      addPriceBtn.hidden = !this.#isEditable;
      addPriceBtn.textContent = `Add price for ${product.priceKey}`;
    } else if (existingPrice) {
      headingEl.textContent = "No price authored in product fragment";
      copyEl.textContent = `Price entry ${existingPrice} already exists in this file, but this product fragment does not have a price value pointing to it. Open the product to assign its price slot.`;
      viewPriceBtn.hidden = false;
      viewPriceBtn.textContent = `View price ${existingPrice}`;
    } else {
      headingEl.textContent = "No price authored in product fragment";
      copyEl.textContent =
        "This product fragment has no price slot yet. Add a price entry here, then assign it on the product fragment.";
      addPriceBtn.hidden = !this.#isEditable;
      addPriceBtn.textContent = product.sourceItemId
        ? `Add price for ${product.sourceItemId}`
        : "Add price";
    }

    this.#detailPane.replaceChildren(fragment);
  }

  #renderAddPricePane() {
    const fragment = /** @type {DocumentFragment} */ (addPriceTemplate.content.cloneNode(true));
    const itemIdInput = fragment.querySelector("[data-new-item-id]");
    itemIdInput.value = this.#addDraft.itemId;
    const datalist = fragment.querySelector("#unpriced-item-ids");
    const suggested = new Set();
    for (const product of this.#unpricedProducts()) {
      const candidateId = product.priceKey || product.sourceItemId;
      if (!candidateId || this.#recordsByItemId.has(candidateId) || suggested.has(candidateId)) {
        continue;
      }
      suggested.add(candidateId);
      const option = document.createElement("option");
      option.value = candidateId;
      option.label = product.displayName || product.title || product.slugTitle;
      datalist.append(option);
    }
    const grid = fragment.querySelector(".price-list-grid");
    for (const priceList of this.#priceLists) {
      const card = /** @type {HTMLElement} */ (
        priceListCardTemplate.content.firstElementChild.cloneNode(true)
      );
      card.querySelector(".list-label").textContent = `${priceList.label} (${priceList.currency})`;
      card.querySelector(".regular-label").textContent = `Regular (${priceList.currency})`;
      card.querySelector(".reduced-label").textContent = `Reduced (${priceList.currency})`;
      const regularInput = card.querySelector('input[data-kind="regular"]');
      regularInput.dataset.list = priceList.listId;
      regularInput.value = this.#addDraft.regular[priceList.listId];
      const reducedInput = card.querySelector('input[data-kind="reduced"]');
      reducedInput.dataset.list = priceList.listId;
      reducedInput.value = this.#addDraft.reduced[priceList.listId];
      const preview = card.querySelector(".price-preview");
      preview.dataset.previewList = priceList.listId;
      preview.setAttribute("aria-label", `Price in ${priceList.label}`);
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
    if (itemIdInput) {
      const markInvalid = isInvalidId || (Boolean(this.#addError) && !itemId);
      itemIdInput.setAttribute("aria-invalid", String(markInvalid));
      if (markInvalid && this.#addError) {
        itemIdInput.setAttribute("aria-describedby", "add-error-banner");
      } else {
        itemIdInput.removeAttribute("aria-describedby");
      }
    }
    if (hintEl) {
      if (!itemId) {
        hintEl.textContent =
          "Matches any product fragment using this price key (or data-item-id if unpriced).";
      } else if (isDuplicate) {
        hintEl.textContent = `Source item ID ${itemId} already has prices.`;
      } else if (!isValidItemId(itemId)) {
        hintEl.textContent = "Use letters, digits, hyphens, or underscores only.";
      } else {
        const linked = this.#catalog.getLinkedProduct(itemId);
        const sourced = !linked ? this.#catalog.getBySourceItemId(itemId) : null;
        if (linked) {
          hintEl.textContent = `Matches linked product: ${linked.displayName || linked.title || linked.slugTitle} (${linked.path})`;
        } else if (sourced) {
          hintEl.textContent = `Product ${sourced.path} has this source item ID, but still needs its price slot linked after saving.`;
        } else {
          hintEl.textContent =
            "No product fragment uses this price key yet. After saving, you can create or link one here.";
        }
      }
    }
    let reducedRangeError = "";
    for (const priceList of this.#priceLists) {
      const { label, listId } = priceList;
      const previewEl = this.#detailPane.querySelector(`[data-preview-list="${listId}"]`);
      const regular = parseAmountText(this.#addDraft.regular[listId]);
      const reduced = parseAmountText(this.#addDraft.reduced[listId]);
      if (previewEl) this.#renderFormattedPrice(previewEl, regular, reduced, priceList);
      const regularInput = this.#detailPane.querySelector(
        `input[data-list="${listId}"][data-kind="regular"]`,
      );
      const reducedInput = this.#detailPane.querySelector(
        `input[data-list="${listId}"][data-kind="reduced"]`,
      );
      if (regularInput) {
        const raw = this.#addDraft.regular[listId].trim();
        const isInvalid = raw !== "" && regular === null;
        regularInput.setAttribute("aria-invalid", String(isInvalid));
        if (isInvalid && this.#addError) {
          regularInput.setAttribute("aria-describedby", "add-error-banner");
        } else {
          regularInput.removeAttribute("aria-describedby");
        }
      }
      if (reducedInput) {
        const raw = this.#addDraft.reduced[listId].trim();
        const isNotLower = reduced !== null && regular !== null && reduced >= regular;
        if (isNotLower && !reducedRangeError) {
          reducedRangeError = reducedPriceRangeMessage(label);
        }
        const isInvalid = (raw !== "" && raw !== "-" && reduced === null) || isNotLower;
        reducedInput.setAttribute("aria-invalid", String(isInvalid));
        if ((isInvalid && this.#addError) || (!this.#addError && isNotLower)) {
          reducedInput.setAttribute("aria-describedby", "add-error-banner");
        } else {
          reducedInput.removeAttribute("aria-describedby");
        }
      }
    }
    const visibleAddError = this.#addError || reducedRangeError;
    if (errorEl) {
      errorEl.hidden = !visibleAddError;
      errorEl.textContent = visibleAddError;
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
    const product = this.#catalog.getLinkedProduct(record.itemId);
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
        const sourceMatch = this.#catalog.getBySourceItemId(record.itemId);
        const noteEl = createPanel.querySelector("[data-source-match-note]");
        const noteTextEl = createPanel.querySelector("[data-source-match-text]");
        const noteBtn = createPanel.querySelector('[data-action="open-source-match"]');
        if (noteEl && noteTextEl) {
          noteEl.hidden = !sourceMatch;
          if (sourceMatch) {
            const label = sourceMatch.displayName || sourceMatch.title || sourceMatch.slugTitle;
            noteTextEl.textContent = `${label} (${sourceMatch.path}) carries source item ID ${record.itemId}, but has no price value authored in its fragment.`;
          }
        }
        if (noteBtn) noteBtn.hidden = !sourceMatch || !this.#editorBridge?.openDocument;
        this.#updateCreateFragmentPreview();
      }
    }
  }

  #updateCreateFragmentPreview() {
    const panel = this.#detailPane.querySelector("[data-create-panel]");
    if (!panel || panel.hidden) return;
    const previewEl = panel.querySelector("[data-create-preview]");
    const errorEl = panel.querySelector("[data-create-error]");
    const nameInput = panel.querySelector("[data-create-name]");
    const button = panel.querySelector('[data-action="create-fragment"]');
    const slug = slugifyProductName(this.#createName);
    previewEl.textContent = slug
      ? `Creates /products/${this.#createCategory}/${slug}.html`
      : `Creates /products/${this.#createCategory}/<product-name>.html`;
    errorEl.hidden = !this.#createError;
    errorEl.textContent = this.#createError;
    if (nameInput) {
      nameInput.setAttribute("aria-invalid", String(Boolean(this.#createError)));
      if (this.#createError) {
        nameInput.setAttribute("aria-describedby", "create-error-banner");
      } else {
        nameInput.removeAttribute("aria-describedby");
      }
    }
    button.disabled = !this.#canCreateFragment || !slug;
    button.textContent = this.#isCreatingFragment ? "Creating..." : "Create product fragment";
  }

  #updateLivePreviews() {
    if (!this.#draft) return;
    const isDirty = this.#hasDirtyDraft();
    const hasReduced = this.#priceLists.some(
      ({ listId }) => parseAmountText(this.#draft.reduced[listId]) !== null,
    );
    let reducedRangeError = "";
    for (const priceList of this.#priceLists) {
      const { label, listId } = priceList;
      const previewEl = this.#detailPane.querySelector(`[data-preview-list="${listId}"]`);
      if (!previewEl) continue;
      const regular = parseAmountText(this.#draft.regular[listId]);
      const reduced = parseAmountText(this.#draft.reduced[listId]);
      this.#renderFormattedPrice(previewEl, regular, reduced, priceList);
      const regularInput = this.#detailPane.querySelector(
        `input[data-list="${listId}"][data-kind="regular"]`,
      );
      const reducedInput = this.#detailPane.querySelector(
        `input[data-list="${listId}"][data-kind="reduced"]`,
      );
      if (regularInput) {
        const isInvalid = regular === null;
        regularInput.setAttribute("aria-invalid", String(isInvalid));
        if (isInvalid && this.#draftError) {
          regularInput.setAttribute("aria-describedby", "price-error-banner");
        } else {
          regularInput.removeAttribute("aria-describedby");
        }
      }
      if (reducedInput) {
        const raw = this.#draft.reduced[listId].trim();
        const isNotLower = reduced !== null && regular !== null && reduced >= regular;
        if (isNotLower && !reducedRangeError) {
          reducedRangeError = reducedPriceRangeMessage(label);
        }
        const invalidReduced = (raw !== "" && raw !== "-" && reduced === null) || isNotLower;
        reducedInput.setAttribute("aria-invalid", String(invalidReduced));
        if ((invalidReduced && this.#draftError) || (!this.#draftError && isNotLower)) {
          reducedInput.setAttribute("aria-describedby", "price-error-banner");
        } else {
          reducedInput.removeAttribute("aria-describedby");
        }
      }
    }
    const visibleDraftError = this.#draftError || reducedRangeError;
    const errorEl = this.#detailPane.querySelector("[data-price-error]");
    if (errorEl) {
      errorEl.hidden = !visibleDraftError;
      errorEl.textContent = visibleDraftError;
    }
    const isBusy = this.#removePhase === "checking";
    const saveButton = this.#detailPane.querySelector('[data-action="save"]');
    const resetButton = this.#detailPane.querySelector('[data-action="reset"]');
    const resetOverrideButton = this.#detailPane.querySelector('[data-action="reset-override"]');
    const clearButton = this.#detailPane.querySelector('[data-action="clear-reduced"]');
    const removeButton = this.#detailPane.querySelector('[data-action="remove"]');
    const overrideInfo = this.#selectedOverrideSummary();
    this.#updateOverrideBanner(overrideInfo);
    if (saveButton) saveButton.disabled = !this.#isEditable || !isDirty || isBusy;
    if (resetButton) resetButton.disabled = !this.#isEditable || !isDirty || isBusy;
    if (resetOverrideButton) {
      resetOverrideButton.hidden = !overrideInfo.isOverrideMode;
      resetOverrideButton.disabled = !this.#isEditable || !overrideInfo.hasOverridden || isBusy;
    }
    if (clearButton) clearButton.disabled = !this.#isEditable || !hasReduced || isBusy;
    if (removeButton) {
      const inheritedBlocked = overrideInfo.isOverrideMode && overrideInfo.hasInherited;
      removeButton.hidden = inheritedBlocked;
      removeButton.disabled = !this.#isEditable || isBusy || inheritedBlocked;
      removeButton.textContent = "Remove price";
    }
  }

  #recordOverrideBadge(record) {
    const dataOverrides = this.#editorBridge?.dataOverrides ?? null;
    if (!dataOverrides) return null;
    let hasOverridden = false;
    let hasAdded = false;
    let isWarning = false;
    for (const { listId } of this.#priceLists) {
      const state = dataOverrides.entryState(record.nodes[listId] ?? null);
      if (!state) continue;
      if (state.kind === "overridden") {
        hasOverridden = true;
        if (state.isUpstreamChanged) isWarning = true;
      } else if (state.kind === "added") {
        hasAdded = true;
      }
    }
    if (hasOverridden) {
      return { label: isWarning ? "Override (main changed)" : "Override", isWarning };
    }
    if (hasAdded) return { label: "Branch only", isWarning: false };
    return null;
  }

  #selectedOverrideSummary() {
    const dataOverrides = this.#editorBridge?.dataOverrides ?? null;
    const record = this.#selectedItemId ? this.#recordsByItemId.get(this.#selectedItemId) : null;
    if (!dataOverrides || !record) {
      return {
        isOverrideMode: false,
        hasInherited: false,
        hasOverridden: false,
        isUpstreamChanged: false,
        upstreamParts: [],
      };
    }
    let hasInherited = false;
    let hasOverridden = false;
    let isUpstreamChanged = false;
    const upstreamParts = [];
    for (const priceList of this.#priceLists) {
      const { listId, label } = priceList;
      const state = dataOverrides.entryState(record.nodes[listId] ?? null);
      if (!state) continue;
      if (state.kind !== "added") hasInherited = true;
      if (state.kind === "overridden") {
        hasOverridden = true;
        if (state.isUpstreamChanged) isUpstreamChanged = true;
        const formatted = formatUpstreamPrice(state.upstream, priceList);
        if (formatted) upstreamParts.push(`${label} ${formatted}`);
      }
    }
    return {
      isOverrideMode: true,
      hasInherited,
      hasOverridden,
      isUpstreamChanged,
      upstreamParts,
    };
  }

  #updateOverrideBanner(info) {
    const banner = this.#detailPane.querySelector("[data-override-banner]");
    if (!banner) return;
    if (!info.isOverrideMode || !info.hasOverridden) {
      banner.hidden = true;
      banner.textContent = "";
      banner.classList.remove("is-warning");
      return;
    }
    const baseline =
      info.upstreamParts.length > 0 ? ` Baseline: ${info.upstreamParts.join(", ")}.` : "";
    banner.hidden = false;
    banner.classList.toggle("is-warning", info.isUpstreamChanged);
    banner.textContent = info.isUpstreamChanged
      ? `Override active. Baseline changed since this override was saved.${baseline}`
      : `Override active on this branch.${baseline}`;
  }

  #renderFormattedPrice(container, regular, reduced, priceList) {
    if (reduced !== null && regular !== null && reduced < regular) {
      const regLabel = document.createElement("span");
      regLabel.className = "sr-only";
      regLabel.textContent = "Original price: ";
      const del = document.createElement("del");
      del.textContent = formatPriceAmount(regular, priceList);
      const redLabel = document.createElement("span");
      redLabel.className = "sr-only";
      redLabel.textContent = "Sale price: ";
      const ins = document.createElement("ins");
      ins.textContent = formatPriceAmount(reduced, priceList);
      container.replaceChildren(regLabel, del, document.createTextNode(" "), redLabel, ins);
      return;
    }
    const effectiveAmount =
      reduced !== null && (regular === null || reduced < regular) ? reduced : regular;
    container.textContent = formatPriceAmount(effectiveAmount, priceList);
  }

  #populateThumb(thumb, image, fallbackText) {
    const img = thumb.querySelector("img");
    const fallback = thumb.querySelector(".thumb-fallback");
    if (image?.src) {
      img.hidden = false;
      img.src = image.src;
      img.alt = "";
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

function reducedPriceRangeMessage(label) {
  return `Enter a reduced price lower than the regular price for ${label}, or leave blank for no reduction.`;
}

function formatUpstreamPrice(upstream, priceList) {
  if (!upstream) return "";
  const regular = parseAmountText(upstream.attributes?.["data-amount"] ?? "");
  const reduced = parseAmountText(upstream.attributes?.["data-reduced"] ?? "");
  if (regular !== null && reduced !== null) {
    return `${formatPriceAmount(regular, priceList)} (sale ${formatPriceAmount(reduced, priceList)})`;
  }
  if (regular !== null) return formatPriceAmount(regular, priceList);
  return upstream.label ?? "";
}

function itemSortRank(item, isCatalogReady) {
  if (item.kind === "unpriced") return 0;
  if (isCatalogReady && !item.product) return 1;
  return 2;
}

function matchesProductSearch(product, tokens, includeUnpricedKeywords) {
  const haystack = [
    product.priceKey,
    product.sourceItemId,
    product.path,
    product.categoryLabel,
    product.slugTitle,
    product.displayName,
    product.title,
    includeUnpricedKeywords ? "no price unpriced missing price" : "",
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

function matchesRecordSearch(record, product, tokens) {
  const haystack = [
    record.itemId,
    product?.path ?? "",
    product?.categoryLabel ?? "",
    product?.slugTitle ?? "",
    product?.displayName ?? "",
    product?.title ?? "",
    !product ? "no fragment unlinked" : "",
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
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
