import {createCheckoutHandler, createStripeClient} from '../lib/stripe.js';

const stripe = createStripeClient(process.env.STRIPE_SECRET_KEY);

export default {
  fetch: createCheckoutHandler({
    stripe,
    priceId: process.env.STRIPE_PILOT_PRICE_ID,
  }),
};
