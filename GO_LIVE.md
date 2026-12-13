# Turning on checkout

The shop is live with checkout closed. Work through this list in order. Never put a Stripe
key in this repo, a chat or an email: paste keys only into the Cloudflare prompts below.

## 1. Before anything else
- [ ] Vyoma Fragrances LLC is formed. The footer and policies name it as the seller.
- [ ] The `hello@vyomaincense.com` mailbox works. The site and policies send customers to it.
- [ ] Texas sales tax permit in hand, and the CPA has confirmed where to register.
- [ ] An attorney has reviewed the policies.
- [ ] Final prices and shipping are in `src/catalog.mjs`.

## 2. Stripe account
- [ ] Create and verify the account under Vyoma Fragrances LLC, with its bank account.
- [ ] **Tax:** turn on Stripe Tax, enter the business address, and add the Texas registration.
      Checkout fails on purpose if Stripe Tax isn't set up. Stripe collects tax only for states you add.
- [ ] **Branding:** add the logo, crimson `#670000`, and the public business name.
- [ ] **Customer emails:** turn on receipts for successful payments. The thank-you page promises one.
- [ ] **Your notifications:** turn on email for successful payments. That is your new-order alert.

## 3. Test on a preview first (Stripe test mode)
Any branch other than `main` gets its own preview address with separate test stock.
- [ ] In Stripe **test mode**, copy the secret key and add a webhook to `https://<preview address>/api/stripe-webhook`
      with these two events: `checkout.session.completed` and `checkout.session.expired`.
- [ ] Add both values, then push to the branch again so a new preview picks them up:
      `npx wrangler pages secret put STRIPE_SECRET_KEY --project-name vyoma-website --env preview`
      `npx wrangler pages secret put STRIPE_WEBHOOK_SECRET --project-name vyoma-website --env preview`
- [ ] Add test stock: `node tools/stock.mjs set five-pack 5 --preview`
- [ ] Buy with card `4242 4242 4242 4242`. Check the tax, shipping, receipt, and that stock went down.
- [ ] Start a checkout and leave it. After about 31 minutes the stock should come back.

## 4. Go live
- [ ] In Stripe **live mode**, create the webhook for `https://<live address>/api/stripe-webhook`, same two events.
- [ ] Run the two `secret put` commands again with the live values and `--env production`.
- [ ] Enter the real stock for all 8 products: `node tools/stock.mjs set <product> <count>`
- [ ] Set `SHOP_OPEN = true` in `src/catalog.mjs`, run `node build.mjs` and `node --test`, open a PR, merge.
- [ ] Place one real order and refund it in Stripe.

## Running the shop
- **Orders:** Stripe Dashboard > Payments shows the items and shipping address for each order.
  Tracking emails are sent by hand for now.
- **Stock:** `node tools/stock.mjs` shows it; `add five-pack 100` records a delivery.
  Refunds in Stripe don't put stock back; add it by hand if the item returns in good condition.
- **Packs and single boxes are counted separately.** If you open a pack to sell singles, lower one and raise the other.
- **Close the shop quickly:** set `SHOP_OPEN = false`, build, merge.

## When the custom domain is ready
Change `url` in `src/catalog.mjs`, build, merge, and move the Stripe webhook to the new address.
Then run the SEO launch checklist.
