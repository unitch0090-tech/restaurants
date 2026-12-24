'use client'
import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function ForgotPasswordClient() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const redirectTo = `${window.location.origin}/auth/callback?next=/set-password`
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })

    setLoading(false)
    if (resetError) {
      setError('Impossible d’envoyer le lien pour le moment. Vérifiez la configuration e-mail puis réessayez.')
      console.error('Échec de demande de réinitialisation', resetError)
      return
    }
    setSent(true)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow">
        <h1 className="text-2xl font-bold mb-2 text-center">Mot de passe oublié</h1>
        {sent ? (
          <p className="text-sm text-stone-600 text-center mt-4">
            Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé. Consultez votre boîte mail.
          </p>
        ) : (
          <>
            <p className="text-sm text-stone-600 text-center mb-5">
              Saisissez l’adresse e-mail de votre compte pour recevoir un lien.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                autoComplete="email"
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
                required
              />
              {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-600 text-white py-3 rounded-full font-semibold hover:bg-amber-700 disabled:opacity-50"
              >
                {loading ? 'Envoi...' : 'Envoyer le lien'}
              </button>
            </form>
          </>
        )}
        <p className="text-center text-xs text-stone-400 mt-5">
          <Link href="/login" className="hover:text-stone-600">← Retour à la connexion</Link>
        </p>
      </div>
    </div>
  )
}
