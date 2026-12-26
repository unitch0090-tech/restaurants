'use client'
import { useEffect, useRef } from 'react'
import type { RealtimeChannel } from '@supabase/realtime-js'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/context/AuthContext'

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)))
}

export function usePushNotifications() {
  const { user, profile } = useAuth()
  const supabase = createClient()
  const channelRef = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    if (!user) return
    const userId = user.id

    async function subscribe() {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) return

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') return

      const registration = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready

      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!vapidKey) return

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      }).catch((err) => {
        if (err?.name === 'AbortError' && err?.message?.includes('push service error')) {
          console.warn('[Push] Ce navigateur n\'a pas de service de push (Chromium sans services Google). Utilisez Chrome, Firefox, Edge ou Safari.')
        }
        throw err
      })

      const subJson = subscription.toJSON()

      await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: subJson.endpoint!,
          p256dh: subJson.keys!.p256dh,
          auth: subJson.keys!.auth,
        },
        { onConflict: 'user_id,endpoint' }
      )
    }

    subscribe()
  }, [user, supabase])

  useEffect(() => {
    if (!user || !profile) return
    if (!['admin', 'staff', 'cuisine'].includes(profile.role)) return

    const channel = supabase.channel('staff:notifications', {
      config: { private: true },
    })

    channelRef.current = channel

    supabase.realtime.setAuth().then(() => {
      channel
        .on('broadcast', { event: 'order_created' }, (payload) => {
          const order = payload.payload.record
          new Notification('🆕 Nouvelle commande', {
            body: `Commande #${order.id} — ${order.service_mode} — ${order.total} F CFA`,
            icon: '/app-icon.png?size=192&v=20261226',
          })
        })
        .on('broadcast', { event: 'reservation_created' }, (payload) => {
          const res = payload.payload.record
          new Notification('📅 Nouvelle réservation', {
            body: `${res.customer_name} — ${res.reservation_date} à ${res.reservation_time}`,
            icon: '/app-icon.png?size=192&v=20261226',
          })
        })
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR') console.error('[Realtime] Erreur canal')
        })
    })

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [user, profile, supabase])
}





