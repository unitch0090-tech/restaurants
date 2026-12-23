export async function compressImage(
  file: File,
  options: {
    maxWidth?: number
    maxHeight?: number
    quality?: number
    mimeType?: string
    minSizeToCompress?: number
  } = {}
): Promise<File> {
  const {
    maxWidth = 2000,
    maxHeight = 2000,
    quality = 0.9,          // ✅ Qualité élevée (0.9 = quasi indiscernable)
    mimeType = 'image/webp', // ✅ WebP = meilleur ratio qualité/poids
    minSizeToCompress = 1024 * 1024, // ✅ Ne pas compresser les images < 1 Mo
  } = options

  // Si l'image est déjà légère, on la garde telle quelle
  if (file.size < minSizeToCompress) return file

  const imageUrl = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = imageUrl
    await img.decode()

    const { naturalWidth: width, naturalHeight: height } = img
    if (width === 0 || height === 0) throw new Error('Dimensions invalides')

    // ✅ Ne jamais agrandir : scale <= 1
    const scale = Math.min(1, maxWidth / width, maxHeight / height)
    const targetWidth = Math.max(1, Math.round(width * scale))
    const targetHeight = Math.max(1, Math.round(height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D non disponible')

    // ✅ Qualité de rééchantillonnage maximale
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

    // ✅ Compression avec qualité contrôlée
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Échec compression'))),
        mimeType,
        quality
      )
    })

    // ✅ Si le résultat est plus gros que l'original, on garde l'original
    if (blob.size >= file.size) return file

    return new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), {
      type: mimeType,
      lastModified: Date.now(),
    })
  } finally {
    URL.revokeObjectURL(imageUrl)
  }
}
