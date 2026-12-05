/* Photographies (Unsplash, licence Unsplash) — affichées en duotone violet via la classe .duotone. */
const u = (id: string, w = 1400, h?: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=80`;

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
