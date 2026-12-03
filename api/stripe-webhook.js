import {createStripeClient, createWebhookHandler} from '../lib/stripe.js';

const stripe = createStripeClient(process.env.STRIPE_SECRET_KEY);

export default {
  fetch: createWebhookHandler({
    stripe,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    onEvent(event) {
      console.info('stripe_event', {id: event.id, type: event.type});
    },
  }),
};
