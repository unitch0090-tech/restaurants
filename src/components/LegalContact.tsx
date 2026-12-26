'use client'
import { usePublicSettings } from '@/context/PublicSettingsContext'

export default function LegalContact() {
  const settings = usePublicSettings()
  const email = (settings.contact_email as string) ?? 'contact@legourmet.fr'
  const address = (settings.contact_address as string) ?? ''

  return (
    <div>
      <a className="font-medium text-amber-700 underline" href={`mailto:${email}`}>{email}</a>
      {address && <p className="mt-1">{address}</p>}
    </div>
  )
}
