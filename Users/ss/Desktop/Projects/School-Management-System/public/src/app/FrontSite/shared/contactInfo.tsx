'use client';

import React, { useEffect, useState } from 'react';
import {
  Mail,
  MessageCircle,
  Facebook,
  Twitter,
  Globe,
  Youtube,
  Linkedin,
  Instagram,
} from 'lucide-react';
import { PiPinterestLogo } from 'react-icons/pi';
import {
  fetchFrontCmsSettings,
  FrontCmsSettings,
  isCmsCacheLoaded,
} from '@/app/FrontSite/services/fetchFrontSettings';
import { fetchTenantContact } from '@/app/FrontSite/services/fetchContactDetails'; // <-- NEW

/* --------------------------------------------------------------
   Icon map
   -------------------------------------------------------------- */
   const ICON_MAP: Record<string, React.ReactNode> = {
    whatsapp: <MessageCircle size={18} />,
    facebook: <Facebook size={18} />,
    twitter: <Twitter size={18} />,
    google_plus: <Globe size={18} />,
    youtube: <Youtube size={18} />,
    linkedin: <Linkedin size={18} />,
    instagram: <Instagram size={18} />,
    pinterest: <PiPinterestLogo size={18} />,
  };

interface SocialLink {
  icon: React.ReactNode;
  url: string;
  label: string;
}

interface ContactInfoBarProps {
  fallbackEmail?: string;
  backgroundColor?: string;
  textColor?: string;
}

export const ContactInfoBar = ({
  fallbackEmail = 'mountcarmelmailtest@gmail.com',
  backgroundColor: propBg = '#c2185b',
  textColor: propTxt = '#ffffff',
}: ContactInfoBarProps) => {
  const [settings, setSettings] = useState<FrontCmsSettings | null>(null);
  const [tenantEmail, setTenantEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        // 1. Load CMS settings
        const cmsData = await fetchFrontCmsSettings();
        if (!cancelled) setSettings(cmsData);

        // 2. Load tenant email (only if CMS is not enabled or missing email)
        const userId = localStorage.getItem('userId');
        if (userId) {
          const contact = await fetchTenantContact(Number(userId));
          if (!cancelled) setTenantEmail(contact.email);
        }
      } catch (e: any) {
        if (!cancelled) {
          console.error('ContactInfoBar – load error:', e);
          setError(e?.message ?? 'Failed to load data');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (isCmsCacheLoaded()) {
      load();
    } else {
      load();
    }

    return () => {
      cancelled = true;
    };
  }, []);

     const socialLinks: SocialLink[] = React.useMemo(() => {
      if (!settings) return [];
    
      const links: SocialLink[] = [];
      const add = (key: keyof FrontCmsSettings, iconKey: string, label: string) => {
        const url = settings[key] as string;
        if (url && url.trim() && url !== '#') {
          links.push({ icon: ICON_MAP[iconKey], url: url.trim(), label });
        }
      };
    
      // Add ALL supported platforms
      add('facebook_url', 'facebook', 'Facebook');
      add('twitter_url', 'twitter', 'Twitter');
      add('whatsapp_url', 'whatsapp', 'WhatsApp');
      add('youtube_url', 'youtube', 'YouTube');
      add('google_plus_url', 'google_plus', 'Google+');
      add('linkedin_url', 'linkedin', 'LinkedIn');
      add('instagram_url', 'instagram', 'Instagram');
      add('pinterest_url', 'pinterest', 'Pinterest');
    
      return links;
    }, [settings]);

  const cmsEnabled = settings?.front_cms_enabled === true;
  const cmsEmail = (settings as any)?.contact_email;

  const displayEmail =
    cmsEnabled && cmsEmail
      ? cmsEmail
      : tenantEmail || fallbackEmail;

  const bgColor = cmsEnabled
    ? (settings as any).background_color ?? propBg
    : propBg;

  const txtColor = cmsEnabled
    ? (settings as any).text_color ?? propTxt
    : propTxt;

  if (loading) {
    return (
      <div className="w-full py-2 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: bgColor }}>
        <div className="max-w-7xl mx-auto text-sm" style={{ color: txtColor }}>
          Loading…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full py-2 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: bgColor }}>
        <div className="max-w-7xl mx-auto text-sm" style={{ color: txtColor }}>
          {error}
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full py-2 px-4 sm:px-6 lg:px-8"
      style={{ backgroundColor: bgColor }}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">

        <div className="flex items-center gap-2 text-sm sm:text-base">
          <Mail size={16} className="flex-shrink-0" style={{ color: txtColor }} />
          <a
            href={`mailto:${displayEmail}`}
            className="font-medium truncate max-w-[200px] sm:max-w-none"
            style={{ color: txtColor }}
          >
            {displayEmail}
          </a>
        </div>

        {socialLinks.length > 0 && (
          <div className="flex items-center gap-3 sm:gap-4">
            <span
              className="hidden sm:inline text-sm font-medium"
              style={{ color: txtColor }}
            >
              Follow Us
            </span>

            <div className="flex items-center gap-2 sm:gap-3">
              {socialLinks.map((social, idx) => (
                <a
                  key={idx}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="p-1.5 rounded-full hover:bg-black hover:bg-opacity-20 transition-all duration-200"
                  style={{ color: txtColor }}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};