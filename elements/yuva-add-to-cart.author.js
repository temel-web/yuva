import { YuvaAddToCart } from "./yuva-add-to-cart.js";
import {
  createAuthorContract,
  textSlot,
  enumAttribute,
} from "./shared/store-schema.author.js";
YuvaAddToCart.temel = createAuthorContract({
  tag: "yuva-add-to-cart",
  logicVersion: 11,
  label: "Add to cart",
  description:
    "A cart command with saving feedback. The cart link in the header holds its messages and confirms the added product.",
  attributes: {
    size: enumAttribute("Size", ["s", "m", "l", "xl", "xxl"], "l"),
    variant: enumAttribute("Variant", ["accent", "outline", "quiet"], "accent"),
    "label-display": enumAttribute("Label", ["visible", "hidden"], "visible"),
    disabled: {
      type: "boolean",
      presence: "optional",
      label: "Disabled",
      description: "Prevent activation of the cart command.",
      default: false,
    },
  },
  slots: {
    default: textSlot("Button label"),
  },
});
export { YuvaAddToCart };
