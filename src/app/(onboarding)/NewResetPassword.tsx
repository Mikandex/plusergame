import AuthField, { type AuthFieldRef } from '@/components/auth/AuthField';
import AuthScreen, { AuthButton, AuthFooterLink, fieldErrors } from '@/components/auth/AuthScreen';
import PasswordRules, { passwordMeetsRules } from '@/components/auth/PasswordRules';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import z from 'zod';

const schema = z
  .object({
    password: z.string().refine(passwordMeetsRules, 'Password does not meet all the rules below'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export default function NewResetPassword() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const { isLoading, setLoading } = useLoaderStore();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const confirmRef = useRef<AuthFieldRef>(null);

  const set = (field: 'password' | 'confirmPassword') => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = async () => {
    if (isLoading) return;
    if (!token) {
      Toast.show({ type: 'error', text1: 'This reset link has expired. Start again from Forgot Password.' });
      return;
    }
    const result = schema.safeParse(form);
    if (!result.success) {
      setErrors(fieldErrors(result.error.issues));
      return;
    }
    setErrors({});

    try {
      setLoading(true);
      const res = await axiosClient.put('/auth/reset-password', {
        reset_token: token,
        new_password: form.password,
        confirm_new_password: form.confirmPassword,
      });
      Toast.show({ type: 'success', text1: 'Password changed', text2: res.data?.message || 'Log in with your new password.' });
      router.replace('/(onboarding)/LogIn');
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen
      title="Set a new password"
      subtitle="Choose a strong password for your Pluser Games account."
      onBack={() => router.replace('/(onboarding)/LogIn')}
      footer={<AuthFooterLink question="Changed your mind?" action="Back to log in" onPress={() => router.replace('/(onboarding)/LogIn')} />}
    >
      <AuthField
        label="New password"
        icon="lock-closed-outline"
        placeholder="Create a new password"
        secure
        value={form.password}
        onChangeText={set('password')}
        error={errors.password}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        submitBehavior="submit"
        autoFocus
      />
      <PasswordRules password={form.password} />

      <AuthField
        ref={confirmRef}
        containerClassName="mt-4"
        label="Confirm new password"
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
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <View style={{ marginTop: 24 }}>
        <AuthButton title="Save new password" onPress={submit} loading={isLoading} />
      </View>
    </AuthScreen>
  );
}
