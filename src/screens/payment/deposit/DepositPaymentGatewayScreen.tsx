import { ActivityIndicator, Dimensions, Text, TouchableOpacity, View } from 'react-native'
import React, { useRef, useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { WebView } from 'react-native-webview'
import Ionicons from '@expo/vector-icons/Ionicons'
import getWallet from '@/utils/WalletApi'
import { axiosClient } from '@/globalApi'

const { height, width } = Dimensions.get('window')
const CALLBACK_ORIGIN = 'https://buzzycash.viaspark.site/payment/callback'

function asQueryUrl(url: string) {
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return url.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:/, 'https:')
}

function queryParam(url: string, key: string) {
  try {
    return decodeURIComponent(new URL(asQueryUrl(url)).searchParams.get(key) || '')
  } catch {
    const match = url.match(new RegExp(`[?&]${key}=([^&]+)`, 'i'))
    return match ? decodeURIComponent(match[1]) : ''
  }
}

function isCustomReturn(url: string) {
  const lower = url.toLowerCase()
  return (
    lower.startsWith('buzzycash://') ||
    lower.startsWith('plusergame://') ||
    lower.startsWith('exp+') ||
    lower.includes('://goto')
  )
}

const DepositPaymentGatewayScreen = () => {
  const params = useLocalSearchParams() as {
    paylink?: string | string[]
    reference?: string | string[]
    transaction_reference?: string | string[]
    amount?: string | string[]
  }
  const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)
  const paylink = first(params.paylink)
  const reference = first(params.reference) || ''
  const transactionReference = first(params.transaction_reference) || ''
  const merchantCallbackUrl =
    // The callback looks the order up with Nomba, so it needs Nomba's order reference.
    `${CALLBACK_ORIGIN}?orderReference=${encodeURIComponent(reference || transactionReference)}` +
    (reference ? `&orderId=${encodeURIComponent(reference)}` : '')
  const [currentUri, setCurrentUri] = useState(paylink || '')
  const [visible, setVisible] = useState(false)
  const settled = useRef(false)

  const finish = async (url: string) => {
    if (settled.current) return
    settled.current = true
    const urlStatus = queryParam(url, 'status').toLowerCase()
    const urlReason = queryParam(url, 'reason').toLowerCase()
    const failedHint = urlStatus.includes('fail') || urlStatus.includes('cancel') || urlStatus.includes('error')

    await getWallet(true)

    let paymentStatus = ''
    let paidAt = ''
    let creditedAmount = first(params.amount) || ''
    try {
      const list = await axiosClient.get('/transactions/?limit=20&page=1')
      const txs = list.data?.transactions || []
      const match = txs.find((row: { id?: string; reference?: string; transaction_reference?: string }) =>
        row.reference === reference ||
        row.transaction_reference === transactionReference ||
        row.id === reference,
      )
      paymentStatus = String(match?.payment_status || '')
      paidAt = String(match?.paid_at || '')
      if (match?.amount != null) creditedAmount = String(match.amount)
    } catch {
      // Receipt still shows the return URL status if the list request fails.
    }

    const credited = paymentStatus.toLowerCase() === 'successful'
    const outcome = failedHint || !credited ? 'failed' : 'success'

    router.replace({
      pathname:
        outcome === 'success'
          ? '/(protected)/(routes)/SuccessfulDepositReceipt'
          : '/(protected)/(routes)/FailedDepositReceipt',
      params: {
        reference,
        transaction_reference: transactionReference,
        amount: creditedAmount,
        outcome,
        payment_status: paymentStatus || urlReason || urlStatus,
        paid_at: paidAt,
      },
    })
  }

  return (
    <SafeAreaView className="h-full flex-1" style={{ backgroundColor: '#0F1115' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: '#2A303B', backgroundColor: '#161A21', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: 'Montserrat-Bold', fontSize: 16, color: '#fff' }}>Secure payment</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Ionicons name="lock-closed" size={11} color="#22C55E" />
            <Text style={{ fontFamily: 'Montserrat-Medium', fontSize: 12, color: '#9CA3AF' }}>Checkout by Nomba</Text>
          </View>
        </View>
      </View>

      {currentUri ? (
        <WebView
          source={{ uri: currentUri }}
          originWhitelist={['*']}
          setSupportMultipleWindows={true}
          javaScriptEnabled
          onOpenWindow={(event) => {
            const targetUrl = event.nativeEvent.targetUrl
            if (targetUrl) setCurrentUri(targetUrl)
          }}
          onLoadStart={() => setVisible(true)}
          onLoadEnd={() => setVisible(false)}
          onShouldStartLoadWithRequest={(req) => {
            if (isCustomReturn(req.url)) {
              void finish(req.url)
              return false
            }
            return true
          }}
        />
      ) : null}

      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setCurrentUri(merchantCallbackUrl)}
          style={{ height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: '#D4AF37', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}
        >
          <Ionicons name="checkmark-done" size={18} color="#D4AF37" />
          <Text style={{ fontFamily: 'Montserrat-SemiBold', fontSize: 15, color: '#D4AF37' }}>I&apos;ve paid, confirm my deposit</Text>
        </TouchableOpacity>
      </View>

      {visible ? (
        <ActivityIndicator
          size="large"
          color="#D4AF37"
          style={{ position: 'absolute', top: height / 2, left: width / 2 }}
        />
      ) : null}
    </SafeAreaView>
  )
}

export default DepositPaymentGatewayScreen
