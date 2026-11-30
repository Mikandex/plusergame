import { View, Text, Image, ImageSourcePropType, TouchableOpacity } from 'react-native'
import React from 'react'

type Props = {
  image?: ImageSourcePropType
  icon?: React.ReactNode
  label: string
  value?: string
  onPress?: () => void
}

const SupportBox = ({ image, icon, label, value, onPress }: Props) => {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} disabled={!onPress} className='w-full h-24 gap-4 rounded-xl flex-row px-4 items-center bg-charcoal-light'>
      <View className='size-[25px] items-center justify-center'>
        {icon ?? (image ? <Image source={image} width={25} height={25} resizeMode='contain' className='w-full h-full' /> : null)}
      </View>
      <View className='flex-1'>
        <Text className='text-xl font-msbold text-white'>{label}</Text>
        {value ? (
          <Text className='font-lg font-mmedium text-gray' numberOfLines={2}>{value}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  )
}

export default SupportBox
