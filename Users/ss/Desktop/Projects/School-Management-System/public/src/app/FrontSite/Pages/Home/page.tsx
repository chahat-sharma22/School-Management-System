"use client";
import React from 'react'
import SlidingBanner from '../../shared/components/sliddingBanner';
import CoursesCarousel from '../../shared/components/coursesCarousel';
import InfoStrip from "../../shared/components/infoStrip"
import AboutUsSection from '../../shared/components/accordianAboutUs';
import StaffSection from '../../shared/components/staffSection';
import TestimonialsSection from '../../shared/components/testimonialSection';
import HeroSection from '../../shared/components/infoSection';
import AchievementsSection from '../../shared/components/achievementSection';
export default function page() {
    return (
        <div>
        <SlidingBanner />
        <InfoStrip />
        <HeroSection />
        <AboutUsSection />
        <CoursesCarousel />
        <AchievementsSection />
        <StaffSection />
        <TestimonialsSection/>
    </div>
  )
}
