"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from "next/font/google";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-great-vibes",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
});

type Lang = "az" | "ru" | "en" | "tr";
type BranchName = "Port Baku" | "Nərimanov" | "Gənclik";
type GenderType = "female" | "male";
type CategoryKey =
  | "nails"
  | "facial"
  | "hair"
  | "makeup"
  | "brows"
  | "massage"
  | "laser"
  | "ink";

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface SpecialistProfile {
  id: string;
  name: string;
  gender: GenderType;
  role: Record<Lang, string>;
  serviceTitle: Record<Lang, string>;
  category: CategoryKey;
  branch: BranchName;
  priceAzn: number;
  durationMin: number;
  experienceYears: number;
  languages: string[];
  rating: number;
  bio: Record<Lang, string>;
  photo: string;
  fallbackPhoto: string;
  portfolioPhotos: string[];
  certificateCode: string;
  certificateIssuer: string;
  reviews: ReviewItem[];
}

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const BRANCHES: BranchName[] = ["Port Baku", "Nərimanov", "Gənclik"];

const CATEGORIES: { key: CategoryKey; label: Record<Lang, string> }[] = [
  { key: "nails", label: { az: "Dırnaq", ru: "Ногти", en: "Nails", tr: "Tırnak" } },
  { key: "facial", label: { az: "Üz Baxımı", ru: "Уход за лицом", en: "Facial Care", tr: "Yüz Bakımı" } },
  { key: "hair", label: { az: "Saç", ru: "Волосы", en: "Hair", tr: "Saç" } },
  { key: "makeup", label: { az: "Makiyaj & Düzüm", ru: "Макияж и укладка", en: "Makeup & Styling", tr: "Makyaj & Düzüm" } },
  { key: "brows", label: { az: "Qaş & Kiprik", ru: "Брови и ресницы", en: "Brows & Lashes", tr: "Kaş & Kirpik" } },
  { key: "massage", label: { az: "Masaj", ru: "Массаж", en: "Massage", tr: "Masaj" } },
  { key: "laser", label: { az: "Lazer & Estetik", ru: "Лазер и эстетика", en: "Laser & Esthetics", tr: "Lazer & Estetik" } },
  { key: "ink", label: { az: "Pirsinq & Tatu", ru: "Пирсинг и тату", en: "Piercing & Tattoo", tr: "Piercing & Dövme" } },
];

// Hər mütəxəssis üçün 1-ə-1 unikal portret (24 qadın + 8 kişi = 32 fərqli şəkil)
const SPECIALIST_PORTRAITS_BY_ID: Record<string, string> = {
  // Qadın ustalar (24)
  "pb-nails-1": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=85",
  "pb-nails-2": "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=85",
  "pb-nails-3": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=85",
  "pb-facial-1": "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=800&q=85",
  "pb-facial-2": "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=800&q=85",
  "pb-hair-2": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=85",
  "pb-makeup-1": "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=85",
  "pb-brows-1": "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=800&q=85",
  "pb-laser-1": "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=800&q=85",
  "nr-nails-1": "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=85",
  "nr-nails-2": "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=800&q=85",
  "nr-facial-1": "https://images.unsplash.com/photo-1502685104226-ee32379fefbe?auto=format&fit=crop&w=800&q=85",
  "nr-hair-2": "https://images.unsplash.com/photo-1499952127939-9bbf5af6c51c?auto=format&fit=crop&w=800&q=85",
  "nr-makeup-1": "https://olay.az/storage/41227/conversions/1678809331_fotojet-6-webp.webp",
  "nr-makeup-2": "https://images.unsplash.com/photo-1517365830460-955ce3ccd263?auto=format&fit=crop&w=800&q=85",
  "nr-brows-1": "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=800&q=85",
  "nr-laser-1": "https://images.faberlic.com/imo/transform/profile=w3168/product/1001742454961_17624350343.jpg",
  "gn-nails-1": "https://images.unsplash.com/photo-1485875437342-9b39470b3d95?auto=format&fit=crop&w=800&q=85",
  "gn-nails-2": "https://images.unsplash.com/photo-1479936343636-73cdc5aae0c3?auto=format&fit=crop&w=800&q=85",
  "gn-facial-1": "https://images.unsplash.com/photo-1546961329-78bef0414d7c?auto=format&fit=crop&w=800&q=85",
  "gn-hair-1": "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=85",
  "gn-makeup-1": "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?auto=format&fit=crop&w=800&q=85",
  "gn-brows-1": "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85",
  "gn-laser-1": "https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=800&q=85",

  // Kişi ustalar (8)
  "pb-hair-1": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=85",
  "pb-massage-1": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=85",
  "pb-ink-1": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=85",
  "nr-hair-1": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=85",
  "nr-massage-1": "https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&w=800&q=85",
  "gn-hair-2": "https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=800&q=85",
  "gn-massage-1": "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=800&q=85",
  "gn-ink-1": "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=85",
};

// Hər mütəxəssis üçün başqa ustanın şəklinə DÜŞMƏYƏN fərdi ehtiyat portret (SVG data URI)
function createUniqueFallbackPortrait(name: string, gender: GenderType): string {
  const initials = name
    .replace(/^Dr\.\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();
  const accent = gender === "male" ? "#dfb974" : "#f0d8a8";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#14362d"/><circle cx="200" cy="200" r="142" fill="none" stroke="${accent}" stroke-width="4" stroke-opacity="0.7"/><text x="200" y="224" text-anchor="middle" fill="#fff4d4" font-family="Georgia, serif" font-size="96" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const UNIQUE_WORK_PHOTOS_BY_ID: Record<string, string> = {
  "pb-nails-1": "https://cdn.shopify.com/s/files/1/0308/7296/1068/files/Image_Galss_nails_1.jpg?v=1749637321",
  "pb-nails-2": "https://images.squarespace-cdn.com/content/v1/65f2104e2760132eb8b48556/7a0b70ff-e98d-416b-9d64-c0f0e0d3a0a7/Classic+French+Wedding+Nails.JPG",
  "pb-nails-3": "https://refreshdayspa.ca/wp-content/uploads/2023/01/shutterstock_532250035-scaled.jpg",
  "pb-facial-1": "https://images.everydayhealth.com/images/skin-beauty/what-is-a-hydrafacial-722x406.jpg?sfvrsn=86f24a91_5",
  "pb-facial-2": "https://afacial.at/wp-content/uploads/2026/09/hydrafacial-behandlung-wien.jpg",
  "pb-hair-1": "https://hairxpressionssalon.com/wp-content/uploads/2025/09/brazilian-blowout-houston.jpg",
  "pb-hair-2": "https://hairbarnyc.com/wp-content/uploads/2026/10/hair-bar-nyc-premium-blowout-hair-close-up.webp",
  "pb-makeup-1": "https://www.makeupbyanab.com/wp-content/uploads/2019/02/Makeup-by-Ana-B-How-to-become-a-professional-makeup-artist-960x636.jpg",
  "pb-brows-1": "https://saza.ca/wp-content/uploads/2025/08/brow-closeup-05.jpg",
  "pb-massage-1": "https://www.alexandrahouse.org.uk/wp-content/uploads/2022/10/Massage-hero.jpg",
  "pb-laser-1": "https://divaclinic.ae/wp-content/uploads/2026/11/diva-post-laser-hair-removal-sessions.jpg",
  "pb-ink-1": "https://images.unsplash.com/photo-1775135922264-f5833df6d475?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
  "nr-nails-1": "https://cdn.scratchmagazine.co.uk/wp-content/uploads/2026/07/Ariana-Nevoienna-fish-French-tips-nail-art-design-2-1-768x1024.jpeg",
  "nr-nails-2": "https://glossynailsloungesavannah.com/wp-content/uploads/2025/02/wellmanicured-hand-displays-elegant-light-beige-nails-with-one-glittering-gold-accent-nail-background-features-festive-shimmering-decorations-creating-celebratory-atmosphere-1024x683.jpg",
  "nr-facial-1": "https://www.vidawellnessandbeauty.com/wp-content/uploads/2024/07/Ava_Treatment_Face_2518_1.png",
  "nr-hair-1": "https://www.matrix.com/-/media/project/loreal/brand-sites/matrix/americas/us_usmx/blog-information/blogs/hairstyles/hair-cutting-and-hair-styling-terms-and-definitions/scissors-cut-girls-hair-brunette.jpg",
  "nr-hair-2": "https://www.imagehairlondon.co.uk/images/image-london/blog/before-after-keratin-treatment-image-london-jpg-1200w.webp",
  "nr-makeup-1": "https://nima.edu/wp-content/uploads/2022/08/makeup.jpg",
  "nr-makeup-2": "https://davidasalonny.com/wp-content/uploads/2026/10/blowout-hair-nyc-smooth-voluminous-waves.jpg-scaled.jpg",
  "nr-brows-1": "https://www.lashjoy.com/cdn/shop/files/Lift_Lami_2048x.jpg?v=1756714653",
  "nr-massage-1": "https://media.post.rvohealth.io/wp-content/uploads/2019/02/massage-1200x628-facebook.jpg",
  "nr-laser-1": "https://theaestheticscentre.com/wp-content/uploads/2026/08/a-woman-getting-a-hair-laser-removal.jpeg",
  "gn-nails-1": "https://berelax.com/wp-content/uploads/2025/02/hand-spa-treatment-philip-martins-937x1024.webp",
  "gn-nails-2": "https://aesthetebeauty.co.uk/wp-content/uploads/2026/04/gel-polish-manicure-close-up-dundee.jpg",
  "gn-facial-1": "https://veinandcosmetics.com/wp-content/uploads/2020/11/5-steps-of-a-hydrafacial-800x800.jpg",
  "gn-hair-1": "https://dolcevitasalons.com/wp-content/uploads/2025/08/IMG_4196-scaled.jpg",
  "gn-hair-2": "https://images.squarespace-cdn.com/content/v1/58dec4913a0411f57a1e3ae2/33414c78-b738-4b5b-989c-a8b903ccf039/freya-salon-mar2022-68.jpeg",
  "gn-makeup-1": "https://salonziba.com/wp-content/uploads/2019/02/1-1.jpg",
  "gn-brows-1": "https://thebrowfixx.com/wp-content/uploads/2024/06/Brow-Lamination-Service-at-The-Brow-Fixx-Salon.jpeg",
  "gn-massage-1": "https://aroniadayspa.com/wp-content/uploads/2025/05/8.png",
  "gn-laser-1": "https://ramskinclinic.in/wp-content/uploads/2026/09/laser-hair-removal.webp",
  "gn-ink-1": "https://skinkandy.com/cdn/shop/articles/SK-0_65-200984.jpg?v=1748415349&width=1200",
};

const WORK_FALLBACK_PHOTO =
  "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=85";

const CATEGORY_WORK_POOLS: Record<CategoryKey, string[]> = {
  nails: [
    "https://cdn.shopify.com/s/files/1/0308/7296/1068/files/Image_Galss_nails_1.jpg?v=1749637321",
    "https://images.squarespace-cdn.com/content/v1/65f2104e2760132eb8b48556/7a0b70ff-e98d-416b-9d64-c0f0e0d3a0a7/Classic+French+Wedding+Nails.JPG",
    "https://refreshdayspa.ca/wp-content/uploads/2023/01/shutterstock_532250035-scaled.jpg",
    "https://cdn.scratchmagazine.co.uk/wp-content/uploads/2026/07/Ariana-Nevoienna-fish-French-tips-nail-art-design-2-1-768x1024.jpeg",
    "https://glossynailsloungesavannah.com/wp-content/uploads/2025/02/wellmanicured-hand-displays-elegant-light-beige-nails-with-one-glittering-gold-accent-nail-background-features-festive-shimmering-decorations-creating-celebratory-atmosphere-1024x683.jpg",
    "https://berelax.com/wp-content/uploads/2025/02/hand-spa-treatment-philip-martins-937x1024.webp",
    "https://aesthetebeauty.co.uk/wp-content/uploads/2026/04/gel-polish-manicure-close-up-dundee.jpg",
  ],
  facial: [
    "https://images.everydayhealth.com/images/skin-beauty/what-is-a-hydrafacial-722x406.jpg?sfvrsn=86f24a91_5",
    "https://afacial.at/wp-content/uploads/2026/09/hydrafacial-behandlung-wien.jpg",
    "https://www.vidawellnessandbeauty.com/wp-content/uploads/2024/07/Ava_Treatment_Face_2518_1.png",
    "https://veinandcosmetics.com/wp-content/uploads/2020/11/5-steps-of-a-hydrafacial-800x800.jpg",
  ],
  hair: [
    "https://hairxpressionssalon.com/wp-content/uploads/2025/09/brazilian-blowout-houston.jpg",
    "https://hairbarnyc.com/wp-content/uploads/2026/10/hair-bar-nyc-premium-blowout-hair-close-up.webp",
    "https://www.matrix.com/-/media/project/loreal/brand-sites/matrix/americas/us_usmx/blog-information/blogs/hairstyles/hair-cutting-and-hair-styling-terms-and-definitions/scissors-cut-girls-hair-brunette.jpg",
    "https://www.imagehairlondon.co.uk/images/image-london/blog/before-after-keratin-treatment-image-london-jpg-1200w.webp",
    "https://dolcevitasalons.com/wp-content/uploads/2025/08/IMG_4196-scaled.jpg",
    "https://images.squarespace-cdn.com/content/v1/58dec4913a0411f57a1e3ae2/33414c78-b738-4b5b-989c-a8b903ccf039/freya-salon-mar2022-68.jpeg",
  ],
  makeup: [
    "https://www.makeupbyanab.com/wp-content/uploads/2019/02/Makeup-by-Ana-B-How-to-become-a-professional-makeup-artist-960x636.jpg",
    "https://nima.edu/wp-content/uploads/2022/08/makeup.jpg",
    "https://davidasalonny.com/wp-content/uploads/2026/10/blowout-hair-nyc-smooth-voluminous-waves.jpg-scaled.jpg",
    "https://salonziba.com/wp-content/uploads/2019/02/1-1.jpg",
  ],
  brows: [
    "https://saza.ca/wp-content/uploads/2025/08/brow-closeup-05.jpg",
    "https://www.lashjoy.com/cdn/shop/files/Lift_Lami_2048x.jpg?v=1756714653",
    "https://thebrowfixx.com/wp-content/uploads/2024/06/Brow-Lamination-Service-at-The-Brow-Fixx-Salon.jpeg",
    WORK_FALLBACK_PHOTO,
  ],
  massage: [
    "https://www.alexandrahouse.org.uk/wp-content/uploads/2022/10/Massage-hero.jpg",
    "https://media.post.rvohealth.io/wp-content/uploads/2019/02/massage-1200x628-facebook.jpg",
    "https://aroniadayspa.com/wp-content/uploads/2025/05/8.png",
    WORK_FALLBACK_PHOTO,
  ],
  laser: [
    "https://divaclinic.ae/wp-content/uploads/2026/11/diva-post-laser-hair-removal-sessions.jpg",
    "https://theaestheticscentre.com/wp-content/uploads/2026/08/a-woman-getting-a-hair-laser-removal.jpeg",
    "https://ramskinclinic.in/wp-content/uploads/2026/09/laser-hair-removal.webp",
    WORK_FALLBACK_PHOTO,
  ],
  ink: [
    "https://images.unsplash.com/photo-1775135922264-f5833df6d475?fm=jpg&q=60&w=3000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://skinkandy.com/cdn/shop/articles/SK-0_65-200984.jpg?v=1748415349&width=1200",
    WORK_FALLBACK_PHOTO,
  ],
};

function buildPortfolioPhotos(id: string, category: CategoryKey, idx: number): string[] {
  const primary = UNIQUE_WORK_PHOTOS_BY_ID[id] || WORK_FALLBACK_PHOTO;
  const pool = CATEGORY_WORK_POOLS[category] || [WORK_FALLBACK_PHOTO];
  const result: string[] = [primary];

  for (let offset = 0; result.length < 4 && offset < pool.length * 2; offset++) {
    const candidate = pool[(idx + offset) % pool.length];
    if (!result.includes(candidate)) result.push(candidate);
  }
  while (result.length < 4) result.push(WORK_FALLBACK_PHOTO);
  return result;
}

const UI_TEXT: Record<
  Lang,
  {
    nav: { home: string; salons: string; services: string; specialists: string; cards: string; guide: string; contact: string };
    account: string; pageTitleLeft: string; pageTitleStar: string; pageTitleRight: string; pageSub: string;
    specialistsWord: string; branchLabel: string; allBranches: string; specialtyLabel: string; allSpecialties: string;
    priceFilterLabel: string; durationFilterLabel: string; anyLimit: string; resetFilters: string; minUnit: string;
    expSuffix: string; bookBtn: string; worksCertReviewBtn: string; tabWorks: string; tabCert: string; tabReviews: string;
    prevWork: string; nextWork: string; certTag: string; formTitle: string; namePlaceholder: string;
    commentPlaceholder: string; submitReview: string; reviewSaved: string; reviewsHeading: string; footerText: string;
    scoreLabels: Record<number, string>;
  }
> = {
  az: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə Kartı", guide: "Bələdçi", contact: "Əlaqələr" },
    account: "Hesabım", pageTitleLeft: "Rosēa Mütəxəssisləri", pageTitleStar: "✦", pageTitleRight: "Zərif Ustalar",
    pageSub: "Hər usta yalnız öz filialında çalışır: Port Baku, Nərimanov və Gənclik üzrə əl işi, sertifikat və rəylər",
    specialistsWord: "mütəxəssis", branchLabel: "Filial", allBranches: "Hamısı", specialtyLabel: "İxtisas", allSpecialties: "Hamısı",
    priceFilterLabel: "Maks. qiymət", durationFilterLabel: "Maks. müddət", anyLimit: "Limitsiz", resetFilters: "Sıfırla",
    minUnit: "dəq", expSuffix: "il təcrübə", bookBtn: "Rezerv Et", worksCertReviewBtn: "Əl İşi & Rəy",
    tabWorks: "Əl İşi", tabCert: "Sertifikat", tabReviews: "Rəylər & Xal", prevWork: "Əvvəlki iş", nextWork: "Növbəti iş",
    certTag: "ATELYE SERTİFİKATI", formTitle: "Rəy və 5 Üzərindən Xal Verin", namePlaceholder: "Adınız və Soyadınız",
    commentPlaceholder: "Mütəxəssis və əl işi haqqında rəyinizi yazın...", submitReview: "Rəyi Göndər",
    reviewSaved: "✦ Rəyiniz əlavə olundu və orta xal yeniləndi.", reviewsHeading: "Müştəri Rəyləri",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
    scoreLabels: { 1: "1 / 5 · Zəif", 2: "2 / 5 · Qənaətbəxş", 3: "3 / 5 · Yaxşı", 4: "4 / 5 · Çox Yaxşı", 5: "5 / 5 · Mükəmməl" },
  },
  ru: {
    nav: { home: "Главная", salons: "Салоны", services: "Услуги", specialists: "Специалисты", cards: "VIP и Подарочные карты", guide: "Гид", contact: "Контакты" },
    account: "Кабинет", pageTitleLeft: "Специалисты Rosēa", pageTitleStar: "✦", pageTitleRight: "Мастера Стиля",
    pageSub: "Каждый мастер закреплён за одним филиалом (Port Baku, Нариманов или Гянджлик): работы, сертификаты и отзывы",
    specialistsWord: "специалистов", branchLabel: "Филиал", allBranches: "Все", specialtyLabel: "Направление", allSpecialties: "Все",
    priceFilterLabel: "Макс. цена", durationFilterLabel: "Макс. время", anyLimit: "Любое", resetFilters: "Сбросить",
    minUnit: "мин", expSuffix: "лет опыта", bookBtn: "Записаться", worksCertReviewBtn: "Работа и Отзыв",
    tabWorks: "Работа мастера", tabCert: "Сертификат", tabReviews: "Отзывы и Балл", prevWork: "Назад", nextWork: "Вперёд",
    certTag: "СЕРТИФИКАТ АТЕЛЬЕ", formTitle: "Оставьте Отзыв и Оценку из 5", namePlaceholder: "Ваше имя и фамилия",
    commentPlaceholder: "Напишите ваш отзыв о работе мастера...", submitReview: "Отправить отзыв",
    reviewSaved: "✦ Отзыв сохранён, средний балл обновлён.", reviewsHeading: "Отзывы клиентов",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
    scoreLabels: { 1: "1 / 5 · Слабо", 2: "2 / 5 · Нормально", 3: "3 / 5 · Хорошо", 4: "4 / 5 · Отлично", 5: "5 / 5 · Превосходно" },
  },
  en: {
    nav: { home: "Home", salons: "Salons", services: "Services", specialists: "Specialists", cards: "VIP & Gift Cards", guide: "Guide", contact: "Contact" },
    account: "Account", pageTitleLeft: "Rosēa Specialists", pageTitleStar: "✦", pageTitleRight: "Signature Artisans",
    pageSub: "Every specialist works at one dedicated branch (Port Baku, Narimanov, or Ganjlik) with work photos, certificates, and reviews",
    specialistsWord: "specialists", branchLabel: "Branch", allBranches: "All", specialtyLabel: "Specialty", allSpecialties: "All",
    priceFilterLabel: "Max price", durationFilterLabel: "Max duration", anyLimit: "Any", resetFilters: "Reset",
    minUnit: "min", expSuffix: "yrs exp", bookBtn: "Book Now", worksCertReviewBtn: "Work & Reviews",
    tabWorks: "Signature Work", tabCert: "Certificate", tabReviews: "Reviews & Score", prevWork: "Previous", nextWork: "Next",
    certTag: "ATELIER CERTIFICATE", formTitle: "Leave a Review & Score Out of 5", namePlaceholder: "Your Full Name",
    commentPlaceholder: "Write your review about this specialist's work...", submitReview: "Submit Review",
    reviewSaved: "✦ Your review has been added and the score updated.", reviewsHeading: "Client Reviews",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
    scoreLabels: { 1: "1 / 5 · Fair", 2: "2 / 5 · Okay", 3: "3 / 5 · Good", 4: "4 / 5 · Very Good", 5: "5 / 5 · Exceptional" },
  },
  tr: {
    nav: { home: "Ana Sayfa", salons: "Salonlar", services: "Hizmetler", specialists: "Uzmanlar", cards: "VIP & Hediye Kartı", guide: "Rehber", contact: "İletişim" },
    account: "Hesabım", pageTitleLeft: "Rosēa Uzmanları", pageTitleStar: "✦", pageTitleRight: "Zarif Ustalar",
    pageSub: "Her uzman yalnızca kendi şubesinde görev alır (Port Baku, Nerimanov veya Gençlik): el işi, sertifika ve yorumlar",
    specialistsWord: "uzman", branchLabel: "Şube", allBranches: "Tümü", specialtyLabel: "Uzmanlık", allSpecialties: "Tümü",
    priceFilterLabel: "Maks. fiyat", durationFilterLabel: "Maks. süre", anyLimit: "Limitsiz", resetFilters: "Sıfırla",
    minUnit: "dk", expSuffix: "yıl deneyim", bookBtn: "Rezerve Et", worksCertReviewBtn: "El İşi & Yorum",
    tabWorks: "El İşi", tabCert: "Sertifika", tabReviews: "Yorum & Puan", prevWork: "Önceki", nextWork: "Sonraki",
    certTag: "ATÖLYE SERTİFİKASI", formTitle: "Yorum ve 5 Üzerinden Puan Verin", namePlaceholder: "Adınız ve Soyadınız",
    commentPlaceholder: "Uzman ve çalışması hakkındaki yorumunuzu yazın...", submitReview: "Yorumu Gönder",
    reviewSaved: "✦ Yorumunuz eklendi ve puan güncellendi.", reviewsHeading: "Danışan Yorumları",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
    scoreLabels: { 1: "1 / 5 · Zayıf", 2: "2 / 5 · Orta", 3: "3 / 5 · İyi", 4: "4 / 5 · Çok İyi", 5: "5 / 5 · Mükemmel" },
  },
};

export const RAW_SPECIALISTS: Omit<SpecialistProfile, "photo" | "fallbackPhoto" | "portfolioPhotos">[] = [
  { id: "pb-nails-1", name: "Nigar Əliyeva", gender: "female", role: { az: "Aparat & Gel Manikür Ustası", ru: "Мастер гель-маникюра", en: "E-File & Gel Artist", tr: "Medikal & Jel Uzmanı" }, serviceTitle: { az: "Klassik & Aparat Manikür", ru: "Классический и аппаратный маникюр", en: "Classic & E-File Manicure", tr: "Klasik & Medikal Manikür" }, category: "nails", branch: "Port Baku", priceAzn: 45, durationMin: 60, experienceYears: 7, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "İncə kutikul təmizliyi, dırnaq arxitekturası və hamar gel örtüklər.", ru: "Аккуратная обработка кутикулы и стойкое покрытие.", en: "Clean cuticle care, balanced shaping, and smooth gel finishes.", tr: "Özenli kütikül bakımı ve pürüzsüz jel uygulamalar." }, certificateCode: "RSA-PB-101", certificateIssuer: "Rosēa Nail Academy", reviews: [{ id: "r1", author: "Aysel K.", rating: 5.0, comment: "3 həftə keçib, dırnaqlar ilk günkü kimi səliqəlidir.", date: "2026-11-18" }] },
  { id: "pb-nails-2", name: "Könül Həsənova", gender: "female", role: { az: "French & Dırnaq Dizayn Ustası", ru: "Мастер френча и дизайна", en: "French & Nail Art Stylist", tr: "French & Tırnak Tasarım" }, serviceTitle: { az: "Zərif French & Gel-Lak", ru: "Нежный френч и гель-лак", en: "Refined French & Gel", tr: "Zarif French & Kalıcı Oje" }, category: "nails", branch: "Port Baku", priceAzn: 55, durationMin: 75, experienceYears: 5, languages: ["AZ", "EN"], rating: 4.9, bio: { az: "İncə xətli French və dırnaq lövhəsini qoruyan baza texnikaları.", ru: "Тонкая линия френча и бережная база.", en: "Crisp French lines and protective base structure.", tr: "İnce French çizgileri ve koruyucu baz uygulamalar." }, certificateCode: "RSA-PB-102", certificateIssuer: "Atelier Nail Guild", reviews: [{ id: "r2", author: "Nərmin S.", rating: 4.9, comment: "French xətti çox dəqiq və zərif alınıb.", date: "2026-11-19" }] },
  { id: "pb-nails-3", name: "Leyla Qasımova", gender: "female", role: { az: "Dırnaq SPA & Bərpa Ustası", ru: "Мастер SPA-ухода за ногтями", en: "Nail SPA & Care Specialist", tr: "Tırnak SPA Uzmanı" }, serviceTitle: { az: "Əl & Dırnaq SPA Baxımı", ru: "SPA-уход за руками и ногтями", en: "Hand & Nail SPA Care", tr: "El & Tırnak SPA Bakımı" }, category: "nails", branch: "Port Baku", priceAzn: 65, durationMin: 60, experienceYears: 6, languages: ["AZ", "RU"], rating: 4.9, bio: { az: "Nəmləndirici əl maskaları, rahatladıcı masaj və səliqəli baxım.", ru: "Увлажняющие маски для рук и аккуратный уход.", en: "Hydrating hand masks, soothing massage, and neat care.", tr: "Nem maskeleri, rahatlatıcı masaj ve özenli bakım." }, certificateCode: "RSA-PB-103", certificateIssuer: "Baku Beauty & SPA Board", reviews: [{ id: "r3", author: "Zəhra M.", rating: 4.9, comment: "Əllərim və dırnaqlarım çox yumşaq və baxımlı oldu.", date: "2026-11-20" }] },
  { id: "pb-facial-1", name: "Dr. Səbinə Kərimova", gender: "female", role: { az: "Estetik Kosmetoloq", ru: "Врач-косметолог", en: "Aesthetic Cosmetologist", tr: "Estetik Kozmetolog" }, serviceTitle: { az: "HydraGlow Dərin Üz Baxımı", ru: "Уход HydraGlow", en: "HydraGlow Deep Facial", tr: "HydraGlow Yüz Bakımı" }, category: "facial", branch: "Port Baku", priceAzn: 95, durationMin: 90, experienceYears: 9, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "Dərini təmizləyən, nəmləndirən və təbii parıltı verən fərdi baxım.", ru: "Очищение, увлажнение и сияние кожи.", en: "Pore renewal, hydration, and radiant skin glow.", tr: "Gözenek temizliği, nem ve doğal cilt ışıltısı." }, certificateCode: "RSA-PB-201", certificateIssuer: "Clinical Esthetics Board", reviews: [{ id: "r4", author: "Banu Ə.", rating: 5.0, comment: "İlk seansdan sonra dərim canlı və təravətli göründü.", date: "2026-11-24" }] },
  { id: "pb-facial-2", name: "Günay Babayeva", gender: "female", role: { az: "Dəri Bərpası & Lifting Ustası", ru: "Мастер лифтинг-ухода", en: "Lifting & Skin Care Specialist", tr: "Lifting & Cilt Bakımı" }, serviceTitle: { az: "Oksigen & Lifting Üz Baxımı", ru: "Кислородный лифтинг-уход", en: "Oxygen & Lifting Facial", tr: "Oksijen & Lifting Bakımı" }, category: "facial", branch: "Port Baku", priceAzn: 85, durationMin: 75, experienceYears: 6, languages: ["AZ", "EN", "TR"], rating: 4.9, bio: { az: "Dəri tonusunu dəstəkləyən və yorğunluğu azaldan baxım seansları.", ru: "Тонус кожи и снятие следов усталости.", en: "Tone-reviving care for rested, supple skin.", tr: "Cilt tonusunu destekleyen ve tazelik veren bakım." }, certificateCode: "RSA-PB-202", certificateIssuer: "Skin Conditioning Institute", reviews: [{ id: "r5", author: "Aylin R.", rating: 4.9, comment: "Çox sakit, rahat və təsirli seans idi.", date: "2026-11-15" }] },
  { id: "pb-hair-1", name: "Kamran Quliyev", gender: "male", role: { az: "Saç Kəsimi & Keratin Ustası", ru: "Мастер стрижек и кератина", en: "Haircut & Keratin Stylist", tr: "Saç Kesimi & Keratin" }, serviceTitle: { az: "İpək Keratin & Saç Bərpası", ru: "Шёлковый кератин", en: "Silk Keratin Hair Repair", tr: "İpek Keratin Bakımı" }, category: "hair", branch: "Port Baku", priceAzn: 110, durationMin: 120, experienceYears: 8, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "Saç tellərini hamarlaşdıran keratin baxımları və fərdi kəsimlər.", ru: "Гладкость волос, кератин и точные стрижки.", en: "Smoothing keratin care and tailored cuts.", tr: "Yumuşak keratin bakımı ve yüz hattına uygun kesim." }, certificateCode: "RSA-PB-301", certificateIssuer: "Keratin & Cut Academy", reviews: [{ id: "r6", author: "Cəmilə M.", rating: 5.0, comment: "Saçlarım ipək kimi yumşaq və parlaq oldu.", date: "2026-11-20" }] },
  { id: "pb-hair-2", name: "Aynur Abbasova", gender: "female", role: { az: "Saç Baxımı & Həcim Ustası", ru: "Мастер уходов и объёма", en: "Hair Care & Volume Stylist", tr: "Saç Bakımı & Hacim" }, serviceTitle: { az: "Saç Baxımı & Həcimli Fön", ru: "Уход и объёмная укладка", en: "Hair Care & Blowout", tr: "Saç Bakımı & Hacimli Fön" }, category: "hair", branch: "Port Baku", priceAzn: 50, durationMin: 45, experienceYears: 6, languages: ["AZ", "EN"], rating: 4.9, bio: { az: "Saçı ağırlaşdırmadan həcm və parlaqlıq verən qulluq seansları.", ru: "Лёгкий объём и ухоженность без утяжеления.", en: "Airy volume and shine with weightless care.", tr: "Ağırlaştırmayan hacim ve parlaklık veren bakım." }, certificateCode: "RSA-PB-302", certificateIssuer: "Hair Wellness Guild", reviews: [{ id: "r7", author: "Fidan Ə.", rating: 4.9, comment: "Fön və baxım nəticəsi çox təbii və səliqəli qaldı.", date: "2026-11-16" }] },
  { id: "pb-makeup-1", name: "Nəzrin Vəliyeva", gender: "female", role: { az: "Ziyafət & Gündüz Vizajisti", ru: "Визажист", en: "Makeup Artist", tr: "Makyaj Uzmanı" }, serviceTitle: { az: "Ziyafət & Gündüz Makiyajı", ru: "Вечерний и дневной макияж", en: "Evening & Radiant Makeup", tr: "Davet & Günlük Makyaj" }, category: "makeup", branch: "Port Baku", priceAzn: 90, durationMin: 75, experienceYears: 7, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "Dəridə yüngül oturan, işıqlı və qalıcı gündüz/ziyafət makiyajı.", ru: "Лёгкий и стойкий макияж с естественным свечением.", en: "Weightless, luminous makeup tailored for day or evening.", tr: "Ciltte hafif duran, ışıltılı ve kalıcı makyaj." }, certificateCode: "RSA-PB-401", certificateIssuer: "Makeup Artistry Academy", reviews: [{ id: "r8", author: "Məryəm A.", rating: 5.0, comment: "Axşama qədər makiyajım pozulmadı, çox təbii düşdü.", date: "2026-11-22" }] },
  { id: "pb-brows-1", name: "Fidan Mikayılova", gender: "female", role: { az: "Qaş Laminasiyası & Kiprik Ustası", ru: "Мастер бровей и ресниц", en: "Brow & Lash Specialist", tr: "Kaş & Kirpik Uzmanı" }, serviceTitle: { az: "Qaş Laminasiyası & Kiprik", ru: "Ламинирование бровей и ресниц", en: "Brow Lamination & Lashes", tr: "Kaş Laminasyon & Kirpik" }, category: "brows", branch: "Port Baku", priceAzn: 48, durationMin: 60, experienceYears: 6, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "Təbii simmetriya ilə qaş laminasiyası, lift və zərif qaynaq.", ru: "Естественная форма бровей, лифтинг и аккуратные ресницы.", en: "Balanced brow shaping, lifts, and delicate lashes.", tr: "Doğal kaş formu, lifting ve zarif kirpik uygulamaları." }, certificateCode: "RSA-PB-501", certificateIssuer: "Brow & Lash Academy", reviews: [{ id: "r9", author: "Zərifə H.", rating: 5.0, comment: "Qaşlarım çox təbii və səliqəli görsənir.", date: "2026-11-19" }] },
  { id: "pb-massage-1", name: "Elvin Həsənov", gender: "male", role: { az: "Aromaterapiya & Limfa Masajisti", ru: "Массажист арома и лимфодренажа", en: "Aroma & Lymphatic Therapist", tr: "Aromaterapi & Lenf Masajı" }, serviceTitle: { az: "Aromaterapiya & Limfa Masajı", ru: "Ароматерапия и лимфодренаж", en: "Aromatherapy & Lymphatic Massage", tr: "Aromaterapi & Lenf Drenaj" }, category: "massage", branch: "Port Baku", priceAzn: 80, durationMin: 60, experienceYears: 8, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "İsti aromatik yağlarla sakit və bərpaedici bədən masajı.", ru: "Расслабляющий массаж с тёплыми маслами.", en: "Calming full-body massage with warm aromatic oils.", tr: "Ilık aromatik yağlarla rahatlatıcı vücut masajı." }, certificateCode: "RSA-PB-601", certificateIssuer: "Lymphatic Massage Board", reviews: [{ id: "r10", author: "Orxan M.", rating: 5.0, comment: "Masajdan sonra bədəndə ciddi yüngüllük hiss olunur.", date: "2026-11-23" }] },
  { id: "pb-laser-1", name: "Aytən Əliyeva", gender: "female", role: { az: "Lazer Epilyasiya Mütəxəssisi", ru: "Специалист лазерной эпиляции", en: "Laser Hair Removal Specialist", tr: "Lazer Epilasyon Uzmanı" }, serviceTitle: { az: "Lazer Epilyasiya — Tam Bədən", ru: "Лазерная эпиляция — всё тело", en: "Laser Hair Removal — Full Body", tr: "Lazer Epilasyon — Tüm Vücut" }, category: "laser", branch: "Port Baku", priceAzn: 105, durationMin: 60, experienceYears: 6, languages: ["AZ", "RU", "EN"], rating: 4.9, bio: { az: "Soyutma sistemi və dəri tipinə uyğun parametrlərlə rahat seans.", ru: "Комфортные сеансы с охлаждением под тип кожи.", en: "Cooling-assisted sessions calibrated to skin type.", tr: "Soğutma destekli ve cilt tipine uygun konforlu seans." }, certificateCode: "RSA-PB-701", certificateIssuer: "Laser Safety Academy", reviews: [{ id: "r11", author: "Səbinə M.", rating: 4.9, comment: "Çox komfortlu və səliqəli keçdi.", date: "2026-11-17" }] },
  { id: "pb-ink-1", name: "Rəşad Sadıqov", gender: "male", role: { az: "Fine-Line Tatu & Pirsinq Ustası", ru: "Мастер fine-line тату и пирсинга", en: "Fine-Line Tattoo & Piercing Artist", tr: "Fine-Line Dövme & Piercing" }, serviceTitle: { az: "Fine-Line Mini Tatu & Pirsinq", ru: "Мини-тату и стерильный пирсинг", en: "Fine-Line Mini Tattoo & Piercing", tr: "Fine-Line Mini Dövme & Piercing" }, category: "ink", branch: "Port Baku", priceAzn: 85, durationMin: 60, experienceYears: 7, languages: ["AZ", "RU", "EN"], rating: 5.0, bio: { az: "İncə xətli fərdi eskizlər və steril şəraitdə qulaq pirsinqi.", ru: "Тонкие индивидуальные эскизы и стерильный пирсинг.", en: "Delicate custom fine-line work and sterile piercing.", tr: "İnce çizgili özel tasarımlar ve steril piercing." }, certificateCode: "RSA-PB-801", certificateIssuer: "Fine-Line & Piercing Guild", reviews: [{ id: "r12", author: "Murad H.", rating: 5.0, comment: "Xəttləri çox incə və dəqiqdir.", date: "2026-11-21" }] },
  { id: "nr-nails-1", name: "Aysel Məmmədova", gender: "female", role: { az: "Minimal Nail Art & Gel Ustası", ru: "Мастер минимал-маникюра", en: "Minimal Nail Art Specialist", tr: "Minimal Nail Art Uzmanı" }, serviceTitle: { az: "Zərif French & Minimal Dizayn", ru: "Нежный френч и минимал дизайн", en: "Refined French & Minimal Art", tr: "Zarif French & Minimal Tasarım" }, category: "nails", branch: "Nərimanov", priceAzn: 38, durationMin: 60, experienceYears: 4, languages: ["AZ", "RU"], rating: 4.9, bio: { az: "İncə xətli French, pastel tonlar və zərif minimal dırnaq dizaynları.", ru: "Аккуратный френч и тонкий минимал-дизайн.", en: "Crisp French lines and subtle minimalist nail art.", tr: "İnce French hatları ve zarif minimal tırnak tasarımları." }, certificateCode: "RSA-NR-101", certificateIssuer: "Atelier Nail Art Guild", reviews: [{ id: "r13", author: "Fidan S.", rating: 4.9, comment: "İstədiyim incə xətti tam dəqiqliklə çəkdi.", date: "2026-11-21" }] },
  { id: "nr-nails-2", name: "Xədicə Kərimli", gender: "female", role: { az: "Aparat Manikür & Baxım Ustası", ru: "Мастер аппаратного маникюра", en: "E-File Manicure Specialist", tr: "Medikal Manikür Uzmanı" }, serviceTitle: { az: "Klassik & Aparat Manikür", ru: "Классический и аппаратный маникюр", en: "Classic & E-File Manicure", tr: "Klasik & Medikal Manikür" }, category: "nails", branch: "Nərimanov", priceAzn: 35, durationMin: 45, experienceYears: 5, languages: ["AZ", "TR"], rating: 4.8, bio: { az: "Səliqəli dırnaq forması və qidalandırıcı kütikul baxımı.", ru: "Аккуратная форма и уход за кутикулой.", en: "Neat nail shaping and nourishing cuticle care.", tr: "Düzgün tırnak formu ve besleyici kütikül bakımı." }, certificateCode: "RSA-NR-102", certificateIssuer: "Rosēa Nail Academy", reviews: [{ id: "r14", author: "Aytən Q.", rating: 4.8, comment: "Çox səliqəli və rahat prosedur oldu.", date: "2026-11-11" }] },
  { id: "nr-facial-1", name: "Zəhra Hüseynova", gender: "female", role: { az: "Həssas Dəri Baxım Ustası", ru: "Специалист по чувствительной коже", en: "Sensitive Skin Specialist", tr: "Hassas Cilt Uzmanı" }, serviceTitle: { az: "Həssas Dəri Sakitləşdirici Baxım", ru: "Успокаивающий уход для кожи", en: "Soothing Barrier Facial", tr: "Hassas Cilt Yatıştırıcı Bakım" }, category: "facial", branch: "Nərimanov", priceAzn: 65, durationMin: 75, experienceYears: 5, languages: ["AZ", "RU", "TR"], rating: 4.8, bio: { az: "Həssas və quru dərilər üçün sakitləşdirici, nəmləndirici baxım.", ru: "Мягкий увлажняющий уход для чувствительной кожи.", en: "Calm, hydrating barrier facials for sensitive skin.", tr: "Hassas ciltler için yatıştırıcı ve nemlendirici bakım." }, certificateCode: "RSA-NR-201", certificateIssuer: "Barrier Care Guild", reviews: [{ id: "r15", author: "Xədicə V.", rating: 4.8, comment: "Həssas dərimə çox uyğun məhsullar seçdi.", date: "2026-11-09" }] },
  { id: "nr-hair-1", name: "Murad İsmayılov", gender: "male", role: { az: "Fərdi Kəsim & Saç Stilisti", ru: "Стилист по стрижкам", en: "Tailored Haircut Stylist", tr: "Özel Kesim Uzmanı" }, serviceTitle: { az: "Fərdi Saç Kəsimi", ru: "Индивидуальная стрижка", en: "Tailored Haircut", tr: "Özel Saç Kesimi" }, category: "hair", branch: "Nərimanov", priceAzn: 36, durationMin: 45, experienceYears: 7, languages: ["AZ", "RU"], rating: 4.8, bio: { az: "Gündəlik asan forma alan kəsimlər və saç botoksu baxımı.", ru: "Удобные стрижки и ботокс для волос.", en: "Easy-to-style cuts and nourishing hair botox.", tr: "Günlük kolay şekil alan kesimler ve saç botoksu." }, certificateCode: "RSA-NR-301", certificateIssuer: "Precision Cutting Guild", reviews: [{ id: "r16", author: "Rəna H.", rating: 4.8, comment: "Kəsimdən sonra evdə rahat yığa bilirəm.", date: "2026-11-08" }] },
  { id: "nr-hair-2", name: "Nigar Rəsulova", gender: "female", role: { az: "Saç Botoksu & Düzüm Ustası", ru: "Мастер ботокса и укладок", en: "Hair Botox & Styling Artist", tr: "Saç Botoksu & Fön Uzmanı" }, serviceTitle: { az: "Saç Botoksu & Nəmləndirmə", ru: "Ботокс и увлажнение волос", en: "Hair Botox & Hydration", tr: "Saç Botoksu & Nem Bakımı" }, category: "hair", branch: "Nərimanov", priceAzn: 75, durationMin: 90, experienceYears: 5, languages: ["AZ", "EN"], rating: 4.8, bio: { az: "Qurumuş saç uclarını bəsləyən və yumşaqlıq verən qulluq.", ru: "Питание сухих кончиков и мягкость волос.", en: "Deep conditioning for dry ends and soft movement.", tr: "Kuru saç uçlarını besleyen ve yumuşaklık veren bakım." }, certificateCode: "RSA-NR-302", certificateIssuer: "Hair Botox Institute", reviews: [{ id: "r17", author: "Günel M.", rating: 4.8, comment: "Saçlarım daha canlı və yumşaq oldu.", date: "2026-11-10" }] },
  { id: "nr-makeup-1", name: "Fatimə Bağırova", gender: "female", role: { az: "Makiyaj & Düzüm Vizajisti", ru: "Визажист и мастер укладок", en: "Makeup & Styling Artist", tr: "Makyaj & Saç Düzümü Uzmanı" }, serviceTitle: { az: "Ziyafət & Gündüz Makiyajı", ru: "Вечерний и дневной макияж", en: "Evening & Radiant Makeup", tr: "Davet & Günlük Makyaj" }, category: "makeup", branch: "Nərimanov", priceAzn: 70, durationMin: 60, experienceYears: 5, languages: ["AZ", "RU"], rating: 4.9, bio: { az: "Dəri hazırlığı ilə təbii vurğulu gündüz və ziyafət makiyajı.", ru: "Подготовка кожи и естественный дневной/вечерний макияж.", en: "Fresh skin prep and soft day-to-evening makeup.", tr: "Cilt hazırlığı ile doğal vurgulu gündüz ve davet makyajı." }, certificateCode: "RSA-NR-401", certificateIssuer: "Skin Prep & Makeup Board", reviews: [{ id: "r18", author: "Nigar M.", rating: 4.9, comment: "Əl işləri və makiyaj texnikası çox zərifdir.", date: "2026-11-10" }] },
  { id: "nr-makeup-2", name: "Səma Əlizadə", gender: "female", role: { az: "Zərif Makiyaj & Dalğa Ustası", ru: "Визажист и стилист волн", en: "Makeup & Wave Stylist", tr: "Makyaj & Dalga Uzmanı" }, serviceTitle: { az: "Zərif Saç Düzümü & Dalğalar", ru: "Элегантная укладка и волны", en: "Signature Waves & Styling", tr: "Özel Saç Düzümü & Dalgalar" }, category: "makeup", branch: "Nərimanov", priceAzn: 45, durationMin: 45, experienceYears: 4, languages: ["AZ", "TR"], rating: 4.8, bio: { az: "Xüsusi günlər və çəkilişlər üçün zərif dalğalar və makiyaj.", ru: "Мягкие волны и аккуратный образ для событий.", en: "Soft waves and polished looks for special occasions.", tr: "Özel günler için zarif dalgalar ve özenli görünüm." }, certificateCode: "RSA-NR-402", certificateIssuer: "Wave & Makeup Guild", reviews: [{ id: "r19", author: "Ləman T.", rating: 4.8, comment: "Çox səliqəli və vaxtında işlədi.", date: "2026-11-14" }] },
  { id: "nr-brows-1", name: "Nilufər Zeynalova", gender: "female", role: { az: "Kiprik Lift & Qaş Baxımı Ustası", ru: "Мастер лифтинга ресниц и бровей", en: "Lash Lift & Brow Specialist", tr: "Kirpik Lifting & Kaş Uzmanı" }, serviceTitle: { az: "Kiprik Lift & Keratin", ru: "Лифтинг и кератин ресниц", en: "Lash Lift & Keratin", tr: "Kirpik Lifting & Keratin" }, category: "brows", branch: "Nərimanov", priceAzn: 39, durationMin: 45, experienceYears: 4, languages: ["AZ", "RU", "TR"], rating: 4.8, bio: { az: "Keratin tərkibli kiprik lift və təbii qaş korreksiyası.", ru: "Кератиновый лифтинг ресниц и коррекция бровей.", en: "Keratin lash lifts and clean brow shaping.", tr: "Keratinli kirpik lifting ve doğal kaş düzeltme." }, certificateCode: "RSA-NR-501", certificateIssuer: "Lash Lift Institute", reviews: [{ id: "r20", author: "Afaq K.", rating: 4.8, comment: "Kiprik liftdən sonra nəticə çox xoşuma gəldi.", date: "2026-11-06" }] },
  { id: "nr-massage-1", name: "Fərid Əliyev", gender: "male", role: { az: "Rahatladıcı & Aromaterapiya Masajisti", ru: "Массажист аромамассажа", en: "Relaxing Massage Specialist", tr: "Rahatlatıcı Masaj Uzmanı" }, serviceTitle: { az: "Aromaterapiya Bədən Masajı", ru: "Ароматерапевтический массаж", en: "Aromatherapy Body Massage", tr: "Aromaterapi Vücut Masajı" }, category: "massage", branch: "Nərimanov", priceAzn: 60, durationMin: 60, experienceYears: 5, languages: ["AZ", "RU", "TR"], rating: 4.8, bio: { az: "Sakit ritmli masaj və bədən rahatlaması seansları.", ru: "Спокойный ритм для глубокого расслабления.", en: "Calm, unhurried bodywork for deep relaxation.", tr: "Sakin ritimli masaj ve bedensel rahatlama." }, certificateCode: "RSA-NR-601", certificateIssuer: "Aromatherapy Guild", reviews: [{ id: "r21", author: "Təhminə H.", rating: 4.8, comment: "Çox sakit və rahatladıcı seans idi.", date: "2026-11-07" }] },
  { id: "nr-laser-1", name: "Nərminə Məmmədova", gender: "female", role: { az: "Lazer Epilyasiya Mütəxəssisi", ru: "Специалист лазерной эпиляции", en: "Laser Hair Removal Specialist", tr: "Lazer Epilasyon Uzmanı" }, serviceTitle: { az: "Lazer Epilyasiya — Ayaq & Qol", ru: "Лазерная эпиляция — ноги и руки", en: "Laser Hair Removal — Legs & Arms", tr: "Lazer Epilasyon — Bacak & Kol" }, category: "laser", branch: "Nərimanov", priceAzn: 55, durationMin: 35, experienceYears: 4, languages: ["AZ", "RU"], rating: 4.8, bio: { az: "Ayaq, qol və tam bədən lazer prosedurlarını planlı aparır.", ru: "Аккуратные сеансы для рук, ног и тела.", en: "Neat scheduled laser sessions for arms and legs.", tr: "Kol ve bacak bölgeleri için özenli lazer seansı." }, certificateCode: "RSA-NR-701", certificateIssuer: "Laser Practitioner Board", reviews: [{ id: "r22", author: "Zülfiyyə N.", rating: 4.8, comment: "Diqqətli və səliqəli mütəxəssisdir.", date: "2026-10-25" }] },
  { id: "gn-nails-1", name: "Ləman Rzayeva", gender: "female", role: { az: "SPA Manikür & Dırnaq Ustası", ru: "Мастер SPA-маникюра", en: "SPA Manicure Specialist", tr: "SPA Manikür Uzmanı" }, serviceTitle: { az: "Əl & Dırnaq SPA Baxımı", ru: "SPA-уход за руками и ногтями", en: "Hand & Nail SPA Care", tr: "El & Tırnak SPA Bakımı" }, category: "nails", branch: "Gənclik", priceAzn: 42, durationMin: 60, experienceYears: 5, languages: ["AZ", "EN", "TR"], rating: 4.8, bio: { az: "Əl dərisinin bərpası, nəmləndirici SPA və klassik manikür.", ru: "Увлажняющий SPA-уход и классический маникюр.", en: "Hydrating hand SPA rituals and classic nail care.", tr: "Nemlendirici el SPA bakımları ve klasik manikür." }, certificateCode: "RSA-GN-101", certificateIssuer: "Baku Beauty & SPA Board", reviews: [{ id: "r23", author: "Nərmin H.", rating: 4.8, comment: "Əllərim yumşaq oldu, masajı da xoş idi.", date: "2026-11-12" }] },
  { id: "gn-nails-2", name: "Dəniz Əhmədli", gender: "female", role: { az: "Gel-Lak & Minimal Dırnaq Ustası", ru: "Мастер гель-лака и дизайна", en: "Gel Polish & Minimal Nail Artist", tr: "Kalıcı Oje & Minimal Tırnak" }, serviceTitle: { az: "Gel-Lak & Dırnaq Gücləndirmə", ru: "Гель-лак и укрепление", en: "Gel Polish & Strengthening", tr: "Kalıcı Oje & Güçlendirme" }, category: "nails", branch: "Gənclik", priceAzn: 34, durationMin: 45, experienceYears: 4, languages: ["AZ", "RU"], rating: 4.8, bio: { az: "Səliqəli dırnaq arxitekturası və zərif minimal nümunələr.", ru: "Аккуратная форма и нежный минимал-дизайн.", en: "Neat nail structure and delicate minimal accents.", tr: "Düzgün tırnak yapısı ve zarif minimal dokunuşlar." }, certificateCode: "RSA-GN-102", certificateIssuer: "Atelier Nail Guild", reviews: [{ id: "r24", author: "İlahə S.", rating: 4.8, comment: "Dırnaqlarımın forması çox səliqəli alındı.", date: "2026-11-14" }] },
  { id: "gn-facial-1", name: "Mələk İbrahimova", gender: "female", role: { az: "Dəri Bərpası & Kosmetologiya Ustası", ru: "Специалист по уходу за кожей", en: "Skin Renewal Specialist", tr: "Cilt Yenileme Uzmanı" }, serviceTitle: { az: "HydraGlow Dərin Üz Baxımı", ru: "Уход HydraGlow", en: "HydraGlow Deep Facial", tr: "HydraGlow Yüz Bakımı" }, category: "facial", branch: "Gənclik", priceAzn: 68, durationMin: 75, experienceYears: 4, languages: ["AZ", "EN"], rating: 4.7, bio: { az: "Dərinin təmizlənməsi, ton bərabərliyi və nəmləndirici qulluq.", ru: "Очищение, ровный тон и увлажнение.", en: "Gentle cleansing, even tone, and moisture care.", tr: "Nazik temizlik, ton eşitleme ve nem bakımı." }, certificateCode: "RSA-GN-201", certificateIssuer: "Skin Conditioning Institute", reviews: [{ id: "r25", author: "Sona N.", rating: 4.7, comment: "Hər addımı izah edərək səliqəli işləyir.", date: "2026-11-02" }] },
  { id: "gn-hair-1", name: "Sevil Rüstəmova", gender: "female", role: { az: "Saç Botoksu & Bərpa Ustası", ru: "Мастер ботокса для волос", en: "Hair Botox Specialist", tr: "Saç Botoksu Uzmanı" }, serviceTitle: { az: "Saç Botoksu & Nəmləndirmə", ru: "Ботокс и увлажнение волос", en: "Hair Botox & Hydration", tr: "Saç Botoksu & Nem Bakımı" }, category: "hair", branch: "Gənclik", priceAzn: 72, durationMin: 90, experienceYears: 5, languages: ["AZ", "RU", "TR"], rating: 4.8, bio: { az: "Qurumuş saç uclarının bərpası və nəmləndirici maskalar.", ru: "Восстановление сухих кончиков и увлажнение.", en: "Restoring dry ends with deep moisture care.", tr: "Kuru saç uçlarını onaran ve nem veren bakım." }, certificateCode: "RSA-GN-301", certificateIssuer: "Hair Botox Institute", reviews: [{ id: "r26", author: "Ülviyyə Q.", rating: 4.8, comment: "Saç uclarındakı quruluq azaldı, çox razıyam.", date: "2026-11-01" }] },
  { id: "gn-hair-2", name: "Rüfət Məmmədov", gender: "male", role: { az: "Saç Kəsimi & Stil Ustası", ru: "Мастер стрижек и укладок", en: "Haircut & Styling Specialist", tr: "Saç Kesimi & Stil Uzmanı" }, serviceTitle: { az: "Fərdi Saç Kəsimi", ru: "Индивидуальная стрижка", en: "Tailored Haircut", tr: "Özel Saç Kesimi" }, category: "hair", branch: "Gənclik", priceAzn: 32, durationMin: 35, experienceYears: 6, languages: ["AZ", "RU"], rating: 4.8, bio: { az: "Üz quruluşuna uyğun kəsimlər və canlı saç forması.", ru: "Стрижки с учётом черт лица и формы волос.", en: "Face-flattering cuts with natural movement.", tr: "Yüz hattına uygun kesimler ve doğal form." }, certificateCode: "RSA-GN-302", certificateIssuer: "Precision Cutting Guild", reviews: [{ id: "r27", author: "Tural K.", rating: 4.8, comment: "Kəsim çox dəqiq və səliqəli alındı.", date: "2026-11-05" }] },
  { id: "gn-makeup-1", name: "Cəmilə Cəfərova", gender: "female", role: { az: "Saç Düzümü & Vizaj Ustası", ru: "Мастер укладок и образа", en: "Styling & Makeup Specialist", tr: "Saç Düzümü & Makyaj" }, serviceTitle: { az: "Zərif Saç Düzümü & Dalğalar", ru: "Элегантная укладка и волны", en: "Signature Waves & Styling", tr: "Özel Saç Düzümü & Dalgalar" }, category: "makeup", branch: "Gənclik", priceAzn: 44, durationMin: 45, experienceYears: 4, languages: ["AZ", "TR"], rating: 4.7, bio: { az: "Tədbirlər və çəkilişlər üçün zərif dalğa və düzümlər.", ru: "Мягкие волны и укладки для мероприятий.", en: "Soft waves and polished event styling.", tr: "Özel günler için zarif dalga ve düzümler." }, certificateCode: "RSA-GN-401", certificateIssuer: "Wave Specialist Guild", reviews: [{ id: "r28", author: "Ləman E.", rating: 4.7, comment: "Rahat, səliqəli və zərif düzüm etdi.", date: "2026-11-04" }] },
  { id: "gn-brows-1", name: "Günay Süleymanova", gender: "female", role: { az: "Qaş & Kiprik Estetik Ustası", ru: "Эстетист бровей и ресниц", en: "Brow & Lash Esthetician", tr: "Kaş & Kirpik Estetik Uzmanı" }, serviceTitle: { az: "Qaş Laminasiyası & Korreksiya", ru: "Ламинирование и коррекция бровей", en: "Brow Lamination & Shaping", tr: "Kaş Laminasyon & Şekillendirme" }, category: "brows", branch: "Gənclik", priceAzn: 30, durationMin: 30, experienceYears: 5, languages: ["AZ", "EN"], rating: 4.8, bio: { az: "Qaş və kiprik baxımında gigiyena və təbii simmetriya.", ru: "Гигиена и естественный результат в уходе.", en: "Hygiene and natural symmetry in brow care.", tr: "Hijyen ve doğal simetri odaklı bakım." }, certificateCode: "RSA-GN-501", certificateIssuer: "Brow Care Guild", reviews: [{ id: "r29", author: "Könül B.", rating: 4.8, comment: "Çox səliqəli və rahat prosedur oldu.", date: "2026-10-27" }] },
  { id: "gn-massage-1", name: "İlkin Qarayev", gender: "male", role: { az: "Kürək & Bərpa Masajı Ustası", ru: "Массажист спины и тела", en: "Back & Recovery Therapist", tr: "Sırt & Toparlanma Masajı" }, serviceTitle: { az: "Kürək & Boyun Masajı", ru: "Массаж спины и шеи", en: "Back & Neck Massage", tr: "Sırt & Boyun Masajı" }, category: "massage", branch: "Gənclik", priceAzn: 40, durationMin: 40, experienceYears: 4, languages: ["AZ", "EN"], rating: 4.7, bio: { az: "Kürək və boyun gərginliyini yumşaldan bərpaedici masaj.", ru: "Снятие напряжения в спине и шее.", en: "Focused relief for back and neck tension.", tr: "Sırt ve boyun gerginliğini azaltan masaj." }, certificateCode: "RSA-GN-601", certificateIssuer: "Body Recovery Board", reviews: [{ id: "r30", author: "Rövşən K.", rating: 4.7, comment: "Səliqəli və vaxtında keçən seans oldu.", date: "2026-10-30" }] },
  { id: "gn-laser-1", name: "Lalə Səfərova", gender: "female", role: { az: "Kosmetoloji Pilinq & Lazer Ustası", ru: "Специалист по пилингам и лазеру", en: "Peeling & Laser Specialist", tr: "Peeling & Lazer Uzmanı" }, serviceTitle: { az: "Kosmetoloji Parıltı Pilinqi", ru: "Косметологический пилинг", en: "Cosmetology Glow Peel", tr: "Kozmetoloji Işıltı Peeling" }, category: "laser", branch: "Gənclik", priceAzn: 58, durationMin: 45, experienceYears: 5, languages: ["AZ", "EN", "TR"], rating: 4.8, bio: { az: "Dəri tonunu bərabərləşdirən pilinqlər və estetik baxım.", ru: "Выравнивание тона и обновление кожи.", en: "Tone-smoothing peels and skin renewal.", tr: "Cilt tonunu dengeleyen ve yenileyen bakım." }, certificateCode: "RSA-GN-701", certificateIssuer: "Peeling & Laser Guild", reviews: [{ id: "r31", author: "Aylin T.", rating: 4.8, comment: "Dərim daha hamar və aydın görünür.", date: "2026-11-03" }] },
  { id: "gn-ink-1", name: "Tural Məlikov", gender: "male", role: { az: "Minimal Tatu & Pirsinq Ustası", ru: "Мастер мини-тату и пирсинга", en: "Minimal Tattoo & Piercing Artist", tr: "Minimal Dövme & Piercing" }, serviceTitle: { az: "Steril Pirsinq & Mini Eskiz", ru: "Стерильный пирсинг и мини-эскиз", en: "Sterile Piercing & Mini Sketch", tr: "Steril Piercing & Mini Tasarım" }, category: "ink", branch: "Gənclik", priceAzn: 52, durationMin: 40, experienceYears: 6, languages: ["AZ", "RU"], rating: 4.9, bio: { az: "Steril pirsinq və zərif minimal tatu işləri.", ru: "Стерильный пирсинг и аккуратные мини-работы.", en: "Sterile piercing and delicate mini designs.", tr: "Steril piercing ve zarif minimal çizgiler." }, certificateCode: "RSA-GN-801", certificateIssuer: "Sterile Studio Board", reviews: [{ id: "r32", author: "Emin Ə.", rating: 4.9, comment: "Çox dəqiq və səliqəli mütəxəssisdir.", date: "2026-11-13" }] },
];

const INITIAL_SPECIALISTS: SpecialistProfile[] = (() => {
  const usedPhotos = new Set<string>();

  return RAW_SPECIALISTS.map((item, idx) => {
    const mappedPhoto = SPECIALIST_PORTRAITS_BY_ID[item.id];
    const uniquePhoto =
      mappedPhoto && !usedPhotos.has(mappedPhoto)
        ? mappedPhoto
        : `${mappedPhoto || WORK_FALLBACK_PHOTO}#${item.id}`;
    usedPhotos.add(uniquePhoto);

    return {
      ...item,
      photo: uniquePhoto,
      fallbackPhoto: createUniqueFallbackPortrait(item.name, item.gender),
      portfolioPhotos: buildPortfolioPhotos(item.id, item.category, idx),
    };
  });
})();

const STORAGE_KEY_REVIEWS = "rosea_specialists_state_v1";
const STORAGE_KEY_OWNER_LOG = "rosea_owner_activity_v1";
const STORAGE_KEY_PREBOOKED_SPECIALIST = "rosea_preselected_specialist_v1";

function recordOwnerActivity(entry: { type: "specialist_review"; title: string; detail: string }) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OWNER_LOG);
    const list = raw ? JSON.parse(raw) : [];
    const next = [{ id: `act-${Date.now()}`, createdAt: new Date().toISOString(), ...entry }, ...list].slice(0, 100);
    localStorage.setItem(STORAGE_KEY_OWNER_LOG, JSON.stringify(next));
  } catch {
    // storage əlçatan olmadıqda səssiz keç
  }
}

export default function SpecialistsPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [specialists, setSpecialists] = useState<SpecialistProfile[]>(INITIAL_SPECIALISTS);
  const [branchFilter, setBranchFilter] = useState<"ALL" | BranchName>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | CategoryKey>("ALL");

  const priceBounds = useMemo(() => {
    const prices = specialists.map((s) => s.priceAzn);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [specialists]);

  const durationBounds = useMemo(() => {
    const mins = specialists.map((s) => s.durationMin);
    return { min: Math.min(...mins), max: Math.max(...mins) };
  }, [specialists]);

  const [maxPriceLimit, setMaxPriceLimit] = useState<number>(110);
  const [maxDurationLimit, setMaxDurationLimit] = useState<number>(120);

  const [modalSpecialistId, setModalSpecialistId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<"works" | "cert" | "reviews">("works");
  const [workPhotoIndex, setWorkPhotoIndex] = useState<number>(0);

  const [authorInput, setAuthorInput] = useState("");
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const [poppedScore, setPoppedScore] = useState<number | null>(null);
  const [commentInput, setCommentInput] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const [clickBursts, setClickBursts] = useState<ClickBurst[]>([]);
  const [pulseWaveKey, setPulseWaveKey] = useState<number>(0);
  const langBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
    if (savedLang && UI_TEXT[savedLang]) setLang(savedLang);

    try {
      const savedReviewsRaw = localStorage.getItem(STORAGE_KEY_REVIEWS);
      if (savedReviewsRaw) {
        const parsed = JSON.parse(savedReviewsRaw) as Record<string, { rating: number; reviews: ReviewItem[] }>;
        setSpecialists((prev) =>
          prev.map((sp) => (parsed[sp.id] ? { ...sp, rating: parsed[sp.id].rating, reviews: parsed[sp.id].reviews } : sp))
        );
      }
    } catch {
      // JSON parse xətası olarsa ilkin məlumat saxlanılır
    }
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langBoxRef.current && !langBoxRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const activeModalSpecialist = useMemo(() => {
    if (!modalSpecialistId) return null;
    return specialists.find((sp) => sp.id === modalSpecialistId) || null;
  }, [specialists, modalSpecialistId]);

  const stepWorkPhoto = useCallback(
    (delta: number) => {
      if (!activeModalSpecialist) return;
      const total = activeModalSpecialist.portfolioPhotos.length || 1;
      setWorkPhotoIndex((prev) => (prev + delta + total) % total);
    },
    [activeModalSpecialist]
  );

  useEffect(() => {
    if (!activeModalSpecialist || modalTab !== "works") return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") stepWorkPhoto(-1);
      if (e.key === "ArrowRight") stepWorkPhoto(1);
      if (e.key === "Escape") setModalSpecialistId(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeModalSpecialist, modalTab, stepWorkPhoto]);

  const triggerWildClickEffect = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setClickBursts((prev) => [...prev.slice(-18), { id, x, y }]);
    setPulseWaveKey((k) => k + 1);
    setTimeout(() => setClickBursts((prev) => prev.filter((item) => item.id !== id)), 900);
  };

  const persistPreselectedSpecialist = (sp: SpecialistProfile) => {
    try {
      localStorage.setItem(
        STORAGE_KEY_PREBOOKED_SPECIALIST,
        JSON.stringify({
          specialistId: sp.id, specialistName: sp.name, branch: sp.branch, category: sp.category,
          defaultServiceTitle: sp.serviceTitle, priceAzn: sp.priceAzn, durationMin: sp.durationMin, lockSpecialistSelection: true,
        })
      );
    } catch {
      // storage xətası görməzdən gəlinir
    }
  };

  const changeLang = (newLang: Lang, e?: React.MouseEvent) => {
    if (e) triggerWildClickEffect(e);
    setLang(newLang);
    setLangOpen(false);
    localStorage.setItem("rosea_lang", newLang);
  };

  const handleScoreClick = (score: number, e: React.MouseEvent) => {
    triggerWildClickEffect(e);
    setRatingInput(score);
    setPoppedScore(score);
    setTimeout(() => setPoppedScore((prev) => (prev === score ? null : prev)), 520);
  };

  const openSpecialistModal = (spId: string, initialTab: "works" | "cert" | "reviews" = "works", e?: React.MouseEvent) => {
    if (e) triggerWildClickEffect(e);
    setModalSpecialistId(spId);
    setModalTab(initialTab);
    setWorkPhotoIndex(0);
    setHoverScore(null);
    setSavedNotice(false);
  };

  const resetAllFilters = (e?: React.MouseEvent) => {
    if (e) triggerWildClickEffect(e);
    setBranchFilter("ALL");
    setCategoryFilter("ALL");
    setMaxPriceLimit(priceBounds.max);
    setMaxDurationLimit(durationBounds.max);
  };

  const t = UI_TEXT[lang];

  const filteredSpecialists = useMemo(() => {
    return specialists.filter((sp) => {
      const matchBranch = branchFilter === "ALL" ? true : sp.branch === branchFilter;
      const matchCat = categoryFilter === "ALL" ? true : sp.category === categoryFilter;
      return matchBranch && matchCat && sp.priceAzn <= maxPriceLimit && sp.durationMin <= maxDurationLimit;
    });
  }, [specialists, branchFilter, categoryFilter, maxPriceLimit, maxDurationLimit]);

  const handleModalReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalSpecialist || !authorInput.trim() || !commentInput.trim()) return;

    const newReview: ReviewItem = {
      id: `rev-${Date.now()}`,
      author: authorInput.trim(),
      rating: Number(ratingInput),
      comment: commentInput.trim(),
      date: new Date().toISOString().slice(0, 10),
    };

    setSpecialists((prev) => {
      const nextList = prev.map((sp) => {
        if (sp.id !== activeModalSpecialist.id) return sp;
        const nextReviews = [newReview, ...sp.reviews];
        const avg = nextReviews.reduce((acc, item) => acc + item.rating, 0) / nextReviews.length;
        return { ...sp, rating: Number(avg.toFixed(1)), reviews: nextReviews };
      });

      try {
        const mapToSave: Record<string, { rating: number; reviews: ReviewItem[] }> = {};
        nextList.forEach((item) => {
          mapToSave[item.id] = { rating: item.rating, reviews: item.reviews };
        });
        localStorage.setItem(STORAGE_KEY_REVIEWS, JSON.stringify(mapToSave));
      } catch {
        // storage xətası görməzdən gəlinir
      }
      return nextList;
    });

    recordOwnerActivity({
      type: "specialist_review",
      title: `Yeni rəy: ${activeModalSpecialist.name}`,
      detail: `${newReview.author} (${newReview.rating}/5) — ${activeModalSpecialist.branch}`,
    });

    setAuthorInput("");
    setRatingInput(5);
    setCommentInput("");
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm", active: false },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne", active: false },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: false },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: true },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm", active: false },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: false },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: false },
  ];

  const displayScore = hoverScore ?? ratingInput;
  const activePhotos = activeModalSpecialist?.portfolioPhotos || [WORK_FALLBACK_PHOTO];
  const safePhotoIndex = workPhotoIndex % activePhotos.length;

  return (
    <div className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`} onClickCapture={triggerWildClickEffect}>
      <style jsx global>{`
        :root {
          --champagne-bg: #f9f7f2; --champagne-warm: #e6d8bc; --sand-gold: #dfd0b0;
          --emerald: #183a32; --emerald-dark: #0e241f; --emerald-rich: #1e463c;
          --gold-bright: #dfb974; --gold-soft: #f0d8a8;
        }
        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
        a[href], button:not(:disabled), [role="button"], [role="tab"], input[type="range"], select, label[for], .sp-tile, .sp-tile * { cursor: pointer; }
        input[type="text"], input[type="email"], input[type="tel"], textarea { cursor: text; }
        html, body { background-color: #d6b26e; color: var(--emerald-dark); font-family: var(--font-jakarta), sans-serif; font-size: 17px; overflow-x: hidden; }

        .click-burst-layer { position: fixed; inset: 0; pointer-events: none; z-index: 999; overflow: hidden; }
        .burst-shockwave-outer { position: fixed; width: 24px; height: 24px; margin: -12px 0 0 -12px; border-radius: 999px; border: 3px solid #164437; animation: wildShockwave 0.85s cubic-bezier(0.12, 0.9, 0.25, 1) forwards; }
        .burst-shockwave-inner { position: fixed; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 999px; background: radial-gradient(circle, #ffffff 0%, #ffe599 48%, rgba(22, 68, 55, 0.2) 100%); animation: wildCorePop 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .burst-star { position: fixed; font-size: 1.42rem; color: #133b30; transform: translate(-50%, -50%); animation: wildStarBlast 0.88s cubic-bezier(0.14, 0.95, 0.24, 1) forwards; }
        .burst-star.b1 { --dx: -54px; --dy: -48px; --rot: -180deg; } .burst-star.b2 { --dx: 56px; --dy: -44px; --rot: 190deg; color: #1f6954; }
        .burst-star.b3 { --dx: -52px; --dy: 50px; --rot: -210deg; color: #1f6954; } .burst-star.b4 { --dx: 54px; --dy: 52px; --rot: 220deg; }
        .burst-star.b5 { --dx: 0px; --dy: -68px; --rot: 260deg; font-size: 1.65rem; } .burst-star.b6 { --dx: 0px; --dy: 66px; --rot: -240deg; color: #1f6954; }
        .burst-star.b7 { --dx: -70px; --dy: 2px; --rot: -170deg; } .burst-star.b8 { --dx: 72px; --dy: 4px; --rot: 175deg; color: #1f6954; }
        .screen-pulse-flash { position: fixed; inset: 0; pointer-events: none; z-index: 997; background: radial-gradient(circle at 50% 50%, rgba(255, 248, 214, 0.34), rgba(24, 78, 62, 0.14) 55%, transparent 85%); animation: wildScreenFlash 0.55s ease-out forwards; }
        @keyframes wildShockwave { 0% { transform: scale(0.25); opacity: 1; } 100% { transform: scale(7.5); opacity: 0; } }
        @keyframes wildCorePop { 0% { transform: scale(0.3); opacity: 1; } 100% { transform: scale(3.4); opacity: 0; } }
        @keyframes wildStarBlast { 0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 1; } 100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.65) rotate(var(--rot)); opacity: 0; } }
        @keyframes wildScreenFlash { 0% { opacity: 1; } 100% { opacity: 0; } }

        .top-bar { position: fixed; top: 0; left: 0; width: 100%; z-index: 100; background: rgba(15, 41, 34, 0.95); backdrop-filter: blur(14px); border-bottom: 2px solid #ffe29e; padding: 13px 3%; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .brand-mark { font-family: var(--font-great-vibes), cursive; font-size: 2.75rem; color: var(--champagne-bg); text-decoration: none; line-height: 1; }
        .brand-mark span { color: var(--gold-bright); }
        .atelier-pill-nav ul { list-style: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .atelier-pill-link { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; font-family: var(--font-cormorant), serif; font-size: 1.22rem; font-weight: 700; padding: 6px 14px; border-radius: 999px; background: rgba(249, 247, 242, 0.08); border: 1px solid rgba(240, 216, 168, 0.45); }
        .nav-g-warm { color: var(--gold-soft); } .nav-g-champagne { color: var(--champagne-bg); } .nav-g-sand { color: var(--sand-gold); }
        .atelier-pill-link.is-active { color: var(--emerald-dark); background: linear-gradient(135deg, #fff4d4, #dfb974, #c59b52); border: 1.5px solid #ffffff; }
        .right-controls { display: flex; align-items: center; gap: 10px; }
        .lang-box { position: relative; }
        .lang-trigger { display: inline-flex; align-items: center; gap: 6px; background: var(--emerald-rich); border: 1.5px solid #ffe29e; border-radius: 999px; color: #ffe8b5; font-weight: 700; font-size: 0.92rem; padding: 7px 14px; }
        .lang-menu { position: absolute; top: calc(100% + 8px); right: 0; min-width: 84px; background: var(--emerald); border: 1.5px solid #ffe29e; border-radius: 14px; padding: 6px; display: flex; flex-direction: column; gap: 3px; z-index: 150; }
        .lang-option { border: none; background: transparent; color: var(--champagne-bg); font-weight: 600; padding: 7px 11px; border-radius: 9px; }
        .lang-option.selected { background: #ffe8b5; color: var(--emerald-dark); font-weight: 700; }
        .account-text-link { text-decoration: none; font-size: 0.96rem; font-weight: 700; color: var(--emerald-dark); background: linear-gradient(135deg, #fff2cc, #dfb974); border: 1.5px solid #ffffff; padding: 7px 16px; border-radius: 999px; }
        .burger-btn { display: none; background: var(--emerald-rich); border: 1px solid var(--gold-soft); border-radius: 8px; padding: 5px 11px; font-size: 1.35rem; color: var(--gold-soft); }

        .specialists-stage { position: relative; min-height: 100vh; padding: 106px 3% 72px; overflow: hidden; background: linear-gradient(145deg, #efd396 0%, #dfb96f 38%, #cfa352 72%, #e7c784 100%); }
        .gold-green-pattern-layer, .bg-four-stars { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
        .bg-star { position: absolute; animation: fourStarWildDance 3.8s ease-in-out infinite; }
        .bg-star.gold-four { color: #fff6d1; } .bg-star.green-four { color: #16493a; }
        .bg-star.s1 { top: 11%; left: 3%; font-size: 2.15rem; } .bg-star.s2 { top: 16%; right: 4%; font-size: 2.55rem; } .bg-star.s3 { top: 32%; left: 1.8%; font-size: 1.8rem; } .bg-star.s4 { top: 40%; right: 2.2%; font-size: 2.3rem; }
        .bg-star.s5 { top: 56%; left: 3.5%; font-size: 2.45rem; } .bg-star.s6 { top: 64%; right: 4.5%; font-size: 1.9rem; } .bg-star.s7 { bottom: 20%; left: 2.2%; font-size: 2.1rem; } .bg-star.s8 { bottom: 14%; right: 3%; font-size: 2.6rem; }
        @keyframes fourStarWildDance { 0%, 100% { transform: scale(0.82) rotate(0deg); opacity: 0.65; } 50% { transform: scale(1.42) rotate(55deg); opacity: 1; } }

        .page-main { position: relative; z-index: 1; max-width: 1520px; margin: 0 auto; }
        .hero-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; margin-bottom: 18px; padding: 20px 26px; border-radius: 22px; background: linear-gradient(135deg, rgba(23, 62, 51, 0.96), rgba(15, 41, 34, 0.98)); color: var(--champagne-bg); border: 2px solid #ffe29e; }
        .atelier-shimmer-hero { font-family: var(--font-great-vibes), cursive; font-size: clamp(2.4rem, 4.2vw, 3.6rem); font-weight: 400; color: var(--gold-soft); }
        .star-ornament-light { font-family: var(--font-cormorant), serif; color: #ffe8b0; font-size: 0.6em; margin: 0 10px; }
        .hero-sub { font-size: 1.02rem; color: var(--champagne-warm); margin-top: 6px; }
        .total-pill { background: linear-gradient(135deg, #fff3cf, #dfb974); border: 1.5px solid #ffffff; color: var(--emerald-dark); padding: 9px 18px; border-radius: 999px; font-weight: 700; }

        .filters-box { background: linear-gradient(145deg, rgba(22, 58, 48, 0.96), rgba(14, 37, 31, 0.98)); border: 2px solid #ffe29e; border-radius: 20px; padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; margin-bottom: 22px; }
        .simple-filter-line { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
        .simple-filter-group { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
        .simple-filter-label { font-size: 0.85rem; font-weight: 700; text-transform: uppercase; color: #ffe6ad; }
        .pill-btn { border: 1px solid rgba(255, 226, 158, 0.42); background: rgba(14, 36, 31, 0.85); color: var(--champagne-bg); padding: 6px 14px; border-radius: 999px; font-size: 0.92rem; font-weight: 600; }
        .pill-btn.active { background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); border-color: #ffffff; font-weight: 700; }
        .reset-mini-pill { border: 1px solid rgba(255, 236, 184, 0.85); background: rgba(255, 236, 184, 0.14); color: #ffebb8; border-radius: 999px; padding: 6px 14px; font-size: 0.86rem; font-weight: 700; }
        .simple-limits-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding-top: 10px; border-top: 1px solid rgba(255, 226, 158, 0.25); }
        .simple-limit-item { display: flex; flex-direction: column; gap: 5px; }
        .simple-limit-top, .simple-presets { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 0.85rem; color: var(--champagne-warm); }
        .filter-val-chip { font-weight: 700; color: var(--emerald-dark); background: linear-gradient(135deg, #fff3cf, #dfb974); padding: 2px 11px; border-radius: 999px; }
        .range-slider-input { width: 100%; accent-color: #ffe6ad; height: 6px; }
        .quick-limit-btn { border: 1px solid rgba(255, 226, 158, 0.42); background: rgba(249, 247, 242, 0.06); color: #ffebb8; padding: 3px 10px; border-radius: 999px; font-size: 0.82rem; font-weight: 700; }
        .quick-limit-btn.active { background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); border-color: #ffffff; }

        .four-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
        .sp-tile { background: linear-gradient(150deg, rgba(23, 62, 51, 0.96), rgba(14, 37, 31, 0.98)); color: var(--champagne-bg); border: 1.5px solid #f7dc9e; border-radius: 18px; padding: 14px 15px; display: flex; flex-direction: column; justify-content: space-between; gap: 9px; transition: transform 0.25s ease, border-color 0.25s ease; }
        .sp-tile:hover { transform: translateY(-4px); border-color: #ffffff; }
        .sp-top { display: flex; align-items: center; gap: 11px; }
        .sp-portrait { width: 88px; height: 88px; border-radius: 14px; object-fit: cover; object-position: center top; border: 1.8px solid #ffe6ad; flex-shrink: 0; }
        .sp-title { font-family: var(--font-cormorant), serif; font-size: 1.56rem; font-weight: 700; color: var(--champagne-bg); line-height: 1.06; }
        .sp-role-txt { font-size: 0.86rem; color: #ffe6ad; margin-top: 2px; line-height: 1.25; }
        .sp-rate-tag { margin-left: auto; background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); padding: 4px 9px; border-radius: 999px; font-size: 0.82rem; font-weight: 700; white-space: nowrap; }
        .sp-desc { font-size: 0.97rem; line-height: 1.38; color: var(--champagne-warm); margin-top: 7px; }
        .sp-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 8px; }
        .sp-badge, .sp-badge-gold, .sp-badge-fill { padding: 3px 9px; border-radius: 999px; font-size: 0.76rem; font-weight: 600; }
        .sp-badge { background: rgba(249, 247, 242, 0.08); border: 1px solid rgba(255, 226, 158, 0.45); color: var(--champagne-bg); }
        .sp-badge-gold { background: rgba(255, 230, 173, 0.24); border: 1px solid #ffe6ad; color: #fff4d4; font-weight: 700; }
        .sp-badge-fill { flex: 1 1 auto; background: rgba(255, 226, 158, 0.14); border: 1px solid rgba(255, 226, 158, 0.62); color: #ffebb8; font-weight: 700; text-align: center; }
        .sp-footer-actions { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; padding-top: 8px; border-top: 1px solid rgba(255, 226, 158, 0.35); }
        .cta-gold { text-decoration: none; background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); padding: 6px 14px; border-radius: 999px; font-size: 0.84rem; font-weight: 700; }
        .open-modal-btn { background: transparent; color: #ffebb8; border: 1px solid #f7dc9e; padding: 6px 12px; border-radius: 999px; font-size: 0.82rem; font-weight: 600; }
        .open-modal-btn:hover { background: #ffebb8; color: var(--emerald-dark); }

        .modal-backdrop { position: fixed; inset: 0; z-index: 120; background: rgba(12, 32, 26, 0.8); backdrop-filter: blur(9px); display: flex; align-items: center; justify-content: center; padding: 20px; overflow-y: auto; }
        .modal-card { width: 100%; max-width: 760px; max-height: 90vh; overflow-y: auto; background: linear-gradient(155deg, #173e33, #0e251f); color: var(--champagne-bg); border: 2px solid #ffe29e; border-radius: 24px; padding: 24px; }
        .modal-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1.5px solid rgba(255, 226, 158, 0.42); margin-bottom: 14px; }
        .modal-sp-name { font-family: var(--font-cormorant), serif; font-size: 2.2rem; font-weight: 700; color: #ffebb8; line-height: 1.05; }
        .modal-sp-sub { font-size: 0.96rem; color: var(--champagne-warm); margin-top: 4px; }
        .close-modal-btn { width: 38px; height: 38px; border-radius: 999px; border: 1.5px solid #ffe29e; background: var(--emerald-rich); color: #ffebb8; font-weight: 700; }
        .modal-tabs-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
        .modal-tab-btn { border: 1.5px solid rgba(255, 226, 158, 0.48); background: rgba(249, 247, 242, 0.06); color: var(--champagne-bg); padding: 8px 17px; border-radius: 999px; font-size: 0.94rem; font-weight: 700; }
        .modal-tab-btn.active { background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); border-color: #ffffff; }

        .single-work-modal-card { max-width: 660px; margin: 0 auto; background: var(--emerald-dark); border: 2px solid #ffe29e; border-radius: 18px; overflow: hidden; }
        .work-carousel-viewport { position: relative; width: 100%; height: 360px; background: #091915; }
        .work-carousel-viewport img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .carousel-arrow-btn { position: absolute; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; border-radius: 999px; border: 1.5px solid #ffe29e; background: rgba(14, 36, 31, 0.88); color: #fff4d4; font-size: 1.35rem; font-weight: 700; display: flex; align-items: center; justify-content: center; transition: transform 0.2s ease, background 0.2s ease; }
        .carousel-arrow-btn:hover { background: #fff4d4; color: var(--emerald-dark); transform: translateY(-50%) scale(1.06); }
        .carousel-arrow-btn.prev { left: 14px; } .carousel-arrow-btn.next { right: 14px; }
        .carousel-counter-pill { position: absolute; bottom: 12px; right: 14px; background: rgba(14, 36, 31, 0.9); border: 1px solid #ffe29e; color: #ffebb8; padding: 4px 12px; border-radius: 999px; font-size: 0.84rem; font-weight: 700; }
        .work-showcase-caption { padding: 12px 18px; font-size: 0.96rem; font-weight: 700; color: #ffebb8; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
        .carousel-dots-row { display: flex; align-items: center; gap: 7px; }
        .carousel-dot { width: 10px; height: 10px; border-radius: 999px; border: 1px solid #ffe29e; background: transparent; padding: 0; }
        .carousel-dot.active { width: 24px; background: linear-gradient(135deg, #fff4d4, #dfb974); }

        .modal-a4-cert { position: relative; width: 100%; max-width: 340px; margin: 0 auto; aspect-ratio: 210 / 297; background: radial-gradient(circle at 50% 18%, rgba(255, 251, 232, 0.92), transparent 56%), radial-gradient(circle at 50% 85%, rgba(190, 140, 46, 0.35), transparent 62%), linear-gradient(155deg, #fff6db 0%, #f0d38a 28%, #d4a448 64%, #f4dd9e 100%); color: #102a23; border: 3px solid #fff3cc; outline: 2px solid #9e6e1d; border-radius: 18px; padding: 24px 20px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; text-align: center; overflow: hidden; box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45), inset 0 0 0 2px rgba(24, 58, 50, 0.35), inset 0 0 28px rgba(255, 249, 224, 0.72); }
        .m-cert-pattern { position: absolute; inset: 9px; border: 1.5px dashed rgba(24, 58, 50, 0.45); border-radius: 12px; pointer-events: none; }
        .m-cert-corner { position: absolute; width: 28px; height: 28px; pointer-events: none; z-index: 2; }
        .m-cert-corner.tl { top: 13px; left: 13px; border-top: 2.5px solid #183a32; border-left: 2.5px solid #183a32; border-top-left-radius: 8px; }
        .m-cert-corner.tr { top: 13px; right: 13px; border-top: 2.5px solid #183a32; border-right: 2.5px solid #183a32; border-top-right-radius: 8px; }
        .m-cert-corner.bl { bottom: 13px; left: 13px; border-bottom: 2.5px solid #183a32; border-left: 2.5px solid #183a32; border-bottom-left-radius: 8px; }
        .m-cert-corner.br { bottom: 13px; right: 13px; border-bottom: 2.5px solid #183a32; border-right: 2.5px solid #183a32; border-bottom-right-radius: 8px; }
        .m-cert-content { position: relative; z-index: 2; width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
        .m-cert-brand { font-family: var(--font-great-vibes), cursive; font-size: 2.55rem; line-height: 1; color: #0e241f; }
        .m-cert-brand span { color: #8c5a0f; }
        .m-cert-tag { margin-top: 5px; font-size: 0.72rem; font-weight: 800; letter-spacing: 2.1px; color: #183a32; padding: 3px 10px; border-radius: 999px; background: rgba(255, 249, 224, 0.65); border: 1px solid rgba(24, 58, 50, 0.25); }
        .m-cert-divider { width: 78%; height: 1.5px; background: linear-gradient(90deg, transparent, #183a32, #8c5a0f, #183a32, transparent); margin: 6px auto; }
        .m-cert-name { font-family: var(--font-cormorant), serif; font-size: 1.88rem; font-weight: 700; color: #0e241f; padding: 8px 12px; border-top: 1.5px solid rgba(24, 58, 50, 0.45); border-bottom: 1.5px solid rgba(24, 58, 50, 0.45); background: rgba(255, 251, 236, 0.48); border-radius: 8px; width: 100%; }
        .m-cert-srv { font-size: 0.96rem; font-weight: 700; color: #183a32; }
        .m-cert-branch { font-size: 0.8rem; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #6b4309; }
        .m-cert-badge { width: 48px; height: 48px; border-radius: 999px; background: radial-gradient(circle at 30% 30%, #fff7dc, #d4a13c 62%, #183a32 145%); color: #0e241f; border: 2px solid #183a32; font-size: 1.15rem; font-weight: 700; display: flex; align-items: center; justify-content: center; margin: 0 auto 8px; }
        .m-cert-code { font-size: 0.78rem; font-weight: 700; color: #102a23; background: rgba(255, 249, 224, 0.65); padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(24, 58, 50, 0.25); }

        .modal-reviews-col, .m-rev-list { display: flex; flex-direction: column; gap: 10px; }
        .m-rev-form { background: rgba(249, 247, 242, 0.05); border: 1.5px solid rgba(255, 226, 158, 0.6); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
        .m-rev-title, .m-rev-list-heading { font-size: 0.88rem; font-weight: 700; text-transform: uppercase; color: #ffebb8; }
        .m-rev-form input, .m-rev-form textarea { width: 100%; padding: 10px 14px; border-radius: 11px; border: 1.5px solid #ffe29e; background: var(--champagne-bg); color: var(--emerald-dark); font-family: inherit; font-weight: 600; }
        .score-header-line { display: flex; justify-content: space-between; font-size: 0.92rem; color: #ffebb8; }
        .score-status-pill { background: rgba(255, 236, 184, 0.25); border: 1px solid #ffe29e; padding: 3px 12px; border-radius: 999px; font-weight: 700; }
        .score-buttons-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 6px; }
        .score-btn { border: 1.5px solid rgba(255, 226, 158, 0.52); background: rgba(249, 247, 242, 0.08); color: var(--champagne-bg); border-radius: 11px; padding: 8px 6px; font-weight: 700; display: flex; justify-content: center; gap: 4px; }
        .score-btn.filled { background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); border-color: #ffffff; }
        .m-rev-submit { align-self: flex-start; background: linear-gradient(135deg, #fff4d4, #dfb974); color: var(--emerald-dark); border: 1.5px solid #ffffff; border-radius: 999px; padding: 10px 24px; font-weight: 700; }
        .m-saved-toast { font-weight: 700; color: #ffebb8; }
        .m-rev-card { background: rgba(249, 247, 242, 0.06); border: 1px solid rgba(255, 226, 158, 0.45); border-radius: 14px; padding: 12px 15px; }
        .m-rev-head { display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 700; color: #ffebb8; margin-bottom: 4px; }
        .m-rev-comment { font-size: 0.94rem; color: var(--champagne-warm); }

        .minimal-footer { position: relative; z-index: 1; background: #102a23; color: var(--champagne-bg); padding: 20px 4%; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; border-top: 2px solid #ffe29e; }
        .footer-links { display: flex; gap: 20px; }
        .footer-links a { color: #ffebb8; text-decoration: none; font-weight: 600; }

        @media (max-width: 1280px) { .four-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 1180px) {
          .atelier-pill-nav { display: none; }
          .atelier-pill-nav.open { display: block; position: absolute; top: 100%; left: 0; width: 100%; background: var(--emerald-dark); padding: 18px 6%; }
          .atelier-pill-nav.open ul { flex-direction: column; align-items: flex-start; gap: 10px; }
          .burger-btn { display: inline-block; }
        }
        @media (max-width: 980px) { .simple-limits-row { grid-template-columns: 1fr; } }
        @media (max-width: 680px) {
          .four-grid { grid-template-columns: 1fr; }
          .work-carousel-viewport { height: 260px; }
        }
      `}</style>

      <div className="click-burst-layer" aria-hidden="true">
        {pulseWaveKey > 0 && <div key={pulseWaveKey} className="screen-pulse-flash" />}
        {clickBursts.map((b) => (
          <React.Fragment key={b.id}>
            <span className="burst-shockwave-outer" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-shockwave-inner" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            {["b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8"].map((cls) => (
              <span key={cls} className={`burst-star ${cls}`} style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            ))}
          </React.Fragment>
        ))}
      </div>

      <header className="top-bar">
        <Link href="/" className="brand-mark">Ros<span>ē</span>a</Link>
        <nav className={`atelier-pill-nav ${menuOpen ? "open" : ""}`}>
          <ul>
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={item.active ? "page" : undefined} className={`atelier-pill-link ${item.tone} ${item.active ? "is-active" : ""}`} onClick={() => setMenuOpen(false)}>
                  {item.active && <span aria-hidden="true">✦</span>}
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="right-controls">
          <div className="lang-box" ref={langBoxRef}>
            <button type="button" className="lang-trigger" onClick={() => setLangOpen((p) => !p)} aria-label="Dil seçimi">
              <span>{lang.toUpperCase()}</span>
              <span>▾</span>
            </button>
            {langOpen && (
              <div className="lang-menu" role="menu">
                {LANG_OPTIONS.map((opt) => (
                  <button key={opt.code} type="button" className={`lang-option ${lang === opt.code ? "selected" : ""}`} onClick={(e) => changeLang(opt.code, e)}>
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link href="/account" className="account-text-link">{t.account}</Link>
          <button type="button" className="burger-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menyu">☰</button>
        </div>
      </header>

      <div className="specialists-stage">
        <div className="gold-green-pattern-layer" aria-hidden="true" />
        <div className="bg-four-stars" aria-hidden="true">
          <span className="bg-star gold-four s1">✦</span><span className="bg-star green-four s2">✦</span>
          <span className="bg-star gold-four s3">✦</span><span className="bg-star green-four s4">✦</span>
          <span className="bg-star gold-four s5">✦</span><span className="bg-star green-four s6">✦</span>
          <span className="bg-star gold-four s7">✦</span><span className="bg-star green-four s8">✦</span>
        </div>

        <main className="page-main">
          <div className="hero-row">
            <div>
              <h1 className="atelier-shimmer-hero">
                <span>{t.pageTitleLeft}</span>
                <span className="star-ornament-light">{t.pageTitleStar}</span>
                <span>{t.pageTitleRight}</span>
              </h1>
              <p className="hero-sub">{t.pageSub}</p>
            </div>
            <div className="total-pill">✦ {filteredSpecialists.length} / {specialists.length} {t.specialistsWord}</div>
          </div>

          <section className="filters-box">
            <div className="simple-filter-line">
              <div className="simple-filter-group">
                <span className="simple-filter-label">{t.branchLabel}:</span>
                <button type="button" className={`pill-btn ${branchFilter === "ALL" ? "active" : ""}`} onClick={() => setBranchFilter("ALL")}>{t.allBranches}</button>
                {BRANCHES.map((br) => (
                  <button key={br} type="button" className={`pill-btn ${branchFilter === br ? "active" : ""}`} onClick={() => setBranchFilter(br)}>{br}</button>
                ))}
              </div>
              <button type="button" className="reset-mini-pill" onClick={resetAllFilters}>{t.resetFilters}</button>
            </div>

            <div className="simple-filter-group">
              <span className="simple-filter-label">{t.specialtyLabel}:</span>
              <button type="button" className={`pill-btn ${categoryFilter === "ALL" ? "active" : ""}`} onClick={() => setCategoryFilter("ALL")}>{t.allSpecialties}</button>
              {CATEGORIES.map((cat) => (
                <button key={cat.key} type="button" className={`pill-btn ${categoryFilter === cat.key ? "active" : ""}`} onClick={() => setCategoryFilter(cat.key)}>{cat.label[lang]}</button>
              ))}
            </div>

            <div className="simple-limits-row">
              <div className="simple-limit-item">
                <div className="simple-limit-top">
                  <span className="simple-filter-label">{t.priceFilterLabel}:</span>
                  <span className="filter-val-chip">{maxPriceLimit >= priceBounds.max ? t.anyLimit : `≤ ${maxPriceLimit} AZN`}</span>
                </div>
                <input type="range" className="range-slider-input" min={priceBounds.min} max={priceBounds.max} step={1} value={maxPriceLimit} onChange={(e) => setMaxPriceLimit(Number(e.target.value))} aria-label={t.priceFilterLabel} />
                <div className="simple-presets">
                  <span>{priceBounds.min} – {priceBounds.max} AZN</span>
                  <div className="simple-filter-group">
                    {[40, 65, 90, priceBounds.max].map((preset) => (
                      <button key={preset} type="button" className={`quick-limit-btn ${maxPriceLimit === preset ? "active" : ""}`} onClick={() => setMaxPriceLimit(preset)}>
                        {preset === priceBounds.max ? t.anyLimit : `${preset} AZN`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="simple-limit-item">
                <div className="simple-limit-top">
                  <span className="simple-filter-label">{t.durationFilterLabel}:</span>
                  <span className="filter-val-chip">{maxDurationLimit >= durationBounds.max ? t.anyLimit : `≤ ${maxDurationLimit} ${t.minUnit}`}</span>
                </div>
                <input type="range" className="range-slider-input" min={durationBounds.min} max={durationBounds.max} step={5} value={maxDurationLimit} onChange={(e) => setMaxDurationLimit(Number(e.target.value))} aria-label={t.durationFilterLabel} />
                <div className="simple-presets">
                  <span>{durationBounds.min} – {durationBounds.max} {t.minUnit}</span>
                  <div className="simple-filter-group">
                    {[45, 60, 90, durationBounds.max].map((preset) => (
                      <button key={preset} type="button" className={`quick-limit-btn ${maxDurationLimit === preset ? "active" : ""}`} onClick={() => setMaxDurationLimit(preset)}>
                        {preset === durationBounds.max ? t.anyLimit : `${preset} ${t.minUnit}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="four-grid">
            {filteredSpecialists.map((sp) => {
              const categoryLabel = CATEGORIES.find((c) => c.key === sp.category)?.label[lang] || sp.category;

              return (
                <article key={sp.id} className="sp-tile" onClick={(e) => openSpecialistModal(sp.id, "works", e)}>
                  <div>
                    <div className="sp-top">
                      <img
                        src={sp.photo}
                        alt={sp.name}
                        className="sp-portrait"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (img.dataset.fallbackApplied) return;
                          img.dataset.fallbackApplied = "1";
                          img.src = sp.fallbackPhoto;
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <h2 className="sp-title">{sp.name}</h2>
                        <div className="sp-role-txt">{sp.role[lang]}</div>
                      </div>
                      <span className="sp-rate-tag">★ {sp.rating.toFixed(1)}</span>
                    </div>

                    <p className="sp-desc">{sp.bio[lang]}</p>

                    <div className="sp-badges">
                      <span className="sp-badge">{sp.branch}</span>
                      <span className="sp-badge-gold">{sp.priceAzn} AZN</span>
                      <span className="sp-badge-gold">{sp.durationMin} {t.minUnit}</span>
                      <span className="sp-badge">{sp.experienceYears} {t.expSuffix}</span>
                      <span className="sp-badge">{sp.languages.join(" · ")}</span>
                      <span className="sp-badge-fill">✦ {categoryLabel}</span>
                    </div>
                  </div>

                  <div className="sp-footer-actions" onClick={(e) => e.stopPropagation()}>
                    <Link
                      href={`/booking?specialistId=${encodeURIComponent(sp.id)}&specialist=${encodeURIComponent(sp.name)}&branch=${encodeURIComponent(sp.branch)}&category=${encodeURIComponent(sp.category)}`}
                      className="cta-gold"
                      onClick={() => persistPreselectedSpecialist(sp)}
                    >
                      {t.bookBtn}
                    </Link>
                    <button type="button" className="open-modal-btn" onClick={(e) => openSpecialistModal(sp.id, "works", e)}>
                      {t.worksCertReviewBtn} ({sp.reviews.length})
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </main>
      </div>

      {activeModalSpecialist && (
        <div className="modal-backdrop" onClick={() => setModalSpecialistId(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <div>
                <h2 className="modal-sp-name">{activeModalSpecialist.name}</h2>
                <div className="modal-sp-sub">
                  {activeModalSpecialist.branch} · {activeModalSpecialist.role[lang]} · {activeModalSpecialist.priceAzn} AZN · {activeModalSpecialist.durationMin} {t.minUnit} · ★ {activeModalSpecialist.rating.toFixed(1)}
                </div>
              </div>
              <button type="button" className="close-modal-btn" onClick={() => setModalSpecialistId(null)} aria-label="Pəncərəni bağla">✕</button>
            </div>

            <div className="modal-tabs-bar">
              <button type="button" className={`modal-tab-btn ${modalTab === "works" ? "active" : ""}`} onClick={() => { setModalTab("works"); setWorkPhotoIndex(0); }}>
                ✦ {t.tabWorks} ({activePhotos.length})
              </button>
              <button type="button" className={`modal-tab-btn ${modalTab === "cert" ? "active" : ""}`} onClick={() => setModalTab("cert")}>
                ✦ {t.tabCert}
              </button>
              <button type="button" className={`modal-tab-btn ${modalTab === "reviews" ? "active" : ""}`} onClick={() => setModalTab("reviews")}>
                ★ {t.tabReviews} ({activeModalSpecialist.reviews.length})
              </button>
            </div>

            {modalTab === "works" && (
              <div className="single-work-modal-card">
                <div className="work-carousel-viewport">
                  <img
                    src={activePhotos[safePhotoIndex]}
                    alt={`${activeModalSpecialist.name} — ${activeModalSpecialist.serviceTitle[lang]} (${safePhotoIndex + 1}/${activePhotos.length})`}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied) return;
                      img.dataset.fallbackApplied = "1";
                      img.src = WORK_FALLBACK_PHOTO;
                    }}
                  />
                  <button type="button" className="carousel-arrow-btn prev" onClick={() => stepWorkPhoto(-1)} aria-label={t.prevWork}>‹</button>
                  <button type="button" className="carousel-arrow-btn next" onClick={() => stepWorkPhoto(1)} aria-label={t.nextWork}>›</button>
                  <span className="carousel-counter-pill">{safePhotoIndex + 1} / {activePhotos.length}</span>
                </div>
                <div className="work-showcase-caption">
                  <span>✦ {activeModalSpecialist.serviceTitle[lang]}</span>
                  <div className="carousel-dots-row" role="tablist" aria-label="Əl işi şəkilləri">
                    {activePhotos.map((_, i) => (
                      <button key={i} type="button" className={`carousel-dot ${i === safePhotoIndex ? "active" : ""}`} onClick={() => setWorkPhotoIndex(i)} aria-label={`Şəkil ${i + 1}`} />
                    ))}
                  </div>
                  <span>{activeModalSpecialist.branch} · {activeModalSpecialist.priceAzn} AZN</span>
                </div>
              </div>
            )}

            {modalTab === "cert" && (
              <div className="modal-a4-cert">
                <div className="m-cert-pattern" aria-hidden="true" />
                <span className="m-cert-corner tl" aria-hidden="true" />
                <span className="m-cert-corner tr" aria-hidden="true" />
                <span className="m-cert-corner bl" aria-hidden="true" />
                <span className="m-cert-corner br" aria-hidden="true" />
                <div className="m-cert-content">
                  <div>
                    <div className="m-cert-brand">Ros<span>ē</span>a</div>
                    <div className="m-cert-tag">{t.certTag}</div>
                  </div>
                  <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
                    <div className="m-cert-branch">✦ {activeModalSpecialist.branch} ✦</div>
                    <div className="m-cert-name">{activeModalSpecialist.name}</div>
                    <div className="m-cert-divider" />
                    <div className="m-cert-srv">{activeModalSpecialist.serviceTitle[lang]}</div>
                  </div>
                  <div>
                    <div className="m-cert-badge" aria-hidden="true">✦</div>
                    <div className="m-cert-code">{activeModalSpecialist.certificateCode} · {activeModalSpecialist.certificateIssuer}</div>
                  </div>
                </div>
              </div>
            )}

            {modalTab === "reviews" && (
              <div className="modal-reviews-col">
                <form className="m-rev-form" onSubmit={handleModalReviewSubmit}>
                  <div className="m-rev-title">{t.formTitle}</div>
                  <input type="text" placeholder={t.namePlaceholder} value={authorInput} onChange={(e) => setAuthorInput(e.target.value)} required />
                  <div>
                    <div className="score-header-line">
                      <span>5 ★</span>
                      <span className="score-status-pill">{t.scoreLabels[displayScore]}</span>
                    </div>
                    <div className="score-buttons-row" onMouseLeave={() => setHoverScore(null)}>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button key={num} type="button" className={`score-btn ${num <= displayScore ? "filled" : ""} ${poppedScore === num ? "is-popping" : ""}`} onMouseEnter={() => setHoverScore(num)} onClick={(e) => handleScoreClick(num, e)}>
                          <span>★</span>
                          <span>{num}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea rows={2} placeholder={t.commentPlaceholder} value={commentInput} onChange={(e) => setCommentInput(e.target.value)} required />
                  <button type="submit" className="m-rev-submit">{t.submitReview}</button>
                  {savedNotice && <div className="m-saved-toast">{t.reviewSaved}</div>}
                </form>

                <div className="m-rev-list">
                  <div className="m-rev-list-heading">{t.reviewsHeading} ({activeModalSpecialist.reviews.length})</div>
                  {activeModalSpecialist.reviews.map((rev) => (
                    <div key={rev.id} className="m-rev-card">
                      <div className="m-rev-head">
                        <span>{rev.author}</span>
                        <span>★ {rev.rating.toFixed(1)} · {rev.date}</span>
                      </div>
                      <p className="m-rev-comment">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="minimal-footer">
        <div>{t.footerText}</div>
        <div className="footer-links">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="https://wa.me/994504102201" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </footer>
    </div>
  );
}