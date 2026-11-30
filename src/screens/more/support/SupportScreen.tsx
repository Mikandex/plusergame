import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import React from 'react'
import Header from '@/components/Header'
import { router } from 'expo-router'
import { FontAwesome, FontAwesome5, FontAwesome6 } from '@expo/vector-icons'
import { images } from '@/constants'
import openLink from '@/utils/openLink'
import { StatusBar } from 'expo-status-bar'
import SupportBox from '@/components/SupportBox'
import useSupportLinks from '@/hooks/useSupportLinks'

const ICON = '#9CA3AF'

// wa.me wants the number in international format with digits only.
const whatsappLink = (phone: string) => `https://wa.me/${phone.replace(/[^0-9]/g, '')}`

const SupportScreen = () => {
  const { links, loading } = useSupportLinks()

  const socials = [
    { key: 'facebook', label: 'Facebook', url: links.social.facebook, icon: <FontAwesome5 name="facebook" size={40} color={ICON} /> },
    { key: 'instagram', label: 'Instagram', url: links.social.instagram, icon: <FontAwesome6 name="square-instagram" size={40} color={ICON} /> },
    { key: 'x', label: 'X', url: links.social.x, icon: <FontAwesome6 name="square-x-twitter" size={40} color={ICON} /> },
    { key: 'tiktok', label: 'TikTok', url: links.social.tiktok, icon: <FontAwesome5 name="tiktok" size={35} color={ICON} /> },
    { key: 'youtube', label: 'YouTube', url: links.social.youtube, icon: <FontAwesome name="youtube-play" size={40} color={ICON} /> },
    { key: 'telegram', label: 'Telegram', url: links.social.telegram, icon: <FontAwesome5 name="telegram" size={38} color={ICON} /> },
    { key: 'linkedin', label: 'LinkedIn', url: links.social.linkedin, icon: <FontAwesome name="linkedin-square" size={40} color={ICON} /> },
  ].filter((item) => item.url)

  const hasContact = Boolean(links.supportPhone || links.supportEmail || links.whatsapp)

  return (
    <View className='h-full flex-1 bg-charcoal'>
      <Header title='Help and Support' onpress={() => router.back()}/>
      <View className='flex-1 px-4 w-full'>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
          <View className='mt-8 gap-4'>
            <SupportBox image={images.faq} label='FAQ' onPress={() => router.push('/(tabs)/profile/Faq' as any)}/>
            <SupportBox image={images.tip} label='Helpful Tips' onPress={() => router.push('/(tabs)/profile/HelpfulTips' as any)}/>
          </View>
          {loading && !hasContact && !socials.length ? (
            <ActivityIndicator className='mt-8' color='#FFC107' />
          ) : null}
          {hasContact ? (
            <>
              <Text className='text-xl font-msbold mt-8 mb-4 text-white'>Contact Us</Text>
              <View className='gap-4'>
                {links.supportPhone ? (
                  <SupportBox image={images.phone} label='Call us' value={links.supportPhone} onPress={() => openLink('tel:' + links.supportPhone.replace(/[^0-9+]/g, ''))}/>
                ) : null}
                {links.whatsapp ? (
                  <SupportBox icon={<FontAwesome name="whatsapp" size={26} color="#25D366" />} label='WhatsApp' value={links.whatsapp} onPress={() => openLink(whatsappLink(links.whatsapp))}/>
                ) : null}
                {links.supportEmail ? (
                  <SupportBox image={images.mail} label='Email' value={links.supportEmail} onPress={() => openLink('mailto:' + links.supportEmail + '?subject=Pluser%20Games%20Support')}/>
                ) : null}
              </View>
            </>
          ) : null}
          {socials.length ? (
            <>
              <Text className='text-xl font-msbold mt-8 mb-4 text-white'>Follow Us On</Text>
              <View className='w-full flex-row flex-wrap items-center gap-5'>
                {socials.map((item) => (
                  <TouchableOpacity key={item.key} onPress={() => openLink(item.url)} accessibilityLabel={item.label} hitSlop={8}>
                    {item.icon}
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
      </View>
      <StatusBar style={"light"}/>
    </View>
  )
}

export default SupportScreen
