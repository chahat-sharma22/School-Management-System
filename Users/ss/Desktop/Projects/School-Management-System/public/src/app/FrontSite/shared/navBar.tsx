'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Phone, ShoppingCart, ChevronDown } from 'lucide-react';
import { SlidingNewsBar } from './latestNews';
import { ContactInfoBar } from './contactInfo';
import { fetchPages, PagesData } from "@/shared/services/frontCMS/Pages/page";
import { fetchFrontCmsSettings } from "@/app/FrontSite/services/fetchFrontSettings";
import { fetchTenantContact } from "@/app/FrontSite/services/fetchContactDetails";

interface NavLink {
  label: string;
  href: string;
  highlight?: boolean;
  submenu?: NavLink[];
}

interface NavbarProps {
  navLinks?: NavLink[];
  phoneNumber?: string;
  currency?: string;
  onLogout?: () => void;
}

const defaultStaticLinks: NavLink[] = [
  { label: 'Home', href: '/FrontSite/Pages/Home' },
  { label: 'Exam Result', href: '/FrontSite/Pages/examResult' },
  { label: 'Annual Calendar', href: '/FrontSite/Pages/annualCalendar' },
  { label: 'About Us', href: '/about-us' },
  {
    label: 'Academics',
    href: '#',
    submenu: [
      { label: 'Curriculum', href: '/academics/curriculum' },
      { label: 'Faculty', href: '/academics/faculty' },
    ],
  },
  { label: 'Gallery', href: '/FrontSite/Pages/gallery' },
  { label: 'Events', href: '/events' },
  { label: 'News', href: '/FrontSite/Pages/news' },
  { label: 'Contact', href: '/FrontSite/Pages/contactUs' },
];

export const Navbar = ({
  navLinks: propNavLinks,
  phoneNumber: propPhoneNumber,
  currency = 'USD',
  onLogout = () => {},
}: NavbarProps) => {
  const [apiLinks, setApiLinks] = useState<NavLink[]>([]);
  const [logoUrl, setLogoUrl] = useState<string>('/App-logo2.png');
  const [isRectangular, setIsRectangular] = useState<boolean>(false);   // true = wide banner
  const [tenantPhone, setTenantPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);

  /* --------------------------------------------------------------- */
  /*  Load CMS settings, pages and tenant contact                    */
  /* --------------------------------------------------------------- */
  useEffect(() => {
    async function loadData() {
      try {
        // 1. CMS Settings – logo URL
        const cmsSettings = await fetchFrontCmsSettings();
        if (cmsSettings.logo_url) {
          setLogoUrl(cmsSettings.logo_url);
        }

        // 2. Dynamic pages
        const pages: PagesData[] = await fetchPages();
        const dynamicLinks: NavLink[] = pages.map(p => ({
          label: p.title,
          href: `${p.url}`,
        }));
        setApiLinks(dynamicLinks);

        // 3. Tenant phone (if not overridden)
        if (!propPhoneNumber) {
          const userId = localStorage.getItem("userId");
          if (userId) {
            const contact = await fetchTenantContact(Number(userId));
            setTenantPhone(contact.phone);
          }
        }
      } catch (e) {
        console.error('Failed to load navbar data', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [propPhoneNumber]);

  /* --------------------------------------------------------------- */
  /*  Detect image shape once it finishes loading                     */
  /* --------------------------------------------------------------- */
  const handleLogoLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const ratio = img.naturalWidth / img.naturalHeight;
    // Consider it rectangular if width > 1.8× height
    setIsRectangular(ratio > 1.8);
  };

  const displayPhoneNumber = propPhoneNumber || tenantPhone || '8956242393';
  const finalLinks: NavLink[] = propNavLinks
    ? [...apiLinks, ...propNavLinks]
    : [...apiLinks, ...defaultStaticLinks];

  return (
    <>
      <SlidingNewsBar speed={20} />
      <ContactInfoBar />
      <nav className="w-full bg-white shadow-lg">
        <div className="border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">

            {/* ---------- LOGO ---------- */}
            <div className="flex items-center">
              {isRectangular ? (
                /* ---- Rectangular (wide) logo ---- */
                <div className="h-16 flex items-center">
                  <Image
                    src={logoUrl}
                    alt="School Logo"
                    width={240}
                    height={64}
                    className="h-full w-auto object-contain"
                    onError={() => setLogoUrl('/App-logo2.png')}
                    onLoad={handleLogoLoad}
                    priority
                  />
                </div>
              ) : (
                /* ---- Circular (square/small) logo ---- */
                <div className="w-16 h-16 rounded-full bg-red-900 flex items-center justify-center overflow-hidden border-4 border-white shadow-md">
                  <Image
                    src={logoUrl}
                    alt="School Logo"
                    width={64}
                    height={64}
                    className="w-full h-full object-contain"
                    onError={() => setLogoUrl('/App-logo2.png')}
                    onLoad={handleLogoLoad}
                    priority
                  />
                </div>
              )}
            </div>

            {/* ---------- RIGHT SIDE ---------- */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-red-900 flex items-center justify-center">
                  <Phone size={16} className="text-red-900" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Call Us</p>
                  <p className="text-sm font-semibold text-gray-800">{displayPhoneNumber}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 px-3 py-1 border-2 border-red-900 rounded-full">
                <span className="text-sm font-semibold text-red-900">{currency}</span>
              </div>

              <div className="cursor-pointer p-2 hover:bg-gray-100 rounded-full transition">
                <ShoppingCart size={20} className="text-gray-700" />
              </div>

              <button
                onClick={onLogout}
                className="px-6 py-2 bg-red-900 text-white rounded-full font-semibold text-sm hover:bg-red-800 transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* ---------- NAVIGATION LINKS ---------- */}
        <div className="max-w-6xl mx-auto px-4">
          {loading ? (
            <div className="py-4 text-center text-sm text-gray-600">Loading menu…</div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 py-0">
              {finalLinks.map((link, idx) => (
                <div
                  key={idx}
                  className="relative group flex-shrink-0"
                  onMouseEnter={() => link.submenu && setOpenSubmenu(link.label)}
                  onMouseLeave={() => setOpenSubmenu(null)}
                >
                  <Link
                    href={link.href}
                    className={`py-4 font-medium text-sm whitespace-nowrap flex items-center transition ${
                      link.highlight
                        ? 'text-red-600 border-t-2 border-red-600'
                        : 'text-gray-800 hover:text-red-600'
                    }`}
                  >
                    {link.label}
                    {link.submenu && <ChevronDown size={16} className="ml-1" />}
                  </Link>

                  {link.submenu && openSubmenu === link.label && (
                    <div className="absolute left-0 mt-0 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-50">
                      {link.submenu.map((sub, subIdx) => (
                        <Link
                          key={subIdx}
                          href={sub.href}
                          className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 first:rounded-t-md last:rounded-b-md transition"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </nav>
    </>
  );
};