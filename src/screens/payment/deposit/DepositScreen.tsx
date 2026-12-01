import { AuthButton } from '@/components/auth/AuthScreen';
import { AmountInput, MethodCard, MoneyScreen, NoteRow, SectionLabel, WalletStrip } from '@/components/payment/MoneyUI';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import displayCurrency from '@/utils/displayCurrency';
import { router } from 'expo-router';
import React, { useState } from 'react';
import Toast from 'react-native-toast-message';

const MIN_DEPOSIT = 100;
const QUICK_AMOUNTS = [500, 1000, 2000, 5000, 10000];

// Deposits go through Nomba checkout (card, bank transfer or USSD). Airtime deposits were
// listed before but never connected, so they are not offered.
export default function DepositScreen() {
  const { isLoading, setLoading } = useLoaderStore();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | undefined>();

  const value = Number(amount || 0);

  const handleContinue = async () => {
    if (isLoading) return;
    if (!value) return setError('Enter how much you want to deposit');
    if (value < MIN_DEPOSIT) return setError(`The minimum deposit is ${displayCurrency(MIN_DEPOSIT)}`);
    setError(undefined);

    try {
      setLoading(true);
      const result = await axiosClient.post('/wallet/fund', { amount: value, payment_method: 'nomba' });
      router.push({
        pathname: '/(protected)/(routes)/DepositPaymentGateway',
        params: {
          paylink: result.data.checkout_link,
          reference: result.data.reference || '',
          transaction_reference: result.data.transaction_reference || '',
          amount: String(value),
        },
      });
      setAmount('');
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err, 'Could not start the payment. Please try again.') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <MoneyScreen
      title="Fund your wallet"
      subtitle="Add money to play. It shows in your wallet as soon as the payment is confirmed."
      action={<AuthButton title={value >= MIN_DEPOSIT ? `Deposit ${displayCurrency(value)}` : 'Continue'} onPress={handleContinue} loading={isLoading} />}
    >
      <WalletStrip />

      <SectionLabel>Amount</SectionLabel>
      <AmountInput
        value={amount}
        onChange={(v) => {
          setAmount(v);
          if (error) setError(undefined);
        }}
        quick={QUICK_AMOUNTS}
        error={error}
        hint={`Minimum ${displayCurrency(MIN_DEPOSIT)}`}
      />

      <SectionLabel>Pay with</SectionLabel>
      <MethodCard icon="card-outline" title="Card or bank transfer" detail="Secure checkout by Nomba" />

      <NoteRow icon="shield-checkmark-outline">
        You&apos;ll finish paying on Nomba&apos;s secure page. If you pay by transfer, your wallet updates within a few minutes. Don&apos;t pay twice for the same deposit.
      </NoteRow>
    </MoneyScreen>
  );
}
