'use client';

import React, { useEffect, useState } from 'react';
import {
  FaFacebookF,
  FaTwitter,
  FaYoutube,
  FaLinkedinIn,
  FaInstagram,
  FaGooglePlusG,
  FaPinterestP,
  FaWhatsapp,
} from 'react-icons/fa';
import {
  FiMessageSquare,
  FiEdit,
  FiMail,
  FiPhone,
  FiMapPin,
  FiChevronUp,
} from 'react-icons/fi';
import { fetchFooterData, Page } from '../services/fetchFooterDetails';
import { fetchFrontCmsSettings } from '../services/fetchFrontSettings';
import { fetchTenantContact } from '../services/fetchContactDetails'; 

type SocialLink = {
  platform: string;
  url: string;
};

type FooterData = {
  pages: Page[];
  socialLinks: SocialLink[];
  phone: string;
  email: string;
  address: string;
  name: string;
};

const DEFAULT_CONTACT = {
  phone: '89562423934',
  email: 'mountcarmelmailtest@gmail.com',
  address: '25 Kings Street, CA',
};

export default function Footer() {
  const [data, setData] = useState<FooterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        // Get current user ID from localStorage (or your auth context)
        const userId = parseInt(localStorage.getItem('userId') || '0', 10);
        if (!userId) throw new Error('User ID not found');

        const [pagesRes, cmsSettings, tenantContact] = await Promise.all([
          fetchFooterData(),
          fetchFrontCmsSettings(),
          fetchTenantContact(userId),
        ]);

        // Map CMS social URLs
        const socialLinks: SocialLink[] = [];
        const addLink = (platform: string, url: string) => {
          if (url) socialLinks.push({ platform, url });
        };

        addLink('facebook', cmsSettings.facebook_url);
        addLink('twitter', cmsSettings.twitter_url);
        addLink('youtube', cmsSettings.youtube_url);
        addLink('linkedin', cmsSettings.linkedin_url);
        addLink('instagram', cmsSettings.instagram_url);
        addLink('googleplus', cmsSettings.google_plus_url);
        addLink('pinterest', cmsSettings.pinterest_url);
        addLink('whatsapp', cmsSettings.whatsapp_url);

        setData({
          pages: pagesRes.pages,
          socialLinks,
          phone: tenantContact.phone || DEFAULT_CONTACT.phone,
          email: tenantContact.email || DEFAULT_CONTACT.email,
          address: tenantContact.address || DEFAULT_CONTACT.address,
          name: tenantContact.name || 'Mount Carmel School',
        });
      } catch (e: any) {
        console.error('Footer API error:', e);
        setError(e.message || 'Failed to load footer data');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  if (loading) {
    return (
      <footer className="bg-gray-900 text-white py-12 text-center">
        Loading footer...
      </footer>
    );
  }

  if (error || !data) {
    return (
      <footer className="bg-gray-900 text-white py-12 text-center text-red-400">
        {error || 'No data available'}
      </footer>
    );
  }

  const { pages, socialLinks, phone, email, address,name } = data;

  const iconMap: Record<string, React.ReactNode> = {
    message: <FiMessageSquare />,
    facebook: <FaFacebookF />,
    twitter: <FaTwitter />,
    googleplus: <FaGooglePlusG />,
    youtube: <FaYoutube />,
    linkedin: <FaLinkedinIn />,
    instagram: <FaInstagram />,
    pinterest: <FaPinterestP />,
    whatsapp: <FaWhatsapp />,
  };

  return (
    <footer className="bg-gray-900 text-white overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* Links */}
          <div>
            <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 pb-2 border-b-2 border-red-600 inline-block">
              Links
            </h3>
            <div className="mt-4 sm:mt-6 flex flex-col space-y-1">
              {pages.length > 0 ? (
                pages.map((page) => (
                  <a
                    key={page.id}
                    href={page.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-red-500 transition-colors text-sm"
                  >
                    {page.title}
                  </a>
                ))
              ) : (
                <p className="text-gray-400">No pages available</p>
              )}
            </div>
          </div>

          {/* Follow Us */}
          <div>
            <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 pb-2 border-b-2 border-red-600 inline-block">
              Follow Us
            </h3>
            <div className="mt-4 sm:mt-6 flex gap-2 sm:gap-3 flex-wrap">
              {socialLinks.length > 0 ? (
                socialLinks.map((link, i) => {
                  const icon = iconMap[link.platform.toLowerCase()];
                  if (!icon) return null;
                  return (
                    <a
                      key={i}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-9 h-9 sm:w-10 sm:h-10 border border-white flex items-center justify-center rounded-md hover:bg-red-600 hover:border-red-600 transition-colors"
                    >
                      <span className="text-lg sm:text-xl">{icon}</span>
                    </a>
                  );
                })
              ) : (
                <p className="text-gray-400">No social links</p>
              )}
            </div>
          </div>

          {/* Feedback */}
          <div>
            <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 pb-2 border-b-2 border-red-600 inline-block">
              Feedback
            </h3>
            <div className="mt-4 sm:mt-6">
              <button className="flex items-center gap-2 text-white hover:text-red-500 transition-colors">
                <FiEdit className="w-5 h-5 sm:w-6 sm:h-6" />
                <span className="text-base sm:text-lg">Complain</span>
              </button>
            </div>
          </div>
        </div>

        {/* Contact Info – FROM TENANT */}
        <div className="border-t border-gray-700 mt-8 sm:mt-12 pt-6 sm:pt-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <FiPhone className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-gray-400">Contact</p>
                <p className="text-base sm:text-lg font-semibold truncate">{phone}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <FiMail className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-gray-400">Email Us</p>
                <p className="text-sm sm:text-base lg:text-lg font-semibold truncate">{email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <FiMapPin className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm text-gray-400">Address</p>
                <p className="text-base sm:text-lg font-semibold">{address}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="bg-red-700 py-3 sm:py-4">
        <div className="container mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs sm:text-sm">
            © {name}{new Date().getFullYear()} All rights reserved
          </p>
        </div>
      </div>

      {/* Floating Buttons */}
      <div className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 flex flex-col gap-2 sm:gap-3 z-50">
        <button
          className="w-10 h-10 sm:w-12 sm:h-12 bg-red-600 rounded-full flex items-center justify-center shadow-lg hover:bg-red-700 transition-colors"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="scroll to top"
        >
          <FiChevronUp className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
        <a
          href={`https://wa.me/${phone.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-10 h-10 sm:w-12 sm:h-12 bg-green-500 rounded-full flex items-center justify-center shadow-lg hover:bg-green-600 transition-colors"
          aria-label="whatsapp"
        >
          <FaWhatsapp className="w-5 h-5 sm:w-6 sm:h-6" />
        </a>
      </div>
    </footer>
  );
}