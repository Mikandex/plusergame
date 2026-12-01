import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Image, ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '@/constants';

type Props = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Shown under the form card, e.g. "Already have an account? Log in". */
  footer?: React.ReactNode;
  onBack?: () => void;
};

/** Shared layout for Log In, Create Account and Reset Password. */
export default function AuthScreen({ title, subtitle, children, footer, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/(onboarding)' as any)));

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
      <ImageBackground
        source={images.splash}
        resizeMode="cover"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        imageStyle={{ opacity: 0.16 }}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 20 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable
              onPress={back}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: '#2A303B',
                backgroundColor: '#161A21',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </Pressable>
            <Image source={images.logo} style={{ width: 64, height: 46 }} resizeMode="contain" />
            <View style={{ width: 44 }} />
          </View>

          <View style={{ marginTop: 28, marginBottom: 24 }}>
            <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 30, lineHeight: 38, color: '#fff', letterSpacing: -0.4 }}>{title}</Text>
            {subtitle ? (
              <Text style={{ marginTop: 8, fontFamily: 'Montserrat-Regular', fontSize: 15, lineHeight: 22, color: '#9CA3AF' }}>{subtitle}</Text>
            ) : null}
          </View>

          <View
            style={{
              borderRadius: 24,
              borderWidth: 1,
              borderColor: '#232833',
              backgroundColor: 'rgba(27,31,39,0.96)',
              padding: 20,
            }}
          >
            {children}
          </View>

          {footer ? <View style={{ marginTop: 24, alignItems: 'center' }}>{footer}</View> : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <StatusBar style="light" />
    </View>
  );
}

/** Full-width primary button for the auth screens. */
export function AuthButton({ title, onPress, loading, disabled }: { title: string; onPress: () => void; loading?: boolean; disabled?: boolean }) {
  const inactive = loading || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => ({
        height: 56,
        borderRadius: 14,
        backgroundColor: '#9A2121',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: inactive ? 0.6 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 16, color: '#fff', letterSpacing: 0.2 }}>
        {loading ? 'Please wait…' : title}
      </Text>
    </Pressable>
  );
}

/** "Question? Action" line under the form. */
export function AuthFooterLink({ question, action, onPress }: { question: string; action: string; onPress: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
      <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 14, color: '#9CA3AF' }}>{question} </Text>
      <Pressable onPress={onPress} hitSlop={8} accessibilityRole="link">
        <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 14, color: '#D4AF37' }}>{action}</Text>
      </Pressable>
    </View>
  );
}

/** Maps zod issues to { field: first message } for inline errors. */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? '');
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}
