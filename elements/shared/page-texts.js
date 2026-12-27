/**
 * Texts that one element holds for its whole page, so elements that repeat on the page do not each
 * carry a copy. The cart link holds the cart's messages, the currency switcher the price labels.
 */

export const CART_LINK_TAG = "yuva-cart-link";
export const CURRENCY_SWITCHER_TAG = "yuva-currency-switcher";

/**
 * The one element with this tag in the tree that shows `host`: the page, or the Editor's canvas.
 * @param {Element} host @param {string} tagName @returns {Element | null}
 */
export function pageElement(host, tagName) {
  const root = /** @type {Document | ShadowRoot | Element} */ (host.getRootNode());
  return root.querySelector(tagName);
}

/**
 * A text of that element, read from its authored content, so it is there before the element itself
 * is defined. Empty when the page has no such element or it holds no such text.
 * @param {Element} host @param {string} tagName @param {string} slotName @returns {string}
 */
export function pageText(host, tagName, slotName) {
  const content = pageElement(host, tagName)?.querySelector(`:scope > [slot="${slotName}"]`);
  return content?.textContent.trim() ?? "";
}
