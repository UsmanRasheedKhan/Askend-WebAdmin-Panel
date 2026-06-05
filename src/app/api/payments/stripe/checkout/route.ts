import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }

  return new Stripe(secretKey);
}

function getBaseUrl(request: NextRequest) {
  return process.env.NEXT_PUBLIC_APP_URL || request.headers.get('origin') || 'http://localhost:3000';
}

function normalizeStripeCurrency(currency: string) {
  const supportedCurrencies = new Set([
    'usd',
    'eur',
    'gbp',
    'aed',
    'aud',
    'cad',
    'sgd',
    'hkd',
    'jpy',
    'inr',
    'sar',
  ]);

  return supportedCurrencies.has(currency) ? currency : 'usd';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const amount = Number(body.amount);
    const userId = String(body.userId || '').trim();
    const description = String(body.description || 'Stripe payment').trim();
    const customerEmail = String(body.customerEmail || '').trim();
    const requestedCurrency = String(body.currency || 'usd').trim().toLowerCase();
    const currency = normalizeStripeCurrency(requestedCurrency);

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: 'amount must be greater than 0' }, { status: 400 });
    }

    const stripe = getStripeClient();
    const baseUrl = getBaseUrl(request);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: customerEmail || undefined,
      line_items: [
        {
          price_data: {
            currency,
            product_data: {
              name: description,
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${baseUrl}/admin/payments?stripe=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/admin/payments?stripe=cancel`,
      metadata: {
        user_id: userId,
        description,
        amount: String(amount),
        requested_currency: requestedCurrency,
        currency,
      },
    });

    return NextResponse.json({ url: session.url, id: session.id });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to create Stripe checkout session' },
      { status: 500 }
    );
  }
}