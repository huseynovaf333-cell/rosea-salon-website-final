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
  usePaletteColor?: boolean;
  colorId?: string;
  colorName?: string;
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
  tierLabel: string;
  name: string;
  durationLabel: Record<Lang, string>;
  tagline: Record<Lang, string>;
  priceAzn: number;
  priceLabel: string;
  benefitBadge: string;
  perks: Record<Lang, string[]>;
  surfaceBg: string;
  cardBorder: string;
  glowShadow: string;
  textColor: string;
  chipTone: string;
  pillBg: string;
  pillColor: string;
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
  | "emerald-fern";

interface GiftCardDesign {
  id: string;
  title: Record<Lang, string>;
  styleKind: DelicateStyleKind;
  baseBg: string;
  cardText: string;
  accentTint: string;
  swatchBg: string;
}

interface ColorPreset {
  id: string;
  name: Record<Lang, string>;
  bg: string;
  accent: string;
  text: string;
}

interface ClickBurst {
  id: number;
  x: number;
  y: number;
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
  {
    id: "port-baku",
    ownerBranch: "Port Baku",
    label: {
      az: "Rosēa Port Baku",
      ru: "Rosēa Port Baku",
      en: "Rosēa Port Baku",
      tr: "Rosēa Port Baku",
    },
  },
  {
    id: "narimanov",
    ownerBranch: "Nərimanov",
    label: {
      az: "Rosēa Nərimanov",
      ru: "Rosēa Нариманов",
      en: "Rosēa Narimanov",
      tr: "Rosēa Nerimanov",
    },
  },
  {
    id: "ganjlik",
    ownerBranch: "Gənclik",
    label: {
      az: "Rosēa Gənclik",
      ru: "Rosēa Гянджлик",
      en: "Rosēa Ganjlik",
      tr: "Rosēa Gençlik",
    },
  },
];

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
          title: `Yeni müştəri rəyi (${record.sourceLabel})`,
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

    window.dispatchEvent(
      new CustomEvent("rosea:new-review", { detail: record })
    );
  } catch {
    // ignore storage errors
  }
}

function writeBookingCardSelection(selection: BookingCardSelection | null) {
  try {
    if (selection) {
      window.localStorage.setItem(
        BOOKING_CARD_STORAGE_KEY,
        JSON.stringify(selection)
      );
    } else {
      window.localStorage.removeItem(BOOKING_CARD_STORAGE_KEY);
    }
    window.dispatchEvent(
      new CustomEvent("rosea:booking-card-change", { detail: selection })
    );
  } catch {
    // ignore storage errors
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
    tierLabel: "SILVER VIP",
    name: "Rosēa Silver",
    durationLabel: { az: "3 ay", ru: "3 мес.", en: "3 mos", tr: "3 ay" },
    tagline: {
      az: "Gümüş çaları və zərif başlanğıc",
      ru: "Серебро и нежный старт",
      en: "Silver luster & refined start",
      tr: "Gümüş ışıltısı ve zarif başlangıç",
    },
    priceAzn: 300,
    priceLabel: "300 AZN",
    benefitBadge: "10% Bonus",
    perks: {
      az: [
        "3 ay aktiv status · Bütün filiallarda keçərli",
        "10% bonus balansı + həftəiçi öncəlikli rezerv",
      ],
      ru: [
        "3 мес. статуса · Во всех филиалах",
        "10% бонус + приоритет в будни",
      ],
      en: [
        "3 months active · Valid across all branches",
        "10% bonus credit + priority weekday slots",
      ],
      tr: [
        "3 ay aktif · Tüm şubelerde geçerli",
        "%10 bonus bakiye + hafta içi öncelik",
      ],
    },
    surfaceBg:
      "linear-gradient(135deg, #64717d 0%, #aeb9c4 38%, #eef3f7 68%, #778592 100%)",
    cardBorder: "#c6a467",
    glowShadow: "0 18px 34px rgba(55, 68, 80, 0.36)",
    textColor: "#0f1e26",
    chipTone: "linear-gradient(135deg, #ebd098, #c6a467, #9e7c40)",
    pillBg: "rgba(249, 247, 242, 0.94)",
    pillColor: "#0f1e26",
  },
  {
    id: "gold",
    tierLabel: "GOLD VIP",
    name: "Rosēa Gold",
    durationLabel: { az: "6 ay", ru: "6 мес.", en: "6 mos", tr: "6 ay" },
    tagline: {
      az: "Doygun qızıl tonu və xüsusi baxım",
      ru: "Насыщенное золото и особый уход",
      en: "Rich royal gold & signature care",
      tr: "Doygun altın tonu ve özel bakım",
    },
    priceAzn: 550,
    priceLabel: "550 AZN",
    benefitBadge: "18% Bonus",
    perks: {
      az: [
        "6 ay aktiv status · 18% bonus balansı",
        "1 pulsuz baxım seansı + həftəsonu öncəliyi",
      ],
      ru: [
        "6 мес. статуса · 18% бонус",
        "1 бесплатный уход + приоритет в выходные",
      ],
      en: [
        "6 months active · 18% bonus credit",
        "1 complimentary care + weekend priority",
      ],
      tr: [
        "6 ay aktif · %18 bonus bakiye",
        "1 ücretsiz bakım + hafta sonu önceliği",
      ],
    },
    surfaceBg:
      "linear-gradient(135deg, #9f7c3c 0%, #c6a467 38%, #e6ca94 70%, #8c6b30 100%)",
    cardBorder: "#e6ca94",
    glowShadow: "0 18px 36px rgba(140, 107, 48, 0.42)",
    textColor: "#183a32",
    chipTone: "linear-gradient(135deg, #fff2d4, #c6a467, #98763a)",
    pillBg: "rgba(249, 247, 242, 0.94)",
    pillColor: "#183a32",
  },
  {
    id: "diamond",
    tierLabel: "DIAMOND VIP",
    name: "Rosēa Diamond",
    durationLabel: { az: "12 ay", ru: "12 мес.", en: "12 mos", tr: "12 ay" },
    tagline: {
      az: "Brilyant parıltısı və tam VIP təcrübə",
      ru: "Бриллиант и полный VIP-сервис",
      en: "Diamond brilliance & full VIP status",
      tr: "Pırlanta ışıltısı ve tam VIP ayrıcalık",
    },
    priceAzn: 850,
    priceLabel: "850 AZN",
    benefitBadge: "25% Bonus",
    perks: {
      az: [
        "12 ay aktiv status · 25% bonus balansı",
        "2 hədiyyə kartı + şəxsi konsyerj & paralel qəbul",
      ],
      ru: [
        "12 мес. статуса · 25% бонус",
        "2 подарочные карты + консьерж и VIP-приём",
      ],
      en: [
        "12 months active · 25% bonus credit",
        "2 gift cards + personal concierge & dual booking",
      ],
      tr: [
        "12 ay aktif · %25 bonus bakiye",
        "2 hediye kartı + özel konsiyerj & ikili randevu",
      ],
    },
    surfaceBg:
      "linear-gradient(125deg, #7c9bb5 0%, #c4d9ea 35%, #f4f9fd 64%, #6e8fa9 100%)",
    cardBorder: "#c6a467",
    glowShadow: "0 20px 38px rgba(66, 98, 124, 0.36)",
    textColor: "#0e2230",
    chipTone: "linear-gradient(135deg, #ebd098, #c6a467, #9e7c40)",
    pillBg: "rgba(249, 247, 242, 0.94)",
    pillColor: "#0e2230",
  },
];

const GIFT_DESIGNS: GiftCardDesign[] = [
  {
    id: "lavender-sprigs",
    title: { az: "Lavanda Budları", ru: "Ветки лаванды", en: "Lavender Sprigs", tr: "Lavanta Dalları" },
    styleKind: "lavender-sprigs",
    baseBg:
      "linear-gradient(135deg, #5d468c 0%, #8e73c4 42%, #cbb8f0 74%, #4f397a 100%)",
    cardText: "#fff9ff",
    accentTint: "#ffe59e",
    swatchBg: "linear-gradient(135deg, #5d468c 0%, #9b7fd4 55%, #cbb8f0 100%)",
  },
  {
    id: "pearl-rings",
    title: { az: "Mirvari Həlqələr", ru: "Жемчужные круги", en: "Pearl Rings", tr: "İnci Halkalar" },
    styleKind: "pearl-rings",
    baseBg:
      "linear-gradient(135deg, #9c7a44 0%, #cfa968 38%, #f7e6c4 68%, #876634 100%)",
    cardText: "#1c1308",
    accentTint: "#fff6dc",
    swatchBg: "linear-gradient(135deg, #9c7a44 0%, #d8b26e 55%, #f7e6c4 100%)",
  },
  {
    id: "marble-veins",
    title: { az: "Mərmər Damarlı", ru: "Мрамор", en: "Marble Veins", tr: "Mermer Damarlı" },
    styleKind: "marble-veins",
    baseBg:
      "linear-gradient(135deg, #27473f 0%, #467367 42%, #a8c7be 75%, #1d3630 100%)",
    cardText: "#f7fbf9",
    accentTint: "#ebd098",
    swatchBg: "linear-gradient(135deg, #27473f 0%, #4e7d70 55%, #a8c7be 100%)",
  },
  {
    id: "rose-stem",
    title: { az: "Zərif Gül Budu", ru: "Нежная роза", en: "Delicate Rose", tr: "Zarif Gül Dalı" },
    styleKind: "rose-stem",
    baseBg:
      "linear-gradient(135deg, #9c3457 0%, #d6688b 42%, #f9c2d3 74%, #822746 100%)",
    cardText: "#fff7fa",
    accentTint: "#ffe7a3",
    swatchBg: "linear-gradient(135deg, #9c3457 0%, #dc6f92 55%, #f9c2d3 100%)",
  },
  {
    id: "dew-drops",
    title: { az: "Səhər Şehi", ru: "Утренняя роса", en: "Morning Dew", tr: "Sabah Çiyi" },
    styleKind: "dew-drops",
    baseBg:
      "linear-gradient(135deg, #2c6e8a 0%, #5ea3c2 42%, #bce5f5 74%, #21576e 100%)",
    cardText: "#f4fbff",
    accentTint: "#fff0ba",
    swatchBg: "linear-gradient(135deg, #2c6e8a 0%, #64a9c8 55%, #bce5f5 100%)",
  },
  {
    id: "soft-linen",
    title: { az: "Zərif Kətan", ru: "Нежный лён", en: "Soft Linen", tr: "Zarif Keten" },
    styleKind: "soft-linen",
    baseBg:
      "linear-gradient(135deg, #8b683c 0%, #c29963 42%, #ebd1aa 74%, #73542e 100%)",
    cardText: "#fffaf0",
    accentTint: "#ffe8a8",
    swatchBg: "linear-gradient(135deg, #8b683c 0%, #c69d67 55%, #ebd1aa 100%)",
  },
  {
    id: "silk-ribbon",
    title: { az: "İpək Dalğa", ru: "Шёлковый поток", en: "Silk Ribbon", tr: "İpek Dalga" },
    styleKind: "silk-ribbon",
    baseBg:
      "linear-gradient(135deg, #a6592e 0%, #dc8b56 42%, #fad0b0 74%, #874520 100%)",
    cardText: "#fff8f2",
    accentTint: "#fff0b8",
    swatchBg: "linear-gradient(135deg, #a6592e 0%, #e08f5a 55%, #fad0b0 100%)",
  },
  {
    id: "watercolor-wash",
    title: { az: "Akvarel Buludu", ru: "Акварель", en: "Watercolor Wash", tr: "Suluboya İz" },
    styleKind: "watercolor-wash",
    baseBg:
      "linear-gradient(135deg, #743c8c 0%, #ad6ec7 42%, #e6bcf7 74%, #5c2c70 100%)",
    cardText: "#fcf6ff",
    accentTint: "#ffe69e",
    swatchBg: "linear-gradient(135deg, #743c8c 0%, #b273cc 55%, #e6bcf7 100%)",
  },
  {
    id: "gilded-leaf",
    title: { az: "İncə Yarpaq", ru: "Тонкий лист", en: "Delicate Leaf", tr: "İnce Yaprak" },
    styleKind: "gilded-leaf",
    baseBg:
      "linear-gradient(135deg, #9c7928 0%, #d4ad4a 40%, #f7e19c 72%, #7d5f1c 100%)",
    cardText: "#1c1506",
    accentTint: "#fff8de",
    swatchBg: "linear-gradient(135deg, #9c7928 0%, #d8b24f 55%, #f7e19c 100%)",
  },
  {
    id: "sun-halo",
    title: { az: "Günəş Haləsi", ru: "Солнечный ореол", en: "Sun Halo", tr: "Güneş Halesi" },
    styleKind: "sun-halo",
    baseBg:
      "linear-gradient(135deg, #b56b1b 0%, #e69d3c 42%, #fce09c 74%, #915412 100%)",
    cardText: "#1f1304",
    accentTint: "#fff9e3",
    swatchBg: "linear-gradient(135deg, #b56b1b 0%, #e8a142 55%, #fce09c 100%)",
  },
  {
    id: "sea-pebbles",
    title: { az: "Dəniz Çınqılı", ru: "Морская галька", en: "Sea Pebbles", tr: "Deniz Çakılı" },
    styleKind: "sea-pebbles",
    baseBg:
      "linear-gradient(135deg, #1f6e68 0%, #47a39b 42%, #a8ded9 74%, #16544f 100%)",
    cardText: "#f2fcfa",
    accentTint: "#ffeaa8",
    swatchBg: "linear-gradient(135deg, #1f6e68 0%, #4ba8a0 55%, #a8ded9 100%)",
  },
  {
    id: "tea-steam",
    title: { az: "Bitki Dəmləməsi", ru: "Травяной пар", en: "Herbal Steam", tr: "Bitki Buharı" },
    styleKind: "tea-steam",
    baseBg:
      "linear-gradient(135deg, #3c6e3b 0%, #6ba368 42%, #bddbb9 74%, #2c542b 100%)",
    cardText: "#f5fcf4",
    accentTint: "#ffeaa8",
    swatchBg: "linear-gradient(135deg, #3c6e3b 0%, #70a86d 55%, #bddbb9 100%)",
  },
  {
    id: "star-dust",
    title: { az: "Zərif Ulduz Tozu", ru: "Звёздная пыль", en: "Star Dust", tr: "Yıldız Tozu" },
    styleKind: "star-dust",
    baseBg:
      "linear-gradient(135deg, #35478c 0%, #647ac9 42%, #bac7f5 74%, #253369 100%)",
    cardText: "#f5f7ff",
    accentTint: "#ffe9a3",
    swatchBg: "linear-gradient(135deg, #35478c 0%, #697fce 55%, #bac7f5 100%)",
  },
  {
    id: "champagne-bubbles",
    title: { az: "Şampan İnciləri", ru: "Пузырьки шампань", en: "Champagne Pearls", tr: "Şampanya İncileri" },
    styleKind: "champagne-bubbles",
    baseBg:
      "linear-gradient(135deg, #a67c37 0%, #dbb05e 40%, #fae6b4 72%, #856127 100%)",
    cardText: "#1c1306",
    accentTint: "#fff8e0",
    swatchBg: "linear-gradient(135deg, #a67c37 0%, #dfb563 55%, #fae6b4 100%)",
  },
  {
    id: "emerald-fern",
    title: { az: "Zümrüd Yarpaq", ru: "Изумрудный лист", en: "Emerald Fern", tr: "Zümrüt Yaprak" },
    styleKind: "emerald-fern",
    baseBg:
      "linear-gradient(135deg, #1b5c42 0%, #3b916e 42%, #9fd4be 74%, #12422f 100%)",
    cardText: "#f2fbf7",
    accentTint: "#ffeaa8",
    swatchBg: "linear-gradient(135deg, #1b5c42 0%, #409673 55%, #9fd4be 100%)",
  },
];

const COLOR_PALETTE: ColorPreset[] = [
  {
    id: "mint",
    name: { az: "Nanə", ru: "Мята", en: "Mint", tr: "Nane" },
    bg: "linear-gradient(135deg, #1e6b58 0%, #46a38c 45%, #a8dfd1 80%)",
    accent: "#ffe9a3",
    text: "#f3fcf9",
  },
  {
    id: "rose",
    name: { az: "Çəhrayı", ru: "Розовый", en: "Rose", tr: "Gül" },
    bg: "linear-gradient(135deg, #9e3358 0%, #d9668d 45%, #fabed2 80%)",
    accent: "#ffe8a3",
    text: "#fff7fa",
  },
  {
    id: "lavender",
    name: { az: "Lavanda", ru: "Лаванда", en: "Lavender", tr: "Lavanta" },
    bg: "linear-gradient(135deg, #5d458f 0%, #9275c9 45%, #cbb8f2 80%)",
    accent: "#ffe8a3",
    text: "#faf7ff",
  },
  {
    id: "sky",
    name: { az: "Səma", ru: "Небо", en: "Sky", tr: "Gökyüzü" },
    bg: "linear-gradient(135deg, #29688c 0%, #5ca1c7 45%, #b8e2f7 80%)",
    accent: "#ffeca8",
    text: "#f4fbff",
  },
  {
    id: "peach",
    name: { az: "Şaftalı", ru: "Персик", en: "Peach", tr: "Şeftali" },
    bg: "linear-gradient(135deg, #ad5928 0%, #e38c54 45%, #fbcba9 80%)",
    accent: "#ffeca8",
    text: "#fff8f2",
  },
];

const AMOUNTS = [50, 100, 150, 250, 400];

const BG_FOUR_POINT_STARS = [
  { top: "12%", left: "2.2%", size: 26, delay: "0s" },
  { top: "24%", left: "96.2%", size: 28, delay: "1.1s" },
  { top: "44%", left: "1.6%", size: 22, delay: "2.2s" },
  { top: "62%", left: "96.8%", size: 24, delay: "0.6s" },
  { top: "78%", left: "2.6%", size: 26, delay: "1.7s" },
  { top: "88%", left: "95.2%", size: 24, delay: "2.7s" },
];

const BG_SPARKLE_DOTS = [
  { top: "16%", left: "8%", size: 8, delay: "0.4s" },
  { top: "30%", left: "91%", size: 9, delay: "1.5s" },
  { top: "52%", left: "4.5%", size: 8, delay: "2.4s" },
  { top: "72%", left: "92.5%", size: 8, delay: "0.9s" },
  { top: "85%", left: "7.5%", size: 8, delay: "1.9s" },
];

const SPARKLE_BURST_POINTS = [
  { top: "18%", left: "20%", size: "1.3rem", delay: "0s" },
  { top: "24%", left: "76%", size: "1.5rem", delay: "0.06s" },
  { top: "48%", left: "52%", size: "1.6rem", delay: "0.12s" },
  { top: "68%", left: "26%", size: "1.35rem", delay: "0.18s" },
  { top: "74%", left: "80%", size: "1.45rem", delay: "0.1s" },
  { top: "36%", left: "40%", size: "1.1rem", delay: "0.15s" },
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
    studioTitle: string;
    designSelectLabel: string;
    toneSelectLabel: string;
    defaultDesignTone: string;
    amountLabel: string;
    toLabel: string;
    msgLabel: string;
    effectBtn: string;
    effectActiveBtn: string;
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
    title: "VIP Kartlar & Hədiyyə Kartları",
    subtitle:
      "Silver (3 ay), Gold (6 ay) və Diamond (12 ay) VIP kartları və 15 zərif hədiyyə kartı dizaynı.",
    tabVip: "VIP Kartlar (3 Seçim)",
    tabGift: "Hədiyyə Kartı (15 Dizayn)",
    choose: "Kartı Seç",
    picked: "Seçildi",
    cancelSelection: "Seçimi Ləğv Et",
    bookingSelectionLabel: "Rezervasiyada seçilmiş kart",
    noBookingSelection: "Rezervasiyada hələ kart seçilməyib",
    removeFromBooking: "Rezervasiyadan Sil",
    studioTitle: "Hədiyyə Kartını Tənzimlə",
    designSelectLabel: "Kart Dizaynı",
    toneSelectLabel: "Rəng Tonu",
    defaultDesignTone: "Əsas ton",
    amountLabel: "Məbləğ",
    toLabel: "Kimə",
    msgLabel: "Mesaj",
    effectBtn: "✦ Parıltı Efekti",
    effectActiveBtn: "✦ Parıltı Yanır!",
    bookBtn: "Rezervasiyaya Keç",
    feedbackBtnLabel: "+ Rəy",
    feedbackTitle: "Salamlar & Rəyiniz",
    feedbackDesc:
      "VIP kartlar, hədiyyə kartları və filiallarımız haqqında fikrinizi paylaşın.",
    namePlaceholder: "Adınız və Soyadınız",
    branchLabel: "Filial seçin",
    ratingLabel: "Qiymət",
    messagePlaceholder: "Rəyinizi yazın...",
    sendBtn: "Göndər",
    sentMessage:
      "Təşəkkür edirik! Rəyiniz qeydə alındı və sahibkar panelinə göndərildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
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
    title: "VIP-карты и подарочные карты",
    subtitle:
      "VIP-карты Silver (3 мес.), Gold (6 мес.) и Diamond (12 мес.) и 15 нежных дизайнов карт.",
    tabVip: "VIP-карты (3 карты)",
    tabGift: "Подарочная карта (15 дизайнов)",
    choose: "Выбрать карту",
    picked: "Выбрано",
    cancelSelection: "Отменить выбор",
    bookingSelectionLabel: "Карта в бронировании",
    noBookingSelection: "Карта ещё не выбрана для бронирования",
    removeFromBooking: "Удалить из брони",
    studioTitle: "Настройка подарочной карты",
    designSelectLabel: "Дизайн карты",
    toneSelectLabel: "Оттенок",
    defaultDesignTone: "Основной",
    amountLabel: "Сумма",
    toLabel: "Кому",
    msgLabel: "Сообщение",
    effectBtn: "✦ Эффект сияния",
    effectActiveBtn: "✦ Сияние включено!",
    bookBtn: "Перейти к оформлению",
    feedbackBtnLabel: "+ Отзыв",
    feedbackTitle: "Ваш Отзыв",
    feedbackDesc: "Оставьте короткий отзыв о картах и филиалах.",
    namePlaceholder: "Ваше имя и фамилия",
    branchLabel: "Выберите филиал",
    ratingLabel: "Оценка",
    messagePlaceholder: "Напишите ваш отзыв...",
    sendBtn: "Отправить",
    sentMessage: "Спасибо! Ваш отзыв сохранён и передан владельцу.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  en: {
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
    title: "VIP Cards & Gift Cards",
    subtitle:
      "Silver (3 mos), Gold (6 mos), and Diamond (12 mos) VIP passes plus 15 delicate gift card designs.",
    tabVip: "VIP Cards (3 Choices)",
    tabGift: "Gift Card (15 Designs)",
    choose: "Choose Card",
    picked: "Selected",
    cancelSelection: "Cancel Selection",
    bookingSelectionLabel: "Selected in booking",
    noBookingSelection: "No card selected for booking yet",
    removeFromBooking: "Remove from Booking",
    studioTitle: "Refine Your Gift Card",
    designSelectLabel: "Card Design",
    toneSelectLabel: "Color Tone",
    defaultDesignTone: "Default",
    amountLabel: "Amount",
    toLabel: "Recipient",
    msgLabel: "Message",
    effectBtn: "✦ Sparkle Effect",
    effectActiveBtn: "✦ Sparkle Active!",
    bookBtn: "Continue to Booking",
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
    title: "VIP Kartlar & Hediye Kartları",
    subtitle:
      "Silver (3 ay), Gold (6 ay) ve Diamond (12 ay) VIP kartları ve 15 zarif hediye kartı tasarımı.",
    tabVip: "VIP Kartlar (3 Seçenek)",
    tabGift: "Hediye Kartı (15 Tasarım)",
    choose: "Kartı Seç",
    picked: "Seçildi",
    cancelSelection: "Seçimi İptal Et",
    bookingSelectionLabel: "Rezervasyondaki kart",
    noBookingSelection: "Rezervasyon için henüz kart seçilmedi",
    removeFromBooking: "Rezervasyondan Sil",
    studioTitle: "Hediye Kartını Düzenle",
    designSelectLabel: "Kart Tasarımı",
    toneSelectLabel: "Renk Tonu",
    defaultDesignTone: "Varsayılan",
    amountLabel: "Tutar",
    toLabel: "Alıcı",
    msgLabel: "Mesaj",
    effectBtn: "✦ Işıltı Efekti",
    effectActiveBtn: "✦ Işıltı Aktif!",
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
  const filigreeFrame = (
    <g fill="none" stroke={accent}>
      <rect x="14" y="14" width="572" height="342" rx="16" strokeWidth="1.2" opacity="0.34" />
      <path d="M14 48 V 14 H 48" strokeWidth="2.2" opacity="0.65" />
      <path d="M552 14 H 586 V 48" strokeWidth="2.2" opacity="0.65" />
      <path d="M14 322 V 356 H 48" strokeWidth="2.2" opacity="0.65" />
      <path d="M552 356 H 586 V 322" strokeWidth="2.2" opacity="0.65" />
      <circle cx="48" cy="14" r="2.5" fill={accent} opacity="0.7" />
      <circle cx="552" cy="14" r="2.5" fill={accent} opacity="0.7" />
      <circle cx="48" cy="356" r="2.5" fill={accent} opacity="0.7" />
      <circle cx="552" cy="356" r="2.5" fill={accent} opacity="0.7" />
    </g>
  );

  switch (styleKind) {
    case "lavender-sprigs":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <circle cx="485" cy="195" r="118" fill={accent} opacity="0.1" />
          <path d="M430 345 C 455 255, 475 180, 495 95" stroke={accent} strokeWidth="2.5" fill="none" opacity="0.78" />
          <path d="M395 330 C 425 265, 445 215, 465 155" stroke={accent} strokeWidth="1.8" fill="none" opacity="0.55" />
          {[110, 140, 170, 200, 230, 260].map((y, idx) => (
            <React.Fragment key={idx}>
              <ellipse
                cx={492 - (y - 95) * 0.14 - 12}
                cy={y}
                rx="13"
                ry="6"
                transform={`rotate(-28 ${492 - (y - 95) * 0.14 - 12} ${y})`}
                fill={accent}
                opacity="0.76"
              />
              <ellipse
                cx={492 - (y - 95) * 0.14 + 12}
                cy={y + 4}
                rx="13"
                ry="6"
                transform={`rotate(28 ${492 - (y - 95) * 0.14 + 12} ${y + 4})`}
                fill={accent}
                opacity="0.58"
              />
              <circle cx={492 - (y - 95) * 0.14} cy={y - 6} r="2.3" fill="#ffffff" opacity="0.65" />
            </React.Fragment>
          ))}
        </svg>
      );

    case "pearl-rings":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <circle cx="475" cy="185" r="38" fill="none" stroke={accent} strokeWidth="2.6" opacity="0.82" />
          <circle cx="475" cy="185" r="64" fill="none" stroke={accent} strokeWidth="1.8" strokeDasharray="7 5" opacity="0.66" />
          <circle cx="475" cy="185" r="92" fill="none" stroke={accent} strokeWidth="2.2" opacity="0.52" />
          <circle cx="475" cy="185" r="118" fill="none" stroke={accent} strokeWidth="1.3" opacity="0.35" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
            const rad = (deg * Math.PI) / 180;
            const px = 475 + Math.cos(rad) * 92;
            const py = 185 + Math.sin(rad) * 92;
            return <circle key={i} cx={px} cy={py} r="4.5" fill={accent} opacity="0.85" />;
          })}
        </svg>
      );

    case "marble-veins":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M-20 70 C 110 20, 210 160, 355 85 C 455 30, 525 130, 620 65" stroke={accent} strokeWidth="2.8" fill="none" opacity="0.68" />
          <path d="M-10 115 C 135 65, 235 205, 380 125 C 470 75, 535 165, 620 115" stroke={accent} strokeWidth="1.4" fill="none" opacity="0.45" />
          <path d="M35 305 C 175 215, 295 325, 445 210 C 515 155, 560 205, 620 170" stroke={accent} strokeWidth="3.4" fill="none" opacity="0.55" />
          <path d="M210 0 C 255 115, 175 235, 280 370" stroke={accent} strokeWidth="1.8" fill="none" opacity="0.48" />
          <polygon points="485,82 490,94 502,99 490,104 485,116 480,104 468,99 480,94" fill={accent} opacity="0.72" />
        </svg>
      );

    case "rose-stem":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M430 345 Q 465 235 505 132" stroke={accent} strokeWidth="2.6" fill="none" opacity="0.78" />
          <path d="M462 248 Q 425 225 405 235" stroke={accent} strokeWidth="1.8" fill="none" opacity="0.6" />
          <ellipse cx="458" cy="242" rx="18" ry="8" transform="rotate(-34 458 242)" fill={accent} opacity="0.68" />
          <ellipse cx="484" cy="192" rx="16" ry="7" transform="rotate(28 484 192)" fill={accent} opacity="0.58" />
          <circle cx="505" cy="126" r="32" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.65" />
          <circle cx="505" cy="126" r="23" fill={accent} opacity="0.42" />
          <circle cx="505" cy="126" r="13" fill={accent} opacity="0.75" />
          <path d="M490 112 Q 505 98 520 112 Q 515 130 505 134 Q 495 130 490 112 Z" fill="none" stroke={accent} strokeWidth="1.6" opacity="0.78" />
        </svg>
      );

    case "dew-drops":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M365 95 Q 480 140 555 285" stroke={accent} strokeWidth="1.4" strokeDasharray="4 6" fill="none" opacity="0.48" />
          {[
            { x: 410, y: 105, r: 10 },
            { x: 482, y: 155, r: 16 },
            { x: 442, y: 225, r: 8.5 },
            { x: 518, y: 245, r: 13 },
            { x: 385, y: 185, r: 6.5 },
            { x: 495, y: 98, r: 7.5 },
            { x: 542, y: 175, r: 9 },
          ].map((d, i) => (
            <g key={i}>
              <circle cx={d.x} cy={d.y} r={d.r} fill={accent} opacity="0.65" />
              <circle cx={d.x} cy={d.y} r={d.r + 4} fill="none" stroke={accent} strokeWidth="1" opacity="0.38" />
              <circle cx={d.x - d.r * 0.3} cy={d.y - d.r * 0.3} r={d.r * 0.32} fill="#ffffff" opacity="0.72" />
            </g>
          ))}
        </svg>
      );

    case "soft-linen":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          {Array.from({ length: 18 }).map((_, i) => (
            <line key={`x-${i}`} x1={0} y1={i * 22} x2={600} y2={i * 22} stroke={accent} strokeWidth="1" opacity="0.26" />
          ))}
          {Array.from({ length: 18 }).map((_, j) => (
            <line key={`y-${j}`} x1={j * 36} y1={0} x2={j * 36} y2={370} stroke={accent} strokeWidth="1" opacity="0.22" />
          ))}
          <rect x="395" y="95" width="155" height="180" rx="14" fill="none" stroke={accent} strokeWidth="1.6" opacity="0.52" />
          <path d="M395 140 L 440 95 M505 275 L 550 230" stroke={accent} strokeWidth="1.8" opacity="0.6" />
          <circle cx="472" cy="185" r="28" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.55" />
        </svg>
      );

    case "silk-ribbon":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M270 370 C 365 250, 440 165, 600 58" stroke={accent} strokeWidth="16" strokeLinecap="round" fill="none" opacity="0.34" />
          <path d="M305 370 C 395 260, 465 180, 600 88" stroke={accent} strokeWidth="7" strokeLinecap="round" fill="none" opacity="0.72" />
          <path d="M340 370 C 425 275, 490 198, 600 122" stroke={accent} strokeWidth="2.4" strokeDasharray="8 6" strokeLinecap="round" fill="none" opacity="0.62" />
          <path d="M475 145 C 505 120, 525 145, 495 170 C 470 190, 450 165, 475 145 Z" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.65" />
        </svg>
      );

    case "watercolor-wash":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <ellipse cx="445" cy="155" rx="108" ry="68" transform="rotate(-16 445 155)" fill={accent} opacity="0.34" />
          <ellipse cx="505" cy="225" rx="86" ry="54" transform="rotate(18 505 225)" fill={accent} opacity="0.46" />
          <ellipse cx="470" cy="190" rx="64" ry="38" transform="rotate(-6 470 190)" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.68" />
          <circle cx="410" cy="115" r="5" fill={accent} opacity="0.7" />
          <circle cx="545" cy="140" r="7" fill={accent} opacity="0.58" />
        </svg>
      );

    case "gilded-leaf":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M405 320 Q 475 205 548 92" stroke={accent} strokeWidth="2.6" fill="none" opacity="0.8" />
          <ellipse cx="445" cy="250" rx="24" ry="9.5" transform="rotate(-42 445 250)" fill={accent} opacity="0.58" />
          <ellipse cx="472" cy="222" rx="22" ry="8.5" transform="rotate(-15 472 222)" fill={accent} opacity="0.68" />
          <ellipse cx="482" cy="190" rx="22" ry="9" transform="rotate(-40 482 190)" fill={accent} opacity="0.62" />
          <ellipse cx="508" cy="162" rx="20" ry="8" transform="rotate(-14 508 162)" fill={accent} opacity="0.55" />
          <ellipse cx="520" cy="130" rx="18" ry="7.5" transform="rotate(-36 520 130)" fill={accent} opacity="0.72" />
          <line x1="425" y1="270" x2="462" y2="235" stroke="#ffffff" strokeWidth="1" opacity="0.45" />
        </svg>
      );

    case "sun-halo":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <circle cx="482" cy="185" r="46" fill={accent} opacity="0.48" />
          <circle cx="482" cy="185" r="74" fill="none" stroke={accent} strokeWidth="2" opacity="0.7" />
          <circle cx="482" cy="185" r="102" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="5 6" opacity="0.56" />
          <circle cx="482" cy="185" r="128" fill="none" stroke={accent} strokeWidth="1.1" opacity="0.38" />
          {Array.from({ length: 12 }).map((_, idx) => {
            const ang = (idx * 30 * Math.PI) / 180;
            const x1 = 482 + Math.cos(ang) * 54;
            const y1 = 185 + Math.sin(ang) * 54;
            const x2 = 482 + Math.cos(ang) * 70;
            const y2 = 185 + Math.sin(ang) * 70;
            return <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke={accent} strokeWidth="1.8" opacity="0.72" />;
          })}
        </svg>
      );

    case "sea-pebbles":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M380 265 Q 480 225 565 275" stroke={accent} strokeWidth="1.6" fill="none" opacity="0.48" />
          <path d="M395 295 Q 490 255 560 302" stroke={accent} strokeWidth="1.3" fill="none" opacity="0.38" />
          <ellipse cx="432" cy="238" rx="30" ry="16" transform="rotate(-14 432 238)" fill={accent} opacity="0.58" />
          <ellipse cx="498" cy="256" rx="25" ry="13" transform="rotate(10 498 256)" fill={accent} opacity="0.68" />
          <ellipse cx="466" cy="284" rx="21" ry="11" transform="rotate(-6 466 284)" fill={accent} opacity="0.5" />
          <ellipse cx="526" cy="215" rx="16" ry="9" transform="rotate(-20 526 215)" fill={accent} opacity="0.46" />
        </svg>
      );

    case "tea-steam":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M432 308 C 408 250, 456 205, 432 122" stroke={accent} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.72" />
          <path d="M475 308 C 451 250, 499 205, 475 122" stroke={accent} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.62" />
          <path d="M518 308 C 494 250, 542 205, 518 122" stroke={accent} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.52" />
          <ellipse cx="475" cy="316" rx="68" ry="11" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.65" />
          <circle cx="432" cy="112" r="3.5" fill={accent} opacity="0.75" />
          <circle cx="475" cy="112" r="3.5" fill={accent} opacity="0.65" />
          <circle cx="518" cy="112" r="3.5" fill={accent} opacity="0.55" />
        </svg>
      );

    case "star-dust":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M395 275 Q 475 185 555 105" stroke={accent} strokeWidth="1.3" strokeDasharray="3 6" fill="none" opacity="0.5" />
          {[
            [410, 95, 3.2], [472, 132, 2.4], [532, 102, 2.8],
            [445, 205, 3.2], [512, 218, 2.5], [482, 282, 3],
            [390, 248, 2.2], [548, 168, 2.6], [428, 152, 2],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill={accent} opacity="0.82" />
          ))}
          <polygon points="485,155 489,165 499,169 489,173 485,183 481,173 471,169 481,165" fill={accent} opacity="0.88" />
          <polygon points="525,245 528,252 535,255 528,258 525,265 522,258 515,255 522,252" fill={accent} opacity="0.78" />
        </svg>
      );

    case "champagne-bubbles":
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M430 305 Q 465 205 495 105" stroke={accent} strokeWidth="1.3" strokeDasharray="3 5" fill="none" opacity="0.45" />
          {[
            { x: 428, y: 282, r: 5.5 },
            { x: 446, y: 232, r: 8.5 },
            { x: 432, y: 182, r: 5 },
            { x: 454, y: 128, r: 7 },
            { x: 488, y: 258, r: 7 },
            { x: 506, y: 198, r: 5.5 },
            { x: 492, y: 142, r: 9 },
            { x: 525, y: 162, r: 6 },
          ].map((b, i) => (
            <g key={i}>
              <circle cx={b.x} cy={b.y} r={b.r} fill={accent} opacity="0.68" />
              <circle cx={b.x} cy={b.y} r={b.r + 3} fill="none" stroke={accent} strokeWidth="1" opacity="0.38" />
              <circle cx={b.x - b.r * 0.28} cy={b.y - b.r * 0.28} r={b.r * 0.3} fill="#ffffff" opacity="0.72" />
            </g>
          ))}
        </svg>
      );

    case "emerald-fern":
    default:
      return (
        <svg viewBox="0 0 600 370" preserveAspectRatio="xMidYMid slice" className="art-svg" aria-hidden="true">
          {filigreeFrame}
          <path d="M405 322 Q 472 205 542 98" stroke={accent} strokeWidth="2.6" fill="none" opacity="0.8" />
          <ellipse cx="442" cy="252" rx="20" ry="7.5" transform="rotate(-44 442 252)" fill={accent} opacity="0.66" />
          <ellipse cx="470" cy="224" rx="20" ry="7.5" transform="rotate(-14 470 224)" fill={accent} opacity="0.56" />
          <ellipse cx="476" cy="194" rx="19" ry="7.5" transform="rotate(-44 476 194)" fill={accent} opacity="0.68" />
          <ellipse cx="504" cy="166" rx="19" ry="7.5" transform="rotate(-14 504 166)" fill={accent} opacity="0.56" />
          <ellipse cx="512" cy="136" rx="17" ry="7" transform="rotate(-42 512 136)" fill={accent} opacity="0.66" />
          <ellipse cx="532" cy="114" rx="15" ry="6.5" transform="rotate(-14 532 114)" fill={accent} opacity="0.56" />
        </svg>
      );
  }
}

export default function VipGiftCardsPage() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [mode, setMode] = useState<TabMode>("gift");
  const [selectedVip, setSelectedVip] = useState<string | null>("silver");
  const [vipPulseKey, setVipPulseKey] = useState<number>(0);

  const [selectedDesignId, setSelectedDesignId] =
    useState<string>("lavender-sprigs");
  const [designMenuOpen, setDesignMenuOpen] = useState<boolean>(false);
  const [usePaletteColor, setUsePaletteColor] = useState<boolean>(false);
  const [colorIdx, setColorIdx] = useState<number>(0);
  const [amount, setAmount] = useState<number>(150);
  const [recipient, setRecipient] = useState<string>("Aylin xanım");
  const [giftNote, setGiftNote] = useState<string>(
    "Sakitlik və zəriflik dolu günlər arzulayıram"
  );
  const [giftSelected, setGiftSelected] = useState<boolean>(false);
  const [bookingCard, setBookingCard] = useState<BookingCardSelection | null>(
    null
  );

  const [sparkleKey, setSparkleKey] = useState<number>(0);
  const [sparkleBurstActive, setSparkleBurstActive] = useState<boolean>(false);
  const [bursts, setBursts] = useState<ClickBurst[]>([]);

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
  const designBoxRef = useRef<HTMLDivElement>(null);
  const sparkleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    try {
      const saved = window.localStorage.getItem("rosea_lang") as Lang | null;
      if (saved && UI[saved]) setLang(saved);
    } catch {
      // ignore storage access issues
    }

    const existingBookingCard = readBookingCardSelection();
    if (existingBookingCard) {
      setBookingCard(existingBookingCard);
      if (existingBookingCard.kind === "vip") {
        setSelectedVip(existingBookingCard.id);
      } else if (existingBookingCard.kind === "gift") {
        setGiftSelected(true);
        if (existingBookingCard.designId) {
          setSelectedDesignId(existingBookingCard.designId);
        }
        if (typeof existingBookingCard.priceAzn === "number") {
          setAmount(existingBookingCard.priceAzn);
        }
        if (typeof existingBookingCard.usePaletteColor === "boolean") {
          setUsePaletteColor(existingBookingCard.usePaletteColor);
        }
        if (existingBookingCard.colorId) {
          const pIdx = COLOR_PALETTE.findIndex(
            (c) => c.id === existingBookingCard.colorId
          );
          if (pIdx >= 0) setColorIdx(pIdx);
        }
        if (existingBookingCard.recipient !== undefined) {
          setRecipient(existingBookingCard.recipient);
        }
        if (existingBookingCard.note !== undefined) {
          setGiftNote(existingBookingCard.note);
        }
      }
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
      if (!latest) {
        setGiftSelected(false);
      } else if (latest.kind === "vip") {
        setSelectedVip(latest.id);
      } else if (latest.kind === "gift") {
        setGiftSelected(true);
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
      if (sparkleTimerRef.current) clearTimeout(sparkleTimerRef.current);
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
      if (
        designBoxRef.current &&
        !designBoxRef.current.contains(e.target as Node)
      ) {
        setDesignMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const activeDesignIndex = Math.max(
    0,
    GIFT_DESIGNS.findIndex((d) => d.id === selectedDesignId)
  );
  const activeDesign = GIFT_DESIGNS[activeDesignIndex] || GIFT_DESIGNS[0];
  const activeColor = COLOR_PALETTE[colorIdx] || COLOR_PALETTE[0];

  const buildVipSelection = (vipCard: VipCardItem): BookingCardSelection => ({
    kind: "vip",
    id: vipCard.id,
    title: vipCard.name,
    priceAzn: vipCard.priceAzn,
    durationLabel: vipCard.durationLabel[lang],
    benefitBadge: vipCard.benefitBadge,
    updatedAt: new Date().toISOString(),
  });

  const buildGiftSelection = (): BookingCardSelection => ({
    kind: "gift",
    id: activeDesign.id,
    title: `${activeDesign.title[lang]} (${amount} AZN)`,
    priceAzn: amount,
    designId: activeDesign.id,
    designTitle: activeDesign.title[lang],
    usePaletteColor,
    colorId: usePaletteColor ? activeColor.id : "default",
    colorName: usePaletteColor ? activeColor.name[lang] : UI[lang].defaultDesignTone,
    recipient: recipient.trim(),
    note: giftNote.trim(),
    updatedAt: new Date().toISOString(),
  });

  const spawnBurst = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-18), { id, x, y }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 850);
  };

  const changeLang = (next: Lang) => {
    setLang(next);
    setLangOpen(false);
    try {
      window.localStorage.setItem("rosea_lang", next);
    } catch {
      // ignore storage access issues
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
        rx: (0.5 - py) * 18,
        ry: (px - 0.5) * 20,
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
    const lift = st.active
      ? "translateY(-8px) scale(1.025)"
      : "translateY(0px) scale(1)";
    return {
      transform: `perspective(1000px) ${lift} rotateX(${st.rx.toFixed(
        2
      )}deg) rotateY(${st.ry.toFixed(2)}deg)`,
      transition: st.active
        ? "transform 0.08s linear"
        : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)",
      "--gx": `${st.gx}%`,
      "--gy": `${st.gy}%`,
    } as React.CSSProperties;
  };

  const handleToggleVip = (vipCard: VipCardItem) => {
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
    setSelectedVip(vipCard.id);
    const sel = buildVipSelection(vipCard);
    setBookingCard(sel);
    writeBookingCardSelection(sel);
    router.push(`/booking?vip=${encodeURIComponent(vipCard.id)}`);
  };

  const triggerCardPulse = () => {
    setSparkleKey((k) => k + 1);
    setSparkleBurstActive(true);
    if (sparkleTimerRef.current) clearTimeout(sparkleTimerRef.current);
    sparkleTimerRef.current = setTimeout(() => {
      setSparkleBurstActive(false);
    }, 1150);
  };

  const handleToggleGiftSelect = () => {
    if (giftSelected) {
      setGiftSelected(false);
      if (bookingCard?.kind === "gift") {
        setBookingCard(null);
        writeBookingCardSelection(null);
      }
    } else {
      setGiftSelected(true);
      triggerCardPulse();
      const sel = buildGiftSelection();
      setBookingCard(sel);
      writeBookingCardSelection(sel);
    }
  };

  const handleGiftBookingProceed = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setGiftSelected(true);
    const sel = buildGiftSelection();
    setBookingCard(sel);
    writeBookingCardSelection(sel);
    router.push(
      `/booking?giftDesign=${encodeURIComponent(
        activeDesign.id
      )}&amount=${encodeURIComponent(String(amount))}`
    );
  };

  const handleRemoveBookingCard = () => {
    if (bookingCard?.kind === "gift") {
      setGiftSelected(false);
    } else if (bookingCard?.kind === "vip") {
      setSelectedVip(null);
    }
    setBookingCard(null);
    writeBookingCardSelection(null);
  };

  const selectDesignById = (id: string) => {
    setSelectedDesignId(id);
    setUsePaletteColor(false);
    setDesignMenuOpen(false);
    triggerCardPulse();
    if (giftSelected || bookingCard?.kind === "gift") {
      const nextDesign = GIFT_DESIGNS.find((d) => d.id === id) || activeDesign;
      const updated: BookingCardSelection = {
        kind: "gift",
        id: nextDesign.id,
        title: `${nextDesign.title[lang]} (${amount} AZN)`,
        priceAzn: amount,
        designId: nextDesign.id,
        designTitle: nextDesign.title[lang],
        usePaletteColor: false,
        colorId: "default",
        colorName: UI[lang].defaultDesignTone,
        recipient: recipient.trim(),
        note: giftNote.trim(),
        updatedAt: new Date().toISOString(),
      };
      setGiftSelected(true);
      setBookingCard(updated);
      writeBookingCardSelection(updated);
    }
  };

  const stepDesign = (dir: -1 | 1) => {
    const idx = GIFT_DESIGNS.findIndex((d) => d.id === selectedDesignId);
    const safeIdx = idx === -1 ? 0 : idx;
    const nextIdx = (safeIdx + dir + GIFT_DESIGNS.length) % GIFT_DESIGNS.length;
    const nextDesign = GIFT_DESIGNS[nextIdx];
    setSelectedDesignId(nextDesign.id);
    setUsePaletteColor(false);
    triggerCardPulse();
    if (giftSelected || bookingCard?.kind === "gift") {
      const updated: BookingCardSelection = {
        kind: "gift",
        id: nextDesign.id,
        title: `${nextDesign.title[lang]} (${amount} AZN)`,
        priceAzn: amount,
        designId: nextDesign.id,
        designTitle: nextDesign.title[lang],
        usePaletteColor: false,
        colorId: "default",
        colorName: UI[lang].defaultDesignTone,
        recipient: recipient.trim(),
        note: giftNote.trim(),
        updatedAt: new Date().toISOString(),
      };
      setGiftSelected(true);
      setBookingCard(updated);
      writeBookingCardSelection(updated);
    }
  };

  const syncGiftIfActive = (overrides: {
    nextAmount?: number;
    nextUsePalette?: boolean;
    nextColorIdx?: number;
    nextRecipient?: string;
    nextNote?: string;
  }) => {
    if (!giftSelected && bookingCard?.kind !== "gift") return;
    const finalAmount = overrides.nextAmount ?? amount;
    const finalUsePalette = overrides.nextUsePalette ?? usePaletteColor;
    const finalColor = COLOR_PALETTE[overrides.nextColorIdx ?? colorIdx] || activeColor;
    const finalRecipient = overrides.nextRecipient ?? recipient;
    const finalNote = overrides.nextNote ?? giftNote;

    const updated: BookingCardSelection = {
      kind: "gift",
      id: activeDesign.id,
      title: `${activeDesign.title[lang]} (${finalAmount} AZN)`,
      priceAzn: finalAmount,
      designId: activeDesign.id,
      designTitle: activeDesign.title[lang],
      usePaletteColor: finalUsePalette,
      colorId: finalUsePalette ? finalColor.id : "default",
      colorName: finalUsePalette
        ? finalColor.name[lang]
        : UI[lang].defaultDesignTone,
      recipient: finalRecipient.trim(),
      note: finalNote.trim(),
      updatedAt: new Date().toISOString(),
    };
    setGiftSelected(true);
    setBookingCard(updated);
    writeBookingCardSelection(updated);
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
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      st.moved = true;
    }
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
        window.localStorage.setItem(
          FEEDBACK_POS_STORAGE_KEY,
          JSON.stringify(widgetPos)
        );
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
      sourceLabel: "VIP & Hədiyyə Kartı",
      clientName: clientName.trim() || "Anonim Müştəri",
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

  const t = UI[lang];
  const cardBg = usePaletteColor ? activeColor.bg : activeDesign.baseBg;
  const effectiveText = usePaletteColor ? activeColor.text : activeDesign.cardText;
  const effectiveAccent = usePaletteColor
    ? activeColor.accent
    : activeDesign.accentTint;
  const activeSwatchBg = usePaletteColor
    ? activeColor.bg
    : activeDesign.swatchBg;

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
          overflow-x: hidden;
        }

        button,
        a,
        input,
        select,
        textarea {
          font-family: inherit;
        }

        button,
        a {
          cursor: pointer;
        }

        .click-burst-overlay {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 999;
        }

        .burst-ring {
          position: fixed;
          width: 22px;
          height: 22px;
          margin-left: -11px;
          margin-top: -11px;
          border-radius: 999px;
          border: 2px solid var(--gold-soft);
          box-shadow: 0 0 18px rgba(198, 164, 103, 0.72), inset 0 0 10px rgba(230, 202, 148, 0.45);
          animation: burstRingAnim 0.82s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-ring-second {
          position: fixed;
          width: 14px;
          height: 14px;
          margin-left: -7px;
          margin-top: -7px;
          border-radius: 999px;
          border: 1.5px dashed var(--gold);
          animation: burstRingSecondAnim 0.88s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-spark {
          position: fixed;
          font-size: 1.1rem;
          color: var(--gold-soft);
          text-shadow: 0 0 12px rgba(198, 164, 103, 0.75);
          transform: translate(-50%, -50%);
          animation: burstSparkAnim 0.85s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-spark.s1 { --tx: -46px; --ty: -42px; --r: -160deg; }
        .burst-spark.s2 { --tx: 48px; --ty: -38px; --r: 170deg; }
        .burst-spark.s3 { --tx: -44px; --ty: 46px; --r: -180deg; }
        .burst-spark.s4 { --tx: 46px; --ty: 46px; --r: 180deg; }
        .burst-spark.s5 { --tx: 0px; --ty: -58px; --r: 220deg; }
        .burst-spark.s6 { --tx: 0px; --ty: 56px; --r: -200deg; }
        .burst-spark.s7 { --tx: -60px; --ty: 4px; --r: -150deg; }
        .burst-spark.s8 { --tx: 60px; --ty: 6px; --r: 150deg; }

        @keyframes burstRingAnim {
          0% { transform: scale(0.25); opacity: 0.95; }
          100% { transform: scale(5.6); opacity: 0; }
        }

        @keyframes burstRingSecondAnim {
          0% { transform: scale(0.2) rotate(0deg); opacity: 0.85; }
          100% { transform: scale(4.4) rotate(120deg); opacity: 0; }
        }

        @keyframes burstSparkAnim {
          0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 0.95; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.5) rotate(var(--r)); opacity: 0; }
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

        @keyframes starPulse {
          0%,
          100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.85;
          }
          50% {
            transform: scale(1.28) rotate(35deg);
            opacity: 1;
          }
        }

        @keyframes fourPointTwinkle {
          0%,
          100% {
            transform: scale(0.78) rotate(0deg);
            opacity: 0.36;
            filter: drop-shadow(0 0 5px rgba(198, 164, 103, 0.38));
          }
          50% {
            transform: scale(1.28) rotate(60deg);
            opacity: 0.92;
            filter: drop-shadow(0 0 14px rgba(230, 202, 148, 0.75));
          }
        }

        @keyframes sparkleDotTwinkle {
          0%,
          100% {
            transform: scale(0.78) rotate(0deg);
            opacity: 0.32;
          }
          50% {
            transform: scale(1.45) rotate(65deg);
            opacity: 0.88;
          }
        }

        @keyframes auraDrift {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.48;
          }
          50% {
            transform: translate3d(38px, -28px, 0) scale(1.18);
            opacity: 0.78;
          }
        }

        @keyframes sideOrbPulse {
          0%,
          100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.28;
          }
          50% {
            transform: scale(1.16) rotate(16deg);
            opacity: 0.56;
          }
        }

        @keyframes gleam {
          0%, 58% { left: -125%; }
          100% { left: 160%; }
        }

        @keyframes flashOut {
          0% { opacity: 0.92; transform: scale(0.84); }
          100% { opacity: 0; transform: scale(1.38); }
        }

        @keyframes sparklePop {
          0% { opacity: 0; transform: scale(0.2) rotate(0deg); }
          45% { opacity: 1; transform: scale(1.45) rotate(90deg); }
          100% { opacity: 0; transform: scale(0.4) rotate(180deg); }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes selectedVipStage {
          0%, 100% {
            box-shadow:
              0 0 0 2.5px var(--gold-cream),
              0 26px 48px rgba(10, 28, 23, 0.36),
              0 0 26px rgba(198, 164, 103, 0.4);
          }
          50% {
            box-shadow:
              0 0 0 3px var(--gold-pale),
              0 30px 54px rgba(10, 28, 23, 0.44),
              0 0 36px rgba(230, 202, 148, 0.55);
          }
        }

        @keyframes selectPop {
          0% { transform: scale(0.95); }
          50% { transform: scale(1.035); }
          100% { transform: scale(1); }
        }

        @keyframes popIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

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
        }

        .brand-mark {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.35rem;
          color: var(--champagne);
          text-decoration: none;
          line-height: 1;
          white-space: nowrap;
          transition: transform 0.3s ease;
        }

        .brand-mark:hover {
          transform: scale(1.04);
        }

        .brand-mark span {
          color: var(--gold);
        }

        .atelier-pill-nav ul {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .atelier-pill-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.08rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 6px 14px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.04);
          border: 1px solid rgba(198, 164, 103, 0.26);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
          transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px);
          background: rgba(198, 164, 103, 0.16);
          border-color: var(--gold-soft);
          box-shadow: 0 6px 18px rgba(198, 164, 103, 0.24);
        }

        .atelier-pill-link:active {
          transform: translateY(0) scale(0.97);
        }

        .nav-g-warm {
          color: var(--gold-soft);
        }
        .nav-g-warm:hover {
          color: #fff2d4;
          background: rgba(198, 164, 103, 0.2);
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
            var(--gold-pale) 0%,
            var(--gold-soft) 48%,
            var(--gold) 100%
          );
          border: 1.5px solid var(--gold-cream);
          box-shadow:
            0 0 18px rgba(235, 204, 138, 0.72),
            0 4px 14px rgba(17, 42, 36, 0.35),
            inset 0 1px 1px rgba(255, 255, 255, 0.75);
          transform: translateY(-1px);
          animation: activeTabShimmer 2.8s ease-in-out infinite;
        }

        .active-sparkle-dot {
          font-size: 0.72rem;
          line-height: 1;
          color: var(--emerald);
          text-shadow: 0 0 8px rgba(255, 248, 225, 0.9);
        }

        .right-controls {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .lang-box { position: relative; }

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
          font-weight: 700;
          font-size: 0.78rem;
          letter-spacing: 0.8px;
          padding: 6px 12px;
          transition: all 0.28s ease;
        }

        .lang-trigger:hover,
        .lang-trigger.open {
          border-color: var(--gold-soft);
          color: #fff2d4;
          box-shadow: 0 0 16px rgba(198, 164, 103, 0.28);
          transform: translateY(-1px);
        }

        .lang-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 78px;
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
          animation: fadeUp 0.2s ease;
        }

        .lang-option {
          border: none;
          background: transparent;
          color: var(--champagne);
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.6px;
          padding: 6px 10px;
          border-radius: 9px;
          transition: all 0.22s ease;
        }

        .lang-option:hover {
          background: rgba(198, 164, 103, 0.16);
          color: var(--gold-soft);
        }

        .lang-option.selected {
          background: rgba(198, 164, 103, 0.24);
          color: #fff2d4;
          font-weight: 700;
        }

        .account-text-link {
          text-decoration: none;
          font-size: 0.84rem;
          font-weight: 700;
          color: var(--emerald);
          background: var(--gold-soft);
          padding: 6px 14px;
          border-radius: 999px;
          white-space: nowrap;
          box-shadow: 0 4px 14px rgba(198, 164, 103, 0.28);
          transition: all 0.3s ease;
        }

        .account-text-link:hover {
          background: var(--champagne);
          transform: translateY(-2px);
        }

        .burger-btn {
          display: none;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.5);
          border-radius: 8px;
          padding: 4px 10px;
          font-size: 1.2rem;
          color: var(--gold-soft);
        }

        .atelier-stage {
          position: relative;
          min-height: calc(100vh - 54px);
          padding: 92px 2.4% 48px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          background:
            radial-gradient(circle at 8% 18%, rgba(198, 164, 103, 0.16), transparent 44%),
            radial-gradient(circle at 92% 24%, rgba(230, 202, 148, 0.18), transparent 46%),
            radial-gradient(circle at 12% 82%, rgba(42, 105, 88, 0.52), transparent 50%),
            radial-gradient(circle at 88% 84%, rgba(198, 164, 103, 0.14), transparent 48%),
            linear-gradient(148deg, #215246 0%, var(--emerald) 48%, #102923 100%);
        }

        .bg-aura-orb {
          position: fixed;
          border-radius: 999px;
          pointer-events: none;
          z-index: 0;
          filter: blur(56px);
          animation: auraDrift 8.5s ease-in-out infinite;
        }

        .bg-aura-orb.one {
          width: 400px;
          height: 400px;
          top: 10%;
          left: -45px;
          background: radial-gradient(circle, rgba(198, 164, 103, 0.2), transparent 72%);
        }

        .bg-aura-orb.two {
          width: 420px;
          height: 420px;
          bottom: 4%;
          right: -45px;
          background: radial-gradient(circle, rgba(230, 202, 148, 0.2), transparent 72%);
          animation-delay: -4.2s;
        }

        .side-ornament-ring {
          position: fixed;
          width: 260px;
          height: 260px;
          border-radius: 999px;
          border: 1.5px dashed rgba(198, 164, 103, 0.24);
          pointer-events: none;
          z-index: 0;
          animation: sideOrbPulse 7s ease-in-out infinite;
        }

        .side-ornament-ring.left-ring {
          top: 30%;
          left: -100px;
        }

        .side-ornament-ring.right-ring {
          top: 38%;
          right: -100px;
          animation-delay: -3.5s;
        }

        .four-point-star {
          position: fixed;
          pointer-events: none;
          z-index: 0;
          animation: fourPointTwinkle 3.8s ease-in-out infinite;
        }

        .sparkle-dot {
          position: fixed;
          border-radius: 2px;
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          box-shadow: 0 0 10px rgba(198, 164, 103, 0.65);
          pointer-events: none;
          z-index: 0;
          animation: sparkleDotTwinkle 3.2s ease-in-out infinite;
        }

        .stage-wrap {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 1380px;
          margin: 0 auto;
        }

        .head-block {
          text-align: center;
          max-width: 980px;
          margin: 0 auto 14px;
          animation: fadeUp 0.4s ease;
        }

        .main-title {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: clamp(2.35rem, 4.1vw, 3.45rem);
          font-weight: 700;
          letter-spacing: 0.8px;
          line-height: 1.06;
          color: var(--gold-soft);
          text-shadow: 0 4px 18px rgba(0, 0, 0, 0.38);
        }

        .title-ornament {
          font-style: normal;
          font-size: 0.58em;
          vertical-align: middle;
          color: var(--gold);
          margin: 0 12px;
          display: inline-block;
          animation: starPulse 2.6s ease-in-out infinite;
        }

        .main-sub {
          margin-top: 7px;
          font-size: 0.98rem;
          line-height: 1.45;
          color: var(--sand-gold);
        }

        .booking-status-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          max-width: 920px;
          margin: 0 auto 18px;
          padding: 10px 18px;
          border-radius: 18px;
          background: rgba(17, 42, 36, 0.84);
          border: 1px solid rgba(230, 202, 148, 0.45);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25);
          animation: fadeUp 0.35s ease;
        }

        .booking-status-info {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          font-size: 0.88rem;
        }

        .booking-status-label {
          color: var(--sand-gold);
          font-weight: 600;
        }

        .booking-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft));
          color: var(--emerald-dark);
          font-weight: 700;
          font-size: 0.84rem;
        }

        .booking-status-empty {
          color: rgba(249, 247, 242, 0.72);
          font-style: italic;
        }

        .booking-remove-btn {
          padding: 6px 14px;
          border-radius: 999px;
          border: 1px solid rgba(230, 202, 148, 0.6);
          background: rgba(249, 247, 242, 0.08);
          color: var(--gold-soft);
          font-size: 0.8rem;
          font-weight: 700;
          transition: all 0.2s ease;
        }

        .booking-remove-btn:hover {
          background: rgba(214, 92, 92, 0.22);
          border-color: #f3b1b1;
          color: #ffe2e2;
        }

        .mode-tabs {
          display: flex;
          justify-content: center;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 24px;
        }

        .mode-tab-btn {
          position: relative;
          overflow: hidden;
          padding: 10px 28px;
          border-radius: 999px;
          border: 1.5px solid var(--gold);
          background: rgba(198, 164, 103, 0.12);
          color: var(--gold-soft);
          font-size: 0.92rem;
          font-weight: 700;
          transition: all 0.26s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .mode-tab-btn:hover {
          transform: translateY(-3px) scale(1.03);
          background: rgba(198, 164, 103, 0.22);
          border-color: var(--gold-soft);
        }

        .mode-tab-btn:active {
          transform: scale(0.95);
        }

        .mode-tab-btn.active {
          background: linear-gradient(135deg, var(--gold-pale) 0%, var(--gold-soft) 48%, var(--gold) 100%);
          color: var(--emerald-dark);
          border-color: var(--gold-cream);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28), 0 0 18px rgba(230, 202, 148, 0.45);
        }

        .vip-grid-3 {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
          animation: fadeUp 0.42s ease;
        }

        .vip-card-shell {
          position: relative;
          background: linear-gradient(155deg, #f8f3e6, #ece0c2);
          color: var(--emerald-dark);
          border: 1.5px solid rgba(230, 202, 148, 0.85);
          border-radius: 26px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          box-shadow: 0 20px 40px rgba(8, 22, 18, 0.34), 0 0 18px rgba(198, 164, 103, 0.16);
          transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease;
        }

        .vip-card-shell:hover {
          transform: translateY(-6px);
          box-shadow: 0 26px 46px rgba(8, 22, 18, 0.42), 0 0 24px rgba(198, 164, 103, 0.24);
        }

        .vip-card-shell.selected {
          animation: selectedVipStage 2.8s ease-in-out infinite, selectPop 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .vip-visual {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          border-radius: 20px;
          aspect-ratio: 1.56 / 1;
          padding: 22px 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          will-change: transform;
        }

        .vip-visual::before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at var(--gx) var(--gy),
            rgba(255, 242, 212, 0.62),
            transparent 54%
          );
          pointer-events: none;
          z-index: 2;
        }

        .vip-visual::after {
          content: "";
          position: absolute;
          top: -60%;
          left: -125%;
          width: 70%;
          height: 220%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(230, 202, 148, 0.58),
            transparent
          );
          transform: rotate(24deg);
          animation: gleam 4s ease-in-out infinite;
          pointer-events: none;
          z-index: 2;
        }

        .vip-select-flash {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 4;
          background: radial-gradient(circle, rgba(230, 202, 148, 0.78) 0%, transparent 70%);
          animation: flashOut 0.75s ease-out forwards;
        }

        .vip-vis-top,
        .vip-vis-mid,
        .vip-vis-bot {
          position: relative;
          z-index: 3;
        }

        .vip-vis-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .vip-tier-pill {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.08rem;
          font-weight: 700;
          letter-spacing: 1.6px;
          padding: 4px 14px;
          border-radius: 999px;
          border: 1px solid var(--gold);
        }

        .vip-duration-pill {
          font-size: 0.82rem;
          font-weight: 700;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(249, 247, 242, 0.92);
          color: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.45);
        }

        .vip-bonus-pill {
          font-size: 0.82rem;
          font-weight: 700;
          padding: 4px 13px;
          border-radius: 999px;
          background: var(--emerald-dark);
          color: var(--gold-soft);
          border: 1px solid rgba(198, 164, 103, 0.5);
        }

        .vip-vis-mid {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .vip-chip {
          width: 48px;
          height: 34px;
          border-radius: 8px;
          border: 1.5px solid var(--gold-cream);
          flex-shrink: 0;
        }

        .vip-title-txt {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 2.05rem;
          font-weight: 700;
          line-height: 1.05;
        }

        .vip-vis-bot {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 12px;
        }

        .vip-tag-txt {
          font-size: 0.9rem;
          font-weight: 600;
          line-height: 1.35;
        }

        .vip-price-txt {
          font-size: 1.24rem;
          font-weight: 700;
          white-space: nowrap;
        }

        .vip-perk-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 6px;
          font-size: 0.92rem;
          line-height: 1.42;
          color: var(--emerald-dark);
          font-weight: 600;
        }

        .vip-btn-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          margin-top: auto;
        }

        .vip-pick-btn {
          padding: 10px 20px;
          border-radius: 999px;
          border: 1.5px solid var(--emerald);
          background: var(--champagne);
          color: var(--emerald-dark);
          font-size: 0.88rem;
          font-weight: 700;
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .vip-pick-btn:hover {
          transform: translateY(-2px);
          background: var(--gold-pale);
        }

        .vip-pick-btn.active {
          background: var(--emerald);
          color: var(--gold-soft);
        }

        .vip-book-link {
          text-decoration: none;
          padding: 10px 22px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--emerald), #235247);
          color: var(--gold-soft);
          border: 1.5px solid var(--gold);
          font-size: 0.88rem;
          font-weight: 700;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease;
        }

        .vip-book-link:hover {
          transform: translateY(-2px) scale(1.03);
          box-shadow: 0 8px 18px rgba(17, 42, 36, 0.35), 0 0 12px rgba(198, 164, 103, 0.35);
        }

        .gift-studio-wrap {
          display: grid;
          grid-template-columns: minmax(380px, 565px) minmax(0, 1fr);
          gap: 30px;
          align-items: center;
          justify-content: center;
          animation: fadeUp 0.42s ease;
        }

        .gift-stage-column {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          width: 100%;
        }

        .gift-card-art {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          border-radius: 22px;
          aspect-ratio: 1.58 / 1;
          width: 100%;
          max-width: 565px;
          padding: 24px 28px;
          border: 2px solid var(--gold-soft);
          box-shadow:
            0 24px 48px rgba(8, 22, 18, 0.54),
            0 0 26px rgba(198, 164, 103, 0.32),
            inset 0 1px 1px rgba(255, 255, 255, 0.32);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          will-change: transform;
        }

        .gift-card-art.selected-card {
          animation: selectedVipStage 2.8s ease-in-out infinite;
        }

        .gift-card-art:hover {
          box-shadow:
            0 32px 58px rgba(8, 22, 18, 0.62),
            0 0 36px rgba(230, 202, 148, 0.48),
            inset 0 1px 2px rgba(255, 255, 255, 0.42);
        }

        .gift-card-art::before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at var(--gx) var(--gy),
            rgba(255, 248, 225, 0.42),
            transparent 54%
          );
          pointer-events: none;
          z-index: 4;
        }

        .gift-card-art::after {
          content: "";
          position: absolute;
          top: -55%;
          left: -120%;
          width: 65%;
          height: 210%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 242, 212, 0.45),
            transparent
          );
          transform: rotate(22deg);
          animation: gleam 3.8s ease-in-out infinite;
          pointer-events: none;
          z-index: 3;
        }

        .card-floating-star {
          position: absolute;
          z-index: 3;
          pointer-events: none;
          font-size: 1.15rem;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.28);
          animation: starPulse 2.5s ease-in-out infinite;
        }

        .card-floating-star.st-a {
          top: 16%;
          right: 26%;
          animation-delay: 0s;
        }

        .card-floating-star.st-b {
          bottom: 22%;
          right: 16%;
          animation-delay: 1.25s;
        }

        .burst-star-item {
          position: absolute;
          z-index: 6;
          pointer-events: none;
          line-height: 1;
          text-shadow: 0 0 14px rgba(255, 245, 205, 0.95);
          animation: sparklePop 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .art-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 1;
        }

        .gift-top-row,
        .gift-mid-row,
        .gift-bot-row {
          position: relative;
          z-index: 3;
          text-shadow: 0 2px 12px rgba(0, 0, 0, 0.22);
        }

        .gift-top-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .gift-brand {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.75rem;
          font-weight: 400;
          letter-spacing: 0.4px;
          line-height: 1;
        }

        .gift-amt-tag {
          font-size: 1.02rem;
          font-weight: 700;
          padding: 5px 15px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft));
          color: var(--emerald-dark);
          border: 1px solid var(--gold);
          text-shadow: none;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
          white-space: nowrap;
        }

        .gift-mid-row {
          margin: 4px 0;
        }

        .gift-to-txt {
          font-size: 1.24rem;
          font-weight: 700;
        }

        .gift-bot-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 12px;
        }

        .gift-msg-txt {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.3rem;
          font-weight: 600;
          line-height: 1.28;
        }

        .sparkle-flash {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 5;
          background: radial-gradient(circle, rgba(255, 244, 206, 0.85) 0%, transparent 72%);
          animation: flashOut 0.82s ease-out forwards;
        }

        .gift-action-bar {
          width: 100%;
          max-width: 565px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .gift-action-left {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .gift-select-btn {
          padding: 10px 18px;
          border-radius: 999px;
          border: 1.5px solid var(--gold-soft);
          background: rgba(249, 247, 242, 0.94);
          color: var(--emerald-dark);
          font-size: 0.86rem;
          font-weight: 700;
          box-shadow: 0 8px 18px rgba(10, 28, 23, 0.28);
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .gift-select-btn:hover {
          transform: translateY(-2px);
          background: var(--gold-pale);
        }

        .gift-select-btn.active {
          background: var(--emerald-dark);
          color: var(--gold-soft);
          border-color: var(--gold-cream);
        }

        .gift-cancel-btn {
          padding: 9px 14px;
          border-radius: 999px;
          border: 1px solid rgba(230, 202, 148, 0.65);
          background: rgba(17, 42, 36, 0.72);
          color: var(--sand-gold);
          font-size: 0.8rem;
          font-weight: 700;
          transition: all 0.22s ease;
        }

        .gift-cancel-btn:hover {
          background: rgba(17, 42, 36, 0.95);
          color: #fff2d4;
          border-color: var(--gold-soft);
        }

        .effect-action-btn {
          padding: 10px 18px;
          border-radius: 999px;
          border: 1.5px solid var(--gold-soft);
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          font-size: 0.86rem;
          font-weight: 700;
          box-shadow: 0 8px 18px rgba(10, 28, 23, 0.3), 0 0 14px rgba(198, 164, 103, 0.32);
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .effect-action-btn:hover {
          background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft));
          transform: translateY(-2px) scale(1.03);
        }

        .effect-action-btn:active,
        .effect-action-btn.lit {
          transform: scale(0.97);
          background: linear-gradient(135deg, #fff5d6, var(--gold-soft));
          box-shadow: 0 0 24px rgba(255, 232, 163, 0.85);
        }

        .gift-cta-highlight {
          text-decoration: none;
          padding: 10px 22px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--gold-pale) 0%, var(--gold-soft) 50%, var(--gold) 100%);
          color: var(--emerald-dark);
          border: 2px solid var(--gold-cream);
          font-size: 0.88rem;
          font-weight: 700;
          box-shadow:
            0 10px 24px rgba(0, 0, 0, 0.36),
            0 0 22px rgba(230, 202, 148, 0.55);
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease, filter 0.24s ease;
        }

        .gift-cta-highlight:hover {
          transform: translateY(-3px) scale(1.04);
          filter: brightness(1.05);
          box-shadow:
            0 14px 28px rgba(0, 0, 0, 0.42),
            0 0 30px rgba(235, 204, 138, 0.78);
        }

        .gift-cta-highlight:active {
          transform: scale(0.96);
        }

        .gift-controls-box {
          background: linear-gradient(155deg, #fbf6ea, #f2e4c4);
          color: var(--emerald-dark);
          border: 1.5px solid rgba(230, 202, 148, 0.85);
          border-radius: 24px;
          padding: 24px 26px;
          display: flex;
          flex-direction: column;
          gap: 18px;
          box-shadow: 0 20px 40px rgba(8, 22, 18, 0.34), 0 0 18px rgba(198, 164, 103, 0.16);
        }

        .box-title {
          font-family: var(--font-cormorant), serif;
          font-size: 1.95rem;
          font-weight: 700;
          line-height: 1.1;
          color: var(--emerald-dark);
        }

        .studio-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .sec-label {
          display: block;
          font-size: 0.76rem;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          color: var(--emerald);
        }

        .selector-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .step-arrow-btn {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          border: 1px solid rgba(24, 58, 50, 0.22);
          background: rgba(249, 247, 242, 0.92);
          color: var(--emerald-dark);
          font-size: 1.1rem;
          font-weight: 700;
          flex-shrink: 0;
          transition: all 0.2s ease;
        }

        .step-arrow-btn:hover {
          background: var(--emerald);
          color: var(--gold-soft);
        }

        .custom-design-picker {
          position: relative;
          flex: 1;
        }

        .design-dropdown-trigger {
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1px solid rgba(24, 58, 50, 0.24);
          background: rgba(249, 247, 242, 0.96);
          color: var(--emerald-dark);
          font-size: 0.9rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          transition: all 0.2s ease;
        }

        .design-dropdown-trigger:hover,
        .design-dropdown-trigger.open {
          border-color: var(--emerald);
          background: var(--champagne);
        }

        .design-trigger-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .design-swatch-dot {
          width: 17px;
          height: 17px;
          border-radius: 999px;
          border: 1.5px solid rgba(17, 42, 36, 0.45);
          box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.5);
          flex-shrink: 0;
        }

        .design-chevron {
          font-size: 0.85rem;
          color: var(--emerald);
          transition: transform 0.22s ease;
          flex-shrink: 0;
        }

        .design-chevron.open {
          transform: rotate(180deg);
        }

        .design-dropdown-list {
          position: absolute;
          top: calc(100% + 6px);
          left: 0;
          right: 0;
          z-index: 80;
          max-height: 260px;
          overflow-y: auto;
          padding: 6px;
          border-radius: 14px;
          background: var(--emerald-dark);
          border: 1px solid var(--gold);
          box-shadow: 0 18px 36px rgba(8, 22, 18, 0.52);
          display: flex;
          flex-direction: column;
          gap: 2px;
          animation: fadeUp 0.18s ease;
        }

        .design-dropdown-list::-webkit-scrollbar {
          width: 6px;
        }

        .design-dropdown-list::-webkit-scrollbar-thumb {
          background: rgba(198, 164, 103, 0.65);
          border-radius: 999px;
        }

        .design-option-row {
          width: 100%;
          border: none;
          background: transparent;
          color: var(--champagne);
          padding: 8px 11px;
          border-radius: 9px;
          font-size: 0.86rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          text-align: left;
          transition: background 0.18s ease, color 0.18s ease;
        }

        .design-option-row:hover {
          background: rgba(198, 164, 103, 0.18);
          color: var(--gold-soft);
        }

        .design-option-row.active {
          background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft));
          color: var(--emerald-dark);
          font-weight: 700;
        }

        .option-left-group {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .studio-input {
          width: 100%;
          padding: 10px 13px;
          border-radius: 12px;
          border: 1px solid rgba(24, 58, 50, 0.2);
          background: rgba(249, 247, 242, 0.95);
          color: var(--emerald-dark);
          font-size: 0.88rem;
          font-weight: 500;
          outline: none;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .studio-input:focus {
          border-color: var(--emerald);
          background: var(--champagne);
        }

        .colors-row {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .color-choice-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 999px;
          border: 1px solid rgba(24, 58, 50, 0.2);
          background: rgba(249, 247, 242, 0.88);
          color: var(--emerald-dark);
          font-size: 0.8rem;
          font-weight: 700;
          transition: all 0.2s ease;
        }

        .color-choice-btn:hover {
          background: var(--champagne);
        }

        .color-choice-btn.active {
          background: var(--emerald);
          color: var(--gold-soft);
          border-color: var(--emerald);
        }

        .color-circle {
          width: 13px;
          height: 13px;
          border-radius: 999px;
          border: 1px solid rgba(17, 42, 36, 0.35);
        }

        .amount-pills {
          display: flex;
          gap: 7px;
          flex-wrap: wrap;
        }

        .amt-choice {
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid rgba(24, 58, 50, 0.2);
          background: rgba(249, 247, 242, 0.88);
          color: var(--emerald-dark);
          font-size: 0.83rem;
          font-weight: 700;
          transition: all 0.2s ease;
        }

        .amt-choice:hover {
          background: var(--champagne);
        }

        .amt-choice.active {
          background: var(--emerald);
          color: var(--gold-soft);
          border-color: var(--emerald);
        }

        .two-col-inputs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .floating-review-btn {
          position: fixed;
          z-index: 140;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 10px 18px;
          border-radius: 999px;
          border: 1.5px solid var(--gold-soft);
          background: linear-gradient(
            135deg,
            var(--champagne-warm) 0%,
            var(--sand-gold) 55%,
            var(--gold) 100%
          );
          color: var(--emerald-dark);
          font-family: var(--font-cormorant), serif;
          font-size: 1.05rem;
          font-weight: 700;
          letter-spacing: 0.4px;
          cursor: grab;
          touch-action: none;
          user-select: none;
          box-shadow: 0 10px 24px rgba(17, 42, 36, 0.42),
            0 0 0 2px rgba(198, 164, 103, 0.35);
          transition: transform 0.22s ease, box-shadow 0.22s ease;
        }

        .floating-review-btn:hover {
          transform: scale(1.06);
          box-shadow: 0 14px 28px rgba(17, 42, 36, 0.5),
            0 0 0 3px rgba(222, 193, 136, 0.6);
        }

        .floating-review-btn.dragging {
          cursor: grabbing;
          transform: scale(1.08);
          box-shadow: 0 18px 34px rgba(17, 42, 36, 0.55),
            0 0 0 4px rgba(222, 193, 136, 0.75);
        }

        .feedback-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 200;
          background: rgba(17, 42, 36, 0.74);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: popIn 0.2s ease;
        }

        .feedback-box {
          position: relative;
          width: 100%;
          max-width: 600px;
          max-height: 88vh;
          overflow-y: auto;
          background: linear-gradient(145deg, rgba(24, 58, 50, 0.98) 0%, rgba(17, 42, 36, 0.99) 100%);
          color: var(--champagne-warm);
          border: 1.5px solid rgba(198, 164, 103, 0.72);
          border-radius: 24px;
          padding: 28px 30px;
          box-shadow: 0 24px 54px rgba(0, 0, 0, 0.5);
          animation: popIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .close-modal-btn {
          position: absolute;
          top: 18px;
          right: 18px;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid rgba(198, 164, 103, 0.55);
          background: rgba(223, 208, 176, 0.1);
          color: var(--sand-gold);
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .close-modal-btn:hover {
          background: var(--gold);
          color: var(--emerald-dark);
          transform: rotate(90deg);
        }

        .feedback-title {
          font-family: var(--font-cormorant), serif;
          font-size: 1.9rem;
          font-weight: 700;
          color: var(--gold);
          margin-bottom: 4px;
          padding-right: 36px;
        }

        .feedback-desc {
          font-size: 0.88rem;
          color: var(--sand-gold);
          margin-bottom: 18px;
        }

        .feedback-form {
          display: grid;
          grid-template-columns: 1fr;
          gap: 15px;
        }

        .field-col {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .field-lbl {
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.7px;
          text-transform: uppercase;
          color: var(--sand-gold);
        }

        .field-ctrl,
        .field-area {
          width: 100%;
          background: linear-gradient(135deg, var(--sand-deep) 0%, var(--bronze-sand) 100%);
          border: 1.5px solid var(--gold);
          border-radius: 12px;
          padding: 10px 14px;
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 0.88rem;
          font-weight: 600;
          outline: none;
        }

        .field-area {
          min-height: 88px;
          resize: vertical;
        }

        .branch-selector-grid,
        .stars-group {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .branch-choice-btn,
        .star-chip {
          padding: 8px 15px;
          border-radius: 999px;
          border: 1px solid var(--gold-soft);
          background: var(--sand-gold);
          color: var(--emerald-dark);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .branch-choice-btn.active,
        .star-chip.active {
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          box-shadow: 0 6px 16px rgba(198, 164, 103, 0.42);
        }

        .send-btn {
          justify-self: start;
          padding: 11px 28px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
        }

        .sent-note {
          background: rgba(198, 164, 103, 0.22);
          border: 1px solid var(--gold);
          color: var(--champagne-warm);
          border-radius: 12px;
          padding: 10px 14px;
          font-size: 0.86rem;
        }

        .minimal-footer {
          position: relative;
          z-index: 1;
          background: var(--emerald-dark);
          color: var(--sand-gold);
          padding: 14px 3.5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 0.82rem;
          border-top: 1px solid rgba(198, 164, 103, 0.36);
        }

        .footer-links {
          display: flex;
          gap: 16px;
        }

        .footer-links a {
          color: var(--gold-soft);
          text-decoration: none;
        }

        @media (max-width: 1180px) {
          .atelier-pill-nav { display: none; }
          .atelier-pill-nav.open {
            display: block;
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: var(--emerald);
            padding: 16px 5%;
            border-bottom: 1px solid rgba(198, 164, 103, 0.36);
          }
          .atelier-pill-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
          }
          .burger-btn { display: inline-block; }
        }

        @media (max-width: 1040px) {
          .vip-grid-3,
          .gift-studio-wrap {
            grid-template-columns: 1fr;
          }
          .gift-card-art,
          .gift-action-bar {
            max-width: 500px;
          }
          .two-col-inputs {
            grid-template-columns: 1fr;
          }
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
            >
              <span>{lang.toUpperCase()}</span>
              <span style={{ fontSize: "0.7rem" }}>▾</span>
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
            aria-label="Menyu"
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
            style={{
              top: st.top,
              left: st.left,
              animationDelay: st.delay,
            }}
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
              <span className="title-ornament" aria-hidden="true">
                ✦
              </span>
              <span>{t.title}</span>
              <span className="title-ornament" aria-hidden="true">
                ✦
              </span>
            </h1>
            <p className="main-sub">{t.subtitle}</p>
          </div>

          <div className="booking-status-bar">
            <div className="booking-status-info">
              <span className="booking-status-label">
                {t.bookingSelectionLabel}:
              </span>
              {bookingCard ? (
                <span className="booking-status-pill">
                  <span>✦</span>
                  <span>
                    {bookingCard.kind === "vip" ? "VIP" : "Hədiyyə"} ·{" "}
                    {bookingCard.title} ({bookingCard.priceAzn} AZN)
                  </span>
                </span>
              ) : (
                <span className="booking-status-empty">
                  {t.noBookingSelection}
                </span>
              )}
            </div>

            {bookingCard && (
              <button
                type="button"
                className="booking-remove-btn"
                onClick={handleRemoveBookingCard}
              >
                ✕ {t.removeFromBooking}
              </button>
            )}
          </div>

          <div className="mode-tabs">
            <button
              type="button"
              className={`mode-tab-btn ${mode === "vip" ? "active" : ""}`}
              onClick={() => setMode("vip")}
            >
              {t.tabVip}
            </button>
            <button
              type="button"
              className={`mode-tab-btn ${mode === "gift" ? "active" : ""}`}
              onClick={() => setMode("gift")}
            >
              {t.tabGift}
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
                    className={`vip-card-shell ${
                      isSelected ? "selected" : ""
                    }`}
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
                        <span
                          className="vip-tier-pill"
                          style={{
                            background: card.pillBg,
                            color: card.pillColor,
                          }}
                        >
                          ✦ {card.tierLabel} ✦
                        </span>
                        <span className="vip-duration-pill">
                          {card.durationLabel[lang]}
                        </span>
                        <span className="vip-bonus-pill">{card.benefitBadge}</span>
                      </div>

                      <div className="vip-vis-mid">
                        <div
                          className="vip-chip"
                          style={{ background: card.chipTone }}
                        />
                        <div className="vip-title-txt">{card.name}</div>
                      </div>

                      <div className="vip-vis-bot">
                        <span className="vip-tag-txt">{card.tagline[lang]}</span>
                        <span className="vip-price-txt">{card.priceLabel}</span>
                      </div>
                    </div>

                    <ul className="vip-perk-list">
                      {card.perks[lang].map((p, idx) => (
                        <li key={idx}>• {p}</li>
                      ))}
                    </ul>

                    <div
                      className="vip-btn-row"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className={`vip-pick-btn ${
                          isSelected ? "active" : ""
                        }`}
                        onClick={() => handleToggleVip(card)}
                      >
                        {isSelected ? `✓ ${t.picked}` : t.choose}
                      </button>

                      <Link
                        href={`/booking?vip=${card.id}`}
                        className="vip-book-link"
                        onClick={(e) => handleVipBookingProceed(e, card)}
                      >
                        {t.bookBtn} →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="gift-studio-wrap">
              <div className="gift-stage-column">
                <div
                  className={`gift-card-art ${
                    giftSelected || bookingCard?.kind === "gift"
                      ? "selected-card"
                      : ""
                  }`}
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

                  <span
                    className="card-floating-star st-a"
                    style={{ color: effectiveAccent }}
                    aria-hidden="true"
                  >
                    ✦
                  </span>
                  <span
                    className="card-floating-star st-b"
                    style={{ color: effectiveAccent }}
                    aria-hidden="true"
                  >
                    ✧
                  </span>

                  {sparkleKey > 0 && (
                    <React.Fragment key={sparkleKey}>
                      <div className="sparkle-flash" />
                      {SPARKLE_BURST_POINTS.map((sp, idx) => (
                        <span
                          key={idx}
                          className="burst-star-item"
                          style={{
                            top: sp.top,
                            left: sp.left,
                            fontSize: sp.size,
                            color: effectiveAccent,
                            animationDelay: sp.delay,
                          }}
                          aria-hidden="true"
                        >
                          ✦
                        </span>
                      ))}
                    </React.Fragment>
                  )}

                  <div className="gift-top-row">
                    <span className="gift-brand">
                      Ros<span style={{ color: effectiveAccent }}>ē</span>a
                    </span>
                    <span className="gift-amt-tag">{amount} AZN</span>
                  </div>

                  <div className="gift-mid-row">
                    <div className="gift-to-txt">{recipient}</div>
                  </div>

                  <div className="gift-bot-row">
                    <div className="gift-msg-txt">{giftNote}</div>
                  </div>
                </div>

                <div className="gift-action-bar">
                  <div className="gift-action-left">
                    <button
                      type="button"
                      className={`gift-select-btn ${
                        giftSelected || bookingCard?.kind === "gift"
                          ? "active"
                          : ""
                      }`}
                      onClick={handleToggleGiftSelect}
                    >
                      {giftSelected || bookingCard?.kind === "gift"
                        ? `✓ ${t.picked}`
                        : t.choose}
                    </button>

                    {(giftSelected || bookingCard?.kind === "gift") && (
                      <button
                        type="button"
                        className="gift-cancel-btn"
                        onClick={handleRemoveBookingCard}
                      >
                        ✕ {t.cancelSelection}
                      </button>
                    )}

                    <button
                      type="button"
                      className={`effect-action-btn ${
                        sparkleBurstActive ? "lit" : ""
                      }`}
                      onClick={triggerCardPulse}
                    >
                      {sparkleBurstActive ? t.effectActiveBtn : t.effectBtn}
                    </button>
                  </div>

                  <Link
                    href={`/booking?giftDesign=${activeDesign.id}&amount=${amount}`}
                    className="gift-cta-highlight"
                    onClick={handleGiftBookingProceed}
                  >
                    {t.bookBtn} →
                  </Link>
                </div>
              </div>

              <div className="gift-controls-box">
                <h2 className="box-title">{t.studioTitle}</h2>

                <div className="studio-group">
                  <span className="sec-label">{t.designSelectLabel}</span>
                  <div className="selector-row">
                    <button
                      type="button"
                      className="step-arrow-btn"
                      onClick={() => stepDesign(-1)}
                      aria-label="Əvvəlki dizayn"
                    >
                      ‹
                    </button>

                    <div className="custom-design-picker" ref={designBoxRef}>
                      <button
                        type="button"
                        className={`design-dropdown-trigger ${
                          designMenuOpen ? "open" : ""
                        }`}
                        aria-expanded={designMenuOpen}
                        onClick={() => setDesignMenuOpen((prev) => !prev)}
                      >
                        <span className="design-trigger-left">
                          <span
                            className="design-swatch-dot"
                            style={{ background: activeSwatchBg }}
                          />
                          <span>
                            {activeDesignIndex + 1}. {activeDesign.title[lang]}
                          </span>
                        </span>
                        <span
                          className={`design-chevron ${
                            designMenuOpen ? "open" : ""
                          }`}
                        >
                          ▾
                        </span>
                      </button>

                      {designMenuOpen && (
                        <div className="design-dropdown-list" role="listbox">
                          {GIFT_DESIGNS.map((item, idx) => {
                            const isCurrent = item.id === selectedDesignId;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                role="option"
                                aria-selected={isCurrent}
                                className={`design-option-row ${
                                  isCurrent ? "active" : ""
                                }`}
                                onClick={() => selectDesignById(item.id)}
                              >
                                <span className="option-left-group">
                                  <span
                                    className="design-swatch-dot"
                                    style={{ background: item.swatchBg }}
                                  />
                                  <span>
                                    {idx + 1}. {item.title[lang]}
                                  </span>
                                </span>
                                <span>{isCurrent ? "✦" : ""}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="step-arrow-btn"
                      onClick={() => stepDesign(1)}
                      aria-label="Növbəti dizayn"
                    >
                      ›
                    </button>
                  </div>
                </div>

                <div className="studio-group">
                  <span className="sec-label">{t.toneSelectLabel}</span>
                  <div className="colors-row">
                    <button
                      type="button"
                      className={`color-choice-btn ${
                        !usePaletteColor ? "active" : ""
                      }`}
                      onClick={() => {
                        setUsePaletteColor(false);
                        triggerCardPulse();
                        syncGiftIfActive({ nextUsePalette: false });
                      }}
                    >
                      <span
                        className="color-circle"
                        style={{ background: activeDesign.swatchBg }}
                      />
                      <span>{t.defaultDesignTone}</span>
                    </button>

                    {COLOR_PALETTE.map((c, i) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`color-choice-btn ${
                          usePaletteColor && colorIdx === i ? "active" : ""
                        }`}
                        onClick={() => {
                          setColorIdx(i);
                          setUsePaletteColor(true);
                          triggerCardPulse();
                          syncGiftIfActive({
                            nextUsePalette: true,
                            nextColorIdx: i,
                          });
                        }}
                      >
                        <span
                          className="color-circle"
                          style={{ background: c.bg }}
                        />
                        <span>{c.name[lang]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="studio-group">
                  <span className="sec-label">{t.amountLabel}</span>
                  <div className="amount-pills">
                    {AMOUNTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`amt-choice ${amount === val ? "active" : ""}`}
                        onClick={() => {
                          setAmount(val);
                          triggerCardPulse();
                          syncGiftIfActive({ nextAmount: val });
                        }}
                      >
                        {val} AZN
                      </button>
                    ))}
                  </div>
                </div>

                <div className="two-col-inputs">
                  <div className="studio-group">
                    <label className="sec-label" htmlFor="to-field">
                      {t.toLabel}
                    </label>
                    <input
                      id="to-field"
                      type="text"
                      className="studio-input"
                      value={recipient}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRecipient(val);
                        syncGiftIfActive({ nextRecipient: val });
                      }}
                    />
                  </div>

                  <div className="studio-group">
                    <label className="sec-label" htmlFor="msg-field">
                      {t.msgLabel}
                    </label>
                    <input
                      id="msg-field"
                      type="text"
                      className="studio-input"
                      value={giftNote}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGiftNote(val);
                        syncGiftIfActive({ nextNote: val });
                      }}
                    />
                  </div>
                </div>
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
        <div
          className="feedback-modal-backdrop"
          onClick={() => setFeedbackOpen(false)}
        >
          <div className="feedback-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="close-modal-btn"
              onClick={() => setFeedbackOpen(false)}
              aria-label="Bağla"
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
                <label className="field-lbl">{t.branchLabel}</label>
                <div className="branch-selector-grid">
                  {BRANCH_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`branch-choice-btn ${
                        selectedBranchId === b.id ? "active" : ""
                      }`}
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

              {submittedNote && (
                <div className="sent-note">{t.sentMessage}</div>
              )}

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
          <a
            href="https://www.instagram.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://www.facebook.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            href="https://wa.me/994504102201"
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