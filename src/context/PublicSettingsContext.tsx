'use client'

import { createContext, useContext } from 'react'

export type PublicSettings = Record<string, unknown>

const PublicSettingsContext = createContext<PublicSettings>({})

export function PublicSettingsProvider({
  settings,
  children,
}: {
  settings: PublicSettings
  children: React.ReactNode
}) {
  return (
    <PublicSettingsContext.Provider value={settings}>
      {children}
    </PublicSettingsContext.Provider>
  )
}

export function usePublicSettings() {
  return useContext(PublicSettingsContext)
}
