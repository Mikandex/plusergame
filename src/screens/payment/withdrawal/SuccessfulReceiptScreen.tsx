import Receipt, { type ReceiptStatus } from '@/components/payment/Receipt';
import displayCurrency from '@/utils/displayCurrency';
import { router, useLocalSearchParams } from 'expo-router';
import moment from 'moment';
import React, { useMemo } from 'react';

type Info = {
  amount?: string | number;
  status?: string;
  reference?: string;
  transaction_reference?: string;
  bank_name?: string;
  account_name?: string;
  account_number?: string;
};

export default function SuccessfulReceiptScreen() {
  const { info } = useLocalSearchParams<{ info?: string }>();
  const data = useMemo<Info>(() => {
    try {
      return info ? JSON.parse(info) : {};
    } catch {
      return {};
    }
  }, [info]);

  const s = String(data.status || '').toLowerCase();
  const status: ReceiptStatus = s === 'successful' ? 'success' : /fail|reject|revers/.test(s) ? 'failed' : 'pending';
  const shown = displayCurrency(Number(data.amount || 0));
  const masked = data.account_number ? `••••${String(data.account_number).slice(-4)}` : '';
  const ref = data.transaction_reference || data.reference || '';
  const date = moment().format('D MMM YYYY, h:mm A');

  const copy = {
    success: { title: 'Withdrawal sent', message: 'The money is on its way to your bank account.' },
    pending: { title: 'Withdrawal in progress', message: "We've received your request. You can follow its status in Transactions." },
    failed: { title: 'Withdrawal failed', message: 'This withdrawal did not go through. Check Transactions, or contact support with the reference below.' },
  }[status];

  return (
    <Receipt
      status={status}
      title={copy.title}
      amount={shown}
      message={copy.message}
      rows={[
        { label: 'To', value: data.account_name || '' },
        { label: 'Bank', value: [data.bank_name, masked].filter(Boolean).join(' · ') },
        { label: 'Reference', value: ref, copyable: true },
        { label: 'Date', value: date },
      ]}
      shareText={`Pluser Games withdrawal\nAmount: ${shown}\nTo: ${data.account_name || '—'} (${data.bank_name || '—'} ${masked})\nReference: ${ref || '—'}\nDate: ${date}`}
      primary={{ title: 'Back to home', onPress: () => router.replace('/(tabs)/home') }}
      secondary={{ title: 'View transactions', onPress: () => router.replace('/(tabs)/Transactions' as never) }}
    />
  );
}
