import test from 'node:test';
import assert from 'node:assert/strict';
import {createCheckoutHandler, createWebhookHandler} from '../lib/stripe.js';

const requestId = 'f430cd66-8f75-4c4d-b02a-2c309ea5b682';
const checkoutRequest = (body = {requestId}, headers = {}) => new Request('https://www.vivco.co/api/checkout', {
  method: 'POST',
  headers: {origin: 'https://www.vivco.co', 'content-type': 'application/json', ...headers},
  body: JSON.stringify(body),
});

test('creates a fixed-price hosted Checkout Session with tax and idempotency', async () => {
  let params;
  let options;
  const stripe = {checkout: {sessions: {create: async (nextParams, nextOptions) => {
    params = nextParams;
    options = nextOptions;
    return {url: 'https://checkout.stripe.com/test'};
  }}}};
  const handler = createCheckoutHandler({stripe, priceId: 'price_test'});
  const response = await handler(checkoutRequest());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).url, 'https://checkout.stripe.com/test');
  assert.deepEqual(params.line_items, [{price: 'price_test', quantity: 1}]);
  assert.equal(params.mode, 'payment');
  assert.equal(params.ui_mode, 'hosted');
  assert.equal(params.origin_context, 'web');
  assert.equal(params.integration_identifier, 'hosted_web_0001');
  assert.deepEqual(params.automatic_tax, {enabled: true});
  assert.equal(params.success_url, 'https://www.vivco.co/payment-success.html');
  assert.equal(options.idempotencyKey, requestId);
});

test('rejects cross-site, malformed and unconfigured checkout requests', async () => {
  const stripe = {checkout: {sessions: {create: async () => ({url: 'https://checkout.stripe.com/test'})}}};
  const handler = createCheckoutHandler({stripe, priceId: 'price_test'});
  assert.equal((await handler(checkoutRequest({requestId}, {origin: 'https://evil.example'}))).status, 403);
  assert.equal((await handler(checkoutRequest({requestId: 'bad'}))).status, 400);
  assert.equal((await createCheckoutHandler()(checkoutRequest())).status, 503);
});

test('verifies webhook signatures and dispatches only tracked events', async () => {
  const received = [];
  const stripe = {webhooks: {constructEventAsync: async (payload, signature, secret) => {
    assert.equal(payload, '{"test":true}');
    assert.equal(signature, 'valid');
    assert.equal(secret, 'whsec_test');
    return {id: 'evt_test', type: 'checkout.session.completed'};
  }}};
  const handler = createWebhookHandler({stripe, webhookSecret: 'whsec_test', onEvent: event => received.push(event.id)});
  const response = await handler(new Request('https://www.vivco.co/api/stripe-webhook', {
    method: 'POST', headers: {'stripe-signature': 'valid'}, body: '{"test":true}',
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(received, ['evt_test']);
  const invalid = await handler(new Request('https://www.vivco.co/api/stripe-webhook', {method: 'POST', body: '{}'}));
  assert.equal(invalid.status, 400);
});
