import CountDown from '@/components/CountDown';
import { authOtpTheme, OTP_LENGTH } from '@/constants/otp';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { OtpInput } from 'react-native-otp-entry';

/** Hides most of an email or phone so the screen can say where the code went. */
export function maskDestination(value?: string | null) {
  if (!value) return '';
  if (value.includes('@')) {
    const [name, domain] = value.split('@');
    const shown = name.length <= 2 ? name.slice(0, 1) : name.slice(0, 2);
    return `${shown}${'•'.repeat(Math.max(2, Math.min(6, name.length - shown.length)))}@${domain}`;
  }
  const digits = value.replace(/[^0-9]/g, '');
  return digits.length > 4 ? `•••• ${digits.slice(-4)}` : digits;
}

type Props = {
  /** Where the code was sent, already masked, e.g. "lo•••••@gmail.com". */
  sentTo?: string;
  onChange: (code: string) => void;
  /** Called with the full code once every box is filled. */
  onComplete?: (code: string) => void;
  /** Sends a new code; return true if it was sent so the timer restarts. */
  onResend: () => Promise<boolean>;
  resendAfterSeconds?: number;
};

/** Six code boxes with the "sent to" line and a resend timer, for every code screen. */
export default function CodeEntry({ sentTo, onChange, onComplete, onResend, resendAfterSeconds = 90 }: Props) {
  const [canResend, setCanResend] = useState(false);
  const [sending, setSending] = useState(false);
  const [round, setRound] = useState(0);

  const resend = async () => {
    setSending(true);
    try {
      if (await onResend()) {
        setCanResend(false);
        setRound((r) => r + 1);
        onChange('');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <View>
      <View
        style={{
          alignSelf: 'center',
          width: 64,
          height: 64,
          borderRadius: 20,
          backgroundColor: 'rgba(212,175,55,0.12)',
          borderWidth: 1,
          borderColor: 'rgba(212,175,55,0.35)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <Ionicons name={!sentTo || sentTo.includes('@') || sentTo.includes('email') ? 'mail-unread-outline' : 'chatbubble-ellipses-outline'} size={30} color="#D4AF37" />
      </View>

      {sentTo ? (
        <Text style={{ textAlign: 'center', fontFamily: 'Montserrat-Regular', fontSize: 14, lineHeight: 21, color: '#9CA3AF', marginBottom: 18 }}>
          We sent a 6-digit code to{'\n'}
          <Text style={{ fontFamily: 'Montserrat-SemiBold', color: '#fff' }}>{sentTo}</Text>
        </Text>
      ) : null}

      <OtpInput
        key={round}
        numberOfDigits={OTP_LENGTH}
        type="numeric"
        autoFocus
        onTextChange={onChange}
        onFilled={onComplete}
        theme={authOtpTheme}
        textInputProps={{ textContentType: 'oneTimeCode', autoComplete: 'one-time-code' }}
      />

      <View style={{ marginTop: 18, minHeight: 22, alignItems: 'center', justifyContent: 'center' }}>
        {sending ? (
          <ActivityIndicator color="#D4AF37" />
        ) : canResend ? (
          <Pressable onPress={resend} hitSlop={10} accessibilityRole="button">
            <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 14, color: '#9CA3AF' }}>
              Didn&apos;t get it? <Text style={{ fontFamily: 'Montserrat-Bold', color: '#D4AF37' }}>Resend code</Text>
            </Text>
          </Pressable>
        ) : (
          <View key={round} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 14, color: '#9CA3AF' }}>Resend code in</Text>
            <CountDown initialSeconds={resendAfterSeconds} onFinish={() => setCanResend(true)} />
          </View>
        )}
      </View>

      {sentTo?.includes('@') ? (
        <Text style={{ marginTop: 10, textAlign: 'center', fontFamily: 'Montserrat-Regular', fontSize: 12, lineHeight: 18, color: '#6B7280' }}>
          Can&apos;t find it? Check your spam or promotions folder.
        </Text>
      ) : null}
    </View>
  );
}
