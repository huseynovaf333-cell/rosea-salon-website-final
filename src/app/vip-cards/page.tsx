"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
  Playfair_Display,
} from "next/font/google";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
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
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

type Lang = "az" | "ru" | "en" | "tr";
type TabMode = "vip" | "gift";

export interface OwnerReviewRecord {
  id: string;
  sourcePage: string;
  sourceLabel: string;
  clientName: string;
  branchId: string;
  branchName: string;
  rating: number;
  message: string;
  lang: Lang;
  createdAt: string;
  status: "unread" | "read";
}

export interface BookingCardSelection {
  kind: "vip" | "gift";
  id: string;
  title: string;
  priceAzn: number;
  durationLabel?: string;
  benefitBadge?: string;
  designId?: string;
  designTitle?: string;
  customColorHex?: string;
  recipient?: string;
  note?: string;
  updatedAt: string;
}

interface WidgetPos {
  x: number;
  y: number;
}

interface VipCardItem {
  id: string;
  tierLabel: Record<Lang, string>;
  name: string;
  durationLabel: Record<Lang, string>;
  tagline: Record<Lang, string>;
  priceAzn: number;
  priceLabel: Record<Lang, string>;
  benefitBadge: Record<Lang, string>;
  perks: Record<Lang, string[]>;
  surfaceBg: string;
  cardBorder: string;
  glowShadow: string;
  textColor: string;
  chipTone: string;
  accentColor: string;
}

type DelicateStyleKind =
  | "lavender-sprigs"
  | "pearl-rings"
  | "marble-veins"
  | "rose-stem"
  | "dew-drops"
  | "soft-linen"
  | "silk-ribbon"
  | "watercolor-wash"
  | "gilded-leaf"
  | "sun-halo"
  | "sea-pebbles"
  | "tea-steam"
  | "star-dust"
  | "champagne-bubbles"
  | "emerald-fern"
  | "arch-filigree"
  | "geo-lattice"
  | "crescent-wave"
  | "botanic-grid"
  | "silk-contour";

interface GiftCardDesign {
  id: string;
  code: string;
  editionLabel: Record<Lang, string>;
  styleKind: DelicateStyleKind;
  baseBg: string;
  cardText: string;
  accentTint: string;
  chipTone: string;
  swatchBg: string;
  defaultHex: string;
}

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

interface ActionFxState {
  id: string;
  key: number;
}

const OWNER_REVIEWS_KEY = "rosea_owner_reviews";
const ADMIN_REVIEWS_KEY = "rosea_admin_reviews";
const OWNER_ACTIVITY_LOG_KEY = "rosea_owner_activity_log";
const FEEDBACK_POS_STORAGE_KEY = "rosea_feedback_pos";
const BOOKING_CARD_STORAGE_KEY = "rosea_selected_booking_card";

const BRANCH_OPTIONS: {
  id: string;
  ownerBranch: "Port Baku" | "Nərimanov" | "Gənclik";
  label: Record<Lang, string>;
}[] = [
  { id: "port-baku", ownerBranch: "Port Baku", label: { az: "Rosēa Port Baku", ru: "Rosēa Порт Баку", en: "Rosēa Port Baku", tr: "Rosēa Port Bakü" } },
  { id: "narimanov", ownerBranch: "Nərimanov", label: { az: "Rosēa Nərimanov", ru: "Rosēa Нариманов", en: "Rosēa Narimanov", tr: "Rosēa Nerimanov" } },
  { id: "ganjlik", ownerBranch: "Gənclik", label: { az: "Rosēa Gənclik", ru: "Rosēa Гянджлик", en: "Rosēa Ganjlik", tr: "Rosēa Gençlik" } },
];

const ACTIVITY_TITLE: Record<Lang, (sourceLabel: string) => string> = {
  az: (sourceLabel) => `Yeni müştəri rəyi (${sourceLabel})`,
  ru: (sourceLabel) => `Новый отзыв клиента (${sourceLabel})`,
  en: (sourceLabel) => `New client review (${sourceLabel})`,
  tr: (sourceLabel) => `Yeni müşteri yorumu (${sourceLabel})`,
};

function normalizeHex(hex: string): string {
  const clean = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const r = clean[1];
    const g = clean[2];
    const b = clean[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return "#183a32";
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHex(hex);
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function buildPaletteFromHex(hex: string) {
  const base = normalizeHex(hex);
  const dark = mixHex(base, "#08120f", 0.54);
  const mid = mixHex(base, "#f3e2bc", 0.14);
  const light = mixHex(base, "#ffffff", 0.44);
  const isLight = getRelativeLuminance(base) > 0.44;
  return {
    hex: base,
    bg: `radial-gradient(circle at 18% 18%, ${light}44 0%, transparent 48%), linear-gradient(128deg, ${dark} 0%, ${base} 38%, ${mid} 66%, ${dark} 100%)`,
    swatchBg: `linear-gradient(135deg, ${dark} 0%, ${base} 55%, ${light} 100%)`,
    text: isLight ? "#10211c" : "#fcf8ee",
    accent: isLight ? "#183a32" : "#f5dfa8",
  };
}

function saveReviewToOwnerPanel(record: OwnerReviewRecord) {
  try {
    const keys = [OWNER_REVIEWS_KEY, ADMIN_REVIEWS_KEY];
    keys.forEach((key) => {
      const existingRaw = window.localStorage.getItem(key);
      let existing: OwnerReviewRecord[] = [];
      if (existingRaw) {
        const parsed = JSON.parse(existingRaw);
        if (Array.isArray(parsed)) existing = parsed;
      }
      const next = [record, ...existing.filter((item) => item.id !== record.id)];
      window.localStorage.setItem(key, JSON.stringify(next));
    });

    const logRaw = window.localStorage.getItem(OWNER_ACTIVITY_LOG_KEY);
    let logs: unknown[] = [];
    if (logRaw) {
      const parsedLog = JSON.parse(logRaw);
      if (Array.isArray(parsedLog)) logs = parsedLog;
    }
    window.localStorage.setItem(
      OWNER_ACTIVITY_LOG_KEY,
      JSON.stringify([
        {
          id: `act-${record.id}`,
          type: "new_review",
          title: ACTIVITY_TITLE[record.lang](record.sourceLabel),
          branchName: record.branchName,
          clientName: record.clientName,
          rating: record.rating,
          message: record.message,
          createdAt: record.createdAt,
          status: "unread",
        },
        ...logs,
      ])
    );

    window.dispatchEvent(new CustomEvent("rosea:new-review", { detail: record }));
  } catch {
    // ignore
  }
}

function writeBookingCardSelection(selection: BookingCardSelection | null) {
  try {
    if (selection) {
      window.localStorage.setItem(BOOKING_CARD_STORAGE_KEY, JSON.stringify(selection));
    } else {
      window.localStorage.removeItem(BOOKING_CARD_STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent("rosea:booking-card-change", { detail: selection }));
  } catch {
    // ignore
  }
}

function readBookingCardSelection(): BookingCardSelection | null {
  try {
    const raw = window.localStorage.getItem(BOOKING_CARD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BookingCardSelection;
    if (parsed && (parsed.kind === "vip" || parsed.kind === "gift")) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const VIP_CARDS: VipCardItem[] = [
  {
    id: "silver",
    tierLabel: { az: "SILVER VIP", ru: "SILVER VIP", en: "SILVER VIP", tr: "SILVER VIP" },
    name: "Rosēa Silver",
    durationLabel: { az: "3 ay", ru: "3 мес.", en: "3 mos", tr: "3 ay" },
    tagline: { az: "Gümüş çaları və zərif başlanğıc", ru: "Серебро и нежный старт", en: "Silver luster & refined start", tr: "Gümüş ışıltısı ve zarif başlangıç" },
    priceAzn: 300,
    priceLabel: { az: "300 AZN", ru: "300 AZN", en: "300 AZN", tr: "300 AZN" },
    benefitBadge: { az: "10% Bonus", ru: "10% бонус", en: "10% Bonus", tr: "%10 Bonus" },
    perks: {
      az: ["3 ay aktiv status · Bütün filiallarda keçərli", "10% bonus balansı + həftəiçi öncəlikli rezerv"],
      ru: ["3 мес. статуса · Во всех филиалах", "10% бонус + приоритет в будни"],
      en: ["3 months active · Valid across all branches", "10% bonus credit + priority weekday slots"],
      tr: ["3 ay aktif · Tüm şubelerde geçerli", "%10 bonus bakiye + hafta içi öncelik"],
    },
    surfaceBg: "linear-gradient(135deg, #64717d 0%, #aeb9c4 38%, #eef3f7 68%, #778592 100%)",
    cardBorder: "#c6a467",
    glowShadow: "0 18px 34px rgba(55, 68, 80, 0.36)",
    textColor: "#0f1e26",
    chipTone: "linear-gradient(135deg, #ebd098, #c6a467, #9e7c40)",
    accentColor: "#183a32",
  },
  {
    id: "gold",
    tierLabel: { az: "GOLD VIP", ru: "GOLD VIP", en: "GOLD VIP", tr: "GOLD VIP" },
    name: "Rosēa Gold",
    durationLabel: { az: "6 ay", ru: "6 мес.", en: "6 mos", tr: "6 ay" },
    tagline: { az: "Doygun qızıl tonu və xüsusi baxım", ru: "Насыщенное золото и особый уход", en: "Rich royal gold & signature care", tr: "Doygun altın tonu ve özel bakım" },
    priceAzn: 550,
    priceLabel: { az: "550 AZN", ru: "550 AZN", en: "550 AZN", tr: "550 AZN" },
    benefitBadge: { az: "18% Bonus", ru: "18% бонус", en: "18% Bonus", tr: "%18 Bonus" },
    perks: {
      az: ["6 ay aktiv status · 18% bonus balansı", "1 pulsuz baxım seansı + həftəsonu öncəliyi"],
      ru: ["6 мес. статуса · 18% бонус", "1 бесплатный уход + приоритет в выходные"],
      en: ["6 months active · 18% bonus credit", "1 complimentary care + weekend priority"],
      tr: ["6 ay aktif · %18 bonus bakiye", "1 ücretsiz bakım + hafta sonu önceliği"],
    },
    surfaceBg: "linear-gradient(135deg, #9f7c3c 0%, #c6a467 38%, #e6ca94 70%, #8c6b30 100%)",
    cardBorder: "#e6ca94",
    glowShadow: "0 18px 36px rgba(140, 107, 48, 0.42)",
    textColor: "#183a32",
    chipTone: "linear-gradient(135deg, #fff2d4, #c6a467, #98763a)",
    accentColor: "#112a24",
  },
  {
    id: "diamond",
    tierLabel: { az: "DIAMOND VIP", ru: "DIAMOND VIP", en: "DIAMOND VIP", tr: "DIAMOND VIP" },
    name: "Rosēa Diamond",
    durationLabel: { az: "12 ay", ru: "12 мес.", en: "12 mos", tr: "12 ay" },
    tagline: { az: "Brilyant parıltısı və tam VIP təcrübə", ru: "Бриллиант и полный VIP-сервис", en: "Diamond brilliance & full VIP status", tr: "Pırlanta ışıltısı ve tam VIP ayrıcalık" },
    priceAzn: 850,
    priceLabel: { az: "850 AZN", ru: "850 AZN", en: "850 AZN", tr: "850 AZN" },
    benefitBadge: { az: "25% Bonus", ru: "25% бонус", en: "25% Bonus", tr: "%25 Bonus" },
    perks: {
      az: ["12 ay aktiv status · 25% bonus balansı", "2 hədiyyə kartı + şəxsi konsyerj & paralel qəbul"],
      ru: ["12 мес. статуса · 25% бонус", "2 подарочные карты + консьерж и VIP-приём"],
      en: ["12 months active · 25% bonus credit", "2 gift cards + personal concierge & dual booking"],
      tr: ["12 ay aktif · %25 bonus bakiye", "2 hediye kartı + özel konsiyerj & ikili randevu"],
    },
    surfaceBg: "linear-gradient(125deg, #7c9bb5 0%, #c4d9ea 35%, #f4f9fd 64%, #6e8fa9 100%)",
    cardBorder: "#c6a467",
    glowShadow: "0 20px 38px rgba(66, 98, 124, 0.36)",
    textColor: "#0e2230",
    chipTone: "linear-gradient(135deg, #ebd098, #c6a467, #9e7c40)",
    accentColor: "#183a32",
  },
];

const GOLD_CHIP = "linear-gradient(135deg, #fff5d6 0%, #dfb86c 45%, #8d6828 100%)";

const GIFT_DESIGNS: GiftCardDesign[] = [
  { id: "d-01", code: "01", editionLabel: { az: "LAVANDA BOTANİKASI", ru: "ЛАВАНДОВАЯ БОТАНИКА", en: "LAVENDER BOTANICA", tr: "LAVANTA BOTANİĞİ" }, styleKind: "lavender-sprigs", baseBg: "radial-gradient(circle at 80% 20%, rgba(255,227,163,0.28), transparent 46%), linear-gradient(125deg, #1d1233 0%, #4b3275 34%, #8d6bc4 62%, #291847 100%)", cardText: "#fffaf2", accentTint: "#f6dc9c", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #1d1233, #8d6bc4)", defaultHex: "#5d3f8f" },
  { id: "d-02", code: "02", editionLabel: { az: "İNCİ ORBİT FOLQA", ru: "ЖЕМЧУЖНАЯ ОРБИТА", en: "PEARL ORBIT FOIL", tr: "İNCİ YÖRÜNGE VARAK" }, styleKind: "pearl-rings", baseBg: "radial-gradient(circle at 20% 20%, rgba(255,248,220,0.42), transparent 50%), linear-gradient(125deg, #4b3514 0%, #a9813b 36%, #f4dfa8 62%, #634619 100%)", cardText: "#1a1105", accentTint: "#fff7dc", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #4b3514, #f4dfa8)", defaultHex: "#b89045" },
  { id: "d-03", code: "03", editionLabel: { az: "ZÜMRÜD MƏRMƏR", ru: "ИЗУМРУДНЫЙ МРАМОР", en: "EMERALD MARBLE", tr: "ZÜMRÜT MERMER" }, styleKind: "marble-veins", baseBg: "radial-gradient(circle at 82% 24%, rgba(235,208,152,0.25), transparent 48%), linear-gradient(125deg, #091814 0%, #183a32 38%, #3c7364 68%, #0d211c 100%)", cardText: "#f8fbf9", accentTint: "#ebd098", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #091814, #3c7364)", defaultHex: "#183a32" },
  { id: "d-04", code: "04", editionLabel: { az: "MƏXMƏR GÜL ATELYESİ", ru: "БАРХАТНАЯ РОЗА", en: "VELVET ROSE ATELIER", tr: "KADİFE GÜL ATÖLYESİ" }, styleKind: "rose-stem", baseBg: "radial-gradient(circle at 78% 22%, rgba(255,220,165,0.26), transparent 48%), linear-gradient(125deg, #330b1c 0%, #7d1f44 38%, #c9587f 68%, #471127 100%)", cardText: "#fff7fa", accentTint: "#ffe7a3", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #330b1c, #c9587f)", defaultHex: "#8d284f" },
  { id: "d-05", code: "05", editionLabel: { az: "SƏHƏR ŞƏBNƏMİ", ru: "УТРЕННЯЯ РОСА", en: "MORNING DEW GLASS", tr: "SABAH ÇİĞİ CAM" }, styleKind: "dew-drops", baseBg: "radial-gradient(circle at 80% 18%, rgba(230,248,255,0.34), transparent 50%), linear-gradient(125deg, #0b2436 0%, #1e5778 40%, #5da5c9 72%, #113247 100%)", cardText: "#f4fbff", accentTint: "#fff0ba", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #0b2436, #5da5c9)", defaultHex: "#26668a" },
  { id: "d-06", code: "06", editionLabel: { az: "KUTÜR KƏTAN MÖHÜR", ru: "ЛЬНЯНАЯ ПЕЧАТЬ", en: "COUTURE LINEN SEAL", tr: "KUTÜR KETEN MÜHÜR" }, styleKind: "soft-linen", baseBg: "radial-gradient(circle at 75% 20%, rgba(255,236,192,0.3), transparent 50%), linear-gradient(125deg, #2e1d0d 0%, #6f4b28 40%, #c89d6b 72%, #3d2712 100%)", cardText: "#fffaf0", accentTint: "#ffe8a8", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #2e1d0d, #c89d6b)", defaultHex: "#7d552e" },
  { id: "d-07", code: "07", editionLabel: { az: "ATLAS LENT BANT", ru: "АТЛАСНАЯ ЛЕНТА", en: "SATIN RIBBON BOW", tr: "SATEN KURDELE" }, styleKind: "silk-ribbon", baseBg: "radial-gradient(circle at 80% 25%, rgba(255,234,185,0.28), transparent 48%), linear-gradient(125deg, #3b180a 0%, #8c3d1b 40%, #dc804c 72%, #4f210e 100%)", cardText: "#fff8f2", accentTint: "#fff0b8", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #3b180a, #dc804c)", defaultHex: "#9c4720" },
  { id: "d-08", code: "08", editionLabel: { az: "AKVAREL ÇİÇƏK", ru: "АКВАРЕЛЬНЫЙ ЦВЕТ", en: "AQUARELLE BLOOM", tr: "SULU BOYA ÇİÇEK" }, styleKind: "watercolor-wash", baseBg: "radial-gradient(circle at 76% 20%, rgba(255,235,190,0.28), transparent 48%), linear-gradient(125deg, #290e38 0%, #62287d 40%, #b366d1 72%, #38144d 100%)", cardText: "#fcf6ff", accentTint: "#ffe69e", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #290e38, #b366d1)", defaultHex: "#73328f" },
  { id: "d-09", code: "09", editionLabel: { az: "QIZIL YARPAQ", ru: "ЗОЛОТОЙ ЛИСТ", en: "GINKGO GOLD LEAF", tr: "ALTIN YAPRAK" }, styleKind: "gilded-leaf", baseBg: "radial-gradient(circle at 22% 20%, rgba(255,250,224,0.45), transparent 50%), linear-gradient(125deg, #423007 0%, #9c761c 38%, #f0d37b 68%, #59410b 100%)", cardText: "#1b1404", accentTint: "#fff8de", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #423007, #f0d37b)", defaultHex: "#ab8222" },
  { id: "d-10", code: "10", editionLabel: { az: "GÜNƏŞ HALƏSİ", ru: "СОЛНЕЧНЫЙ ОРЕОЛ", en: "SOLARIS HALO RAY", tr: "GÜNEŞ HALESİ" }, styleKind: "sun-halo", baseBg: "radial-gradient(circle at 80% 25%, rgba(255,245,205,0.38), transparent 48%), linear-gradient(125deg, #472404 0%, #9e5810 40%, #f0a83e 72%, #5c3006 100%)", cardText: "#1f1203", accentTint: "#fff9e3", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #472404, #f0a83e)", defaultHex: "#b06416" },
  { id: "d-11", code: "11", editionLabel: { az: "ZEN ÇAY DAŞLARI", ru: "ДЗЕН КАМНИ", en: "ZEN RIVER STONES", tr: "ZEN NEHİR TAŞLARI" }, styleKind: "sea-pebbles", baseBg: "radial-gradient(circle at 80% 20%, rgba(235,255,248,0.28), transparent 48%), linear-gradient(125deg, #092926 0%, #175c54 40%, #4da89d 72%, #0e3834 100%)", cardText: "#f2fcfa", accentTint: "#ffeaa8", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #092926, #4da89d)", defaultHex: "#1c6b62" },
  { id: "d-12", code: "12", editionLabel: { az: "MATÇA MƏRASİMİ", ru: "ЧАЙНАЯ МАТЧА", en: "CEREMONIAL MATCHA", tr: "MATCHA SEREMONİSİ" }, styleKind: "tea-steam", baseBg: "radial-gradient(circle at 78% 22%, rgba(245,255,220,0.26), transparent 48%), linear-gradient(125deg, #162b15 0%, #346131 40%, #73ad6d 72%, #1f3d1e 100%)", cardText: "#f5fcf4", accentTint: "#ffeaa8", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #162b15, #73ad6d)", defaultHex: "#3e703b" },
  { id: "d-13", code: "13", editionLabel: { az: "GECƏ BÜRCÜ", ru: "НОЧНОЕ СОЗВЕЗДИЕ", en: "NIGHT CONSTELLATION", tr: "GECE TAKIMYILDIZI" }, styleKind: "star-dust", baseBg: "radial-gradient(circle at 80% 20%, rgba(235,225,180,0.26), transparent 48%), linear-gradient(125deg, #10183b 0%, #273b82 40%, #6882d4 72%, #16214f 100%)", cardText: "#f5f7ff", accentTint: "#ffe9a3", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #10183b, #6882d4)", defaultHex: "#2f4799" },
  { id: "d-14", code: "14", editionLabel: { az: "ŞAMPAN CUVÉE", ru: "ШАМПАНСКОЕ КЮВЕ", en: "CHAMPAGNE CUVÉE", tr: "ŞAMPANYA CUVÉE" }, styleKind: "champagne-bubbles", baseBg: "radial-gradient(circle at 22% 18%, rgba(255,248,225,0.44), transparent 50%), linear-gradient(125deg, #473110 0%, #a37832 38%, #f2d796 68%, #5e4317 100%)", cardText: "#1c1306", accentTint: "#fff8e0", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #473110, #f2d796)", defaultHex: "#b3873b" },
  { id: "d-15", code: "15", editionLabel: { az: "YEŞİM QIJISI", ru: "НЕФРИТОВЫЙ ПАПОРОТНИК", en: "JADE FERN FROND", tr: "YEŞİM EĞRELTİ" }, styleKind: "emerald-fern", baseBg: "radial-gradient(circle at 78% 22%, rgba(230,250,220,0.26), transparent 48%), linear-gradient(125deg, #072419 0%, #145239 40%, #429975 72%, #0c3323 100%)", cardText: "#f2fbf7", accentTint: "#ffeaa8", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #072419, #429975)", defaultHex: "#196345" },
  { id: "d-16", code: "16", editionLabel: { az: "SARAY TAĞI", ru: "ДВОРЦОВАЯ АРКА", en: "PALACE ARCHWORK", tr: "SARAY KEMERİ" }, styleKind: "arch-filigree", baseBg: "radial-gradient(circle at 80% 20%, rgba(235,208,152,0.28), transparent 48%), linear-gradient(125deg, #07120f 0%, #132e27 42%, #2f6355 74%, #0b1c18 100%)", cardText: "#f7fbf9", accentTint: "#ebd098", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #07120f, #2f6355)", defaultHex: "#183a32" },
  { id: "d-17", code: "17", editionLabel: { az: "ART DEKO ŞEVRON", ru: "АР-ДЕКО ШЕВРОН", en: "ART DECO CHEVRON", tr: "ART DECO ŞEVRON" }, styleKind: "geo-lattice", baseBg: "radial-gradient(circle at 78% 20%, rgba(240,215,158,0.26), transparent 48%), linear-gradient(125deg, #1c1610 0%, #45382b 40%, #8f7a63 72%, #292018 100%)", cardText: "#faf6f0", accentTint: "#f0d79e", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #1c1610, #8f7a63)", defaultHex: "#544535" },
  { id: "d-18", code: "18", editionLabel: { az: "AYPARA DALĞASI", ru: "ВОЛНА ПОЛУМЕСЯЦА", en: "CRESCENT WAVE", tr: "HİLAL DALGASI" }, styleKind: "crescent-wave", baseBg: "radial-gradient(circle at 80% 22%, rgba(242,218,158,0.26), transparent 48%), linear-gradient(125deg, #0b1826 0%, #1f3c5c 40%, #5887b5 72%, #112438 100%)", cardText: "#f4f9fd", accentTint: "#f2da9e", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #0b1826, #5887b5)", defaultHex: "#274b73" },
  { id: "d-19", code: "19", editionLabel: { az: "HERBARİUM ÇƏRÇİVƏ", ru: "ГЕРБАРИЙ РАМКА", en: "HERBARIUM FRAME", tr: "HERBARYUM ÇERÇEVE" }, styleKind: "botanic-grid", baseBg: "radial-gradient(circle at 78% 20%, rgba(245,224,166,0.26), transparent 48%), linear-gradient(125deg, #240d19 0%, #5c2743 40%, #ad648a 72%, #331324 100%)", cardText: "#fff7fb", accentTint: "#f5e0a6", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #240d19, #ad648a)", defaultHex: "#6e3050" },
  { id: "d-20", code: "20", editionLabel: { az: "İPƏK KONTUR", ru: "ШЁЛКОВЫЙ КОНТУР", en: "SILK CONTOUR", tr: "İPEK KONTUR" }, styleKind: "silk-contour", baseBg: "radial-gradient(circle at 78% 20%, rgba(242,218,158,0.28), transparent 48%), linear-gradient(125deg, #171224 0%, #3b3157 40%, #8375ad 72%, #221b33 100%)", cardText: "#f8f6fc", accentTint: "#f2da9e", chipTone: GOLD_CHIP, swatchBg: "linear-gradient(135deg, #171224, #8375ad)", defaultHex: "#493d6b" },
];

const BG_FOUR_POINT_STARS = [
  { top: "12%", left: "2.2%", size: 25, delay: "0s" },
  { top: "24%", left: "96.2%", size: 27, delay: "1.1s" },
  { top: "44%", left: "1.6%", size: 21, delay: "2.2s" },
  { top: "62%", left: "96.8%", size: 23, delay: "0.6s" },
  { top: "78%", left: "2.6%", size: 25, delay: "1.7s" },
  { top: "88%", left: "95.2%", size: 23, delay: "2.7s" },
];

const BG_SPARKLE_DOTS = [
  { top: "16%", left: "8%", size: 8, delay: "0.4s" },
  { top: "30%", left: "91%", size: 9, delay: "1.5s" },
  { top: "52%", left: "4.5%", size: 8, delay: "2.4s" },
  { top: "72%", left: "92.5%", size: 8, delay: "0.9s" },
  { top: "85%", left: "7.5%", size: 8, delay: "1.9s" },
];

const UI: Record<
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
    menuAriaLabel: string;
    closeAriaLabel: string;
    dotsAriaLabel: string;
    prevDesignAriaLabel: string;
    nextDesignAriaLabel: string;
    amountAriaLabel: string;
    currencyLabel: string;
    cardPrefix: string;
    defaultRecipient: string;
    defaultGiftNote: string;
    anonymousClient: string;
    title: string;
    subtitle: string;
    tabVip: string;
    tabGift: string;
    choose: string;
    picked: string;
    cancelSelection: string;
    bookingSelectionLabel: string;
    noBookingSelection: string;
    removeFromBooking: string;
    designCounterPrefix: string;
    paletteLabel: string;
    resetDesignColor: string;
    inlineEditHint: string;
    toPlaceholder: string;
    msgPlaceholder: string;
    bookBtn: string;
    feedbackBtnLabel: string;
    feedbackTitle: string;
    feedbackDesc: string;
    namePlaceholder: string;
    branchLabel: string;
    ratingLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    sentMessage: string;
    footerText: string;
  }
> = {
  az: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə Kartı", guide: "Bələdçi", contact: "Əlaqələr" },
    ctaTop: "Hesabım",
    menuAriaLabel: "Menyu",
    closeAriaLabel: "Bağla",
    dotsAriaLabel: "20 dizayn",
    prevDesignAriaLabel: "Əvvəlki dizayn",
    nextDesignAriaLabel: "Növbəti dizayn",
    amountAriaLabel: "Məbləğ (AZN)",
    currencyLabel: "AZN",
    cardPrefix: "No.",
    defaultRecipient: "Aylin xanım",
    defaultGiftNote: "Sakitlik və zəriflik dolu günlər arzulayıram",
    anonymousClient: "Anonim Müştəri",
    title: "VIP Kartlar & Hədiyyə Kartları",
    subtitle: "Silver (3 ay), Gold (6 ay) və Diamond (12 ay) VIP kartları və 20 hədiyyə kartı dizaynı.",
    tabVip: "VIP Kartlar (3 Seçim)",
    tabGift: "Hədiyyə Kartı (20 Dizayn)",
    choose: "Kartı Seç",
    picked: "Seçildi",
    cancelSelection: "Ləğv Et",
    bookingSelectionLabel: "Rezervasiyada seçilmiş kart",
    noBookingSelection: "Rezervasiyada hələ kart seçilməyib",
    removeFromBooking: "Sil",
    designCounterPrefix: "Dizayn",
    paletteLabel: "Palitra",
    resetDesignColor: "Əsas Ton",
    inlineEditHint: "Kartın üzərindəki məbləğ, ad və mesaj sahələrinə klikləyərək birbaşa yaza bilərsiniz.",
    toPlaceholder: "Kimə (məs: Aylin xanım)",
    msgPlaceholder: "Mesajınızı buraya yazın...",
    bookBtn: "Rezervasiyaya Keç",
    feedbackBtnLabel: "+ Rəy",
    feedbackTitle: "Salamlar & Rəyiniz",
    feedbackDesc: "Filialımız haqqında qısa fikrinizi buradan paylaşın.",
    namePlaceholder: "Adınız və Soyadınız",
    branchLabel: "Filial seçin",
    ratingLabel: "Qiymət",
    messagePlaceholder: "Rəyinizi yazın...",
    sendBtn: "Göndər",
    sentMessage: "Təşəkkür edirik! Rəyiniz qeydə alındı və sahibkar panelinə göndərildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
    nav: { home: "Главная", salons: "Салоны", services: "Услуги", specialists: "Специалисты", cards: "VIP и карты", guide: "Гид", contact: "Контакты" },
    ctaTop: "Кабинет",
    menuAriaLabel: "Меню",
    closeAriaLabel: "Закрыть",
    dotsAriaLabel: "20 дизайнов",
    prevDesignAriaLabel: "Предыдущий дизайн",
    nextDesignAriaLabel: "Следующий дизайн",
    amountAriaLabel: "Сумма (AZN)",
    currencyLabel: "AZN",
    cardPrefix: "№",
    defaultRecipient: "Айлин ханум",
    defaultGiftNote: "Желаю дней, полных покоя и элегантности",
    anonymousClient: "Анонимный клиент",
    title: "VIP-карты и подарочные карты",
    subtitle: "VIP-карты Silver (3 мес.), Gold (6 мес.) и Diamond (12 мес.) и 20 дизайнов карт.",
    tabVip: "VIP-карты (3 варианта)",
    tabGift: "Подарочная карта (20 дизайнов)",
    choose: "Выбрать карту",
    picked: "Выбрано",
    cancelSelection: "Отменить",
    bookingSelectionLabel: "Карта в бронировании",
    noBookingSelection: "Карта ещё не выбрана для бронирования",
    removeFromBooking: "Удалить",
    designCounterPrefix: "Дизайн",
    paletteLabel: "Палитра",
    resetDesignColor: "Базовый тон",
    inlineEditHint: "Нажмите на сумму, имя и сообщение прямо на карте, чтобы ввести текст.",
    toPlaceholder: "Кому (напр.: Айлин ханум)",
    msgPlaceholder: "Введите ваше сообщение...",
    bookBtn: "Перейти к бронированию",
    feedbackBtnLabel: "+ Отзыв",
    feedbackTitle: "Приветствия и отзыв",
    feedbackDesc: "Оставьте короткий отзыв о картах и наших филиалах.",
    namePlaceholder: "Ваше имя и фамилия",
    branchLabel: "Выберите филиал",
    ratingLabel: "Оценка",
    messagePlaceholder: "Напишите ваш отзыв...",
    sendBtn: "Отправить",
    sentMessage: "Спасибо! Ваш отзыв сохранён и передан владельцу.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  en: {
    nav: { home: "Home", salons: "Salons", services: "Services", specialists: "Specialists", cards: "VIP & Gift Cards", guide: "Guide", contact: "Contact" },
    ctaTop: "My Account",
    menuAriaLabel: "Menu",
    closeAriaLabel: "Close",
    dotsAriaLabel: "20 designs",
    prevDesignAriaLabel: "Previous design",
    nextDesignAriaLabel: "Next design",
    amountAriaLabel: "Amount (AZN)",
    currencyLabel: "AZN",
    cardPrefix: "No.",
    defaultRecipient: "Ms. Aylin",
    defaultGiftNote: "Wishing you days full of calm and grace",
    anonymousClient: "Anonymous Client",
    title: "VIP Cards & Gift Cards",
    subtitle: "Silver (3 mos), Gold (6 mos), and Diamond (12 mos) VIP passes plus 20 gift card editions.",
    tabVip: "VIP Cards (3 Choices)",
    tabGift: "Gift Card (20 Editions)",
    choose: "Choose Card",
    picked: "Selected",
    cancelSelection: "Cancel",
    bookingSelectionLabel: "Selected in booking",
    noBookingSelection: "No card selected for booking yet",
    removeFromBooking: "Remove",
    designCounterPrefix: "Design",
    paletteLabel: "Palette",
    resetDesignColor: "Base Tone",
    inlineEditHint: "Click the amount, recipient, and message fields directly on the card to type.",
    toPlaceholder: "Recipient (e.g. Ms. Aylin)",
    msgPlaceholder: "Write your message here...",
    bookBtn: "Proceed to Booking",
    feedbackBtnLabel: "+ Review",
    feedbackTitle: "Greetings & Feedback",
    feedbackDesc: "Share a brief note about our cards or branches.",
    namePlaceholder: "Your Full Name",
    branchLabel: "Select branch",
    ratingLabel: "Rating",
    messagePlaceholder: "Write your feedback...",
    sendBtn: "Send",
    sentMessage: "Thank you! Your feedback has been recorded for the owner.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  tr: {
    nav: { home: "Ana Sayfa", salons: "Salonlar", services: "Hizmetler", specialists: "Uzmanlar", cards: "VIP & Hediye Kartı", guide: "Rehber", contact: "İletişim" },
    ctaTop: "Hesabım",
    menuAriaLabel: "Menü",
    closeAriaLabel: "Kapat",
    dotsAriaLabel: "20 tasarım",
    prevDesignAriaLabel: "Önceki tasarım",
    nextDesignAriaLabel: "Sonraki tasarım",
    amountAriaLabel: "Tutar (AZN)",
    currencyLabel: "AZN",
    cardPrefix: "No.",
    defaultRecipient: "Aylin Hanım",
    defaultGiftNote: "Huzur ve zarafet dolu günler dilerim",
    anonymousClient: "Anonim Müşteri",
    title: "VIP Kartlar & Hediye Kartları",
    subtitle: "Silver (3 ay), Gold (6 ay) ve Diamond (12 ay) VIP kartları ve 20 hediye kartı tasarımı.",
    tabVip: "VIP Kartlar (3 Seçenek)",
    tabGift: "Hediye Kartı (20 Tasarım)",
    choose: "Kartı Seç",
    picked: "Seçildi",
    cancelSelection: "İptal",
    bookingSelectionLabel: "Rezervasyondaki kart",
    noBookingSelection: "Rezervasyon için henüz kart seçilmedi",
    removeFromBooking: "Sil",
    designCounterPrefix: "Tasarım",
    paletteLabel: "Palet",
    resetDesignColor: "Temel Ton",
    inlineEditHint: "Kart üzerindeki tutar, isim ve mesaj alanlarına tıklayarak doğrudan yazabilirsiniz.",
    toPlaceholder: "Alıcı (örn: Aylin Hanım)",
    msgPlaceholder: "Mesajınızı buraya yazın...",
    bookBtn: "Rezervasyona Geç",
    feedbackBtnLabel: "+ Yorum",
    feedbackTitle: "Selamlar & Yorumunuz",
    feedbackDesc: "Kartlar ve şubelerimiz hakkında kısa görüşünüzü paylaşın.",
    namePlaceholder: "Adınız ve Soyadınız",
    branchLabel: "Şube seçin",
    ratingLabel: "Puan",
    messagePlaceholder: "Yorumunuzu yazın...",
    sendBtn: "Gönder",
    sentMessage: "Teşekkür ederiz! Yorumunuz kaydedildi ve sahibine iletildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

function DelicateCardArt({
  styleKind,
  accent,
}: {
  styleKind: DelicateStyleKind;
  accent: string;
}) {
  switch (styleKind) {
    case "lavender-sprigs":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[470, 535, 590].map((baseX, i) => (
            <g key={i} opacity={0.82 - i * 0.16}>
              <path d={`M${baseX - 35} 390 Q ${baseX} 245 ${baseX + 18} 75`} fill="none" stroke={accent} strokeWidth="2.4" />
              {[105, 145, 185, 225, 265].map((y, j) => (
                <g key={j}>
                  <ellipse cx={baseX - 10} cy={y} rx="14" ry="5.5" transform={`rotate(-32 ${baseX - 10} ${y})`} fill={accent} />
                  <ellipse cx={baseX + 14} cy={y + 6} rx="14" ry="5.5" transform={`rotate(32 ${baseX + 14} ${y + 6})`} fill={accent} opacity="0.7" />
                </g>
              ))}
            </g>
          ))}
        </svg>
      );
    case "pearl-rings":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <circle cx="505" cy="205" r="42" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.82" />
          <circle cx="505" cy="205" r="76" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="6 6" opacity="0.6" />
          <circle cx="505" cy="205" r="112" fill="none" stroke={accent} strokeWidth="2" opacity="0.45" />
          <circle cx="505" cy="205" r="148" fill="none" stroke={accent} strokeWidth="1.1" opacity="0.32" />
          {[0, 60, 120, 180, 240, 300].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            return <circle key={i} cx={505 + Math.cos(rad) * 112} cy={205 + Math.sin(rad) * 112} r="5" fill={accent} opacity="0.85" />;
          })}
        </svg>
      );
    case "marble-veins":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <path d="M-20 85 C 120 15, 220 185, 365 95 C 475 25, 550 155, 660 80" fill="none" stroke={accent} strokeWidth="3.2" opacity="0.58" />
          <path d="M-10 155 C 145 105, 255 245, 415 160 C 505 110, 575 190, 660 140" fill="none" stroke={accent} strokeWidth="1.6" opacity="0.42" />
          <path d="M80 355 C 215 240, 345 360, 495 225 C 555 170, 605 235, 660 205" fill="none" stroke={accent} strokeWidth="2.8" opacity="0.48" />
        </svg>
      );
    case "rose-stem":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <path d="M455 390 Q 495 270 532 155" fill="none" stroke={accent} strokeWidth="3" opacity="0.72" />
          <ellipse cx="476" cy="295" rx="28" ry="12" transform="rotate(-38 476 295)" fill={accent} opacity="0.48" />
          <ellipse cx="515" cy="235" rx="26" ry="11" transform="rotate(28 515 235)" fill={accent} opacity="0.44" />
          <circle cx="532" cy="140" r="54" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.78" />
          <circle cx="532" cy="140" r="34" fill="none" stroke={accent} strokeWidth="2" opacity="0.65" />
          <circle cx="532" cy="140" r="15" fill={accent} opacity="0.75" />
        </svg>
      );
    case "dew-drops":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[
            { cx: 430, cy: 110, r: 14 },
            { cx: 510, cy: 145, r: 24 },
            { cx: 575, cy: 95, r: 11 },
            { cx: 468, cy: 235, r: 18 },
            { cx: 552, cy: 258, r: 28 },
            { cx: 595, cy: 192, r: 12 },
            { cx: 410, cy: 315, r: 9 },
          ].map((d, i) => (
            <g key={i}>
              <circle cx={d.cx} cy={d.cy} r={d.r} fill={accent} opacity="0.34" />
              <circle cx={d.cx} cy={d.cy} r={d.r} fill="none" stroke={accent} strokeWidth="1.5" opacity="0.78" />
              <circle cx={d.cx - d.r * 0.3} cy={d.cy - d.r * 0.3} r={d.r * 0.25} fill="#ffffff" opacity="0.65" />
            </g>
          ))}
        </svg>
      );
    case "soft-linen":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <line key={`h-${i}`} x1="0" y1={i * 22} x2="640" y2={i * 22} stroke={accent} strokeWidth="0.9" opacity="0.18" />
          ))}
          {Array.from({ length: 28 }).map((_, i) => (
            <line key={`v-${i}`} x1={i * 24} y1="0" x2={i * 24} y2="390" stroke={accent} strokeWidth="0.8" opacity="0.13" />
          ))}
          <circle cx="520" cy="215" r="78" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.58" />
          <circle cx="520" cy="215" r="64" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="4 4" opacity="0.55" />
        </svg>
      );
    case "silk-ribbon":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <path d="M295 390 C 395 270, 485 160, 650 38" fill="none" stroke={accent} strokeWidth="26" opacity="0.28" />
          <path d="M335 390 C 430 285, 515 182, 660 76" fill="none" stroke={accent} strokeWidth="7" opacity="0.72" />
          <path d="M475 140 Q 535 110 570 165 Q 525 198 475 140 Z" fill={accent} opacity="0.35" />
        </svg>
      );
    case "watercolor-wash":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <ellipse cx="475" cy="145" rx="135" ry="72" transform="rotate(-18 475 145)" fill={accent} opacity="0.26" />
          <ellipse cx="535" cy="255" rx="115" ry="62" transform="rotate(22 535 255)" fill={accent} opacity="0.38" />
          <ellipse cx="415" cy="295" rx="88" ry="44" transform="rotate(-8 415 295)" fill={accent} opacity="0.22" />
        </svg>
      );
    case "gilded-leaf":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[
            { cx: 535, cy: 135, r: 58, rot: -22 },
            { cx: 468, cy: 255, r: 46, rot: 18 },
            { cx: 588, cy: 295, r: 38, rot: -45 },
          ].map((leaf, i) => (
            <g key={i} transform={`translate(${leaf.cx} ${leaf.cy}) rotate(${leaf.rot})`}>
              <path d={`M0 ${leaf.r} C ${-leaf.r * 1.15} ${leaf.r * 0.2}, ${-leaf.r * 0.9} ${-leaf.r * 0.9}, 0 ${-leaf.r} C ${leaf.r * 0.9} ${-leaf.r * 0.9}, ${leaf.r * 1.15} ${leaf.r * 0.2}, 0 ${leaf.r} Z`} fill={accent} opacity="0.36" stroke={accent} strokeWidth="1.6" />
              <line x1="0" y1={leaf.r} x2="0" y2={-leaf.r * 0.7} stroke={accent} strokeWidth="1.4" opacity="0.7" />
            </g>
          ))}
        </svg>
      );
    case "sun-halo":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <circle cx="515" cy="195" r="44" fill={accent} opacity="0.48" />
          {Array.from({ length: 16 }).map((_, i) => {
            const ang = (i * 22.5 * Math.PI) / 180;
            const x1 = 515 + Math.cos(ang) * 56;
            const y1 = 195 + Math.sin(ang) * 56;
            const x2 = 515 + Math.cos(ang) * (i % 2 === 0 ? 155 : 112);
            const y2 = 195 + Math.sin(ang) * (i % 2 === 0 ? 155 : 112);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth={i % 2 === 0 ? "2" : "1.1"} opacity="0.62" />;
          })}
        </svg>
      );
    case "sea-pebbles":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <ellipse cx="515" cy="300" rx="74" ry="28" fill={accent} opacity="0.58" />
          <ellipse cx="522" cy="252" rx="58" ry="23" transform="rotate(-4 522 252)" fill={accent} opacity="0.46" />
          <ellipse cx="508" cy="210" rx="42" ry="17" transform="rotate(5 508 210)" fill={accent} opacity="0.36" />
          <ellipse cx="515" cy="300" rx="115" ry="44" fill="none" stroke={accent} strokeWidth="1.3" opacity="0.42" />
        </svg>
      );
    case "tea-steam":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <path d="M455 345 C 415 275, 505 225, 455 145 C 425 98, 470 55, 455 25" fill="none" stroke={accent} strokeWidth="2.8" opacity="0.68" />
          <path d="M515 355 C 475 285, 565 235, 515 155 C 485 108, 530 65, 515 35" fill="none" stroke={accent} strokeWidth="2.4" opacity="0.56" />
          <path d="M572 340 C 538 280, 610 238, 572 168" fill="none" stroke={accent} strokeWidth="2" opacity="0.44" />
        </svg>
      );
    case "star-dust":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[
            [420, 95, 16], [510, 145, 22], [585, 88, 13],
            [465, 245, 14], [558, 275, 19], [608, 205, 11],
          ].map(([cx, cy, s], i) => (
            <path
              key={i}
              d={`M${cx} ${cy - s} Q ${cx} ${cy} ${cx + s} ${cy} Q ${cx} ${cy} ${cx} ${cy + s} Q ${cx} ${cy} ${cx - s} ${cy} Q ${cx} ${cy} ${cx} ${cy - s} Z`}
              fill={accent}
              opacity="0.82"
            />
          ))}
          <polyline points="420,95 510,145 585,88 558,275 465,245 420,95" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="4 5" opacity="0.42" />
        </svg>
      );
    case "champagne-bubbles":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[
            [445, 340, 8], [462, 290, 12], [448, 232, 6], [478, 178, 15], [460, 112, 9],
            [535, 325, 11], [556, 265, 7], [528, 208, 16], [568, 152, 10], [542, 86, 13],
            [605, 240, 8], [598, 182, 5],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={accent} strokeWidth="1.8" opacity="0.7" />
          ))}
        </svg>
      );
    case "emerald-fern":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <path d="M405 375 Q 505 235 615 70" fill="none" stroke={accent} strokeWidth="2.6" opacity="0.82" />
          {Array.from({ length: 9 }).map((_, i) => {
            const t = (i + 1) / 10;
            const x = 405 + (615 - 405) * t;
            const y = 375 - (375 - 70) * t;
            return (
              <g key={i}>
                <ellipse cx={x - 24} cy={y - 6} rx="26" ry="7" transform={`rotate(-68 ${x - 24} ${y - 6})`} fill={accent} opacity="0.62" />
                <ellipse cx={x + 22} cy={y + 10} rx="26" ry="7" transform={`rotate(12 ${x + 22} ${y + 10})`} fill={accent} opacity="0.52" />
              </g>
            );
          })}
        </svg>
      );
    case "arch-filigree":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <path d="M425 355 V 185 Q 515 55 605 185 V 355 Z" fill="none" stroke={accent} strokeWidth="2.4" opacity="0.74" />
          <path d="M446 355 V 192 Q 515 92 584 192 V 355" fill="none" stroke={accent} strokeWidth="1.3" strokeDasharray="6 4" opacity="0.56" />
          <circle cx="515" cy="215" r="28" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.58" />
        </svg>
      );
    case "geo-lattice":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[140, 108, 76, 44].map((inset, i) => (
            <polygon
              key={i}
              points={`525,${inset} ${640 - inset * 0.45},195 525,${390 - inset} ${410 + inset * 0.45},195`}
              fill="none"
              stroke={accent}
              strokeWidth={i === 0 ? "2.4" : "1.3"}
              opacity={0.78 - i * 0.14}
            />
          ))}
        </svg>
      );
    case "crescent-wave":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[0, 1, 2].map((row) =>
            [0, 1].map((col) => {
              const cx = 465 + col * 92 + (row % 2) * 46;
              const cy = 125 + row * 78;
              return (
                <g key={`${row}-${col}`} opacity="0.58">
                  <circle cx={cx} cy={cy} r="44" fill="none" stroke={accent} strokeWidth="1.8" />
                  <circle cx={cx} cy={cy} r="28" fill="none" stroke={accent} strokeWidth="1.2" />
                  <circle cx={cx} cy={cy} r="13" fill="none" stroke={accent} strokeWidth="1" />
                </g>
              );
            })
          )}
        </svg>
      );
    case "botanic-grid":
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          <rect x="430" y="65" width="175" height="260" rx="8" fill="none" stroke={accent} strokeWidth="1.6" opacity="0.62" />
          <line x1="517" y1="65" x2="517" y2="325" stroke={accent} strokeWidth="1" opacity="0.38" />
          <line x1="430" y1="195" x2="605" y2="195" stroke={accent} strokeWidth="1" opacity="0.38" />
          <circle cx="517" cy="195" r="42" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.55" />
        </svg>
      );
    case "silk-contour":
    default:
      return (
        <svg viewBox="0 0 640 390" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M${340 + i * 22} 395 C ${440 + i * 18} ${265 - i * 14}, ${530 + i * 14} ${185 - i * 12}, 660 ${105 - i * 18}`}
              fill="none"
              stroke={accent}
              strokeWidth={i === 2 ? "2.4" : "1.3"}
              opacity={0.78 - i * 0.12}
            />
          ))}
        </svg>
      );
  }
}

export default function VipGiftCardsPage() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [mode, setMode] = useState<TabMode>("vip");
  const [selectedVip, setSelectedVip] = useState<string | null>("silver");
  const [vipPulseKey, setVipPulseKey] = useState<number>(0);

  const [selectedDesignId, setSelectedDesignId] = useState<string>("d-01");
  const [cardFlipDir, setCardFlipDir] = useState<"next" | "prev">("next");
  const [cardTransitionKey, setCardTransitionKey] = useState<number>(0);
  const [useCustomColor, setUseCustomColor] = useState<boolean>(false);
  const [customHex, setCustomHex] = useState<string>("#183a32");
  const [amount, setAmount] = useState<number>(150);
  const [amountInput, setAmountInput] = useState<string>("150");
  const [recipient, setRecipient] = useState<string>(UI.az.defaultRecipient);
  const [recipientTouched, setRecipientTouched] = useState<boolean>(false);
  const [giftNote, setGiftNote] = useState<string>(UI.az.defaultGiftNote);
  const [giftNoteTouched, setGiftNoteTouched] = useState<boolean>(false);
  const [bookingCard, setBookingCard] = useState<BookingCardSelection | null>(null);

  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const [actionFx, setActionFx] = useState<ActionFxState | null>(null);

  const [tilt, setTilt] = useState<
    Record<string, { rx: number; ry: number; gx: number; gy: number; active: boolean }>
  >({});

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [widgetPos, setWidgetPos] = useState<WidgetPos | null>(null);
  const [isWidgetDragging, setIsWidgetDragging] = useState(false);
  const [clientName, setClientName] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("port-baku");
  const [rating, setRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  const widgetRef = useRef<HTMLButtonElement>(null);
  const langBoxRef = useRef<HTMLDivElement>(null);
  const actionFxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstTimersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const widgetDragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  useEffect(() => {
    let initialLang: Lang = "az";
    try {
      const saved = window.localStorage.getItem("rosea_lang") as Lang | null;
      if (saved && UI[saved]) {
        initialLang = saved;
        setLang(saved);
        setRecipient(UI[saved].defaultRecipient);
        setGiftNote(UI[saved].defaultGiftNote);
      }
    } catch {
      // ignore
    }

    const existingBookingCard = readBookingCardSelection();
    if (existingBookingCard) {
      setBookingCard(existingBookingCard);
      if (existingBookingCard.kind === "vip") {
        setSelectedVip(existingBookingCard.id);
      } else if (existingBookingCard.kind === "gift") {
        if (existingBookingCard.designId) {
          const found = GIFT_DESIGNS.find((d) => d.id === existingBookingCard.designId);
          if (found) setSelectedDesignId(found.id);
        }
        if (typeof existingBookingCard.priceAzn === "number" && existingBookingCard.priceAzn > 0) {
          setAmount(existingBookingCard.priceAzn);
          setAmountInput(String(existingBookingCard.priceAzn));
        }
        if (existingBookingCard.customColorHex) {
          setUseCustomColor(true);
          setCustomHex(normalizeHex(existingBookingCard.customColorHex));
        }
        if (existingBookingCard.recipient !== undefined) {
          setRecipient(existingBookingCard.recipient);
          setRecipientTouched(true);
        }
        if (existingBookingCard.note !== undefined) {
          setGiftNote(existingBookingCard.note);
          setGiftNoteTouched(true);
        }
      }
    } else {
      setRecipient(UI[initialLang].defaultRecipient);
      setGiftNote(UI[initialLang].defaultGiftNote);
    }

    try {
      const savedPos = window.localStorage.getItem(FEEDBACK_POS_STORAGE_KEY);
      if (savedPos) {
        const parsed = JSON.parse(savedPos) as WidgetPos;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setWidgetPos(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }

    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const h = typeof window !== "undefined" ? window.innerHeight : 800;
    setWidgetPos({
      x: Math.max(16, w - 108),
      y: Math.min(Math.max(110, Math.round(h * 0.44)), h - 84),
    });
  }, []);

  useEffect(() => {
    const syncFromExternal = () => {
      const latest = readBookingCardSelection();
      setBookingCard(latest);
      if (latest?.kind === "vip") {
        setSelectedVip(latest.id);
      }
    };
    window.addEventListener("storage", syncFromExternal);
    window.addEventListener("rosea:booking-card-change", syncFromExternal);
    return () => {
      window.removeEventListener("storage", syncFromExternal);
      window.removeEventListener("rosea:booking-card-change", syncFromExternal);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (actionFxTimerRef.current) clearTimeout(actionFxTimerRef.current);
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
      burstTimersRef.current.forEach((timer) => clearTimeout(timer));
      burstTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setWidgetPos((prev) => {
        if (!prev) return prev;
        const maxX = Math.max(12, window.innerWidth - 96);
        const maxY = Math.max(84, window.innerHeight - 64);
        return {
          x: Math.min(Math.max(12, prev.x), maxX),
          y: Math.min(Math.max(84, prev.y), maxY),
        };
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (langBoxRef.current && !langBoxRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const t = UI[lang];

  const activeDesignIndex = Math.max(
    0,
    GIFT_DESIGNS.findIndex((d) => d.id === selectedDesignId)
  );
  const activeDesign = GIFT_DESIGNS[activeDesignIndex] || GIFT_DESIGNS[0];
  const palette = buildPaletteFromHex(customHex);

  const cardBg = useCustomColor ? palette.bg : activeDesign.baseBg;
  const effectiveText = useCustomColor ? palette.text : activeDesign.cardText;
  const effectiveAccent = useCustomColor ? palette.accent : activeDesign.accentTint;

  const isCurrentGiftSelected =
    bookingCard?.kind === "gift" &&
    (bookingCard.designId === activeDesign.id || bookingCard.id === activeDesign.id);

  const triggerActionFx = (id: string) => {
    setActionFx({ id, key: Date.now() + Math.random() });
    if (actionFxTimerRef.current) clearTimeout(actionFxTimerRef.current);
    actionFxTimerRef.current = setTimeout(() => {
      setActionFx(null);
    }, 880);
  };

  const buildVipSelection = (
    vipCard: VipCardItem,
    targetLang: Lang = lang
  ): BookingCardSelection => ({
    kind: "vip",
    id: vipCard.id,
    title: vipCard.name,
    priceAzn: vipCard.priceAzn,
    durationLabel: vipCard.durationLabel[targetLang],
    benefitBadge: vipCard.benefitBadge[targetLang],
    updatedAt: new Date().toISOString(),
  });

  const buildGiftSelection = (
    design: GiftCardDesign = activeDesign,
    finalAmount: number = amount,
    finalCustom: boolean = useCustomColor,
    finalHex: string = customHex,
    finalRecipient: string = recipient,
    finalNote: string = giftNote,
    targetLang: Lang = lang
  ): BookingCardSelection => ({
    kind: "gift",
    id: design.id,
    title: `${UI[targetLang].cardPrefix} ${design.code} (${finalAmount} ${UI[targetLang].currencyLabel})`,
    priceAzn: finalAmount,
    designId: design.id,
    designTitle: `${UI[targetLang].cardPrefix} ${design.code}`,
    customColorHex: finalCustom ? normalizeHex(finalHex) : design.defaultHex,
    recipient: finalRecipient.trim(),
    note: finalNote.trim(),
    updatedAt: new Date().toISOString(),
  });

  const spawnBurst = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-14), { id, x, y }]);
    const timer = setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
      burstTimersRef.current.delete(timer);
    }, 860);
    burstTimersRef.current.add(timer);
  };

  const changeLang = (next: Lang) => {
    setLang(next);
    setLangOpen(false);
    try {
      window.localStorage.setItem("rosea_lang", next);
    } catch {
      // ignore
    }

    const nextRecipient = recipientTouched ? recipient : UI[next].defaultRecipient;
    const nextNote = giftNoteTouched ? giftNote : UI[next].defaultGiftNote;
    if (!recipientTouched) setRecipient(nextRecipient);
    if (!giftNoteTouched) setGiftNote(nextNote);

    if (bookingCard?.kind === "vip") {
      const vipItem = VIP_CARDS.find((v) => v.id === bookingCard.id);
      if (vipItem) {
        const updatedVip = buildVipSelection(vipItem, next);
        setBookingCard(updatedVip);
        writeBookingCardSelection(updatedVip);
      }
    } else if (bookingCard?.kind === "gift") {
      const giftDesign =
        GIFT_DESIGNS.find((d) => d.id === (bookingCard.designId || bookingCard.id)) ||
        activeDesign;
      const updatedGift = buildGiftSelection(
        giftDesign,
        bookingCard.priceAzn,
        useCustomColor,
        customHex,
        nextRecipient,
        nextNote,
        next
      );
      setBookingCard(updatedGift);
      writeBookingCardSelection(updatedGift);
    }
  };

  const handleMove = (key: string, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setTilt((prev) => ({
      ...prev,
      [key]: {
        rx: (0.5 - py) * 16,
        ry: (px - 0.5) * 18,
        gx: Math.round(px * 100),
        gy: Math.round(py * 100),
        active: true,
      },
    }));
  };

  const handleLeave = (key: string) => {
    setTilt((prev) => ({
      ...prev,
      [key]: { rx: 0, ry: 0, gx: 50, gy: 50, active: false },
    }));
  };

  const getTiltStyle = (key: string) => {
    const st = tilt[key] || { rx: 0, ry: 0, gx: 50, gy: 50, active: false };
    const lift = st.active ? "translateY(-6px) scale(1.018)" : "translateY(0px) scale(1)";
    return {
      transform: `perspective(1100px) ${lift} rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg)`,
      transition: st.active
        ? "transform 0.08s linear"
        : "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)",
      "--gx": `${st.gx}%`,
      "--gy": `${st.gy}%`,
    } as React.CSSProperties;
  };

  const handleToggleVip = (vipCard: VipCardItem) => {
    triggerActionFx(`vip-pick-${vipCard.id}`);
    const alreadySelected =
      selectedVip === vipCard.id &&
      bookingCard?.kind === "vip" &&
      bookingCard?.id === vipCard.id;

    if (alreadySelected) {
      setSelectedVip(null);
      setBookingCard(null);
      writeBookingCardSelection(null);
    } else {
      setSelectedVip(vipCard.id);
      setVipPulseKey((k) => k + 1);
      const sel = buildVipSelection(vipCard);
      setBookingCard(sel);
      writeBookingCardSelection(sel);
    }
  };

  const handleVipBookingProceed = (
    e: React.MouseEvent<HTMLAnchorElement>,
    vipCard: VipCardItem
  ) => {
    e.preventDefault();
    triggerActionFx(`vip-book-${vipCard.id}`);
    setSelectedVip(vipCard.id);
    const sel = buildVipSelection(vipCard);
    setBookingCard(sel);
    writeBookingCardSelection(sel);
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => {
      router.push(`/booking?vip=${encodeURIComponent(vipCard.id)}`);
    }, 300);
  };

  const syncGiftIfSelected = (overrides: {
    design?: GiftCardDesign;
    nextAmount?: number;
    nextUseCustom?: boolean;
    nextHex?: string;
    nextRecipient?: string;
    nextNote?: string;
  }) => {
    if (!isCurrentGiftSelected) return;
    const updated = buildGiftSelection(
      overrides.design ?? activeDesign,
      overrides.nextAmount ?? amount,
      overrides.nextUseCustom ?? useCustomColor,
      overrides.nextHex ?? customHex,
      overrides.nextRecipient ?? recipient,
      overrides.nextNote ?? giftNote
    );
    setBookingCard(updated);
    writeBookingCardSelection(updated);
  };

  const handleToggleGiftSelect = () => {
    triggerActionFx("gift-pick");
    if (isCurrentGiftSelected) {
      setBookingCard(null);
      writeBookingCardSelection(null);
    } else {
      const sel = buildGiftSelection();
      setBookingCard(sel);
      writeBookingCardSelection(sel);
    }
  };

  const handleGiftBookingProceed = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    triggerActionFx("gift-book");
    const targetCard =
      bookingCard?.kind === "gift" ? bookingCard : buildGiftSelection();
    if (bookingCard?.kind !== "gift") {
      setBookingCard(targetCard);
      writeBookingCardSelection(targetCard);
    }
    if (navTimerRef.current) clearTimeout(navTimerRef.current);
    navTimerRef.current = setTimeout(() => {
      router.push(
        `/booking?giftDesign=${encodeURIComponent(targetCard.id)}&amount=${encodeURIComponent(String(targetCard.priceAzn))}`
      );
    }, 300);
  };

  const handleRemoveBookingCard = () => {
    triggerActionFx("remove-booking");
    if (bookingCard?.kind === "vip") {
      setSelectedVip(null);
    }
    setBookingCard(null);
    writeBookingCardSelection(null);
  };

  const selectDesignByIndex = (nextIdx: number, dir: "next" | "prev") => {
    const wrapped = (nextIdx + GIFT_DESIGNS.length) % GIFT_DESIGNS.length;
    const nextDesign = GIFT_DESIGNS[wrapped];
    setCardFlipDir(dir);
    setCardTransitionKey((k) => k + 1);
    setSelectedDesignId(nextDesign.id);
    setUseCustomColor(false);
    setCustomHex(nextDesign.defaultHex);
  };

  const stepDesign = (dir: -1 | 1) => {
    triggerActionFx(dir === 1 ? "nav-next" : "nav-prev");
    selectDesignByIndex(activeDesignIndex + dir, dir === 1 ? "next" : "prev");
  };

  const applyCustomHex = (rawHex: string) => {
    const normalized = normalizeHex(rawHex);
    setCustomHex(normalized);
    setUseCustomColor(true);
    syncGiftIfSelected({ nextUseCustom: true, nextHex: normalized });
  };

  const applyAmount = (val: number) => {
    const safe = Math.max(1, Math.min(999999, Math.round(val)));
    setAmount(safe);
    setAmountInput(String(safe));
    syncGiftIfSelected({ nextAmount: safe });
  };

  const handleWidgetPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!widgetPos) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    widgetDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: widgetPos.x,
      originY: widgetPos.y,
      moved: false,
    };
    setIsWidgetDragging(true);
  };

  const handleWidgetPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = widgetDragRef.current;
    if (st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) st.moved = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const w = rect.width || 80;
    const h = rect.height || 44;
    const maxX = Math.max(10, window.innerWidth - w - 10);
    const maxY = Math.max(82, window.innerHeight - h - 10);
    setWidgetPos({
      x: Math.min(Math.max(10, st.originX + dx), maxX),
      y: Math.min(Math.max(82, st.originY + dy), maxY),
    });
  };

  const handleWidgetPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = widgetDragRef.current;
    if (st.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const wasMoved = st.moved;
    widgetDragRef.current.pointerId = null;
    setIsWidgetDragging(false);
    if (widgetPos) {
      try {
        window.localStorage.setItem(FEEDBACK_POS_STORAGE_KEY, JSON.stringify(widgetPos));
      } catch {
        // ignore
      }
    }
    if (!wasMoved) {
      setSubmittedNote(false);
      setFeedbackOpen(true);
    }
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const branchObj =
      BRANCH_OPTIONS.find((b) => b.id === selectedBranchId) || BRANCH_OPTIONS[0];

    const record: OwnerReviewRecord = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourcePage: "/vip-cards",
      sourceLabel: t.nav.cards,
      clientName: clientName.trim() || t.anonymousClient,
      branchId: branchObj.id,
      branchName: branchObj.ownerBranch,
      rating,
      message: feedbackText.trim(),
      lang,
      createdAt: new Date().toISOString(),
      status: "unread",
    };

    saveReviewToOwnerPanel(record);

    setSubmittedNote(true);
    setClientName("");
    setFeedbackText("");
  };

  const renderActionFx = (fxId: string) => {
    if (!actionFx || actionFx.id !== fxId) return null;
    return (
      <span key={actionFx.key} className="btn-click-fx" aria-hidden="true">
        <span className="btn-ripple" />
        <span className="btn-ripple-outer" />
        <span className="btn-glint" />
        <span className="btn-orb o1">✦</span>
        <span className="btn-orb o2">✦</span>
        <span className="btn-orb o3">✦</span>
        <span className="btn-orb o4">✦</span>
        <span className="btn-orb o5">✦</span>
        <span className="btn-orb o6">✦</span>
      </span>
    );
  };

  const selectedBranchObj =
    BRANCH_OPTIONS.find((b) => b.id === selectedBranchId) || BRANCH_OPTIONS[0];

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm", active: false },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne", active: false },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: false },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: false },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm", active: true },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: false },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: false },
  ];

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable} ${playfair.variable}`}
      onClickCapture={spawnBurst}
    >
      <style>{`
        :root {
          --champagne: #f9f7f2;
          --champagne-warm: #e6d8bc;
          --sand-gold: #dfd0b0;
          --sand-deep: #cdb98e;
          --bronze-sand: #bfa472;
          --emerald: #183a32;
          --emerald-dark: #112a24;
          --emerald-rich: #1e463c;
          --gold: #c6a467;
          --gold-soft: #e6ca94;
          --gold-bright: #ebd098;
          --gold-pale: #f3e2bc;
          --gold-cream: #fff2d4;
        }

        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

        html, body {
          background-color: var(--emerald);
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          overflow-x: hidden;
        }

        button, a, input, select, textarea { font-family: inherit; }
        button, a { cursor: pointer; }

        .click-burst-overlay { position: fixed; inset: 0; pointer-events: none; z-index: 999; overflow: hidden; }
        .burst-ring { position: fixed; width: 20px; height: 20px; margin-left: -10px; margin-top: -10px; border-radius: 999px; border: 2px solid var(--gold-cream); box-shadow: 0 0 18px rgba(235, 208, 152, 0.75); animation: burstRingAnim 0.78s cubic-bezier(0.14, 0.9, 0.25, 1) forwards; }
        .burst-ring-second { position: fixed; width: 12px; height: 12px; margin-left: -6px; margin-top: -6px; border-radius: 999px; border: 1.5px dashed var(--gold-soft); animation: burstRingSecondAnim 0.84s cubic-bezier(0.14, 0.9, 0.25, 1) forwards; }
        .burst-spark { position: fixed; font-size: 1.2rem; color: var(--gold-cream); text-shadow: 0 0 10px rgba(255, 242, 212, 0.95); transform: translate(-50%, -50%); animation: burstSparkAnim 0.82s cubic-bezier(0.14, 0.9, 0.25, 1) forwards; }
        .burst-spark.s1 { --tx: -46px; --ty: -40px; --r: -180deg; }
        .burst-spark.s2 { --tx: 48px; --ty: -38px; --r: 185deg; }
        .burst-spark.s3 { --tx: -44px; --ty: 44px; --r: -195deg; }
        .burst-spark.s4 { --tx: 46px; --ty: 44px; --r: 195deg; }
        .burst-spark.s5 { --tx: 0px; --ty: -56px; --r: 220deg; }
        .burst-spark.s6 { --tx: 0px; --ty: 56px; --r: -220deg; }
        .burst-spark.s7 { --tx: -58px; --ty: 4px; --r: -160deg; }
        .burst-spark.s8 { --tx: 58px; --ty: 6px; --r: 160deg; }

        @keyframes burstRingAnim { 0% { transform: scale(0.25); opacity: 1; } 100% { transform: scale(4.9); opacity: 0; } }
        @keyframes burstRingSecondAnim { 0% { transform: scale(0.2) rotate(0deg); opacity: 0.9; } 100% { transform: scale(3.7) rotate(150deg); opacity: 0; } }
        @keyframes burstSparkAnim { 0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 1; } 100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.45) rotate(var(--r)); opacity: 0; } }
        @keyframes activeTabShimmer { 0%, 100% { box-shadow: 0 0 16px rgba(235, 204, 138, 0.72); } 50% { box-shadow: 0 0 28px rgba(255, 242, 212, 0.98); } }
        @keyframes starPulse { 0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.85; } 50% { transform: scale(1.28) rotate(35deg); opacity: 1; } }
        @keyframes fourPointTwinkle { 0%, 100% { transform: scale(0.78) rotate(0deg); opacity: 0.36; } 50% { transform: scale(1.28) rotate(60deg); opacity: 0.92; } }
        @keyframes sparkleDotTwinkle { 0%, 100% { transform: scale(0.78) rotate(0deg); opacity: 0.32; } 50% { transform: scale(1.45) rotate(65deg); opacity: 0.88; } }
        @keyframes auraDrift { 0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.48; } 50% { transform: translate3d(38px, -28px, 0) scale(1.18); opacity: 0.78; } }
        @keyframes sideOrbPulse { 0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.28; } 50% { transform: scale(1.16) rotate(16deg); opacity: 0.56; } }
        @keyframes gleam { 0%, 58% { left: -125%; } 100% { left: 160%; } }
        @keyframes btnSweepHover { 0% { left: -130%; opacity: 0; } 25% { opacity: 0.95; } 100% { left: 155%; opacity: 0; } }
        @keyframes flashOut { 0% { opacity: 0.96; transform: scale(0.82); } 100% { opacity: 0; transform: scale(1.48); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(10px) scale(0.99); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes slideCardNext { from { opacity: 0.35; transform: translateX(34px) scale(0.97) rotateY(4deg); } to { opacity: 1; transform: translateX(0) scale(1) rotateY(0deg); } }
        @keyframes slideCardPrev { from { opacity: 0.35; transform: translateX(-34px) scale(0.97) rotateY(-4deg); } to { opacity: 1; transform: translateX(0) scale(1) rotateY(0deg); } }
        @keyframes selectedVipStage { 0%, 100% { box-shadow: 0 0 0 2.5px var(--gold-cream), 0 0 28px rgba(230, 202, 148, 0.48), 0 28px 60px rgba(8, 22, 18, 0.55); } 50% { box-shadow: 0 0 0 3.5px var(--gold-pale), 0 0 42px rgba(255, 242, 212, 0.72), 0 32px 68px rgba(8, 22, 18, 0.65); } }
        @keyframes selectPop { 0% { transform: scale(0.95); } 45% { transform: scale(1.032); } 75% { transform: scale(0.992); } 100% { transform: scale(1); } }
        @keyframes btnRippleWave { 0% { transform: scale(0.18); opacity: 0.95; } 100% { transform: scale(2.8); opacity: 0; } }
        @keyframes btnRippleOuter { 0% { transform: scale(0.35); opacity: 0.85; border-width: 2.5px; } 100% { transform: scale(3.4); opacity: 0; border-width: 0.5px; } }
        @keyframes btnGlintFade { 0% { opacity: 0; transform: scale(0.72); } 30% { opacity: 1; transform: scale(1.08); } 100% { opacity: 0; transform: scale(1.38); } }
        @keyframes btnOrbFly { 0% { transform: translate(-50%, -50%) scale(0.25) rotate(0deg); opacity: 1; } 100% { transform: translate(calc(-50% + var(--ox)), calc(-50% + var(--oy))) scale(1.55) rotate(var(--orot)); opacity: 0; } }

        .top-bar { position: fixed; top: 0; left: 0; width: 100%; z-index: 100; background: rgba(24, 58, 50, 0.96); backdrop-filter: blur(14px); border-bottom: 1px solid rgba(198, 164, 103, 0.36); padding: 10px 3.5%; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .brand-mark { font-family: var(--font-great-vibes), cursive; font-size: 2.7rem; color: var(--champagne); text-decoration: none; line-height: 1; white-space: nowrap; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), text-shadow 0.25s ease; }
        .brand-mark:hover { transform: scale(1.08) rotate(-2deg); text-shadow: 0 0 18px rgba(230, 202, 148, 0.75); }
        .brand-mark span { color: var(--gold); }
        .atelier-pill-nav ul { list-style: none; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .atelier-pill-link { position: relative; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; gap: 6px; text-decoration: none; font-family: var(--font-cormorant), serif; font-size: 1.32rem; font-weight: 700; padding: 5px 15px; border-radius: 999px; white-space: nowrap; background: rgba(249, 247, 242, 0.04); border: 1px solid rgba(198, 164, 103, 0.26); transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease; }
        .atelier-pill-link:hover { transform: translateY(-2px) scale(1.05); border-color: var(--gold-cream); box-shadow: 0 0 18px rgba(230, 202, 148, 0.45); }
        .atelier-pill-link:active { transform: scale(0.94); }
        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--champagne); }
        .nav-g-sand { color: var(--sand-gold); }
        .atelier-pill-link.is-active { color: var(--emerald-dark); background: linear-gradient(135deg, var(--gold-pale) 0%, var(--gold-soft) 48%, var(--gold) 100%); border: 1.5px solid var(--gold-cream); animation: activeTabShimmer 2.8s ease-in-out infinite; }
        .active-sparkle-dot { font-size: 0.9rem; color: var(--emerald); }
        .right-controls { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .lang-box { position: relative; }
        .lang-trigger { display: inline-flex; align-items: center; gap: 6px; background: var(--emerald-dark); border: 1px solid rgba(230, 202, 148, 0.45); border-radius: 999px; color: var(--gold-soft); font-weight: 700; font-size: 1.04rem; padding: 6px 13px; transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease; }
        .lang-trigger:hover { transform: translateY(-2px) scale(1.06); border-color: var(--gold-cream); box-shadow: 0 0 16px rgba(230, 202, 148, 0.5); }
        .lang-trigger:active { transform: scale(0.93); }
        .lang-menu { position: absolute; top: calc(100% + 8px); right: 0; min-width: 88px; background: rgba(17, 42, 36, 0.98); border: 1px solid rgba(230, 202, 148, 0.45); border-radius: 14px; padding: 6px; display: flex; flex-direction: column; gap: 3px; z-index: 150; animation: fadeUp 0.2s ease; }
        .lang-option { border: none; background: transparent; color: var(--champagne); font-size: 1.04rem; font-weight: 600; padding: 7px 11px; border-radius: 9px; transition: transform 0.16s ease, background 0.16s ease; }
        .lang-option:hover { transform: translateX(3px); background: rgba(198, 164, 103, 0.2); }
        .lang-option.selected { background: rgba(198, 164, 103, 0.24); color: #fff2d4; font-weight: 700; }
        .account-text-link { position: relative; overflow: hidden; text-decoration: none; font-size: 1.1rem; font-weight: 700; color: var(--emerald); background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft)); padding: 7px 17px; border-radius: 999px; white-space: nowrap; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease; }
        .account-text-link:hover { transform: translateY(-2px) scale(1.07); box-shadow: 0 0 22px rgba(255, 242, 212, 0.72); }
        .account-text-link:active { transform: scale(0.93); }
        .burger-btn { display: none; background: var(--emerald-dark); border: 1px solid rgba(198, 164, 103, 0.5); border-radius: 8px; padding: 5px 11px; font-size: 1.38rem; color: var(--gold-soft); transition: transform 0.2s ease; }
        .burger-btn:hover { transform: scale(1.08); }

        .atelier-stage { position: relative; min-height: calc(100vh - 48px); padding: 82px 1.6% 42px; display: flex; flex-direction: column; justify-content: flex-start; background: radial-gradient(circle at 8% 18%, rgba(198, 164, 103, 0.16), transparent 44%), radial-gradient(circle at 92% 24%, rgba(230, 202, 148, 0.18), transparent 46%), linear-gradient(148deg, #215246 0%, var(--emerald) 48%, #102923 100%); }
        .bg-aura-orb { position: fixed; border-radius: 999px; pointer-events: none; z-index: 0; filter: blur(56px); animation: auraDrift 8.5s ease-in-out infinite; }
        .bg-aura-orb.one { width: 400px; height: 400px; top: 10%; left: -45px; background: radial-gradient(circle, rgba(198, 164, 103, 0.2), transparent 72%); }
        .bg-aura-orb.two { width: 420px; height: 420px; bottom: 4%; right: -45px; background: radial-gradient(circle, rgba(230, 202, 148, 0.2), transparent 72%); animation-delay: -4.2s; }
        .side-ornament-ring { position: fixed; width: 260px; height: 260px; border-radius: 999px; border: 1.5px dashed rgba(198, 164, 103, 0.24); pointer-events: none; z-index: 0; animation: sideOrbPulse 7s ease-in-out infinite; }
        .side-ornament-ring.left-ring { top: 30%; left: -100px; }
        .side-ornament-ring.right-ring { top: 38%; right: -100px; animation-delay: -3.5s; }
        .four-point-star { position: fixed; pointer-events: none; z-index: 0; animation: fourPointTwinkle 3.8s ease-in-out infinite; }
        .sparkle-dot { position: fixed; border-radius: 2px; background: linear-gradient(135deg, var(--gold-soft), var(--gold)); pointer-events: none; z-index: 0; animation: sparkleDotTwinkle 3.2s ease-in-out infinite; }
        .stage-wrap { position: relative; z-index: 1; width: 100%; max-width: 1470px; margin: 0 auto; }

        .head-block { text-align: center; max-width: 1060px; margin: 0 auto 12px; animation: fadeUp 0.35s ease; }
        .main-title { font-family: var(--font-cormorant), serif; font-style: italic; font-size: clamp(2.65rem, 4.35vw, 4rem); font-weight: 700; line-height: 1.04; color: var(--gold-soft); }
        .title-ornament { font-style: normal; font-size: 0.56em; vertical-align: middle; color: var(--gold); margin: 0 7px; display: inline-block; animation: starPulse 2.6s ease-in-out infinite; }
        .main-sub { margin-top: 6px; font-size: 1.26rem; line-height: 1.38; color: var(--sand-gold); }

        .mode-tabs { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; margin-bottom: 20px; }
        .mode-tab-btn { position: relative; overflow: hidden; padding: 10px 28px; border-radius: 999px; border: 1.5px solid var(--gold); background: rgba(198, 164, 103, 0.12); color: var(--gold-soft); font-size: 1.22rem; font-weight: 700; transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.26s ease, border-color 0.26s ease; }
        .mode-tab-btn::after { content: ""; position: absolute; top: -40%; left: -130%; width: 55%; height: 180%; background: linear-gradient(90deg, transparent, rgba(255, 242, 212, 0.72), transparent); transform: rotate(22deg); pointer-events: none; }
        .mode-tab-btn:hover { transform: translateY(-3px) scale(1.06); border-color: var(--gold-cream); box-shadow: 0 0 24px rgba(230, 202, 148, 0.55); }
        .mode-tab-btn:hover::after { animation: btnSweepHover 0.7s ease forwards; }
        .mode-tab-btn:active { transform: scale(0.92); }
        .mode-tab-btn.active { background: linear-gradient(135deg, var(--gold-pale) 0%, var(--gold-soft) 48%, var(--gold) 100%); color: var(--emerald-dark); border-color: var(--gold-cream); animation: activeTabShimmer 2.8s ease-in-out infinite; }

        .vip-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 22px; margin-top: 8px; animation: fadeUp 0.38s ease; }
        .vip-card-shell { position: relative; overflow: hidden; background: linear-gradient(155deg, #f8f3e6, #ece0c2); color: var(--emerald-dark); border: 1.5px solid rgba(230, 202, 148, 0.85); border-radius: 26px; padding: 22px; display: flex; flex-direction: column; gap: 18px; min-height: 445px; transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease, border-color 0.32s ease; }
        .vip-card-shell:hover { transform: translateY(-6px) scale(1.015); border-color: var(--gold-cream); box-shadow: 0 24px 48px rgba(8, 22, 18, 0.45), 0 0 26px rgba(230, 202, 148, 0.36); }
        .vip-card-shell.selected { animation: selectedVipStage 2.8s ease-in-out infinite, selectPop 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
        .vip-visual { --gx: 50%; --gy: 50%; position: relative; overflow: hidden; border-radius: 19px; aspect-ratio: 1.54 / 1; padding: 20px 22px; display: flex; flex-direction: column; justify-content: space-between; }
        .vip-visual::before { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at var(--gx) var(--gy), rgba(255, 242, 212, 0.72), transparent 54%); pointer-events: none; z-index: 2; }
        .vip-visual::after { content: ""; position: absolute; top: -60%; left: -125%; width: 70%; height: 220%; background: linear-gradient(90deg, transparent, rgba(230, 202, 148, 0.65), transparent); transform: rotate(24deg); animation: gleam 4s ease-in-out infinite; pointer-events: none; z-index: 2; }
        .vip-select-flash { position: absolute; inset: 0; pointer-events: none; z-index: 4; background: radial-gradient(circle, rgba(255, 242, 212, 0.92) 0%, rgba(230, 202, 148, 0.35) 45%, transparent 72%); animation: flashOut 0.8s ease-out forwards; }
        .vip-vis-top, .vip-vis-mid, .vip-vis-bot { position: relative; z-index: 3; }
        .vip-vis-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
        .vip-tier-plain { font-family: var(--font-cormorant), serif; font-style: italic; font-size: 1.32rem; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; }
        .vip-duration-plain { font-family: var(--font-cormorant), serif; font-style: italic; font-size: 1.28rem; font-weight: 700; }
        .vip-vis-mid { display: flex; align-items: center; gap: 12px; margin: auto 0; }
        .vip-chip { width: 44px; height: 30px; border-radius: 7px; border: 1px solid rgba(255, 242, 212, 0.85); }
        .vip-logo-mark { font-family: var(--font-great-vibes), cursive; font-size: 3rem; line-height: 1; }
        .vip-vis-bot { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
        .vip-tag-txt { font-family: var(--font-cormorant), serif; font-style: italic; font-size: 1.42rem; font-weight: 600; line-height: 1.2; }
        .vip-price-txt { font-family: var(--font-cormorant), serif; font-size: 1.65rem; font-weight: 700; white-space: nowrap; }
        .vip-perk-list { list-style: none; display: flex; flex-direction: column; gap: 8px; font-family: var(--font-cormorant), serif; font-size: 1.38rem; line-height: 1.38; color: #133029; font-weight: 600; }
        .vip-btn-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: auto; }
        .vip-pick-btn { position: relative; overflow: visible; isolation: isolate; padding: 11px 22px; border-radius: 999px; border: 1.5px solid var(--emerald); background: var(--champagne); color: var(--emerald-dark); font-size: 1.2rem; font-weight: 700; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, background 0.25s ease; }
        .vip-pick-btn::before { content: ""; position: absolute; inset: -3px; border-radius: inherit; background: linear-gradient(135deg, rgba(255, 242, 212, 0.85), rgba(198, 164, 103, 0.65)); opacity: 0; z-index: -1; filter: blur(8px); transition: opacity 0.25s ease; }
        .vip-pick-btn:hover { transform: translateY(-3px) scale(1.07); box-shadow: 0 10px 24px rgba(24, 58, 50, 0.28), 0 0 20px rgba(230, 202, 148, 0.65); }
        .vip-pick-btn:hover::before { opacity: 0.75; }
        .vip-pick-btn:active { transform: scale(0.9); }
        .vip-pick-btn.active { background: var(--emerald); color: var(--gold-soft); box-shadow: 0 0 22px rgba(230, 202, 148, 0.65); }
        .vip-book-link { position: relative; overflow: visible; isolation: isolate; text-decoration: none; padding: 11px 24px; border-radius: 999px; background: linear-gradient(135deg, var(--emerald), #235247); color: var(--gold-soft); border: 1.5px solid var(--gold); font-size: 1.2rem; font-weight: 700; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease; }
        .vip-book-link:hover { transform: translateY(-3px) scale(1.08); border-color: var(--gold-cream); box-shadow: 0 12px 26px rgba(8, 22, 18, 0.42), 0 0 24px rgba(255, 242, 212, 0.62); }
        .vip-book-link:active { transform: scale(0.9); }

        .btn-click-fx { position: absolute; inset: 0; border-radius: inherit; overflow: visible; pointer-events: none; z-index: 6; }
        .btn-ripple { position: absolute; inset: 0; border-radius: inherit; background: radial-gradient(circle, rgba(255, 242, 212, 0.95) 0%, rgba(230, 202, 148, 0.45) 45%, transparent 74%); animation: btnRippleWave 0.76s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .btn-ripple-outer { position: absolute; inset: -4px; border-radius: inherit; border: 2px solid var(--gold-cream); box-shadow: 0 0 18px rgba(255, 242, 212, 0.85); animation: btnRippleOuter 0.84s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .btn-glint { position: absolute; inset: -2px; border-radius: inherit; box-shadow: inset 0 0 20px rgba(255, 242, 212, 1), 0 0 26px rgba(230, 202, 148, 0.9); animation: btnGlintFade 0.74s ease-out forwards; }
        .btn-orb { position: absolute; left: 50%; top: 50%; font-size: 0.95rem; color: var(--gold-cream); text-shadow: 0 0 10px rgba(255, 242, 212, 0.95); animation: btnOrbFly 0.82s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .btn-orb.o1 { --ox: -42px; --oy: -24px; --orot: -160deg; }
        .btn-orb.o2 { --ox: 44px; --oy: -22px; --orot: 165deg; }
        .btn-orb.o3 { --ox: -36px; --oy: 28px; --orot: -190deg; }
        .btn-orb.o4 { --ox: 38px; --oy: 28px; --orot: 190deg; }
        .btn-orb.o5 { --ox: 0px; --oy: -38px; --orot: 220deg; }
        .btn-orb.o6 { --ox: 0px; --oy: 38px; --orot: -220deg; }

        .gift-spread-stage { display: flex; flex-direction: column; align-items: center; gap: 14px; animation: fadeUp 0.35s ease; }

        .above-card-bar-wrap { width: 100%; display: flex; justify-content: center; }
        .above-card-bar { width: auto; max-width: 100%; display: inline-flex; flex-direction: row; align-items: center; justify-content: center; flex-wrap: nowrap; gap: 10px; }
        .above-counter-text { font-family: var(--font-cormorant), serif; font-size: 1.48rem; font-weight: 700; letter-spacing: 0.4px; color: var(--gold-cream); text-shadow: 0 0 16px rgba(230, 202, 148, 0.45); white-space: nowrap; flex-shrink: 0; }
        .dots-track { width: auto; flex: 0 1 auto; min-width: 0; display: inline-flex; align-items: center; gap: 4px; flex-wrap: nowrap; justify-content: flex-start; }
        .dot-btn { width: 15px; height: 9px; border-radius: 999px; border: 1px solid rgba(230, 202, 148, 0.45); opacity: 0.72; flex-shrink: 0; transition: width 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s ease, opacity 0.24s ease, box-shadow 0.24s ease; }
        .dot-btn:hover { transform: translateY(-2px) scaleY(1.35); opacity: 1; box-shadow: 0 0 12px rgba(255, 242, 212, 0.75); }
        .dot-btn:active { transform: scale(0.85); }
        .dot-btn.active { width: 26px; opacity: 1; border-color: var(--gold-cream); box-shadow: 0 0 14px rgba(255, 242, 212, 0.85); }

        .gift-flank-grid { width: 100%; display: grid; grid-template-columns: 185px minmax(0, 1fr) 235px; align-items: center; gap: 18px; }
        .flank-left { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
        .flank-right { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }

        .pill-select-btn { position: relative; overflow: visible; width: 100%; padding: 11px 18px; border-radius: 999px; border: 1.5px solid var(--gold-soft); background: rgba(249, 247, 242, 0.96); color: var(--emerald-dark); font-size: 1.18rem; font-weight: 700; text-align: center; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease; }
        .pill-select-btn:hover { transform: translateY(-3px) scale(1.06); border-color: var(--gold-cream); box-shadow: 0 12px 26px rgba(0, 0, 0, 0.32), 0 0 24px rgba(255, 242, 212, 0.75); }
        .pill-select-btn:active { transform: scale(0.9); }
        .pill-select-btn.active { background: var(--emerald-dark); color: var(--gold-soft); border-color: var(--gold-cream); box-shadow: 0 0 24px rgba(230, 202, 148, 0.65); }

        .pill-palette-trigger { position: relative; width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 16px; border-radius: 999px; border: 1.5px solid var(--gold-soft); background: rgba(17, 42, 36, 0.88); color: var(--gold-soft); font-size: 1.16rem; font-weight: 700; transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease; }
        .pill-palette-trigger:hover { transform: translateY(-2px) scale(1.06); border-color: var(--gold-cream); box-shadow: 0 0 22px rgba(230, 202, 148, 0.58); }
        .pill-palette-trigger:active { transform: scale(0.93); }
        .tiny-color-input { width: 24px; height: 24px; border: none; border-radius: 999px; padding: 0; background: transparent; cursor: pointer; }
        .tiny-color-input::-webkit-color-swatch-wrapper { padding: 0; }
        .tiny-color-input::-webkit-color-swatch { border: 1.5px solid var(--gold-cream); border-radius: 999px; }

        .pill-ghost-btn { width: 100%; padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(230, 202, 148, 0.55); background: rgba(17, 42, 36, 0.72); color: var(--sand-gold); font-size: 1.08rem; font-weight: 700; transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease; }
        .pill-ghost-btn:hover { transform: translateY(-2px) scale(1.05); border-color: var(--gold-cream); box-shadow: 0 0 18px rgba(230, 202, 148, 0.48); }
        .pill-ghost-btn:active { transform: scale(0.92); }
        .pill-book-btn { position: relative; overflow: visible; width: 100%; text-decoration: none; text-align: center; padding: 12px 20px; border-radius: 999px; background: linear-gradient(135deg, var(--gold-pale) 0%, var(--gold-soft) 50%, var(--gold) 100%); color: var(--emerald-dark); border: 1.5px solid var(--gold-cream); font-size: 1.18rem; font-weight: 700; box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28); transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.26s ease; }
        .pill-book-btn:hover { transform: translateY(-4px) scale(1.08); box-shadow: 0 18px 36px rgba(0, 0, 0, 0.38), 0 0 32px rgba(255, 242, 212, 0.85); }
        .pill-book-btn:active { transform: scale(0.9); }

        .carousel-row { width: 100%; display: grid; grid-template-columns: 58px minmax(0, 1fr) 58px; align-items: center; gap: 14px; }
        .side-nav-arrow { position: relative; overflow: visible; width: 58px; height: 58px; border-radius: 999px; border: 1.5px solid var(--gold-soft); background: rgba(17, 42, 36, 0.86); color: var(--gold-cream); font-size: 2.2rem; line-height: 1; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), background 0.26s ease, box-shadow 0.26s ease; }
        .side-nav-arrow:hover { transform: scale(1.16); background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft)); color: var(--emerald-dark); box-shadow: 0 0 28px rgba(255, 242, 212, 0.82); }
        .side-nav-arrow:active { transform: scale(0.86); }

        .gift-card-frame { width: 100%; max-width: 740px; margin: 0 auto; }
        .gift-card-art { --gx: 50%; --gy: 50%; position: relative; overflow: hidden; border-radius: 26px; aspect-ratio: 1.66 / 1; width: 100%; padding: 26px 32px; border: 2.2px solid var(--gold-soft); display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 28px 60px rgba(6, 18, 15, 0.55), inset 0 1px 0 rgba(255, 248, 225, 0.45); }
        .gift-card-art.anim-next { animation: slideCardNext 0.38s cubic-bezier(0.22, 1, 0.36, 1); }
        .gift-card-art.anim-prev { animation: slideCardPrev 0.38s cubic-bezier(0.22, 1, 0.36, 1); }
        .gift-card-art.selected-card { animation: selectedVipStage 2.8s ease-in-out infinite; }
        .gift-card-art::before { content: ""; position: absolute; inset: 0; background: radial-gradient(circle at var(--gx) var(--gy), rgba(255, 248, 225, 0.52), transparent 54%); pointer-events: none; z-index: 2; }
        .gift-card-art::after { content: ""; position: absolute; top: -55%; left: -120%; width: 65%; height: 210%; background: linear-gradient(90deg, transparent, rgba(255, 242, 212, 0.48), transparent); transform: rotate(22deg); animation: gleam 3.8s ease-in-out infinite; pointer-events: none; z-index: 2; }
        .art-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1; }
        .gift-top-row, .gift-mid-row, .gift-bot-row { position: relative; z-index: 4; }
        .gift-top-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; }
        .gift-brand-group { display: flex; align-items: center; gap: 14px; }
        .real-emv-chip { width: 48px; height: 34px; border-radius: 7px; border: 1px solid rgba(255, 245, 214, 0.85); box-shadow: inset 0 0 0 1px rgba(24, 58, 50, 0.25), 0 2px 6px rgba(0, 0, 0, 0.25); position: relative; overflow: hidden; }
        .real-emv-chip::after { content: ""; position: absolute; inset: 6px 8px; border: 1px solid rgba(24, 58, 50, 0.35); border-radius: 3px; }
        .gift-brand { font-family: var(--font-great-vibes), cursive; font-size: clamp(2.9rem, 4.4vw, 3.85rem); line-height: 1; text-shadow: 0 2px 12px rgba(0, 0, 0, 0.28); }
        .gift-edition-tag { display: block; font-size: 0.72rem; letter-spacing: 2.2px; text-transform: uppercase; opacity: 0.84; margin-top: -2px; }

        .card-amount-inline { display: inline-flex; align-items: center; gap: 5px; padding: 6px 15px; border-radius: 999px; background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft)); color: var(--emerald-dark); border: 1px solid var(--gold); font-size: 1.24rem; font-weight: 700; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22); transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .card-amount-inline:hover { transform: scale(1.06); box-shadow: 0 0 18px rgba(255, 242, 212, 0.7); }
        .card-amount-input { width: 74px; border: none; background: transparent; color: var(--emerald-dark); font-size: 1.24rem; font-weight: 700; text-align: right; outline: none; }

        .card-inline-input { width: 100%; max-width: 520px; border: 1px solid rgba(255, 242, 212, 0.24); border-radius: 10px; background: rgba(0, 0, 0, 0.16); color: inherit; padding: 5px 12px; outline: none; transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease; }
        .card-inline-input:hover, .card-inline-input:focus { border-color: rgba(255, 242, 212, 0.82); background: rgba(0, 0, 0, 0.3); box-shadow: 0 0 14px rgba(255, 242, 212, 0.28); }
        .card-inline-input::placeholder { color: inherit; opacity: 0.65; }
        .card-to-input { font-size: clamp(1.42rem, 2.1vw, 1.85rem); font-weight: 700; }
        .card-msg-input { font-family: var(--font-cormorant), serif; font-style: italic; font-size: clamp(1.5rem, 2.3vw, 2rem); font-weight: 600; }

        .inline-edit-sentence { font-size: 1.32rem; line-height: 1.44; color: var(--gold-cream); text-align: center; opacity: 0.96; }

        .bottom-booking-status { display: inline-flex; align-items: center; gap: 11px; flex-wrap: wrap; justify-content: center; padding: 10px 22px; border-radius: 999px; background: rgba(17, 42, 36, 0.88); border: 1px solid rgba(230, 202, 148, 0.5); font-size: 1.26rem; color: var(--sand-gold); box-shadow: 0 0 20px rgba(198, 164, 103, 0.18); }
        .bottom-booking-status strong { color: var(--gold-cream); font-weight: 700; }
        .mini-clear-btn { border: none; background: rgba(230, 202, 148, 0.2); color: var(--gold-soft); border-radius: 999px; padding: 5px 13px; font-size: 1.1rem; font-weight: 700; transition: transform 0.2s ease, background 0.2s ease; }
        .mini-clear-btn:hover { transform: scale(1.1); background: rgba(255, 242, 212, 0.34); color: var(--gold-cream); }
        .mini-clear-btn:active { transform: scale(0.9); }

        .floating-review-btn { position: fixed; z-index: 140; display: inline-flex; align-items: center; gap: 6px; padding: 11px 21px; border-radius: 999px; border: 1.5px solid var(--gold-soft); background: linear-gradient(135deg, var(--champagne-warm) 0%, var(--sand-gold) 55%, var(--gold) 100%); color: var(--emerald-dark); font-family: var(--font-cormorant), serif; font-size: 1.48rem; font-weight: 700; cursor: grab; touch-action: none; user-select: none; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease; }
        .floating-review-btn:hover { transform: scale(1.1); box-shadow: 0 0 26px rgba(255, 242, 212, 0.82); }
        .floating-review-btn.dragging { cursor: grabbing; transform: scale(1.14); box-shadow: 0 0 32px rgba(255, 242, 212, 0.95); }
        .feedback-modal-backdrop { position: fixed; inset: 0; z-index: 200; background: rgba(17, 42, 36, 0.78); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 18px; }
        .feedback-box { position: relative; width: 100%; max-width: 660px; max-height: 92vh; overflow-y: auto; background: linear-gradient(145deg, rgba(24, 58, 50, 0.99) 0%, rgba(17, 42, 36, 1) 100%); color: var(--champagne-warm); border: 1.5px solid rgba(198, 164, 103, 0.82); border-radius: 24px; padding: 26px 30px; animation: fadeUp 0.25s ease; }
        .close-modal-btn { position: absolute; top: 20px; right: 20px; width: 42px; height: 42px; border-radius: 50%; border: 1px solid rgba(198, 164, 103, 0.65); background: rgba(223, 208, 176, 0.14); color: var(--sand-gold); font-size: 1.35rem; font-weight: 700; transition: transform 0.22s ease, background 0.22s ease; }
        .close-modal-btn:hover { transform: rotate(90deg) scale(1.08); background: rgba(230, 202, 148, 0.28); }
        .feedback-title { font-family: var(--font-cormorant), serif; font-size: 3.35rem; font-weight: 700; color: var(--gold); margin-bottom: 6px; padding-right: 52px; }
        .feedback-desc { font-size: 1.34rem; color: var(--sand-gold); margin-bottom: 18px; }
        .feedback-form { display: grid; grid-template-columns: 1fr; gap: 15px; }
        .field-col { display: flex; flex-direction: column; gap: 8px; }
        .branch-label-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        .active-branch-pill { display: inline-flex; align-items: center; gap: 7px; padding: 6px 16px; border-radius: 999px; background: rgba(198, 164, 103, 0.18); border: 1px solid rgba(198, 164, 103, 0.65); color: var(--gold-soft); font-size: 1.16rem; font-weight: 700; }
        .field-lbl { font-size: 1.14rem; font-weight: 700; letter-spacing: 0.7px; text-transform: uppercase; color: var(--sand-gold); }
        .field-ctrl, .field-area { width: 100%; background: linear-gradient(135deg, var(--sand-deep) 0%, var(--bronze-sand) 100%); border: 1.5px solid var(--gold); border-radius: 14px; padding: 13px 16px; color: var(--emerald-dark); font-size: 1.28rem; font-weight: 600; outline: none; }
        .field-area { min-height: 112px; resize: vertical; }
        .branch-selector-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
        .stars-group { display: flex; flex-wrap: nowrap; gap: 10px; }
        .branch-choice-btn { padding: 11px 10px; border-radius: 999px; border: 1px solid var(--gold-soft); background: var(--sand-gold); color: var(--emerald-dark); font-size: 1.14rem; font-weight: 700; transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .branch-choice-btn:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 0 16px rgba(230, 202, 148, 0.55); }
        .star-chip { padding: 10px 18px; border-radius: 999px; border: 1px solid var(--gold-soft); background: var(--sand-gold); color: var(--emerald-dark); font-size: 1.2rem; font-weight: 700; transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .star-chip:hover { transform: translateY(-2px) scale(1.08); box-shadow: 0 0 16px rgba(230, 202, 148, 0.65); }
        .branch-choice-btn.active, .star-chip.active { background: linear-gradient(135deg, var(--gold-soft), var(--gold)); box-shadow: 0 0 16px rgba(255, 242, 212, 0.6); }
        .send-btn { justify-self: start; padding: 12px 32px; border-radius: 999px; border: none; background: linear-gradient(135deg, var(--gold-soft), var(--gold)); color: var(--emerald-dark); font-size: 1.28rem; font-weight: 700; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease; }
        .send-btn:hover { transform: translateY(-3px) scale(1.07); box-shadow: 0 0 26px rgba(255, 242, 212, 0.8); }
        .send-btn:active { transform: scale(0.92); }
        .sent-note { background: rgba(198, 164, 103, 0.24); border: 1px solid var(--gold); color: var(--champagne-warm); border-radius: 14px; padding: 12px 16px; font-size: 1.21rem; }

        .minimal-footer { position: relative; z-index: 1; background: var(--emerald-dark); color: var(--sand-gold); padding: 15px 3.5%; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; font-size: 1.22rem; border-top: 1px solid rgba(198, 164, 103, 0.36); }
        .footer-links { display: flex; gap: 18px; }
        .footer-links a { color: var(--gold-soft); text-decoration: none; transition: transform 0.2s ease, color 0.2s ease; }
        .footer-links a:hover { transform: translateY(-2px); color: var(--gold-cream); }

        @media (max-width: 1180px) {
          .atelier-pill-nav { display: none; }
          .atelier-pill-nav.open { display: block; position: absolute; top: 100%; left: 0; width: 100%; background: var(--emerald); padding: 16px 5%; border-bottom: 1px solid rgba(198, 164, 103, 0.36); }
          .atelier-pill-nav.open ul { flex-direction: column; align-items: flex-start; gap: 8px; }
          .burger-btn { display: inline-block; }
        }

        @media (max-width: 1080px) {
          .above-card-bar { flex-direction: column; gap: 8px; }
          .dots-track { flex-wrap: wrap; justify-content: center; }
          .gift-flank-grid { grid-template-columns: 1fr; gap: 12px; }
          .flank-left, .flank-right { flex-direction: row; justify-content: center; flex-wrap: wrap; }
          .pill-select-btn, .pill-palette-trigger, .pill-ghost-btn, .pill-book-btn { width: auto; }
        }

        @media (max-width: 1040px) { .vip-grid-3 { grid-template-columns: 1fr; } }

        @media (max-width: 720px) {
          .carousel-row { grid-template-columns: 44px minmax(0, 1fr) 44px; gap: 8px; }
          .side-nav-arrow { width: 44px; height: 44px; font-size: 1.75rem; }
          .gift-card-art { padding: 18px 20px; border-radius: 20px; }
          .branch-selector-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
          .stars-group { flex-wrap: wrap; }
          .feedback-box { padding: 22px 18px; }
        }
      `}</style>

      <div className="click-burst-overlay" aria-hidden="true">
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            <span className="burst-ring" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-ring-second" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-spark s1" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s2" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s3" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s4" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s5" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s6" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s7" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s8" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
          </React.Fragment>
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
                  className={`atelier-pill-link ${item.tone} ${item.active ? "is-active" : ""}`}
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
            >
              <span>{lang.toUpperCase()}</span>
              <span style={{ fontSize: "0.78rem" }}>▾</span>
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

          <Link href="/account" className="account-text-link">
            {t.ctaTop}
          </Link>

          <button
            type="button"
            className="burger-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={t.menuAriaLabel}
          >
            ☰
          </button>
        </div>
      </header>

      <main className="atelier-stage">
        <div className="bg-aura-orb one" aria-hidden="true" />
        <div className="bg-aura-orb two" aria-hidden="true" />
        <div className="side-ornament-ring left-ring" aria-hidden="true" />
        <div className="side-ornament-ring right-ring" aria-hidden="true" />

        {BG_FOUR_POINT_STARS.map((st, idx) => (
          <svg
            key={`fp-${idx}`}
            viewBox="0 0 32 32"
            width={st.size}
            height={st.size}
            className="four-point-star"
            aria-hidden="true"
            style={{ top: st.top, left: st.left, animationDelay: st.delay }}
          >
            <path
              d="M16 1 C18.2 10.5, 21.5 13.8, 31 16 C21.5 18.2, 18.2 21.5, 16 31 C13.8 21.5, 10.5 18.2, 1 16 C10.5 13.8, 13.8 10.5, 16 1 Z"
              fill="url(#roseaHomeGoldStarGrad)"
            />
            <defs>
              <linearGradient id="roseaHomeGoldStarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ebd098" />
                <stop offset="50%" stopColor="#c6a467" />
                <stop offset="100%" stopColor="#9e7c40" />
              </linearGradient>
            </defs>
          </svg>
        ))}

        {BG_SPARKLE_DOTS.map((dot, idx) => (
          <span
            key={`dot-${idx}`}
            className="sparkle-dot"
            aria-hidden="true"
            style={{
              top: dot.top,
              left: dot.left,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              animationDelay: dot.delay,
            }}
          />
        ))}

        <div className="stage-wrap">
          <div className="head-block">
            <h1 className="main-title">
              <span className="title-ornament" aria-hidden="true">✦</span>
              <span>{t.title}</span>
              <span className="title-ornament" aria-hidden="true">✦</span>
            </h1>
            <p className="main-sub">{t.subtitle}</p>
          </div>

          <div className="mode-tabs">
            <button
              type="button"
              className={`mode-tab-btn ${mode === "vip" ? "active" : ""}`}
              onClick={() => {
                triggerActionFx("tab-vip");
                setMode("vip");
              }}
            >
              {renderActionFx("tab-vip")}
              <span style={{ position: "relative", zIndex: 1 }}>{t.tabVip}</span>
            </button>
            <button
              type="button"
              className={`mode-tab-btn ${mode === "gift" ? "active" : ""}`}
              onClick={() => {
                triggerActionFx("tab-gift");
                setMode("gift");
              }}
            >
              {renderActionFx("tab-gift")}
              <span style={{ position: "relative", zIndex: 1 }}>{t.tabGift}</span>
            </button>
          </div>

          {mode === "vip" ? (
            <div className="vip-grid-3">
              {VIP_CARDS.map((card) => {
                const isSelected =
                  selectedVip === card.id &&
                  bookingCard?.kind === "vip" &&
                  bookingCard?.id === card.id;
                return (
                  <article
                    key={card.id}
                    onClick={() => handleToggleVip(card)}
                    className={`vip-card-shell ${isSelected ? "selected" : ""}`}
                  >
                    <div
                      className="vip-visual"
                      style={{
                        background: card.surfaceBg,
                        border: `1.5px solid ${card.cardBorder}`,
                        boxShadow: card.glowShadow,
                        color: card.textColor,
                        ...getTiltStyle(`vip-${card.id}`),
                      }}
                      onMouseMove={(e) => handleMove(`vip-${card.id}`, e)}
                      onMouseLeave={() => handleLeave(`vip-${card.id}`)}
                    >
                      {isSelected && vipPulseKey > 0 && (
                        <div key={vipPulseKey} className="vip-select-flash" />
                      )}

                      <div className="vip-vis-top">
                        <span className="vip-tier-plain">{card.tierLabel[lang]}</span>
                        <span className="vip-duration-plain">{card.durationLabel[lang]}</span>
                      </div>

                      <div className="vip-vis-mid">
                        <div className="vip-chip" style={{ background: card.chipTone }} />
                        <span className="vip-logo-mark">
                          Ros<span style={{ color: card.accentColor }}>ē</span>a
                        </span>
                      </div>

                      <div className="vip-vis-bot">
                        <span className="vip-tag-txt">{card.tagline[lang]}</span>
                        <span className="vip-price-txt">{card.priceLabel[lang]}</span>
                      </div>
                    </div>

                    <ul className="vip-perk-list">
                      {card.perks[lang].map((p, idx) => (
                        <li key={idx}>• {p}</li>
                      ))}
                    </ul>

                    <div className="vip-btn-row" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className={`vip-pick-btn ${isSelected ? "active" : ""}`}
                        onClick={() => handleToggleVip(card)}
                      >
                        {renderActionFx(`vip-pick-${card.id}`)}
                        <span style={{ position: "relative", zIndex: 1 }}>
                          {isSelected ? `✓ ${t.picked}` : t.choose}
                        </span>
                      </button>

                      <Link
                        href={`/booking?vip=${card.id}`}
                        className="vip-book-link"
                        onClick={(e) => handleVipBookingProceed(e, card)}
                      >
                        {renderActionFx(`vip-book-${card.id}`)}
                        <span style={{ position: "relative", zIndex: 1 }}>
                          {t.bookBtn} →
                        </span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="gift-spread-stage">
              <div className="above-card-bar-wrap">
                <div className="above-card-bar">
                  <span className="above-counter-text">
                    ✦ {t.designCounterPrefix} {activeDesign.code} / 20
                  </span>
                  <div className="dots-track" role="tablist" aria-label={t.dotsAriaLabel}>
                    {GIFT_DESIGNS.map((item, idx) => {
                      const isCurrent = item.id === selectedDesignId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          className={`dot-btn ${isCurrent ? "active" : ""}`}
                          style={{ background: item.swatchBg }}
                          onClick={() => {
                            const dir = idx >= activeDesignIndex ? "next" : "prev";
                            triggerActionFx(`dot-${item.id}`);
                            selectDesignByIndex(idx, dir);
                          }}
                          aria-label={`${t.designCounterPrefix} ${item.code}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="gift-flank-grid">
                <div className="flank-left">
                  <button
                    type="button"
                    className={`pill-select-btn ${isCurrentGiftSelected ? "active" : ""}`}
                    onClick={handleToggleGiftSelect}
                  >
                    {renderActionFx("gift-pick")}
                    <span style={{ position: "relative", zIndex: 1 }}>
                      {isCurrentGiftSelected ? `✓ ${t.picked}` : t.choose}
                    </span>
                  </button>

                  {isCurrentGiftSelected && (
                    <button
                      type="button"
                      className="pill-ghost-btn"
                      onClick={handleRemoveBookingCard}
                    >
                      ✕ {t.cancelSelection}
                    </button>
                  )}

                  <label className="pill-palette-trigger" title={t.paletteLabel}>
                    <input
                      type="color"
                      className="tiny-color-input"
                      value={useCustomColor ? customHex : activeDesign.defaultHex}
                      onChange={(e) => applyCustomHex(e.target.value)}
                      aria-label={t.paletteLabel}
                    />
                    <span>{t.paletteLabel}</span>
                  </label>

                  {useCustomColor && (
                    <button
                      type="button"
                      className="pill-ghost-btn"
                      onClick={() => {
                        triggerActionFx("reset-color");
                        setUseCustomColor(false);
                        setCustomHex(activeDesign.defaultHex);
                        syncGiftIfSelected({
                          nextUseCustom: false,
                          nextHex: activeDesign.defaultHex,
                        });
                      }}
                    >
                      {t.resetDesignColor}
                    </button>
                  )}
                </div>

                <div className="carousel-row">
                  <button
                    type="button"
                    className="side-nav-arrow"
                    onClick={() => stepDesign(-1)}
                    aria-label={t.prevDesignAriaLabel}
                  >
                    {renderActionFx("nav-prev")}
                    <span style={{ position: "relative", zIndex: 1 }}>‹</span>
                  </button>

                  <div className="gift-card-frame">
                    <div
                      key={`${activeDesign.id}-${cardTransitionKey}`}
                      className={`gift-card-art ${
                        cardTransitionKey > 0
                          ? cardFlipDir === "next"
                            ? "anim-next"
                            : "anim-prev"
                          : ""
                      } ${isCurrentGiftSelected ? "selected-card" : ""}`}
                      style={{
                        background: cardBg,
                        color: effectiveText,
                        ...getTiltStyle("gift-card"),
                      }}
                      onMouseMove={(e) => handleMove("gift-card", e)}
                      onMouseLeave={() => handleLeave("gift-card")}
                    >
                      <DelicateCardArt
                        styleKind={activeDesign.styleKind}
                        accent={effectiveAccent}
                      />

                      <div className="gift-top-row">
                        <div className="gift-brand-group">
                          <div
                            className="real-emv-chip"
                            style={{ background: activeDesign.chipTone }}
                            aria-hidden="true"
                          />
                          <div>
                            <span className="gift-brand">
                              Ros<span style={{ color: effectiveAccent }}>ē</span>a
                            </span>
                            <span className="gift-edition-tag">{activeDesign.editionLabel[lang]}</span>
                          </div>
                        </div>

                        <label className="card-amount-inline" aria-label={t.amountAriaLabel}>
                          <input
                            type="number"
                            min={1}
                            max={999999}
                            className="card-amount-input"
                            value={amountInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setAmountInput(raw);
                              const parsed = Number(raw);
                              if (Number.isFinite(parsed) && parsed > 0) {
                                setAmount(Math.round(parsed));
                                syncGiftIfSelected({ nextAmount: Math.round(parsed) });
                              }
                            }}
                            onBlur={() => {
                              const parsed = Number(amountInput);
                              if (!Number.isFinite(parsed) || parsed <= 0) {
                                setAmountInput(String(amount));
                              } else {
                                applyAmount(parsed);
                              }
                            }}
                          />
                          <span>{t.currencyLabel}</span>
                        </label>
                      </div>

                      <div className="gift-mid-row">
                        <input
                          type="text"
                          className="card-inline-input card-to-input"
                          placeholder={t.toPlaceholder}
                          value={recipient}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRecipient(val);
                            setRecipientTouched(true);
                            syncGiftIfSelected({ nextRecipient: val });
                          }}
                          aria-label={t.toPlaceholder}
                        />
                      </div>

                      <div className="gift-bot-row">
                        <input
                          type="text"
                          className="card-inline-input card-msg-input"
                          placeholder={t.msgPlaceholder}
                          value={giftNote}
                          onChange={(e) => {
                            const val = e.target.value;
                            setGiftNote(val);
                            setGiftNoteTouched(true);
                            syncGiftIfSelected({ nextNote: val });
                          }}
                          aria-label={t.msgPlaceholder}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="side-nav-arrow"
                    onClick={() => stepDesign(1)}
                    aria-label={t.nextDesignAriaLabel}
                  >
                    {renderActionFx("nav-next")}
                    <span style={{ position: "relative", zIndex: 1 }}>›</span>
                  </button>
                </div>

                <div className="flank-right">
                  <Link
                    href={`/booking?giftDesign=${bookingCard?.kind === "gift" ? bookingCard.id : activeDesign.id}&amount=${bookingCard?.kind === "gift" ? bookingCard.priceAzn : amount}`}
                    className="pill-book-btn"
                    onClick={handleGiftBookingProceed}
                  >
                    {renderActionFx("gift-book")}
                    <span style={{ position: "relative", zIndex: 1 }}>
                      {t.bookBtn} →
                    </span>
                  </Link>
                </div>
              </div>

              <p className="inline-edit-sentence">{t.inlineEditHint}</p>

              <div className="bottom-booking-status">
                <span>{t.bookingSelectionLabel}:</span>
                {bookingCard ? (
                  <>
                    <strong>
                      {bookingCard.title} · {bookingCard.priceAzn} {t.currencyLabel}
                    </strong>
                    <button
                      type="button"
                      className="mini-clear-btn"
                      onClick={handleRemoveBookingCard}
                    >
                      ✕ {t.removeFromBooking}
                    </button>
                  </>
                ) : (
                  <span>{t.noBookingSelection}</span>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {widgetPos && (
        <button
          ref={widgetRef}
          type="button"
          className={`floating-review-btn ${isWidgetDragging ? "dragging" : ""}`}
          style={{ left: `${widgetPos.x}px`, top: `${widgetPos.y}px` }}
          onPointerDown={handleWidgetPointerDown}
          onPointerMove={handleWidgetPointerMove}
          onPointerUp={handleWidgetPointerUp}
          onPointerCancel={handleWidgetPointerUp}
          aria-label={t.feedbackTitle}
        >
          <span>{t.feedbackBtnLabel}</span>
        </button>
      )}

      {feedbackOpen && (
        <div className="feedback-modal-backdrop" onClick={() => setFeedbackOpen(false)}>
          <div className="feedback-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="close-modal-btn"
              onClick={() => setFeedbackOpen(false)}
              aria-label={t.closeAriaLabel}
            >
              ✕
            </button>

            <h2 className="feedback-title">{t.feedbackTitle}</h2>
            <p className="feedback-desc">{t.feedbackDesc}</p>

            <form className="feedback-form" onSubmit={handleFeedbackSubmit}>
              <div className="field-col">
                <label className="field-lbl">{t.namePlaceholder}</label>
                <input
                  type="text"
                  className="field-ctrl"
                  placeholder={t.namePlaceholder}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>

              <div className="field-col">
                <div className="branch-label-row">
                  <label className="field-lbl">{t.branchLabel}</label>
                  <span className="active-branch-pill">✦ {selectedBranchObj.label[lang]}</span>
                </div>
                <div className="branch-selector-grid">
                  {BRANCH_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`branch-choice-btn ${selectedBranchId === b.id ? "active" : ""}`}
                      onClick={() => setSelectedBranchId(b.id)}
                    >
                      {b.label[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-col">
                <label className="field-lbl">{t.ratingLabel}</label>
                <div className="stars-group">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`star-chip ${rating >= num ? "active" : ""}`}
                      onClick={() => setRating(num)}
                    >
                      {num} ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-col">
                <textarea
                  className="field-area"
                  placeholder={t.messagePlaceholder}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  required
                />
              </div>

              {submittedNote && <div className="sent-note">{t.sentMessage}</div>}

              <button type="submit" className="send-btn">
                {t.sendBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="minimal-footer">
        <div>{t.footerText}</div>
        <div className="footer-links">
          <a href="https://www.instagram.com" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a href="https://www.facebook.com" target="_blank" rel="noopener noreferrer">
            Facebook
          </a>
          <a href="https://wa.me/994504102201" target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </div>
      </footer>
    </div>
  );
}