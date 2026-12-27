# Yuva

A demonstration home-goods store built with [Temel](https://temel.page/) and managed in Git. View the live site at [yuva.demo.temel.page](https://yuva.demo.temel.page/).

Yuva includes 88 real products with photography, 360° spin views, audience variations, translations, and a browser-only cart. Prices are illustrative; nothing is for sale.

## Repository layout

- **Storefront:** `index.html`, category pages (`seating/`, `tables/`, `lighting/`, `rugs/`, `decor/`, `bedroom/`), `campaigns/winter.html`, and `cart/`
- **Catalog:** 88 products under `products/<category>/<slug>.html` and media under `assets/products/`
- **Translations:** `de/`, `de-ch/`, `fr/`, and `fr-ch/`
- **Shared content:** `header.html`, `footer.html`, `templates/`, `data/lists.html`, and `data/pricing/prices.html` (source-only price lists, one for each country or set of countries in `data-countries`: the US in USD, Germany and France in EUR, Switzerland in CHF. Prices are keyed by source item ID with optional `data-reduced` attributes and zero fragment paths. A tax list beside each price list holds the note and the rate for each page language. Initial HTML resolves only the country's own list; a chosen currency fetches pure data from `/data/pricing/prices.e.html`, and changing the language or country sets the currency back to that country's own)
- **Components & design:** `elements/`, `import.library.js` (adopted `@temel` elements), `design-system/` (see [DESIGN.md](DESIGN.md)), and `themes/`

## Credits

- Product data and photography: [Amazon Berkeley Objects](https://amazon-berkeley-objects.s3.amazonaws.com/index.html) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), resized and converted.
- Fonts: bundled WOFF2 fonts under the SIL Open Font License 1.1 (`design-system/licenses/`).
