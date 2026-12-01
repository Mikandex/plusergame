import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { PHONE_LOGIN_ENABLED } from '@/utils/identifier';

export type OtpChannel = 'sms' | 'email';

/** SMS is offered only while SMS delivery works (same switch as phone login). */
export const SMS_CODES_ENABLED = PHONE_LOGIN_ENABLED;
export const DEFAULT_CHANNEL: OtpChannel = SMS_CODES_ENABLED ? 'sms' : 'email';

const OPTIONS: { value: OtpChannel; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'sms', label: 'Text message', icon: 'chatbubble-ellipses-outline' },
  { value: 'email', label: 'Email', icon: 'mail-outline' },
];

/** "Send my code by" choice: SMS or email. Renders nothing when SMS is switched off. */
export default function ChannelPicker({
  value,
  onChange,
  label = 'Send my code by',
  details,
}: {
  value: OtpChannel;
  onChange: (c: OtpChannel) => void;
  label?: string;
  /** Optional line under each option, e.g. the masked phone or email. */
  details?: Partial<Record<OtpChannel, string>>;
}) {
  if (!SMS_CODES_ENABLED) return null;
  return (
    <View>
      <Text style={{ marginBottom: 8, fontFamily: 'Montserrat-SemiBold', fontSize: 13, color: '#D1D5DB', letterSpacing: 0.2 }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {OPTIONS.map((o) => {
          const active = value === o.value;
          return (
            <TouchableOpacity
              key={o.value}
              onPress={() => onChange(o.value)}
              activeOpacity={0.8}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={{
                flex: 1,
                minHeight: 56,
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: active ? '#D4AF37' : '#2A303B',
                backgroundColor: active ? 'rgba(212,175,55,0.1)' : '#161A21',
                paddingHorizontal: 12,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Ionicons name={o.icon} size={20} color={active ? '#D4AF37' : '#8A93A3'} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: active ? '#fff' : '#D1D5DB' }}>{o.label}</Text>
                {details?.[o.value] ? (
                  <Text style={{ marginTop: 2, fontFamily: 'Montserrat-Regular', fontSize: 11.5, color: '#8A93A3' }} numberOfLines={1}>
                    {details[o.value]}
                  </Text>
                ) : null}
              </View>
              <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={18} color={active ? '#D4AF37' : '#5E6676'} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/** "Send it by email instead" link for the code screens. */
export function SwitchChannelLink({ current, onSwitch, busy }: { current: OtpChannel; onSwitch: (c: OtpChannel) => void; busy?: boolean }) {
  if (!SMS_CODES_ENABLED) return null;
  const other: OtpChannel = current === 'sms' ? 'email' : 'sms';
  return (
    <TouchableOpacity
      onPress={() => onSwitch(other)}
      disabled={busy}
      activeOpacity={0.7}
      style={{ marginTop: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, opacity: busy ? 0.5 : 1 }}
      accessibilityRole="button"
    >
      <Ionicons name={other === 'sms' ? 'chatbubble-ellipses-outline' : 'mail-outline'} size={16} color="#D4AF37" />
      <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 13.5, color: '#D4AF37' }}>
        {other === 'sms' ? 'Send it by text message instead' : 'Send it by email instead'}
      </Text>
    </TouchableOpacity>
  );
}
