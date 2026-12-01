import AuthField from '@/components/auth/AuthField';
import { AuthButton } from '@/components/auth/AuthScreen';
import { AmountInput, MoneyScreen, NoteRow, SectionLabel, WalletStrip } from '@/components/payment/MoneyUI';
import NgnBankModal from '@/components/select-modals/NgnBankModal';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import useWalletStore from '@/store/WalletStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import displayCurrency from '@/utils/displayCurrency';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const MIN_WITHDRAWAL = 100;
const QUICK_AMOUNTS = [1000, 2000, 5000, 10000, 20000];

type Bank = { code: string; name: string };
type Errors = Partial<Record<'amount' | 'bank' | 'account', string>>;

// Withdrawals are paid to a Nigerian bank account; the API does not support airtime or
// data payouts, so those options are not offered.
export default function WithdrawalScreen() {
  const insets = useSafeAreaInsets();
  const { isLoading, setLoading } = useLoaderStore();
  const balance = Number(useWalletStore((s) => s.wallet?.total) ?? 0);

  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState<Bank | null>(null);
  const [showBanks, setShowBanks] = useState(false);
  const [accountNumber, setAccountNumber] = useState('');
  const [account, setAccount] = useState<{ name: string; number: string } | null>(null);
  const [lookup, setLookup] = useState<'idle' | 'checking' | 'failed'>('idle');
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);

  const value = Number(amount || 0);

  // Look the account name up once a bank is chosen and all 10 digits are in.
  useEffect(() => {
    setAccount(null);
    if (!bank || accountNumber.length !== 10) {
      setLookup('idle');
      return;
    }
    let alive = true;
    setLookup('checking');
    axiosClient
      .post('/withdrawal/account-details', { account_number: accountNumber, bank_code: bank.code })
      .then((res) => {
        if (!alive) return;
        const name = res.data?.accountName || '';
        if (name) {
          setAccount({ name, number: res.data?.accountNumber || accountNumber });
          setLookup('idle');
        } else {
          setLookup('failed');
        }
      })
      .catch(() => alive && setLookup('failed'));
    return () => {
      alive = false;
    };
  }, [bank, accountNumber]);

  const validate = (): boolean => {
    const next: Errors = {};
    if (!value) next.amount = 'Enter how much you want to withdraw';
    else if (value < MIN_WITHDRAWAL) next.amount = `The minimum withdrawal is ${displayCurrency(MIN_WITHDRAWAL)}`;
    else if (value > balance) next.amount = `That's more than your balance of ${displayCurrency(balance)}`;
    if (!bank) next.bank = 'Choose your bank';
    if (accountNumber.length !== 10) next.account = 'Enter your 10-digit account number';
    else if (!account) next.account = lookup === 'checking' ? 'Still checking this account…' : 'We could not verify this account';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const withdraw = async () => {
    if (isLoading || !account || !bank) return;
    setConfirming(false);
    setLoading(true);
    try {
      const res = await axiosClient.post('/withdrawal/initiate', {
        account_name: account.name,
        account_number: account.number,
        amount: value,
        bank_code: bank.code,
        currency: 'NGN',
      });
      const info = res.data;
      router.replace({
        pathname: '/(protected)/(routes)/SuccessfulWithdrawalReceipt',
        params: {
          info: JSON.stringify({
            amount: info?.amount ?? value,
            status: info?.status,
            message: info?.message,
            reference: info?.reference,
            transaction_reference: info?.transaction_reference,
            bank_name: bank.name,
            account_name: account.name,
            account_number: account.number,
          }),
        },
      });
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err, 'Could not send your withdrawal. Please try again.') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <MoneyScreen
      title="Withdraw"
      subtitle="Send your winnings to your bank account."
      action={
        <AuthButton
          title={value >= MIN_WITHDRAWAL ? `Withdraw ${displayCurrency(value)}` : 'Continue'}
          onPress={() => validate() && setConfirming(true)}
          loading={isLoading}
        />
      }
    >
      <WalletStrip />

      <SectionLabel>Amount</SectionLabel>
      <AmountInput
        value={amount}
        onChange={(v) => {
          setAmount(v);
          if (errors.amount) setErrors((e) => ({ ...e, amount: undefined }));
        }}
        quick={QUICK_AMOUNTS.filter((q) => q <= Math.max(balance, MIN_WITHDRAWAL))}
        error={errors.amount}
        hint={`Minimum ${displayCurrency(MIN_WITHDRAWAL)}`}
      />

      <SectionLabel>Send to</SectionLabel>
      <NgnBankModal
        placeholder="Choose your bank"
        selectedValue={bank?.name ?? ''}
        header="Select bank"
        title="Bank"
        showModal={showBanks}
        close={() => setShowBanks(false)}
        handlePress={(b: Bank) => {
          setBank({ code: b.code, name: b.name });
          setShowBanks(false);
          if (errors.bank) setErrors((e) => ({ ...e, bank: undefined }));
        }}
        handleShowModal={() => setShowBanks(true)}
      />
      {errors.bank ? (
        <Text style={{ marginTop: 6, fontFamily: 'Montserrat-Medium', fontSize: 12.5, color: '#F87171' }}>{errors.bank}</Text>
      ) : null}

      <AuthField
        containerClassName="mt-4"
        label="Account number"
        icon="keypad-outline"
        placeholder="10-digit account number"
        value={accountNumber}
        onChangeText={(t) => {
          setAccountNumber(t.replace(/[^0-9]/g, '').slice(0, 10));
          if (errors.account) setErrors((e) => ({ ...e, account: undefined }));
        }}
        keyboardType="number-pad"
        maxLength={10}
        error={errors.account}
      />

      {lookup === 'checking' ? (
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ActivityIndicator size="small" color="#D4AF37" />
          <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 13.5, color: '#9CA3AF' }}>Checking account…</Text>
        </View>
      ) : account ? (
        <View
          style={{
            marginTop: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            padding: 12,
            borderRadius: 14,
            backgroundColor: 'rgba(34,197,94,0.1)',
            borderWidth: 1,
            borderColor: 'rgba(34,197,94,0.35)',
          }}
        >
          <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
          <Text style={{ flex: 1, fontFamily: 'Montserrat-Bold', fontSize: 14.5, color: '#86EFAC', textTransform: 'uppercase' }} numberOfLines={2}>
            {account.name}
          </Text>
        </View>
      ) : lookup === 'failed' ? (
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="close-circle" size={18} color="#F87171" />
          <Text style={{ flex: 1, fontFamily: 'Montserrat-Medium', fontSize: 13, color: '#F87171' }}>
            We couldn&apos;t find this account. Check the bank and number.
          </Text>
        </View>
      ) : null}

      <NoteRow icon="time-outline">Check the name above before you confirm. You can follow every withdrawal in Transactions.</NoteRow>

      <Modal visible={confirming} transparent animationType="slide" onRequestClose={() => setConfirming(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setConfirming(false)} />
        <View
          style={{
            backgroundColor: '#1B1F27',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 20,
            paddingBottom: insets.bottom + 20,
            borderTopWidth: 1,
            borderColor: '#2A303B',
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A414E', marginBottom: 16 }} />
          <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 20, color: '#fff' }}>Confirm withdrawal</Text>
          <Text style={{ marginTop: 16, fontFamily: 'Montserrat-Bold', fontSize: 34, color: '#D4AF37' }}>{displayCurrency(value)}</Text>
          <View style={{ marginTop: 16, gap: 12 }}>
            {[
              ['To', account?.name ?? ''],
              ['Bank', bank?.name ?? ''],
              ['Account', account?.number ?? accountNumber],
            ].map(([label, text]) => (
              <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 14, color: '#9CA3AF' }}>{label}</Text>
                <Text style={{ flex: 1, textAlign: 'right', fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#fff' }} numberOfLines={2}>
                  {text}
                </Text>
              </View>
            ))}
          </View>
          <View style={{ marginTop: 24 }}>
            <AuthButton title="Confirm and withdraw" onPress={withdraw} loading={isLoading} />
          </View>
          <Pressable onPress={() => setConfirming(false)} hitSlop={8} style={{ marginTop: 14, alignSelf: 'center' }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#9CA3AF' }}>Cancel</Text>
          </Pressable>
        </View>
      </Modal>
    </MoneyScreen>
  );
}
