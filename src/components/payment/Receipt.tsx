import { AuthButton } from '@/components/auth/AuthScreen';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

export type ReceiptStatus = 'success' | 'pending' | 'failed';
export type ReceiptRow = { label: string; value: string; copyable?: boolean };

const TONE: Record<ReceiptStatus, { color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = {
  success: { color: '#22C55E', bg: 'rgba(34,197,94,0.14)', icon: 'checkmark' },
  pending: { color: '#F5B83D', bg: 'rgba(245,184,61,0.14)', icon: 'time-outline' },
  failed: { color: '#F87171', bg: 'rgba(248,113,113,0.14)', icon: 'close' },
};

type Props = {
  status: ReceiptStatus;
  title: string;
  message: string;
  amount: string;
  rows: ReceiptRow[];
  primary: { title: string; onPress: () => void; loading?: boolean };
  secondary?: { title: string; onPress: () => void };
  /** Text shared with "Share receipt". */
  shareText?: string;
};

/** Result screen for deposits and withdrawals: status badge, amount, details and next steps. */
export default function Receipt({ status, title, message, amount, rows, primary, secondary, shareText }: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const tone = TONE[status];

  const badge = useSharedValue(0.6);
  const fade = useSharedValue(0);
  useEffect(() => {
    badge.value = withSpring(1, { damping: 11, stiffness: 140 });
    fade.value = withDelay(150, withTiming(1, { duration: 350, easing: Easing.out(Easing.quad) }));
  }, [badge, fade]);
  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: badge.value }] }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: (1 - fade.value) * 12 }] }));

  const copy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Toast.show({ type: 'success', text1: 'Copied' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => router.replace('/(tabs)/home')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={{ alignSelf: 'flex-end', width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#2A303B', backgroundColor: '#161A21', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="close" size={22} color="#fff" />
        </Pressable>

        <View style={{ alignItems: 'center', marginTop: 8 }}>
          <Animated.View style={[badgeStyle, { width: 88, height: 88, borderRadius: 44, backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: tone.color, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={tone.icon} size={34} color="#0F1115" />
            </View>
          </Animated.View>
          <Animated.View style={[fadeStyle, { alignItems: 'center' }]}>
            <Text style={{ marginTop: 18, fontFamily: 'Montserrat-SemiBold', fontSize: 16, color: tone.color }}>{title}</Text>
            <Text style={{ marginTop: 8, fontFamily: 'Montserrat-Bold', fontSize: 38, color: '#fff', letterSpacing: -0.5 }}>{amount}</Text>
            <Text style={{ marginTop: 10, textAlign: 'center', fontFamily: 'Montserrat-Regular', fontSize: 14, lineHeight: 21, color: '#9CA3AF', paddingHorizontal: 8 }}>
              {message}
            </Text>
          </Animated.View>
        </View>

        <Animated.View style={[fadeStyle, { marginTop: 24, borderRadius: 20, backgroundColor: '#1B1F27', borderWidth: 1, borderColor: '#232833', paddingHorizontal: 16 }]}>
          {rows.map((row, i) => (
            <View
              key={row.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingVertical: 14,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: '#232833',
              }}
            >
              <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 13.5, color: '#9CA3AF' }}>{row.label}</Text>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                <Text style={{ flexShrink: 1, textAlign: 'right', fontFamily: 'Montserrat-SemiBold', fontSize: 13.5, color: '#fff' }} numberOfLines={2}>
                  {row.value || '—'}
                </Text>
                {row.copyable && row.value ? (
                  <Pressable onPress={() => copy(row.value)} hitSlop={10} accessibilityLabel={`Copy ${row.label}`}>
                    <Ionicons name="copy-outline" size={16} color="#D4AF37" />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))}
        </Animated.View>

        {shareText ? (
          <Pressable
            onPress={() => Share.share({ message: shareText }).catch(() => {})}
            style={{ marginTop: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 }}
            accessibilityRole="button"
          >
            <Ionicons name="share-outline" size={18} color="#D4AF37" />
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#D4AF37' }}>Share receipt</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottom + 12, gap: 12 }}>
        <AuthButton title={primary.title} onPress={primary.onPress} loading={primary.loading} />
        {secondary ? (
          <Pressable
            onPress={secondary.onPress}
            style={{ height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: '#2A303B', alignItems: 'center', justifyContent: 'center' }}
            accessibilityRole="button"
          >
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#fff' }}>{secondary.title}</Text>
          </Pressable>
        ) : null}
      </View>
      <StatusBar style="light" />
    </View>
  );
}
