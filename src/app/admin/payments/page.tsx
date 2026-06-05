'use client';

import { useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { usePayments, usePlatformSettings } from '@/hooks/useQueries';
import { formatDate, formatCurrency } from '@/utils';
import { toast } from 'sonner';

export default function PaymentsPage() {
  const { data, isLoading } = usePayments({ page: 1, limit: 10 });
  const { data: settings } = usePlatformSettings();
  const transactions = data?.transactions || [];
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState('10');
  const [description, setDescription] = useState('Survey payment');
  const [customerEmail, setCustomerEmail] = useState('');
  const [isCreatingCheckout, setIsCreatingCheckout] = useState(false);

  const currency = (settings?.currency || 'USD').toLowerCase();

  const checkoutHint = useMemo(() => {
    return 'Stripe Checkout uses STRIPE_SECRET_KEY on the server. The saved key in admin settings is the publishable key used for configuration/display.';
  }, []);

  const handleCreateCheckout = async () => {
    if (!userId.trim()) {
      toast.error('Enter a creator user ID first.');
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast.error('Enter a valid amount greater than 0.');
      return;
    }

    setIsCreatingCheckout(true);

    try {
      const response = await fetch('/api/payments/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId.trim(),
          amount: numericAmount,
          description: description.trim(),
          customerEmail: customerEmail.trim(),
          currency,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to create checkout session');
      }

      if (!payload?.url) {
        throw new Error('Stripe did not return a checkout URL');
      }

      window.location.href = payload.url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to create checkout session');
    } finally {
      setIsCreatingCheckout(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Management</h1>
          <p className="text-muted-foreground">Manage transactions, withdrawals, and revenue.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Stripe Checkout</CardTitle>
            <CardDescription>
              Create a live Stripe Checkout session and record the completed payment through the webhook.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Creator User ID</label>
              <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="Paste creator user_id" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount</label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="1" step="0.01" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Customer Email</label>
              <Input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} type="email" placeholder="optional@example.com" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Payment description" />
            </div>
            <div className="md:col-span-2 xl:col-span-4 flex items-center justify-between gap-3 flex-wrap">
              <p className="text-xs text-muted-foreground">{checkoutHint}</p>
              <Button onClick={handleCreateCheckout} disabled={isCreatingCheckout}>
                {isCreatingCheckout ? 'Creating Checkout...' : 'Start Stripe Checkout'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency(data?.totalRevenue || 0, settings?.currency)}</p>
              <p className="text-xs text-muted-foreground">{data?.transactions.length ?? 0} transactions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Pending Withdrawals</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency(data?.pendingWithdrawalsAmount || 0, settings?.currency)}</p>
              <p className="text-xs text-muted-foreground">{data?.pendingWithdrawalsCount ?? 0} pending requests</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Platform Fees</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatCurrency((data?.totalRevenue || 0) * (settings?.platform_fee || 10) / 100, settings?.currency)}</p>
              <p className="text-xs text-muted-foreground">{settings?.platform_fee || 10}% of total completed revenue</p>
            </CardContent>
          </Card>
        </div>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-48">
                <div className="animate-spin">
                  <div className="h-8 w-8 rounded-full border-4 border-muted border-t-orange-500" />
                </div>
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">No payments or transactions have been recorded yet.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell>{(tx as any).creator_name || tx.user_id}</TableCell>
                      <TableCell>{formatCurrency(tx.amount, settings?.currency)}</TableCell>
                      <TableCell>
                        <Badge variant={tx.type === 'credit' ? 'default' : 'outline'}>
                          {tx.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={tx.status === 'completed' ? 'default' : 'outline'}>
                          {tx.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(tx.created_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
