'use client'

import { useEffect } from 'react'

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error('Erreur globale de l’application', error)
  }, [error])

  return (
    <html lang="fr">
      <body style={{ margin: 0, fontFamily: 'Arial, sans-serif', background: '#fafaf9', color: '#1c1917' }}>
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
          <section style={{ width: '100%', maxWidth: 420, boxSizing: 'border-box', borderRadius: 24, padding: 32, background: '#fff', textAlign: 'center', boxShadow: '0 8px 30px #00000012' }}>
            <div aria-hidden="true" style={{ margin: '0 auto 16px', width: 56, height: 56, display: 'grid', placeItems: 'center', borderRadius: 999, background: '#fffbeb', color: '#b45309', fontSize: 28 }}>!</div>
            <h1 style={{ margin: 0, fontSize: 22 }}>Cette page n’a pas pu s’afficher</h1>
            <p style={{ color: '#57534e', lineHeight: 1.6 }}>Un problème temporaire est survenu. Réessayez ou revenez à l’accueil.</p>
            {error.digest && <p style={{ color: '#a8a29e', fontSize: 12 }}>Référence : {error.digest}</p>}
            <button type="button" onClick={retry} style={{ width: '100%', border: 0, borderRadius: 999, padding: '13px 20px', marginTop: 12, background: '#d97706', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              Réessayer
            </button>
            <button type="button" onClick={() => window.location.assign('/')} style={{ display: 'block', width: '100%', border: 0, padding: '16px 0 0', background: 'transparent', color: '#92400e', fontSize: 14, cursor: 'pointer' }}>
              Retour à l’accueil
            </button>
          </section>
        </main>
      </body>
    </html>
  )
}
