import displayCurrency from '@/utils/displayCurrency';
import Ionicons from '@expo/vector-icons/Ionicons';
import moment from 'moment';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { transactionsType } from '../../types/types';

type Tx = transactionsType & { created_at?: string };

const CATEGORY: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  deposit: { label: 'Deposit', icon: 'arrow-down' },
  withdrawal: { label: 'Withdrawal', icon: 'arrow-up' },
  prize_money: { label: 'Winnings', icon: 'trophy-outline' },
  bonus: { label: 'Bonus', icon: 'gift-outline' },
  withdraw_reversed: { label: 'Withdrawal reversed', icon: 'refresh' },
  ticket: { label: 'Game stake', icon: 'game-controller-outline' },
  ticket_purchase: { label: 'Game stake', icon: 'game-controller-outline' },
};

export const STATUS_TONE: Record<string, { label: string; color: string; bg: string }> = {
  successful: { label: 'Successful', color: '#22C55E', bg: 'rgba(34,197,94,0.12)' },
  pending: { label: 'Pending', color: '#F5B83D', bg: 'rgba(245,184,61,0.12)' },
  failed: { label: 'Failed', color: '#F87171', bg: 'rgba(248,113,113,0.12)' },
  rejected: { label: 'Rejected', color: '#F87171', bg: 'rgba(248,113,113,0.12)' },
  reversed: { label: 'Reversed', color: '#93C5FD', bg: 'rgba(147,197,253,0.12)' },
};

const titleCase = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function describeTransaction(item: Tx) {
  const key = String(item?.category || '').toLowerCase();
  const cat = CATEGORY[key] ?? { label: titleCase(key || 'Transaction'), icon: 'swap-vertical' as const };
  const credit = String(item?.transaction_type || '').toLowerCase() === 'credit';
  const status = STATUS_TONE[String(item?.payment_status || '').toLowerCase()] ?? STATUS_TONE.pending;
  return { ...cat, credit, status };
}

/** paid_at is a zero date until a payment settles, so fall back to when it was created. */
export function transactionDate(item: Tx) {
  const paid = item?.paid_at && !String(item.paid_at).startsWith('0001') ? item.paid_at : '';
  return moment(paid || item?.created_at || undefined);
}

const TransactionCard = ({ item, handlePress }: { item: Tx; handlePress: () => void; index?: number }) => {
  const { label, icon, credit, status } = describeTransaction(item);
  const failed = status === STATUS_TONE.failed || status === STATUS_TONE.rejected;

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.75}
      accessibilityRole="button"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: 16,
        backgroundColor: '#1B1F27',
        borderWidth: 1,
        borderColor: '#232833',
        marginBottom: 8,
      }}
    >
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: 13,
          backgroundColor: credit ? 'rgba(34,197,94,0.12)' : 'rgba(212,175,55,0.1)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={20} color={credit ? '#22C55E' : '#D4AF37'} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#fff' }} numberOfLines={1}>
          {label}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 12.5, color: '#8A93A3' }}>{transactionDate(item).format('h:mm A')}</Text>
          {status !== STATUS_TONE.successful ? (
            <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: status.bg }}>
              <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 11, color: status.color }}>{status.label}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Text
        style={{
          fontFamily: 'Montserrat-Bold',
          fontSize: 15,
          color: failed ? '#8A93A3' : credit ? '#22C55E' : '#fff',
          textDecorationLine: failed ? 'line-through' : 'none',
        }}
      >
        {credit ? '+' : '−'}
        {displayCurrency(Number(item?.amount))}
      </Text>
    </TouchableOpacity>
  );
};

export default TransactionCard;
