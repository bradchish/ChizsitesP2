// Creates a Stripe Checkout Session for a single amount. No npm packages needed (uses built-in fetch).
// Needs ONE environment variable in Netlify: STRIPE_SECRET_KEY  (starts with sk_test_ or sk_live_)

const MIN_AUD = 5;      // smallest payment allowed (dollars)
const MAX_AUD = 10000;  // largest payment allowed (dollars)

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const key = process.env.STRIPE_SECRET_KEY || '';
  if (!key) return json(500, { error: 'Payments are not set up yet (missing STRIPE_SECRET_KEY)' });
  if (key.startsWith('pk_')) return json(500, { error: 'The Stripe key is a publishable key (pk_). Use the secret key (sk_)' });
  if (!/^(sk|rk)_(test|live)_/.test(key)) return json(500, { error: 'The Stripe key looks wrong. It should start with sk_test_ or sk_live_' });

  let b;
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return json(400, { error: 'Bad request' }); }

  const name = String(b.name || '').trim().slice(0, 100);
  const email = String(b.email || '').trim().slice(0, 200);
  const reference = String(b.reference || '').trim().slice(0, 100);
  const amount = Number(b.amount);

  if (!name || !reference) return json(400, { error: 'Please fill in your name and what you are paying for' });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'Please enter a valid email address' });
  if (!Number.isFinite(amount) || amount < MIN_AUD || amount > MAX_AUD) return json(400, { error: `Amount must be between A$${MIN_AUD} and A$${MAX_AUD}` });
  const cents = Math.round(amount * 100);

  const site = (process.env.SITE_URL || process.env.URL || 'https://chizsites.com').replace(/\/$/, '');
  const p = new URLSearchParams();
  p.append('mode', 'payment');
  p.append('customer_email', email);
  p.append('line_items[0][quantity]', '1');
  p.append('line_items[0][price_data][currency]', 'aud');
  p.append('line_items[0][price_data][unit_amount]', String(cents));
  p.append('line_items[0][price_data][product_data][name]', 'chizsites payment');
  p.append('line_items[0][price_data][product_data][description]', reference);
  p.append('metadata[customer_name]', name);
  p.append('metadata[reference]', reference);
  p.append('payment_intent_data[description]', `chizsites: ${reference} (${name})`);
  p.append('success_url', `${site}/pay.html?status=success`);
  p.append('cancel_url', `${site}/pay.html?status=cancelled`);

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: p.toString(),
    });
    const data = await res.json();
    if (!res.ok) { console.error('Stripe error', data && data.error); return json(502, { error: 'Stripe could not start checkout' }); }
    return json(200, { url: data.url });
  } catch (e) {
    console.error(e);
    return json(502, { error: 'Could not reach Stripe' });
  }
};
