'use client';

import React from 'react';
import { Navbar } from './shared/navBar';
import Footer from './shared/footer';
import { usePathname } from 'next/navigation';

export default function FrontSiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  
  const pathname = usePathname();

  return (
    <div className="flex flex-col">
      <Navbar />
      <main className={`${pathname=="/FrontSite/pages/examResult" ? "flex-1 mt-6" : "flex-1 mb-15"}`}>{children}</main>
      <Footer />
    </div>
  );
}