# Vyoma shop

Online shop for Vyoma incense: three sets and five single fragrances, with a cart and Stripe Checkout.
Static pages plus three small Cloudflare Pages Functions and a D1 database for stock. No packages to install.

> **This repo is public.** Never commit business plans, costs, supplier details or keys.

**Checkout is closed** until the steps in [GO_LIVE.md](GO_LIVE.md) are done.

## Change something

| To change | Edit |
|---|---|
| Products, prices, shipping, contact email, the checkout switch | `src/catalog.mjs` |
| Policies | `src/policies.mjs` |
| Page layout and wording | `build.mjs` |
| Styles / browser script | `src/styles.css` / `src/shop.client.js` |
| Images, fonts, redirects, headers | `src/static/` |

Then:

```bash
node build.mjs        # writes public/ (commit it; never edit public/ by hand)
node --test           # 16 tests, including "public/ is up to date"
npx wrangler pages dev   # local preview
```

Work on a branch and open a PR. Merging to `main` publishes the site.
A new product also needs a row in `db/schema.sql` and in both databases.

## How an order works

1. The cart lives in the customer's browser and holds only product codes and quantities.
2. `functions/api/checkout.js` looks up prices in the catalog, takes the stock, and opens a Stripe page.
3. Stripe collects the address, tax and payment, then calls `functions/api/stripe-webhook.js`.
4. Paid: the stock stays taken. Not paid within 31 minutes: the stock goes back.

The database refuses to go below zero, so the shop can't oversell.

## Hosting

Cloudflare Pages project `vyoma-website`, settings in `wrangler.jsonc`.
Live: https://vyoma-website-1tp.pages.dev/
Databases: `vyoma-shop` (live) and `vyoma-shop-preview` (branch previews).
