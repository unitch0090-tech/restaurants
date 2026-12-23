export default function Testimonials() {
  const items = [
    { name: 'Awa D.', text: 'Un repas délicieux et un service rapide !' },
    { name: 'Moussa K.', text: 'Les meilleures grillades de la ville.' },
    { name: 'Fatou S.', text: 'Commande en ligne simple et livraison ponctuelle.' },
  ]
  return (
    <section className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4">
        <h2 className="text-3xl font-bold text-stone-900 text-center mb-10">Avis clients</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {items.map((t, i) => (
            <div key={i} className="bg-stone-50 rounded-2xl p-6">
              <p className="text-stone-700 italic">&quot;{t.text}&quot;</p>
              <p className="mt-4 font-semibold text-amber-700">— {t.name}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
