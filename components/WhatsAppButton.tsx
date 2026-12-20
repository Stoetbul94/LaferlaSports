import { WHATSAPP_URL } from '@/lib/contact-info';
import WhatsAppIcon from './WhatsAppIcon';

/** Floating chat button shown on every page. Sits below the sticky header (z-50). */
export default function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp (opens in a new tab)"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#128C7E] text-white shadow-lg transition-colors hover:bg-[#075E54] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-dark"
    >
      <WhatsAppIcon className="h-8 w-8" />
    </a>
  );
}
