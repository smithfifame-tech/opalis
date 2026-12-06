import { FavoritesClient } from './FavoritesClient';

export const metadata = { title: 'Mes favoris', robots: { index: false } };

export default function FavoritesPage() {
  return <FavoritesClient />;
}
