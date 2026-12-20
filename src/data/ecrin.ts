/**
 * Écrin des case studies : le produit en ordinateur et en téléphone, et une
 * démo pilotée en 5 étapes. Chaque étape montre un écran réel (capture du
 * site en ligne), le geste du visiteur, ce que le site mesure ou appelle à ce
 * moment, et ce que fait le serveur. Les événements et les routes viennent
 * des repos des projets.
 */

export interface EcrinStep {
  /** Écran du téléphone. */
  img: string
  title: string
  text: string
  /** Défilement de l'écran, en px de la largeur de référence (`w`). */
  off?: number
  /** Point touché, en px de la largeur de référence ; absent : aucun geste. */
  x?: number
  y?: number
  /** Feuille de confirmation rejouée par-dessus l'écran. */
  sheet?: boolean
  ev: [string, string]
  srv: [string, string]
}

export interface Ecrin {
  /** Largeur de référence des captures mobiles, en px. */
  w: number
  /** Capture mobile longue qui défile (toutes les étapes sur la même image). */
  long?: { h: number }
  desk: { src: string; w: number; h: number }
  floats: [string, string][]
  /** Chapitres libres : défilement (0 à 1) sur une capture longue. */
  chapters?: [string, number][]
  console: { title: string; badge: string; color: string }
  intro: string
  steps: EcrinStep[]
}

const ENA = '/ecrin/ena-mobile.webp'

export const ECRINS: Record<string, Ecrin> = {
  'ena-s-kitchen': {
    w: 375,
    long: { h: 5166 },
    desk: { src: '/ecrin/ena-desktop.webp', w: 1200, h: 3794 },
    floats: [
      ['Stock de Noël', '15 bûches, compteur en direct'],
      ['Prix', 'Toujours recalculés côté serveur'],
      ['Mesure', 'Sans cookie, canaux /qr /insta /wa'],
    ],
    chapters: [
      ['Campagne de Noël', 0],
      ['La carte traiteur', 0.167],
      ['Ajouter 20 pièces', 0.3],
      ['Création sur devis', 0.7],
    ],
    console: { title: 'mesure · en direct', badge: '0 cookie', color: '#7fd1a8' },
    intro: 'Le produit se joue comme un visiteur. À côté, ce que le site mesure à chaque geste, et ce que fait le serveur.',
    steps: [
      { img: ENA, title: 'Arrivée par le flyer', text: 'Le QR code ouvre la campagne de Noël.', off: 0, x: 195, y: 620, ev: ['arrivee', 'canal : /qr (flyer)'], srv: ['Le canal est compté', 'Flyer, Instagram et WhatsApp ont chacun leur adresse et leur compteur, sans identifiant de visiteur.'] },
      { img: ENA, title: 'La carte traiteur', text: 'Filtres de régime, 20 pièces minimum.', off: 861, x: 75, y: 1099, ev: ['pageview', '/ · mesure sans cookie'], srv: ['Une page vue, rien de plus', 'La mesure d’audience ne pose aucun cookie et ne garde aucune donnée personnelle.'] },
      { img: ENA, title: 'Ajouter 20 pièces', text: 'Le panier reste sur l’appareil.', off: 1300, x: 300, y: 1551, ev: ['panier', '+20 Le bao laqué · non envoyé'], srv: ['Rien n’est envoyé', 'Panier et favoris vivent dans le navigateur. Le serveur ne voit la commande qu’à l’envoi.'] },
      { img: ENA, title: 'Ouvrir le formulaire', text: 'Création sur devis ou commande.', off: 3500, x: 290, y: 3812, ev: ['formulaire_ouvert', 'étape clé · compteur du jour'], srv: ['Une étape clé comptée', 'Le serveur additionne les moments clés par jour, lisibles dans l’espace traiteur.'] },
      { img: ENA, title: 'Demande envoyée', text: 'Le traiteur décide, rien n’est prélevé.', off: 3500, sheet: true, ev: ['demande_envoyee', 'référence attribuée'], srv: ['Total recalculé : 32,00 €', 'Le navigateur n’envoie que les quantités. Le serveur recalcule 20 × 1,60 € lui-même.'] },
    ],
  },

  'clubs-compagnon': {
    w: 390,
    desk: { src: '/captures/clubs-compagnon.webp', w: 1600, h: 1000 },
    floats: [
      ['Compte', 'Connexion Discord'],
      ['Vote', 'Une voix par membre'],
      ['Budget', '10 fonctions sur 12'],
    ],
    console: { title: 'réseau · en direct', badge: 'API Vercel', color: '#8fb8f2' },
    intro: 'Le club comme le voit un membre. À côté, les vrais appels à l’API, et ce que le serveur garde pour lui.',
    steps: [
      { img: '/ecrin/foodball-1.webp', title: 'Le tableau de bord', text: 'Dernier match, classement, série en cours.', x: 113, y: 826, ev: ['GET /api/club', 'club + tendance du niveau sur 30 j'], srv: ['Une seule source', 'Les stats remontent du jeu et sont rangées dans Postgres, la même base pour tous les écrans.'] },
      { img: '/ecrin/foodball-2.webp', title: 'Les matchs', text: 'Filtrés par résultat, en un geste.', x: 160, y: 360, ev: ['GET /api/matches?limit=10', 'les 10 derniers, de 1 à 50'], srv: ['Une requête bornée', 'La liste est limitée côté serveur : on demande entre 1 et 50 matchs, jamais toute la base.'] },
      { img: '/ecrin/foodball-3.webp', title: 'La feuille de match', text: 'Score, tirs, niveau rival, notes.', ev: ['GET /api/matches/5481', 'un match et ses notes'], srv: ['La lecture reste libre', 'Tout le monde consulte. Écrire une note ou voter demande un compte.'] },
      { img: '/ecrin/foodball-3.webp', title: 'Se connecter avec Discord', text: 'Pour noter, voter, rejoindre son profil.', x: 130, y: 394, ev: ['GET /api/auth/discord', 'OAuth2 · scope identify'], srv: ['Les droits viennent du serveur', 'Aucun pseudo ni rôle envoyé par le navigateur ne donne de droits. Session signée de 30 jours.'] },
      { img: '/ecrin/foodball-5.webp', title: 'Le bilan du club', text: 'Victoires, nuls, défaites, moyennes.', ev: ['navigation /club/bilan', 'interface servie hors ligne'], srv: ['Rien de privé en cache', 'L’app s’ouvre hors connexion, mais aucune réponse d’API n’est gardée dans le cache.'] },
    ],
  },

  'the-bitter': {
    w: 390,
    desk: { src: '/captures/the-bitter.webp', w: 1600, h: 1000 },
    floats: [
      ['Consentement', 'Rien chargé avant un oui'],
      ['Notation', '4 critères, notes au dixième'],
      ['En production', '12 comptes réels'],
    ],
    console: { title: 'mesure · consentement', badge: 'refusé', color: '#f0a46b' },
    intro: 'Le visiteur refuse la mesure. À côté, ce que l’app n’envoie pas, et pourquoi elle marche quand même.',
    steps: [
      { img: '/ecrin/bitter-1.webp', title: 'Le consentement', text: 'Rien n’est chargé avant la réponse.', x: 114, y: 704, ev: ['consentement', 'refusé · GA4 et PostHog non chargés'], srv: ['Rien avant un oui', 'Les scripts de mesure ne se chargent qu’après un accord. Refuser ne retire aucune fonctionnalité.'] },
      { img: '/ecrin/bitter-2.webp', title: 'L’accueil', text: 'Google, e-mail, ou découvrir d’abord.', x: 200, y: 728, ev: ['$pageview', 'bloqué · pas de consentement'], srv: ['La mesure devient muette', 'Sans accord, chaque appel de mesure ne fait rien : aucun envoi, aucune file d’attente.'] },
      { img: '/ecrin/bitter-3.webp', title: 'Noter ce qu’on regarde', text: 'Quatre critères, ou une seule note.', x: 186, y: 792, ev: ['aucun envoi', 'la note reste dans l’app'], srv: ['Une note au dixième', 'Scénario, visuel, jeu et son sont stockés au dixième, sur l’appareil puis sur le compte.'] },
      { img: '/ecrin/bitter-4.webp', title: 'Le cinéma se partage', text: 'Espaces, invitations, séances à deux.', x: 220, y: 792, ev: ['watch_invite_sent', 'bloqué · partirait après un oui'], srv: ['Inviter sans l’app', 'Une invitation part par lien, même vers quelqu’un qui n’a pas encore l’app.'] },
      { img: '/ecrin/bitter-5.webp', title: 'Tout est à portée', text: 'Explorer, calendrier, séries, stats.', ev: ['$pageview', 'bloqué · consentement refusé'], srv: ['Aucune clé dans le navigateur', 'Les appels au modèle IA passent par une fonction serveur qui garde la clé.'] },
    ],
  },
}
