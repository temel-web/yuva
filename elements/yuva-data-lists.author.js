import { YuvaDataLists } from "./yuva-data-lists.js";

function labelSlot(label, maxCharacters = 240) {
  return {
    kind: "text",
    format: "plain",
    label,
    inlineEditable: false,
    isTemplatable: true,
    minCharacters: 1,
    maxCharacters,
  };
}

function getSchema() {
  return {
    schemaVersion: 1,
    element: {
      logicVersion: 1,
      label: "Product lists",
      description:
        "A dedicated app for editing shared product list entries through direct controls.",
      category: "structure",
      allowBlank: true,
      isCommentable: false,
      isNewFileTemplate: false,
    },
    editor: { interaction: "interact", authoring: "none" },
    attributes: {},
    slots: {
      order: [
        "default",
        "heading",
        "intro",
        "entry-singular",
        "entry-plural",
        "categories-title",
        "categories-summary",
        "brands-title",
        "brands-summary",
        "colors-title",
        "colors-summary",
        "materials-title",
        "materials-summary",
      ],
      configs: {
        default: {
          kind: "element",
          label: "Lists",
          allowedTags: ["temel-data-list"],
          minItems: 0,
          maxItems: null,
        },
        heading: labelSlot("Heading", 80),
        intro: labelSlot("Introduction", 300),
        "entry-singular": labelSlot("Entry label (singular)", 40),
        "entry-plural": labelSlot("Entry label (plural)", 40),
        "categories-title": labelSlot("Categories heading", 80),
        "categories-summary": labelSlot("Categories summary", 300),
        "brands-title": labelSlot("Brands heading", 80),
        "brands-summary": labelSlot("Brands summary", 300),
        "colors-title": labelSlot("Colors heading", 80),
        "colors-summary": labelSlot("Colors summary", 300),
        "materials-title": labelSlot("Materials heading", 80),
        "materials-summary": labelSlot("Materials summary", 300),
      },
    },
  };
}

YuvaDataLists.temel = { getSchema };

export { YuvaDataLists };
