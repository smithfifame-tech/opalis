import { redirect } from 'next/navigation';

/* Ancienne page « Page Facebook » : remplacée par « Mes réseaux sociaux » (tous les réseaux au même endroit). */
export default function SellerFacebookRedirect() { redirect('/vendeur/reseaux'); }
