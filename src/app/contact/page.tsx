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
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

type Lang = "az" | "ru" | "en" | "tr";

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

interface WidgetPos {
  x: number;
  y: number;
}

interface BranchContact {
  id: string;
  name: Record<Lang, string>;
  district: Record<Lang, string>;
  address: Record<Lang, string>;
  hours: Record<Lang, string>;
  phoneDisplay: string;
  phoneTel: string;
  whatsappNumber: string;
  email: string;
  mapQuery: string;
}

interface OwnerInquiry {
  id: string;
  name: string;
  phone: string;
  branch: string;
  channel: string;
  note: string;
  time: string;
  status?: "pending" | "answered";
  ownerReply?: string;
}

interface BurstEffect {
  id: number;
  x: number;
  y: number;
}

interface SocialChannelItem {
  key: "instagram" | "facebook" | "tiktok";
  name: string;
  handle: string;
  url: string;
  googleUrl: string;
  icon: string;
  bio: Record<Lang, string>;
  highlights: Record<Lang, string[]>;
}

const OWNER_REVIEWS_KEY = "rosea_owner_reviews";
const ADMIN_REVIEWS_KEY = "rosea_admin_reviews";
const OWNER_ACTIVITY_LOG_KEY = "rosea_owner_activity_log";
const FEEDBACK_POS_STORAGE_KEY = "rosea_feedback_pos";

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const OWNER_WHATSAPP = "994504102200";
const OWNER_EMAIL = "concierge@rosea-atelier.az";
const STORAGE_INQUIRIES_KEY = "rosea_owner_inquiries";
const STORAGE_ADMIN_KEY = "rosea_admin_inbox";

const MODAL_BRANCH_OPTIONS: {
  id: string;
  ownerBranch: "Port Baku" | "Nərimanov" | "Gənclik";
  label: Record<Lang, string>;
}[] = [
  {
    id: "port-baku",
    ownerBranch: "Port Baku",
    label: {
      az: "Port Baku",
      ru: "Порт Баку",
      en: "Port Baku",
      tr: "Port Bakü",
    },
  },
  {
    id: "narimanov",
    ownerBranch: "Nərimanov",
    label: {
      az: "Nərimanov",
      ru: "Нариманов",
      en: "Narimanov",
      tr: "Nerimanov",
    },
  },
  {
    id: "ganjlik",
    ownerBranch: "Gənclik",
    label: {
      az: "Gənclik",
      ru: "Гянджлик",
      en: "Ganjlik",
      tr: "Gençlik",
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

const BRANCHES: BranchContact[] = [
  {
    id: "port-baku",
    name: {
      az: "Rosēa · Port Baku",
      ru: "Rosēa · Порт Баку",
      en: "Rosēa · Port Baku",
      tr: "Rosēa · Port Bakü",
    },
    district: {
      az: "Səbail · Sahilboyu Filial",
      ru: "Сабаил · Приморский",
      en: "Sabail · Waterfront",
      tr: "Sebail · Sahil Şubesi",
    },
    address: {
      az: "Neftçilər prospekti 153, Port Baku",
      ru: "Пр. Нефтяников 153, Порт Баку",
      en: "153 Neftchilar Ave, Port Baku",
      tr: "Neftçiler Cad. 153, Port Bakü",
    },
    hours: {
      az: "Hər gün · 09:00 – 21:00",
      ru: "Ежедневно · 09:00 – 21:00",
      en: "Daily · 09:00 – 21:00",
      tr: "Her gün · 09:00 – 21:00",
    },
    phoneDisplay: "+994 50 410 22 01",
    phoneTel: "+994504102201",
    whatsappNumber: "994504102201",
    email: "portbaku@rosea-atelier.az",
    mapQuery: "Port Baku Mall, Baku, Azerbaijan",
  },
  {
    id: "narimanov",
    name: {
      az: "Rosēa · Nərimanov",
      ru: "Rosēa · Нариманов",
      en: "Rosēa · Narimanov",
      tr: "Rosēa · Nerimanov",
    },
    district: {
      az: "Nərimanov · Park Yanı Filial",
      ru: "Нариманов · У парка",
      en: "Narimanov · Parkside",
      tr: "Nerimanov · Park Yanı",
    },
    address: {
      az: "Təbriz küçəsi 44, Nərimanov",
      ru: "Ул. Тебриз 44, Нариманов",
      en: "44 Tabriz St, Narimanov",
      tr: "Tebriz Sok. 44, Nerimanov",
    },
    hours: {
      az: "Hər gün · 09:30 – 21:00",
      ru: "Ежедневно · 09:30 – 21:00",
      en: "Daily · 09:30 – 21:00",
      tr: "Her gün · 09:30 – 21:00",
    },
    phoneDisplay: "+994 50 410 22 02",
    phoneTel: "+994504102202",
    whatsappNumber: "994504102202",
    email: "narimanov@rosea-atelier.az",
    mapQuery: "Narimanov Park, Baku, Azerbaijan",
  },
  {
    id: "ganclik",
    name: {
      az: "Rosēa · Gənclik",
      ru: "Rosēa · Гянджлик",
      en: "Rosēa · Ganjlik",
      tr: "Rosēa · Gençlik",
    },
    district: {
      az: "Gənclik · Mərkəzi Filial",
      ru: "Гянджлик · Центр",
      en: "Ganjlik · Central",
      tr: "Gençlik · Merkez Şube",
    },
    address: {
      az: "Fətəli Xan Xoyski pr. 88, Gənclik",
      ru: "Пр. Ф. Х. Хойского 88, Гянджлик",
      en: "88 Fatali Khan Khoyski Ave",
      tr: "F. X. Hoyski Cad. 88, Gençlik",
    },
    hours: {
      az: "Hər gün · 09:00 – 21:30",
      ru: "Ежедневно · 09:00 – 21:30",
      en: "Daily · 09:00 – 21:30",
      tr: "Her gün · 09:00 – 21:30",
    },
    phoneDisplay: "+994 50 410 22 03",
    phoneTel: "+994504102203",
    whatsappNumber: "994504102203",
    email: "ganclik@rosea-atelier.az",
    mapQuery: "Ganjlik Mall, Baku, Azerbaijan",
  },
];

const BRANCH_KEY_LABELS: Record<string, Record<Lang, string>> = {
  "Port Baku": {
    az: "Port Baku",
    ru: "Порт Баку",
    en: "Port Baku",
    tr: "Port Bakü",
  },
  "Nərimanov": {
    az: "Nərimanov",
    ru: "Нариманов",
    en: "Narimanov",
    tr: "Nerimanov",
  },
  "Gənclik": {
    az: "Gənclik",
    ru: "Гянджлик",
    en: "Ganjlik",
    tr: "Gençlik",
  },
};

const UI_TEXT: Record<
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
    account: string;
    adminLink: string;
    closeAriaLabel: string;
    emailShortLabel: string;
    anonymousClient: string;
    eyebrow: string;
    heroPhraseLeft: string;
    heroPhraseStar: string;
    heroPhraseRight: string;
    heroSub: string;
    mainHotlineLabel: string;
    mainHotline: string;
    mainEmailLabel: string;
    mainEmail: string;
    branchesPhraseLeft: string;
    branchesPhraseStar: string;
    branchesPhraseRight: string;
    branchesSub: string;
    openMapLabel: string;
    callBtn: string;
    whatsappBtn: string;
    socialPhraseLeft: string;
    socialPhraseStar: string;
    socialPhraseRight: string;
    socialSub: string;
    openAppOrSiteBtn: string;
    openViaGoogleBtn: string;
    openPreviewBtn: string;
    previewModalTitle: string;
    previewModalSub: string;
    previewOpenGoogle: string;
    previewOpenDirect: string;
    formPhraseLeft: string;
    formPhraseStar: string;
    formPhraseRight: string;
    formSub: string;
    channelLabel: string;
    namePlaceholder: string;
    phonePlaceholder: string;
    messagePlaceholder: string;
    submitBtn: string;
    sentAlert: string;
    historyPhraseLeft: string;
    historyPhraseStar: string;
    historyPhraseRight: string;
    historyEmpty: string;
    quickSelectHint: string;
    conciergeHoursNote: string;
    allBranches: string;
    totalLabel: string;
    answeredLabel: string;
    replyPlaceholder: string;
    replyBtn: string;
    pendingBadge: string;
    answeredBadge: string;
    ownerReplyPrefix: string;
    feedbackBtnLabel: string;
    feedbackTitle: string;
    feedbackDesc: string;
    feedbackName: string;
    feedbackBranchLabel: string;
    feedbackRating: string;
    feedbackNote: string;
    feedbackSend: string;
    feedbackSent: string;
    footerText: string;
  }
> = {
  az: {
    nav: {
      home: "Ana Səhifə",
      salons: "Salonlar",
      services: "Xidmətlər",
      specialists: "Mütəxəssislər",
      cards: "VIP & Hədiyyə",
      guide: "Bələdçi",
      contact: "Əlaqələr",
    },
    account: "Hesabım",
    adminLink: "✦ Admin Panel",
    closeAriaLabel: "Bağla",
    emailShortLabel: "E-poçt",
    anonymousClient: "Anonim Müştəri",
    eyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Bir Zərif Toxunuş",
    heroPhraseStar: "✦",
    heroPhraseRight: "Əlaqə Studiyası",
    heroSub:
      "Filial kartına klikləyib ünvanı real xəritədə açın, WhatsApp və telefon xətləri ilə dərhal əlaqə saxlayın və salon sahibinə birbaşa sorğu göndərin.",
    mainHotlineLabel: "Salon Sahibi · Xətt",
    mainHotline: "+994 50 410 22 00",
    mainEmailLabel: "Salon Sahibi · E-poçt",
    mainEmail: "concierge@rosea-atelier.az",
    branchesPhraseLeft: "Filiallarımız",
    branchesPhraseStar: "✦",
    branchesPhraseRight: "Real Xəritə",
    branchesSub: "Real xəritəni açmaq üçün filial kartına klikləyin.",
    openMapLabel: "Real Xəritədə Aç ↗",
    callBtn: "Zəng Et",
    whatsappBtn: "WhatsApp",
    socialPhraseLeft: "Sosial",
    socialPhraseStar: "✦",
    socialPhraseRight: "Şəbəkələrimiz",
    socialSub:
      "Həm app/sayt vasitəsilə, həm hesab olmadan açıq baxışla, həm də Google üzərindən Instagram, Facebook və TikTok səhifələrimizə baxın.",
    openAppOrSiteBtn: "App / Sayt ↗",
    openViaGoogleBtn: "Google ↗",
    openPreviewBtn: "Hesabsız",
    previewModalTitle: "Hesabsız Açıq Səhifə Baxışı",
    previewModalSub:
      "Sosial şəbəkə hesabı olmadan salon səhifəsinin açıq məlumatları və keçidləri:",
    previewOpenGoogle: "Google-da Aç ↗",
    previewOpenDirect: "App / Saytda Aç ↗",
    formPhraseLeft: "Sahibə",
    formPhraseStar: "✦",
    formPhraseRight: "Sorğu",
    formSub:
      "Sorğunuz birbaşa salon sahibinin admin panelinə və seçdiyiniz WhatsApp/E-poçt kanalına göndərilir.",
    channelLabel: "Göndərmə kanalı",
    namePlaceholder: "Adınız və Soyadınız",
    phonePlaceholder: "Telefon / WhatsApp (+994...)",
    messagePlaceholder: "Sorğunuz, vaxt və ya filial seçiminiz...",
    submitBtn: "Sorğunu Sahibə Göndər",
    sentAlert: "Sorğunuz salon sahibinin admin panelinə düşdü!",
    historyPhraseLeft: "Sorğu",
    historyPhraseStar: "✦",
    historyPhraseRight: "Tarixçəsi",
    historyEmpty: "Hələ sorğu göndərilməyib.",
    quickSelectHint: "Formaya seç",
    conciergeHoursNote: "Hər gün 09:00–21:30 · Admin panelə canlı sinxron",
    allBranches: "Hamısı",
    totalLabel: "Cəmi",
    answeredLabel: "Cavablı",
    replyPlaceholder: "Cavab yazın...",
    replyBtn: "Cavabla",
    pendingBadge: "Gözləyir",
    answeredBadge: "Cavablandı",
    ownerReplyPrefix: "Cavab",
    feedbackBtnLabel: "+ Rəy",
    feedbackTitle: "Salamlar & Rəyiniz",
    feedbackDesc: "Əlaqə və filiallarımız haqqında fikrinizi paylaşın.",
    feedbackName: "Adınız və Soyadınız",
    feedbackBranchLabel: "Filial seçin",
    feedbackRating: "Qiymət",
    feedbackNote: "Rəyinizi yazın...",
    feedbackSend: "Göndər",
    feedbackSent: "Təşəkkür edirik! Rəyiniz qeydə alındı və sahibkar panelinə göndərildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
    nav: {
      home: "Главная",
      salons: "Салоны",
      services: "Услуги",
      specialists: "Мастера",
      cards: "VIP Карты",
      guide: "Гид",
      contact: "Контакты",
    },
    account: "Кабинет",
    adminLink: "✦ Админ",
    closeAriaLabel: "Закрыть",
    emailShortLabel: "E-mail",
    anonymousClient: "Гость",
    eyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Изящное Прикосновение",
    heroPhraseStar: "✦",
    heroPhraseRight: "Связь с Ателье",
    heroSub:
      "Нажмите на карточку филиала, чтобы открыть карту, свяжитесь по телефону или WhatsApp и отправьте запрос владельцу.",
    mainHotlineLabel: "Владелец · Линия",
    mainHotline: "+994 50 410 22 00",
    mainEmailLabel: "Владелец · E-mail",
    mainEmail: "concierge@rosea-atelier.az",
    branchesPhraseLeft: "Филиалы",
    branchesPhraseStar: "✦",
    branchesPhraseRight: "На Карте",
    branchesSub: "Нажмите на карточку филиала, чтобы открыть карту.",
    openMapLabel: "На карте ↗",
    callBtn: "Звонок",
    whatsappBtn: "WhatsApp",
    socialPhraseLeft: "Наши",
    socialPhraseStar: "✦",
    socialPhraseRight: "Соцсети",
    socialSub:
      "Открывайте Instagram, Facebook и TikTok через приложение/сайт, без входа или через Google.",
    openAppOrSiteBtn: "App / Сайт ↗",
    openViaGoogleBtn: "Google ↗",
    openPreviewBtn: "Без входа",
    previewModalTitle: "Открытый просмотр без аккаунта",
    previewModalSub:
      "Публичная информация страницы салона без входа в соцсети:",
    previewOpenGoogle: "Открыть в Google ↗",
    previewOpenDirect: "Открыть App / Сайт ↗",
    formPhraseLeft: "Запрос",
    formPhraseStar: "✦",
    formPhraseRight: "Владельцу",
    formSub:
      "Запрос уходит в админ-панель владельца и в выбранный канал связи.",
    channelLabel: "Канал отправки",
    namePlaceholder: "Имя и фамилия",
    phonePlaceholder: "Телефон / WhatsApp (+994...)",
    messagePlaceholder: "Ваш запрос, время или филиал...",
    submitBtn: "Отправить владельцу",
    sentAlert: "Запрос отправлен владельцу!",
    historyPhraseLeft: "История",
    historyPhraseStar: "✦",
    historyPhraseRight: "Запросов",
    historyEmpty: "Запросов пока нет.",
    quickSelectHint: "В форму",
    conciergeHoursNote: "Ежедневно 09:00–21:30 · Синхрон с админкой",
    allBranches: "Все",
    totalLabel: "Всего",
    answeredLabel: "Ответы",
    replyPlaceholder: "Ответ...",
    replyBtn: "Ответить",
    pendingBadge: "Ждёт",
    answeredBadge: "Готово",
    ownerReplyPrefix: "Ответ",
    feedbackBtnLabel: "+ Отзыв",
    feedbackTitle: "Ваш Отзыв",
    feedbackDesc: "Оставьте короткий отзыв о филиалах.",
    feedbackName: "Имя и фамилия",
    feedbackBranchLabel: "Филиал",
    feedbackRating: "Оценка",
    feedbackNote: "Ваш отзыв...",
    feedbackSend: "Отправить",
    feedbackSent: "Спасибо! Отзыв передан владельцу.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  en: {
    nav: {
      home: "Home",
      salons: "Salons",
      services: "Services",
      specialists: "Experts",
      cards: "VIP Cards",
      guide: "Guide",
      contact: "Contact",
    },
    account: "Account",
    adminLink: "✦ Admin",
    closeAriaLabel: "Close",
    emailShortLabel: "Email",
    anonymousClient: "Guest",
    eyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Graceful Touch",
    heroPhraseStar: "✦",
    heroPhraseRight: "Contact Atelier",
    heroSub:
      "Click a branch card to open the real map, reach us via phone or WhatsApp, and send a direct inquiry to the salon owner.",
    mainHotlineLabel: "Owner · Direct Line",
    mainHotline: "+994 50 410 22 00",
    mainEmailLabel: "Owner · Email",
    mainEmail: "concierge@rosea-atelier.az",
    branchesPhraseLeft: "Branches",
    branchesPhraseStar: "✦",
    branchesPhraseRight: "Live Map",
    branchesSub: "Click any branch card to view its location on the map.",
    openMapLabel: "Open in Map ↗",
    callBtn: "Call",
    whatsappBtn: "WhatsApp",
    socialPhraseLeft: "Social",
    socialPhraseStar: "✦",
    socialPhraseRight: "Channels",
    socialSub:
      "Open Instagram, Facebook, and TikTok via app/site, no-login preview, or Google search.",
    openAppOrSiteBtn: "App / Site ↗",
    openViaGoogleBtn: "Google ↗",
    openPreviewBtn: "No Login",
    previewModalTitle: "Public Preview Without Login",
    previewModalSub:
      "Open salon social profile summary and links without requiring a social account:",
    previewOpenGoogle: "Open in Google ↗",
    previewOpenDirect: "Open App / Site ↗",
    formPhraseLeft: "Owner",
    formPhraseStar: "✦",
    formPhraseRight: "Inquiry",
    formSub:
      "Dispatches to the salon owner's admin inbox and your chosen WhatsApp/Email channel.",
    channelLabel: "Delivery channel",
    namePlaceholder: "Your Full Name",
    phonePlaceholder: "Phone / WhatsApp (+994...)",
    messagePlaceholder: "Your inquiry, preferred time, or branch...",
    submitBtn: "Send to Owner",
    sentAlert: "Inquiry delivered to owner inbox!",
    historyPhraseLeft: "Inquiry",
    historyPhraseStar: "✦",
    historyPhraseRight: "History",
    historyEmpty: "No inquiries sent yet.",
    quickSelectHint: "Select branch",
    conciergeHoursNote: "Daily 09:00–21:30 · Live admin inbox sync",
    allBranches: "All",
    totalLabel: "Total",
    answeredLabel: "Replied",
    replyPlaceholder: "Write reply...",
    replyBtn: "Reply",
    pendingBadge: "Pending",
    answeredBadge: "Answered",
    ownerReplyPrefix: "Reply",
    feedbackBtnLabel: "+ Review",
    feedbackTitle: "Greetings & Feedback",
    feedbackDesc: "Share a brief note about our branches or contact.",
    feedbackName: "Your Full Name",
    feedbackBranchLabel: "Select branch",
    feedbackRating: "Rating",
    feedbackNote: "Write your feedback...",
    feedbackSend: "Send",
    feedbackSent: "Thank you! Your feedback has been recorded.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  tr: {
    nav: {
      home: "Ana Sayfa",
      salons: "Salonlar",
      services: "Hizmetler",
      specialists: "Uzmanlar",
      cards: "VIP Kartlar",
      guide: "Rehber",
      contact: "İletişim",
    },
    account: "Hesabım",
    adminLink: "✦ Admin",
    closeAriaLabel: "Kapat",
    emailShortLabel: "E-posta",
    anonymousClient: "Misafir",
    eyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Zarif Dokunuş",
    heroPhraseStar: "✦",
    heroPhraseRight: "İletişim Stüdyosu",
    heroSub:
      "Haritayı açmak için şube kartına tıklayın, telefon ve WhatsApp ile ulaşın ve salon sahibine doğrudan talep gönderin.",
    mainHotlineLabel: "Sahip · Hat",
    mainHotline: "+994 50 410 22 00",
    mainEmailLabel: "Sahip · E-posta",
    mainEmail: "concierge@rosea-atelier.az",
    branchesPhraseLeft: "Şubelerimiz",
    branchesPhraseStar: "✦",
    branchesPhraseRight: "Gerçek Harita",
    branchesSub: "Haritada görmek için şube kartına tıklayın.",
    openMapLabel: "Haritada Aç ↗",
    callBtn: "Ara",
    whatsappBtn: "WhatsApp",
    socialPhraseLeft: "Sosyal",
    socialPhraseStar: "✦",
    socialPhraseRight: "Hesaplarımız",
    socialSub:
      "Instagram, Facebook ve TikTok hesaplarımızı app/site, hesapsız önizleme veya Google üzerinden görün.",
    openAppOrSiteBtn: "App / Site ↗",
    openViaGoogleBtn: "Google ↗",
    openPreviewBtn: "Hesapsız",
    previewModalTitle: "Hesapsız Açık Sayfa Görünümü",
    previewModalSub:
      "Sosyal medya hesabı olmadan salon sayfasının açık özeti ve bağlantıları:",
    previewOpenGoogle: "Google'da Aç ↗",
    previewOpenDirect: "App / Sitede Aç ↗",
    formPhraseLeft: "Sahibe",
    formPhraseStar: "✦",
    formPhraseRight: "Talep",
    formSub:
      "Talebiniz salon sahibinin admin paneline ve seçtiğiniz WhatsApp/E-posta kanalına iletilir.",
    channelLabel: "Gönderim kanalı",
    namePlaceholder: "Adınız Soyadınız",
    phonePlaceholder: "Telefon / WhatsApp (+994...)",
    messagePlaceholder: "Talebiniz, saat veya şube seçiminiz...",
    submitBtn: "Sahibe Gönder",
    sentAlert: "Talebiniz admin paneline düştü!",
    historyPhraseLeft: "Talep",
    historyPhraseStar: "✦",
    historyPhraseRight: "Geçmişi",
    historyEmpty: "Henüz talep gönderilmedi.",
    quickSelectHint: "Forma seç",
    conciergeHoursNote: "Her gün 09:00–21:30 · Admin panel senkronu",
    allBranches: "Tümü",
    totalLabel: "Toplam",
    answeredLabel: "Yanıtlı",
    replyPlaceholder: "Yanıt yazın...",
    replyBtn: "Yanıtla",
    pendingBadge: "Bekliyor",
    answeredBadge: "Yanıtlandı",
    ownerReplyPrefix: "Yanıt",
    feedbackBtnLabel: "+ Yorum",
    feedbackTitle: "Selamlar & Yorumunuz",
    feedbackDesc: "Şubelerimiz ve iletişim hakkında kısa görüşünüzü paylaşın.",
    feedbackName: "Adınız Soyadınız",
    feedbackBranchLabel: "Şube seçin",
    feedbackRating: "Puan",
    feedbackNote: "Yorumunuzu yazın...",
    feedbackSend: "Gönder",
    feedbackSent: "Teşekkür ederiz! Yorumunuz kaydedildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

const SOCIAL_CHANNELS: SocialChannelItem[] = [
  {
    key: "instagram",
    name: "Instagram",
    handle: "@rosea.atelier.baku",
    url: "https://www.instagram.com/",
    googleUrl:
      "https://www.google.com/search?q=" +
      encodeURIComponent("Rosēa Beauty Wellness Atelier Baku Instagram"),
    icon: "◎",
    bio: {
      az: "Port Baku, Nərimanov və Gənclik filiallarından saç, makiyaj, manikür və wellness baxım görüntüləri.",
      ru: "Образы укладки, макияжа, маникюра и спа-ухода из филиалов Порт Баку, Нариманов и Гянджлик.",
      en: "Hair, makeup, nail art, and wellness rituals across Port Baku, Narimanov, and Ganjlik branches.",
      tr: "Port Bakü, Nerimanov ve Gençlik şubelerinden saç, makyaj, manikür ve wellness görünümleri.",
    },
    highlights: {
      az: [
        "✦ Port Baku · Sahilboyu Studiya",
        "✦ Nərimanov · Park Yanı Filial",
        "✦ Gənclik · VIP & Hədiyyə Kartları",
      ],
      ru: [
        "✦ Порт Баку · Приморская студия",
        "✦ Нариманов · Филиал у парка",
        "✦ Гянджлик · VIP и подарочные карты",
      ],
      en: [
        "✦ Port Baku · Waterfront Atelier",
        "✦ Narimanov · Parkside Branch",
        "✦ Ganjlik · VIP & Gift Cards",
      ],
      tr: [
        "✦ Port Bakü · Sahil Şubesi",
        "✦ Nerimanov · Park Yanı Şube",
        "✦ Gençlik · VIP & Hediye Kartları",
      ],
    },
  },
  {
    key: "facebook",
    name: "Facebook",
    handle: "Rosēa Beauty Atelier",
    url: "https://www.facebook.com/",
    googleUrl:
      "https://www.google.com/search?q=" +
      encodeURIComponent("Rosēa Beauty Wellness Atelier Baku Facebook"),
    icon: "f",
    bio: {
      az: "Rəsmi salon elanları, xüsusi bayram paketləri, müştəri rəyləri və filial iş saatları.",
      ru: "Официальные новости салона, сезонные пакеты, отзывы гостей и часы работы филиалов.",
      en: "Official salon announcements, seasonal packages, guest reviews, and branch hours.",
      tr: "Resmi salon duyuruları, özel paketler, misafir yorumları ve şube çalışma saatleri.",
    },
    highlights: {
      az: [
        "✦ Hər gün 09:00 – 21:30 açıq xətt",
        "✦ Birbaşa WhatsApp və E-poçt dəstəyi",
        "✦ 3 filialda vahid xidmət keyfiyyəti",
      ],
      ru: [
        "✦ Ежедневно 09:00 – 21:30 на связи",
        "✦ Прямая поддержка в WhatsApp и E-mail",
        "✦ Единый стандарт в 3 филиалах",
      ],
      en: [
        "✦ Daily 09:00 – 21:30 concierge line",
        "✦ Direct WhatsApp & Email support",
        "✦ Unified care standards across 3 branches",
      ],
      tr: [
        "✦ Her gün 09:00 – 21:30 iletişim hattı",
        "✦ Doğrudan WhatsApp ve E-posta desteği",
        "✦ 3 şubede aynı hizmet kalitesi",
      ],
    },
  },
  {
    key: "tiktok",
    name: "TikTok",
    handle: "@rosea.baku",
    url: "https://www.tiktok.com/",
    googleUrl:
      "https://www.google.com/search?q=" +
      encodeURIComponent("Rosēa Beauty Wellness Atelier Baku TikTok"),
    icon: "♪",
    bio: {
      az: "Qısa pərdəarxası videolar, transformasiya anları və salon atmosferi.",
      ru: "Короткие закулисные ролики, преображения и атмосфера салона.",
      en: "Short behind-the-scenes clips, styling transformations, and studio atmosphere.",
      tr: "Kısa kamera arkası videoları, dönüşüm anları ve salon atmosferi.",
    },
    highlights: {
      az: [
        "✦ Stil və baxım transformasiyaları",
        "✦ Studiya interyeri və komanda",
        "✦ Tez yazılma və sorğu imkanı",
      ],
      ru: [
        "✦ Преображения и уход за волосами",
        "✦ Атмосфера и команда студии",
        "✦ Быстрая связь и запись",
      ],
      en: [
        "✦ Hair & beauty transformations",
        "✦ Atelier space & specialist team",
        "✦ Fast inquiry & booking flow",
      ],
      tr: [
        "✦ Saç ve bakım dönüşümleri",
        "✦ Stüdyo atmosferi ve ekip",
        "✦ Hızlı iletişim ve talep",
      ],
    },
  },
];

const SPARKLE_STARS = [
  { top: "12%", left: "6%", size: 11, delay: "0s" },
  { top: "22%", left: "91%", size: 13, delay: "0.7s" },
  { top: "38%", left: "3%", size: 10, delay: "1.4s" },
  { top: "56%", left: "94%", size: 12, delay: "2.1s" },
  { top: "74%", left: "8%", size: 11, delay: "1.1s" },
  { top: "86%", left: "88%", size: 10, delay: "2.6s" },
  { top: "48%", left: "50%", size: 9, delay: "1.8s" },
];

export default function ContactPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [selectedBranchId, setSelectedBranchId] = useState<string>("port-baku");
  const [clickedBranchId, setClickedBranchId] = useState<string | null>(
    "port-baku"
  );
  const [activeSocial, setActiveSocial] = useState<string>("instagram");
  const [previewChannel, setPreviewChannel] =
    useState<SocialChannelItem | null>(null);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);

  const [cardTilt, setCardTilt] = useState<
    Record<string, { rx: number; ry: number; gx: number; gy: number; active: boolean }>
  >({});

  const [senderName, setSenderName] = useState("");
  const [senderPhone, setSenderPhone] = useState("");
  const [senderBranch, setSenderBranch] = useState("Port Baku");
  const [deliveryChannel, setDeliveryChannel] = useState<"whatsapp" | "email">(
    "whatsapp"
  );
  const [senderMessage, setSenderMessage] = useState("");
  const [sentNotice, setSentNotice] = useState(false);
  const [historyItems, setHistoryItems] = useState<OwnerInquiry[]>([]);
  const [historyFilter, setHistoryFilter] = useState<string>("ALL");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [widgetPos, setWidgetPos] = useState<WidgetPos | null>(null);
  const [isWidgetDragging, setIsWidgetDragging] = useState(false);
  const [clientName, setClientName] = useState("");
  const [selectedModalBranchId, setSelectedModalBranchId] =
    useState("port-baku");
  const [rating, setRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  const widgetRef = useRef<HTMLButtonElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const burstTimersRef = useRef<Set<number>>(new Set());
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

  const syncInquiriesFromStorage = () => {
    try {
      const rawAdmin = localStorage.getItem(STORAGE_ADMIN_KEY);
      const rawHist = localStorage.getItem(STORAGE_INQUIRIES_KEY);
      const parsed: OwnerInquiry[] = rawAdmin
        ? JSON.parse(rawAdmin)
        : rawHist
        ? JSON.parse(rawHist)
        : [];
      setHistoryItems(parsed);
    } catch {
      // ignore parse errors
    }
  };

  const persistInquiries = (nextList: OwnerInquiry[]) => {
    setHistoryItems(nextList);
    try {
      localStorage.setItem(STORAGE_INQUIRIES_KEY, JSON.stringify(nextList));
      localStorage.setItem(STORAGE_ADMIN_KEY, JSON.stringify(nextList));
      window.dispatchEvent(new Event("rosea-inquiries-updated"));
      channelRef.current?.postMessage({ type: "SYNC_INQUIRIES", items: nextList });
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
      if (savedLang && UI_TEXT[savedLang]) {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }

    try {
      const savedPos = window.localStorage.getItem(FEEDBACK_POS_STORAGE_KEY);
      if (savedPos) {
        const parsed = JSON.parse(savedPos) as WidgetPos;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setWidgetPos(parsed);
        } else {
          const w = typeof window !== "undefined" ? window.innerWidth : 1280;
          const h = typeof window !== "undefined" ? window.innerHeight : 800;
          setWidgetPos({
            x: Math.max(16, w - 118),
            y: Math.min(Math.max(116, Math.round(h * 0.44)), h - 90),
          });
        }
      } else {
        const w = typeof window !== "undefined" ? window.innerWidth : 1280;
        const h = typeof window !== "undefined" ? window.innerHeight : 800;
        setWidgetPos({
          x: Math.max(16, w - 118),
          y: Math.min(Math.max(116, Math.round(h * 0.44)), h - 90),
        });
      }
    } catch {
      // ignore
    }

    syncInquiriesFromStorage();

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("rosea_owner_bridge");
      channelRef.current = bc;
      bc.onmessage = (ev) => {
        if (ev.data?.type === "SYNC_INQUIRIES" && Array.isArray(ev.data.items)) {
          setHistoryItems(ev.data.items);
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (
        e.key === STORAGE_ADMIN_KEY ||
        e.key === STORAGE_INQUIRIES_KEY ||
        e.key === null
      ) {
        syncInquiriesFromStorage();
      }
    };
    const onCustomUpdate = () => syncInquiriesFromStorage();

    window.addEventListener("storage", onStorage);
    window.addEventListener("rosea-inquiries-updated", onCustomUpdate);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("rosea-inquiries-updated", onCustomUpdate);
      channelRef.current?.close();
      burstTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      burstTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setWidgetPos((prev) => {
        if (!prev) return prev;
        const maxX = Math.max(12, window.innerWidth - 108);
        const maxY = Math.max(90, window.innerHeight - 70);
        return {
          x: Math.min(Math.max(12, prev.x), maxX),
          y: Math.min(Math.max(90, prev.y), maxY),
        };
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const spawnBurst = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-16), { id, x, y }]);
    const timer = window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
      burstTimersRef.current.delete(timer);
    }, 900);
    burstTimersRef.current.add(timer);
  };

  const handleCardMove = (key: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setCardTilt((prev) => ({
      ...prev,
      [key]: {
        rx: (0.5 - py) * 14,
        ry: (px - 0.5) * 16,
        gx: Math.round(px * 100),
        gy: Math.round(py * 100),
        active: true,
      },
    }));
  };

  const handleCardLeave = (key: string) => {
    setCardTilt((prev) => ({
      ...prev,
      [key]: { rx: 0, ry: 0, gx: 50, gy: 50, active: false },
    }));
  };

  const getCardTiltStyle = (key: string): React.CSSProperties => {
    const st = cardTilt[key] || { rx: 0, ry: 0, gx: 50, gy: 50, active: false };
    return {
      transform: st.active
        ? `perspective(1000px) translateY(-6px) scale(1.022) rotateX(${st.rx.toFixed(
            2
          )}deg) rotateY(${st.ry.toFixed(2)}deg)`
        : "perspective(1000px) translateY(0px) scale(1) rotateX(0deg) rotateY(0deg)",
      transition: st.active
        ? "transform 0.08s linear"
        : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)",
      "--gx": `${st.gx}%`,
      "--gy": `${st.gy}%`,
    } as React.CSSProperties;
  };

  const handleLangChange = (next: Lang) => {
    setLang(next);
    setLangOpen(false);
    try {
      localStorage.setItem("rosea_lang", next);
    } catch {
      // ignore
    }
  };

  const openRealMap = (branch: BranchContact) => {
    setSelectedBranchId(branch.id);
    setClickedBranchId(branch.id);
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      branch.mapQuery
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const openSocialPreview = (soc: SocialChannelItem) => {
    setActiveSocial(soc.key);
    setPreviewChannel(soc);
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || !senderMessage.trim()) return;

    const cleanName = senderName.trim();
    const cleanPhone = senderPhone.trim() || "+994 50 000 00 00";
    const cleanMsg = senderMessage.trim();
    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const newItem: OwnerInquiry = {
      id: `${Date.now()}`,
      name: cleanName,
      phone: cleanPhone,
      branch: senderBranch,
      channel: deliveryChannel === "whatsapp" ? "WhatsApp" : "E-mail",
      note: cleanMsg,
      time: now,
      status: "pending",
      ownerReply: "",
    };

    const nextHistory = [newItem, ...historyItems.slice(0, 14)];
    persistInquiries(nextHistory);

    const formattedSummary = `Rosēa Salon Sorğusu\nFilial: ${senderBranch}\nAd: ${cleanName}\nƏlaqə: ${cleanPhone}\nMesaj: ${cleanMsg}`;

    if (deliveryChannel === "whatsapp") {
      const waUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
        formattedSummary
      )}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    } else {
      const mailUrl = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(
        `Rosēa Sorğu · ${senderBranch} · ${cleanName}`
      )}&body=${encodeURIComponent(formattedSummary)}`;
      window.location.href = mailUrl;
    }

    setSenderName("");
    setSenderPhone("");
    setSenderMessage("");
    setSentNotice(true);
    const noticeTimer = window.setTimeout(() => setSentNotice(false), 3600);
    burstTimersRef.current.add(noticeTimer);
  };

  const handleOwnerReplySubmit = (id: string) => {
    const draft = (replyDrafts[id] || "").trim();
    if (!draft) return;

    const updated = historyItems.map((item) =>
      item.id === id
        ? { ...item, status: "answered" as const, ownerReply: draft }
        : item
    );
    persistInquiries(updated);
    setReplyDrafts((prev) => ({ ...prev, [id]: "" }));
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
    const w = rect.width || 88;
    const h = rect.height || 48;
    const maxX = Math.max(10, window.innerWidth - w - 10);
    const maxY = Math.max(88, window.innerHeight - h - 10);
    setWidgetPos({
      x: Math.min(Math.max(10, st.originX + dx), maxX),
      y: Math.min(Math.max(88, st.originY + dy), maxY),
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

  const t = UI_TEXT[lang];

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const branchObj =
      MODAL_BRANCH_OPTIONS.find((b) => b.id === selectedModalBranchId) ||
      MODAL_BRANCH_OPTIONS[0];

    const record: OwnerReviewRecord = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourcePage: "/contact",
      sourceLabel: t.nav.contact,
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

  const filteredInquiries =
    historyFilter === "ALL"
      ? historyItems
      : historyItems.filter((item) => item.branch === historyFilter);

  const answeredCount = historyItems.filter(
    (item) => item.status === "answered"
  ).length;

  const branchQuickCards = [
    { key: "Port Baku", phone: "+994 50 410 22 01", hours: "09:00–21:00" },
    { key: "Nərimanov", phone: "+994 50 410 22 02", hours: "09:30–21:00" },
    { key: "Gənclik", phone: "+994 50 410 22 03", hours: "09:00–21:30" },
  ];

  const navLinks = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm", active: false },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne", active: false },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: false },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: false },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm", active: false },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: false },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: true },
  ];

  const getBranchDisplayLabel = (key: string) =>
    BRANCH_KEY_LABELS[key]?.[lang] || key;

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable} lang-${lang}`}
      onClickCapture={spawnBurst}
    >
      <style jsx global>{`
        :root {
          --champagne: #f9f7f2;
          --champagne-warm: #e6d8bc;
          --sand-gold: #dfd0b0;
          --sand-deep: #cdb98e;
          --bronze-sand: #bfa472;
          --emerald: #183a32;
          --emerald-deep: #112a24;
          --emerald-rich: #1e463c;
          --gold: #c6a467;
          --gold-soft: #e6ca94;
          --gold-pale: #f3e2bc;
          --gold-cream: #fff2d4;
          --ink-on-champagne: #183a32;
          --ink-muted-champagne: #3d564f;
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
          background-color: var(--emerald-deep);
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 17px;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }

        .lang-ru .rosea-nav-link {
          font-size: 1.14rem;
          padding: 0 11px;
          letter-spacing: -0.1px;
        }

        .burst-layer {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 999;
        }

        .burst-ring {
          position: fixed;
          width: 26px;
          height: 26px;
          margin-left: -13px;
          margin-top: -13px;
          border-radius: 999px;
          border: 2px solid var(--gold-soft);
          box-shadow: 0 0 22px rgba(230, 202, 148, 0.85),
            inset 0 0 12px rgba(255, 242, 212, 0.5);
          animation: burstRingAnim 0.88s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-ring-halo {
          position: fixed;
          width: 16px;
          height: 16px;
          margin-left: -8px;
          margin-top: -8px;
          border-radius: 999px;
          border: 1.5px dashed var(--gold-cream);
          animation: burstHaloAnim 0.92s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-star {
          position: fixed;
          font-size: 1.3rem;
          color: var(--gold-cream);
          text-shadow: 0 0 14px rgba(230, 202, 148, 0.95);
          transform: translate(-50%, -50%);
          animation: burstStarAnim 0.9s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-star.b1 { --tx: -56px; --ty: -48px; --rot: -180deg; }
        .burst-star.b2 { --tx: 58px; --ty: -44px; --rot: 185deg; }
        .burst-star.b3 { --tx: -52px; --ty: 54px; --rot: -195deg; }
        .burst-star.b4 { --tx: 54px; --ty: 54px; --rot: 195deg; }
        .burst-star.b5 { --tx: 0px; --ty: -70px; --rot: 240deg; }
        .burst-star.b6 { --tx: 0px; --ty: 68px; --rot: -220deg; }
        .burst-star.b7 { --tx: -72px; --ty: 4px; --rot: -165deg; }
        .burst-star.b8 { --tx: 72px; --ty: 6px; --rot: 165deg; }

        @keyframes burstRingAnim {
          0% { transform: scale(0.25); opacity: 1; }
          100% { transform: scale(6.2); opacity: 0; }
        }

        @keyframes burstHaloAnim {
          0% { transform: scale(0.2) rotate(0deg); opacity: 0.9; }
          100% { transform: scale(4.8) rotate(140deg); opacity: 0; }
        }

        @keyframes burstStarAnim {
          0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.6) rotate(var(--rot)); opacity: 0; }
        }

        @keyframes floatDrift {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(5deg); }
        }

        @keyframes sparkleTwinkle {
          0%, 100% { transform: scale(0.72) rotate(0deg); opacity: 0.3; }
          50% { transform: scale(1.55) rotate(60deg); opacity: 1; }
        }

        @keyframes auraDrift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.55; }
          50% { transform: translate3d(36px, -26px, 0) scale(1.22); opacity: 0.95; }
        }

        @keyframes fadeUpSoft {
          from { opacity: 0; transform: translateY(16px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @keyframes cardClickPop {
          0% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(230, 202, 148, 0.95), 0 16px 32px rgba(0, 0, 0, 0.28);
          }
          45% {
            transform: scale(1.032) translateY(-6px);
            box-shadow: 0 0 0 12px rgba(230, 202, 148, 0.35), 0 28px 50px rgba(198, 164, 103, 0.5);
          }
          100% {
            transform: scale(1) translateY(0);
            box-shadow: 0 0 0 2.5px rgba(230, 202, 148, 0.85), 0 18px 36px rgba(0, 0, 0, 0.3);
          }
        }

        @keyframes goldShimmerWave {
          0%, 100% { background-position: 0% center; }
          50% { background-position: 100% center; }
        }

        @keyframes activeNavGoldGlow {
          0%, 100% {
            background-position: 0% center;
            box-shadow: 0 0 16px rgba(235, 204, 138, 0.7), 0 4px 14px rgba(0, 0, 0, 0.32), inset 0 1px 1px rgba(255, 255, 255, 0.75);
          }
          50% {
            background-position: 100% center;
            box-shadow: 0 0 28px rgba(255, 232, 176, 0.98), 0 6px 20px rgba(198, 164, 103, 0.65), inset 0 1px 2px rgba(255, 255, 255, 0.95);
          }
        }

        @keyframes starPulse {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.85; }
          50% { transform: scale(1.3) rotate(35deg); opacity: 1; }
        }

        @keyframes sheenSweep {
          0%, 62% { left: -120%; opacity: 0; }
          75% { opacity: 0.85; }
          100% { left: 155%; opacity: 0; }
        }

        @keyframes popIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }

        .rosea-header {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 68px;
          z-index: 120;
          background: rgba(24, 58, 50, 0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(198, 164, 103, 0.36);
          padding: 0 3%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          box-shadow: 0 8px 26px rgba(0, 0, 0, 0.24);
          overflow: visible;
        }

        .rosea-brand {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.45rem;
          color: var(--champagne);
          text-decoration: none;
          line-height: 1;
          white-space: nowrap;
          flex-shrink: 0;
          transition: transform 0.3s ease;
        }

        .rosea-brand:hover { transform: scale(1.06); }
        .rosea-brand span { color: var(--gold); }

        .rosea-nav {
          min-width: 0;
        }

        .rosea-nav ul {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: nowrap;
        }

        .rosea-nav-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 40px;
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.24rem;
          font-weight: 700;
          letter-spacing: 0.2px;
          padding: 0 13px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.04);
          border: 1px solid rgba(198, 164, 103, 0.28);
          transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .rosea-nav-link:hover {
          transform: translateY(-2px) scale(1.03);
          background: rgba(198, 164, 103, 0.18);
          border-color: var(--gold-soft);
          box-shadow: 0 6px 18px rgba(198, 164, 103, 0.28);
        }

        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--champagne); }
        .nav-g-sand { color: var(--sand-gold); }

        .rosea-nav-link.is-active {
          color: var(--emerald-deep);
          background: linear-gradient(120deg, #fff4d6 0%, var(--gold-soft) 35%, var(--gold) 65%, #fff6de 100%);
          background-size: 220% auto;
          border: 1.5px solid #fff5dc;
          transform: translateY(-1px);
          animation: activeNavGoldGlow 3s ease-in-out infinite;
        }

        .active-nav-star {
          font-size: 0.85rem;
          line-height: 1;
          color: var(--emerald-deep);
          flex-shrink: 0;
          animation: starPulse 2.4s ease-in-out infinite;
        }

        .rosea-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          position: relative;
          z-index: 150;
        }

        .lang-wrap {
          position: relative;
          z-index: 160;
        }

        .lang-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          height: 38px;
          min-width: 72px;
          background: linear-gradient(135deg, rgba(17, 42, 36, 0.98), rgba(24, 58, 50, 0.98));
          border: 1px solid rgba(230, 202, 148, 0.55);
          border-radius: 999px;
          color: var(--gold-soft);
          font-weight: 700;
          font-size: 0.98rem;
          letter-spacing: 0.6px;
          padding: 0 13px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.25s ease;
        }

        .lang-btn:hover {
          transform: translateY(-1px);
          border-color: var(--gold-cream);
          color: #fff3d6;
        }

        .lang-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 78px;
          background: rgba(17, 42, 36, 0.99);
          border: 1.5px solid rgba(230, 202, 148, 0.6);
          border-radius: 14px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          box-shadow: 0 16px 34px rgba(0, 0, 0, 0.52);
          z-index: 260;
        }

        .lang-item {
          border: none;
          background: transparent;
          color: var(--champagne);
          font-weight: 700;
          font-size: 0.96rem;
          padding: 7px 12px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          white-space: nowrap;
        }

        .lang-item:hover {
          background: rgba(198, 164, 103, 0.18);
          color: var(--gold-soft);
        }

        .lang-item.selected {
          background: rgba(198, 164, 103, 0.28);
          color: #fff2d4;
          font-weight: 700;
        }

        .account-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          height: 38px;
          text-decoration: none;
          font-size: 1.02rem;
          font-weight: 700;
          color: var(--emerald);
          background: var(--gold-soft);
          padding: 0 15px;
          border-radius: 999px;
          white-space: nowrap;
          transition: transform 0.25s ease, background 0.25s ease;
        }

        .account-pill:hover {
          transform: translateY(-2px) scale(1.03);
          background: var(--gold-cream);
        }

        .mobile-toggle {
          display: none;
          background: var(--emerald-deep);
          border: 1px solid rgba(198, 164, 103, 0.5);
          border-radius: 8px;
          padding: 5px 11px;
          font-size: 1.35rem;
          color: var(--gold-soft);
          cursor: pointer;
        }

        .atelier-shimmer-hero {
          position: relative;
          display: block;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(3.3rem, 5.5vw, 4.85rem);
          font-weight: 400;
          line-height: 1.15;
          padding: 0 14px 8px;
          background: linear-gradient(115deg, #f9f7f2 0%, #fff2d4 28%, #e6ca94 52%, #c6a467 76%, #fff6de 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 3px 14px rgba(230, 202, 148, 0.35));
          animation: goldShimmerWave 5s ease-in-out infinite;
          overflow-wrap: anywhere;
        }

        .atelier-shimmer-hero::after {
          content: "";
          position: absolute;
          left: 6%;
          bottom: 0;
          width: 88%;
          height: 1.5px;
          background: linear-gradient(90deg, transparent, rgba(230, 202, 148, 0.92), var(--gold), rgba(230, 202, 148, 0.92), transparent);
        }

        .atelier-shimmer-sec {
          position: relative;
          display: inline-flex;
          align-items: center;
          flex-wrap: nowrap;
          max-width: 100%;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.75rem, 4.4vw, 3.85rem);
          font-weight: 400;
          line-height: 1.12;
          padding: 0 10px 6px;
          background: linear-gradient(115deg, #f9f7f2 0%, #ebd098 30%, #c6a467 52%, #fff2d4 75%, #e6ca94 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 2px 12px rgba(230, 202, 148, 0.28));
          animation: goldShimmerWave 5s ease-in-out infinite;
          white-space: nowrap;
        }

        .atelier-shimmer-sec::after {
          content: "";
          position: absolute;
          left: 8%;
          bottom: 0;
          width: 84%;
          height: 1.5px;
          background: linear-gradient(90deg, transparent, rgba(230, 202, 148, 0.85), var(--gold), rgba(230, 202, 148, 0.85), transparent);
        }

        .atelier-shimmer-dark {
          position: relative;
          display: inline-flex;
          align-items: center;
          flex-wrap: nowrap;
          max-width: 100%;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.5rem, 3.9vw, 3.5rem);
          font-weight: 400;
          line-height: 1.12;
          padding: 0 8px 6px;
          background: linear-gradient(115deg, #183a32 0%, #8d6620 30%, #c6a467 54%, #1e463c 78%, #183a32 100%);
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: goldShimmerWave 5s ease-in-out infinite;
          white-space: nowrap;
        }

        .star-ornament {
          font-family: var(--font-cormorant), serif;
          -webkit-text-fill-color: var(--gold);
          color: var(--gold);
          font-size: 0.6em;
          margin: 0 7px;
          display: inline-block;
          vertical-align: middle;
          animation: starPulse 2.8s ease-in-out infinite;
        }

        .star-ornament-light {
          font-family: var(--font-cormorant), serif;
          -webkit-text-fill-color: var(--gold-soft);
          color: var(--gold-soft);
          font-size: 0.6em;
          margin: 0 7px;
          display: inline-block;
          vertical-align: middle;
          animation: starPulse 2.8s ease-in-out infinite;
        }

        .contact-stage {
          position: relative;
          min-height: 100vh;
          background:
            radial-gradient(circle at 14% 14%, rgba(230, 216, 188, 0.24), transparent 46%),
            radial-gradient(circle at 86% 24%, rgba(198, 164, 103, 0.28), transparent 48%),
            radial-gradient(circle at 50% 85%, rgba(222, 193, 136, 0.18), transparent 54%),
            linear-gradient(160deg, var(--emerald-rich) 0%, var(--emerald) 48%, var(--emerald-deep) 100%);
          padding-top: 68px;
        }

        .ambient-orb {
          position: fixed;
          border-radius: 999px;
          pointer-events: none;
          z-index: 0;
          filter: blur(48px);
          animation: auraDrift 7.5s ease-in-out infinite;
        }

        .ambient-orb.one {
          width: 360px;
          height: 360px;
          top: 15%;
          left: 4%;
          background: radial-gradient(circle, rgba(230, 202, 148, 0.26), transparent 72%);
        }

        .ambient-orb.two {
          width: 420px;
          height: 420px;
          bottom: 12%;
          right: 4%;
          background: radial-gradient(circle, rgba(198, 164, 103, 0.28), transparent 72%);
          animation-delay: -3.7s;
        }

        .sparkle-star {
          position: fixed;
          border-radius: 2px;
          background: linear-gradient(135deg, var(--gold-cream), var(--gold-soft));
          box-shadow: 0 0 16px rgba(230, 202, 148, 0.95);
          pointer-events: none;
          z-index: 0;
          animation: sparkleTwinkle 3.2s ease-in-out infinite;
        }

        .contact-main {
          position: relative;
          z-index: 1;
          max-width: 1340px;
          margin: 0 auto;
          padding: 26px 4% 64px;
          display: flex;
          flex-direction: column;
          gap: 32px;
          animation: fadeUpSoft 0.45s ease both;
        }

        .contact-hero {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          min-width: 0;
          background: linear-gradient(145deg, rgba(30, 70, 60, 0.96) 0%, rgba(17, 42, 36, 0.98) 100%);
          color: var(--champagne);
          border: 1.5px solid rgba(230, 202, 148, 0.75);
          border-radius: 26px;
          padding: 28px 32px;
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
          align-items: center;
          gap: 24px;
          box-shadow: 0 24px 52px rgba(0, 0, 0, 0.36), 0 0 34px rgba(222, 193, 136, 0.22);
          will-change: transform;
        }

        .contact-hero::before,
        .branch-card::before,
        .social-card::before,
        .emerald-panel::before,
        .champagne-panel::before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(255, 242, 212, 0.26), transparent 55%);
          pointer-events: none;
          z-index: 1;
        }

        .contact-hero::after,
        .branch-card::after,
        .social-card::after {
          content: "";
          position: absolute;
          top: -60%;
          left: -120%;
          width: 60%;
          height: 220%;
          background: linear-gradient(90deg, transparent, rgba(230, 202, 148, 0.35), transparent);
          transform: rotate(22deg);
          animation: sheenSweep 6.5s ease-in-out infinite;
          pointer-events: none;
          z-index: 2;
        }

        .contact-hero > *,
        .branch-card > *,
        .social-card > *,
        .emerald-panel > *,
        .champagne-panel > * {
          position: relative;
          z-index: 3;
          min-width: 0;
        }

        .hero-eyebrow {
          font-size: 0.98rem;
          font-weight: 700;
          letter-spacing: 2.2px;
          text-transform: uppercase;
          color: var(--gold-soft);
          margin-bottom: 6px;
          line-height: 1.35;
          overflow-wrap: anywhere;
        }

        .hero-sub {
          font-size: 1.15rem;
          line-height: 1.64;
          color: var(--champagne);
          opacity: 0.95;
          margin-top: 9px;
          max-width: 700px;
          overflow-wrap: anywhere;
        }

        .owner-badges {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          width: 100%;
        }

        .owner-badge-link {
          text-decoration: none;
          background: linear-gradient(145deg, rgba(249, 247, 242, 0.1), rgba(230, 202, 148, 0.16));
          color: var(--champagne);
          border: 1px solid rgba(230, 202, 148, 0.68);
          border-radius: 18px;
          padding: 13px 15px;
          min-height: 86px;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 4px;
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.24);
          transition: transform 0.25s ease, border-color 0.25s ease, background 0.25s ease;
        }

        .owner-badge-link:hover {
          transform: translateY(-4px) scale(1.02);
          border-color: var(--gold-cream);
          background: linear-gradient(145deg, rgba(249, 247, 242, 0.18), rgba(230, 202, 148, 0.24));
        }

        .sec-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
          min-width: 0;
        }

        .sec-sub {
          font-size: 1.14rem;
          color: var(--sand-gold);
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .branches-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .branch-card {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          min-width: 0;
          background: linear-gradient(155deg, rgba(249, 247, 242, 0.97), rgba(223, 208, 176, 0.92));
          color: var(--ink-on-champagne);
          border: 1.5px solid rgba(198, 164, 103, 0.72);
          border-radius: 22px;
          padding: 20px 22px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 14px;
          cursor: pointer;
          box-shadow: 0 16px 34px rgba(0, 0, 0, 0.28);
          will-change: transform;
        }

        .branch-card.selected {
          border-color: var(--gold-soft);
          box-shadow: 0 0 0 2.5px rgba(230, 202, 148, 0.82), 0 22px 42px rgba(0, 0, 0, 0.34);
        }

        .branch-card.pressed {
          animation: cardClickPop 0.58s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .branch-clear-name {
          font-family: var(--font-cormorant), serif;
          font-size: 2.02rem;
          font-weight: 700;
          font-style: italic;
          color: var(--emerald);
          line-height: 1.15;
          overflow-wrap: anywhere;
        }

        .branch-district-pill {
          display: inline-block;
          max-width: 100%;
          font-size: 0.96rem;
          font-weight: 700;
          color: var(--champagne);
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          border: 1px solid rgba(222, 193, 136, 0.55);
          padding: 4px 12px;
          border-radius: 999px;
          margin-top: 6px;
          line-height: 1.25;
          overflow-wrap: anywhere;
        }

        .branch-meta {
          font-size: 1.07rem;
          color: var(--ink-muted-champagne);
          line-height: 1.58;
          overflow-wrap: anywhere;
        }

        .map-pill-btn {
          font-size: 1rem;
          font-weight: 700;
          color: var(--champagne);
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          border: 1px solid rgba(222, 193, 136, 0.72);
          padding: 7px 14px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          max-width: 100%;
          line-height: 1.25;
          transition: transform 0.22s ease, box-shadow 0.22s ease;
        }

        .branch-card:hover .map-pill-btn {
          transform: translateX(3px);
          box-shadow: 0 0 14px rgba(198, 164, 103, 0.45);
        }

        .branch-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .gold-action-btn {
          text-decoration: none;
          border: 1px solid rgba(222, 193, 136, 0.85);
          background: linear-gradient(135deg, var(--gold), var(--gold-soft));
          color: var(--emerald-deep);
          border-radius: 999px;
          padding: 7px 14px;
          font-size: 0.96rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.22s ease, box-shadow 0.22s ease;
        }

        .gold-action-btn:hover {
          transform: translateY(-2px) scale(1.04);
          box-shadow: 0 6px 16px rgba(198, 164, 103, 0.45);
        }

        .emerald-action-btn {
          text-decoration: none;
          border: 1px solid rgba(24, 58, 50, 0.45);
          background: rgba(24, 58, 50, 0.12);
          color: var(--emerald);
          border-radius: 999px;
          padding: 7px 14px;
          font-size: 0.96rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.22s ease, background 0.22s ease;
        }

        .emerald-action-btn:hover {
          transform: translateY(-2px) scale(1.04);
          background: rgba(24, 58, 50, 0.2);
        }

        .social-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
        }

        .social-card {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          min-width: 0;
          background: linear-gradient(155deg, var(--emerald-rich), var(--emerald-deep));
          color: var(--champagne);
          border: 1.5px solid rgba(198, 164, 103, 0.62);
          border-radius: 20px;
          padding: 16px 18px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.28);
          will-change: transform;
        }

        .social-card.active-social {
          background: linear-gradient(135deg, var(--champagne), var(--gold-soft));
          color: var(--emerald-deep);
          border-color: var(--gold-cream);
          box-shadow: 0 18px 36px rgba(198, 164, 103, 0.35);
        }

        .social-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          cursor: pointer;
          min-width: 0;
        }

        .social-icon-badge {
          width: 42px;
          height: 42px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--gold), var(--gold-soft));
          color: var(--emerald-deep);
          font-weight: 700;
          font-size: 1.28rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          animation: floatDrift 3.6s ease-in-out infinite;
          box-shadow: 0 0 16px rgba(230, 202, 148, 0.45);
        }

        .social-card.active-social .social-icon-badge {
          background: var(--emerald);
          color: var(--gold-soft);
        }

        .social-actions-row {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }

        .social-app-btn {
          text-decoration: none;
          border: 1px solid rgba(230, 202, 148, 0.85);
          background: linear-gradient(135deg, var(--gold), var(--gold-soft));
          color: var(--emerald-deep);
          border-radius: 999px;
          padding: 6px 11px;
          font-size: 0.9rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .social-app-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 14px rgba(198, 164, 103, 0.4);
        }

        .social-google-btn {
          text-decoration: none;
          border: 1px solid rgba(230, 202, 148, 0.65);
          background: rgba(17, 42, 36, 0.75);
          color: var(--gold-soft);
          border-radius: 999px;
          padding: 6px 11px;
          font-size: 0.9rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 3px;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .social-google-btn:hover {
          transform: translateY(-2px);
          background: rgba(17, 42, 36, 0.95);
        }

        .social-card.active-social .social-google-btn {
          background: var(--emerald);
          color: var(--gold-soft);
          border-color: var(--emerald);
        }

        .preview-card-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 12px 0 18px;
        }

        .preview-highlight-item {
          padding: 10px 13px;
          border-radius: 12px;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.35);
          font-size: 1.04rem;
          color: var(--champagne);
          overflow-wrap: anywhere;
        }

        .preview-modal-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .lower-split {
          display: grid;
          grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
          gap: 20px;
          align-items: stretch;
        }

        .emerald-panel {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          min-width: 0;
          background: linear-gradient(155deg, var(--emerald-rich), var(--emerald-deep));
          color: var(--champagne);
          border: 1.5px solid rgba(198, 164, 103, 0.75);
          border-radius: 24px;
          padding: 24px 26px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.36);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .champagne-panel {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          min-width: 0;
          background: linear-gradient(155deg, rgba(249, 247, 242, 0.98), rgba(223, 208, 176, 0.92));
          color: var(--ink-on-champagne);
          border: 1.5px solid rgba(198, 164, 103, 0.75);
          border-radius: 24px;
          padding: 22px 24px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.34);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .history-top-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .history-kpis {
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
        }

        .history-kpi-pill {
          background: linear-gradient(135deg, var(--emerald), var(--emerald-deep));
          color: var(--gold-soft);
          border: 1px solid rgba(198, 164, 103, 0.65);
          border-radius: 999px;
          padding: 4px 12px;
          font-size: 0.94rem;
          font-weight: 700;
          white-space: nowrap;
        }

        .history-filter-row {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .history-filter-btn {
          border: 1px solid rgba(24, 58, 50, 0.28);
          background: rgba(24, 58, 50, 0.08);
          color: var(--emerald);
          border-radius: 999px;
          padding: 5px 12px;
          font-size: 0.94rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .history-filter-btn.active {
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--gold-soft);
          border-color: var(--emerald);
        }

        .history-fill-stack {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          gap: 10px;
          min-height: 0;
        }

        .branch-quick-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .branch-quick-tile {
          background: linear-gradient(145deg, var(--emerald), var(--emerald-deep));
          color: var(--champagne);
          border: 1px solid rgba(198, 164, 103, 0.6);
          border-radius: 14px;
          padding: 11px;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 3px;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .branch-quick-tile:hover {
          transform: translateY(-2px);
          border-color: var(--gold-soft);
        }

        .branch-quick-title {
          font-size: 1rem;
          font-weight: 700;
          color: var(--gold-soft);
          line-height: 1.25;
        }

        .branch-quick-sub {
          font-size: 0.9rem;
          color: var(--sand-gold);
          line-height: 1.25;
        }

        .branch-quick-hours {
          font-size: 0.85rem;
          color: var(--champagne);
          opacity: 0.9;
          line-height: 1.25;
        }

        .branch-quick-tag {
          font-size: 0.84rem;
          font-weight: 700;
          color: var(--gold-cream);
          margin-top: 2px;
          line-height: 1.25;
        }

        .history-concierge-strip {
          background: rgba(24, 58, 50, 0.08);
          border: 1px dashed rgba(24, 58, 50, 0.28);
          border-radius: 12px;
          padding: 8px 12px;
          font-size: 0.94rem;
          font-weight: 600;
          color: var(--emerald);
          text-align: center;
          line-height: 1.35;
        }

        .fancy-label {
          display: block;
          font-size: 0.98rem;
          font-weight: 700;
          letter-spacing: 0.4px;
          color: var(--gold-soft);
          margin-bottom: 6px;
        }

        .fancy-input,
        .fancy-select,
        .fancy-textarea {
          width: 100%;
          min-width: 0;
          background: rgba(17, 42, 36, 0.82);
          color: var(--champagne);
          border: 1px solid rgba(222, 193, 136, 0.48);
          border-radius: 14px;
          padding: 10px 14px;
          font-size: 1.06rem;
          font-weight: 500;
          outline: none;
          transition: border-color 0.22s ease, box-shadow 0.22s ease;
        }

        .fancy-input:focus,
        .fancy-select:focus,
        .fancy-textarea:focus {
          border-color: var(--gold-cream);
          box-shadow: 0 0 0 3px rgba(230, 202, 148, 0.22);
        }

        .channel-pills {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .channel-pill {
          border: 1px solid rgba(222, 193, 136, 0.48);
          background: rgba(249, 247, 242, 0.08);
          color: var(--champagne);
          border-radius: 999px;
          padding: 7px 14px;
          font-size: 0.95rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
        }

        .channel-pill:hover {
          transform: translateY(-2px);
        }

        .channel-pill.active-ch {
          background: linear-gradient(135deg, var(--gold-cream), var(--gold-soft));
          color: var(--emerald-deep);
          border-color: var(--gold-cream);
          box-shadow: 0 0 16px rgba(230, 202, 148, 0.45);
        }

        .owner-send-btn {
          border: 1.5px solid var(--gold-cream);
          background: linear-gradient(135deg, var(--gold-pale) 0%, var(--gold-soft) 50%, var(--gold) 100%);
          color: var(--emerald-deep);
          border-radius: 999px;
          padding: 10px 22px;
          font-size: 1.04rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28), 0 0 18px rgba(230, 202, 148, 0.4);
          transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease;
        }

        .owner-send-btn:hover {
          transform: translateY(-3px) scale(1.04);
          box-shadow: 0 12px 26px rgba(0, 0, 0, 0.36), 0 0 28px rgba(235, 204, 138, 0.75);
        }

        .owner-send-btn:active {
          transform: scale(0.96);
        }

        .inquiry-card {
          background: linear-gradient(135deg, var(--emerald), var(--emerald-deep));
          color: var(--champagne);
          border: 1px solid rgba(198, 164, 103, 0.62);
          border-radius: 15px;
          padding: 12px 14px;
          animation: fadeUpSoft 0.28s ease both;
        }

        .status-tag {
          font-size: 0.88rem;
          font-weight: 700;
          padding: 2px 10px;
          border-radius: 999px;
          white-space: nowrap;
        }

        .status-tag.pending {
          background: rgba(230, 202, 148, 0.22);
          color: var(--gold-soft);
          border: 1px solid rgba(230, 202, 148, 0.5);
        }

        .status-tag.answered {
          background: rgba(110, 214, 166, 0.2);
          color: #a7f3d0;
          border: 1px solid rgba(110, 214, 166, 0.45);
        }

        .reply-box-row {
          display: flex;
          gap: 7px;
          margin-top: 8px;
        }

        .reply-mini-input {
          flex: 1;
          min-width: 0;
          background: rgba(249, 247, 242, 0.1);
          color: var(--champagne);
          border: 1px solid rgba(230, 202, 148, 0.42);
          border-radius: 11px;
          padding: 7px 11px;
          font-size: 0.96rem;
          outline: none;
        }

        .reply-mini-btn {
          border: 1px solid var(--gold-soft);
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-deep);
          border-radius: 11px;
          padding: 7px 14px;
          font-size: 0.96rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
        }

        .owner-bridge-bar {
          margin-top: auto;
          background: linear-gradient(135deg, var(--emerald), var(--emerald-deep));
          border: 1px solid rgba(198, 164, 103, 0.68);
          border-radius: 14px;
          padding: 11px 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }

        .bridge-pill-link {
          text-decoration: none;
          font-size: 0.96rem;
          font-weight: 700;
          padding: 6px 13px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--gold-pale), var(--gold-soft));
          color: var(--emerald-deep);
          border: 1px solid var(--gold-cream);
          white-space: nowrap;
        }

        .bridge-ghost-link {
          text-decoration: none;
          font-size: 0.96rem;
          font-weight: 700;
          padding: 6px 13px;
          border-radius: 999px;
          background: rgba(249, 247, 242, 0.1);
          color: var(--gold-soft);
          border: 1px solid rgba(230, 202, 148, 0.5);
          white-space: nowrap;
        }

        .floating-review-btn {
          position: fixed;
          z-index: 140;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 10px 19px;
          border-radius: 999px;
          border: 1.5px solid var(--gold-soft);
          background: linear-gradient(
            135deg,
            var(--champagne-warm) 0%,
            var(--sand-gold) 55%,
            var(--gold) 100%
          );
          color: var(--emerald-deep);
          font-family: var(--font-cormorant), serif;
          font-size: 1.38rem;
          font-weight: 700;
          letter-spacing: 0.4px;
          white-space: nowrap;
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
          z-index: 220;
          background: rgba(17, 42, 36, 0.74);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
          animation: popIn 0.2s ease;
        }

        .feedback-box {
          position: relative;
          width: 100%;
          max-width: 690px;
          max-height: 88vh;
          overflow-y: auto;
          background: linear-gradient(
            145deg,
            rgba(24, 58, 50, 0.98) 0%,
            rgba(17, 42, 36, 0.99) 100%
          );
          color: var(--champagne-warm);
          border: 1.5px solid rgba(198, 164, 103, 0.75);
          border-radius: 24px;
          padding: 25px 28px 23px;
          box-shadow: 0 22px 50px rgba(0, 0, 0, 0.52);
          animation: popIn 0.26s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .close-modal-btn {
          position: absolute;
          top: 14px;
          right: 14px;
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: 1px solid rgba(198, 164, 103, 0.55);
          background: rgba(223, 208, 176, 0.12);
          color: var(--sand-gold);
          font-size: 1.04rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .close-modal-btn:hover {
          background: var(--gold);
          color: var(--emerald-deep);
          transform: rotate(90deg);
        }

        .feedback-title {
          font-family: var(--font-cormorant), serif;
          font-size: 2.55rem;
          font-weight: 700;
          color: var(--gold);
          margin-bottom: 5px;
          padding-right: 40px;
          line-height: 1.12;
          overflow-wrap: anywhere;
        }

        .feedback-desc {
          font-size: 1.14rem;
          line-height: 1.48;
          color: var(--sand-gold);
          margin-bottom: 14px;
          overflow-wrap: anywhere;
        }

        .feedback-form {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }

        .field-col {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field-lbl {
          font-size: 1rem;
          font-weight: 700;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          color: var(--sand-gold);
        }

        .field-ctrl,
        .field-area {
          width: 100%;
          background: linear-gradient(
            135deg,
            var(--sand-deep) 0%,
            var(--bronze-sand) 100%
          );
          border: 1.5px solid var(--gold);
          border-radius: 12px;
          padding: 10px 14px;
          color: var(--emerald-deep);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 1.12rem;
          font-weight: 600;
          outline: none;
        }

        .field-area {
          min-height: 86px;
          resize: vertical;
        }

        .branch-selector-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .stars-group {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .branch-choice-btn,
        .star-chip {
          padding: 8px 14px;
          border-radius: 999px;
          border: 1px solid var(--gold-soft);
          background: var(--sand-gold);
          color: var(--emerald-deep);
          font-size: 1.04rem;
          font-weight: 700;
          white-space: nowrap;
          text-align: center;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .branch-choice-btn.active,
        .star-chip.active {
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          box-shadow: 0 5px 14px rgba(198, 164, 103, 0.38);
        }

        .send-btn {
          justify-self: start;
          padding: 10px 26px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-deep);
          font-size: 1.12rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
        }

        .sent-note {
          background: rgba(198, 164, 103, 0.22);
          border: 1px solid var(--gold);
          color: var(--champagne-warm);
          border-radius: 12px;
          padding: 10px 14px;
          font-size: 1.06rem;
        }

        .rosea-footer {
          position: relative;
          z-index: 1;
          border-top: 1px solid rgba(198, 164, 103, 0.45);
          background: var(--emerald-deep);
          color: var(--sand-gold);
          padding: 19px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          font-size: 1.04rem;
        }

        .rosea-footer-group {
          display: flex;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
        }

        .rosea-footer-social-item {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }

        .rosea-footer-social-item a,
        .rosea-footer-preview-btn {
          color: var(--gold-soft);
          text-decoration: none;
          font-weight: 600;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 0.98rem;
          white-space: nowrap;
          opacity: 0.95;
        }

        .rosea-footer-preview-btn:hover {
          text-decoration: underline;
        }

        @media (max-width: 1180px) {
          .rosea-nav { display: none; }
          .rosea-nav.open {
            display: block;
            position: fixed;
            top: 68px;
            left: 0;
            width: 100%;
            background: var(--emerald);
            padding: 18px 6%;
            border-bottom: 1px solid rgba(198, 164, 103, 0.35);
            overflow: visible;
          }
          .rosea-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .mobile-toggle { display: inline-block; }
          .contact-hero,
          .branches-grid,
          .social-grid,
          .lower-split {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .owner-badges,
          .branch-quick-grid,
          .branch-selector-grid { grid-template-columns: 1fr; }
          .feedback-box { padding: 20px 18px; }
        }
      `}</style>

      <div className="burst-layer" aria-hidden="true">
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            <span className="burst-ring" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-ring-halo" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-star b1" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b2" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b3" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b4" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b5" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b6" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b7" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b8" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
          </React.Fragment>
        ))}
      </div>

      <header className="rosea-header">
        <Link href="/" className="rosea-brand">
          Ros<span>ē</span>a
        </Link>

        <nav className={`rosea-nav ${menuOpen ? "open" : ""}`}>
          <ul>
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={item.active ? "page" : undefined}
                  className={`rosea-nav-link ${item.tone} ${
                    item.active ? "is-active" : ""
                  }`}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.active && (
                    <span className="active-nav-star" aria-hidden="true">
                      ✦
                    </span>
                  )}
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="rosea-actions">
          <div className="lang-wrap" ref={langRef}>
            <button
              type="button"
              className="lang-btn"
              onClick={(e) => {
                e.stopPropagation();
                setLangOpen((p) => !p);
              }}
              aria-expanded={langOpen}
              aria-label="Language"
            >
              <span>{lang.toUpperCase()}</span>
              <span>▾</span>
            </button>
            {langOpen && (
              <div
                className="lang-dropdown"
                role="menu"
                onClick={(e) => e.stopPropagation()}
              >
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={lang === opt.code}
                    className={`lang-item ${
                      lang === opt.code ? "selected" : ""
                    }`}
                    onClick={() => handleLangChange(opt.code)}
                  >
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link href="/account" className="account-pill">
            {t.account}
          </Link>

          <button
            type="button"
            className="mobile-toggle"
            onClick={() => setMenuOpen((p) => !p)}
            aria-label="Menu"
          >
            ☰
          </button>
        </div>
      </header>

      <div className="contact-stage">
        <div className="ambient-orb one" aria-hidden="true" />
        <div className="ambient-orb two" aria-hidden="true" />
        {SPARKLE_STARS.map((sp, idx) => (
          <span
            key={idx}
            className="sparkle-star"
            aria-hidden="true"
            style={{
              top: sp.top,
              left: sp.left,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              animationDelay: sp.delay,
            }}
          />
        ))}

        <main className="contact-main">
          <section
            className="contact-hero"
            style={getCardTiltStyle("hero")}
            onMouseMove={(e) => handleCardMove("hero", e)}
            onMouseLeave={() => handleCardLeave("hero")}
          >
            <div>
              <div className="hero-eyebrow">{t.eyebrow}</div>
              <h1 className="atelier-shimmer-hero">
                <span>{t.heroPhraseLeft}</span>
                <span className="star-ornament-light">{t.heroPhraseStar}</span>
                <span>{t.heroPhraseRight}</span>
              </h1>
              <p className="hero-sub">{t.heroSub}</p>
            </div>

            <div className="owner-badges">
              <a
                href={`https://wa.me/${OWNER_WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
                className="owner-badge-link"
              >
                <div
                  style={{
                    fontSize: "0.94rem",
                    fontWeight: 700,
                    color: "var(--gold-soft)",
                    letterSpacing: "0.4px",
                  }}
                >
                  {t.mainHotlineLabel}
                </div>
                <div style={{ fontSize: "1.18rem", fontWeight: 700 }}>
                  {t.mainHotline}
                </div>
              </a>

              <a href={`mailto:${OWNER_EMAIL}`} className="owner-badge-link">
                <div
                  style={{
                    fontSize: "0.94rem",
                    fontWeight: 700,
                    color: "var(--gold-soft)",
                    letterSpacing: "0.4px",
                  }}
                >
                  {t.mainEmailLabel}
                </div>
                <div
                  style={{
                    fontSize: "1.06rem",
                    fontWeight: 700,
                    overflowWrap: "anywhere",
                  }}
                >
                  {t.mainEmail}
                </div>
              </a>
            </div>
          </section>

          <section>
            <div className="sec-head">
              <h2 className="atelier-shimmer-sec">
                <span>{t.branchesPhraseLeft}</span>
                <span className="star-ornament-light">
                  {t.branchesPhraseStar}
                </span>
                <span>{t.branchesPhraseRight}</span>
              </h2>
              <p className="sec-sub">{t.branchesSub}</p>
            </div>

            <div className="branches-grid">
              {BRANCHES.map((branch) => {
                const isSelected = selectedBranchId === branch.id;
                const isPressed = clickedBranchId === branch.id;

                return (
                  <article
                    key={branch.id}
                    className={`branch-card ${isSelected ? "selected" : ""} ${
                      isPressed ? "pressed" : ""
                    }`}
                    style={getCardTiltStyle(`branch-${branch.id}`)}
                    onMouseMove={(e) => handleCardMove(`branch-${branch.id}`, e)}
                    onMouseLeave={() => handleCardLeave(`branch-${branch.id}`)}
                    onClick={() => openRealMap(branch)}
                  >
                    <div>
                      <h3 className="branch-clear-name">{branch.name[lang]}</h3>
                      <span className="branch-district-pill">
                        {branch.district[lang]}
                      </span>

                      <div className="branch-meta" style={{ marginTop: 11 }}>
                        <div>
                          <strong>📍</strong> {branch.address[lang]}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <strong>🕒</strong> {branch.hours[lang]}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <strong>📞</strong> {branch.phoneDisplay}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <strong>✉</strong> {branch.email}
                        </div>
                      </div>

                      <div className="map-pill-btn" style={{ marginTop: 11 }}>
                        <span>🗺</span>
                        <span>{t.openMapLabel}</span>
                      </div>
                    </div>

                    <div
                      className="branch-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <a
                        href={`tel:${branch.phoneTel}`}
                        className="emerald-action-btn"
                      >
                        <span>☎</span>
                        <span>{t.callBtn}</span>
                      </a>
                      <a
                        href={`https://wa.me/${branch.whatsappNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gold-action-btn"
                      >
                        <span>💬</span>
                        <span>{t.whatsappBtn}</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section>
            <div className="sec-head">
              <h2 className="atelier-shimmer-sec">
                <span>{t.socialPhraseLeft}</span>
                <span className="star-ornament-light">
                  {t.socialPhraseStar}
                </span>
                <span>{t.socialPhraseRight}</span>
              </h2>
              <p className="sec-sub">{t.socialSub}</p>
            </div>

            <div className="social-grid">
              {SOCIAL_CHANNELS.map((soc) => {
                const isActive = activeSocial === soc.key;
                return (
                  <div
                    key={soc.key}
                    style={getCardTiltStyle(`soc-${soc.key}`)}
                    onMouseMove={(e) => handleCardMove(`soc-${soc.key}`, e)}
                    onMouseLeave={() => handleCardLeave(`soc-${soc.key}`)}
                    className={`social-card ${
                      isActive ? "active-social" : ""
                    }`}
                  >
                    <div
                      className="social-card-top"
                      onClick={() => openSocialPreview(soc)}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 11,
                          minWidth: 0,
                        }}
                      >
                        <span className="social-icon-badge">{soc.icon}</span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: "1.18rem" }}>
                            {soc.name}
                          </div>
                          <div
                            style={{
                              fontSize: "0.98rem",
                              opacity: 0.92,
                              marginTop: 1,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {soc.handle}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontWeight: 700, fontSize: "1.15rem", flexShrink: 0 }}>
                        ↗
                      </span>
                    </div>

                    <div className="social-actions-row">
                      <button
                        type="button"
                        className="social-app-btn"
                        onClick={() => openSocialPreview(soc)}
                      >
                        {t.openPreviewBtn}
                      </button>
                      <a
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-app-btn"
                        onClick={() => setActiveSocial(soc.key)}
                      >
                        {t.openAppOrSiteBtn}
                      </a>
                      <a
                        href={soc.googleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-google-btn"
                        onClick={() => setActiveSocial(soc.key)}
                      >
                        {t.openViaGoogleBtn}
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lower-split">
            <form className="emerald-panel" onSubmit={handleInquirySubmit}>
              <div>
                <h2 className="atelier-shimmer-sec">
                  <span>{t.formPhraseLeft}</span>
                  <span className="star-ornament-light">{t.formPhraseStar}</span>
                  <span>{t.formPhraseRight}</span>
                </h2>
                <p
                  style={{
                    fontSize: "1.06rem",
                    color: "var(--sand-gold)",
                    marginTop: 7,
                    marginBottom: 13,
                    lineHeight: 1.5,
                  }}
                >
                  {t.formSub}
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                <div>
                  <span className="fancy-label">{t.channelLabel}</span>
                  <div className="channel-pills">
                    <button
                      type="button"
                      className={`channel-pill ${
                        deliveryChannel === "whatsapp" ? "active-ch" : ""
                      }`}
                      onClick={() => setDeliveryChannel("whatsapp")}
                    >
                      💬 WhatsApp ({OWNER_WHATSAPP})
                    </button>
                    <button
                      type="button"
                      className={`channel-pill ${
                        deliveryChannel === "email" ? "active-ch" : ""
                      }`}
                      onClick={() => setDeliveryChannel("email")}
                    >
                      ✉ {t.emailShortLabel}
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  className="fancy-input"
                  placeholder={t.namePlaceholder}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  required
                />

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                    gap: 10,
                  }}
                >
                  <input
                    type="text"
                    className="fancy-input"
                    placeholder={t.phonePlaceholder}
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                  />

                  <select
                    className="fancy-select"
                    value={senderBranch}
                    onChange={(e) => setSenderBranch(e.target.value)}
                  >
                    <option value="Port Baku">{getBranchDisplayLabel("Port Baku")}</option>
                    <option value="Nərimanov">{getBranchDisplayLabel("Nərimanov")}</option>
                    <option value="Gənclik">{getBranchDisplayLabel("Gənclik")}</option>
                  </select>
                </div>

                <textarea
                  rows={3}
                  className="fancy-textarea"
                  placeholder={t.messagePlaceholder}
                  value={senderMessage}
                  onChange={(e) => setSenderMessage(e.target.value)}
                  required
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 11,
                    flexWrap: "wrap",
                  }}
                >
                  <button type="submit" className="owner-send-btn">
                    ✦ {t.submitBtn}
                  </button>

                  {sentNotice && (
                    <span
                      style={{
                        fontSize: "0.98rem",
                        fontWeight: 700,
                        color: "var(--gold-soft)",
                      }}
                    >
                      ✓ {t.sentAlert}
                    </span>
                  )}
                </div>
              </div>
            </form>

            <div className="champagne-panel">
              <div className="history-top-bar">
                <h2 className="atelier-shimmer-dark">
                  <span>{t.historyPhraseLeft}</span>
                  <span className="star-ornament">{t.historyPhraseStar}</span>
                  <span>{t.historyPhraseRight}</span>
                </h2>

                <div className="history-kpis">
                  <span className="history-kpi-pill">
                    {t.totalLabel}: {historyItems.length}
                  </span>
                  <span className="history-kpi-pill">
                    {t.answeredLabel}: {answeredCount}
                  </span>
                </div>
              </div>

              <div className="history-filter-row">
                {["ALL", "Port Baku", "Nərimanov", "Gənclik"].map((flt) => (
                  <button
                    key={flt}
                    type="button"
                    className={`history-filter-btn ${
                      historyFilter === flt ? "active" : ""
                    }`}
                    onClick={() => setHistoryFilter(flt)}
                  >
                    {flt === "ALL" ? t.allBranches : getBranchDisplayLabel(flt)}
                  </button>
                ))}
              </div>

              <div className="history-fill-stack">
                {filteredInquiries.length === 0 ? (
                  <>
                    <div className="inquiry-card">
                      <div
                        style={{
                          fontSize: "1.04rem",
                          fontWeight: 700,
                          color: "var(--gold-soft)",
                        }}
                      >
                        ✦ {t.historyEmpty}
                      </div>
                    </div>

                    <div className="branch-quick-grid">
                      {branchQuickCards.map((bq) => (
                        <button
                          key={bq.key}
                          type="button"
                          className="branch-quick-tile"
                          style={{ textAlign: "left", cursor: "pointer" }}
                          onClick={() => setSenderBranch(bq.key)}
                        >
                          <span className="branch-quick-title">
                            {getBranchDisplayLabel(bq.key)}
                          </span>
                          <span className="branch-quick-sub">{bq.phone}</span>
                          <span className="branch-quick-hours">🕒 {bq.hours}</span>
                          <span className="branch-quick-tag">
                            {senderBranch === bq.key ? "✓ " : ""}
                            {t.quickSelectHint}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="history-concierge-strip">
                      ✦ {t.conciergeHoursNote}
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 9,
                      maxHeight: "290px",
                      overflowY: "auto",
                    }}
                  >
                    {filteredInquiries.map((row) => (
                      <div key={row.id} className="inquiry-card">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                            fontSize: "1.02rem",
                            fontWeight: 700,
                            minWidth: 0,
                          }}
                        >
                          <span style={{ overflowWrap: "anywhere" }}>
                            {row.name} · {getBranchDisplayLabel(row.branch)}
                          </span>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              color: "var(--gold-soft)",
                              fontSize: "0.92rem",
                              flexShrink: 0,
                            }}
                          >
                            <span
                              className={`status-tag ${
                                row.status === "answered"
                                  ? "answered"
                                  : "pending"
                              }`}
                            >
                              {row.status === "answered"
                                ? t.answeredBadge
                                : t.pendingBadge}
                            </span>
                            <span>
                              {row.channel} · {row.time}
                            </span>
                          </span>
                        </div>

                        <p
                          style={{
                            fontSize: "1.02rem",
                            color: "var(--champagne)",
                            marginTop: 4,
                            lineHeight: 1.42,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {row.note}
                        </p>

                        {row.ownerReply && (
                          <div
                            style={{
                              marginTop: 6,
                              padding: "5px 9px",
                              borderRadius: 9,
                              background: "rgba(230, 202, 148, 0.14)",
                              borderLeft: "2px solid var(--gold-soft)",
                              fontSize: "0.96rem",
                              color: "var(--gold-cream)",
                              overflowWrap: "anywhere",
                            }}
                          >
                            <strong>{t.ownerReplyPrefix}:</strong> {row.ownerReply}
                          </div>
                        )}

                        <div className="reply-box-row">
                          <input
                            type="text"
                            className="reply-mini-input"
                            placeholder={t.replyPlaceholder}
                            value={replyDrafts[row.id] || ""}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [row.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="reply-mini-btn"
                            onClick={() => handleOwnerReplySubmit(row.id)}
                          >
                            {t.replyBtn}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="owner-bridge-bar">
                  <Link href="/admin" className="bridge-pill-link">
                    {t.adminLink} →
                  </Link>
                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                    <a
                      href={`https://wa.me/${OWNER_WHATSAPP}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bridge-ghost-link"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={`mailto:${OWNER_EMAIL}`}
                      className="bridge-ghost-link"
                    >
                      {t.emailShortLabel}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      {previewChannel && (
        <div
          className="feedback-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewChannel(null)}
        >
          <div className="feedback-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="close-modal-btn"
              onClick={() => setPreviewChannel(null)}
              aria-label={t.closeAriaLabel}
            >
              ✕
            </button>

            <div className="hero-eyebrow">{t.previewModalTitle}</div>
            <h2 className="feedback-title">
              {previewChannel.name} · {previewChannel.handle}
            </h2>
            <p className="feedback-desc">
              {t.previewModalSub} {previewChannel.bio[lang]}
            </p>

            <div className="preview-card-list">
              {previewChannel.highlights[lang].map((hl, i) => (
                <div key={i} className="preview-highlight-item">
                  {hl}
                </div>
              ))}
            </div>

            <div className="preview-modal-actions">
              <a
                href={previewChannel.url}
                target="_blank"
                rel="noopener noreferrer"
                className="gold-action-btn"
              >
                {t.previewOpenDirect}
              </a>
              <a
                href={previewChannel.googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="social-google-btn"
              >
                {t.previewOpenGoogle}
              </a>
            </div>
          </div>
        </div>
      )}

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
          role="dialog"
          aria-modal="true"
          onClick={() => setFeedbackOpen(false)}
        >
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
                <label className="field-lbl">{t.feedbackName}</label>
                <input
                  type="text"
                  className="field-ctrl"
                  placeholder={t.feedbackName}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>

              <div className="field-col">
                <label className="field-lbl">{t.feedbackBranchLabel}</label>
                <div className="branch-selector-grid">
                  {MODAL_BRANCH_OPTIONS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`branch-choice-btn ${
                        selectedModalBranchId === b.id ? "active" : ""
                      }`}
                      onClick={() => setSelectedModalBranchId(b.id)}
                    >
                      {b.label[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-col">
                <label className="field-lbl">{t.feedbackRating}</label>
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
                  placeholder={t.feedbackNote}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  required
                />
              </div>

              {submittedNote && (
                <div className="sent-note">{t.feedbackSent}</div>
              )}

              <button type="submit" className="send-btn">
                {t.feedbackSend}
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="rosea-footer">
        <div>{t.footerText}</div>
        <div className="rosea-footer-group">
          {SOCIAL_CHANNELS.map((soc) => (
            <div key={soc.key} className="rosea-footer-social-item">
              <a
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setActiveSocial(soc.key)}
              >
                {soc.name}
              </a>
              <button
                type="button"
                className="rosea-footer-preview-btn"
                onClick={() => openSocialPreview(soc)}
              >
                ({t.openPreviewBtn})
              </button>
              <a
                href={soc.googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: "0.98rem", opacity: 0.94 }}
                onClick={() => setActiveSocial(soc.key)}
              >
                (Google)
              </a>
            </div>
          ))}
        </div>
      </footer>
    </div>
  );
}