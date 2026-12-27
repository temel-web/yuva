import { YuvaCurrencySwitcher } from "./yuva-currency-switcher.js";
import { createAuthorContract, priceLabelSlots, textSlot } from "./shared/store-schema.author.js";
import "./shared/store-preferences.author.js";

YuvaCurrencySwitcher.temel = createAuthorContract({
  tag: "yuva-currency-switcher",
  logicVersion: 4,
  label: "Currency switcher",
  description: "The visitor's choice of EUR, USD, or CHF in a compact dropdown. Changing the language or country sets it back to that country's currency. It also holds the labels that prices on every page use.",
  slots: {
    label: textSlot("Currency menu label"),
    eur: textSlot("EUR label"),
    usd: textSlot("USD label"),
    chf: textSlot("CHF label"),
    ...priceLabelSlots(),
  },
  states: {
    order: ["default", "open"],
    configs: {
      default: { label: "Closed" },
      open: { label: "Open", slots: ["chf", "eur", "label", "usd"] },
    },
  },
  presentState(element, state) {
    element.presentState(state);
  },
});
export { YuvaCurrencySwitcher };
