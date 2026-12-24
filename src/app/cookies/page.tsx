import LegalPageLayout from '@/components/LegalPageLayout'

export const instant = false

export default function CookiesPage() {
  return (
    <LegalPageLayout
      title="Cookies et stockage local"
      intro="Le site n’utilise pas actuellement de cookies publicitaires ni de mesure d’audience. Il utilise des éléments techniques nécessaires à certaines fonctionnalités."
    >
      <section>
        <h2>Cookies d’authentification</h2>
        <p>
          Supabase utilise des cookies de session pour maintenir la connexion du personnel et sécuriser l’accès à l’espace de gestion. Ils sont nécessaires à l’authentification. Si vous les bloquez ou les supprimez, la connexion au tableau de bord peut ne plus fonctionner et vous devrez vous reconnecter.
        </p>
      </section>

      <section>
        <h2>Stockage local des commandes</h2>
        <p>
          Le navigateur conserve les jetons aléatoires nécessaires pour retrouver les commandes passées depuis cet appareil. Cette information est enregistrée dans le stockage local du navigateur, pas dans un cookie. Vous pouvez la supprimer avec « Tout effacer » dans « Mes commandes » ou en effaçant les données du site dans les réglages du navigateur.
        </p>
      </section>

      <section>
        <h2>Notifications du personnel</h2>
        <p>
          Si un membre du personnel autorise les notifications, le navigateur enregistre un abonnement push afin de recevoir les alertes de commandes et de réservations. Cette autorisation peut être retirée dans les réglages de notifications du navigateur. Le site ne demande pas cette autorisation aux clients qui commandent.
        </p>
      </section>

      <section>
        <h2>Gérer les cookies</h2>
        <p>
          Vous pouvez consulter, bloquer ou supprimer les cookies depuis les réglages de votre navigateur. Le blocage des cookies de session empêche l’utilisation de l’espace du personnel. Aucun traceur analytique ou publicitaire optionnel n’est actuellement intégré au site. Si de tels outils sont ajoutés, cette page devra être mise à jour et le choix de l’utilisateur recueilli lorsque la réglementation applicable l’exige.
        </p>
      </section>
    </LegalPageLayout>
  )
}
