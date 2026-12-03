import Stripe from 'stripe';

const productionOrigins = new Set(['https://www.vivco.co', 'https://vivco.co']);
const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const json = (status, body) => Response.json(body, {
  status,
  headers: {'Cache-Control': 'no-store'},
});

async function readSmallJson(request) {
  if (Number(request.headers.get('content-length') || 0) > 1024) throw new Error('Too large');
  const text = await request.text();
  if (text.length > 1024) throw new Error('Too large');
  return JSON.parse(text);
}

export function createStripeClient(secretKey) {
  return secretKey ? new Stripe(secretKey) : null;
}

export function createCheckoutHandler({
  stripe,
  priceId,
  siteUrl = 'https://www.vivco.co',
  allowedOrigins = productionOrigins,
} = {}) {
  return async function checkout(request) {
    if (request.method !== 'POST') return json(405, {error: 'Method not allowed'});
    if (!allowedOrigins.has(request.headers.get('origin'))) return json(403, {error: 'Request not allowed'});
    if (request.headers.get('sec-fetch-site') === 'cross-site') return json(403, {error: 'Request not allowed'});
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return json(415, {error: 'JSON required'});
    if (!stripe || !priceId) return json(503, {error: 'Checkout is not configured'});

    let body;
    try {
      body = await readSmallJson(request);
    } catch {
      return json(400, {error: 'Invalid request'});
    }
    if (!body || Object.keys(body).length !== 1 || !uuidPattern.test(body.requestId)) {
      return json(400, {error: 'Invalid request'});
    }

    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        ui_mode: 'hosted',
        origin_context: 'web',
        integration_identifier: 'hosted_web_0001',
        line_items: [{price: priceId, quantity: 1}],
        automatic_tax: {enabled: true},
        billing_address_collection: 'auto',
        customer_creation: 'always',
        success_url: `${siteUrl}/payment-success.html`,
        cancel_url: `${siteUrl}/#pilot`,
        metadata: {vivco_service: 'production_readiness_pilot'},
        payment_intent_data: {
          metadata: {vivco_service: 'production_readiness_pilot'},
        },
      }, {idempotencyKey: body.requestId});

      if (!session?.url) return json(502, {error: 'Checkout could not be started'});
      return json(200, {url: session.url});
    } catch {
      return json(502, {error: 'Checkout could not be started'});
    }
  };
}

export function createWebhookHandler({stripe, webhookSecret, onEvent = () => {}} = {}) {
  return async function webhook(request) {
    if (request.method !== 'POST') return json(405, {error: 'Method not allowed'});
    if (!stripe || !webhookSecret) return json(503, {error: 'Webhook is not configured'});
    if (Number(request.headers.get('content-length') || 0) > 1048576) return json(413, {error: 'Payload too large'});

    const signature = request.headers.get('stripe-signature');
    if (!signature) return json(400, {error: 'Invalid signature'});

    let event;
    try {
      const payload = await request.text();
      if (payload.length > 1048576) return json(413, {error: 'Payload too large'});
      event = await stripe.webhooks.constructEventAsync(payload, signature, webhookSecret);
    } catch {
      return json(400, {error: 'Invalid signature'});
    }

    const handledEvents = new Set([
      'checkout.session.completed',
      'checkout.session.async_payment_succeeded',
      'checkout.session.async_payment_failed',
      'invoice.paid',
      'invoice.payment_failed',
      'credit_note.created',
      'charge.refunded',
    ]);
    if (handledEvents.has(event.type)) await onEvent(event);
    return json(200, {received: true});
  };
}
