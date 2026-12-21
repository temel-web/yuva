import { YuvaCartLine, getReferences } from "./yuva-cart-line.js";
import {
  createAuthorContract,
  priceLabelSlots,
  productSlots,
  referenceSlot,
  textSlot,
} from "./shared/store-schema.author.js";
import "./shared/store-preferences.author.js";
YuvaCartLine.temel = createAuthorContract({
  tag: "yuva-cart-line",
  logicVersion: 15,
  label: "Cart line",
  description: "One product reference with quantity and removal controls.",
  getReferences,
  slots: {
    source: referenceSlot("Product source"),
    ...productSlots(),
    ...priceLabelSlots(),
    "display-name": textSlot("Display name"),
    quantity: textSlot("Quantity label"),
    increase: textSlot("Increase"),
    decrease: textSlot("Decrease"),
    "increase-label": textSlot("Increase quantity label"),
    "decrease-label": textSlot("Decrease quantity label"),
    remove: textSlot("Remove"),
    updated: textSlot("Confirmation"),
    error: textSlot("Error"),
  },
});
export { YuvaCartLine, getReferences };
