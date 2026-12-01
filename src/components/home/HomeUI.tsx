import { images } from '@/constants';
import { VIRTUAL_GAMES, type VirtualGame } from '@/data/virtualGames';
import { useAuthStore } from '@/store/AuthStore';
import useNotificationStore from '@/store/NotificationStore';
import { useProfileStore } from '@/store/ProfileStore';
import useWalletStore from '@/store/WalletStore';
import displayCurrency from '@/utils/displayCurrency';
import { formatCount } from '@/utils/formatCount';
import { openGame } from '@/utils/openGame';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const GOLD = '#D4AF37';

function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const play = (route: string, authed: boolean) => (authed ? openGame(route) : router.push('/(onboarding)' as never));

/** Logo or avatar with a greeting, and the notifications bell. */
export function HomeTop() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const profile = useProfileStore((s) => s.userProfile);
  const { unreadCount } = useNotificationStore();
  const firstName = (profile?.nickname || profile?.fullName || '').trim().split(/\s+/)[0];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
      {authed ? (
        <Pressable onPress={() => router.push('/(tabs)/profile' as never)} accessibilityLabel="Open profile">
          <View style={{ padding: 2, borderRadius: 999, borderWidth: 1.5, borderColor: GOLD }}>
            {profile?.profilePicture ? (
              <ExpoImage
                source={{ uri: `${process.env.EXPO_PUBLIC_IMAGE_URI}${profile.profilePicture}` }}
                cachePolicy="disk"
                contentFit="cover"
                style={{ width: 40, height: 40, borderRadius: 20 }}
              />
            ) : (
              <Image source={images.avatar} style={{ width: 40, height: 40, borderRadius: 20 }} />
            )}
          </View>
        </Pressable>
      ) : (
        <Image source={images.logo} style={{ width: 54, height: 40 }} resizeMode="contain" />
      )}
      <View style={{ flex: 1 }}>
        {authed ? (
          <>
            <Text style={{ fontFamily: 'Montserrat-Regular', fontSize: 13, color: '#9CA3AF' }}>{greeting()}</Text>
            <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 18, color: '#fff' }} numberOfLines={1}>
              {firstName ? `${firstName} 👋` : 'Welcome back'}
            </Text>
          </>
        ) : null}
      </View>
      <Pressable
        onPress={() => router.push((authed ? '/(protected)/(routes)/Notifications' : '/(onboarding)') as never)}
        accessibilityLabel={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#2A303B', backgroundColor: '#161A21', alignItems: 'center', justifyContent: 'center' }}
      >
        <Ionicons name="notifications-outline" size={21} color={GOLD} />
        {authed && unreadCount ? (
          <View
            style={{
              position: 'absolute',
              top: 6,
              right: 6,
              minWidth: 18,
              height: 18,
              paddingHorizontal: 4,
              borderRadius: 9,
              backgroundColor: '#9A2121',
              borderWidth: 2,
              borderColor: '#0F1115',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 9, color: '#fff' }}>{formatCount(unreadCount)}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

/** Wallet balance with hide toggle, a breakdown sheet, and Deposit / Withdraw. */
export function WalletHero() {
  const { wallet, balanceLoading, hideWallet, setHideWallet } = useWalletStore((s) => s);
  const [details, setDetails] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const hidden = hideWallet === 'true';

  const toggleHidden = () => {
    const next = hidden ? 'false' : 'true';
    setHideWallet(next);
    AsyncStorage.setItem('hideBalance', next).catch(() => {});
  };

  const breakdown = [
    { label: 'Main balance', value: wallet?.total, icon: 'wallet-outline' as const },
    { label: 'Winnings', value: wallet?.winning, icon: 'trophy-outline' as const },
    { label: 'Bonus', value: wallet?.bonus, icon: 'gift-outline' as const },
    { label: 'In play', value: wallet?.playing, icon: 'game-controller-outline' as const },
  ];

  return (
    <>
      <LinearGradient colors={['#D4AF37', '#9A2121']} start={[0, 0]} end={[1, 1]} style={{ borderRadius: 24, padding: 1.5 }}>
        <LinearGradient colors={['#1F1A12', '#16121A', '#1A0F12']} start={[0, 0]} end={[1, 1]} style={{ borderRadius: 23, padding: 18, overflow: 'hidden' }}>
          <Image source={images.wallet} resizeMode="contain" style={{ position: 'absolute', right: -6, top: 8, width: 92, height: 92, opacity: 0.18 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 13, color: '#CFC6B0' }}>Wallet balance</Text>
            <Pressable onPress={toggleHidden} hitSlop={10} accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}>
              <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={17} color="#CFC6B0" />
            </Pressable>
          </View>
          <View style={{ minHeight: 44, justifyContent: 'center', marginTop: 4 }}>
            {balanceLoading ? (
              <ActivityIndicator color={GOLD} style={{ alignSelf: 'flex-start' }} />
            ) : (
              <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 34, color: '#fff', letterSpacing: -0.5 }} numberOfLines={1} adjustsFontSizeToFit>
                {hidden ? '₦ ••••••' : displayCurrency(Number(wallet?.total ?? 0))}
              </Text>
            )}
          </View>
          <Pressable onPress={() => setDetails(true)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, alignSelf: 'flex-start' }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 12.5, color: GOLD }}>See breakdown</Text>
            <Ionicons name="chevron-forward" size={13} color={GOLD} />
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Pressable
              onPress={() => router.push('/(tabs)/home/Deposit')}
              accessibilityRole="button"
              style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 14, backgroundColor: '#9A2121', opacity: pressed ? 0.85 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 })}
            >
              <Ionicons name="add-circle-outline" size={19} color="#fff" />
              <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: '#fff' }}>Deposit</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/home/Withdraw')}
              accessibilityRole="button"
              style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(212,175,55,0.55)', backgroundColor: pressed ? 'rgba(212,175,55,0.12)' : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 })}
            >
              <Ionicons name="arrow-up-circle-outline" size={19} color={GOLD} />
              <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: GOLD }}>Withdraw</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </LinearGradient>

      <Modal transparent visible={details} animationType="slide" statusBarTranslucent onRequestClose={() => setDetails(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setDetails(false)} />
        <View style={{ backgroundColor: '#1B1F27', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: bottom + 20, borderTopWidth: 1, borderColor: '#2A303B' }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A414E', marginBottom: 16 }} />
          <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 20, color: '#fff', marginBottom: 12 }}>Your balances</Text>
          {breakdown.map((b, i) => (
            <View key={b.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: '#232833' }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#161A21', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={b.icon} size={19} color={GOLD} />
              </View>
              <Text style={{ flex: 1, fontFamily: 'Montserrat-Medium', fontSize: 15, color: '#E5E7EB' }}>{b.label}</Text>
              <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 15, color: '#fff' }}>{hidden ? '•••••' : displayCurrency(Number(b.value ?? 0))}</Text>
            </View>
          ))}
          <Pressable onPress={() => setDetails(false)} style={{ marginTop: 12, height: 50, borderRadius: 14, backgroundColor: '#9A2121', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#fff' }}>Done</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

/** Shown to guests instead of the wallet: what the app is, and the way in. */
export function GuestHero() {
  return (
    <LinearGradient colors={['#D4AF37', '#9A2121']} start={[0, 0]} end={[1, 1]} style={{ borderRadius: 24, padding: 1.5 }}>
      <LinearGradient colors={['#1F1A12', '#16121A', '#1A0F12']} start={[0, 0]} end={[1, 1]} style={{ borderRadius: 23, padding: 20, overflow: 'hidden' }}>
        <Image source={images.dice} resizeMode="contain" style={{ position: 'absolute', right: -10, bottom: -6, width: 130, height: 130, opacity: 0.9 }} />
        <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 12, color: GOLD, letterSpacing: 1.2 }}>PLUSER GAMES</Text>
        <Text style={{ marginTop: 8, fontFamily: 'Montserrat-Bold', fontSize: 26, lineHeight: 32, color: '#fff', maxWidth: '72%' }}>Play quick games. Win real cash.</Text>
        <Text style={{ marginTop: 8, fontFamily: 'Montserrat-Regular', fontSize: 14, lineHeight: 20, color: '#CFC6B0', maxWidth: '65%' }}>
          {VIRTUAL_GAMES.length} games, from Crash to Spin 2 Win.
        </Text>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          <Pressable onPress={() => router.push('/(onboarding)/Register')} style={{ height: 46, paddingHorizontal: 18, borderRadius: 14, backgroundColor: '#9A2121', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: '#fff' }}>Create account</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(onboarding)/LogIn')} style={{ height: 46, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(212,175,55,0.55)', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: GOLD }}>Log in</Text>
          </Pressable>
        </View>
      </LinearGradient>
    </LinearGradient>
  );
}

export function SectionTitle({ icon, title, right }: { icon: keyof typeof Ionicons.glyphMap; title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 26, marginBottom: 12 }}>
      <Ionicons name={icon} size={17} color={GOLD} />
      <Text style={{ flex: 1, fontFamily: 'Montserrat-Bold', fontSize: 17, color: '#fff' }}>{title}</Text>
      {right}
    </View>
  );
}

/** Large card for the game of the day. */
export function FeaturedGame({ game }: { game: VirtualGame }) {
  const authed = useAuthStore((s) => s.isAuthenticated);
  return (
    <Pressable onPress={() => play(game.route, authed)} accessibilityRole="button" accessibilityLabel={`Play ${game.title}`}>
      {({ pressed }) => (
        <View style={{ borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#2A303B', transform: [{ scale: pressed ? 0.99 : 1 }] }}>
          <LinearGradient colors={['#232A36', '#141821']} start={[0, 0]} end={[1, 1]} style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 }}>
            <View style={{ flex: 1 }}>
              <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(212,175,55,0.15)' }}>
                <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 10.5, color: GOLD, letterSpacing: 1 }}>TODAY&apos;S PICK</Text>
              </View>
              <Text style={{ marginTop: 10, fontFamily: 'Montserrat-Bold', fontSize: 22, color: '#fff' }}>{game.title}</Text>
              <Text style={{ marginTop: 4, fontFamily: 'Montserrat-Regular', fontSize: 13.5, lineHeight: 19, color: '#9CA3AF' }} numberOfLines={2}>
                {game.description}
              </Text>
              <View style={{ marginTop: 14, alignSelf: 'flex-start', height: 40, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#9A2121', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="play" size={14} color="#fff" />
                <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#fff' }}>Play now</Text>
              </View>
            </View>
            <Image source={game.image} resizeMode="contain" style={{ width: 120, height: 120 }} />
          </LinearGradient>
        </View>
      )}
    </Pressable>
  );
}

/** Two-column grid of every game; the whole tile is the button. */
export function GamesGrid() {
  const authed = useAuthStore((s) => s.isAuthenticated);
  const { width } = useWindowDimensions();
  const tile = (width - 40 - 12) / 2;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {VIRTUAL_GAMES.map((g) => (
        <Pressable key={g.id} onPress={() => play(g.route, authed)} accessibilityRole="button" accessibilityLabel={`Play ${g.title}`} style={{ width: tile }}>
          {({ pressed }) => (
            <View style={{ borderRadius: 18, backgroundColor: '#1B1F27', borderWidth: 1, borderColor: pressed ? 'rgba(212,175,55,0.6)' : '#232833', overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }] }}>
              <LinearGradient colors={['#232A36', '#1B1F27']} style={{ height: tile * 0.72, alignItems: 'center', justifyContent: 'center' }}>
                <Image source={g.image} resizeMode="contain" style={{ width: tile * 0.62, height: tile * 0.58 }} />
              </LinearGradient>
              <View style={{ padding: 12, paddingTop: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <Text style={{ flex: 1, fontFamily: 'Montserrat-Bold', fontSize: 14.5, color: '#fff' }} numberOfLines={1}>
                    {g.title}
                  </Text>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#9A2121', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="play" size={11} color="#fff" style={{ marginLeft: 1 }} />
                  </View>
                </View>
                <Text style={{ marginTop: 4, fontFamily: 'Montserrat-Regular', fontSize: 12, lineHeight: 16, color: '#8A93A3' }} numberOfLines={2}>
                  {g.description}
                </Text>
              </View>
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}
