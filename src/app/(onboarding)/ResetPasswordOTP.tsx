import AuthScreen, { AuthButton, AuthFooterLink } from '@/components/auth/AuthScreen';
import CodeEntry, { maskDestination } from '@/components/auth/CodeEntry';
import { OTP_LENGTH } from '@/constants/otp';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import type { IdentifierPayload } from '@/utils/identifier';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Toast from 'react-native-toast-message';

export default function ResetPasswordOTP() {
  const { isLoading, setLoading } = useLoaderStore();

  // { email } or { phone_number }, passed from the Forgot Password screen
  const { target } = useLocalSearchParams<{ target?: string }>();
  const resetTarget = useMemo<IdentifierPayload | null>(() => {
    try {
      return target ? JSON.parse(target) : null;
    } catch {
      return null;
    }
  }, [target]);
  const isEmail = Boolean(resetTarget && 'email' in resetTarget);
  const destination = resetTarget ? ('email' in resetTarget ? resetTarget.email : resetTarget.phone_number) : '';

  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | undefined>();

  const verify = async (code = otp) => {
    if (isLoading) return;
    if (!resetTarget) {
      Toast.show({ type: 'error', text1: 'Start again from Forgot Password.' });
      return;
    }
    if (code.length < OTP_LENGTH) {
      setError(`Enter all ${OTP_LENGTH} digits`);
      return;
    }
    setError(undefined);

    try {
      setLoading(true);
      const result = await axiosClient.post('/auth/verify-reset-password-otp', { ...resetTarget, verification_code: code });
      router.replace({ pathname: '/(onboarding)/NewResetPassword', params: { token: result.data.reset_token } });
    } catch (err: unknown) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (!resetTarget) return false;
    try {
      const result = await axiosClient.post('/auth/forgot-password', resetTarget);
      Toast.show({ type: 'success', text1: result.data?.message || 'A new code is on its way.' });
      return true;
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err, 'Could not send a new code.') });
      return false;
    }
  };

  return (
    <AuthScreen
      title={isEmail ? 'Check your email' : 'Check your messages'}
      subtitle="Enter the code to set a new password."
      footer={<AuthFooterLink question={isEmail ? 'Wrong email?' : 'Wrong number?'} action="Change it" onPress={() => router.back()} />}
    >
      <CodeEntry
        sentTo={maskDestination(destination) || undefined}
        onChange={(code) => {
          setOtp(code);
          if (error) setError(undefined);
        }}
        onComplete={(code) => verify(code)}
        onResend={resend}
      />
      {error ? (
        <Text style={{ marginTop: 12, textAlign: 'center', fontFamily: 'Montserrat-Medium', fontSize: 13, color: '#F87171' }}>{error}</Text>
      ) : null}
      <View style={{ marginTop: 20 }}>
        <AuthButton title="Continue" onPress={() => verify()} loading={isLoading} />
      </View>
    </AuthScreen>
  );
}
