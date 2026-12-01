import AuthField, { type AuthFieldRef } from '@/components/auth/AuthField';
import AuthScreen, { AuthButton, AuthFooterLink, fieldErrors } from '@/components/auth/AuthScreen';
import CountDown from '@/components/CountDown';
import { authOtpTheme, OTP_LENGTH } from '@/constants/otp';
import { axiosClient } from '@/globalApi';
import { useAuthStore } from '@/store/AuthStore';
import { useLoaderStore } from '@/store/loaderStore';
import { useProfileStore } from '@/store/ProfileStore';
import { getApiErrorMessage, isUnverifiedAccountMessage } from '@/utils/apiErrorMessage';
import { identifierSchema, identifierToPayload, type IdentifierPayload, IDENTIFIER_LABEL, IDENTIFIER_PLACEHOLDER, PHONE_LOGIN_ENABLED } from '@/utils/identifier';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { OtpInput } from 'react-native-otp-entry';
import Toast from 'react-native-toast-message';
import z from 'zod';

const loginSchema = z
.object({
  identifier: identifierSchema,
  password: z.string().min(1, 'Enter your password'),
});

export default function LogIn() {

  // const [form, setForm] = useState({
  //   phoneNumber: '',
  //   pin: ''
  // });

  const [form, setForm] = useState({
    identifier: '',
    password: ''
  })
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const passwordRef = useRef<AuthFieldRef>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationTarget, setVerificationTarget] = useState<IdentifierPayload | null>(null);
  const [otp, setOtp] = useState('');
  const [resend, setResend] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [otpKey, setOtpKey] = useState(0);
  const { isLoading, setLoading } = useLoaderStore()
    const login = useAuthStore((state) => state.login);
  const setProfile = useProfileStore((state) => state.setProfile);


  const openVerification = (target: IdentifierPayload, message?: string) => {
    setVerificationTarget(target);
    setNeedsVerification(true);
    setOtp('');
    setResend(false);
    setOtpKey((key) => key + 1);

    if (message) {
      Toast.show({
        type: 'info',
        text1: message,
      });
    }
  };

  const handleVerifyOtp = async () => {
    if (isLoading || !verificationTarget) return;

    if (!otp) {
      return Toast.show({
        type: 'info',
        text1: "OTP field can't be empty",
        text2: 'Please check your inputs.',
      });
    }

    if (otp.length < OTP_LENGTH) {
      return Toast.show({
        type: 'info',
        text1: `OTP needs ${OTP_LENGTH} numbers`,
        text2: 'Please check your inputs.',
      });
    }

    try {
      setLoading(true);

      const result = await axiosClient.post("/auth/verify-account", {
        ...verificationTarget,
        verification_code: otp,
      });

      const user = {
        phoneNumber: result.data.user.phoneNumber || "",
        countryOfResidence: result.data.user.countryOfResidence || "",
        email: result.data.user.email || "",
        fullName: result.data.user.fullName || "",
        profilePicture: "",
        kycVerified: false,
        gender: "",
        dateOfBirth: "",
        isEmailVerified: false,
      };

      await SecureStore.setItemAsync("accessToken", result.data.user.accessToken);
      await SecureStore.setItemAsync("refreshToken", result.data.user.refreshToken);
      await AsyncStorage.setItem("userProfile", JSON.stringify(user));

      login(result.data.user.accessToken);
      setProfile(user);
      setNeedsVerification(false);
      setForm({ identifier: '', password: '' });
      router.push('/(tabs)/home');
    } catch (error: unknown) {
      Toast.show({
        type: 'error',
        text1: getApiErrorMessage(error),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!verificationTarget) return;
    setResendLoading(true);

    try {
      const result = await axiosClient.post("/auth/resend-otp", verificationTarget);

      Toast.show({
        type: 'success',
        text1: result.data.message || 'OTP sent successfully.',
      });
      setResend(false);
      setOtpKey((key) => key + 1);
    } catch (error: unknown) {
      Toast.show({
        type: 'error',
        text1: getApiErrorMessage(error, 'Failed to resend OTP.'),
      });
    } finally {
      setResendLoading(false);
    }
  };

  const handleContinue  = async () => {
    
    const result = loginSchema.safeParse(form);
    

    if (!result.success) {
      setErrors(fieldErrors(result.error.issues));
      return;
    }
    setErrors({});

    const target = identifierToPayload(form.identifier);
    const payload = { ...target, password: form.password }

    try {

      setLoading(true)

      const result = await axiosClient.post("/auth/login", payload)

      console.log(result.data)

      const user = {
        phoneNumber: result.data.user.phoneNumber || "",
        countryOfResidence: result.data.user.countryOfResidence || "",
        email: result.data.user.email || "",
        fullName:  result.data.user.fullName || "",
        profilePicture: result.data.user.profilePicture || "",
        kycVerified: false,
        gender: result.data.user.gender || "",
        dateOfBirth: result.data.user.dateOfBirth || "",
        isEmailVerified: result.data.user.isEmailVerified ?? false
      }
      const userData = JSON.stringify(user);
      await SecureStore.setItemAsync("accessToken", result.data.user.accessToken);
      await SecureStore.setItemAsync("refreshToken", result.data.user.refreshToken);
      await AsyncStorage.setItem("userProfile", userData);

      login(result.data.user.accessToken);
      setProfile(user)

      router.push('/(tabs)/home');

      setForm({
        identifier: '',
        password: ''
      })

    } catch (error: unknown) {
      const message = getApiErrorMessage(error);

      if (isUnverifiedAccountMessage(message)) {
        openVerification(target, message);
      } else {
        Toast.show({
          type: 'error',
          text1: message,
        });
      }

    } finally {
      setLoading(false)
    } 
  }

  const setField = (field: 'identifier' | 'password') => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Log in to keep playing and check your winnings."
      footer={<AuthFooterLink question="New to Pluser Games?" action="Create an account" onPress={() => router.replace('/(onboarding)/Register')} />}
    >
      <AuthField
        label={IDENTIFIER_LABEL}
        icon={PHONE_LOGIN_ENABLED ? "person-outline" : "mail-outline"}
        placeholder={IDENTIFIER_PLACEHOLDER}
        value={form.identifier}
        onChangeText={setField('identifier')}
        error={errors.identifier}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />

      <AuthField
        ref={passwordRef}
        containerClassName="mt-4"
        label="Password"
        icon="lock-closed-outline"
        placeholder="Your password"
        secure
        value={form.password}
        onChangeText={setField('password')}
        error={errors.password}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={handleContinue}
      />

      <Pressable onPress={() => router.push('/(onboarding)/ForgotPassword')} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: 12 }}>
        <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#D4AF37' }}>Forgot password?</Text>
      </Pressable>

      {needsVerification ? (
        <View style={{ marginTop: 20, padding: 14, borderRadius: 16, backgroundColor: '#161A21', borderWidth: 1, borderColor: '#2A303B' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#D4AF37" />
            <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 16, color: '#fff' }}>Verify your account</Text>
          </View>
          <Text style={{ marginTop: 6, fontFamily: 'Montserrat-Regular', fontSize: 13.5, lineHeight: 20, color: '#9CA3AF' }}>
            Enter the 6-digit code sent to your {verificationTarget && 'email' in verificationTarget ? 'email' : 'phone'}.
          </Text>
          <View style={{ marginTop: 14 }}>
            <OtpInput key={otpKey} numberOfDigits={OTP_LENGTH} onTextChange={setOtp} theme={authOtpTheme} />
          </View>
          <View style={{ marginVertical: 14, alignItems: 'center' }}>
            {resendLoading ? (
              <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 14, color: '#9CA3AF' }}>Sending a new code…</Text>
            ) : !resend ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 14, color: '#9CA3AF' }}>Resend code in</Text>
                <CountDown initialSeconds={90} onFinish={() => setResend(true)} />
              </View>
            ) : (
              <Pressable onPress={handleResendOtp} hitSlop={8}>
                <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 14, color: '#D4AF37' }}>Resend code</Text>
              </Pressable>
            )}
          </View>
          <AuthButton title="Verify account" onPress={handleVerifyOtp} loading={isLoading} />
        </View>
      ) : null}

      {!needsVerification ? (
        <View style={{ marginTop: 24 }}>
          <AuthButton title="Log in" onPress={handleContinue} loading={isLoading} />
        </View>
      ) : null}

      {!needsVerification && identifierSchema.safeParse(form.identifier).success ? (
        <Pressable onPress={() => openVerification(identifierToPayload(form.identifier))} hitSlop={8} style={{ marginTop: 16, alignSelf: 'center' }}>
          <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 13.5, color: '#9CA3AF' }}>
            Have a verification code? <Text style={{ fontFamily: 'Montserrat-Bold', color: '#D4AF37' }}>Enter it</Text>
          </Text>
        </Pressable>
      ) : null}
    </AuthScreen>
  );
}
