'use client'
import { useEffect, useState } from 'react'

export default function LegalContact() {
  const [email, setEmail] = useState('contact@legourmet.fr')
  const [address, setAddress] = useState('')

  useEffect(() => {
    fetch('/api/settings', { cache: 'no-store' })
      .then((response) => response.json())
      .then((json) => {
        if (json.settings?.contact_email) setEmail(json.settings.contact_email)
        if (json.settings?.contact_address) setAddress(json.settings.contact_address)
      })
      .catch(() => {})
  }, [])

  return (
    <div>
      <a className="font-medium text-amber-700 underline" href={`mailto:${email}`}>{email}</a>
      {address && <p className="mt-1">{address}</p>}
    </div>
  )
}
