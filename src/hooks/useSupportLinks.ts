import { useEffect, useState } from 'react'
import { axiosClient } from '@/globalApi'
import { SUPPORT_LINKS } from '@/constants/data'

export type SupportLinks = {
  tutorialVideoUrl: string
  supportPhone: string
  supportEmail: string
  whatsapp: string
  social: {
    facebook: string
    instagram: string
    x: string
    linkedin: string
    tiktok: string
    youtube: string
    telegram: string
  }
}

const FALLBACK: SupportLinks = {
  whatsapp: '',
  ...SUPPORT_LINKS,
  social: { youtube: '', telegram: '', ...SUPPORT_LINKS.social },
}

const pick = (remote: unknown, local: string) => (typeof remote === 'string' && remote.trim() ? remote.trim() : local)

// Admins set the contact details and social links in the admin panel; the app loads them
// once per session so a new handle or number shows up without a new app build.
let cached: SupportLinks | null = null
let inflight: Promise<SupportLinks> | null = null

function loadSupportLinks(): Promise<SupportLinks> {
  if (cached) return Promise.resolve(cached)
  if (!inflight) {
    inflight = axiosClient
      .get('/support/contact')
      .then((res) => {
        const d = res.data?.data ?? {}
        const s = d.social ?? {}
        cached = {
          tutorialVideoUrl: pick(d.tutorialVideoUrl, FALLBACK.tutorialVideoUrl),
          supportPhone: pick(d.supportPhone, FALLBACK.supportPhone),
          supportEmail: pick(d.supportEmail, FALLBACK.supportEmail),
          whatsapp: pick(d.whatsapp, FALLBACK.whatsapp),
          social: {
            facebook: pick(s.facebook, FALLBACK.social.facebook),
            instagram: pick(s.instagram, FALLBACK.social.instagram),
            x: pick(s.x, FALLBACK.social.x),
            linkedin: pick(s.linkedin, FALLBACK.social.linkedin),
            tiktok: pick(s.tiktok, FALLBACK.social.tiktok),
            youtube: pick(s.youtube, FALLBACK.social.youtube),
            telegram: pick(s.telegram, FALLBACK.social.telegram),
          },
        }
        return cached
      })
      .catch(() => FALLBACK)
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

export default function useSupportLinks() {
  const [links, setLinks] = useState<SupportLinks>(cached ?? FALLBACK)
  const [loading, setLoading] = useState(!cached)
  useEffect(() => {
    let alive = true
    loadSupportLinks().then((l) => {
      if (alive) {
        setLinks(l)
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [])
  return { links, loading }
}
