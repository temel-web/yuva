import { html } from "/@/runtime/temel-element.js";
import { YuvaPriceBook } from "./yuva-price-book.js";

function getSchema() {
  return {
    schemaVersion: 1,
    element: {
      logicVersion: 3,
      label: "Product pricing",
      description:
        "Visual product lookup and multi-currency price editor backed by EUR, USD, and CHF price lists.",
      category: "structure",
      allowBlank: true,
      isCommentable: false,
      isNewFileTemplate: false,
    },
    editor: { interaction: "interact", authoring: "none" },
    attributes: {},
    slots: {
      order: ["default"],
      configs: {
        default: {
          kind: "element",
          label: "Price lists",
          allowedTags: ["temel-data-list"],
          minItems: 0,
          maxItems: null,
        },
      },
    },
  };
}

function create() {
  return html`
    <yuva-price-book translate="no">
      <temel-data-list id="prices-usd" data-currency="USD" translate="no"></temel-data-list>
      <temel-data-list id="prices-eur" data-currency="EUR" translate="no"></temel-data-list>
      <temel-data-list id="prices-chf" data-currency="CHF" translate="no"></temel-data-list>
    </yuva-price-book>
  `;
}

/**
 * Connects `<yuva-price-book>` to the Editor's scoped transaction and draft-status controller
 * so price edits record ordinary Undo/Redo history and autosave directly to Light DOM lists.
 */
function connect(element, initialContext) {
  const priceBook = /** @type {YuvaPriceBook} */ (element);
  priceBook.attachEditorBridge(initialContext);
  return {
    update(nextContext) {
      priceBook.updateEditorBridge(nextContext);
    },
    prepareToLeave(request) {
      return priceBook.prepareToLeave(request);
    },
    dispose() {
      priceBook.detachEditorBridge();
    },
  };
}

YuvaPriceBook.temel = { getSchema, create, connect };

export { YuvaPriceBook };
