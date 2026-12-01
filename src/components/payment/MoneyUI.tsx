import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import React, { useContext } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useWalletStore from '@/store/WalletStore';
import displayCurrency from '@/utils/displayCurrency';

const C = {
  bg: '#0F1115',
  card: '#1B1F27',
  field: '#161A21',
  border: '#2A303B',
  gold: '#D4AF37',
  muted: '#8A93A3',
  error: '#F87171',
};

/** Layout for Deposit and Withdraw: back button and title, scrolling body, and the main button pinned to the bottom. */
export function MoneyScreen({ title, subtitle, children, action }: { title: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  // Inside the tab navigator the tab bar already sits over the home indicator.
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 24 }}
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.border, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </Pressable>
          <Text style={{ marginTop: 20, fontFamily: 'Montserrat-Bold', fontSize: 28, lineHeight: 36, color: '#fff', letterSpacing: -0.3 }}>{title}</Text>
          {subtitle ? <Text style={{ marginTop: 6, fontFamily: 'Montserrat-Regular', fontSize: 14.5, lineHeight: 21, color: '#9CA3AF' }}>{subtitle}</Text> : null}
          <View style={{ marginTop: 20 }}>{children}</View>
        </ScrollView>
        {action ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: inTabs ? 12 : insets.bottom + 12, borderTopWidth: 1, borderTopColor: '#1F242D', backgroundColor: C.bg }}>
            {action}
          </View>
        ) : null}
      </KeyboardAvoidingView>
      <StatusBar style="light" />
    </View>
  );
}

/** Current wallet balance, shown at the top of Deposit and Withdraw. */
export function WalletStrip() {
  const { wallet, hideWallet } = useWalletStore((s) => s);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        borderRadius: 18,
        backgroundColor: C.card,
        borderWidth: 1,
        borderColor: '#232833',
      }}
    >
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(212,175,55,0.12)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="wallet-outline" size={22} color={C.gold} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 12.5, color: C.muted }}>Wallet balance</Text>
        <Text style={{ marginTop: 2, fontFamily: 'Montserrat-Bold', fontSize: 20, color: '#fff' }}>
          {hideWallet === 'true' ? '₦ •••••' : displayCurrency(Number(wallet?.total ?? 0))}
        </Text>
      </View>
    </View>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{ marginTop: 24, marginBottom: 10, fontFamily: 'Montserrat-SemiBold', fontSize: 13, color: '#D1D5DB', letterSpacing: 0.2 }}>
      {children}
    </Text>
  );
}

/** A payment method shown as a selected card (only working methods are listed). */
export function MethodCard({ icon, title, detail }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: C.gold,
        backgroundColor: 'rgba(212,175,55,0.06)',
      }}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color={C.gold} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#fff' }}>{title}</Text>
        <Text style={{ marginTop: 2, fontFamily: 'Montserrat-Regular', fontSize: 12.5, color: C.muted }}>{detail}</Text>
      </View>
      <Ionicons name="checkmark-circle" size={22} color={C.gold} />
    </View>
  );
}

const formatThousands = (digits: string) => (digits ? Number(digits).toLocaleString('en-NG') : '');

/** Large ₦ amount entry with quick amounts. `value` holds digits only. */
export function AmountInput({
  value,
  onChange,
  quick,
  error,
  hint,
}: {
  value: string;
  onChange: (digits: string) => void;
  quick: number[];
  error?: string;
  hint?: string;
}) {
  return (
    <View>
      <View
        style={{
          borderRadius: 18,
          borderWidth: 1.5,
          borderColor: error ? C.error : C.border,
          backgroundColor: C.field,
          paddingHorizontal: 18,
          paddingVertical: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 32, color: value ? '#fff' : '#5E6676', marginRight: 6 }}>₦</Text>
          <TextInput
            value={formatThousands(value)}
            onChangeText={(t) => onChange(t.replace(/[^0-9]/g, '').replace(/^0+/, '').slice(0, 9))}
            placeholder="0"
            placeholderTextColor="#5E6676"
            keyboardType="number-pad"
            selectionColor={C.gold}
            cursorColor={C.gold}
            accessibilityLabel="Amount in naira"
            style={{ flex: 1, height: 48, paddingVertical: 0, fontFamily: 'Montserrat-Bold', fontSize: 32, color: '#fff', includeFontPadding: false }}
          />
        </View>
      </View>
      {error ? (
        <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="alert-circle" size={14} color={C.error} />
          <Text style={{ flex: 1, fontFamily: 'Montserrat-Medium', fontSize: 12.5, color: C.error }}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={{ marginTop: 6, fontFamily: 'Montserrat-Regular', fontSize: 12.5, color: C.muted }}>{hint}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {quick.map((amount) => {
          const active = value === String(amount);
          return (
            <Pressable
              key={amount}
              onPress={() => onChange(String(amount))}
              accessibilityRole="button"
              style={{
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: active ? C.gold : C.border,
                backgroundColor: active ? 'rgba(212,175,55,0.14)' : C.field,
              }}
            >
              <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 13.5, color: active ? C.gold : '#E5E7EB' }}>
                {displayCurrency(amount)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Small reassurance line under a form, e.g. who processes the payment. */
export function NoteRow({ icon, children }: { icon: keyof typeof Ionicons.glyphMap; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 18, alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={16} color={C.muted} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, fontFamily: 'Montserrat-Regular', fontSize: 12.5, lineHeight: 18, color: C.muted }}>{children}</Text>
    </View>
  );
}
