/* Photographies (Unsplash, licence Unsplash) — affichées en duotone violet via la classe .duotone. */
const u = (id: string, w = 1400, h?: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=80`;

/* Fonds des sections de l'accueil (affichés atténués en noir et blanc teinté violet) */
export const SECTION_BG = {
  categories: u('photo-1524995997946-a1c2e315a42f', 1800, 1000),
  how: u('photo-1758611972971-1c8b9c6d7822', 1800, 1000),
  finder: u('photo-1612299273045-362a39972259', 1800, 1100),
  featured: u('photo-1497032628192-86f99bcd76bc', 1800, 1000),
  bestsellers: u('photo-1499750310107-5fef28a66643', 1800, 1000),
  courses: u('photo-1625690303837-654c9666d2d0', 1800, 1100),
  services: u('photo-1573164573938-c9a3db2e84ff', 1800, 1000),
  why: u('photo-1594077810908-9ffd89d704ac', 1800, 1000),
  testimonials: u('photo-1530698060343-ae5da1a26d7f', 1800, 1000),
  faq: u('photo-1518655048521-f130df041f66', 1800, 1000),
  newsletter: u('photo-1726690330713-18c0c0efbdc0', 1800, 1000),
  sponsored: u('photo-1593425546383-260c8b86730b', 1800, 1000),
};

export const PHOTOS = {
  hero: { src: u('photo-1604933762021-54a5858c9832', 2000, 1300), alt: 'Femme travaillant sur un ordinateur portable', credit: 'Daniel Thomas' },
  learner: { src: u('photo-1573496773780-0e1010b19882', 1200, 900), alt: 'Femme travaillant sur un ordinateur portable', credit: 'Christina @ wocintechchat.com' },
  headphones: { src: u('photo-1573495626973-cb9627497345', 1200, 900), alt: 'Personne suivant une formation avec un casque', credit: 'Christina @ wocintechchat.com' },
  laptop: { src: u('photo-1484807352052-23338990c6c6', 1200, 800), alt: 'Mains sur un clavier d’ordinateur portable', credit: 'Sergey Zolkin' },
  desk: { src: u('photo-1581837565439-ff14b5fa55da', 1400, 900), alt: 'Espace de travail minimaliste', credit: 'Orange Chen' },
  desk2: { src: u('photo-1563118490-a6fbac646b50', 1200, 800), alt: 'Ordinateur portable sur un bureau', credit: 'rupixen' },
  team: { src: u('photo-1573497619860-6d82917e4ec8', 1400, 900), alt: 'Équipe en réunion de travail', credit: 'Christina @ wocintechchat.com' },
  team2: { src: u('photo-1573167582108-000d05b2faad', 1200, 800), alt: 'Personnes collaborant autour d’une table', credit: 'Christina @ wocintechchat.com' },
  team3: { src: u('photo-1573165662973-4ab3cf3d3508', 1200, 800), alt: 'Équipe travaillant près d’une fenêtre', credit: 'Christina @ wocintechchat.com' },
};

/* Vidéo d'accueil — Mixkit, licence gratuite « Mixkit Stock Video Free License » (usage commercial autorisé).
   Entrepreneuse au téléphone dans un bureau moderne. L'image sert de remplacement sur mobile et si la vidéo ne se charge pas. */
export const HERO_VIDEO = {
  src: 'https://assets.mixkit.co/active_storage/video_items/100324/1722991194/100324-video-720.mp4',
  poster: 'https://assets.mixkit.co/active_storage/video_items/100324/1722991194/100324-video-thumb-720-0.jpg',
  mobile: u('photo-1573496773780-0e1010b19882', 1000, 1400),
};

/* Images de fond des en-têtes de pages (assombries par un dégradé pour la lisibilité). */
export const PAGE_BG = {
  boutique: u('photo-1573164573938-c9a3db2e84ff', 2000, 900),
  formations: u('photo-1573495626973-cb9627497345', 2000, 900),
  services: u('photo-1573497619860-6d82917e4ec8', 2000, 900),
  vendeurs: u('photo-1573167582108-000d05b2faad', 2000, 900),
  apropos: u('photo-1573165662973-4ab3cf3d3508', 2000, 900),
  contact: u('photo-1573496773780-0e1010b19882', 2000, 900),
  vendre: u('photo-1594077810908-9ffd89d704ac', 2000, 900),
  panier: u('photo-1563118490-a6fbac646b50', 2000, 900),
  compte: u('photo-1581837565439-ff14b5fa55da', 2000, 900),
  reseaux: u('photo-1586953208448-b95a79798f07', 2000, 900),
};
