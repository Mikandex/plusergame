import AuthField from '@/components/auth/AuthField';
import { AuthButton } from '@/components/auth/AuthScreen';
import { MoneyScreen, SectionLabel } from '@/components/payment/MoneyUI';
import { data, images } from '@/constants';
import { axiosClient } from '@/globalApi';
import { useLoaderStore } from '@/store/loaderStore';
import { useProfileStore } from '@/store/ProfileStore';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { File as ExpoFile } from 'expo-file-system';
import { Image as ExpoImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { Alert, Image, Modal, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { z } from 'zod';

const emailSchema = z.string().email('Enter a valid email address');

const blurhash =
  '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[';

const errorText = (msg?: string) =>
  msg ? <Text style={{ marginTop: 6, fontFamily: 'Montserrat-Medium', fontSize: 12.5, color: '#F87171' }}>{msg}</Text> : null;

export default function EditProfileScreen() {
  const { userProfile, setProfile, setEmail } = useProfileStore();
  const { isLoading, setLoading } = useLoaderStore();

  const [date, setDate] = useState(userProfile?.dateOfBirth ? new Date(userProfile.dateOfBirth) : new Date());
  const [open, setOpen] = useState(false);
  const [hasPickedDate, setHasPickedDate] = useState(!!userProfile?.dateOfBirth);
  const [form, setForm] = useState({
    fullName: userProfile?.fullName || '',
    email: userProfile?.email || '',
    gender: userProfile?.gender || '',
    nickname: userProfile?.nickname || '',
  });
  const [errors, setErrors] = useState<{ fullName?: string; email?: string; gender?: string; dob?: string }>({});
  // Login does not return the nickname, so read the saved one when the screen opens.
  const [savedNickname, setSavedNickname] = useState(userProfile?.nickname || '');
  const [showModal, setShowModal] = useState(false);
  const [file, setFile] = useState<ImagePicker.ImagePickerAsset | null>(null);

  useEffect(() => {
    let cancelled = false;
    axiosClient
      .get('/profile/')
      .then((res) => {
        const nickname = res.data?.user?.nickname || '';
        if (cancelled) return;
        setSavedNickname(nickname);
        setForm((prev) => (prev.nickname ? prev : { ...prev, nickname }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const clear = (key: keyof typeof errors) => {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const birthFormatted = moment(date).format('YYYY-MM-DD');

  const hasChanges = () =>
    JSON.stringify({
      fullName: form.fullName,
      dateOfBirth: birthFormatted,
      gender: form.gender,
      email: form.email.trim(),
      nickname: form.nickname.trim(),
    }) !==
    JSON.stringify({
      fullName: userProfile.fullName,
      dateOfBirth: userProfile.dateOfBirth,
      gender: userProfile.gender,
      email: userProfile.email || '',
      nickname: savedNickname,
    });

  const handleSave = async () => {
    if (isLoading) return;

    const next: typeof errors = {};
    if (!form.fullName.trim()) next.fullName = 'Enter your full name';
    if (!form.gender) next.gender = 'Choose one';
    if (!hasPickedDate) next.dob = 'Choose your date of birth';
    const trimmedEmail = form.email.trim();
    if (userProfile.email || trimmedEmail) {
      const parsed = emailSchema.safeParse(trimmedEmail);
      if (!parsed.success) next.email = trimmedEmail ? parsed.error.issues[0].message : 'Email is required';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    if (!hasChanges()) {
      return Toast.show({ type: 'info', text1: 'Nothing to save', text2: "You haven't changed anything yet." });
    }

    try {
      setLoading(true);
      const result = await axiosClient.patch('/profile/update', {
        full_name: form.fullName.trim(),
        date_of_birth: birthFormatted,
        gender: form.gender,
        ...(trimmedEmail && { email: trimmedEmail }),
        // only when changed, so saving other fields never depends on nicknames
        ...(form.nickname.trim() !== savedNickname && { nickname: form.nickname.trim() }),
      });

      const updateUser = {
        fullName: result.data.user.fullName || '',
        dateOfBirth: result.data.user.dateOfBirth || '',
        gender: result.data.user.gender || '',
        email: result.data.user.email || trimmedEmail,
        nickname: result.data.user.nickname ?? form.nickname.trim(),
      };
      await AsyncStorage.mergeItem('userProfile', JSON.stringify(updateUser));
      const recent = await AsyncStorage.getItem('userProfile');
      const updated = recent ? JSON.parse(recent) : null;
      if (updated) setProfile(updated);
      setEmail(updateUser.email);

      Toast.show({ type: 'success', text1: 'Profile updated' });
      router.back();
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.response?.data?.message || 'Please try again later' });
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow access to your photos to change your picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
    if (result.canceled) return;

    const selected = result.assets[0];
    const info = new ExpoFile(selected.uri).info();
    if (!info.exists || typeof info.size !== 'number') {
      Alert.alert('Error', 'Could not read that photo.');
      return;
    }
    if (info.size > 8 * 1024 * 1024) {
      Alert.alert('Photo too large', 'Choose a photo under 8 MB.');
      return;
    }
    const okType = ['image/jpeg', 'image/jpg', 'image/png'].includes(selected.mimeType || '');
    const okExt = ['jpg', 'jpeg', 'png'].includes(selected.uri.split('.').pop()?.toLowerCase() || '');
    if (!okType && !okExt) {
      Alert.alert('Unsupported photo', 'Use a JPG or PNG image.');
      return;
    }
    setFile(selected);
    setShowModal(true);
  };

  const uploadImage = async () => {
    if (!file) return;
    setShowModal(false);

    const formData = new FormData();
    formData.append('avatar', { uri: file.uri, type: file.mimeType, name: file.fileName || `profile_${Date.now()}.jpg` } as any);

    setLoading(true);
    try {
      const response = await axiosClient.post('/upload/profile-picture', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await AsyncStorage.mergeItem('userProfile', JSON.stringify({ profilePicture: response.data.avatarUrl }));
      const recent = await AsyncStorage.getItem('userProfile');
      const updated = recent ? JSON.parse(recent) : null;
      if (updated) setProfile(updated);
      setFile(null);
      Toast.show({ type: 'success', text1: 'Profile photo updated' });
    } catch (error: any) {
      Toast.show({ type: 'error', text1: error.response?.data?.message || 'Please try again later' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <MoneyScreen
        title="Edit profile"
        subtitle="Keep your details up to date."
        action={<AuthButton title="Save changes" onPress={handleSave} loading={isLoading} />}
      >
        <View style={{ alignItems: 'center' }}>
          <Pressable onPress={pickImage} accessibilityRole="button" accessibilityLabel="Change profile photo">
            <View style={{ padding: 4, borderRadius: 999, borderWidth: 2, borderColor: '#D4AF37' }}>
              {userProfile?.profilePicture ? (
                <ExpoImage
                  source={{ uri: `${process.env.EXPO_PUBLIC_IMAGE_URI}${userProfile.profilePicture}` }}
                  placeholder={{ blurhash }}
                  cachePolicy="disk"
                  contentFit="cover"
                  style={{ width: 104, height: 104, borderRadius: 52 }}
                />
              ) : (
                <Image source={images.avatar} style={{ width: 104, height: 104, borderRadius: 52 }} />
              )}
            </View>
            <View
              style={{
                position: 'absolute',
                right: 0,
                bottom: 4,
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#D4AF37',
                borderWidth: 3,
                borderColor: '#0F1115',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="camera" size={17} color="#0F1115" />
            </View>
          </Pressable>
          <Pressable onPress={pickImage} hitSlop={8} style={{ marginTop: 10 }}>
            <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: '#D4AF37' }}>Change photo</Text>
          </Pressable>
        </View>

        <AuthField
          containerClassName="mt-6"
          label="Full name"
          icon="person-outline"
          placeholder="Your full name"
          value={form.fullName}
          onChangeText={(v) => {
            setForm({ ...form, fullName: v });
            clear('fullName');
          }}
          error={errors.fullName}
          autoCapitalize="words"
          autoComplete="name"
        />
        <AuthField
          containerClassName="mt-4"
          label="Nickname"
          optional
          icon="at-outline"
          placeholder="e.g. luckyace"
          value={form.nickname}
          onChangeText={(v) => setForm({ ...form, nickname: v })}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          hint="Up to 20 characters."
        />
        <AuthField
          containerClassName="mt-4"
          label="Email"
          icon="mail-outline"
          placeholder="name@email.com"
          value={form.email}
          onChangeText={(v) => {
            setForm({ ...form, email: v });
            clear('email');
          }}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />

        <SectionLabel>Gender</SectionLabel>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {data.gender.map((g) => {
            const active = form.gender === g.value;
            return (
              <Pressable
                key={g.value}
                onPress={() => {
                  setForm({ ...form, gender: g.value });
                  clear('gender');
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: active ? '#D4AF37' : errors.gender ? '#F87171' : '#2A303B',
                  backgroundColor: active ? 'rgba(212,175,55,0.12)' : '#161A21',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14, color: active ? '#D4AF37' : '#E5E7EB' }}>{g.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {errorText(errors.gender)}

        <SectionLabel>Date of birth</SectionLabel>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          style={{
            height: 56,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: errors.dob ? '#F87171' : '#2A303B',
            backgroundColor: '#161A21',
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Ionicons name="calendar-outline" size={20} color="#8A93A3" />
          <Text style={{ flex: 1, fontFamily: 'Montserrat-Medium', fontSize: 16, color: hasPickedDate ? '#fff' : '#5E6676' }}>
            {hasPickedDate ? moment(date).format('D MMMM YYYY') : 'Choose your date of birth'}
          </Text>
          <Ionicons name="chevron-down" size={18} color="#8A93A3" />
        </Pressable>
        {errorText(errors.dob)}
      </MoneyScreen>

      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={date}
          mode="date"
          display="calendar"
          maximumDate={new Date()}
          onChange={(event: DateTimePickerEvent, selected?: Date) => {
            setOpen(false);
            if (event.type === 'set' && selected) {
              setHasPickedDate(true);
              setDate(selected);
              clear('dob');
            }
          }}
        />
      ) : null}

      <Modal transparent animationType="slide" visible={open && Platform.OS === 'ios'} onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={() => setOpen(false)} />
        <View style={{ backgroundColor: '#1B1F27', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <Pressable onPress={() => setOpen(false)} hitSlop={8}>
              <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 15, color: '#9CA3AF' }}>Cancel</Text>
            </Pressable>
            <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 16, color: '#fff' }}>Date of birth</Text>
            <Pressable
              onPress={() => {
                setHasPickedDate(true);
                setOpen(false);
                clear('dob');
              }}
              hitSlop={8}
            >
              <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 15, color: '#D4AF37' }}>Done</Text>
            </Pressable>
          </View>
          <DateTimePicker
            value={date}
            mode="date"
            display="spinner"
            themeVariant="dark"
            maximumDate={new Date()}
            onChange={(_: DateTimePickerEvent, selected?: Date) => {
              if (selected) setDate(selected);
            }}
          />
        </View>
      </Modal>

      <Modal transparent={false} visible={showModal} animationType="slide" onRequestClose={() => setShowModal(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0F1115' }}>
          <View style={{ flex: 1, paddingHorizontal: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
              <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 18, color: '#fff' }}>New profile photo</Text>
              <Pressable onPress={() => setShowModal(false)} hitSlop={10} accessibilityLabel="Close">
                <Ionicons name="close" size={26} color="#fff" />
              </Pressable>
            </View>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ padding: 5, borderRadius: 999, borderWidth: 2, borderColor: '#D4AF37' }}>
                {file?.uri ? <Image source={{ uri: file.uri }} resizeMode="cover" style={{ width: 260, height: 260, borderRadius: 130 }} /> : null}
              </View>
              <Pressable onPress={pickImage} hitSlop={8} style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="images-outline" size={18} color="#D4AF37" />
                <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 14.5, color: '#D4AF37' }}>Choose a different photo</Text>
              </Pressable>
            </View>
            <View style={{ marginVertical: 20 }}>
              <AuthButton title="Use this photo" onPress={uploadImage} loading={isLoading} />
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}
