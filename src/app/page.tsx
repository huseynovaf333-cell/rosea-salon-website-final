"use client";

import React, { useState, useEffect, useRef } from "react";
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

const translations: Record<
  Lang,
  {
    nav: {
      home: string;
      salons: string;
      services: string;
      specialists: string;
      cards: string;
      guide: string;
      contact: string;
    };
    ctaTop: string;
    adminTop: string;
    eyebrow: string;
    phraseLeft: string;
    phraseAmp: string;
    phraseRight: string;
    subtitle: string;
    btnBook: string;
    btnSalons: string;
    footerText: string;
  }
> = {
  az: {
    nav: {
      home: "Ana Səhifə",
      salons: "Salonlar",
      services: "Xidmətlər",
      specialists: "Mütəxəssislər",
      cards: "VIP & Hədiyyə Kartı",
      guide: "Bələdçi",
      contact: "Əlaqələr",
    },
    ctaTop: "Hesabım",
    adminTop: "Admin",
    eyebrow: "Rosēa Beauty & Wellness Atelier",
    phraseLeft: "Hər Toxunuşda",
    phraseAmp: "✦",
    phraseRight: "Parlayan Zəriflik",
    subtitle:
      "Özünüzə ayırdığınız hər anı sakitlik, incəlik və peşəkar baxımla xüsusi xatirəyə çevirin.",
    btnBook: "İndi Rezerv Et",
    btnSalons: "Salonlara Bax",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
    nav: {
      home: "Главная",
      salons: "Салоны",
      services: "Услуги",
      specialists: "Специалисты",
      cards: "VIP и Подарочные карты",
      guide: "Гид",
      contact: "Контакты",
    },
    ctaTop: "Кабинет",
    adminTop: "Админ",
    eyebrow: "Rosēa Beauty & Wellness Atelier",
    phraseLeft: "Сияние",
    phraseAmp: "✦",
    phraseRight: "В Каждом Прикосновении",
    subtitle:
      "Превратите каждое мгновение заботы о себе в атмосферу спокойствия и утончённой красоты.",
    btnBook: "Забронировать",
    btnSalons: "Смотреть салоны",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  en: {
    nav: {
      home: "Home",
      salons: "Salons",
      services: "Services",
      specialists: "Specialists",
      cards: "VIP & Gift Cards",
      guide: "Guide",
      contact: "Contact",
    },
    ctaTop: "Account",
    adminTop: "Admin",
    eyebrow: "Rosēa Beauty & Wellness Atelier",
    phraseLeft: "Radiant Grace",
    phraseAmp: "✦",
    phraseRight: "In Every Touch",
    subtitle:
      "Turn every moment of self-care into a serene ritual of poise, warmth, and refined artistry.",
    btnBook: "Book Now",
    btnSalons: "Explore Salons",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  tr: {
    nav: {
      home: "Ana Sayfa",
      salons: "Salonlar",
      services: "Hizmetler",
      specialists: "Uzmanlar",
      cards: "VIP & Hediye Kartı",
      guide: "Rehber",
      contact: "İletişim",
    },
    ctaTop: "Hesabım",
    adminTop: "Admin",
    eyebrow: "Rosēa Beauty & Wellness Atelier",
    phraseLeft: "Her Dokunuşta",
    phraseAmp: "✦",
    phraseRight: "Parlayan Zarafet",
    subtitle:
      "Kendinize ayırdığınız her anı huzur, incelik ve özenli dokunuşlarla unutulmaz kılın.",
    btnBook: "Şimdi Rezerve Et",
    btnSalons: "Salonlara Bak",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

export default function HomePage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const langBoxRef = useRef<HTMLDivElement>(null);
  const burstIdRef = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem("rosea_lang") as Lang | null;
    if (saved && translations[saved]) {
      setLang(saved);
    }
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        langBoxRef.current &&
        !langBoxRef.current.contains(e.target as Node)
      ) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = ++burstIdRef.current;
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-14), { id, x, y }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 850);
  };

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    localStorage.setItem("rosea_lang", newLang);
  };

  const t = translations[lang];

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm", active: true },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne", active: false },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: false },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: false },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm", active: false },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: false },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: false },
  ];

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
      onClick={handlePageClick}
    >
      <style jsx global>{`
        :root {
          --champagne: #f9f7f2;
          --sand-gold: #dfd0b0;
          --emerald: #183a32;
          --emerald-dark: #112a24;
          --gold: #c6a467;
          --gold-soft: #e6ca94;
        }

        *,
        *::before,
        *::after {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        html,
        body {
          background-color: var(--emerald);
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 17px;
          overflow-x: hidden;
        }

        .click-burst-layer {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 999;
          overflow: hidden;
        }

        .click-burst-origin {
          position: fixed;
          width: 0;
          height: 0;
          pointer-events: none;
        }

        .click-ring-outer {
          position: absolute;
          width: 18px;
          height: 18px;
          margin: -9px 0 0 -9px;
          border-radius: 999px;
          border: 2px solid var(--gold-soft);
          box-shadow: 0 0 18px rgba(230, 202, 148, 0.85);
          animation: clickRingExpand 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .click-ring-inner {
          position: absolute;
          width: 10px;
          height: 10px;
          margin: -5px 0 0 -5px;
          border-radius: 999px;
          background: radial-gradient(circle, #fff8e2 0%, var(--gold) 70%, transparent 100%);
          animation: clickCorePop 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .click-spark {
          position: absolute;
          color: var(--gold-soft);
          font-size: 1.05rem;
          line-height: 1;
          margin: -7px 0 0 -7px;
          text-shadow: 0 0 12px rgba(255, 240, 196, 0.95);
          animation: clickSparkFly 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .click-spark.s1 { --tx: 34px; --ty: -28px; --rot: 160deg; }
        .click-spark.s2 { --tx: -36px; --ty: -24px; --rot: -180deg; }
        .click-spark.s3 { --tx: 32px; --ty: 30px; --rot: 210deg; }
        .click-spark.s4 { --tx: -32px; --ty: 32px; --rot: -220deg; }
        .click-spark.s5 { --tx: 0px; --ty: -42px; --rot: 140deg; }
        .click-spark.s6 { --tx: 44px; --ty: 4px; --rot: 190deg; }

        .top-bar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 100;
          background: rgba(24, 58, 50, 0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(198, 164, 103, 0.36);
          padding: 14px 3.5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 8px 26px rgba(0, 0, 0, 0.24);
          animation: headerDropSpring 0.85s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }

        .brand-mark {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.7rem;
          color: var(--champagne);
          text-decoration: none;
          line-height: 1;
          white-space: nowrap;
          transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .brand-mark:hover {
          transform: scale(1.12) rotate(-3deg);
          text-shadow: 0 0 20px rgba(230, 202, 148, 0.55);
        }

        .brand-mark:active {
          transform: scale(0.92) rotate(2deg);
        }

        .brand-mark span {
          color: var(--gold);
          display: inline-block;
          animation: logoAccentBounce 2.8s ease-in-out infinite;
        }

        .atelier-pill-nav ul {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .atelier-pill-nav ul li {
          animation: pillPopIn 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) both;
        }
        .atelier-pill-nav ul li:nth-child(1) { animation-delay: 0.05s; }
        .atelier-pill-nav ul li:nth-child(2) { animation-delay: 0.1s; }
        .atelier-pill-nav ul li:nth-child(3) { animation-delay: 0.15s; }
        .atelier-pill-nav ul li:nth-child(4) { animation-delay: 0.2s; }
        .atelier-pill-nav ul li:nth-child(5) { animation-delay: 0.25s; }
        .atelier-pill-nav ul li:nth-child(6) { animation-delay: 0.3s; }
        .atelier-pill-nav ul li:nth-child(7) { animation-delay: 0.35s; }

        .atelier-pill-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.22rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 7px 15px;
          border-radius: 999px;
          white-space: nowrap;
          overflow: hidden;
          background: rgba(249, 247, 242, 0.04);
          border: 1px solid rgba(198, 164, 103, 0.26);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
          transition: all 0.34s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .atelier-pill-link::before {
          content: "";
          position: absolute;
          top: 0;
          left: -135%;
          width: 70%;
          height: 100%;
          background: linear-gradient(
            115deg,
            transparent,
            rgba(255, 245, 214, 0.32),
            transparent
          );
          transition: left 0.55s ease;
          pointer-events: none;
        }

        .atelier-pill-link:hover::before {
          left: 150%;
        }

        .atelier-pill-link:hover {
          transform: translateY(-4px) scale(1.06);
          background: rgba(198, 164, 103, 0.2);
          border-color: var(--gold-soft);
          box-shadow: 0 10px 22px rgba(198, 164, 103, 0.35);
        }

        .atelier-pill-link:active {
          transform: translateY(1px) scale(0.9);
          box-shadow: 0 0 24px rgba(230, 202, 148, 0.75);
        }

        .nav-g-warm {
          color: var(--gold-soft);
        }
        .nav-g-warm:hover {
          color: #fff2d4;
          background: rgba(198, 164, 103, 0.22);
          border-color: var(--gold-soft);
        }

        .nav-g-champagne {
          color: var(--champagne);
        }
        .nav-g-champagne:hover {
          color: var(--gold-soft);
        }

        .nav-g-sand {
          color: var(--sand-gold);
        }
        .nav-g-sand:hover {
          color: #fff4dc;
        }

        .atelier-pill-link.is-active {
          color: var(--emerald-dark);
          background: linear-gradient(
            135deg,
            #f3e2bc 0%,
            var(--gold-soft) 48%,
            var(--gold) 100%
          );
          border: 1.5px solid #fff2d6;
          box-shadow:
            0 0 18px rgba(235, 204, 138, 0.72),
            0 4px 14px rgba(17, 42, 36, 0.35),
            inset 0 1px 1px rgba(255, 255, 255, 0.75);
          transform: translateY(-1px);
          animation: activeTabShimmer 2.8s ease-in-out infinite;
        }

        .active-sparkle-dot {
          font-size: 0.82rem;
          line-height: 1;
          color: var(--emerald);
          text-shadow: 0 0 8px rgba(255, 248, 225, 0.9);
          display: inline-block;
          animation: activeDotTurbo 2.4s ease-in-out infinite;
        }

        @keyframes activeTabShimmer {
          0%,
          100% {
            box-shadow:
              0 0 15px rgba(235, 204, 138, 0.65),
              0 4px 14px rgba(17, 42, 36, 0.32),
              inset 0 1px 1px rgba(255, 255, 255, 0.72);
          }
          50% {
            box-shadow:
              0 0 24px rgba(247, 224, 168, 0.92),
              0 5px 18px rgba(198, 164, 103, 0.55),
              inset 0 1px 2px rgba(255, 255, 255, 0.92);
          }
        }

        .right-controls {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .lang-box {
          position: relative;
        }

        .lang-trigger {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: linear-gradient(
            135deg,
            rgba(17, 42, 36, 0.95),
            rgba(24, 58, 50, 0.95)
          );
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 999px;
          color: var(--gold-soft);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          letter-spacing: 0.8px;
          padding: 7px 14px;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 4px 12px rgba(0, 0, 0, 0.2);
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .lang-trigger:hover,
        .lang-trigger.open {
          border-color: var(--gold-soft);
          color: #fff3d6;
          box-shadow: 0 0 18px rgba(198, 164, 103, 0.36);
          transform: translateY(-2px) scale(1.05);
        }

        .lang-trigger:active {
          transform: scale(0.9);
        }

        .lang-caret {
          font-size: 0.8rem;
          color: var(--gold);
          display: inline-block;
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .lang-trigger.open .lang-caret {
          transform: rotate(180deg) scale(1.2);
        }

        .lang-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 84px;
          background: rgba(17, 42, 36, 0.98);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 14px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.42);
          z-index: 150;
          transform-origin: top right;
          animation: menuBounceOpen 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .lang-option {
          border: none;
          background: transparent;
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 600;
          font-size: 0.9rem;
          letter-spacing: 0.6px;
          padding: 7px 11px;
          border-radius: 9px;
          text-align: center;
          cursor: pointer;
          transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .lang-option:hover {
          background: rgba(198, 164, 103, 0.2);
          color: var(--gold-soft);
          transform: scale(1.08);
        }

        .lang-option:active {
          transform: scale(0.92);
        }

        .lang-option.selected {
          background: rgba(198, 164, 103, 0.26);
          color: #fff2d4;
          font-weight: 700;
        }

        .admin-shield-link {
          text-decoration: none;
          font-size: 0.92rem;
          font-weight: 700;
          color: var(--gold-soft);
          background: rgba(17, 42, 36, 0.9);
          border: 1px solid rgba(230, 202, 148, 0.55);
          padding: 7px 14px;
          border-radius: 999px;
          white-space: nowrap;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .admin-shield-link:hover {
          background: rgba(230, 202, 148, 0.22);
          color: #fff4dc;
          transform: translateY(-3px) scale(1.07);
          box-shadow: 0 8px 18px rgba(198, 164, 103, 0.32);
        }

        .admin-shield-link:active {
          transform: scale(0.9);
        }

        .account-text-link {
          position: relative;
          overflow: hidden;
          text-decoration: none;
          font-size: 0.96rem;
          font-weight: 700;
          color: var(--emerald);
          background: linear-gradient(135deg, #f3e2bc, var(--gold-soft));
          padding: 7px 16px;
          border-radius: 999px;
          white-space: nowrap;
          box-shadow: 0 4px 14px rgba(198, 164, 103, 0.28);
          transition: all 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .account-text-link::before {
          content: "";
          position: absolute;
          top: 0;
          left: -120%;
          width: 65%;
          height: 100%;
          background: linear-gradient(
            120deg,
            transparent,
            rgba(255, 255, 255, 0.75),
            transparent
          );
          transition: left 0.5s ease;
        }

        .account-text-link:hover::before {
          left: 145%;
        }

        .account-text-link:hover {
          background: var(--champagne);
          transform: translateY(-3px) scale(1.08);
          box-shadow: 0 10px 24px rgba(230, 202, 148, 0.55);
        }

        .account-text-link:active {
          transform: scale(0.9);
        }

        .burger-btn {
          display: none;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.5);
          border-radius: 8px;
          padding: 5px 11px;
          font-size: 1.35rem;
          color: var(--gold-soft);
          cursor: pointer;
          transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .burger-btn:hover {
          transform: scale(1.12) rotate(6deg);
        }

        .burger-btn:active {
          transform: scale(0.88);
        }

        .atelier-hero {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 115px 24px 60px;
          background: url("https://images.fresha.com/locations/location-profile-images/880008/6453856/22680ab4-b36f-4830-9650-3ad30f6b635c-CharlchapmanBeautyStudios-GB-England-Redditch-HeadlessCross-Fresha.jpg?class=venue-gallery-mobile&f_width=1920&f_quality=75")
            center/cover no-repeat;
        }

        .atelier-hero::before {
          content: "";
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(24, 58, 50, 0.72) 0%,
            rgba(24, 58, 50, 0.58) 50%,
            rgba(24, 58, 50, 0.82) 100%
          );
          z-index: 1;
        }

        .hero-inner {
          position: relative;
          z-index: 2;
          max-width: 1000px;
          animation: softRise 1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .hero-kicker {
          font-family: var(--font-jakarta), sans-serif;
          font-size: 0.95rem;
          font-weight: 700;
          letter-spacing: 3.5px;
          text-transform: uppercase;
          color: var(--gold-soft);
          margin-bottom: 18px;
        }

        .script-shimmer-headline {
          position: relative;
          display: inline-block;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(3.8rem, 7.6vw, 6.6rem);
          font-weight: 400;
          line-height: 1.15;
          padding: 0 28px 14px;
          margin-bottom: 22px;
          background: linear-gradient(
            115deg,
            #f9f7f2 0%,
            #ebd098 30%,
            #c6a467 52%,
            #fff2d4 75%,
            #e6ca94 100%
          );
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 8px 24px rgba(0, 0, 0, 0.42));
          animation: goldShimmerWave 6s ease-in-out infinite;
        }

        .script-shimmer-headline::after {
          content: "";
          position: absolute;
          left: 10%;
          bottom: 0;
          width: 80%;
          height: 1.5px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(230, 202, 148, 0.85),
            var(--gold),
            rgba(230, 202, 148, 0.85),
            transparent
          );
        }

        .star-ornament {
          font-family: var(--font-cormorant), serif;
          -webkit-text-fill-color: var(--gold-soft);
          color: var(--gold-soft);
          font-size: 0.54em;
          margin: 0 12px;
          display: inline-block;
          vertical-align: middle;
          animation: starPulse 3.2s ease-in-out infinite;
        }

        .hero-lead {
          font-family: var(--font-cormorant), serif;
          font-size: clamp(1.42rem, 2.65vw, 1.98rem);
          font-style: italic;
          color: rgba(249, 247, 242, 0.94);
          max-width: 680px;
          margin: 0 auto 42px;
          line-height: 1.48;
          animation: leadDramaticFloat 4.2s ease-in-out infinite;
        }

        .action-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
          flex-wrap: wrap;
        }

        .reserve-glow-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 17px 40px;
          border-radius: 999px;
          background: linear-gradient(135deg, #d7b678, var(--gold), #edd29d);
          color: var(--emerald);
          font-weight: 700;
          font-size: 1.1rem;
          text-decoration: none;
          overflow: hidden;
          box-shadow: 0 12px 30px rgba(198, 164, 103, 0.45);
          transition: all 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
          animation: reserveDramaticBounce 3.2s ease-in-out infinite;
        }

        .reserve-glow-btn::before {
          content: "";
          position: absolute;
          top: 0;
          left: -130%;
          width: 65%;
          height: 100%;
          background: linear-gradient(
            120deg,
            transparent,
            rgba(255, 255, 255, 0.82),
            transparent
          );
          animation: ultraSheen 3.6s ease-in-out infinite;
          transition: left 0.6s ease;
        }

        .reserve-glow-btn:hover::before {
          left: 150%;
        }

        .reserve-glow-btn:hover {
          transform: translateY(-7px) scale(1.09) rotate(-1deg);
          background: linear-gradient(135deg, #fff5db, var(--gold-soft));
          box-shadow: 0 22px 44px rgba(230, 202, 148, 0.72);
          animation-play-state: paused;
        }

        .reserve-glow-btn:active {
          transform: translateY(2px) scale(0.9);
          box-shadow: 0 0 36px rgba(255, 244, 210, 0.95);
        }

        .btn-star-spin {
          display: inline-block;
          animation: starSpinBeat 2.4s ease-in-out infinite;
          transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .reserve-glow-btn:hover .btn-star-spin {
          transform: rotate(180deg) scale(1.4);
        }

        .salons-outline-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 16px 38px;
          border-radius: 999px;
          background: rgba(24, 58, 50, 0.56);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(249, 247, 242, 0.65);
          color: var(--champagne);
          font-weight: 600;
          font-size: 1.1rem;
          text-decoration: none;
          transition: all 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
          animation: outlineGentlePulse 4s ease-in-out infinite;
        }

        .salons-outline-btn:hover {
          background: var(--champagne);
          color: var(--emerald);
          border-color: var(--champagne);
          transform: translateY(-7px) scale(1.07) rotate(1deg);
          box-shadow: 0 18px 34px rgba(0, 0, 0, 0.35);
          animation-play-state: paused;
        }

        .salons-outline-btn:active {
          transform: translateY(2px) scale(0.91);
        }

        .btn-arrow-jump {
          display: inline-block;
          animation: arrowHop 2.2s ease-in-out infinite;
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .salons-outline-btn:hover .btn-arrow-jump {
          transform: translateX(9px) scale(1.25);
        }

        .minimal-footer {
          background: var(--emerald-dark);
          color: rgba(249, 247, 242, 0.85);
          padding: 20px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 0.98rem;
          border-top: 1px solid rgba(198, 164, 103, 0.35);
        }

        .footer-links {
          display: flex;
          gap: 20px;
        }

        .footer-links a {
          position: relative;
          color: var(--gold-soft);
          text-decoration: none;
          font-weight: 500;
          display: inline-block;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .footer-links a:hover {
          color: var(--champagne);
          transform: translateY(-4px) scale(1.14);
          text-shadow: 0 0 14px rgba(230, 202, 148, 0.65);
        }

        .footer-links a:active {
          transform: scale(0.88);
        }

        @keyframes clickRingExpand {
          0% {
            transform: scale(0.25);
            opacity: 1;
          }
          100% {
            transform: scale(4.8);
            opacity: 0;
          }
        }

        @keyframes clickCorePop {
          0% {
            transform: scale(0.4);
            opacity: 1;
          }
          100% {
            transform: scale(2.8);
            opacity: 0;
          }
        }

        @keyframes clickSparkFly {
          0% {
            transform: translate3d(0, 0, 0) scale(0.5) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translate3d(var(--tx, 28px), var(--ty, -28px), 0)
              scale(1.35) rotate(var(--rot, 180deg));
            opacity: 0;
          }
        }

        @keyframes headerDropSpring {
          from {
            opacity: 0;
            transform: translateY(-22px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes logoAccentBounce {
          0%,
          100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-4px) scale(1.18);
          }
        }

        @keyframes pillPopIn {
          from {
            opacity: 0;
            transform: translateY(-12px) scale(0.88);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes activeDotTurbo {
          0%,
          100% {
            transform: rotate(0deg) scale(1);
          }
          50% {
            transform: rotate(180deg) scale(1.35);
          }
        }

        @keyframes menuBounceOpen {
          from {
            opacity: 0;
            transform: translateY(-10px) scale(0.88);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes leadDramaticFloat {
          0%,
          100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-6px) scale(1.018);
          }
        }

        @keyframes reserveDramaticBounce {
          0%,
          100% {
            transform: translateY(0) scale(1);
            box-shadow: 0 12px 30px rgba(198, 164, 103, 0.42);
          }
          50% {
            transform: translateY(-6px) scale(1.035);
            box-shadow: 0 20px 42px rgba(230, 202, 148, 0.68);
          }
        }

        @keyframes ultraSheen {
          0%,
          58% {
            left: -130%;
          }
          100% {
            left: 150%;
          }
        }

        @keyframes outlineGentlePulse {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-4px);
          }
        }

        @keyframes starSpinBeat {
          0%,
          100% {
            transform: scale(1) rotate(0deg);
          }
          50% {
            transform: scale(1.32) rotate(45deg);
          }
        }

        @keyframes arrowHop {
          0%,
          100% {
            transform: translateX(0);
          }
          50% {
            transform: translateX(5px);
          }
        }

        @keyframes softRise {
          from {
            opacity: 0;
            transform: translateY(24px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes goldShimmerWave {
          0%,
          100% {
            background-position: 0% center;
          }
          50% {
            background-position: 100% center;
          }
        }

        @keyframes starPulse {
          0%,
          100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.85;
          }
          50% {
            transform: scale(1.22) rotate(25deg);
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation: none !important;
            transition: none !important;
          }
        }

        @media (max-width: 1180px) {
          .atelier-pill-nav {
            display: none;
          }
          .atelier-pill-nav.open {
            display: block;
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: var(--emerald);
            padding: 20px 6%;
            border-bottom: 1px solid rgba(198, 164, 103, 0.35);
            animation: menuBounceOpen 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
          }
          .atelier-pill-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .burger-btn {
            display: inline-block;
          }
        }
      `}</style>

      <div className="click-burst-layer" aria-hidden="true">
        {bursts.map((b) => (
          <div
            key={b.id}
            className="click-burst-origin"
            style={{ left: `${b.x}px`, top: `${b.y}px` }}
          >
            <span className="click-ring-outer" />
            <span className="click-ring-inner" />
            <span className="click-spark s1">✦</span>
            <span className="click-spark s2">✧</span>
            <span className="click-spark s3">✦</span>
            <span className="click-spark s4">✧</span>
            <span className="click-spark s5">✦</span>
            <span className="click-spark s6">✧</span>
          </div>
        ))}
      </div>

      <header className="top-bar">
        <Link href="/" className="brand-mark">
          Ros<span>ē</span>a
        </Link>

        <nav className={`atelier-pill-nav ${menuOpen ? "open" : ""}`}>
          <ul>
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={`atelier-pill-link ${item.tone} ${
                    item.active ? "is-active" : ""
                  }`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.active && (
                    <span className="active-sparkle-dot" aria-hidden="true">
                      ✦
                    </span>
                  )}
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="right-controls">
          <div className="lang-box" ref={langBoxRef}>
            <button
              type="button"
              className={`lang-trigger ${langOpen ? "open" : ""}`}
              onClick={() => setLangOpen((prev) => !prev)}
              aria-label="Dil seçimi"
            >
              <span>{lang.toUpperCase()}</span>
              <span className="lang-caret">▾</span>
            </button>

            {langOpen && (
              <div className="lang-menu" role="menu">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    className={`lang-option ${lang === opt.code ? "selected" : ""}`}
                    onClick={() => changeLang(opt.code)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link href="/admin" className="admin-shield-link">
            {t.adminTop}
          </Link>

          <Link href="/account" className="account-text-link">
            {t.ctaTop}
          </Link>

          <button
            type="button"
            className="burger-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menyu"
          >
            ☰
          </button>
        </div>
      </header>

      <main>
        <section className="atelier-hero">
          <div className="hero-inner">
            <div className="hero-kicker">{t.eyebrow}</div>

            <h1 className="script-shimmer-headline">
              <span>{t.phraseLeft}</span>
              <span className="star-ornament">{t.phraseAmp}</span>
              <span>{t.phraseRight}</span>
            </h1>

            <p className="hero-lead">{t.subtitle}</p>

            <div className="action-row">
              <Link href="/booking" className="reserve-glow-btn">
                <span>{t.btnBook}</span>
                <span className="btn-star-spin" aria-hidden="true">
                  ✦
                </span>
              </Link>

              <Link href="/salons" className="salons-outline-btn">
                <span>{t.btnSalons}</span>
                <span className="btn-arrow-jump" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="minimal-footer">
        <div>{t.footerText}</div>
        <div className="footer-links">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://facebook.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            href="https://wa.me/994500000000"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </footer>
    </div>
  );
}