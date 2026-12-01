import { FeaturedGame, GamesGrid, GuestHero, HomeTop, SectionTitle, WalletHero } from '@/components/home/HomeUI';
import RecentWinnings from '@/components/landing/RecentWinnings';
import { featuredGameOfDay, VIRTUAL_GAMES } from '@/data/virtualGames';
import getUnreadNotifications from '@/utils/getUnreadNotifications';
import getWallet from '@/utils/WalletApi';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Home for signed-in players (wallet first) and guests (sign-up first). */
export default function HomeScreen({ authed }: { authed: boolean }) {
  const { top } = useSafeAreaInsets();
  const featured = useMemo(() => featuredGameOfDay(), []);
  const [refreshing, setRefreshing] = useState(false);
  const [winningsKey, setWinningsKey] = useState(0);

  useEffect(() => {
    if (!authed) return;
    getWallet(false);
    getUnreadNotifications();
  }, [authed]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (authed) await Promise.all([getWallet(true), getUnreadNotifications()]);
    setWinningsKey((k) => k + 1);
    setRefreshing(false);
  }, [authed]);

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115', paddingTop: top }}>
      <View style={{ paddingHorizontal: 20 }}>
        <HomeTop />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D4AF37" colors={['#D4AF37']} />}
      >
        {authed ? <WalletHero /> : <GuestHero />}

        <View style={{ marginTop: 18 }}>
          <RecentWinnings compact refreshKey={winningsKey} />
        </View>

        <SectionTitle icon="flame-outline" title="Game of the day" />
        <FeaturedGame game={featured} />

        <SectionTitle
          icon="grid-outline"
          title="All games"
          right={<Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 13, color: '#8A93A3' }}>{VIRTUAL_GAMES.length} games</Text>}
        />
        <GamesGrid />
      </ScrollView>
      <StatusBar style="light" />
    </View>
  );
}
