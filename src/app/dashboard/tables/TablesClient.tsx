'use client'
import { useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'

type Table = {
  id?: number
  name: string
  capacity: number
  qr_token: string
  is_active: boolean
}

const EMPTY_TABLE: Table = {
  name: '',
  capacity: 2,
  qr_token: '',
  is_active: true,
}

function generateToken() {
  return (
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 6)
  )
}

type ConfirmAction = {
  type: 'toggle' | 'delete'
  table: Table
}

type PosterAssets = {
  restaurantName: string
  logoUrl: string | null
  foodPhotos: string[]
}

function loadPosterImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = url
  })
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
  ctx.clip()
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight)
  ctx.restore()
}

export default function TablesClient() {
  const supabase = createClient()
  const { profile } = useAuth()
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Table | null>(null)
  const [form, setForm] = useState<Table>(EMPTY_TABLE)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [qrTable, setQrTable] = useState<Table | null>(null)
  const [posterAssets, setPosterAssets] = useState<PosterAssets>({
    restaurantName: 'Le Gourmet',
    logoUrl: null,
    foodPhotos: [],
  })
  const [exportingPoster, setExportingPoster] = useState(false)
  const [posterError, setPosterError] = useState('')
  const qrExportRef = useRef<HTMLCanvasElement>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)

  const isAdmin = profile?.role === 'admin'

  useEffect(() => {
    fetchTables()
    loadPosterAssets()
  }, [])

  async function loadPosterAssets() {
    const [settingsResult, dishesResult] = await Promise.all([
      fetch('/api/settings', { cache: 'no-store' }).then((response) => response.json()).catch(() => ({})),
      supabase.from('dishes').select('images').eq('is_active', true).order('id', { ascending: true }),
    ])
    const settings = settingsResult.settings
    const photos = (dishesResult.data ?? [])
      .flatMap((dish) => Array.isArray(dish.images) ? dish.images : [])
      .filter((url): url is string => typeof url === 'string' && url.length > 0)
      .slice(0, 4)
    setPosterAssets({
      restaurantName: settings?.restaurant_name || 'Le Gourmet',
      logoUrl: settings?.logo_url || null,
      foodPhotos: photos,
    })
  }

  async function fetchTables() {
    setLoading(true)
    const { data, error } = await supabase
      .from('tables')
      .select('*')
      .order('id', { ascending: true })
    if (error) console.error(error)
    else setTables((data ?? []) as Table[])
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ ...EMPTY_TABLE, qr_token: generateToken() })
    setError('')
    setModalOpen(true)
  }

  function openEdit(table: Table) {
    setEditing(table)
    setForm(table)
    setError('')
    setModalOpen(true)
  }

  async function handleSave() {
    if (!isAdmin) return
    setError('')
    if (!form.name.trim()) {
      setError('Le nom de la table est obligatoire.')
      return
    }

    const payload = {
      name: form.name.trim(),
      capacity: Number(form.capacity) || 2,
      qr_token: form.qr_token.trim() || generateToken(),
      is_active: form.is_active,
    }

    setSaving(true)
    const result =
      editing && editing.id
        ? await supabase.from('tables').update(payload).eq('id', editing.id)
        : await supabase.from('tables').insert(payload)

    if (result.error) {
      console.error(result.error)
      setError(result.error.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setModalOpen(false)
    await fetchTables()
  }

  async function confirmToggle() {
    if (!confirmAction || confirmAction.type !== 'toggle') return
    const table = confirmAction.table
    const next = !table.is_active
    setConfirmLoading(true)
    const { error } = await supabase
      .from('tables')
      .update({ is_active: next })
      .eq('id', table.id)
    setConfirmLoading(false)
    if (error) {
      console.error(error)
      alert('Erreur mise à jour')
      return
    }
    setTables((prev) =>
      prev.map((t) => (t.id === table.id ? { ...t, is_active: next } : t))
    )
    setConfirmAction(null)
  }

  async function confirmDelete() {
    if (!confirmAction || confirmAction.type !== 'delete') return
    const table = confirmAction.table
    setConfirmLoading(true)
    const { error } = await supabase
      .from('tables')
      .delete()
      .eq('id', table.id)
    setConfirmLoading(false)
    if (error) {
      console.error(error)
      alert('Erreur suppression')
      return
    }
    setTables((prev) => prev.filter((t) => t.id !== table.id))
    setConfirmAction(null)
  }

  function tableUrl(token: string) {
    if (typeof window === 'undefined') return ''
    return `${window.location.origin}/table/${token}`
  }

  async function downloadTablePoster(table: Table) {
    const qr = qrExportRef.current
    if (!qr) {
      setPosterError('Le QR code est encore en préparation. Réessayez dans un instant.')
      return
    }

    setExportingPoster(true)
    setPosterError('')
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1200
      canvas.height = 1600
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas indisponible')

      ctx.fillStyle = '#14151a'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      const [logo, ...photos] = await Promise.all([
        posterAssets.logoUrl ? loadPosterImage(posterAssets.logoUrl) : Promise.resolve(null),
        ...posterAssets.foodPhotos.map(loadPosterImage),
      ])

      if (logo) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(600, 82, 46, 0, Math.PI * 2)
        ctx.clip()
        const scale = Math.min(82 / logo.width, 82 / logo.height)
        ctx.drawImage(logo, 600 - logo.width * scale / 2, 82 - logo.height * scale / 2, logo.width * scale, logo.height * scale)
        ctx.restore()
      }

      ctx.textAlign = 'center'
      ctx.fillStyle = '#f4b943'
      ctx.font = '700 28px Arial, sans-serif'
      ctx.fillText('BIENVENUE', 600, 170)
      ctx.fillStyle = '#ffffff'
      ctx.font = '800 66px Arial, sans-serif'
      const restaurantName = posterAssets.restaurantName.toLocaleUpperCase('fr-FR')
      ctx.fillText(restaurantName.length > 24 ? `${restaurantName.slice(0, 22)}…` : restaurantName, 600, 250)
      ctx.fillStyle = '#d4d4d8'
      ctx.font = '400 34px Arial, sans-serif'
      ctx.fillText(`COMMANDEZ À LA TABLE ${table.name.toLocaleUpperCase('fr-FR')}`, 600, 305)

      const photoBoxes = [
        { x: 60, y: 360 }, { x: 612, y: 360 },
        { x: 60, y: 800 }, { x: 612, y: 800 },
      ]
      photoBoxes.forEach((box, index) => {
        const photo = photos[index]
        if (photo) {
          drawCover(ctx, photo, box.x, box.y, 528, 408, 28)
        } else {
          ctx.fillStyle = index % 2 === 0 ? '#292a30' : '#202127'
          ctx.beginPath()
          ctx.roundRect(box.x, box.y, 528, 408, 28)
          ctx.fill()
          ctx.fillStyle = '#f4b943'
          ctx.font = '600 30px Arial, sans-serif'
          ctx.textAlign = 'center'
          ctx.fillText(posterAssets.restaurantName, box.x + 264, box.y + 210)
        }
      })

      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.roundRect(60, 1240, 1080, 300, 36)
      ctx.fill()
      ctx.textAlign = 'left'
      ctx.fillStyle = '#171820'
      ctx.font = '800 47px Arial, sans-serif'
      ctx.fillText('SCANNEZ & COMMANDEZ', 105, 1315)
      ctx.fillStyle = '#52525b'
      ctx.font = '400 28px Arial, sans-serif'
      ctx.fillText(`Votre menu, directement à la table ${table.name}`, 105, 1370)
      ctx.font = '400 19px Arial, sans-serif'
      ctx.fillText(tableUrl(table.qr_token), 105, 1430, 660)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(qr, 815, 1252, 270, 270)

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Export PNG indisponible')
      const downloadUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `qr-${table.name.trim().toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`
      link.click()
      URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Échec de création de l’affiche QR', error)
      setPosterError('Impossible de créer l’image. Vérifiez que les images du logo et des plats sont accessibles.')
    } finally {
      setExportingPoster(false)
    }
  }

  return (
    <div className="pb-10">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-gray-900">Gestion des tables</h1>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-700 transition"
          >
            + Nouvelle table
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-center text-gray-500 py-12">Chargement...</p>
      ) : tables.length === 0 ? (
        <p className="text-center text-gray-500 py-12">Aucune table enregistrée.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tables.map((table) => (
            <div
              key={table.id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-bold text-gray-900">{table.name}</h3>
                  <p className="text-xs text-gray-500">{table.capacity} places</p>
                </div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    table.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {table.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="flex justify-center my-3">
                <QRCodeCanvas
                  value={tableUrl(table.qr_token)}
                  size={120}
                  includeMargin
                />
              </div>

              <p className="text-[10px] text-gray-400 break-all mb-3">
                {tableUrl(table.qr_token)}
              </p>

              {isAdmin && (
                <div className="flex gap-2 mt-auto">
                  <button
                    onClick={() => setQrTable(table)}
                    className="flex-1 border border-gray-300 text-gray-700 py-1.5 rounded-lg text-xs font-semibold hover:bg-stone-50 transition"
                  >
                    QR / Lien
                  </button>
                  <button
                    onClick={() => openEdit(table)}
                    className="flex-1 border border-gray-300 text-gray-700 py-1.5 rounded-lg text-xs font-semibold hover:bg-stone-50 transition"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => setConfirmAction({ type: 'toggle', table })}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition ${
                      table.is_active
                        ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                        : 'bg-green-50 text-green-700 hover:bg-green-100'
                    }`}
                  >
                    {table.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    onClick={() => setConfirmAction({ type: 'delete', table })}
                    className="flex-1 bg-red-50 text-red-600 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-100 transition"
                  >
                    Suppr.
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal QR / Lien */}
      {qrTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setQrTable(null)}
          />
          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 text-center">
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              {qrTable.name}
            </h2>
            <p className="text-xs text-gray-500 mb-4">Scanner pour commander</p>
            <div className="flex justify-center mb-4">
              <QRCodeCanvas
                ref={qrExportRef}
                value={tableUrl(qrTable.qr_token)}
                size={480}
                includeMargin
                level="H"
                className="h-[200px] w-[200px]"
              />
            </div>
            <p className="text-[11px] text-gray-500 break-all mb-4">
              {tableUrl(qrTable.qr_token)}
            </p>
            {posterError && <p className="mb-3 text-xs text-red-600">{posterError}</p>}
            <div className="flex gap-2">
              <button
                onClick={() => downloadTablePoster(qrTable)}
                disabled={exportingPoster}
                className="flex-1 bg-amber-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-amber-700 disabled:opacity-60"
              >
                {exportingPoster ? 'Création...' : 'Télécharger l’affiche'}
              </button>
              <button
                onClick={() =>
                  navigator.clipboard.writeText(tableUrl(qrTable.qr_token))
                }
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-xs font-semibold hover:bg-stone-50"
              >
                Copier le lien
              </button>
              <button
                onClick={() => setQrTable(null)}
                className="flex-1 bg-amber-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-amber-700"
              >
                Fermer
              </button>
            </div>
            <p className="mt-3 text-[10px] text-gray-400">Image PNG avec le logo, des photos du menu, le QR code et son lien.</p>
          </div>
        </div>
      )}

      {/* Modal création / édition */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl max-h-[92vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
              <h2 className="font-bold text-gray-900 text-base">
                {editing ? 'Modifier la table' : 'Nouvelle table'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-500 hover:text-gray-800 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {error && (
                <div className="bg-red-50 text-red-600 text-xs p-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Table 1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Capacité
                </label>
                <input
                  type="number"
                  value={form.capacity}
                  onChange={(e) =>
                    setForm({ ...form, capacity: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Token QR
                </label>
                <input
                  type="text"
                  value={form.qr_token}
                  onChange={(e) =>
                    setForm({ ...form, qr_token: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) =>
                    setForm({ ...form, is_active: e.target.checked })
                  }
                />
                Table active
              </label>
            </div>

            <div className="border-t p-4 flex gap-2 shrink-0">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 bg-amber-600 text-white py-2.5 rounded-lg font-semibold hover:bg-amber-700 transition text-sm disabled:opacity-60"
              >
                {saving ? 'Enregistrement...' : editing ? 'Enregistrer' : 'Créer'}
              </button>
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold hover:bg-stone-50 transition text-sm"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmation */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setConfirmAction(null)}
          />
          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 text-center">
            <div className="text-4xl mb-3">
              {confirmAction.type === 'delete'
                ? '🗑️'
                : confirmAction.table.is_active
                ? '⏸️'
                : '✅'}
            </div>
            <h2 className="text-lg font-bold text-gray-900 mb-1">
              {confirmAction.type === 'delete'
                ? 'Supprimer cette table ?'
                : confirmAction.table.is_active
                ? 'Désactiver cette table ?'
                : 'Activer cette table ?'}
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              {confirmAction.type === 'delete'
                ? `« ${confirmAction.table.name} » sera définitivement supprimée.`
                : confirmAction.table.is_active
                ? `« ${confirmAction.table.name} » ne sera plus commandable via son QR.`
                : `« ${confirmAction.table.name} » sera de nouveau commandable.`}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                disabled={confirmLoading}
                className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-lg font-semibold hover:bg-stone-50 transition text-sm"
              >
                Annuler
              </button>
              <button
                onClick={
                  confirmAction.type === 'delete'
                    ? confirmDelete
                    : confirmToggle
                }
                disabled={confirmLoading}
                className={`flex-1 text-white py-2.5 rounded-lg font-semibold transition text-sm disabled:opacity-60 ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : confirmAction.table.is_active
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {confirmLoading
                  ? '...'
                  : confirmAction.type === 'delete'
                  ? 'Supprimer'
                  : confirmAction.table.is_active
                  ? 'Désactiver'
                  : 'Activer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
