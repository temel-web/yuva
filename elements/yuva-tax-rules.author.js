import { html } from "/@/runtime/temel-element.js";
import { YuvaTaxRules } from "./yuva-tax-rules.js";

function getSchema() {
  return {
    schemaVersion: 1,
    element: {
      logicVersion: 1,
      label: "Tax rules",
      description: "How tax applies to the prices of each country, as a note and a rate for each language.",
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
          label: "Tax lists",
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
    <yuva-tax-rules translate="no">
      <temel-data-list id="taxes-us" data-countries="US" data-currency="USD" translate="no"></temel-data-list>
      <temel-data-list id="taxes-eu" data-countries="DE FR" data-currency="EUR" translate="no"></temel-data-list>
      <temel-data-list id="taxes-ch" data-countries="CH" data-currency="CHF" translate="no"></temel-data-list>
    </yuva-tax-rules>
  `;
}

/** Connects the table to the Editor, so each edit is one Undo step saved to the lists. */
function connect(element, initialContext) {
  const taxRules = /** @type {YuvaTaxRules} */ (element);
  taxRules.editorBridge = initialContext;
  return {
    update(nextContext) {
      taxRules.editorBridge = nextContext;
    },
    prepareToLeave(request) {
      return taxRules.prepareToLeave(request);
    },
    dispose() {
      taxRules.editorBridge = null;
    },
  };
}

YuvaTaxRules.temel = { getSchema, create, connect };

export { YuvaTaxRules };
