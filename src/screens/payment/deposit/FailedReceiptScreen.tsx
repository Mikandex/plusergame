import Receipt from '@/components/payment/Receipt';
import { axiosClient } from '@/globalApi';
import displayCurrency from '@/utils/displayCurrency';
import getWallet from '@/utils/WalletApi';
import { router, useLocalSearchParams } from 'expo-router';
import moment from 'moment';
import React, { useState } from 'react';
import Toast from 'react-native-toast-message';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] || '' : v || '');

// Shown when the deposit was not confirmed on return from checkout. Most of these are
// transfers that clear a little later (the server re-checks pending deposits with Nomba
// every few minutes), so it reads as "pending" unless Nomba said it failed.
export default function FailedReceiptScreen() {
  const p = useLocalSearchParams<{ reference?: string; transaction_reference?: string; amount?: string; payment_status?: string }>();
  const reference = one(p.reference);
  const txRef = one(p.transaction_reference);
  const amount = one(p.amount);
  const raw = one(p.payment_status).toLowerCase();
  const failed = /fail|cancel|declin|error|reject/.test(raw);
  const [checking, setChecking] = useState(false);
  const shown = amount ? displayCurrency(Number(amount)) : '—';

  const checkAgain = async () => {
    setChecking(true);
    try {
      const list = await axiosClient.get('/transactions/?limit=20&page=1');
      const txs: any[] = list.data?.transactions || [];
      const match = txs.find((t) => (reference && t.reference === reference) || (txRef && t.transaction_reference === txRef));
      const status = String(match?.payment_status || '').toLowerCase();
      if (status === 'successful') {
        void getWallet(true);
        router.replace({
          pathname: '/(protected)/(routes)/SuccessfulDepositReceipt',
          params: { reference, transaction_reference: txRef, amount: String(match?.amount ?? amount), paid_at: String(match?.paid_at || '') },
        });
        return;
      }
      Toast.show({
        type: 'info',
        text1: status === 'failed' ? 'Nomba marked this payment as failed' : 'Not confirmed yet',
        text2: status === 'failed' ? 'Start a new deposit if you still want to add money.' : 'We keep checking. Your wallet updates by itself once it clears.',
      });
    } catch {
      Toast.show({ type: 'error', text1: 'Could not check right now. Please try again.' });
    } finally {
      setChecking(false);
    }
  };

  return (
    <Receipt
      status={failed ? 'failed' : 'pending'}
      title={failed ? 'Deposit not completed' : 'Waiting for confirmation'}
      amount={shown}
      message={
        failed
          ? 'The payment did not go through. If money left your account, contact support with the reference below.'
          : "If you've paid, your wallet updates automatically once Nomba confirms it. Please don't pay again for this deposit."
      }
      rows={[
        { label: 'Type', value: 'Wallet deposit' },
        { label: 'Status', value: failed ? 'Failed' : 'Pending' },
        { label: 'Reference', value: txRef || reference, copyable: true },
        { label: 'Date', value: moment().format('D MMM YYYY, h:mm A') },
      ]}
      primary={failed ? { title: 'Try again', onPress: () => router.replace('/(tabs)/home/Deposit' as never) } : { title: 'Check again', onPress: checkAgain, loading: checking }}
      secondary={{ title: 'Back to home', onPress: () => router.replace('/(tabs)/home') }}
    />
  );
}
