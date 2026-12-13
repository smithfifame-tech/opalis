/** Logo officiel de WhatsApp (bibliothèque Simple Icons), coloré par la couleur du texte. */
export function WhatsAppIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <span aria-hidden className={`inline-block shrink-0 bg-current ${className}`}
      style={{ width: size, height: size, WebkitMask: 'url(https://cdn.jsdelivr.net/npm/simple-icons@9.21.0/icons/whatsapp.svg) center/contain no-repeat', mask: 'url(https://cdn.jsdelivr.net/npm/simple-icons@9.21.0/icons/whatsapp.svg) center/contain no-repeat' }} />
  );
}
