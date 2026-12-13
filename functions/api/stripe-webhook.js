import { json } from '../../lib/shop.js';
import { verifyWebhook } from '../../lib/stripe.js';
import { markPaid, releaseHold } from '../../lib/stock.js';

// Stripe calls this when a checkout is paid or expires. An error status makes Stripe
// retry, and handling the same event twice is harmless.
export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_WEBHOOK_SECRET || !env.DB) return json({ error: 'not_configured' }, 503);
  const event = await verifyWebhook(await request.text(), request.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!event) return json({ error: 'bad_signature' }, 400);

  const session = event.data?.object;
  if (session?.metadata?.shop !== 'vyoma') return json({ ignored: true });

  if (event.type === 'checkout.session.completed') {
    const ok = await markPaid(env.DB, session.metadata.hold_id);
    if (!ok) console.error('paid order has no matching stock hold; check stock by hand', session.id);
  } else if (event.type === 'checkout.session.expired') {
    await releaseHold(env.DB, session.metadata.hold_id);
  }
  return json({ received: true });
}
