import { images } from '@/constants';
import { axiosClient } from '@/globalApi';
import { useAuthStore } from '@/store/AuthStore';
import { useProfileStore } from '@/store/ProfileStore';
import useWalletStore from '@/store/WalletStore';
import displayCurrency from '@/utils/displayCurrency';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Image as ExpoImage } from 'expo-image';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Item = { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void; detail?: string };

function MenuGroup({ title, items }: { title: string; items: Item[] }) {
  return (
    <View style={{ marginTop: 24 }}>
      <Text style={{ marginBottom: 10, marginLeft: 4, fontFamily: 'Montserrat-SemiBold', fontSize: 12, color: '#8A93A3', letterSpacing: 1, textTransform: 'uppercase' }}>
        {title}
      </Text>
      <View style={{ borderRadius: 18, backgroundColor: '#1B1F27', borderWidth: 1, borderColor: '#232833', overflow: 'hidden' }}>
        {items.map((item, i) => (
          <Pressable
            key={item.label}
            onPress={item.onPress}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              paddingHorizontal: 16,
              paddingVertical: 15,
              backgroundColor: pressed ? '#222731' : 'transparent',
              borderTopWidth: i === 0 ? 0 : 1,
              borderTopColor: '#232833',
            })}
          >
            <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: '#161A21', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={item.icon} size={19} color="#D4AF37" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#fff' }}>{item.label}</Text>
              {item.detail ? <Text style={{ marginTop: 2, fontFamily: 'Montserrat-Regular', fontSize: 12.5, color: '#8A93A3' }}>{item.detail}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#5E6676" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const logout = useAuthStore((s) => s.logout);
  const clearProfile = useProfileStore((s) => s.clearProfile);
  const profile = useProfileStore((s) => s.userProfile);
  const { wallet, hideWallet } = useWalletStore((s) => s);

  const doLogout = async () => {
    const token = await SecureStore.getItemAsync('accessToken');
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    await AsyncStorage.removeItem('userProfile');
    logout();
    clearProfile();
    axiosClient.post('/auth/logout', {}, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    router.replace('/(onboarding)/LogIn');
  };

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You will need your email and password to log back in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: doLogout },
    ]);

  const phone = profile?.phoneNumber ? `+${String(profile.phoneNumber).replace(/^\+/, '')}` : '';
  const version = Constants.expoConfig?.version;

  return (
    <View style={{ flex: 1, backgroundColor: '#0F1115' }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 28, color: '#fff', letterSpacing: -0.3 }}>Profile</Text>

        {/* Player card */}
        <View style={{ marginTop: 18, borderRadius: 24, backgroundColor: '#1B1F27', borderWidth: 1, borderColor: '#232833', padding: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Pressable onPress={() => router.push('/(tabs)/profile/EditProfile')} accessibilityLabel="Edit profile picture">
              <View style={{ padding: 3, borderRadius: 999, borderWidth: 2, borderColor: '#D4AF37' }}>
                {profile?.profilePicture ? (
                  <ExpoImage
                    source={{ uri: `${process.env.EXPO_PUBLIC_IMAGE_URI}${profile.profilePicture}` }}
                    contentFit="cover"
                    cachePolicy="disk"
                    style={{ width: 68, height: 68, borderRadius: 34 }}
                  />
                ) : (
                  <Image source={images.avatar} style={{ width: 68, height: 68, borderRadius: 34 }} />
                )}
              </View>
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 18, color: '#fff' }} numberOfLines={1}>
                {profile?.fullName || 'Player'}
              </Text>
              {profile?.nickname ? (
                <Text style={{ marginTop: 2, fontFamily: 'Montserrat-SemiBold', fontSize: 13, color: '#D4AF37' }} numberOfLines={1}>
                  @{profile.nickname}
                </Text>
              ) : null}
              {phone ? <Text style={{ marginTop: 3, fontFamily: 'Montserrat-Regular', fontSize: 13, color: '#9CA3AF' }}>{phone}</Text> : null}
              {profile?.email ? (
                <Text style={{ marginTop: 1, fontFamily: 'Montserrat-Regular', fontSize: 13, color: '#9CA3AF' }} numberOfLines={1}>
                  {profile.email}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={{ marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#232833', flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 12.5, color: '#8A93A3' }}>Wallet balance</Text>
              <Text style={{ marginTop: 2, fontFamily: 'Montserrat-Bold', fontSize: 22, color: '#fff' }}>
                {hideWallet === 'true' ? '₦ •••••' : displayCurrency(Number(wallet?.total ?? 0))}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => router.push('/(tabs)/home/Deposit')}
                style={{ height: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#9A2121', flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 13.5, color: '#fff' }}>Deposit</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/home/Withdraw')}
                style={{ height: 40, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#2A303B', flexDirection: 'row', alignItems: 'center', gap: 6 }}
              >
                <Ionicons name="arrow-up" size={16} color="#fff" />
                <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 13.5, color: '#fff' }}>Withdraw</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <MenuGroup
          title="Account"
          items={[
            { label: 'Edit profile', icon: 'person-outline', detail: 'Name, nickname, photo and more', onPress: () => router.push('/(tabs)/profile/EditProfile') },
            { label: 'Change password', icon: 'lock-closed-outline', onPress: () => router.push('/(protected)/(routes)/ChangePin') },
            { label: 'Transactions', icon: 'receipt-outline', detail: 'Deposits, withdrawals and winnings', onPress: () => router.push('/(tabs)/Transactions') },
          ]}
        />

        <MenuGroup
          title="Help"
          items={[
            { label: 'Help and support', icon: 'headset-outline', detail: 'Contact us and follow us', onPress: () => router.push('/(tabs)/profile/Support') },
            { label: 'FAQ', icon: 'help-circle-outline', onPress: () => router.push('/(tabs)/profile/Faq' as never) },
            { label: 'Helpful tips', icon: 'bulb-outline', detail: 'How each game works', onPress: () => router.push('/(tabs)/profile/HelpfulTips' as never) },
          ]}
        />

        <Pressable
          onPress={confirmLogout}
          accessibilityRole="button"
          style={({ pressed }) => ({
            marginTop: 24,
            height: 54,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: 'rgba(248,113,113,0.35)',
            backgroundColor: pressed ? 'rgba(248,113,113,0.12)' : 'rgba(248,113,113,0.06)',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          })}
        >
          <Ionicons name="log-out-outline" size={20} color="#F87171" />
          <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#F87171' }}>Log out</Text>
        </Pressable>

        {version ? (
          <Text style={{ marginTop: 18, textAlign: 'center', fontFamily: 'Montserrat-Regular', fontSize: 12, color: '#5E6676' }}>Pluser Games v{version}</Text>
        ) : null}
      </ScrollView>
      <StatusBar style="light" />
    </View>
  );
}
