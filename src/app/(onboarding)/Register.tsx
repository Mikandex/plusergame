import AuthField, { type AuthFieldRef } from '@/components/auth/AuthField';
import AuthScreen, { AuthButton, AuthFooterLink, fieldErrors } from '@/components/auth/AuthScreen';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { getApiErrorMessage, getApiErrorStatus } from '@/utils/apiErrorMessage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Toast from 'react-native-toast-message';
import z from 'zod';

const PASSWORD_RULES = [
  { label: '8+ characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number', test: (p: string) => /[0-9]/.test(p) },
  { label: 'Symbol (e.g. ! @ #)', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'Enter your first name'),
    lastName: z.string().trim().min(1, 'Enter your last name'),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^\d+$/, 'Use digits only, e.g. 08012345678')
      .refine((v) => (v.startsWith('0') ? v.length === 11 : v.length === 10), 'Enter an 11-digit number, e.g. 08012345678'),
    email: z.string().trim().email('Enter a valid email address'),
    password: z
      .string()
      .refine((p) => PASSWORD_RULES.every((r) => r.test(p)), 'Password does not meet all the rules below'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    referralCode: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

type Form = z.input<typeof registerSchema>;
type Field = keyof Form;

const EMPTY: Form = { firstName: '', lastName: '', phoneNumber: '', email: '', password: '', confirmPassword: '', referralCode: '' };

function PasswordRules({ password }: { password: string }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        return (
          <View
            key={rule.label}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: ok ? 'rgba(34,197,94,0.12)' : '#161A21',
              borderWidth: 1,
              borderColor: ok ? 'rgba(34,197,94,0.35)' : '#2A303B',
            }}
          >
            <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={13} color={ok ? '#22C55E' : '#5E6676'} />
            <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 12, color: ok ? '#86EFAC' : '#8A93A3' }}>{rule.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function Register() {
  const { isLoading, setLoading } = useLoaderStore();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const refs = {
    lastName: useRef<AuthFieldRef>(null),
    phoneNumber: useRef<AuthFieldRef>(null),
    email: useRef<AuthFieldRef>(null),
    password: useRef<AuthFieldRef>(null),
    confirmPassword: useRef<AuthFieldRef>(null),
    referralCode: useRef<AuthFieldRef>(null),
  };

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const handleContinue = async () => {
    if (isLoading) return;
    const result = registerSchema.safeParse(form);
    if (!result.success) {
      setErrors(fieldErrors(result.error.issues));
      return;
    }
    setErrors({});

    const local = form.phoneNumber.trim();
    const phone = `234${local.startsWith('0') ? local.slice(1) : local}`;

    try {
      setLoading(true);
      const res = await axiosClient.post('/auth/register', {
        country_of_residence: 'nigeria',
        phone_number: phone,
        email: form.email.trim().toLowerCase(),
        full_name: `${form.firstName.trim()} ${form.lastName.trim()}`,
        password: form.password,
        confirm_password: form.confirmPassword,
        referral_code: form.referralCode?.trim(),
      });

      router.push({
        pathname: '/(onboarding)/RegisterOTP',
        params: { user: JSON.stringify({ phone: res.data?.user?.phoneNumber || phone }) },
      });
      setForm(EMPTY);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error);
      const status = getApiErrorStatus(error);
      Toast.show({ type: 'error', text1: message });
      if (status === 409 && message === 'Account exists but not verified. Please login to complete verification') {
        setTimeout(() => router.replace('/(onboarding)/LogIn'), 4000);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Create your account"
      subtitle="Join Pluser Games in under a minute. We'll email you a code to confirm it's you."
      footer={<AuthFooterLink question="Already have an account?" action="Log in" onPress={() => router.replace('/(onboarding)/LogIn')} />}
    >
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <AuthField
          containerClassName="flex-1"
          label="First name"
          placeholder="Ada"
          value={form.firstName}
          onChangeText={set('firstName')}
          error={errors.firstName}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          returnKeyType="next"
          onSubmitEditing={() => refs.lastName.current?.focus()}
          submitBehavior="submit"
        />
        <AuthField
          ref={refs.lastName}
          containerClassName="flex-1"
          label="Last name"
          placeholder="Okafor"
          value={form.lastName}
          onChangeText={set('lastName')}
          error={errors.lastName}
          autoCapitalize="words"
          autoComplete="family-name"
          textContentType="familyName"
          returnKeyType="next"
          onSubmitEditing={() => refs.phoneNumber.current?.focus()}
          submitBehavior="submit"
        />
      </View>

      <AuthField
        ref={refs.phoneNumber}
        containerClassName="mt-4"
        label="Phone number"
        prefix="+234"
        placeholder="0801 234 5678"
        value={form.phoneNumber}
        onChangeText={(v) => set('phoneNumber')(v.replace(/[^0-9]/g, ''))}
        error={errors.phoneNumber}
        hint="Used for your game wallet and payouts."
        keyboardType="number-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={11}
        returnKeyType="next"
        onSubmitEditing={() => refs.email.current?.focus()}
        submitBehavior="submit"
      />

      <AuthField
        ref={refs.email}
        containerClassName="mt-4"
        label="Email"
        icon="mail-outline"
        placeholder="name@email.com"
        value={form.email}
        onChangeText={set('email')}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => refs.password.current?.focus()}
        submitBehavior="submit"
      />

      <View className="mt-4">
        <AuthField
          ref={refs.password}
          label="Password"
          icon="lock-closed-outline"
          placeholder="Create a password"
          secure
          value={form.password}
          onChangeText={set('password')}
          error={errors.password}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => refs.confirmPassword.current?.focus()}
          submitBehavior="submit"
        />
        <PasswordRules password={form.password} />
      </View>

      <AuthField
        ref={refs.confirmPassword}
        containerClassName="mt-4"
        label="Confirm password"
        icon="lock-closed-outline"
        placeholder="Type it again"
        secure
        value={form.confirmPassword}
        onChangeText={set('confirmPassword')}
        error={errors.confirmPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => refs.referralCode.current?.focus()}
        submitBehavior="submit"
      />

      <AuthField
        ref={refs.referralCode}
        containerClassName="mt-4"
        label="Referral code"
        optional
        icon="gift-outline"
        placeholder="Have a friend's code?"
        value={form.referralCode}
        onChangeText={set('referralCode')}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={handleContinue}
      />

      <View className="mt-6">
        <AuthButton title="Create account" onPress={handleContinue} loading={isLoading} />
      </View>
    </AuthScreen>
  );
}
