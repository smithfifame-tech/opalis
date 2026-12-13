import { assertIpAllowed } from '@/lib/guard';
import { handle, readJson, str } from '@/lib/api';
import { store } from '@/lib/store';
import { getCurrentUser } from '@/lib/auth';
import { clientIp, HttpError, isEmail, rateLimit } from '@/lib/security';
import { sendSimpleEmail } from '@/lib/emails';
import { getSettings } from '@/lib/settings';

/** Formulaires publics : contact, demande de prestation, ouverture de ticket support. */
export const POST = handle(async (req: Request) => {
  await assertIpAllowed(req.headers);
  if (!rateLimit(`form:${clientIp(req.headers)}`, 6, 10 * 60_000)) throw new HttpError(429, 'Trop d’envois. Réessayez plus tard.');
  const b = await readJson<Record<string, unknown>>(req);
  if (str(b.website)) return { ok: true }; // pot de miel anti-robots
  const user = await getCurrentUser();
  const name = str(b.name, 120) || user?.name || '', email = (str(b.email, 200) || user?.email || '').toLowerCase();
  const message = str(b.message, 5000);
  if (name.length < 2) throw new HttpError(422, 'Indiquez votre nom.');
  if (!isEmail(email)) throw new HttpError(422, 'Adresse e-mail invalide.');
  if (message.length < 10) throw new HttpError(422, 'Votre message doit contenir au moins 10 caractères.');
  const settings = await getSettings();

  switch (b.kind) {
    case 'contact': {
      const subject = str(b.subject, 160) || 'Demande générale';
      await store().insert('contact_messages', { name, email, subject, message, read: false });
      await sendSimpleEmail(settings.contact_email, `Contact : ${subject}`, 'Nouveau message', `${name} <${email}>\n\n${message}`, 'admin_contact');
      await sendSimpleEmail(email, 'Nous avons bien reçu votre message', 'Message reçu', `Bonjour ${name},\n\nMerci pour votre message. Notre équipe vous répond sous 24 h ouvrées.`, 'contact_ack');
      return { message: 'Message envoyé. Nous vous répondons sous 24 h ouvrées.' };
    }
    case 'service': {
      const serviceId = str(b.serviceId, 64) || null;
      await store().insert('service_requests', { service_id: serviceId, name, email, phone: str(b.phone, 30) || null, message, budget: str(b.budget, 60) || null, status: 'new' });
      await sendSimpleEmail(email, 'Votre demande de prestation', 'Demande reçue', `Bonjour ${name},\n\nVotre demande a bien été enregistrée. Un expert vous recontacte sous 24 h ouvrées pour cadrer votre besoin et vous adresser un devis.`, 'service_ack');
      return { message: 'Demande envoyée. Un expert vous recontacte sous 24 h ouvrées.' };
    }
    case 'ticket': {
      const subject = str(b.subject, 160);
      if (subject.length < 3) throw new HttpError(422, 'Indiquez un objet.');
      const t = await store().insert('tickets', { user_id: user?.id ?? null, email, subject, status: 'open', priority: b.priority === 'high' ? 'high' : 'normal' });
      await store().insert('ticket_messages', { ticket_id: t.id, author: 'customer', body: message });
      await sendSimpleEmail(email, `Ticket ouvert : ${subject}`, 'Demande de support reçue', `Bonjour ${name},\n\nVotre demande « ${subject} » est enregistrée. Vous serez notifié(e) dès notre réponse.`, 'ticket_ack');
      return { message: 'Ticket créé. Vous serez notifié(e) de notre réponse.', id: t.id };
    }
    case 'ticket_reply': {
      if (!user) throw new HttpError(401, 'Connectez-vous.');
      const t = await store().get('tickets', str(b.ticketId, 64));
      if (!t || t.user_id !== user.id) throw new HttpError(404, 'Ticket introuvable.');
      await store().insert('ticket_messages', { ticket_id: t.id, author: 'customer', body: message });
      await store().update('tickets', { eq: { id: t.id } }, { status: 'open' });
      return { message: 'Réponse envoyée.' };
    }
    default: throw new HttpError(400, 'Formulaire inconnu.');
  }
});
