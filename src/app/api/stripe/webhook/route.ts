import Stripe from 'stripe';
import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase';

export const runtime = 'nodejs';

function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }

  return new Stripe(secretKey);
}

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('stripe-signature');
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!signature) {
      return NextResponse.json({ error: 'Missing Stripe signature' }, { status: 400 });
    }

    if (!webhookSecret) {
      return NextResponse.json({ error: 'STRIPE_WEBHOOK_SECRET is not configured' }, { status: 500 });
    }

    const stripe = getStripeClient();
    const rawBody = await request.text();
    const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id;

      if (userId) {
        const stripeSessionMarker = `stripe_session:${session.id}`;
        const supabase = createSupabaseServerClient();
        const { data: existing } = await supabase
          .from('transactions')
          .select('id')
          .eq('description', stripeSessionMarker)
          .maybeSingle();

        if (!existing) {
          const amount = Number(session.amount_total || 0) / 100;
          const { error } = await supabase.from('transactions').insert({
            user_id: userId,
            amount,
            type: 'credit',
            reason: session.metadata?.description || 'Stripe payment',
            status: 'completed',
            description: stripeSessionMarker,
          });

          if (error) {
            throw error;
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Webhook handling failed' },
      { status: 500 }
    );
  }
}