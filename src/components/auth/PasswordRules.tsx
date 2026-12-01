import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Text, View } from 'react-native';

export const PASSWORD_RULES = [
  { label: '8+ characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number', test: (p: string) => /[0-9]/.test(p) },
  { label: 'Symbol (e.g. ! @ #)', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export const passwordMeetsRules = (p: string) => PASSWORD_RULES.every((r) => r.test(p));

/** Chips that turn green as each password rule is met. */
export default function PasswordRules({ password }: { password: string }) {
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
