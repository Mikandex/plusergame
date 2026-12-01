import AuthField from '@/components/auth/AuthField';
import AuthScreen, { AuthButton, AuthFooterLink } from '@/components/auth/AuthScreen';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import { identifierSchema, identifierToPayload, IDENTIFIER_LABEL, IDENTIFIER_PLACEHOLDER, PHONE_LOGIN_ENABLED } from '@/utils/identifier';
import ChannelPicker, { DEFAULT_CHANNEL, type OtpChannel } from '@/components/auth/ChannelPicker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';

export default function ForgotPassword() {
  const { isLoading, setLoading } = useLoaderStore();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [channel, setChannel] = useState<OtpChannel>(DEFAULT_CHANNEL);

  const handleContinue = async () => {
    if (isLoading) return;
    const result = identifierSchema.safeParse(identifier);
    if (!result.success) {
      setError(result.error.issues[0]?.message);
      return;
    }
    setError(undefined);

    const payload = identifierToPayload(identifier);
    try {
      setLoading(true);
      await axiosClient.post('/auth/forgot-password', { ...payload, channel });
      router.push({ pathname: '/(onboarding)/ResetPasswordOTP', params: { target: JSON.stringify(payload), channel } });
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Forgot your password?"
      subtitle={
        PHONE_LOGIN_ENABLED
          ? "Enter the phone number or email on your account, choose how to get your code, and we'll send you a 6-digit code to reset it."
          : "Enter the email on your account and we'll send you a 6-digit code to reset it."
      }
      footer={<AuthFooterLink question="Remembered it?" action="Back to log in" onPress={() => router.replace('/(onboarding)/LogIn')} />}
    >
      <AuthField
        label={IDENTIFIER_LABEL}
        icon={PHONE_LOGIN_ENABLED ? "person-outline" : "mail-outline"}
        placeholder={IDENTIFIER_PLACEHOLDER}
        value={identifier}
        onChangeText={(v) => {
          setIdentifier(v);
          if (error) setError(undefined);
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="send"
        onSubmitEditing={handleContinue}
        autoFocus
      />
      <View style={{ marginTop: 20 }}>
        <ChannelPicker value={channel} onChange={setChannel} label="Send the code by" />
      </View>
      <View style={{ marginTop: 24 }}>
        <AuthButton title="Send reset code" onPress={handleContinue} loading={isLoading} />
      </View>
    </AuthScreen>
  );
}
