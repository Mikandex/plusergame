import Receipt from '@/components/payment/Receipt';
import displayCurrency from '@/utils/displayCurrency';
import { router, useLocalSearchParams } from 'expo-router';
import moment from 'moment';
import React from 'react';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] || '' : v || '');

export default function SuccessfulReceiptScreen() {
  const p = useLocalSearchParams<{ reference?: string; transaction_reference?: string; amount?: string; paid_at?: string }>();
  const amount = one(p.amount);
  const ref = one(p.transaction_reference) || one(p.reference);
  const paidAt = one(p.paid_at);
  const date = paidAt && !paidAt.startsWith('0001') ? moment(paidAt).format('D MMM YYYY, h:mm A') : moment().format('D MMM YYYY, h:mm A');
  const shown = amount ? displayCurrency(Number(amount)) : '—';

  return (
    <Receipt
      status="success"
      title="Deposit successful"
      amount={shown}
      message="Your wallet has been credited. Good luck!"
      rows={[
        { label: 'Type', value: 'Wallet deposit' },
        { label: 'Paid with', value: 'Nomba' },
        { label: 'Reference', value: ref, copyable: true },
        { label: 'Date', value: date },
      ]}
      shareText={`Pluser Games deposit\nAmount: ${shown}\nReference: ${ref || '—'}\nDate: ${date}`}
      primary={{ title: 'Start playing', onPress: () => router.replace('/(tabs)/home') }}
      secondary={{ title: 'View transactions', onPress: () => router.replace('/(tabs)/Transactions' as never) }}
    />
  );
}
