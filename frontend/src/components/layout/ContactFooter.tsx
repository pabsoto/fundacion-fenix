import { useTranslation } from 'react-i18next';
import { Lock, Mail } from 'lucide-react';
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WhatsAppIcon,
} from '@/components/ui/icons';
import { FOOTER_LINKS } from '@/lib/constants';
import { DoodleIcon } from '@/components/ui/DoodleIcon';
import { useInstitutionalContent } from '@/hooks/useInstitutionalContent';
import { usePublicContacts } from '@/hooks/usePublicContacts';
import type { ContactChannelType } from '@/services/contacts.service';

const socialBtn =
  'flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-negro bg-crema text-negro';

export function ContactFooter() {
  const { t } = useTranslation();
  const { text, visible } = useInstitutionalContent();
  const { contacts } = usePublicContacts();
  const socialIcons: Partial<Record<ContactChannelType, typeof FacebookIcon>> = {
    facebook: FacebookIcon,
    instagram: InstagramIcon,
    tiktok: TikTokIcon,
    whatsapp: WhatsAppIcon,
  };
  const email = contacts.find((contact) => contact.tipo === 'email');
  const socialContacts = contacts.filter((contact) => contact.tipo !== 'email');

  return (
    <footer className="relative overflow-hidden bg-amarillo">
      <DoodleIcon
        name="bowl"
        rotate={14}
        className="absolute top-2 right-1 size-[104px] md:top-6 md:right-4 md:size-[210px]"
      />
      <DoodleIcon
        name="carrier"
        rotate={-16}
        className="absolute -bottom-4 -left-8 size-[104px] md:bottom-2 md:-left-10 md:size-[210px]"
      />
      <div className="relative z-10 mx-auto flex max-w-[1200px] flex-col gap-14 px-6 pb-12 pt-24 lg:px-8">
        <div className="flex flex-col items-start gap-10 lg:flex-row lg:items-center lg:gap-20">
          <div className="flex min-w-0 flex-1 flex-col gap-7">
            {visible('contacto_footer') && (
              <>
                <h2 className="t-section text-negro">{text('contacto_footer', 'titulo')}</h2>
                <p className="t-heading-md text-negro">{text('contacto_footer')}</p>
              </>
            )}

            <div className="flex gap-4">
              {socialContacts.map((contact) => {
                const Icon = socialIcons[contact.tipo];
                if (!Icon) return null;
                return (
                  <a
                    key={contact.tipo}
                    href={contact.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t(`footer.${contact.tipo}`)}
                    className={socialBtn}
                  >
                    <Icon className="h-[26px] w-[26px]" />
                  </a>
                );
              })}
            </div>

            {email && (
              <a href={email.url} className="inline-flex items-center gap-3 text-negro">
                <Mail className="h-6 w-6 shrink-0" aria-hidden />
                <span className="t-body-lg underline underline-offset-2">
                  {email.url.replace(/^mailto:/, '')}
                </span>
              </a>
            )}
          </div>

          <div className="mx-auto flex size-[220px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-negro bg-blanco sm:size-[300px] lg:mx-0">
            <img
              src="/images/logo-fundacion-fenix.svg"
              alt={t('footer.brand')}
              width={1019}
              height={1019}
              className="size-[192px] object-contain sm:size-[264px]"
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-linea pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1">
            <p className="t-small text-negro">{t('footer.copyright')}</p>
            {/* Acceso discreto al panel: solo un candado, sin texto visible. */}
            <a
              href="/admin/login"
              rel="nofollow"
              aria-label={t('footer.admin_access')}
              title={t('footer.admin_access')}
              className="inline-flex size-11 items-center justify-center text-negro/60 transition-colors hover:text-negro focus-visible:text-negro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-negro"
            >
              <Lock className="size-4" aria-hidden />
            </a>
          </div>
          <nav aria-label={t('nav.label')} className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.labelKey}
                href={`#${link.targetId}`}
                className="t-small min-h-11 inline-flex items-center text-negro"
              >
                {t(link.labelKey)}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
