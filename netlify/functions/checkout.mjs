import { checkout } from '../checkout.mjs';

export default request => checkout(request, { key: process.env.STRIPE_SECRET_KEY });
export const config = { path: '/api/checkout' };
