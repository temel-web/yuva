import { YuvaCartLink } from "./yuva-cart-link.js";
import { createAuthorContract, textSlot } from "./shared/store-schema.author.js";
YuvaCartLink.temel = createAuthorContract({
  tag: "yuva-cart-link",
  logicVersion: 4,
  label: "Cart link",
  description:
    "A bag-shaped cart destination with a live count. It holds the cart's messages for every page and confirms each product a visitor adds.",
  attributes: {
    href: {
      type: "text",
      presence: "optional",
      label: "Cart destination",
      description: "Root-relative cart page URL.",
    },
  },
  slots: {
    default: textSlot("Link label"),
    pending: textSlot("Saving label"),
    added: textSlot("Confirmation"),
    quantity: textSlot("Product quantity label"),
    "view-cart": textSlot("Cart link label"),
    dismiss: textSlot("Continue browsing label"),
    error: textSlot("Error"),
  },
  states: {
    order: ["default", "pending", "added", "error"],
    configs: {
      default: { label: "Closed" },
      pending: { label: "Adding", slots: ["pending"] },
      added: {
        label: "Confirmation",
        slots: ["added", "dismiss", "quantity", "view-cart"],
      },
      error: { label: "Error", slots: ["error"] },
    },
  },
  presentState(element, state) {
    element.status = state === null || state === "default" ? "ready" : state;
  },
});
export { YuvaCartLink };
