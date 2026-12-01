import AuthScreen, { AuthButton, AuthFooterLink } from '@/components/auth/AuthScreen';
import CodeEntry, { maskDestination } from '@/components/auth/CodeEntry';
import { DEFAULT_CHANNEL, SwitchChannelLink, type OtpChannel } from '@/components/auth/ChannelPicker';
import { OTP_LENGTH } from '@/constants/otp';
import { axiosClient } from '@/globalApi';
import { useAuthStore } from '@/store/AuthStore';
import { useLoaderStore } from '@/store/loaderStore';
import { useProfileStore } from '@/store/ProfileStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Toast from 'react-native-toast-message';

export default function RegisterOTP() {
  const login = useAuthStore((state) => state.login);
  const setProfile = useProfileStore((state) => state.setProfile);
  const { isLoading, setLoading } = useLoaderStore();

  // { phone, email } from Create Account. The code is looked up by phone number.
  const { user } = useLocalSearchParams<{ user?: string }>();
  const account = useMemo<{ phone?: string; email?: string; channel?: OtpChannel } | null>(() => {
    try {
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  }, [user]);

  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [channel, setChannel] = useState<OtpChannel>(account?.channel ?? DEFAULT_CHANNEL);
  const [switching, setSwitching] = useState(false);

  const verify = async (code = otp) => {
    if (isLoading) return;
    if (!account?.phone) {
      Toast.show({ type: 'error', text1: 'Please create your account again.' });
      return;
    }
    if (code.length < OTP_LENGTH) {
      setError(`Enter all ${OTP_LENGTH} digits`);
      return;
    }
    setError(undefined);

    try {
      setLoading(true);
      const result = await axiosClient.post('/auth/verify-account', { phone_number: account.phone, verification_code: code });
      const u = result.data.user;
      const profile = {
        phoneNumber: u.phoneNumber || '',
        countryOfResidence: u.countryOfResidence || '',
        email: u.email || '',
        fullName: u.fullName || '',
        profilePicture: '',
        kycVerified: false,
        gender: '',
        dateOfBirth: '',
        isEmailVerified: false,
      };
      await SecureStore.setItemAsync('accessToken', u.accessToken);
      await SecureStore.setItemAsync('refreshToken', u.refreshToken);
      await AsyncStorage.setItem('userProfile', JSON.stringify(profile));
      login(u.accessToken);
      setProfile(profile);
      router.replace('/(tabs)/home');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async (via: OtpChannel = channel) => {
    if (!account?.phone) return false;
    try {
      const result = await axiosClient.post('/auth/resend-otp', { phone_number: account.phone, channel: via });
      Toast.show({ type: 'success', text1: result.data?.message || 'A new code is on its way.' });
      return true;
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err, 'Could not send a new code.') });
      return false;
    }
  };

  return (
    <AuthScreen
      title={channel === 'sms' ? 'Check your phone' : 'Check your email'}
      subtitle="Enter the code to confirm your account and start playing."
      footer={<AuthFooterLink question="Wrong details?" action="Edit account" onPress={() => router.back()} />}
    >
      <CodeEntry
        key={channel}
        sentTo={
          channel === 'sms'
            ? account?.phone ? maskDestination(account.phone) : 'your phone'
            : account?.email ? maskDestination(account.email) : 'your email'
        }
        onChange={(code) => {
          setOtp(code);
          if (error) setError(undefined);
        }}
        onComplete={(code) => verify(code)}
        onResend={() => resend()}
      />
      <SwitchChannelLink
        current={channel}
        busy={switching}
        onSwitch={async (next) => {
          setSwitching(true);
          if (await resend(next)) setChannel(next);
          setSwitching(false);
        }}
      />
      {error ? (
        <Text style={{ marginTop: 12, textAlign: 'center', fontFamily: 'Montserrat-Medium', fontSize: 13, color: '#F87171' }}>{error}</Text>
      ) : null}
      <View style={{ marginTop: 20 }}>
        <AuthButton title="Verify account" onPress={() => verify()} loading={isLoading} />
      </View>
    </AuthScreen>
  );
}
