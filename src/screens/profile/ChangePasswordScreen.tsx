import AuthField, { type AuthFieldRef } from '@/components/auth/AuthField';
import { AuthButton, fieldErrors } from '@/components/auth/AuthScreen';
import PasswordRules, { passwordMeetsRules } from '@/components/auth/PasswordRules';
import { MoneyScreen } from '@/components/payment/MoneyUI';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { getApiErrorMessage } from '@/utils/apiErrorMessage';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import z from 'zod';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().refine(passwordMeetsRules, 'Password does not meet all the rules below'),
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, { message: 'Passwords do not match', path: ['confirmNewPassword'] })
  .refine((d) => !d.newPassword || d.newPassword !== d.currentPassword, { message: 'Use a different password from your current one', path: ['newPassword'] });

type Field = 'currentPassword' | 'newPassword' | 'confirmNewPassword';
const EMPTY = { currentPassword: '', newPassword: '', confirmNewPassword: '' };

export default function ChangePasswordScreen() {
  const { isLoading, setLoading } = useLoaderStore();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const newRef = useRef<AuthFieldRef>(null);
  const confirmRef = useRef<AuthFieldRef>(null);

  const set = (field: Field) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = async () => {
    if (isLoading) return;
    const result = schema.safeParse(form);
    if (!result.success) {
      setErrors(fieldErrors(result.error.issues));
      return;
    }
    setErrors({});

    try {
      setLoading(true);
      await axiosClient.patch('/auth/change-password', {
        current_password: form.currentPassword,
        new_password: form.newPassword,
        confirm_new_password: form.confirmNewPassword,
      });
      Toast.show({ type: 'success', text1: 'Password changed' });
      setForm(EMPTY);
      router.back();
    } catch (err: unknown) {
      Toast.show({ type: 'error', text1: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <MoneyScreen
      title="Change password"
      subtitle="Enter your current password, then choose a new one."
      action={<AuthButton title="Update password" onPress={submit} loading={isLoading} />}
    >
      <AuthField
        label="Current password"
        icon="lock-closed-outline"
        placeholder="Your current password"
        secure
        value={form.currentPassword}
        onChangeText={set('currentPassword')}
        error={errors.currentPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        onSubmitEditing={() => newRef.current?.focus()}
        submitBehavior="submit"
      />
      <View className="mt-4">
        <AuthField
          ref={newRef}
          label="New password"
          icon="key-outline"
          placeholder="Create a new password"
          secure
          value={form.newPassword}
          onChangeText={set('newPassword')}
          error={errors.newPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          submitBehavior="submit"
        />
        <PasswordRules password={form.newPassword} />
      </View>
      <AuthField
        ref={confirmRef}
        containerClassName="mt-4"
        label="Confirm new password"
        icon="key-outline"
        placeholder="Type it again"
        secure
        value={form.confirmNewPassword}
        onChangeText={set('confirmNewPassword')}
        error={errors.confirmNewPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
    </MoneyScreen>
  );
}
