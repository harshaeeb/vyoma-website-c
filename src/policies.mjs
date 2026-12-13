// Policy text. Prices and thresholds come from the catalog so they can't drift.
import { SHIPPING, SITE, money } from './catalog.mjs';

const { email, seller } = SITE;
const mail = `<a href="mailto:${email}">${email}</a>`;
const write = `email ${mail} or use the <a href="/contact">contact form</a>`;

export const UPDATED = 'December 13, 2026';

export const POLICIES = [
  {
    slug: 'shipping-policy', name: 'Shipping policy', title: 'Shipping Policy: US Delivery and Rates',
    description: `Vyoma Incense ships across the US for a flat ${money(SHIPPING.flat)}, free on orders of ${money(SHIPPING.freeFrom)} or more. Processing times, tracking and damaged parcels.`,
    intro: 'How and when your order gets to you.',
    sections: [
      ['rates', 'Shipping rates', `<table><thead><tr><th scope="col">Order total, before tax</th><th scope="col">Standard US shipping</th></tr></thead><tbody>
        <tr><td>Under ${money(SHIPPING.freeFrom)}</td><td>${money(SHIPPING.flat)}</td></tr><tr><td>${money(SHIPPING.freeFrom)} or more</td><td>Free</td></tr></tbody></table>`],
      ['where', 'Where we ship', '<p>We ship to addresses in the 50 US states and Washington, D.C. We don’t ship to other countries at this time.</p>'],
      ['processing', 'Order processing', '<p>We process orders Monday through Friday, except US public holidays. Most orders ship within 1–2 business days. During holidays and new launches this can take 3–4 business days.</p>'],
      ['delivery', 'Delivery time', '<p>Standard delivery usually takes 5–8 business days from the day your order ships. This is an estimate: carriers and weather can cause delays.</p>'],
      ['tracking', 'Tracking', `<p>We’ll email you a tracking number when your order ships. Tracking can take up to 24 hours to start. If it says “delivered” but you don’t have your parcel, check with neighbors or building management first, then ${write}.</p>`],
      ['problems', 'Damaged or lost parcels', `<h3>Damaged on arrival</h3><p>Photograph the packaging and contents, then ${write} within 48 hours of delivery. Include your order details and the photos. We’ll arrange a replacement or refund.</p>
        <h3>Lost in transit</h3><p>If tracking shows no movement for more than 5 business days, let us know. Once the parcel is confirmed lost, we’ll send a replacement or a full refund.</p>`],
    ],
  },
  {
    slug: 'refund-policy', name: 'Refund policy', title: 'Refund Policy: 14-Day Returns',
    description: 'Return unopened Vyoma incense within 14 days of delivery. What can be returned, how to start a return, and how and when refunds are paid.',
    intro: 'If something isn’t right with your order, we’ll make it right.',
    sections: [
      ['promise', 'Our promise', '<p>If your order arrives damaged, defective, or different from its description, we’ll replace or refund it. For all other returns, the 14-day policy below applies.</p>'],
      ['window', 'Return window', '<p>You have <strong>14 calendar days</strong> from delivery to start a return. Items must be unused and in their original, unopened packaging, with proof of purchase.</p><p>If you find a manufacturing defect after opening, tell us within <strong>30 days</strong> of delivery. If we confirm it, we’ll offer a replacement or refund.</p>'],
      ['eligible', 'What you can return', '<ul><li>Unopened boxes of incense sticks</li><li>Unopened 5-Packs and 10-Pack Refills</li><li>Starter Kits with all contents present and unused, including the holder</li></ul>'],
      ['not-eligible', 'What you can’t return', '<ul><li>Opened or partly used incense</li><li>Items marked “Final Sale” or “Clearance”</li><li>Items showing misuse, alteration or damage after delivery</li></ul>'],
      ['how', 'How to start a return', `<ol><li><strong>Tell us.</strong> Within the return window, ${write}. Include your order details, the items, and the reason. Add a photo if something is damaged or defective.</li>
        <li><strong>Wait for our reply.</strong> Within 2 business days we’ll send a return number and the return address.</li><li><strong>Ship the items</strong> with the return number on the outside. You pay return shipping unless the item is damaged or defective.</li></ol>
        <p>We may refuse items sent without a return number or after the window closes.</p>`],
      ['refunds', 'Refunds', '<p>We inspect returns within 3–5 business days of receiving them and email you the result. Approved refunds go back to your original payment method within 5–10 business days. Original shipping charges aren’t refunded unless the return is due to our error.</p>'],
      ['exchanges', 'Exchanges', '<p>You can exchange an unopened item for a different fragrance or pack if it’s in stock. Follow the return steps above and tell us what you’d like instead. We’ll charge or refund any price difference.</p>'],
    ],
  },
  {
    slug: 'privacy-policy', name: 'Privacy policy', title: 'Privacy Policy',
    description: 'What personal data the Vyoma Incense shop collects, how we use it to fill your order, who we share it with, and how to see, correct or delete it.',
    intro: 'We collect what we need to run the shop and fill your order. We never sell it.',
    sections: [
      ['who', 'Who we are', `<p>${seller} (“Vyoma,” “we,” “us”) runs this website and shop from Dallas, Texas, USA.</p>`],
      ['collect', 'What we collect', `<ul><li><strong>Order details:</strong> your name, email, shipping and billing address, and what you bought.</li>
        <li><strong>Payment details:</strong> you enter these on Stripe’s secure checkout page. We never see or store your full card number.</li>
        <li><strong>Messages:</strong> what you send through our contact form or by email.</li>
        <li><strong>App waitlist:</strong> your email address, if you join.</li>
        <li><strong>Technical data:</strong> our host records standard request data such as IP address and browser type to deliver and protect the site. At checkout we also keep a scrambled code made from your IP address, to stop one visitor from tying up stock.</li></ul>`],
      ['use', 'How we use it', '<ul><li>To take payment, fill and ship your order, and contact you about it.</li><li>To answer your questions and handle returns.</li><li>To calculate sales tax, keep tax records and prevent fraud.</li><li>To email you when the Vyoma Wellness app launches, if you joined the waitlist.</li></ul>'],
      ['share', 'Who we share it with', `<p>We don’t sell or rent your personal data. We share it only with:</p><ul>
        <li><strong>Stripe</strong>, which processes payments and calculates tax (<a href="https://stripe.com/privacy">Stripe’s privacy policy</a>);</li>
        <li><strong>shipping carriers</strong>, which need your name and address;</li><li><strong>Cloudflare</strong>, which hosts this site;</li><li><strong>Formspree</strong>, which delivers our form messages;</li>
        <li>authorities, where the law requires it;</li><li>a new owner, if the business is sold, under equivalent privacy protections.</li></ul>`],
      ['cookies', 'Cookies and browser storage', '<p>This site doesn’t use advertising or analytics cookies. We save your cart in your browser’s local storage so it’s there when you come back. Clearing your browser data removes it. Stripe uses its own cookies on its checkout page.</p>'],
      ['retention', 'How long we keep it', '<ul><li>Order records: for as long as tax and accounting laws require.</li><li>Contact messages: up to 2 years.</li><li>Waitlist emails: until the app launches or you ask us to remove you.</li></ul>'],
      ['rights', 'Your rights', `<p>You can ask to see, correct, delete or receive a copy of your personal data. Using these rights won’t affect your prices or service. To make a request, ${write}. We’ll reply within 45 days, after confirming it’s you.</p>`],
      ['children', 'Children', `<p>This site isn’t directed at children under 13, and we don’t knowingly collect their data. If you believe a child has sent us data, ${write} and we’ll delete it.</p>`],
      ['security', 'Security', '<p>We use encrypted connections and limit who can see order data. No internet transmission is completely secure, so we can’t guarantee absolute security.</p>'],
      ['changes', 'Changes', '<p>If we change this policy, we’ll post the new version here with a new date.</p>'],
    ],
  },
  {
    slug: 'terms-and-conditions', name: 'Terms and conditions', title: 'Terms and Conditions',
    description: 'The terms for buying from the Vyoma Incense online shop: orders and payment, shipping, returns, using incense safely, liability and governing law.',
    intro: 'By using this site or placing an order, you agree to these terms.',
    sections: [
      ['about', 'About Vyoma', `<p>${seller} is a Texas limited liability company based in Dallas, Texas. “Vyoma,” “we” and “us” mean ${seller}. “You” means anyone who visits this website or places an order.</p>`],
      ['orders', 'Orders and payment', `<p>Prices are in US dollars and don’t include sales tax, which is added at checkout where it applies. You must be at least 18 to order, and the information you give must be accurate.</p>
        <h3>Payment</h3><p>Stripe processes payments. You pay when you place your order.</p>
        <h3>Confirmation and cancellation</h3><p>A confirmation means we’ve received your order, not that we’ve accepted it. We may cancel an order if an item is unavailable, if a price was wrong, or if we suspect fraud. If we cancel, we’ll tell you promptly and refund you in full.</p>`],
      ['shipping', 'Shipping', '<p>Our <a href="/policies/shipping-policy">shipping policy</a> covers rates, delivery times, and lost or damaged parcels. It’s part of these terms.</p>'],
      ['returns', 'Returns and refunds', '<p>Our <a href="/policies/refund-policy">refund policy</a> covers returns and refunds. It’s part of these terms.</p>'],
      ['safety', 'Using incense safely', '<p>Incense burns and produces smoke. Always:</p><ul><li>burn it in a heat-resistant holder, on a non-flammable surface, in a well-ventilated room;</li><li>stay with it while it burns, and put it out fully before you leave or sleep;</li><li>keep it away from children, pets and anything flammable;</li><li>stop using it if it bothers your breathing;</li><li>store it away from moisture and direct sunlight.</li></ul><p>Vyoma isn’t liable for injury or damage caused by improper use.</p>'],
      ['ip', 'Intellectual property', `<p>The Vyoma name, branding, photography, copy and design belong to ${seller}. Please don’t copy or reuse them without our written permission.</p>`],
      ['liability', 'Limitation of liability', '<p>To the extent the law allows, our total liability for any claim is limited to the amount you paid for the product involved. We aren’t liable for indirect, incidental, special or consequential damages.</p>'],
      ['law', 'Governing law', '<p>Texas law governs these terms. Disputes will be resolved by binding arbitration in Dallas County, Texas, under AAA rules. Either party may seek an injunction in any court with jurisdiction, and claims under $10,000 may go to Dallas County small-claims court.</p>'],
      ['changes', 'Changes', '<p>If we change these terms, we’ll post the new version here with a new date. The terms in effect when you order apply to that order.</p>'],
      ['contact', 'Contact', `<p>Questions about these terms? Please ${write}.</p>`],
    ],
  },
  {
    slug: 'accessibility', name: 'Accessibility', title: 'Accessibility Statement',
    description: 'How we make the Vyoma Incense shop usable for everyone, the standard we aim for, and how to get help placing an order or report a barrier.',
    intro: 'We want everyone to be able to shop here.',
    sections: [
      ['standard', 'The standard we aim for', '<p>We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1, Level AA.</p>'],
      ['features', 'What we do', '<ul><li>Pages use headings and landmarks that screen readers can navigate.</li><li>Product images have text descriptions.</li><li>Everything works with a keyboard, and the focused item is clearly outlined.</li><li>Form fields have visible labels.</li><li>Nothing relies on color alone.</li></ul>'],
      ['limits', 'Known limits', '<p>Payment happens on Stripe’s page, which we don’t control.</p>'],
      ['help', 'Get help or report a problem', `<p>If something here is hard to use, or you need help placing an order, ${write}. We aim to reply within 5 business days.</p>`],
    ],
  },
];
