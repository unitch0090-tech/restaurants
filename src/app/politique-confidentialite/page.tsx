import LegalContact from '@/components/LegalContact'
import LegalPageLayout from '@/components/LegalPageLayout'

export const instant = false

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Politique de confidentialité"
      intro="Cette page explique quelles informations le site utilise pour gérer les commandes, réservations et comptes du personnel."
    >
      <section>
        <h2>Responsable et contact</h2>
        <p>
          Le traitement des données est effectué par l’exploitant du restaurant présenté sur ce site. Pour toute question ou demande relative à vos données, contactez-le à l’adresse suivante :
        </p>
        <LegalContact />
      </section>

      <section>
        <h2>Données utilisées</h2>
        <ul>
          <li>Commandes : nom, téléphone et quartier lorsque nécessaires à la livraison, adresse e-mail du compte connecté, plats, variantes, quantités, montant, mode de service et note.</li>
          <li>Réservations : nom, téléphone, adresse e-mail facultative, date, heure, nombre de personnes, table et note.</li>
          <li>Comptes du personnel : adresse e-mail, nom, rôle, photo de profil et données de connexion nécessaires à l’authentification.</li>
          <li>Notifications du personnel : données techniques d’abonnement push enregistrées après l’autorisation du navigateur.</li>
        </ul>
      </section>

      <section>
        <h2>Pourquoi ces données sont utilisées</h2>
        <p>
          Elles servent à préparer et suivre les commandes, traiter les réservations, contacter le client au sujet de sa demande, gérer les accès du personnel et envoyer les notifications demandées par celui-ci.
        </p>
      </section>

      <section>
        <h2>Services qui traitent les données</h2>
        <p>
          Les données nécessaires au fonctionnement sont traitées par Supabase pour la base de données, l’authentification et le stockage, ainsi que par Render pour l’hébergement de l’application. Les images par défaut de la galerie peuvent être chargées depuis Unsplash. Les notifications push dépendent du navigateur et de son service de notifications.
        </p>
        <p>
          L’accès aux commandes et réservations enregistrées est réservé aux comptes du personnel autorisés. Les jetons de suivi de commande sont conservés dans le navigateur utilisé pour passer la commande.
        </p>
      </section>

      <section>
        <h2>Durée de conservation</h2>
        <p>
          Les commandes et réservations restent dans la base du restaurant jusqu’à leur suppression par un administrateur. Aucun effacement automatique après une durée définie n’est actuellement configuré. Les informations de compte sont conservées tant que le compte du personnel reste actif. Les jetons de suivi enregistrés sur un appareil peuvent être supprimés depuis la page « Mes commandes » ou en effaçant les données du site dans le navigateur.
        </p>
      </section>

      <section>
        <h2>Vos demandes</h2>
        <p>
          Vous pouvez contacter le restaurant pour demander l’accès, la correction ou la suppression des informations liées à votre commande ou réservation, sous réserve des obligations applicables. Indiquez suffisamment de détails pour que l’équipe retrouve la demande, sans envoyer votre mot de passe.
        </p>
      </section>
    </LegalPageLayout>
  )
}
