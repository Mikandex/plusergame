import Loading from '@/components/Loading';
import TransactionCard, { describeTransaction, transactionDate } from '@/components/TransactionCard';
import displayCurrency from '@/utils/displayCurrency';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import moment from 'moment';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { transactionsType } from '../../../types/types';
import { axiosClient } from '../../globalApi';

const PAGE_SIZE = 20;

type Tx = transactionsType & { created_at?: string };

const TYPE_FILTERS = [
  { label: 'All', value: null },
  { label: 'Deposits', value: 'topup' },
  { label: 'Withdrawals', value: 'payout' },
  { label: 'Winnings', value: 'profit' },
  { label: 'Bonus', value: 'bonus' },
] as const;

const STATUS_FILTERS = [
  { label: 'Any status', value: null },
  { label: 'Successful', value: 'successful' },
  { label: 'Pending', value: 'pending' },
  { label: 'Failed', value: 'failed' },
  { label: 'Reversed', value: 'reversed' },
  { label: 'Rejected', value: 'rejected' },
] as const;

function dayLabel(d: moment.Moment) {
  if (d.isSame(moment(), 'day')) return 'Today';
  if (d.isSame(moment().subtract(1, 'day'), 'day')) return 'Yesterday';
  return d.isSame(moment(), 'year') ? d.format('ddd, D MMM') : d.format('D MMM YYYY');
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{
        paddingHorizontal: 14,
        height: 36,
        borderRadius: 999,
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: active ? '#D4AF37' : '#2A303B',
        backgroundColor: active ? 'rgba(212,175,55,0.14)' : '#161A21',
      }}
    >
      <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 13, color: active ? '#D4AF37' : '#D1D5DB' }}>{label}</Text>
    </Pressable>
  );
}

function DetailSheet({ tx, onClose }: { tx: Tx | null; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  if (!tx) return null;
  const { label, icon, credit, status } = describeTransaction(tx);
  const date = transactionDate(tx).format('D MMM YYYY, h:mm A');
  const ref = tx.transaction_reference || tx.reference || '';
  const amount = `${credit ? '+' : '−'}${displayCurrency(Number(tx.amount))}`;
  const rows: [string, string, boolean?][] = [
    ['Status', status.label],
    ['Type', credit ? 'Money in' : 'Money out'],
    ['Method', tx.payment_method ? tx.payment_method.charAt(0).toUpperCase() + tx.payment_method.slice(1) : ''],
    ['Date', date],
    ['Reference', ref, true],
  ];

  return (
    <Modal transparent visible animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={onClose} />
      <View style={{ backgroundColor: '#1B1F27', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: bottom + 20, borderTopWidth: 1, borderColor: '#2A303B' }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A414E', marginBottom: 18 }} />
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: credit ? 'rgba(34,197,94,0.12)' : 'rgba(212,175,55,0.1)', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={icon} size={26} color={credit ? '#22C55E' : '#D4AF37'} />
          </View>
          <Text style={{ marginTop: 12, fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#9CA3AF' }}>{label}</Text>
          <Text style={{ marginTop: 4, fontFamily: 'Montserrat-Bold', fontSize: 32, color: credit ? '#22C55E' : '#fff' }}>{amount}</Text>
          <View style={{ marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: status.bg }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 12.5, color: status.color }}>{status.label}</Text>
          </View>
        </View>

        <View style={{ marginTop: 20, borderRadius: 16, backgroundColor: '#161A21', paddingHorizontal: 14 }}>
          {rows
            .filter(([, v]) => v)
            .map(([k, v, copy], i) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: '#232833' }}>
                <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 13.5, color: '#9CA3AF' }}>{k}</Text>
                <Text style={{ flex: 1, textAlign: 'right', fontFamily: 'Montserrat-SemiBold', fontSize: 13.5, color: '#fff' }} numberOfLines={2}>
                  {v}
                </Text>
                {copy ? (
                  <Pressable
                    onPress={async () => {
                      await Clipboard.setStringAsync(v);
                      Toast.show({ type: 'success', text1: 'Reference copied' });
                    }}
                    hitSlop={10}
                    accessibilityLabel="Copy reference"
                  >
                    <Ionicons name="copy-outline" size={16} color="#D4AF37" />
                  </Pressable>
                ) : null}
              </View>
            ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <Pressable
            onPress={() => Share.share({ message: `Pluser Games ${label.toLowerCase()}\nAmount: ${amount}\nStatus: ${status.label}\nDate: ${date}\nReference: ${ref || '—'}` }).catch(() => {})}
            style={{ flex: 1, height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: '#2A303B', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <Ionicons name="share-outline" size={18} color="#fff" />
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: '#fff' }}>Share</Text>
          </Pressable>
          <Pressable onPress={onClose} style={{ flex: 1, height: 50, borderRadius: 14, backgroundColor: '#9A2121', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: '#fff' }}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const TransactionScreen = () => {
  const insets = useSafeAreaInsets();
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Tx | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const requestId = useRef(0);

  const fetchPage = useCallback(
    async (pageNum: number) => {
      const id = ++requestId.current;
      let url: string;
      if (search.trim()) {
        url = `/transactions/search?search=${encodeURIComponent(search.trim())}&limit=${PAGE_SIZE}&page=${pageNum}`;
      } else {
        url = `/transactions/?limit=${PAGE_SIZE}&page=${pageNum}`;
        if (status) url += `&payment_status=${status}`;
        if (type) url += `&payment_type=${type}`;
      }
      const res = await axiosClient.get(url);
      if (id !== requestId.current) return null;
      return { rows: (res.data.transactions || []) as Tx[], more: Boolean(res.data.has_more) };
    },
    [search, status, type],
  );

  // Reload from page 1 when a filter changes; wait briefly while the player types.
  useEffect(() => {
    const t = setTimeout(
      async () => {
        setLoading(true);
        try {
          const r = await fetchPage(1);
          if (r) {
            setTransactions(r.rows);
            setHasMore(r.more);
            setPage(1);
          }
        } catch {
          Toast.show({ type: 'error', text1: 'Could not load transactions' });
        } finally {
          setLoading(false);
        }
      },
      search ? 450 : 0,
    );
    return () => clearTimeout(t);
  }, [fetchPage, search]);

  const loadMore = async () => {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const r = await fetchPage(page + 1);
      if (r) {
        setTransactions((prev) => [...prev, ...r.rows]);
        setHasMore(r.more);
        setPage((p) => p + 1);
      }
    } catch {
      /* keep what is shown */
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    try {
      const r = await fetchPage(1);
      if (r) {
        setTransactions(r.rows);
        setHasMore(r.more);
        setPage(1);
      }
    } catch {
      /* keep what is shown */
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = Boolean(search.trim() || type || status);

  const header = (
    <View style={{ paddingTop: insets.top + 12 }}>
      <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 28, color: '#fff', letterSpacing: -0.3 }}>Transactions</Text>
      <Text style={{ marginTop: 4, fontFamily: 'Montserrat-Regular', fontSize: 14, color: '#9CA3AF' }}>Deposits, withdrawals, winnings and bonuses.</Text>

      <View style={{ marginTop: 16, height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: '#2A303B', backgroundColor: '#161A21', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }}>
        <Ionicons name="search" size={18} color="#8A93A3" />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by reference or type"
          placeholderTextColor="#5E6676"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          selectionColor="#D4AF37"
          style={{ flex: 1, height: '100%', paddingVertical: 0, fontFamily: 'Montserrat-Medium', fontSize: 15, color: '#fff', includeFontPadding: false }}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={10} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={18} color="#8A93A3" />
          </Pressable>
        ) : null}
      </View>

      {!search.trim() ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 14 }}>
            {TYPE_FILTERS.map((f) => (
              <Chip key={f.label} label={f.label} active={type === f.value} onPress={() => setType(f.value)} />
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 8, paddingBottom: 6 }}>
            {STATUS_FILTERS.map((f) => (
              <Chip key={f.label} label={f.label} active={status === f.value} onPress={() => setStatus(f.value)} />
            ))}
          </ScrollView>
        </>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
      <FlatList
        data={loading ? [] : transactions}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          const day = dayLabel(transactionDate(item));
          const prevDay = index > 0 ? dayLabel(transactionDate(transactions[index - 1])) : null;
          return (
            <View>
              {day !== prevDay ? (
                <Text style={{ marginTop: 18, marginBottom: 10, fontFamily: 'Montserrat-SemiBold', fontSize: 12.5, color: '#8A93A3', letterSpacing: 0.8, textTransform: 'uppercase' }}>
                  {day}
                </Text>
              ) : null}
              <TransactionCard item={item} handlePress={() => setSelected(item)} />
            </View>
          );
        }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        refreshing={refreshing}
        onRefresh={refresh}
        ListEmptyComponent={
          loading ? (
            <View style={{ paddingVertical: 80, alignItems: 'center' }}>
              <Loading />
            </View>
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 64, paddingHorizontal: 20 }}>
              <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: '#1B1F27', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={filtered ? 'search-outline' : 'receipt-outline'} size={32} color="#D4AF37" />
              </View>
              <Text style={{ marginTop: 16, fontFamily: 'Montserrat-Bold', fontSize: 18, color: '#fff' }}>{filtered ? 'Nothing matches' : 'No transactions yet'}</Text>
              <Text style={{ marginTop: 6, textAlign: 'center', fontFamily: 'Montserrat-Regular', fontSize: 14, lineHeight: 20, color: '#9CA3AF' }}>
                {filtered ? 'Try another search or filter.' : 'Your deposits, withdrawals and winnings will show here.'}
              </Text>
              {filtered ? (
                <Pressable
                  onPress={() => {
                    setSearch('');
                    setType(null);
                    setStatus(null);
                  }}
                  style={{ marginTop: 16, paddingHorizontal: 18, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: '#2A303B', justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#fff' }}>Clear filters</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => router.push('/(tabs)/home/Deposit')}
                  style={{ marginTop: 16, paddingHorizontal: 18, height: 44, borderRadius: 12, backgroundColor: '#9A2121', justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#fff' }}>Make a deposit</Text>
                </Pressable>
              )}
            </View>
          )
        }
        ListFooterComponent={loadingMore ? <View style={{ paddingVertical: 20, alignItems: 'center' }}><Loading /></View> : undefined}
      />

      <DetailSheet tx={selected} onClose={() => setSelected(null)} />
      <StatusBar style="light" />
    </View>
  );
};

export default TransactionScreen;
