"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from "next/font/google";
import {
  Mail,
  LockKeyhole,
  User,
  Phone,
  CalendarDays,
  Eye,
  EyeOff,
  Sparkles,
  Gift,
  Award,
  CheckCircle2,
  Clock,
  Users,
  GraduationCap,
  BellRing,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Smartphone,
  Layers,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  CreditCard,
  XCircle,
} from "lucide-react";
import {
  upsertBookingToSupabase,
  upsertProfileToSupabase,
  uploadPublicFile,
  createNotificationInSupabase,
  createAdminLogInSupabase,
} from "@/lib/roseaSupabase";

import { supabase } from "@/lib/supabase";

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
type CategoryKey =
  | "nails"
  | "facial"
  | "hair"
  | "makeup"
  | "brows"
  | "massage"
  | "laser"
  | "ink";

type ReminderChannel = "browser" | "email" | "sms_whatsapp" | "all";
type StudentCardReviewStatus =
  | "none"
  | "pending_admin"
  | "verified"
  | "rejected";

interface RoseaUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  password: string;
  bonusPoints: number;
  vipTier: "None" | "Silver" | "Gold" | "Platinum";
  createdAt: string;
}

interface ServiceOption {
  id: string;
  category: CategoryKey;
  name: Record<Lang, string>;
  price: number;
  duration: number;
  branches: BranchName[];
}

interface PreselectedServiceStorage {
  id?: string;
  group?: CategoryKey;
  category?: CategoryKey;
  name?: Record<Lang, string>;
  price?: number;
  duration?: number;
  branches?: BranchName[];
  lockedFromCatalog?: boolean;
}

interface SelectedBookingCard {
  id?: string;
  kind?: "vip" | "gift";
  title: string;
  subtitle?: string;
  amount?: number;
  discountPct?: number;
}

interface SpecialistOption {
  id: string;
  name: string;
  branch: BranchName;
  category: CategoryKey;
  rating: number;
  experienceYears: number;
}

interface GuestSelection {
  guestIndex: number;
  category: CategoryKey;
  serviceId: string;
  specialistId: string;
  date: string;
  timeSlot: string;
}

interface SavedBooking {
  id: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  branch: BranchName;
  guestsCount: number;
  guestsDetails: {
    guestNumber: number;
    category: CategoryKey;
    serviceName: string;
    specialistName: string;
    date: string;
    timeSlot: string;
    price: number;
  }[];
  selectedCard?: SelectedBookingCard | null;
  finalPrice: number;
  earnedPoints: number;
  redeemedPoints?: number;
  discountsApplied: string[];
  studentDocName?: string;
  studentCardImage?: string;
  studentCardConfirmedByUser?: boolean;
  studentCardStatus?: StudentCardReviewStatus;
  studentCardNote?: string;
  reminderChannel?: ReminderChannel;
  status?: "Aktiv" | "Təsdiqləndi" | "Vaxt Dəyişdirildi" | "Ləğv Edildi";
  reminder24hSent?: boolean;
  createdAt: string;
}

interface ActivityLogItem {
  id: string;
  type:
    | "register"
    | "booking"
    | "confirm"
    | "reschedule"
    | "cancel"
    | "reminder";
  title: string;
  detail: string;
  timestamp: string;
}

interface BgStarItem {
  id: string;
  top: string;
  left: string;
  size: number;
  variant: "gold" | "emerald" | "champagne";
  delay: string;
  duration: string;
  rotate: number;
}

interface ComputedTimeSlot {
  slot: string;
  discountPct: number;
  booked: boolean;
}

type QuizScreen =
  | { kind: "people" }
  | { kind: "branch" }
  | { kind: "category"; guestIndex: number }
  | { kind: "service"; guestIndex: number }
  | { kind: "specialist"; guestIndex: number }
  | { kind: "datetime"; guestIndex: number }
  | { kind: "summary" };

const PRESELECTED_SERVICE_STORAGE_KEY = "rosea_preselected_service";
const PRESELECTED_SPECIALIST_STORAGE_KEYS = [
  "rosea_preselected_specialist_v1",
  "rosea_selected_specialist",
  "rosea_preselected_specialist",
];
const SELECTED_BOOKING_CARD_KEY = "rosea_selected_booking_card";
const BIRTHDAY_DISCOUNT_PCT = 10;
const STUDENT_DISCOUNT_PCT = 5;
const MAX_TOTAL_DISCOUNT_PCT = 20;
const COMPLETION_BONUS_POINTS = 2;

function getGroupDiscountByGuests(count: number): number {
  if (count >= 4) return 10;
  if (count === 3) return 8;
  if (count === 2) return 5;
  return 0;
}

const POINT_REDEMPTION_TIERS: { points: number; aznOff: number; label: string }[] = [
  { points: 20, aznOff: 2, label: "20 xal → 2 AZN" },
  { points: 35, aznOff: 4, label: "35 xal → 4 AZN" },
  { points: 50, aznOff: 5, label: "50 xal → 5 AZN" },
  { points: 75, aznOff: 8, label: "75 xal → 8 AZN" },
];

const REMINDER_CHANNELS: {
  id: ReminderChannel;
  label: string;
  desc: string;
}[] = [
  {
    id: "browser",
    label: "Brauzer Bildirişi",
    desc: "Cihaz ekranında real vaxt push bildirişi",
  },
  {
    id: "email",
    label: "E-poçt (Gmail)",
    desc: "Rezervasiya təsdiqi və 24 saat öncə Gmail bildirişi",
  },
  {
    id: "sms_whatsapp",
    label: "SMS / WhatsApp",
    desc: "Telefon nömrəsi üzrə 24 saat öncə xatırlatma qeydi",
  },
  {
    id: "all",
    label: "Hamısı (Gmail + Brauzer + SMS/WP)",
    desc: "Gmail təsdiqi, brauzer push və seçilmiş bütün kanallar",
  },
];

const BG_FOUR_POINT_STARS: BgStarItem[] = [
  { id: "s1", top: "10%", left: "4%", size: 34, variant: "gold", delay: "0s", duration: "3.3s", rotate: 0 },
  { id: "s2", top: "20%", left: "15%", size: 22, variant: "emerald", delay: "0.7s", duration: "4.0s", rotate: 18 },
  { id: "s3", top: "35%", left: "3%", size: 26, variant: "champagne", delay: "1.4s", duration: "3.7s", rotate: -12 },
  { id: "s4", top: "53%", left: "7%", size: 38, variant: "emerald", delay: "0.4s", duration: "4.4s", rotate: 10 },
  { id: "s5", top: "71%", left: "4%", size: 24, variant: "gold", delay: "1.9s", duration: "3.5s", rotate: 24 },
  { id: "s6", top: "86%", left: "13%", size: 30, variant: "champagne", delay: "1.1s", duration: "4.1s", rotate: -8 },
  { id: "s7", top: "13%", left: "83%", size: 32, variant: "emerald", delay: "0.5s", duration: "3.8s", rotate: 14 },
  { id: "s8", top: "21%", left: "93%", size: 38, variant: "gold", delay: "1.2s", duration: "4.2s", rotate: -15 },
  { id: "s9", top: "37%", left: "90%", size: 24, variant: "champagne", delay: "0.9s", duration: "3.4s", rotate: 22 },
  { id: "s10", top: "54%", left: "94%", size: 34, variant: "gold", delay: "1.7s", duration: "4.3s", rotate: -6 },
  { id: "s11", top: "70%", left: "87%", size: 28, variant: "emerald", delay: "0.2s", duration: "3.6s", rotate: 16 },
  { id: "s12", top: "85%", left: "91%", size: 36, variant: "gold", delay: "1.5s", duration: "3.9s", rotate: -18 },
  { id: "s13", top: "28%", left: "10%", size: 20, variant: "gold", delay: "2.1s", duration: "3.1s", rotate: 30 },
  { id: "s14", top: "62%", left: "12%", size: 22, variant: "champagne", delay: "0.8s", duration: "4.5s", rotate: -20 },
  { id: "s15", top: "30%", left: "85%", size: 20, variant: "gold", delay: "1.3s", duration: "3.5s", rotate: 12 },
  { id: "s16", top: "78%", left: "81%", size: 26, variant: "champagne", delay: "2.0s", duration: "4.1s", rotate: -14 },
  { id: "s17", top: "45%", left: "48%", size: 20, variant: "champagne", delay: "0.6s", duration: "4.6s", rotate: 25 },
  { id: "s18", top: "16%", left: "52%", size: 18, variant: "gold", delay: "1.6s", duration: "3.7s", rotate: -10 },
];

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const BRANCHES: { name: BranchName; tag: string; note: Record<Lang, string> }[] = [
  {
    name: "Port Baku",
    tag: "Flagship Atelier",
    note: {
      az: "Bütün xidmətlər, VIP otaqlar və tam lisenziyalı ustalar",
      ru: "Все услуги, VIP-залы и сертифицированные мастера",
      en: "Full treatment menu, private suites, and master specialists",
      tr: "Tüm hizmetler, özel alanlar ve uzman kadro",
    },
  },
  {
    name: "Nərimanov",
    tag: "Comfort Studio",
    note: {
      az: "Sakit atmosfer, rahat parklanma və fərdi qayğı",
      ru: "Спокойная атмосфера, удобный доступ и забота",
      en: "Calm studio ambiance, easy access, and attentive care",
      tr: "Sakin salon atmosferi ve özenli hizmet",
    },
  },
  {
    name: "Gənclik",
    tag: "Modern Lounge",
    note: {
      az: "Sürətli qeydiyyat, müasir avadanlıq və çevik saatlar",
      ru: "Современное оборудование и гибкий график",
      en: "Modern equipment, lively hub access, and flexible hours",
      tr: "Modern ekipmanlar ve esnek seans saatleri",
    },
  },
];

const CATEGORIES: {
  key: CategoryKey;
  label: Record<Lang, string>;
  subtitle: Record<Lang, string>;
}[] = [
  {
    key: "nails",
    label: { az: "Dırnaq", ru: "Ногти", en: "Nails", tr: "Tırnak" },
    subtitle: {
      az: "Manikür, gel-lak və SPA",
      ru: "Маникюр, гель-лак и SPA",
      en: "Manicure, gel polish & SPA",
      tr: "Manikür, kalıcı oje & SPA",
    },
  },
  {
    key: "facial",
    label: { az: "Üz Baxımı", ru: "Уход за лицом", en: "Facial Care", tr: "Yüz Bakımı" },
    subtitle: {
      az: "Nəmləndirmə və parıltı",
      ru: "Увлажнение и сияние",
      en: "Hydration & glow rituals",
      tr: "Nem ve ışıltı bakımları",
    },
  },
  {
    key: "hair",
    label: { az: "Saç", ru: "Волосы", en: "Hair", tr: "Saç" },
    subtitle: {
      az: "Keratin, botoks və kəsim",
      ru: "Кератин, ботокс и стрижка",
      en: "Keratin, botox & cut",
      tr: "Keratin, botoks & kesim",
    },
  },
  {
    key: "makeup",
    label: {
      az: "Makiyaj & Düzüm",
      ru: "Макияж и укладка",
      en: "Makeup & Styling",
      tr: "Makyaj & Düzüm",
    },
    subtitle: {
      az: "Ziyafət obrazı və dalğalar",
      ru: "Образ и мягкие волны",
      en: "Event look & soft waves",
      tr: "Özel gün & dalgalar",
    },
  },
  {
    key: "brows",
    label: {
      az: "Qaş & Kiprik",
      ru: "Брови и ресницы",
      en: "Brows & Lashes",
      tr: "Kaş & Kirpik",
    },
    subtitle: {
      az: "Laminasiya və lift",
      ru: "Ламинирование и лифтинг",
      en: "Lamination & lash lift",
      tr: "Laminasyon & lifting",
    },
  },
  {
    key: "massage",
    label: { az: "Masaj", ru: "Массаж", en: "Massage", tr: "Masaj" },
    subtitle: {
      az: "Aromaterapiya və bərpa",
      ru: "Аромамассаж и релакс",
      en: "Aromatherapy & relief",
      tr: "Aromaterapi & rahatlama",
    },
  },
  {
    key: "laser",
    label: { az: "Lazer & Estetik", ru: "Лазер и эстетика", en: "Laser & Esthetics", tr: "Lazer & Estetik" },
    subtitle: {
      az: "Epilyasiya və pilinq",
      ru: "Эпиляция и пилинг",
      en: "Hair removal & glow peel",
      tr: "Epilasyon & peeling",
    },
  },
  {
    key: "ink",
    label: { az: "Pirsinq & Tatu", ru: "Пирсинг и тату", en: "Piercing & Tattoo", tr: "Piercing & Dövme" },
    subtitle: {
      az: "Steril pirsinq və mini tatu",
      ru: "Стерильно и аккуратно",
      en: "Sterile piercing & mini art",
      tr: "Steril piercing & mini çizim",
    },
  },
];

const SERVICES_CATALOG: ServiceOption[] = [
  { id: "classic-manicure", category: "nails", name: { az: "Klassik & Aparat Manikür", ru: "Классический и аппаратный маникюр", en: "Classic & E-File Manicure", tr: "Klasik & Medikal Manikür" }, price: 35, duration: 60, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "gel-polish-nails", category: "nails", name: { az: "Gel-Lak & Dırnaq Gücləndirmə", ru: "Гель-лак и укрепление ногтей", en: "Gel Polish & Strengthening", tr: "Kalıcı Oje & Güçlendirme" }, price: 55, duration: 90, branches: ["Port Baku", "Gənclik"] },
  { id: "nail-hand-spa", category: "nails", name: { az: "Əl & Dırnaq SPA Baxımı", ru: "SPA-уход за руками и ногтями", en: "Hand & Nail SPA Care", tr: "El & Tırnak SPA Bakımı" }, price: 65, duration: 90, branches: ["Port Baku", "Gənclik"] },
  { id: "french-minimal-nails", category: "nails", name: { az: "Zərif French & Minimal Dizayn", ru: "Нежный френч и минимал дизайн", en: "Refined French & Minimal Art", tr: "Zarif French & Minimal Tasarım" }, price: 60, duration: 90, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "hydraglow-facial", category: "facial", name: { az: "HydraGlow Dərin Üz Baxımı", ru: "Глубокое увлажнение HydraGlow", en: "HydraGlow Deep Facial", tr: "HydraGlow Derin Yüz Bakımı" }, price: 95, duration: 75, branches: ["Port Baku", "Gənclik"] },
  { id: "oxygen-lift-facial", category: "facial", name: { az: "Oksigen & Lifting Üz Baxımı", ru: "Кислородный лифтинг-уход", en: "Oxygen & Lifting Facial", tr: "Oksijen & Lifting Bakımı" }, price: 110, duration: 75, branches: ["Port Baku"] },
  { id: "soothing-facial", category: "facial", name: { az: "Həssas Dəri Sakitləşdirici Baxım", ru: "Успокаивающий уход для кожи", en: "Soothing Barrier Facial", tr: "Hassas Cilt Yatıştırıcı Bakım" }, price: 85, duration: 60, branches: ["Nərimanov"] },
  { id: "silk-keratin-hair", category: "hair", name: { az: "İpək Keratin & Saç Bərpası", ru: "Шёлковый кератин для волос", en: "Silk Keratin Hair Repair", tr: "İpek Keratin & Saç Onarımı" }, price: 120, duration: 120, branches: ["Port Baku"] },
  { id: "hair-botox", category: "hair", name: { az: "Saç Botoksu & Nəmləndirmə", ru: "Ботокс и увлажнение волос", en: "Hair Botox & Hydration", tr: "Saç Botoksu & Nem Bakımı" }, price: 90, duration: 90, branches: ["Nərimanov", "Gənclik"] },
  { id: "tailored-haircut", category: "hair", name: { az: "Fərdi Saç Kəsimi", ru: "Индивидуальная стрижка", en: "Tailored Haircut", tr: "Özel Saç Kesimi" }, price: 45, duration: 60, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "voluminous-blowout", category: "hair", name: { az: "Saç Baxımı & Həcimli Fön", ru: "Уход и объёмная укладка", en: "Hair Care & Voluminous Blowout", tr: "Saç Bakımı & Hacimli Fön" }, price: 70, duration: 60, branches: ["Port Baku"] },
  { id: "evening-makeup", category: "makeup", name: { az: "Ziyafət & Gündüz Makiyajı", ru: "Вечерний и дневной макияж", en: "Evening & Radiant Makeup", tr: "Davet & Günlük Makyaj" }, price: 80, duration: 75, branches: ["Port Baku", "Nərimanov"] },
  { id: "signature-waves", category: "makeup", name: { az: "Zərif Saç Düzümü & Dalğalar", ru: "Элегантная укладка и волны", en: "Signature Waves & Styling", tr: "Özel Saç Düzümü & Dalgalar" }, price: 55, duration: 60, branches: ["Nərimanov", "Gənclik"] },
  { id: "brow-lamination", category: "brows", name: { az: "Qaş Laminasiyası & Korreksiya", ru: "Ламинирование и коррекция бровей", en: "Brow Lamination & Shaping", tr: "Kaş Laminasyon & Şekillendirme" }, price: 45, duration: 45, branches: ["Port Baku", "Gənclik"] },
  { id: "lash-lift", category: "brows", name: { az: "Kiprik Lift & Keratin", ru: "Лифтинг и кератин ресниц", en: "Lash Lift & Keratin", tr: "Kirpik Lifting & Keratin" }, price: 50, duration: 60, branches: ["Nərimanov"] },
  { id: "lash-extensions", category: "brows", name: { az: "Zərif Kiprik Qaynağı", ru: "Деликатное наращивание ресниц", en: "Delicate Lash Extensions", tr: "Zarif İpek Kirpik" }, price: 75, duration: 120, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "aroma-massage", category: "massage", name: { az: "Aromaterapiya Bədən Masajı", ru: "Ароматерапевтический массаж", en: "Aromatherapy Body Massage", tr: "Aromaterapi Vücut Masajı" }, price: 85, duration: 60, branches: ["Port Baku", "Nərimanov"] },
  { id: "back-neck-massage", category: "massage", name: { az: "Kürək & Boyun Masajı", ru: "Массаж спины и шеи", en: "Back & Neck Massage", tr: "Sırt & Boyun Masajı" }, price: 55, duration: 45, branches: ["Gənclik"] },
  { id: "lymph-massage", category: "massage", name: { az: "Limfa Drenaj Masajı", ru: "Лимфодренажный массаж", en: "Lymphatic Drainage Massage", tr: "Lenf Drenaj Masajı" }, price: 95, duration: 75, branches: ["Port Baku"] },
  { id: "laser-full-body", category: "laser", name: { az: "Lazer Epilyasiya — Tam Bədən", ru: "Лазерная эпиляция — всё тело", en: "Laser Hair Removal — Full Body", tr: "Lazer Epilasyon — Tüm Vücut" }, price: 140, duration: 75, branches: ["Port Baku"] },
  { id: "laser-legs-arms", category: "laser", name: { az: "Lazer Epilyasiya — Ayaq & Qol", ru: "Лазерная эпиляция — ноги и руки", en: "Laser Hair Removal — Legs & Arms", tr: "Lazer Epilasyon — Bacak & Kol" }, price: 85, duration: 45, branches: ["Nərimanov"] },
  { id: "cosmo-glow-peel", category: "laser", name: { az: "Kosmetoloji Parıltı Pilinqi", ru: "Косметологический пилинг сияния", en: "Cosmetology Glow Peel", tr: "Kozmetoloji Işıltı Peeling" }, price: 105, duration: 60, branches: ["Gənclik"] },
  { id: "ear-piercing", category: "ink", name: { az: "Steril Qulaq Pirsinqi", ru: "Стерильный пирсинг ушей", en: "Sterile Ear Piercing", tr: "Steril Kulak Piercing" }, price: 40, duration: 30, branches: ["Port Baku", "Gənclik"] },
  { id: "mini-tattoo", category: "ink", name: { az: "Fine-Line Mini Tatu", ru: "Мини-тату fine-line", en: "Fine-Line Mini Tattoo", tr: "Fine-Line Mini Dövme" }, price: 90, duration: 60, branches: ["Port Baku", "Gənclik"] },
];

const SPECIALISTS_CATALOG: SpecialistOption[] = [
  { id: "pb-nails-1", name: "Nigar Əliyeva", branch: "Port Baku", category: "nails", rating: 5.0, experienceYears: 7 },
  { id: "pb-nails-2", name: "Könül Həsənova", branch: "Port Baku", category: "nails", rating: 4.9, experienceYears: 5 },
  { id: "pb-nails-3", name: "Leyla Qasımova", branch: "Port Baku", category: "nails", rating: 4.9, experienceYears: 6 },
  { id: "pb-facial-1", name: "Dr. Səbinə Kərimova", branch: "Port Baku", category: "facial", rating: 5.0, experienceYears: 9 },
  { id: "pb-facial-2", name: "Günay Babayeva", branch: "Port Baku", category: "facial", rating: 4.9, experienceYears: 6 },
  { id: "pb-hair-1", name: "Kamran Quliyev", branch: "Port Baku", category: "hair", rating: 5.0, experienceYears: 8 },
  { id: "pb-hair-2", name: "Aynur Abbasova", branch: "Port Baku", category: "hair", rating: 4.9, experienceYears: 6 },
  { id: "pb-makeup-1", name: "Nəzrin Vəliyeva", branch: "Port Baku", category: "makeup", rating: 5.0, experienceYears: 7 },
  { id: "pb-brows-1", name: "Fidan Mikayılova", branch: "Port Baku", category: "brows", rating: 5.0, experienceYears: 6 },
  { id: "pb-massage-1", name: "Elvin Həsənov", branch: "Port Baku", category: "massage", rating: 5.0, experienceYears: 8 },
  { id: "pb-laser-1", name: "Aytən Əliyeva", branch: "Port Baku", category: "laser", rating: 4.9, experienceYears: 6 },
  { id: "pb-ink-1", name: "Rəşad Sadıqov", branch: "Port Baku", category: "ink", rating: 5.0, experienceYears: 7 },
  { id: "nr-nails-1", name: "Aysel Məmmədova", branch: "Nərimanov", category: "nails", rating: 4.9, experienceYears: 4 },
  { id: "nr-nails-2", name: "Xədicə Kərimli", branch: "Nərimanov", category: "nails", rating: 4.8, experienceYears: 5 },
  { id: "nr-facial-1", name: "Zəhra Hüseynova", branch: "Nərimanov", category: "facial", rating: 4.8, experienceYears: 5 },
  { id: "nr-hair-1", name: "Murad İsmayılov", branch: "Nərimanov", category: "hair", rating: 4.8, experienceYears: 7 },
  { id: "nr-hair-2", name: "Nigar Rəsulova", branch: "Nərimanov", category: "hair", rating: 4.8, experienceYears: 5 },
  { id: "nr-makeup-1", name: "Fatimə Bağırova", branch: "Nərimanov", category: "makeup", rating: 4.9, experienceYears: 5 },
  { id: "nr-makeup-2", name: "Səma Əlizadə", branch: "Nərimanov", category: "makeup", rating: 4.8, experienceYears: 4 },
  { id: "nr-brows-1", name: "Nilufər Zeynalova", branch: "Nərimanov", category: "brows", rating: 4.8, experienceYears: 4 },
  { id: "nr-massage-1", name: "Fərid Əliyev", branch: "Nərimanov", category: "massage", rating: 4.8, experienceYears: 5 },
  { id: "nr-laser-1", name: "Nərminə Məmmədova", branch: "Nərimanov", category: "laser", rating: 4.8, experienceYears: 4 },
  { id: "gn-nails-1", name: "Ləman Rzayeva", branch: "Gənclik", category: "nails", rating: 4.8, experienceYears: 5 },
  { id: "gn-nails-2", name: "Dəniz Əhmədli", branch: "Gənclik", category: "nails", rating: 4.8, experienceYears: 4 },
  { id: "gn-facial-1", name: "Mələk İbrahimova", branch: "Gənclik", category: "facial", rating: 4.7, experienceYears: 4 },
  { id: "gn-hair-1", name: "Sevil Rüstəmova", branch: "Gənclik", category: "hair", rating: 4.8, experienceYears: 5 },
  { id: "gn-hair-2", name: "Rüfət Məmmədov", branch: "Gənclik", category: "hair", rating: 4.8, experienceYears: 6 },
  { id: "gn-makeup-1", name: "Cəmilə Cəfərova", branch: "Gənclik", category: "makeup", rating: 4.7, experienceYears: 4 },
  { id: "gn-brows-1", name: "Günay Süleymanova", branch: "Gənclik", category: "brows", rating: 4.8, experienceYears: 5 },
  { id: "gn-massage-1", name: "İlkin Qarayev", branch: "Gənclik", category: "massage", rating: 4.7, experienceYears: 4 },
  { id: "gn-laser-1", name: "Lalə Səfərova", branch: "Gənclik", category: "laser", rating: 4.8, experienceYears: 5 },
  { id: "gn-ink-1", name: "Tural Məlikov", branch: "Gənclik", category: "ink", rating: 4.9, experienceYears: 6 },
];

const ALL_SLOTS_BASE = ["10:00", "11:30", "13:00", "14:30", "16:30", "18:30", "20:00"];

function getServicesForSpecialist(sp: SpecialistOption): ServiceOption[] {
  return SERVICES_CATALOG.filter(
    (s) => s.category === sp.category && s.branches.includes(sp.branch)
  );
}

function getDefaultServiceId(branch: BranchName, category: CategoryKey): string {
  const match = SERVICES_CATALOG.find(
    (s) => s.category === category && s.branches.includes(branch)
  );
  return match ? match.id : SERVICES_CATALOG[0].id;
}

function getDefaultSpecialistId(
  branch: BranchName,
  category: CategoryKey
): string {
  const match = SPECIALISTS_CATALOG.find(
    (sp) => sp.branch === branch && sp.category === category
  );
  return match ? match.id : SPECIALISTS_CATALOG[0].id;
}

function findSelectedBookingCard(): SelectedBookingCard | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const vipParam = (params.get("vip") || "").trim();
    const giftDesignParam = (params.get("giftDesign") || "").trim();
    const amountParam = Number(params.get("amount") || 0);

    if (vipParam) {
      const normalized = vipParam.toLowerCase();
      const discMap: Record<string, number> = {
        silver: 5,
        gold: 10,
        platinum: 15,
      };
      return {
        id: `vip-${normalized}`,
        kind: "vip",
        title: `VIP Kart: ${vipParam}`,
        subtitle: "VIP & Hədiyyə Kartı səhifəsindən seçilib",
        discountPct: discMap[normalized] || 0,
      };
    }

    if (giftDesignParam || amountParam > 0) {
      return {
        id: `gift-${giftDesignParam || "card"}`,
        kind: "gift",
        title: giftDesignParam
          ? `Hədiyyə Kartı (${giftDesignParam})`
          : "Hədiyyə Kartı",
        subtitle: "Hədiyyə kartı seçimi",
        amount: amountParam > 0 ? amountParam : undefined,
      };
    }

    const raw = localStorage.getItem(SELECTED_BOOKING_CARD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SelectedBookingCard | string | null;
    if (!parsed) return null;
    if (typeof parsed === "string") {
      return { title: parsed };
    }
    if (parsed.title) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function findPreselectedService(): {
  service: ServiceOption;
  locked: boolean;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const queryServiceId = (params.get("service") || "").trim();
    const queryGroup = (params.get("group") || "").trim() as CategoryKey;
    const queryLocked = params.get("locked") === "1";

    let storedObj: PreselectedServiceStorage | null = null;
    const rawStored = localStorage.getItem(PRESELECTED_SERVICE_STORAGE_KEY);
    if (rawStored) {
      storedObj = JSON.parse(rawStored) as PreselectedServiceStorage;
    }

    const candidateId = queryServiceId || storedObj?.id || "";
    const matched =
      SERVICES_CATALOG.find((s) => s.id === candidateId) ||
      (queryGroup
        ? SERVICES_CATALOG.find((s) => s.category === queryGroup)
        : undefined);

    if (!matched) return null;

    return {
      service: matched,
      locked: Boolean(queryLocked || storedObj?.lockedFromCatalog || queryServiceId),
    };
  } catch {
    return null;
  }
}

function findPreselectedSpecialist(): SpecialistOption | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const querySpecId = (params.get("specialistId") || "").trim().toLowerCase();
    const querySpecName = (params.get("specialist") || "").trim().toLowerCase();
    const queryBranch = (params.get("branch") || "").trim().toLowerCase();
    const queryCat = (params.get("category") || "").trim().toLowerCase();

    let candidateId = querySpecId;
    let candidateName = querySpecName;

    for (const key of PRESELECTED_SPECIALIST_STORAGE_KEYS) {
      const storedRaw = localStorage.getItem(key);
      if (!storedRaw) continue;
      try {
        const parsed = JSON.parse(storedRaw) as
          | string
          | {
              id?: string;
              name?: string;
              specialistId?: string;
              specialistName?: string;
            };
        if (typeof parsed === "string") {
          candidateId = candidateId || parsed.toLowerCase();
          candidateName = candidateName || parsed.toLowerCase();
        } else if (parsed && typeof parsed === "object") {
          candidateId =
            candidateId ||
            String(parsed.id || parsed.specialistId || "").toLowerCase();
          candidateName =
            candidateName ||
            String(parsed.name || parsed.specialistName || "").toLowerCase();
        }
      } catch {
        candidateId = candidateId || storedRaw.toLowerCase();
        candidateName = candidateName || storedRaw.toLowerCase();
      }
      if (candidateId || candidateName) break;
    }

    if (!candidateId && !candidateName) return null;

    return (
      SPECIALISTS_CATALOG.find((sp) => {
        const idMatch = candidateId && sp.id.toLowerCase() === candidateId;
        const nameMatch =
          candidateName &&
          (sp.name.toLowerCase() === candidateName ||
            sp.name.toLowerCase().includes(candidateName));
        if (!idMatch && !nameMatch) return false;
        if (queryBranch && sp.branch.toLowerCase() !== queryBranch) return false;
        if (queryCat && sp.category.toLowerCase() !== queryCat) return false;
        return true;
      }) ||
      SPECIALISTS_CATALOG.find(
        (sp) =>
          (candidateId && sp.id.toLowerCase() === candidateId) ||
          (candidateName &&
            (sp.name.toLowerCase() === candidateName ||
              sp.name.toLowerCase().includes(candidateName)))
      ) ||
      null
    );
  } catch {
    return null;
  }
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildDailySchedule(
  dateStr: string,
  branch: BranchName,
  specialistId: string,
  savedBookings: SavedBooking[],
  blockedByOtherGuests: string[]
): ComputedTimeSlot[] {
  const daySeed = hashSeed(`${dateStr}|${branch}|${specialistId}`);
  const dayOfWeek = dateStr ? new Date(`${dateStr}T12:00:00`).getDay() : 1;
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const specialistName = SPECIALISTS_CATALOG.find(
    (sp) => sp.id === specialistId
  )?.name;

  return ALL_SLOTS_BASE.map((slot, idx) => {
    const slotSeed = hashSeed(`${daySeed}|${slot}|${idx}`);
    const alreadyBookedInHistory = savedBookings.some((b) =>
      b.guestsDetails.some(
        (gd) =>
          b.status !== "Ləğv Edildi" &&
          b.branch === branch &&
          gd.date === dateStr &&
          gd.specialistName === specialistName &&
          gd.timeSlot === slot
      )
    );
    const takenByOtherGuest = blockedByOtherGuests.includes(slot);

    const bookedChance = isWeekend ? 0.36 : 0.26;
    const isBooked =
      alreadyBookedInHistory ||
      takenByOtherGuest ||
      (slotSeed % 100) / 100 < bookedChance;

    let discountPct = 0;
    if (slot === "10:00" || slot === "11:30") {
      discountPct = isWeekend ? 5 : 8;
    } else if (slot === "13:00" || slot === "14:30") {
      discountPct = (slotSeed + idx) % 2 === 0 ? 5 : 3;
    } else if (slot === "20:00") {
      discountPct = (daySeed + idx) % 3 === 0 ? 5 : 3;
    }

    return {
      slot,
      discountPct,
      booked: isBooked,
    };
  });
}

function createInitialGuest(
  index: number,
  branch: BranchName,
  todayIso: string,
  lockedSpecialist?: SpecialistOption | null,
  lockedService?: ServiceOption | null
): GuestSelection {
  const defaultCat: CategoryKey =
    index === 0 && lockedService
      ? lockedService.category
      : index === 0 && lockedSpecialist
      ? lockedSpecialist.category
      : index === 0
      ? "nails"
      : index === 1
      ? "facial"
      : index === 2
      ? "hair"
      : "brows";

  const resolvedServiceId =
    index === 0 && lockedService && lockedService.branches.includes(branch)
      ? lockedService.id
      : getDefaultServiceId(branch, defaultCat);

  const resolvedSpecialistId =
    index === 0 && lockedSpecialist && lockedSpecialist.branch === branch
      ? lockedSpecialist.id
      : getDefaultSpecialistId(branch, defaultCat);

  return {
    guestIndex: index,
    category: defaultCat,
    serviceId: resolvedServiceId,
    specialistId: resolvedSpecialistId,
    date: todayIso,
    timeSlot: "10:00",
  };
}

function buildSequentialScreens(
  peopleCount: number,
  skipSpecialistStep: boolean,
  skipCategoryStep: boolean,
  skipServiceStep: boolean,
  skipBranchStep: boolean
): QuizScreen[] {
  const screens: QuizScreen[] = [{ kind: "people" }];
  if (!skipBranchStep) {
    screens.push({ kind: "branch" });
  }
  for (let i = 0; i < peopleCount; i += 1) {
    const skipCatForGuest = i === 0 && skipCategoryStep;
    const skipSrvForGuest = i === 0 && skipServiceStep;
    const skipSpecForGuest = i === 0 && skipSpecialistStep;

    if (!skipCatForGuest) {
      screens.push({ kind: "category", guestIndex: i });
    }
    if (!skipSrvForGuest) {
      screens.push({ kind: "service", guestIndex: i });
    }
    if (!skipSpecForGuest) {
      screens.push({ kind: "specialist", guestIndex: i });
    }
    screens.push({ kind: "datetime", guestIndex: i });
  }
  screens.push({ kind: "summary" });
  return screens;
}

function toSupabaseProfileRow(user: RoseaUser) {
  return {
    id: user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email,
    phone: user.phone,
    birth_date: user.birthDate,
    bonus_points: user.bonusPoints,
    vip_tier: user.vipTier,
    avatar_url: "",
    preset_id: "default",
    bio_note: "",
    student_doc_name: "",
    student_verified_photo: "",
    student_card_status: "none",
    student_card_note: "",
  };
}

function toSupabaseBookingRow(bk: SavedBooking) {
  return {
    id: bk.id,
    customer_name: bk.customerName ?? "",
    customer_email: bk.customerEmail ?? "",
    customer_phone: bk.customerPhone ?? "",
    branch: bk.branch,
    guests_count: bk.guestsCount,
    guests_details: bk.guestsDetails,
    final_price: bk.finalPrice,
    earned_points: bk.earnedPoints,
    discounts_applied: bk.discountsApplied,
    student_doc_name: bk.studentDocName ?? "",
    student_card_image: bk.studentCardImage ?? "",
    student_card_status: bk.studentCardStatus ?? "none",
    student_card_note: bk.studentCardNote ?? "",
    status: bk.status ?? "Aktiv",
    cancel_reason: "",
    reminder_24h_sent: bk.reminder24hSent ?? false,
    created_at: bk.createdAt,
  };
}

function appendAdminLog(entry: ActivityLogItem) {
  try {
    const raw = localStorage.getItem("rosea_admin_logs");
    const existing: ActivityLogItem[] = raw ? JSON.parse(raw) : [];
    const next = [entry, ...existing];
    localStorage.setItem("rosea_admin_logs", JSON.stringify(next));
  } catch {
    // ignore
  }
  void createAdminLogInSupabase({
    id: entry.id,
    type: entry.type,
    title: entry.title,
    detail: entry.detail,
    timestamp_label: entry.timestamp,
  });
}

export function setBookingStudentCardAdminDecision(
  bookingId: string,
  decision: "verified" | "rejected",
  adminNote?: string
): SavedBooking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("rosea_bookings");
    const list: SavedBooking[] = raw ? JSON.parse(raw) : [];
    let targetBooking: SavedBooking | undefined;

    const updatedList = list.map((bk) => {
      if (bk.id !== bookingId) return bk;
      const nextStatus: StudentCardReviewStatus = decision;
      const defaultNote =
        decision === "verified"
          ? "Admin tərəfindən təsdiqləndi (-5% tələbə endirimi aktivdir)"
          : "Admin tərəfindən rədd edildi";

      targetBooking = {
        ...bk,
        studentCardStatus: nextStatus,
        studentCardNote: adminNote?.trim() || defaultNote,
      };
      return targetBooking;
    });

    localStorage.setItem("rosea_bookings", JSON.stringify(updatedList));

    if (targetBooking) {
      void upsertBookingToSupabase(toSupabaseBookingRow(targetBooking));
      appendAdminLog({
        id: `std-${Date.now()}`,
        type: "confirm",
        title:
          decision === "verified"
            ? `Tələbə kartı təsdiqləndi (${targetBooking.customerName || targetBooking.id})`
            : `Tələbə kartı rədd edildi (${targetBooking.customerName || targetBooking.id})`,
        detail: `${targetBooking.studentDocName || "Kart"} · ${
          adminNote?.trim() ||
          (decision === "verified" ? "Təsdiqləndi" : "Rədd edildi")
        }`,
        timestamp: new Date().toLocaleString("az-AZ", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }

    return updatedList;
  } catch {
    return [];
  }
}

async function triggerRealBrowserNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  try {
    if (Notification.permission === "default") {
      await Notification.requestPermission();
    }
    if (Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {
    // ignore browser blocks
  }
}

function getChannelLabel(ch?: ReminderChannel): string {
  if (ch === "email") return "E-poçt (Gmail)";
  if (ch === "sms_whatsapp") return "SMS / WhatsApp";
  if (ch === "all") return "Hamısı (Gmail + Brauzer + SMS/WP)";
  return "Brauzer Bildirişi";
}

function checkIsBirthdayForDate(
  birthDateStr?: string,
  targetDateStr?: string
): boolean {
  if (!birthDateStr) return false;
  const bParts = birthDateStr.split("-");
  if (bParts.length !== 3) return false;
  const bMonth = Number(bParts[1]);
  const bDay = Number(bParts[2]);
  if (!bMonth || !bDay) return false;

  let cMonth = 0;
  let cDay = 0;
  if (targetDateStr && /^\d{4}-\d{2}-\d{2}$/.test(targetDateStr.trim())) {
    const tParts = targetDateStr.trim().split("-");
    cMonth = Number(tParts[1]);
    cDay = Number(tParts[2]);
  } else {
    const now = new Date();
    cMonth = now.getMonth() + 1;
    cDay = now.getDate();
  }

  return bMonth === cMonth && bDay === cDay;
}

async function analyzeStudentCardPhoto(file: File): Promise<{
  ok: boolean;
  dataUrl: string;
  uploadedUrl?: string;
  message: string;
}> {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return {
      ok: false,
      dataUrl: "",
      message: "Yalnız JPG, PNG və ya WEBP formatında tələbə kartı şəkli yükləyin.",
    };
  }
  if (file.size > 5 * 1024 * 1024) {
    return {
      ok: false,
      dataUrl: "",
      message: "Şəkil ölçüsü 5 MB-dan böyük ola bilməz.",
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Read error"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Image load error"));
    el.src = dataUrl;
  });

  if (img.naturalWidth < 260 || img.naturalHeight < 150) {
    return {
      ok: false,
      dataUrl: "",
      message:
        "Şəkil çox kiçik və ya bulanıqdır. Tələbə kartındakı yazı və foto aydın görünməlidir.",
    };
  }

  const ratio = img.naturalWidth / img.naturalHeight;
  if (ratio < 1.2 || ratio > 2.4) {
    return {
      ok: false,
      dataUrl: "",
      message:
        "Bu şəkil standart tələbə kartı formasına uyğun deyil. Kartı üfüqi və tam çərçivədə çəkin.",
    };
  }

  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 100;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      ok: true,
      dataUrl,
      message:
        "Şəkil yükləndi. Zəhmət olmasa kartın sizə məxsus olduğunu təsdiqləyin — son yoxlama Admin tərəfindən aparılacaq.",
    };
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

  let sumLuma = 0;
  let minLuma = 255;
  let maxLuma = 0;
  const totalPixels = pixels.length / 4;

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    sumLuma += luma;
    if (luma < minLuma) minLuma = luma;
    if (luma > maxLuma) maxLuma = luma;
  }

  const avgLuma = sumLuma / totalPixels;
  const contrast = maxLuma - minLuma;

  if (avgLuma < 22 || avgLuma > 246 || contrast < 45) {
    return {
      ok: false,
      dataUrl: "",
      message:
        "Şəkildə aydın mətn və kart detalları seçilmir. İşıqlı mühitdə tələbə kartının şəklini çəkin.",
    };
  }

  let uploadedUrl: string | undefined;
  try {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const safePath = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;
    const uploaded = await uploadPublicFile("student-cards", safePath, file);
    if (uploaded) {
      uploadedUrl = uploaded;
    }
  } catch {
    // fallback to dataUrl
  }

  return {
    ok: true,
    dataUrl,
    uploadedUrl,
    message:
      "Tələbə kartı şəkli yükləndi. Davam etmək üçün bu kartın sizə məxsus olduğunu təsdiqləyin; 5% endirim Admin hissəsində kartınız yoxlanılıb təsdiqləndikdən sonra rəsmiləşəcək.",
  };
}

function FourPointSparkleStar({
  size,
  variant,
}: {
  size: number;
  variant: "gold" | "emerald" | "champagne";
}) {
  const fillColor =
    variant === "emerald"
      ? "#183a32"
      : variant === "champagne"
      ? "#f8eed6"
      : "#d4a853";
  const accentColor = variant === "emerald" ? "#c6a467" : "#183a32";

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <path
        d="M18 1C20.2 11.4 24.6 15.8 35 18C24.6 20.2 20.2 24.6 18 35C15.8 24.6 11.4 20.2 1 18C11.4 15.8 15.8 11.4 18 1Z"
        fill={fillColor}
      />
      <circle cx="18" cy="18" r="2.2" fill={accentColor} />
    </svg>
  );
}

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
    calendarTitle: string;
    calendarSub: string;
    loginTab: string;
    registerTab: string;
    firstName: string;
    lastName: string;
    phone: string;
    birthDate: string;
    email: string;
    password: string;
    confirmPassword: string;
    forgotBtn: string;
    resetTitle: string;
    resetSub: string;
    btnLogin: string;
    btnRegister: string;
    btnReset: string;
    backLogin: string;
    bdayActive: string;
    studentTitle: string;
    studentHint: string;
    nextBtn: string;
    prevBtn: string;
    restartBtn: string;
    confirmBookingBtn: string;
    bookingSuccess: string;
    reminder24h: string;
    footer: string;
  }
> = {
  az: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə Kartı", guide: "Bələdçi", contact: "Əlaqələr" },
    account: "Hesabım",
    calendarTitle: "Təqvim Rezervasiyası",
    calendarSub: "Ardıcıl kviz: mütəxəssis seçildikdə filialı və ixtisası avtomatik götürülür",
    loginTab: "Daxil ol",
    registerTab: "Qeydiyyatdan keç",
    firstName: "Ad",
    lastName: "Soyad",
    phone: "Telefon nömrəsi",
    birthDate: "Doğum tarixi",
    email: "E-poçt (Gmail)",
    password: "Şifrə",
    confirmPassword: "Şifrəni təkrar yazın",
    forgotBtn: "Şifrəni unutmusunuz?",
    resetTitle: "Şifrənin bərpası",
    resetSub: "Gmail ünvanınızı yazın, 6 rəqəmli kod gəlsin, təsdiqləyin və yeni şifrə təyin edin.",
    btnLogin: "Daxil ol",
    btnRegister: "Qeydiyyatdan keç (+2 Xal)",
    btnReset: "Şifrəni yenilə",
    backLogin: "Girişə qayıt",
    bdayActive: `Doğum tarixinizə uyğun ${BIRTHDAY_DISCOUNT_PCT}% Ad Günü Endirimi aktivdir!`,
    studentTitle: `Tələbə Kartı & Endirimi (${STUDENT_DISCOUNT_PCT}%)`,
    studentHint: "Tələbə kartının aydın şəklini yükləyin və sizə məxsus olduğunu təsdiqləyin; yekun təsdiqi Admin hissəsində siz verəcəksiniz.",
    nextBtn: "Davam et",
    prevBtn: "Geri",
    restartBtn: "Yenidən başla",
    confirmBookingBtn: "Rezervasiyanı Təsdiqlə",
    bookingSuccess: "✦ Rezervasiyanız uğurla tamamlandı və +2 bonus xal əlavə olundu!",
    reminder24h: "Seansdan 24 saat öncə bildiriş xatırlatması aktivləşdirildi.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə Kartı", guide: "Bələdçi", contact: "Əlaqələr" },
    account: "Hesabım",
    calendarTitle: "Təqvim Rezervasiyası",
    calendarSub: "Пошаговый квиз: при выборе мастера филиал и профиль подставляются автоматически",
    loginTab: "Войти",
    registerTab: "Регистрация",
    firstName: "Имя",
    lastName: "Фамилия",
    phone: "Телефон",
    birthDate: "Дата рождения",
    email: "Эл. почта (Gmail)",
    password: "Пароль",
    confirmPassword: "Повторите пароль",
    forgotBtn: "Забыли пароль?",
    resetTitle: "Восстановление пароля",
    resetSub: "Введите Gmail, получите 6-значный код, подтвердите его и задайте новый пароль.",
    btnLogin: "Войти",
    btnRegister: "Зарегистрироваться (+2 балла)",
    btnReset: "Обновить пароль",
    backLogin: "Назад ко входу",
    bdayActive: `По вашей дате рождения активна скидка ${BIRTHDAY_DISCOUNT_PCT}% ко дню рождения!`,
    studentTitle: `Студенческий билет и скидка (${STUDENT_DISCOUNT_PCT}%)`,
    studentHint: "Загрузите чёткое фото студенческого билета и подтвердите принадлежность; финальное подтверждение выполняет администратор.",
    nextBtn: "Далее",
    prevBtn: "Назад",
    restartBtn: "Начать заново",
    confirmBookingBtn: "Подтвердить запись",
    bookingSuccess: "✦ Запись успешно завершена, начислено +2 бонусных балла!",
    reminder24h: "Напоминание за 24 часа до визита активировано.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  en: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə Kartı", guide: "Bələdçi", contact: "Əlaqələr" },
    account: "Hesabım",
    calendarTitle: "Təqvim Rezervasiyası",
    calendarSub: "Step-by-step quiz: specialist branch and specialty are applied automatically",
    loginTab: "Sign In",
    registerTab: "Register",
    firstName: "First Name",
    lastName: "Last Name",
    phone: "Phone number",
    birthDate: "Date of birth",
    email: "Email (Gmail)",
    password: "Password",
    confirmPassword: "Confirm password",
    forgotBtn: "Forgot password?",
    resetTitle: "Account recovery",
    resetSub: "Enter your Gmail, verify the 6-digit code, and set a new password.",
    btnLogin: "Sign In",
    btnRegister: "Register (+2 Points)",
    btnReset: "Reset password",
    backLogin: "Back to Sign In",
    bdayActive: `${BIRTHDAY_DISCOUNT_PCT}% Birthday Discount is active based on your birth date!`,
    studentTitle: `Student ID & Discount (${STUDENT_DISCOUNT_PCT}%)`,
    studentHint: "Upload a clear student ID photo and confirm ownership; final approval is completed in Admin.",
    nextBtn: "Continue",
    prevBtn: "Back",
    restartBtn: "Start over",
    confirmBookingBtn: "Confirm Reservation",
    bookingSuccess: "✦ Your reservation is completed and +2 bonus points were awarded!",
    reminder24h: "24-hour advance reminder notification is active.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  tr: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə Kartı", guide: "Bələdçi", contact: "Əlaqələr" },
    account: "Hesabım",
    calendarTitle: "Təqvim Rezervasiyası",
    calendarSub: "Adım adım quiz: uzman seçildiğinde şubesi ve uzmanlık alanı otomatik uygulanır",
    loginTab: "Giriş yap",
    registerTab: "Kayıt ol",
    firstName: "Ad",
    lastName: "Soyad",
    phone: "Telefon numarası",
    birthDate: "Doğum tarihi",
    email: "E-posta (Gmail)",
    password: "Şifre",
    confirmPassword: "Şifreyi tekrar yazın",
    forgotBtn: "Şifrenizi mi unuttunuz?",
    resetTitle: "Şifre sıfırlama",
    resetSub: "Gmail adresinizi yazın, 6 haneli kodu onaylayın ve yeni şifre belirleyin.",
    btnLogin: "Giriş yap",
    btnRegister: "Kayıt ol (+2 Puan)",
    btnReset: "Şifreyi yenile",
    backLogin: "Girişe dön",
    bdayActive: `Doğum tarihinize göre %${BIRTHDAY_DISCOUNT_PCT} Doğum Günü İndirimi aktif!`,
    studentTitle: `Öğrenci Kartı & İndirimi (%${STUDENT_DISCOUNT_PCT})`,
    studentHint: "Öğrenci kartı fotoğrafını yükleyip size ait olduğunu onaylayın; son onay Admin panelde yapılır.",
    nextBtn: "Devam et",
    prevBtn: "Geri",
    restartBtn: "Yeniden başla",
    confirmBookingBtn: "Rezervasyonu Onayla",
    bookingSuccess: "✦ Rezervasyonunuz tamamlandı ve +2 bonus puan eklendi!",
    reminder24h: "Randevudan 24 saat önce hatırlatma bildirimi aktif.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

export default function BookingPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [forgotMode, setForgotMode] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [showResetPass, setShowResetPass] = useState(false);
  const [currentUser, setCurrentUser] = useState<RoseaUser | null>(null);
  const [savedBookings, setSavedBookings] = useState<SavedBooking[]>([]);
  const [authMsg, setAuthMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const [sentVerificationCode, setSentVerificationCode] = useState<string>("");
  const [enteredSixDigitCode, setEnteredSixDigitCode] = useState<string>("");
  const [isEmailVerified, setIsEmailVerified] = useState<boolean>(false);
  const [sendingCode, setSendingCode] = useState<boolean>(false);

  const [resetSentCode, setResetSentCode] = useState<string>("");
  const [resetEnteredCode, setResetEnteredCode] = useState<string>("");
  const [isResetCodeVerified, setIsResetCodeVerified] = useState<boolean>(false);
  const [sendingResetCode, setSendingResetCode] = useState<boolean>(false);
  const [newResetPassword, setNewResetPassword] = useState<string>("");
  const [confirmResetPassword, setConfirmResetPassword] = useState<string>("");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
    password: "",
    confirmPassword: "",
  });

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [selectedCard, setSelectedCard] =
    useState<SelectedBookingCard | null>(null);

  const [preselectedService, setPreselectedService] =
    useState<ServiceOption | null>(null);
  const [skipServiceSteps, setSkipServiceSteps] = useState<boolean>(false);

  const [preselectedSpecialist, setPreselectedSpecialist] =
    useState<SpecialistOption | null>(null);
  const [skipSpecialistStep, setSkipSpecialistStep] = useState<boolean>(false);
  const [skipBranchStep, setSkipBranchStep] = useState<boolean>(false);
  const [skipCategoryForSpecialist, setSkipCategoryForSpecialist] =
    useState<boolean>(false);
  const [skipSingleServiceForSpecialist, setSkipSingleServiceForSpecialist] =
    useState<boolean>(false);

  const [guestsCount, setGuestsCount] = useState<number>(1);
  const [selectedBranch, setSelectedBranch] = useState<BranchName>("Port Baku");

  const [guestsData, setGuestsData] = useState<GuestSelection[]>(() => [
    createInitialGuest(
      0,
      "Port Baku",
      new Date().toISOString().slice(0, 10),
      null,
      null
    ),
  ]);

  const screens = useMemo(
    () =>
      buildSequentialScreens(
        guestsCount,
        skipSpecialistStep,
        skipServiceSteps || skipCategoryForSpecialist,
        skipServiceSteps || skipSingleServiceForSpecialist,
        skipBranchStep
      ),
    [
      guestsCount,
      skipSpecialistStep,
      skipServiceSteps,
      skipCategoryForSpecialist,
      skipSingleServiceForSpecialist,
      skipBranchStep,
    ]
  );
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [stageAnimKey, setStageAnimKey] = useState<number>(0);

  const [reminderChannel, setReminderChannel] =
    useState<ReminderChannel>("all");
  const [selectedPointTier, setSelectedPointTier] = useState<number>(0);

  const [studentDiscountChecked, setStudentDiscountChecked] =
    useState<boolean>(false);
  const [studentCardOwnerConfirmed, setStudentCardOwnerConfirmed] =
    useState<boolean>(false);
  const [studentPhotoName, setStudentPhotoName] = useState<string>("");
  const [studentPhotoDataUrl, setStudentPhotoDataUrl] = useState<string>("");
  const [studentCardStatus, setStudentCardStatus] =
    useState<StudentCardReviewStatus>("none");
  const [studentCardFeedback, setStudentCardFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [checkingStudentPhoto, setCheckingStudentPhoto] =
    useState<boolean>(false);
  const [studentInputKey, setStudentInputKey] = useState<number>(0);

  const [bookingBanner, setBookingBanner] = useState<string>("");
  const [emailNotifyStatus, setEmailNotifyStatus] = useState<string>("");
  const [bookingError, setBookingError] = useState<string>("");

  const langBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncFromStorage = () => {
      const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
      if (savedLang && UI_TEXT[savedLang]) {
        setLang(savedLang);
      }

      const savedUserRaw = localStorage.getItem("rosea_current_user");
      if (savedUserRaw) {
        try {
          const parsed = JSON.parse(savedUserRaw) as RoseaUser;
          setCurrentUser(parsed);
          if (parsed.birthDate) {
            setForm((prev) => ({ ...prev, birthDate: parsed.birthDate }));
          }
        } catch {
          // ignore
        }
      }

      const savedBookingsRaw = localStorage.getItem("rosea_bookings");
      if (savedBookingsRaw) {
        try {
          setSavedBookings(JSON.parse(savedBookingsRaw) as SavedBooking[]);
        } catch {
          // ignore
        }
      }

      setSelectedCard(findSelectedBookingCard());

      const lockedSrv = findPreselectedService();
      const lockedSpec = findPreselectedSpecialist();

      let activeBranch: BranchName = "Port Baku";
      let autoSpecSingleService: ServiceOption | null = null;

      if (lockedSpec) {
        activeBranch = lockedSpec.branch;
        const specServices = getServicesForSpecialist(lockedSpec);
        setPreselectedSpecialist(lockedSpec);
        setSkipSpecialistStep(true);
        setSkipBranchStep(true);
        setSkipCategoryForSpecialist(true);

        if (specServices.length === 1) {
          autoSpecSingleService = specServices[0];
          setSkipSingleServiceForSpecialist(true);
        } else {
          setSkipSingleServiceForSpecialist(false);
        }
      } else {
        setPreselectedSpecialist(null);
        setSkipSpecialistStep(false);
        setSkipBranchStep(false);
        setSkipCategoryForSpecialist(false);
        setSkipSingleServiceForSpecialist(false);
        if (lockedSrv && !lockedSrv.service.branches.includes("Port Baku")) {
          activeBranch = lockedSrv.service.branches[0] || "Port Baku";
        }
      }

      if (lockedSrv) {
        setPreselectedService(lockedSrv.service);
        if (lockedSrv.locked) {
          setSkipServiceSteps(true);
        }
      } else {
        setPreselectedService(null);
        setSkipServiceSteps(false);
      }

      setSelectedBranch(activeBranch);

      setGuestsData((prev) =>
        prev.map((g, idx) => {
          if (idx !== 0) return g;
          const cat: CategoryKey = lockedSrv
            ? lockedSrv.service.category
            : lockedSpec
            ? lockedSpec.category
            : g.category;

          const srvId =
            lockedSrv && lockedSrv.service.branches.includes(activeBranch)
              ? lockedSrv.service.id
              : autoSpecSingleService
              ? autoSpecSingleService.id
              : getDefaultServiceId(activeBranch, cat);

          const spId =
            lockedSpec && lockedSpec.branch === activeBranch
              ? lockedSpec.id
              : getDefaultSpecialistId(activeBranch, cat);

          return {
            ...g,
            category: cat,
            serviceId: srvId,
            specialistId: spId,
          };
        })
      );
    };

    syncFromStorage();
    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langBoxRef.current && !langBoxRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const resetForgotState = () => {
    setResetSentCode("");
    setResetEnteredCode("");
    setIsResetCodeVerified(false);
    setNewResetPassword("");
    setConfirmResetPassword("");
  };

  const handleRemoveSelectedCard = () => {
    setSelectedCard(null);
    try {
      localStorage.removeItem(SELECTED_BOOKING_CARD_KEY);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("vip");
        url.searchParams.delete("giftDesign");
        url.searchParams.delete("amount");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // ignore
    }
  };

  const handleClearPreselectedService = () => {
    setPreselectedService(null);
    setSkipServiceSteps(false);
    setBookingError("");

    try {
      localStorage.removeItem(PRESELECTED_SERVICE_STORAGE_KEY);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("service");
        url.searchParams.delete("group");
        url.searchParams.delete("locked");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // ignore
    }

    setGuestsData((prev) =>
      prev.map((g, idx) => {
        if (idx !== 0) return g;
        const fallbackCat: CategoryKey = preselectedSpecialist
          ? preselectedSpecialist.category
          : "nails";
        return {
          ...g,
          category: fallbackCat,
          serviceId: getDefaultServiceId(selectedBranch, fallbackCat),
          specialistId:
            preselectedSpecialist && preselectedSpecialist.branch === selectedBranch
              ? preselectedSpecialist.id
              : getDefaultSpecialistId(selectedBranch, fallbackCat),
        };
      })
    );

    setStageAnimKey((k) => k + 1);
  };

  const handleClearPreselectedSpecialist = () => {
    setPreselectedSpecialist(null);
    setSkipSpecialistStep(false);
    setSkipBranchStep(false);
    setSkipCategoryForSpecialist(false);
    setSkipSingleServiceForSpecialist(false);
    setBookingError("");

    try {
      PRESELECTED_SPECIALIST_STORAGE_KEYS.forEach((key) => {
        localStorage.removeItem(key);
      });
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.delete("specialistId");
        url.searchParams.delete("specialist");
        url.searchParams.delete("branch");
        url.searchParams.delete("category");
        window.history.replaceState({}, "", url.toString());
      }
    } catch {
      // ignore
    }

    setStageAnimKey((k) => k + 1);
  };

  const handleCancelStudentCard = () => {
    setStudentPhotoName("");
    setStudentPhotoDataUrl("");
    setStudentDiscountChecked(false);
    setStudentCardOwnerConfirmed(false);
    setStudentCardStatus("none");
    setStudentCardFeedback({
      ok: true,
      text: "Tələbə kartı ləğv edildi. İstəsəniz yenidən şəkil yükləyə bilərsiniz.",
    });
    setBookingError("");
    setStudentInputKey((k) => k + 1);
  };

  const goToStep = (targetIdx: number) => {
    const bounded = Math.min(screens.length - 1, Math.max(0, targetIdx));
    setStepIndex(bounded);
    setStageAnimKey((k) => k + 1);
  };

  const handleSelectPeople = (count: number) => {
    setGuestsCount(count);
    setGuestsData((prev) => {
      const next: GuestSelection[] = [];
      for (let i = 0; i < count; i += 1) {
        if (prev[i]) {
          const validSrv = SERVICES_CATALOG.find(
            (s) =>
              s.id === prev[i].serviceId && s.branches.includes(selectedBranch)
          );
          const validSp = SPECIALISTS_CATALOG.find(
            (sp) =>
              sp.id === prev[i].specialistId &&
              sp.branch === selectedBranch &&
              sp.category === prev[i].category
          );
          next.push({
            ...prev[i],
            guestIndex: i,
            serviceId: validSrv
              ? validSrv.id
              : getDefaultServiceId(selectedBranch, prev[i].category),
            specialistId: validSp
              ? validSp.id
              : getDefaultSpecialistId(selectedBranch, prev[i].category),
          });
        } else {
          next.push(createInitialGuest(i, selectedBranch, todayIso, null, null));
        }
      }
      return next;
    });
  };

  const handleSelectBranch = (branch: BranchName) => {
    setSelectedBranch(branch);
    setGuestsData((prev) =>
      prev.map((g, idx) => {
        if (idx === 0) {
          const nextCat: CategoryKey =
            preselectedService && skipServiceSteps
              ? preselectedService.category
              : preselectedSpecialist && skipSpecialistStep
              ? preselectedSpecialist.category
              : g.category;

          const nextSrvId =
            preselectedService &&
            skipServiceSteps &&
            preselectedService.branches.includes(branch)
              ? preselectedService.id
              : SERVICES_CATALOG.find(
                  (s) => s.id === g.serviceId && s.branches.includes(branch)
                )?.id || getDefaultServiceId(branch, nextCat);

          const nextSpId =
            preselectedSpecialist &&
            skipSpecialistStep &&
            preselectedSpecialist.branch === branch
              ? preselectedSpecialist.id
              : SPECIALISTS_CATALOG.find(
                  (sp) =>
                    sp.id === g.specialistId &&
                    sp.branch === branch &&
                    sp.category === nextCat
                )?.id || getDefaultSpecialistId(branch, nextCat);

          return {
            ...g,
            category: nextCat,
            serviceId: nextSrvId,
            specialistId: nextSpId,
          };
        }

        const validSrv = SERVICES_CATALOG.find(
          (s) => s.id === g.serviceId && s.branches.includes(branch)
        );
        const validSp = SPECIALISTS_CATALOG.find(
          (sp) =>
            sp.id === g.specialistId &&
            sp.branch === branch &&
            sp.category === g.category
        );
        return {
          ...g,
          serviceId: validSrv
            ? validSrv.id
            : getDefaultServiceId(branch, g.category),
          specialistId: validSp
            ? validSp.id
            : getDefaultSpecialistId(branch, g.category),
        };
      })
    );
  };

  const updatePersonField = (
    personIdx: number,
    patch: Partial<GuestSelection>
  ) => {
    setGuestsData((prev) =>
      prev.map((g) => {
        if (g.guestIndex !== personIdx) return g;
        const updated = { ...g, ...patch };
        if (patch.category && patch.category !== g.category) {
          updated.serviceId = getDefaultServiceId(selectedBranch, patch.category);
          if (
            personIdx === 0 &&
            preselectedSpecialist &&
            skipSpecialistStep &&
            preselectedSpecialist.branch === selectedBranch &&
            preselectedSpecialist.category === patch.category
          ) {
            updated.specialistId = preselectedSpecialist.id;
          } else {
            updated.specialistId = getDefaultSpecialistId(
              selectedBranch,
              patch.category
            );
          }
        }
        return updated;
      })
    );
  };

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    localStorage.setItem("rosea_lang", newLang);
  };

  const t = UI_TEXT[lang];

  const effectiveBirthDate = currentUser?.birthDate || form.birthDate;
  const primaryBookingDate = guestsData[0]?.date || todayIso;

  const isBirthday = useMemo(
    () => checkIsBirthdayForDate(effectiveBirthDate, primaryBookingDate),
    [effectiveBirthDate, primaryBookingDate]
  );

  const computedGuests = useMemo(() => {
    return guestsData.map((g) => {
      const catServices = SERVICES_CATALOG.filter(
        (s) => s.category === g.category && s.branches.includes(selectedBranch)
      );
      const srv =
        SERVICES_CATALOG.find((s) => s.id === g.serviceId) ||
        catServices[0] ||
        SERVICES_CATALOG[0];

      const catSpecialists = SPECIALISTS_CATALOG.filter(
        (sp) => sp.branch === selectedBranch && sp.category === g.category
      );
      const sp =
        SPECIALISTS_CATALOG.find((item) => item.id === g.specialistId) ||
        catSpecialists[0] ||
        SPECIALISTS_CATALOG[0];

      const blockedByOtherGuests = guestsData
        .filter(
          (other) =>
            other.guestIndex !== g.guestIndex &&
            other.date === g.date &&
            other.specialistId === sp.id
        )
        .map((other) => other.timeSlot);

      const slots = buildDailySchedule(
        g.date,
        selectedBranch,
        sp.id,
        savedBookings,
        blockedByOtherGuests
      );

      const chosenSlotObj =
        slots.find((s) => s.slot === g.timeSlot && !s.booked) ||
        slots.find((s) => !s.booked) ||
        slots[0];

      return {
        guest: g,
        catServices,
        service: srv,
        catSpecialists,
        specialist: sp,
        slots,
        activeSlot: chosenSlotObj,
      };
    });
  }, [guestsData, selectedBranch, savedBookings]);

  const userBalance = currentUser?.bonusPoints ?? 0;

  const pricingSummary = useMemo(() => {
    const baseTotal = computedGuests.reduce(
      (sum, item) => sum + item.service.price,
      0
    );
    const discounts: string[] = [];
    let totalPct = 0;

    const avgSlotDiscount =
      computedGuests.length > 0
        ? Math.round(
            computedGuests.reduce(
              (acc, item) =>
                acc +
                (!item.activeSlot?.booked ? item.activeSlot?.discountPct || 0 : 0),
              0
            ) / computedGuests.length
          )
        : 0;

    if (avgSlotDiscount > 0) {
      totalPct += avgSlotDiscount;
      discounts.push(`Saat endirimi (-${avgSlotDiscount}%)`);
    }

    const groupDiscountPct = getGroupDiscountByGuests(guestsCount);
    if (groupDiscountPct > 0) {
      totalPct += groupDiscountPct;
      discounts.push(`Qrup (${guestsCount} nəfər · -${groupDiscountPct}%)`);
    }

    if (isBirthday) {
      totalPct += BIRTHDAY_DISCOUNT_PCT;
      discounts.push(`Ad Günü (-${BIRTHDAY_DISCOUNT_PCT}%)`);
    }
    if (
      studentDiscountChecked &&
      studentPhotoName &&
      studentCardOwnerConfirmed &&
      studentCardStatus === "pending_admin"
    ) {
      totalPct += STUDENT_DISCOUNT_PCT;
      discounts.push(
        `Tələbə (-${STUDENT_DISCOUNT_PCT}%, Admin təsdiqi gözləyir)`
      );
    }

    const cappedPct = Math.min(totalPct, MAX_TOTAL_DISCOUNT_PCT);
    const afterPctPrice = baseTotal * (1 - cappedPct / 100);

    const activeTier =
      selectedPointTier > 0 && userBalance >= selectedPointTier
        ? POINT_REDEMPTION_TIERS.find((tr) => tr.points === selectedPointTier) ||
          null
        : null;

    const pointAznOff = activeTier ? activeTier.aznOff : 0;
    const redeemedPoints = activeTier ? activeTier.points : 0;

    if (activeTier) {
      discounts.push(
        `Xal endirimi (-${activeTier.aznOff} AZN / ${activeTier.points} xal)`
      );
    }

    const finalPrice = Number(
      Math.max(0, afterPctPrice - pointAznOff).toFixed(2)
    );
    const earnedPoints = COMPLETION_BONUS_POINTS;

    return {
      baseTotal,
      finalPrice,
      cappedPct,
      groupDiscountPct,
      pointAznOff,
      redeemedPoints,
      discounts,
      earnedPoints,
    };
  }, [
    computedGuests,
    guestsCount,
    isBirthday,
    studentDiscountChecked,
    studentPhotoName,
    studentCardOwnerConfirmed,
    studentCardStatus,
    selectedPointTier,
    userBalance,
  ]);

  const handleStudentFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    setBookingError("");

    if (!file) {
      setStudentPhotoName("");
      setStudentPhotoDataUrl("");
      setStudentDiscountChecked(false);
      setStudentCardOwnerConfirmed(false);
      setStudentCardStatus("none");
      setStudentCardFeedback(null);
      return;
    }

    setCheckingStudentPhoto(true);
    setStudentCardFeedback(null);
    setStudentCardOwnerConfirmed(false);

    try {
      const check = await analyzeStudentCardPhoto(file);
      if (!check.ok) {
        setStudentPhotoName("");
        setStudentPhotoDataUrl("");
        setStudentDiscountChecked(false);
        setStudentCardStatus("rejected");
        setStudentCardFeedback({ ok: false, text: check.message });
      } else {
        setStudentPhotoName(file.name);
        setStudentPhotoDataUrl(check.uploadedUrl || check.dataUrl);
        setStudentDiscountChecked(true);
        setStudentCardStatus("pending_admin");
        setStudentCardFeedback({ ok: true, text: check.message });
      }
    } catch {
      setStudentPhotoName("");
      setStudentPhotoDataUrl("");
      setStudentDiscountChecked(false);
      setStudentCardStatus("rejected");
      setStudentCardFeedback({
        ok: false,
        text: "Şəkil emal edilərkən xəta baş verdi. Yenidən cəhd edin.",
      });
    } finally {
      setCheckingStudentPhoto(false);
    }
  };

    const handleSendGmailVerificationCode = async () => {
    setAuthMsg(null);
    const cleanEmail = form.email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.endsWith("@gmail.com")) {
      setAuthMsg({
        type: "error",
        text: "Düzgün Gmail ünvanı daxil edin.",
      });
      return;
    }

    setSendingCode(true);
    setEnteredSixDigitCode("");
    setIsEmailVerified(false);
    setSentVerificationCode("");

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          purpose: "booking",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setAuthMsg({
          type: "error",
          text: data.message || "Kod Gmail-ə göndərilə bilmədi.",
        });
        return;
      }

      setAuthMsg({
        type: "success",
        text: `Təsdiq kodu ${cleanEmail} Gmail ünvanına göndərildi.`,
      });
    } catch {
      setAuthMsg({
        type: "error",
        text: "Kod göndərilmədi. Yenidən cəhd edin.",
      });
    } finally {
      setSendingCode(false);
    }
  };

    const handleVerifySixDigitCode = async () => {
    setAuthMsg(null);

    const cleanEmail = form.email.trim().toLowerCase();
    const code = enteredSixDigitCode.trim();

    if (!/^\d{6}$/.test(code)) {
      setAuthMsg({
        type: "error",
        text: "Gmail-ə gələn 6 rəqəmli kodu daxil edin.",
      });
      return;
    }

    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          code,
          purpose: "booking",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setAuthMsg({
          type: "error",
          text: data.message || "Kod yanlışdır və ya vaxtı bitib.",
        });
        return;
      }

      setIsEmailVerified(true);
      setAuthMsg({
        type: "success",
        text: "Gmail uğurla təsdiqləndi!",
      });
    } catch {
      setAuthMsg({
        type: "error",
        text: "Kod təsdiqlənmədi. Yenidən cəhd edin.",
      });
    }
  };

    const handleSendResetVerificationCode = async () => {
    setAuthMsg(null);
    const cleanEmail = form.email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.endsWith("@gmail.com")) {
      setAuthMsg({
        type: "error",
        text: "Düzgün Gmail ünvanı daxil edin.",
      });
      return;
    }

    const rawUsers = localStorage.getItem("rosea_users");
    const users: RoseaUser[] = rawUsers ? JSON.parse(rawUsers) : [];
    const exists = users.some((u) => u.email.toLowerCase() === cleanEmail);

    if (!exists) {
      setAuthMsg({
        type: "error",
        text: "Bu Gmail ilə qeydiyyatdan keçmiş hesab tapılmadı.",
      });
      return;
    }

    setResetSentCode("sent");
    setResetEnteredCode("");
    setIsResetCodeVerified(false);
    setSendingResetCode(true);

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          purpose: "reset",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setResetSentCode("");
        setAuthMsg({
          type: "error",
          text: data.message || "Bərpa kodu göndərilə bilmədi.",
        });
        return;
      }

      setAuthMsg({
        type: "success",
        text: `Bərpa kodu ${cleanEmail} Gmail ünvanına göndərildi.`,
      });
    } catch {
      setResetSentCode("");
      setAuthMsg({
        type: "error",
        text: "Kod göndərilə bilmədi. Yenidən cəhd edin.",
      });
    } finally {
      setSendingResetCode(false);
    }
  };

    const handleVerifyResetCode = async () => {
    setAuthMsg(null);

    const cleanEmail = form.email.trim().toLowerCase();
    const code = resetEnteredCode.trim();

    if (!/^\d{6}$/.test(code)) {
      setAuthMsg({
        type: "error",
        text: "Gmail-ə gələn 6 rəqəmli kodu daxil edin.",
      });
      return;
    }

    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          code,
          purpose: "reset",
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        setAuthMsg({
          type: "error",
          text: data.message || "Kod yanlışdır və ya vaxtı bitib.",
        });
        return;
      }

      setIsResetCodeVerified(true);
      setAuthMsg({
        type: "success",
        text: "Gmail təsdiqləndi! Yeni şifrənizi təyin edə bilərsiniz.",
      });
    } catch {
      setAuthMsg({
        type: "error",
        text: "Kod təsdiqlənmədi. Yenidən cəhd edin.",
      });
    }
  };

  const handleAuthSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthMsg(null);

    if (!form.email.trim()) {
      setAuthMsg({ type: "error", text: "E-poçt ünvanını daxil edin." });
      return;
    }

    const rawUsers = localStorage.getItem("rosea_users");
    const users: RoseaUser[] = rawUsers ? JSON.parse(rawUsers) : [];

    if (forgotMode) {
      const cleanEmail = form.email.trim().toLowerCase();
      const idx = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
      if (idx === -1) {
        setAuthMsg({ type: "error", text: "Bu e-poçt ilə hesab tapılmadı." });
        return;
      }
      if (!isResetCodeVerified) {
        setAuthMsg({
          type: "error",
          text: "Şifrəni dəyişmək üçün əvvəlcə Gmail-inizə gələn 6 rəqəmli kodu daxil edib təsdiqləyin.",
        });
        return;
      }
      if (!newResetPassword || newResetPassword.length < 8) {
        setAuthMsg({
          type: "error",
          text: "Yeni şifrə ən azı 8 simvoldan ibarət olmalıdır.",
        });
        return;
      }
      if (newResetPassword !== confirmResetPassword) {
        setAuthMsg({
          type: "error",
          text: "Yeni şifrə ilə təkrar şifrə uyğun gəlmir.",
        });
        return;
      }

      const updatedAccount: RoseaUser = {
        ...users[idx],
        password: newResetPassword,
      };
      users[idx] = updatedAccount;
      localStorage.setItem("rosea_users", JSON.stringify(users));
      void upsertProfileToSupabase(toSupabaseProfileRow(updatedAccount));

      if (currentUser && currentUser.email.toLowerCase() === cleanEmail) {
        setCurrentUser(updatedAccount);
        localStorage.setItem(
          "rosea_current_user",
          JSON.stringify(updatedAccount)
        );
      }

      resetForgotState();
      setForgotMode(false);
      setAuthMode("login");
      setForm((prev) => ({ ...prev, password: "" }));
      setAuthMsg({
        type: "success",
        text: "Gmail təsdiqləndi və yeni şifrəniz uğurla yeniləndi! İndi yeni şifrə ilə daxil ola bilərsiniz.",
      });
      return;
    }

    if (authMode === "register") {
      if (
        !form.firstName.trim() ||
        !form.lastName.trim() ||
        !form.phone.trim() ||
        !form.birthDate ||
        !form.password
      ) {
        setAuthMsg({ type: "error", text: "Bütün xanaları doldurun." });
        return;
      }
      if (!form.email.trim().toLowerCase().endsWith("@gmail.com")) {
        setAuthMsg({
          type: "error",
          text: "Zəhmət olmasa düzgün @gmail.com ünvanı daxil edin.",
        });
        return;
      }
      if (!isEmailVerified) {
        setAuthMsg({
          type: "error",
          text: "Başqasının Gmail-i ilə qeydiyyatın qarşısını almaq üçün əvvəlcə Gmail-inizə gələn 6 rəqəmli kodu daxil edib təsdiqləyin.",
        });
        return;
      }
      if (form.password.length < 8) {
        setAuthMsg({
          type: "error",
          text: "Şifrə ən azı 8 simvoldan ibarət olmalıdır.",
        });
        return;
      }
      if (form.password !== form.confirmPassword) {
        setAuthMsg({ type: "error", text: "Şifrələr uyğun gəlmir." });
        return;
      }

      const newUser: RoseaUser = {
        id: `USR-${Date.now()}`,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        birthDate: form.birthDate,
        password: form.password,
        bonusPoints: 2,
        vipTier: "None",
        createdAt: new Date().toISOString(),
      };

      const nextUsers = users.filter((u) => u.email !== newUser.email);
      nextUsers.push(newUser);
      localStorage.setItem("rosea_users", JSON.stringify(nextUsers));
      localStorage.setItem("rosea_current_user", JSON.stringify(newUser));
      setCurrentUser(newUser);
      void upsertProfileToSupabase(toSupabaseProfileRow(newUser));

      appendAdminLog({
        id: `reg-${Date.now()}`,
        type: "register",
        title: `${newUser.firstName} ${newUser.lastName} qeydiyyatdan keçdi (Gmail təsdiqli)`,
        detail: `${newUser.email} · ${newUser.phone} · Doğum: ${newUser.birthDate}`,
        timestamp: new Date().toLocaleString("az-AZ", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      });

      void createNotificationInSupabase({
        id: `notif-reg-${Date.now()}`,
        recipient_email: newUser.email,
        title: "Rosēa — Yeni Qeydiyyat (+2 Xal)",
        message: `${newUser.firstName} ${newUser.lastName} Gmail təsdiqi ilə qeydiyyatdan keçdi.`,
        channel: "email",
        status: "sent",
      });

      void triggerRealBrowserNotification(
        "Rosēa — Yeni Qeydiyyat",
        `${newUser.firstName} ${newUser.lastName} Gmail təsdiqi ilə qeydiyyatdan keçdi (+2 xal).`
      );

      setAuthMsg({
        type: "success",
        text: "Gmail təsdiqləndi və qeydiyyat tamamlandı! +2 Bonus Xal əlavə olundu.",
      });
      return;
    }

    if (!form.password) {
      setAuthMsg({ type: "error", text: "Şifrənizi daxil edin." });
      return;
    }

    const found = users.find(
      (u) => u.email.toLowerCase() === form.email.trim().toLowerCase()
    );
    if (!found) {
      setAuthMsg({
        type: "error",
        text: "Hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.",
      });
      return;
    }
    if (found.password !== form.password) {
      setAuthMsg({ type: "error", text: "Şifrə yanlışdır." });
      return;
    }

    localStorage.setItem("rosea_current_user", JSON.stringify(found));
    setCurrentUser(found);
    void upsertProfileToSupabase(toSupabaseProfileRow(found));
    setAuthMsg({
      type: "success",
      text: `Xoş gəlmisiniz, ${found.firstName}!`,
    });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError("");
    setEmailNotifyStatus("");
  if (!currentUser && (
  !form.firstName.trim() ||
  !form.lastName.trim() ||
  !form.phone.trim()
)) {
  setBookingError("Ad, soyad və telefon nömrəsini daxil edin.");
  return;
}

    const hasUploadedStudentCard =
      studentDiscountChecked &&
      Boolean(studentPhotoName) &&
      Boolean(studentPhotoDataUrl);

    if (hasUploadedStudentCard && !studentCardOwnerConfirmed) {
      setBookingError(
        "Yüklənmiş tələbə kartının sizə məxsus olduğunu təsdiqləyin və ya kartı ləğv edin."
      );
      return;
    }

    const details = computedGuests.map((cg) => ({
      guestNumber: cg.guest.guestIndex + 1,
      category: cg.guest.category,
      serviceName: cg.service.name[lang],
      specialistName: cg.specialist.name,
      date: cg.guest.date,
      timeSlot: cg.activeSlot ? cg.activeSlot.slot : cg.guest.timeSlot,
      price: cg.service.price,
    }));

    const resolvedEmail = (currentUser?.email || form.email || "")
      .trim()
      .toLowerCase();

    const newBooking: SavedBooking = {
      id: `BK-${Date.now()}`,
      customerName: currentUser
        ? `${currentUser.firstName} ${currentUser.lastName}`
        : form.firstName || form.lastName
        ? `${form.firstName} ${form.lastName}`.trim()
        : "Qonaq Müştəri",
      customerEmail: resolvedEmail || undefined,
      customerPhone: currentUser?.phone || form.phone || undefined,
      branch: selectedBranch,
      guestsCount,
      guestsDetails: details,
      selectedCard,
      finalPrice: pricingSummary.finalPrice,
      earnedPoints: COMPLETION_BONUS_POINTS,
      redeemedPoints: pricingSummary.redeemedPoints,
      discountsApplied: pricingSummary.discounts,
      studentDocName: hasUploadedStudentCard ? studentPhotoName : undefined,
      studentCardImage: hasUploadedStudentCard
        ? studentPhotoDataUrl
        : undefined,
      studentCardConfirmedByUser: hasUploadedStudentCard
        ? studentCardOwnerConfirmed
        : false,
      studentCardStatus: hasUploadedStudentCard ? "pending_admin" : "none",
      studentCardNote: hasUploadedStudentCard
        ? "İstifadəçi təsdiqlədi · Admin hissəsində təsdiq gözləyir"
        : undefined,
      reminderChannel,
      status: "Aktiv",
      reminder24hSent: false,
      createdAt: new Date().toISOString(),
    };

    const nextBookings = [newBooking, ...savedBookings];
    setSavedBookings(nextBookings);
    localStorage.setItem("rosea_bookings", JSON.stringify(nextBookings));
    await upsertBookingToSupabase(toSupabaseBookingRow(newBooking));

    if (currentUser) {
      const nextPoints = Math.max(
        0,
        currentUser.bonusPoints -
          pricingSummary.redeemedPoints +
          COMPLETION_BONUS_POINTS
      );
      const updatedUser: RoseaUser = {
        ...currentUser,
        bonusPoints: nextPoints,
      };
      setCurrentUser(updatedUser);
      localStorage.setItem("rosea_current_user", JSON.stringify(updatedUser));
      await upsertProfileToSupabase(toSupabaseProfileRow(updatedUser));
      setSelectedPointTier(0);
    }

    const firstG = details[0];
    const chLabel = getChannelLabel(reminderChannel);
    const summaryText = details
      .map(
        (d) =>
          `Şəxs ${d.guestNumber}: ${d.serviceName} (${d.specialistName}, ${d.date} ${d.timeSlot})`
      )
      .join(" | ");

    appendAdminLog({
      id: `bk-${Date.now()}`,
      type: "booking",
      title: `Yeni rezervasiya edildi (${selectedBranch}) · +${COMPLETION_BONUS_POINTS} xal`,
      detail: firstG
        ? `${firstG.serviceName} · Usta: ${firstG.specialistName} · Tarix: ${firstG.date} · Saat: ${firstG.timeSlot} · Bildiriş: ${chLabel} · ${pricingSummary.finalPrice} AZN`
        : `${selectedBranch} · Bildiriş: ${chLabel} · ${pricingSummary.finalPrice} AZN`,
      timestamp: new Date().toLocaleString("az-AZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    if (resolvedEmail) {
      await createNotificationInSupabase({
        id: `notif-bk-${Date.now()}`,
        recipient_email: resolvedEmail,
        title: `Rezervasiya Təsdiqləndi (${selectedBranch})`,
        message: `${summaryText} · Yekun: ${pricingSummary.finalPrice} AZN (+${COMPLETION_BONUS_POINTS} xal)`,
        channel: reminderChannel,
        status: "sent",
      });

      try {
        const mailRes = await fetch("/api/bookings/notify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            toEmail: resolvedEmail,
            customerName: newBooking.customerName,
            bookingId: newBooking.id,
            branch: selectedBranch,
            finalPrice: pricingSummary.finalPrice,
            earnedPoints: COMPLETION_BONUS_POINTS,
            summaryText,
          }),
        });
        const mailData = await mailRes.json();
        if (mailRes.ok && mailData.ok) {
          setEmailNotifyStatus(
            mailData.fallbackDemo
              ? `Gmail bildirişi ${resolvedEmail} üçün hazırlandı (+2 xal verildi; SMTP qurulduqda birbaşa Gmail qutusuna düşəcək).`
              : `Rezervasiyanızın uğurla tamamlanması barədə bildiriş ${resolvedEmail} Gmail ünvanına göndərildi (+2 xal).`
          );
        } else {
          setEmailNotifyStatus(
            `Gmail bildiriş sorğusu ${resolvedEmail} üçün qeydə alındı (+2 xal verildi).`
          );
        }
      } catch {
        setEmailNotifyStatus(
          `Gmail bildiriş sorğusu ${resolvedEmail} üçün qeydə alındı (+2 xal verildi).`
        );
      }
    } else {
      setEmailNotifyStatus(
        "Qeyd: Gmail bildirişi göndərilməsi üçün daxil olun və ya Gmail ünvanınızı yazın (+2 xal verildi)."
      );
    }

    if (reminderChannel === "browser" || reminderChannel === "all") {
      await triggerRealBrowserNotification(
        "Rosēa — Rezervasiya Tamamlandı (+2 Xal)",
        `${selectedBranch}: ${firstG?.serviceName || "Seans"} (${
          firstG?.date || ""
        } ${firstG?.timeSlot || ""}) · +${COMPLETION_BONUS_POINTS} bonus xal`
      );
    }

    setBookingBanner(
      `${t.bookingSuccess} [${selectedBranch}] ${summaryText}${
        selectedCard ? ` · Kart: ${selectedCard.title}` : ""
      }${
        hasUploadedStudentCard
          ? ` · Tələbə kartı Admin təsdiqi üçün göndərildi`
          : ""
      } · Bildiriş seçimi: ${chLabel} · ${pricingSummary.finalPrice} AZN · +${COMPLETION_BONUS_POINTS} bonus xal`
    );
  };

  const currentScreen = screens[stepIndex] || screens[0];

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm" },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne" },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand" },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne" },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm" },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand" },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne" },
  ];

  const getScreenQuestionTitle = (scr: QuizScreen): string => {
    if (scr.kind === "people") return "Neçə nəfər gəlir?";
    if (scr.kind === "branch") return "Filial seçin";
    if (scr.kind === "summary") {
      return `Bildiriş seçimi və yekun təsdiq (${selectedBranch})`;
    }
    const personNum = scr.guestIndex + 1;
    const prefix = guestsCount > 1 ? `${personNum}-ci şəxs · ` : "";
    if (scr.kind === "category") return `${prefix}Kateqoriya seçin`;
    if (scr.kind === "service") {
      if (scr.guestIndex === 0 && preselectedSpecialist && skipSpecialistStep) {
        return `${prefix}${preselectedSpecialist.name} üçün xidmət seçin (${selectedBranch})`;
      }
      return `${prefix}Xidmət seçin (${selectedBranch})`;
    }
    if (scr.kind === "specialist") return `${prefix}Mütəxəssis seçin`;
    return `${prefix}Tarix və boş saat seçin`;
  };

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
    >
      <style jsx global>{`
        :root {
          --champagne-bg: #f9f7f2;
          --champagne-warm: #e6d8bc;
          --sand-gold: #dfd0b0;
          --sand-deep: #cdb98e;
          --emerald: #183a32;
          --emerald-dark: #112a24;
          --emerald-rich: #1e463c;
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
          background-color: #cfa963;
          color: var(--emerald);
          font-family: var(--font-jakarta), sans-serif;
          overflow-x: hidden;
        }

        .top-bar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 100;
          background: rgba(17, 42, 36, 0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1.5px solid rgba(230, 202, 148, 0.55);
          padding: 14px 3%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 8px 26px rgba(0, 0, 0, 0.28);
        }

        .brand-mark {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.35rem;
          color: var(--champagne-bg);
          text-decoration: none;
          line-height: 1;
          white-space: nowrap;
          transition: transform 0.3s ease;
        }

        .brand-mark:hover {
          transform: scale(1.06);
        }

        .brand-mark span {
          color: var(--gold);
        }

        .atelier-pill-nav ul {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 9px;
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
          font-size: 1.06rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 6px 13px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.05);
          border: 1px solid rgba(198, 164, 103, 0.28);
          transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px);
          background: rgba(198, 164, 103, 0.18);
          border-color: var(--gold-soft);
          box-shadow: 0 6px 16px rgba(198, 164, 103, 0.24);
        }

        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--champagne-bg); }
        .nav-g-sand { color: var(--sand-gold); }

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
          background: var(--emerald-dark);
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 999px;
          color: var(--gold-soft);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 700;
          font-size: 0.78rem;
          padding: 6px 12px;
          cursor: pointer;
        }

        .lang-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 78px;
          background: var(--emerald-dark);
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 14px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          z-index: 150;
        }

        .lang-option {
          border: none;
          background: transparent;
          color: var(--champagne-bg);
          font-size: 0.78rem;
          font-weight: 600;
          padding: 6px 10px;
          border-radius: 9px;
          cursor: pointer;
        }

        .lang-option.selected {
          background: rgba(198, 164, 103, 0.25);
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

        .rosea-login-stage {
          position: relative;
          min-height: 100vh;
          padding: 112px 3% 76px;
          overflow: hidden;
          background-color: #cfa963;
          background-image:
            radial-gradient(circle at 15% 18%, rgba(255, 245, 212, 0.64), transparent 45%),
            radial-gradient(circle at 86% 22%, rgba(24, 58, 50, 0.3), transparent 48%),
            radial-gradient(circle at 50% 82%, rgba(24, 58, 50, 0.32), transparent 54%),
            repeating-linear-gradient(
              45deg,
              rgba(255, 248, 226, 0.17) 0px,
              rgba(255, 248, 226, 0.17) 1px,
              transparent 1px,
              transparent 28px
            ),
            repeating-linear-gradient(
              -45deg,
              rgba(130, 93, 35, 0.14) 0px,
              rgba(130, 93, 35, 0.14) 1px,
              transparent 1px,
              transparent 28px
            ),
            linear-gradient(145deg, #e7c682 0%, #cfa963 48%, #2e5045 100%);
        }

        .bg-stars-layer {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .bg-four-point-star {
          position: absolute;
          transform-origin: center;
          animation: fourPointTwinkle var(--star-dur, 3.8s) ease-in-out var(--star-delay, 0s) infinite;
        }

        .bg-four-point-star.is-gold svg {
          filter: drop-shadow(0 0 12px rgba(248, 218, 146, 0.98))
            drop-shadow(0 0 22px rgba(198, 164, 103, 0.78));
        }

        .bg-four-point-star.is-emerald svg {
          filter: drop-shadow(0 0 9px rgba(24, 58, 50, 0.65))
            drop-shadow(0 0 18px rgba(198, 164, 103, 0.55));
        }

        .bg-four-point-star.is-champagne svg {
          filter: drop-shadow(0 0 12px rgba(255, 249, 228, 1))
            drop-shadow(0 0 20px rgba(230, 202, 148, 0.78));
        }

        @keyframes fourPointTwinkle {
          0%, 100% {
            opacity: 0.42;
            transform: scale(0.82) rotate(var(--star-rot, 0deg));
          }
          50% {
            opacity: 1;
            transform: scale(1.26) rotate(calc(var(--star-rot, 0deg) + 22deg));
          }
        }

        .ambient-orb {
          position: fixed;
          border-radius: 999px;
          filter: blur(18px);
          pointer-events: none;
          z-index: 0;
          animation: orbFloat 9s ease-in-out infinite alternate;
        }

        .ambient-orb-1 {
          top: 12%;
          left: -120px;
          width: 460px;
          height: 460px;
          background: radial-gradient(circle, rgba(24, 58, 50, 0.38), transparent 74%);
        }

        .ambient-orb-2 {
          bottom: 8%;
          right: -120px;
          width: 490px;
          height: 490px;
          background: radial-gradient(circle, rgba(255, 242, 205, 0.46), transparent 74%);
        }

        @keyframes orbFloat {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(28px, -22px) scale(1.1); }
        }

        .login-container {
          position: relative;
          z-index: 1;
          max-width: 1440px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 26px;
        }

        .fancy-script-banner {
          position: relative;
          overflow: hidden;
          border-radius: 28px;
          padding: 26px 32px;
          background: linear-gradient(
            135deg,
            rgba(30, 70, 60, 0.97) 0%,
            rgba(17, 42, 36, 0.99) 100%
          );
          border: 1.5px solid #fff0c7;
          box-shadow:
            0 22px 48px rgba(90, 62, 18, 0.38),
            0 0 28px rgba(230, 202, 148, 0.22),
            inset 0 0 30px rgba(230, 202, 148, 0.16);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 18px;
          animation: riseIn 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .fancy-script-banner::after {
          content: "";
          position: absolute;
          top: -60%;
          left: -120%;
          width: 52%;
          height: 220%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 243, 210, 0.28),
            transparent
          );
          transform: rotate(22deg);
          animation: shimmerSweep 4.6s ease-in-out infinite;
          pointer-events: none;
        }

        .ornate-calligraphy-heading {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 12px;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.65rem, 4.9vw, 4.25rem);
          font-weight: 400;
          line-height: 1.15;
          padding: 4px 18px 12px;
          background: linear-gradient(
            115deg,
            #f9f7f2 0%,
            #f5dc9f 28%,
            #c6a467 52%,
            #fff8e4 78%,
            #e6ca94 100%
          );
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 4px 16px rgba(230, 202, 148, 0.5));
          animation: goldShimmerWave 4.8s ease-in-out infinite;
        }

        .ornate-calligraphy-heading::after {
          content: "";
          position: absolute;
          left: 4%;
          bottom: 0;
          width: 92%;
          height: 2px;
          background: linear-gradient(
            90deg,
            transparent,
            #e6ca94 22%,
            #fff5dc 50%,
            #c6a467 78%,
            transparent
          );
        }

        .calligraphy-star {
          -webkit-text-fill-color: var(--gold-soft);
          color: var(--gold-soft);
          font-family: var(--font-cormorant), serif;
          font-size: 0.48em;
          animation: starPulse 2.7s ease-in-out infinite;
        }

        @keyframes goldShimmerWave {
          0%, 100% { background-position: 0% center; }
          50% { background-position: 100% center; }
        }

        @keyframes shimmerSweep {
          0%, 60% { left: -120%; }
          100% { left: 165%; }
        }

        @keyframes starPulse {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.85; }
          50% { transform: scale(1.3) rotate(30deg); opacity: 1; }
        }

        .main-grid {
          display: grid;
          grid-template-columns: 410px 1fr;
          gap: 24px;
          align-items: start;
        }

        .luxury-panel {
          position: relative;
          overflow: hidden;
          border-radius: 26px;
          padding: 26px;
          background: linear-gradient(
            155deg,
            var(--emerald) 0%,
            var(--emerald-dark) 100%
          );
          color: var(--champagne-bg);
          border: 1.5px solid #ffe8b0;
          box-shadow:
            0 24px 50px rgba(90, 62, 18, 0.4),
            0 0 22px rgba(230, 202, 148, 0.16),
            inset 0 1px 1px rgba(255, 245, 220, 0.38);
          transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.34s ease,
            border-color 0.34s ease;
          animation: riseIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .luxury-panel:hover {
          border-color: #fff3d6;
          box-shadow:
            0 28px 56px rgba(72, 48, 12, 0.48),
            0 0 28px rgba(230, 202, 148, 0.28);
        }

        .panel-title-serif {
          font-family: var(--font-cormorant), serif;
          font-size: 2rem;
          font-weight: 700;
          color: var(--gold-soft);
          line-height: 1.1;
        }

        .panel-sub {
          font-size: 0.84rem;
          color: var(--sand-gold);
          margin-top: 5px;
          line-height: 1.48;
        }

        .mode-switch {
          margin-top: 16px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          background: rgba(10, 26, 22, 0.65);
          padding: 5px;
          border-radius: 999px;
          border: 1px solid rgba(230, 202, 148, 0.4);
        }

        .mode-tab {
          border: none;
          border-radius: 999px;
          padding: 9px 14px;
          font-size: 0.82rem;
          font-weight: 700;
          background: transparent;
          color: var(--champagne-warm);
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .mode-tab.active {
          background: linear-gradient(135deg, #fff1cf, var(--gold-soft));
          color: var(--emerald-dark);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
        }

        .form-stack {
          margin-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .two-col-inputs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .field-label {
          font-size: 0.73rem;
          font-weight: 700;
          letter-spacing: 0.8px;
          text-transform: uppercase;
          color: var(--gold-soft);
        }

        .input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-icon {
          position: absolute;
          left: 13px;
          color: var(--gold);
          pointer-events: none;
        }

        .rosea-input {
          width: 100%;
          padding: 10px 38px 10px 38px;
          border-radius: 13px;
          border: 1.5px solid rgba(230, 202, 148, 0.58);
          background: var(--champagne-bg);
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 0.86rem;
          font-weight: 600;
          outline: none;
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .rosea-input:focus {
          border-color: #fff2d4;
          box-shadow: 0 0 0 4px rgba(230, 202, 148, 0.42), 0 8px 20px rgba(0, 0, 0, 0.2);
          background: #ffffff;
        }

        .otp-box {
          padding: 12px;
          border-radius: 15px;
          background: rgba(10, 26, 22, 0.48);
          border: 1px solid rgba(230, 202, 148, 0.45);
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .otp-row {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .otp-small-btn {
          border: 1px solid rgba(230, 202, 148, 0.75);
          background: rgba(249, 247, 242, 0.12);
          color: #fff3d6;
          border-radius: 11px;
          padding: 9px 12px;
          font-size: 0.76rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s ease;
        }

        .otp-small-btn:hover {
          background: rgba(230, 202, 148, 0.24);
        }

        .eye-btn {
          position: absolute;
          right: 11px;
          border: none;
          background: transparent;
          color: var(--emerald);
          cursor: pointer;
          display: inline-flex;
        }

        .gold-submit-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 11px 22px;
          border-radius: 999px;
          border: 1.5px solid #fff3d6;
          background: linear-gradient(135deg, #fff2d2 0%, var(--gold-soft) 50%, var(--gold) 100%);
          color: var(--emerald-dark);
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28), 0 0 18px rgba(230, 202, 148, 0.38);
          transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .gold-submit-btn:hover {
          transform: translateY(-3px) scale(1.025);
          box-shadow: 0 16px 32px rgba(0, 0, 0, 0.35), 0 0 26px rgba(255, 238, 196, 0.75);
        }

        .ghost-step-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 11px 18px;
          border-radius: 999px;
          border: 1.5px solid rgba(230, 202, 148, 0.65);
          background: rgba(249, 247, 242, 0.08);
          color: var(--champagne-bg);
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .ghost-step-btn:hover {
          transform: translateY(-2px);
          border-color: #fff3d6;
          background: rgba(230, 202, 148, 0.22);
          color: #fff5dc;
        }

        .msg-box {
          padding: 12px 15px;
          border-radius: 14px;
          font-size: 0.82rem;
          font-weight: 700;
          animation: stepSlideIn 0.32s ease both;
        }

        .msg-error {
          background: rgba(254, 226, 226, 0.95);
          color: #7f1d1d;
          border: 1px solid #fca5a5;
        }

        .msg-success {
          background: rgba(230, 202, 148, 0.22);
          color: #fff5dc;
          border: 1px solid var(--gold-soft);
        }

        .bday-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 13px;
          border-radius: 14px;
          background: linear-gradient(135deg, rgba(230, 202, 148, 0.26), rgba(198, 164, 103, 0.15));
          border: 1px solid #fff0c7;
          color: #fff5dc;
          font-size: 0.8rem;
          font-weight: 700;
        }

        .stepper-bar {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 14px;
        }

        .stepper-segment {
          flex: 1;
          height: 7px;
          border-radius: 999px;
          background: rgba(249, 247, 242, 0.15);
          overflow: hidden;
          cursor: pointer;
          transition: transform 0.22s ease;
        }

        .stepper-segment:hover {
          transform: scaleY(1.4);
        }

        .stepper-segment.done {
          background: linear-gradient(90deg, var(--gold), #fff3d6);
          box-shadow: 0 0 12px rgba(230, 202, 148, 0.78);
        }

        .step-stage-box {
          margin-top: 18px;
          min-height: 290px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 20px;
          animation: stepSlideIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @keyframes stepSlideIn {
          from {
            opacity: 0;
            transform: translateX(18px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        .option-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
          gap: 11px;
        }

        .quiz-option-card {
          position: relative;
          overflow: hidden;
          text-align: left;
          padding: 14px 15px;
          border-radius: 17px;
          border: 1.5px solid rgba(230, 202, 148, 0.44);
          background: rgba(249, 247, 242, 0.06);
          color: var(--champagne-bg);
          cursor: pointer;
          transition: all 0.26s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .quiz-option-card:hover {
          transform: translateY(-3px) scale(1.015);
          border-color: #fff2d4;
          background: rgba(230, 202, 148, 0.2);
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.3);
        }

        .quiz-option-card.selected {
          background: linear-gradient(135deg, var(--champagne-bg), var(--champagne-warm));
          color: var(--emerald-dark);
          border-color: #ffffff;
          box-shadow: 0 12px 26px rgba(0, 0, 0, 0.34), 0 0 20px rgba(255, 240, 199, 0.65);
        }

        .quiz-option-sub {
          margin-top: 4px;
          font-size: 0.75rem;
          color: var(--sand-gold);
          line-height: 1.38;
        }

        .quiz-option-card.selected .quiz-option-sub {
          color: #23473e;
        }

        .quiz-option-footer {
          margin-top: 8px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.77rem;
          font-weight: 700;
          color: var(--gold-soft);
        }

        .quiz-option-card.selected .quiz-option-footer {
          color: var(--emerald);
        }

        .channel-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 9px;
          margin-top: 8px;
        }

        .channel-pill {
          text-align: left;
          padding: 11px 13px;
          border-radius: 14px;
          border: 1.5px solid rgba(230, 202, 148, 0.45);
          background: rgba(249, 247, 242, 0.06);
          color: var(--champagne-bg);
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .channel-pill.active {
          background: linear-gradient(135deg, #fff3d6, var(--gold-soft));
          color: var(--emerald-dark);
          border-color: #ffffff;
        }

        .points-pill-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 8px;
        }

        .points-tier-btn {
          padding: 8px 12px;
          border-radius: 12px;
          border: 1.5px solid rgba(230, 202, 148, 0.48);
          background: rgba(249, 247, 242, 0.06);
          color: var(--champagne-bg);
          font-size: 0.78rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .points-tier-btn.active {
          background: linear-gradient(135deg, #fff3d6, var(--gold-soft));
          color: var(--emerald-dark);
          border-color: #ffffff;
        }

        .points-tier-btn:disabled {
          opacity: 0.38;
          cursor: not-allowed;
        }

        .slots-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
          gap: 9px;
          margin-top: 8px;
        }

        .slot-btn {
          padding: 10px 8px;
          border-radius: 14px;
          border: 1.5px solid rgba(230, 202, 148, 0.48);
          background: rgba(249, 247, 242, 0.07);
          color: var(--champagne-bg);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          transition: all 0.24s ease;
        }

        .slot-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          border-color: #fff2d4;
          background: rgba(230, 202, 148, 0.22);
        }

        .slot-btn.active {
          background: linear-gradient(135deg, #fff3d6, var(--gold-soft));
          color: var(--emerald-dark);
          border-color: #ffffff;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.3);
        }

        .slot-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          background: rgba(10, 24, 20, 0.55);
          border-style: dashed;
          border-color: rgba(230, 202, 148, 0.25);
          text-decoration: line-through;
        }

        .step-nav-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          padding-top: 14px;
          border-top: 1px solid rgba(230, 202, 148, 0.28);
        }

        .summary-box {
          padding: 18px 20px;
          border-radius: 20px;
          background: linear-gradient(135deg, var(--champagne-bg), var(--sand-gold));
          color: var(--emerald-dark);
          border: 1.5px solid #fff0c7;
          box-shadow: 0 14px 28px rgba(0, 0, 0, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.85);
        }

        .selected-card-strip {
          margin-top: 10px;
          padding: 10px 13px;
          border-radius: 14px;
          background: rgba(24, 58, 50, 0.1);
          border: 1px solid rgba(24, 58, 50, 0.24);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .remove-card-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 11px;
          border-radius: 999px;
          border: 1px solid rgba(127, 29, 29, 0.35);
          background: rgba(254, 226, 226, 0.9);
          color: #7f1d1d;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .remove-card-btn:hover {
          background: #fee2e2;
          transform: translateY(-1px);
        }

        .student-owner-confirm-row {
          margin-top: 10px;
          padding: 10px 12px;
          border-radius: 12px;
          background: rgba(230, 202, 148, 0.14);
          border: 1px solid rgba(230, 202, 148, 0.45);
          display: flex;
          align-items: flex-start;
          gap: 9px;
          font-size: 0.78rem;
          color: #fff5dc;
          font-weight: 600;
          cursor: pointer;
        }

        .student-owner-confirm-row input {
          margin-top: 2px;
          accent-color: var(--gold);
          width: 15px;
          height: 15px;
          cursor: pointer;
        }

        .minimal-footer {
          position: relative;
          z-index: 1;
          background: var(--emerald-dark);
          color: var(--sand-gold);
          padding: 20px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 0.85rem;
          border-top: 1.5px solid rgba(230, 202, 148, 0.55);
        }

        .footer-links {
          display: flex;
          gap: 20px;
        }

        .footer-links a {
          color: var(--gold-soft);
          text-decoration: none;
          font-weight: 600;
        }

        @keyframes riseIn {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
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
            padding: 20px 6%;
          }
          .atelier-pill-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .burger-btn { display: inline-block; }
          .main-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 720px) {
          .two-col-inputs,
          .option-cards-grid,
          .channel-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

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
                  className={`atelier-pill-link ${item.tone}`}
                  onClick={() => setMenuOpen(false)}
                >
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
              className="lang-trigger"
              onClick={() => setLangOpen((prev) => !prev)}
              aria-label="Dil seçimi"
            >
              <span>{lang.toUpperCase()}</span>
              <span>▾</span>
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
            {t.account}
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

      <main className="rosea-login-stage">
        <div className="bg-stars-layer" aria-hidden="true">
          {BG_FOUR_POINT_STARS.map((star) => (
            <div
              key={star.id}
              className={`bg-four-point-star is-${star.variant}`}
              style={
                {
                  top: star.top,
                  left: star.left,
                  "--star-delay": star.delay,
                  "--star-dur": star.duration,
                  "--star-rot": `${star.rotate}deg`,
                } as React.CSSProperties
              }
            >
              <FourPointSparkleStar size={star.size} variant={star.variant} />
            </div>
          ))}
        </div>

        <div className="ambient-orb ambient-orb-1" aria-hidden="true" />
        <div className="ambient-orb ambient-orb-2" aria-hidden="true" />

        <div className="login-container">
          <section className="fancy-script-banner">
            <div>
              <h1 className="ornate-calligraphy-heading">
                <span className="calligraphy-star">✦</span>
                <span>{t.calendarTitle}</span>
                <span className="calligraphy-star">✧</span>
              </h1>
              <p className="panel-sub">{t.calendarSub}</p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span
                className="gold-submit-btn"
                style={{ padding: "8px 15px", fontSize: "0.78rem", cursor: "default" }}
              >
                <Gift size={14} /> +2 Xal Bonus
              </span>
              <span
                className="ghost-step-btn"
                style={{ padding: "8px 15px", fontSize: "0.78rem", cursor: "default" }}
              >
                <Award size={14} /> {BIRTHDAY_DISCOUNT_PCT}% Ad Günü Endirimi
              </span>
              <span
                className="ghost-step-btn"
                style={{ padding: "8px 15px", fontSize: "0.78rem", cursor: "default" }}
              >
                <BellRing size={14} /> Gmail Bildiriş + 24 Saat
              </span>
            </div>
          </section>

          <div className="main-grid">
            <section className="luxury-panel">
              <div className="panel-title-serif">
                {forgotMode
                  ? t.resetTitle
                  : currentUser
                  ? `${currentUser.firstName} ${currentUser.lastName}`
                  : authMode === "login"
                  ? t.loginTab
                  : t.registerTab}
              </div>
              <p className="panel-sub">
                {forgotMode
                  ? t.resetSub
                  : currentUser
                  ? `Balans: ${currentUser.bonusPoints} Xal · VIP: ${currentUser.vipTier}`
                  : "Hesabınıza daxil olun və ya 6 rəqəmli Gmail təsdiqi ilə qeydiyyatdan keçin."}
              </p>

              {isBirthday && (
                <div className="bday-pill" style={{ marginTop: 12 }}>
                  <Sparkles size={16} />
                  <span>{t.bdayActive}</span>
                </div>
              )}

              {!forgotMode && (
                <div className="mode-switch">
                  <button
                    type="button"
                    className={`mode-tab ${authMode === "login" ? "active" : ""}`}
                    onClick={() => {
                      setAuthMode("login");
                      setAuthMsg(null);
                    }}
                  >
                    {t.loginTab}
                  </button>
                  <button
                    type="button"
                    className={`mode-tab ${authMode === "register" ? "active" : ""}`}
                    onClick={() => {
                      setAuthMode("register");
                      setAuthMsg(null);
                      setIsEmailVerified(false);
                    }}
                  >
                    {t.registerTab}
                  </button>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="form-stack">
                {!forgotMode && authMode === "register" && (
                  <>
                    <div className="two-col-inputs">
                      <div className="field-group">
                        <label className="field-label">{t.firstName}</label>
                        <div className="input-wrap">
                          <User size={15} className="input-icon" />
                          <input
                            type="text"
                            className="rosea-input"
                            value={form.firstName}
                            onChange={(e) =>
                              setForm({ ...form, firstName: e.target.value })
                            }
                            placeholder={t.firstName}
                          />
                        </div>
                      </div>

                      <div className="field-group">
                        <label className="field-label">{t.lastName}</label>
                        <div className="input-wrap">
                          <User size={15} className="input-icon" />
                          <input
                            type="text"
                            className="rosea-input"
                            value={form.lastName}
                            onChange={(e) =>
                              setForm({ ...form, lastName: e.target.value })
                            }
                            placeholder={t.lastName}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="two-col-inputs">
                      <div className="field-group">
                        <label className="field-label">{t.phone}</label>
                        <div className="input-wrap">
                          <Phone size={15} className="input-icon" />
                          <input
                            type="tel"
                            className="rosea-input"
                            value={form.phone}
                            onChange={(e) =>
                              setForm({ ...form, phone: e.target.value })
                            }
                            placeholder="+994 50 000 00 00"
                          />
                        </div>
                      </div>

                      <div className="field-group">
                        <label className="field-label">{t.birthDate}</label>
                        <div className="input-wrap">
                          <CalendarDays size={15} className="input-icon" />
                          <input
                            type="date"
                            className="rosea-input"
                            value={form.birthDate}
                            onChange={(e) =>
                              setForm({ ...form, birthDate: e.target.value })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}

                <div className="field-group">
                  <label className="field-label">{t.email}</label>
                  <div className="input-wrap">
                    <Mail size={15} className="input-icon" />
                    <input
                      type="email"
                      className="rosea-input"
                      value={form.email}
                      onChange={(e) => {
                        setForm({ ...form, email: e.target.value });
                        if (authMode === "register") {
                          setIsEmailVerified(false);
                        }
                        if (forgotMode) {
                          setIsResetCodeVerified(false);
                        }
                      }}
                      placeholder="name@gmail.com"
                    />
                  </div>
                </div>

                {!forgotMode && authMode === "register" && (
                  <div className="otp-box">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="field-label">
                        Gmail Sahiblik Təsdiqi (6 Rəqəmli Kod)
                      </span>
                      <button
                        type="button"
                        className="otp-small-btn"
                        disabled={sendingCode}
                        onClick={handleSendGmailVerificationCode}
                      >
                        {sendingCode
                          ? "Göndərilir..."
                          : sentVerificationCode
                          ? "Kodu Yenidən Göndər"
                          : "6 Rəqəmli Kod Göndər"}
                      </button>
                    </div>

                    <div className="otp-row">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className="rosea-input"
                        style={{ paddingLeft: 14, paddingRight: 14 }}
                        placeholder="6 rəqəmli kodu yazın"
                        value={enteredSixDigitCode}
                        onChange={(e) =>
                          setEnteredSixDigitCode(
                            e.target.value.replace(/\D/g, "").slice(0, 6)
                          )
                        }
                      />
                      <button
                        type="button"
                        className="otp-small-btn"
                        onClick={handleVerifySixDigitCode}
                      >
                        {isEmailVerified ? "Təsdiqləndi ✓" : "Kodu Təsdiqlə"}
                      </button>
                    </div>
                  </div>
                )}

                {forgotMode && (
                  <>
                    <div className="otp-box">
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <span className="field-label">
                          Bərpa Üçün 6 Rəqəmli Gmail Kodu
                        </span>
                        <button
                          type="button"
                          className="otp-small-btn"
                          disabled={sendingResetCode}
                          onClick={handleSendResetVerificationCode}
                        >
                          {sendingResetCode
                            ? "Göndərilir..."
                            : resetSentCode
                            ? "Kodu Yenidən Göndər"
                            : "Bərpa Kodu Göndər"}
                        </button>
                      </div>

                      <div className="otp-row">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          className="rosea-input"
                          style={{ paddingLeft: 14, paddingRight: 14 }}
                          placeholder="6 rəqəmli bərpa kodunu yazın"
                          value={resetEnteredCode}
                          onChange={(e) =>
                            setResetEnteredCode(
                              e.target.value.replace(/\D/g, "").slice(0, 6)
                            )
                          }
                        />
                        <button
                          type="button"
                          className="otp-small-btn"
                          onClick={handleVerifyResetCode}
                        >
                          {isResetCodeVerified
                            ? "Təsdiqləndi ✓"
                            : "Kodu Təsdiqlə"}
                        </button>
                      </div>
                    </div>

                    {isResetCodeVerified && (
                      <>
                        <div className="field-group">
                          <label className="field-label">Yeni Şifrə</label>
                          <div className="input-wrap">
                            <LockKeyhole size={15} className="input-icon" />
                            <input
                              type={showResetPass ? "text" : "password"}
                              className="rosea-input"
                              value={newResetPassword}
                              onChange={(e) =>
                                setNewResetPassword(e.target.value)
                              }
                              placeholder="Yeni şifrə (ən azı 8 simvol)"
                            />
                            <button
                              type="button"
                              className="eye-btn"
                              onClick={() => setShowResetPass(!showResetPass)}
                              aria-label="Yeni şifrəni göstər"
                            >
                              {showResetPass ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="field-group">
                          <label className="field-label">
                            Yeni Şifrəni Təkrar Yazın
                          </label>
                          <div className="input-wrap">
                            <LockKeyhole size={15} className="input-icon" />
                            <input
                              type={showResetPass ? "text" : "password"}
                              className="rosea-input"
                              value={confirmResetPassword}
                              onChange={(e) =>
                                setConfirmResetPassword(e.target.value)
                              }
                              placeholder="Yeni şifrəni təkrarlayın"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </>
                )}

                {!forgotMode && (
                  <div className="field-group">
                    <label className="field-label">{t.password}</label>
                    <div className="input-wrap">
                      <LockKeyhole size={15} className="input-icon" />
                      <input
                        type={showPass ? "text" : "password"}
                        className="rosea-input"
                        value={form.password}
                        onChange={(e) =>
                          setForm({ ...form, password: e.target.value })
                        }
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        className="eye-btn"
                        onClick={() => setShowPass(!showPass)}
                        aria-label="Şifrəni göstər"
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                {!forgotMode && authMode === "register" && (
                  <div className="field-group">
                    <label className="field-label">{t.confirmPassword}</label>
                    <div className="input-wrap">
                      <LockKeyhole size={15} className="input-icon" />
                      <input
                        type={showConfirmPass ? "text" : "password"}
                        className="rosea-input"
                        value={form.confirmPassword}
                        onChange={(e) =>
                          setForm({ ...form, confirmPassword: e.target.value })
                        }
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        className="eye-btn"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        aria-label="Şifrəni təkrar göstər"
                      >
                        {showConfirmPass ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {!forgotMode && authMode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForgotState();
                      setForgotMode(true);
                      setAuthMsg(null);
                    }}
                    style={{
                      alignSelf: "flex-end",
                      background: "transparent",
                      border: "none",
                      color: "var(--gold-soft)",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      textDecoration: "underline",
                    }}
                  >
                    {t.forgotBtn}
                  </button>
                )}

                {authMsg && (
                  <div
                    className={`msg-box ${
                      authMsg.type === "error" ? "msg-error" : "msg-success"
                    }`}
                  >
                    {authMsg.text}
                  </div>
                )}

                <button type="submit" className="gold-submit-btn">
                  {forgotMode
                    ? t.btnReset
                    : authMode === "login"
                    ? t.btnLogin
                    : t.btnRegister}
                </button>

                {forgotMode && (
                  <button
                    type="button"
                    onClick={() => {
                      resetForgotState();
                      setForgotMode(false);
                      setAuthMsg(null);
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--sand-gold)",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    ← {t.backLogin}
                  </button>
                )}
              </form>
            </section>

            <section className="luxury-panel">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div>
                  <div
                    className="ornate-calligraphy-heading"
                    style={{ fontSize: "2.35rem" }}
                  >
                    <span>✦ {t.calendarTitle} ✦</span>
                  </div>
                  <div
                    className="panel-title-serif"
                    style={{ fontSize: "1.32rem", marginTop: 4 }}
                  >
                    Sual {stepIndex + 1} / {screens.length} —{" "}
                    {getScreenQuestionTitle(currentScreen)}
                  </div>
                </div>

                <button
                  type="button"
                  className="ghost-step-btn"
                  style={{ padding: "8px 14px", fontSize: "0.78rem" }}
                  onClick={() => {
                    setBookingBanner("");
                    setEmailNotifyStatus("");
                    setBookingError("");
                    goToStep(0);
                  }}
                >
                  <RotateCcw size={14} /> {t.restartBtn}
                </button>
              </div>

              {skipServiceSteps && preselectedService && (
                <div
                  className="bday-pill"
                  style={{
                    marginTop: 12,
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    ✦ Kataloqdan seçilmiş xidmət hazırdır:{" "}
                    <b>{preselectedService.name[lang]}</b> (
                    {preselectedService.price} AZN ·{" "}
                    {preselectedService.duration} dəq) — təkrar xidmət sualı
                    verilmir.
                  </span>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSkipServiceSteps(false);
                        setStageAnimKey((k) => k + 1);
                      }}
                      style={{
                        background: "var(--emerald-dark)",
                        color: "#fff3d6",
                        border: "1px solid var(--gold)",
                        borderRadius: 999,
                        padding: "4px 11px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Xidməti dəyiş
                    </button>
                    <button
                      type="button"
                      className="remove-card-btn"
                      onClick={handleClearPreselectedService}
                    >
                      <XCircle size={13} />
                      Xidməti Ləğv Et
                    </button>
                  </div>
                </div>
              )}

              {skipSpecialistStep && preselectedSpecialist && (
                <div
                  className="bday-pill"
                  style={{
                    marginTop: 10,
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                  }}
                >
                  <span>
                    ✦ Seçilmiş mütəxəssis: <b>{preselectedSpecialist.name}</b> ·
                    Filial: <b>{preselectedSpecialist.branch}</b> (★{" "}
                    {preselectedSpecialist.rating.toFixed(1)}) —{" "}
                    {skipSingleServiceForSpecialist
                      ? `xidməti də avtomatik seçildi (${computedGuests[0]?.service.name[lang]}).`
                      : "yalnız öz ixtisasına aid xidmətlər göstərilir."}
                  </span>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setSkipBranchStep(false);
                        setSkipSpecialistStep(false);
                        setSkipCategoryForSpecialist(false);
                        setSkipSingleServiceForSpecialist(false);
                        setStageAnimKey((k) => k + 1);
                      }}
                      style={{
                        background: "var(--emerald-dark)",
                        color: "#fff3d6",
                        border: "1px solid var(--gold)",
                        borderRadius: 999,
                        padding: "4px 11px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Filial / Ustanı dəyiş
                    </button>
                    <button
                      type="button"
                      className="remove-card-btn"
                      onClick={handleClearPreselectedSpecialist}
                    >
                      <XCircle size={13} />
                      Seçimi Ləğv Et
                    </button>
                  </div>
                </div>
              )}

              <div className="stepper-bar">
                {screens.map((_, idx) => (
                  <div
                    key={idx}
                    className={`stepper-segment ${idx <= stepIndex ? "done" : ""}`}
                    onClick={() => goToStep(idx)}
                  />
                ))}
              </div>

              <form onSubmit={handleConfirmBooking}>
                {!currentUser && (
  <div className="form-stack" style={{ marginBottom: 24 }}>
    <h3>Əlaqə məlumatları</h3>

    <input
      className="rosea-input"
      placeholder="Adınız"
      value={form.firstName}
      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
      required
    />

    <input
      className="rosea-input"
      placeholder="Soyadınız"
      value={form.lastName}
      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
      required
    />

    <input
      className="rosea-input"
      type="tel"
      placeholder="Telefon: +994 50 000 00 00"
      value={form.phone}
      onChange={(e) => setForm({ ...form, phone: e.target.value })}
      required
    />
    <input
  className="rosea-input"
  type="email"
  placeholder="E-poçt (məcburi deyil)"
  value={form.email}
  onChange={(e) => setForm({ ...form, email: e.target.value })}
/>
  </div>
  
)}
                <div
                  key={`${stepIndex}-${stageAnimKey}`}
                  className="step-stage-box"
                >
                  {currentScreen.kind === "people" && (
                    <div className="option-cards-grid">
                      {[1, 2, 3, 4].map((num) => {
                        const tierDisc = getGroupDiscountByGuests(num);
                        return (
                          <button
                            key={num}
                            type="button"
                            className={`quiz-option-card ${
                              guestsCount === num ? "selected" : ""
                            }`}
                            onClick={() => {
                              handleSelectPeople(num);
                              goToStep(stepIndex + 1);
                            }}
                          >
                            <div
                              style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                opacity: 0.78,
                              }}
                            >
                              <Users
                                size={13}
                                style={{ display: "inline", marginRight: 4 }}
                              />
                              {num === 1
                                ? "Tək / 1 nəfər"
                                : `${num} nəfər · -${tierDisc}%`}
                            </div>
                            <div
                              style={{
                                fontSize: "1.12rem",
                                fontWeight: 800,
                                marginTop: 4,
                              }}
                            >
                              {num} nəfər
                            </div>
                            <div className="quiz-option-sub">
                              {num === 1
                                ? "1 nəfər üçün ardıcıl kviz (0% qrup)"
                                : `${num} nəfər üçün ardıcıl kviz (${tierDisc}% qrup endirimi)`}
                            </div>
                            <div className="quiz-option-footer">
                              <span>
                                {guestsCount === num ? "Seçildi ✓" : "Seç"}
                              </span>
                              <span>→</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentScreen.kind === "branch" && (
                    <div className="option-cards-grid">
                      {BRANCHES.map((br) => (
                        <button
                          key={br.name}
                          type="button"
                          className={`quiz-option-card ${
                            selectedBranch === br.name ? "selected" : ""
                          }`}
                          onClick={() => {
                            handleSelectBranch(br.name);
                            goToStep(stepIndex + 1);
                          }}
                        >
                          <div
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              opacity: 0.78,
                            }}
                          >
                            ✦ {br.tag}
                          </div>
                          <div
                            style={{
                              fontSize: "1.08rem",
                              fontWeight: 800,
                              marginTop: 3,
                            }}
                          >
                            {br.name}
                          </div>
                          <div className="quiz-option-sub">{br.note[lang]}</div>
                          <div className="quiz-option-footer">
                            <span>
                              {selectedBranch === br.name ? "Seçildi ✓" : "Seç"}
                            </span>
                            <span>→</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {currentScreen.kind === "category" && (
                    <div className="option-cards-grid">
                      {CATEGORIES.map((cat) => {
                        const person = guestsData[currentScreen.guestIndex];
                        const isSel = person?.category === cat.key;
                        return (
                          <button
                            key={cat.key}
                            type="button"
                            className={`quiz-option-card ${
                              isSel ? "selected" : ""
                            }`}
                            onClick={() => {
                              updatePersonField(currentScreen.guestIndex, {
                                category: cat.key,
                              });
                              goToStep(stepIndex + 1);
                            }}
                          >
                            <div
                              style={{ fontSize: "0.98rem", fontWeight: 800 }}
                            >
                              {cat.label[lang]}
                            </div>
                            <div className="quiz-option-sub">
                              {cat.subtitle[lang]}
                            </div>
                            <div className="quiz-option-footer">
                              <span>{isSel ? "Seçildi ✓" : "Seç"}</span>
                              <span>→</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentScreen.kind === "service" &&
                    (() => {
                      const cg = computedGuests[currentScreen.guestIndex];
                      return (
                        <div className="option-cards-grid">
                          {cg.catServices.map((srv) => {
                            const isSel = cg.service.id === srv.id;
                            return (
                              <button
                                key={srv.id}
                                type="button"
                                className={`quiz-option-card ${
                                  isSel ? "selected" : ""
                                }`}
                                onClick={() => {
                                  updatePersonField(currentScreen.guestIndex, {
                                    serviceId: srv.id,
                                  });
                                  goToStep(stepIndex + 1);
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "0.94rem",
                                    fontWeight: 800,
                                  }}
                                >
                                  {srv.name[lang]}
                                </div>
                                <div className="quiz-option-sub">
                                  {srv.duration} dəq
                                </div>
                                <div className="quiz-option-footer">
                                  <span>{srv.price} AZN</span>
                                  <span>{isSel ? "Seçildi ✓" : "Seç"}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}

                  {currentScreen.kind === "specialist" &&
                    (() => {
                      const cg = computedGuests[currentScreen.guestIndex];
                      return (
                        <div className="option-cards-grid">
                          {cg.catSpecialists.map((sp) => {
                            const isSel = cg.specialist.id === sp.id;
                            return (
                              <button
                                key={sp.id}
                                type="button"
                                className={`quiz-option-card ${
                                  isSel ? "selected" : ""
                                }`}
                                onClick={() => {
                                  updatePersonField(currentScreen.guestIndex, {
                                    specialistId: sp.id,
                                  });
                                  goToStep(stepIndex + 1);
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "0.96rem",
                                    fontWeight: 800,
                                  }}
                                >
                                  {sp.name}
                                </div>
                                <div className="quiz-option-sub">
                                  {sp.experienceYears} il təcrübə
                                </div>
                                <div className="quiz-option-footer">
                                  <span>★ {sp.rating.toFixed(1)}</span>
                                  <span>{isSel ? "Seçildi ✓" : "Seç"}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}

                  {currentScreen.kind === "datetime" &&
                    (() => {
                      const cg = computedGuests[currentScreen.guestIndex];
                      return (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 14,
                          }}
                        >
                          <div className="field-group" style={{ maxWidth: 260 }}>
                            <label className="field-label">Tarix</label>
                            <input
                              type="date"
                              min={todayIso}
                              className="rosea-input"
                              style={{ paddingLeft: 14 }}
                              value={cg.guest.date}
                              onChange={(e) =>
                                updatePersonField(currentScreen.guestIndex, {
                                  date: e.target.value,
                                })
                              }
                            />
                          </div>

                          <div>
                            <span className="field-label">
                              <Clock
                                size={13}
                                style={{ display: "inline", marginRight: 5 }}
                              />
                              {cg.specialist.name} · {cg.guest.date} üçün
                              boş/dolu saatlar
                            </span>
                            <div className="slots-grid">
                              {cg.slots.map((ts) => (
                                <button
                                  key={ts.slot}
                                  type="button"
                                  disabled={ts.booked}
                                  className={`slot-btn ${
                                    !ts.booked && cg.activeSlot?.slot === ts.slot
                                      ? "active"
                                      : ""
                                  }`}
                                  onClick={() =>
                                    updatePersonField(currentScreen.guestIndex, {
                                      timeSlot: ts.slot,
                                    })
                                  }
                                >
                                  <span>{ts.slot}</span>
                                  <span style={{ fontSize: "0.68rem" }}>
                                    {ts.booked
                                      ? "Dolu"
                                      : ts.discountPct > 0
                                      ? `Boş · -${ts.discountPct}%`
                                      : "Boş"}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                  {currentScreen.kind === "summary" && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                      }}
                    >
                      <div
                        style={{
                          padding: "13px 15px",
                          borderRadius: 16,
                          border: "1px solid rgba(230, 202, 148, 0.42)",
                          background: "rgba(10, 26, 22, 0.34)",
                        }}
                      >
                        <div className="field-label">
                          <BellRing
                            size={14}
                            style={{ display: "inline", marginRight: 6 }}
                          />
                          Hansı bildiriş seçimi? (Gmail təsdiqi və 24 saat öncə
                          xatırlatma)
                        </div>
                        <div className="channel-grid">
                          {REMINDER_CHANNELS.map((ch) => {
                            const active = reminderChannel === ch.id;
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                className={`channel-pill ${
                                  active ? "active" : ""
                                }`}
                                onClick={() => {
                                  setReminderChannel(ch.id);
                                  if (ch.id === "browser" || ch.id === "all") {
                                    void triggerRealBrowserNotification(
                                      "Rosēa Bildiriş Kanalı",
                                      `${ch.label} aktivləşdirildi.`
                                    );
                                  }
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "0.84rem",
                                    fontWeight: 800,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                  }}
                                >
                                  {ch.id === "browser" && (
                                    <BellRing size={14} />
                                  )}
                                  {ch.id === "email" && <Mail size={14} />}
                                  {ch.id === "sms_whatsapp" && (
                                    <Smartphone size={14} />
                                  )}
                                  {ch.id === "all" && <Layers size={14} />}
                                  <span>{ch.label}</span>
                                </div>
                                <div
                                  style={{
                                    fontSize: "0.72rem",
                                    marginTop: 3,
                                    opacity: active ? 0.85 : 0.78,
                                  }}
                                >
                                  {ch.desc}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div
                        style={{
                          padding: "13px 15px",
                          borderRadius: 16,
                          border: "1px solid rgba(230, 202, 148, 0.42)",
                          background: "rgba(10, 26, 22, 0.34)",
                        }}
                      >
                        <div className="field-label">
                          <Gift
                            size={14}
                            style={{ display: "inline", marginRight: 6 }}
                          />
                          Bonus Xalları Endirimə Çevir (Balans: {userBalance}{" "}
                          xal)
                        </div>
                        <p
                          style={{
                            fontSize: "0.75rem",
                            color: "var(--sand-gold)",
                            marginTop: 4,
                          }}
                        >
                          Xallar az-az yığılır və realistik manat endirimi
                          verir: 20 xal = 2 AZN, 35 xal = 4 AZN, 50 xal = 5 AZN,
                          75 xal = 8 AZN.
                        </p>
                        <div className="points-pill-row">
                          <button
                            type="button"
                            className={`points-tier-btn ${
                              selectedPointTier === 0 ? "active" : ""
                            }`}
                            onClick={() => setSelectedPointTier(0)}
                          >
                            Xal xərcləmə
                          </button>
                          {POINT_REDEMPTION_TIERS.map((tr) => {
                            const enough =
                              Boolean(currentUser) && userBalance >= tr.points;
                            return (
                              <button
                                key={tr.points}
                                type="button"
                                disabled={!enough}
                                className={`points-tier-btn ${
                                  selectedPointTier === tr.points
                                    ? "active"
                                    : ""
                                }`}
                                onClick={() => setSelectedPointTier(tr.points)}
                              >
                                {tr.label}
                              </button>
                            );
                          })}
                        </div>
                        {!currentUser && (
                          <div
                            style={{
                              fontSize: "0.72rem",
                              color: "var(--gold-soft)",
                              marginTop: 6,
                            }}
                          >
                            Xalları istifadə etmək üçün sol paneldən hesabınıza
                            daxil olun.
                          </div>
                        )}
                      </div>

                      <div
                        style={{
                          padding: "13px 15px",
                          borderRadius: 16,
                          border: "1px solid rgba(230, 202, 148, 0.36)",
                          background: "rgba(10, 26, 22, 0.32)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <div className="field-label">
                            <GraduationCap
                              size={14}
                              style={{ display: "inline", marginRight: 6 }}
                            />
                            {t.studentTitle}
                          </div>

                          {studentDiscountChecked && studentPhotoDataUrl && (
                            <button
                              type="button"
                              className="remove-card-btn"
                              onClick={handleCancelStudentCard}
                            >
                              <XCircle size={13} />
                              Tələbə Kartını Ləğv Et
                            </button>
                          )}
                        </div>

                        <p
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--sand-gold)",
                            marginTop: 4,
                          }}
                        >
                          {t.studentHint}
                        </p>

                        <input
                          key={studentInputKey}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleStudentFileChange}
                          style={{
                            fontSize: "0.8rem",
                            color: "var(--champagne-bg)",
                            marginTop: 8,
                          }}
                        />

                        {checkingStudentPhoto && (
                          <div
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--gold-soft)",
                              marginTop: 6,
                            }}
                          >
                            Tələbə kartı şəkli yoxlanılır...
                          </div>
                        )}

                        {studentCardFeedback && (
                          <div
                            style={{
                              fontSize: "0.78rem",
                              color: studentCardFeedback.ok
                                ? "#fff3d6"
                                : "#fecaca",
                              fontWeight: 700,
                              marginTop: 6,
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            {studentCardFeedback.ok ? (
                              <ShieldCheck size={15} />
                            ) : (
                              <AlertTriangle size={15} />
                            )}
                            <span>{studentCardFeedback.text}</span>
                          </div>
                        )}

                        {studentDiscountChecked && studentPhotoDataUrl && (
                          <div style={{ marginTop: 10 }}>
                            <img
                              src={studentPhotoDataUrl}
                              alt="Yüklənmiş tələbə kartı"
                              style={{
                                maxWidth: 210,
                                maxHeight: 130,
                                borderRadius: 10,
                                border: "1px solid var(--gold-soft)",
                                objectFit: "cover",
                              }}
                            />

                            <label className="student-owner-confirm-row">
                              <input
                                type="checkbox"
                                checked={studentCardOwnerConfirmed}
                                onChange={(e) => {
                                  setStudentCardOwnerConfirmed(e.target.checked);
                                  if (e.target.checked) setBookingError("");
                                }}
                              />
                              <span>
                                Təsdiqləyirəm ki, bu şəkil mənə məxsus tələbə
                                kartıdır (yekun təsdiq Admin hissəsində veriləcək).
                              </span>
                            </label>
                          </div>
                        )}
                      </div>

                      <div className="summary-box">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: 8,
                            fontSize: "0.84rem",
                            fontWeight: 800,
                          }}
                        >
                          <span>
                            Filial: {selectedBranch} · İnsan sayı:{" "}
                            {guestsCount} nəfər
                            {pricingSummary.groupDiscountPct > 0
                              ? ` (-${pricingSummary.groupDiscountPct}%)`
                              : ""}{" "}
                            · Bildiriş: {getChannelLabel(reminderChannel)}
                          </span>

                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {skipServiceSteps && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSkipServiceSteps(false);
                                    setStageAnimKey((k) => k + 1);
                                  }}
                                  style={{
                                    background: "var(--emerald-dark)",
                                    color: "#fff3d6",
                                    border: "1px solid var(--gold)",
                                    borderRadius: 999,
                                    padding: "4px 11px",
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                  }}
                                >
                                  Xidməti dəyiş
                                </button>
                                <button
                                  type="button"
                                  className="remove-card-btn"
                                  onClick={handleClearPreselectedService}
                                >
                                  <XCircle size={13} />
                                  Xidməti Ləğv Et
                                </button>
                              </>
                            )}

                            {skipSpecialistStep && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSkipBranchStep(false);
                                    setSkipSpecialistStep(false);
                                    setSkipCategoryForSpecialist(false);
                                    setSkipSingleServiceForSpecialist(false);
                                    setStageAnimKey((k) => k + 1);
                                  }}
                                  style={{
                                    background: "var(--emerald-dark)",
                                    color: "#fff3d6",
                                    border: "1px solid var(--gold)",
                                    borderRadius: 999,
                                    padding: "4px 11px",
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                  }}
                                >
                                  Filial / Ustanı dəyiş
                                </button>
                                <button
                                  type="button"
                                  className="remove-card-btn"
                                  onClick={handleClearPreselectedSpecialist}
                                >
                                  <XCircle size={13} />
                                  Seçimi Ləğv Et
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {selectedCard && (
                          <div className="selected-card-strip">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                fontSize: "0.8rem",
                                fontWeight: 700,
                              }}
                            >
                              <CreditCard size={15} />
                              <span>
                                Seçilmiş kart: <b>{selectedCard.title}</b>
                                {selectedCard.amount
                                  ? ` · ${selectedCard.amount} AZN`
                                  : ""}
                                {selectedCard.discountPct
                                  ? ` · -${selectedCard.discountPct}%`
                                  : ""}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="remove-card-btn"
                              onClick={handleRemoveSelectedCard}
                            >
                              <Trash2 size={13} />
                              Kartı Sil
                            </button>
                          </div>
                        )}

                        {studentDiscountChecked && studentPhotoDataUrl && (
                          <div className="selected-card-strip">
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                fontSize: "0.78rem",
                                fontWeight: 700,
                              }}
                            >
                              <GraduationCap size={15} />
                              <span>
                                Tələbə kartı: <b>{studentPhotoName}</b> ·{" "}
                                {studentCardOwnerConfirmed
                                  ? "Sahibliyi təsdiqləndi (Admin təsdiqi gözləyir)"
                                  : "Sahibliyi təsdiqlənməyib"}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="remove-card-btn"
                              onClick={handleCancelStudentCard}
                            >
                              <XCircle size={13} />
                              Ləğv Et
                            </button>
                          </div>
                        )}

                        <div
                          style={{
                            marginTop: 8,
                            display: "flex",
                            flexDirection: "column",
                            gap: 5,
                            fontSize: "0.8rem",
                            fontWeight: 600,
                          }}
                        >
                          {computedGuests.map((cg) => (
                            <div key={cg.guest.guestIndex}>
                              <b>
                                {guestsCount > 1
                                  ? `${cg.guest.guestIndex + 1}-ci şəxs:`
                                  : "Seçim:"}
                              </b>{" "}
                              {cg.service.name[lang]} · Usta:{" "}
                              <b>{cg.specialist.name}</b> ·{" "}
                              <b>
                                {cg.guest.date}{" "}
                                {cg.activeSlot
                                  ? cg.activeSlot.slot
                                  : cg.guest.timeSlot}
                              </b>{" "}
                              ({cg.service.price} AZN)
                            </div>
                          ))}
                        </div>

                        <div
                          style={{
                            fontSize: "1.45rem",
                            fontWeight: 800,
                            marginTop: 10,
                          }}
                        >
                          {pricingSummary.finalPrice} AZN
                          {(pricingSummary.cappedPct > 0 ||
                            pricingSummary.pointAznOff > 0) && (
                            <span
                              style={{
                                marginLeft: 8,
                                fontSize: "0.84rem",
                                textDecoration: "line-through",
                                opacity: 0.65,
                              }}
                            >
                              {pricingSummary.baseTotal} AZN
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            marginTop: 4,
                          }}
                        >
                          +{COMPLETION_BONUS_POINTS} Bonus Xal
                          {pricingSummary.redeemedPoints > 0 &&
                            ` · -${pricingSummary.redeemedPoints} xal xərcləndi`}
                          {pricingSummary.discounts.length > 0 &&
                            ` · Endirimlər: ${pricingSummary.discounts.join(", ")}`}
                        </div>
                      </div>

                      {bookingError && (
                        <div className="msg-box msg-error">{bookingError}</div>
                      )}

                      <button
                        type="submit"
                        className="gold-submit-btn"
                        style={{
                          width: "100%",
                          padding: "13px 24px",
                          fontSize: "0.92rem",
                        }}
                      >
                        <CheckCircle2 size={17} />
                        {t.confirmBookingBtn}
                      </button>

                      {bookingBanner && (
                        <div className="msg-box msg-success">
                          <div>{bookingBanner}</div>
                          {emailNotifyStatus && (
                            <div
                              style={{
                                marginTop: 4,
                                fontSize: "0.78rem",
                                color: "#fff5dc",
                              }}
                            >
                              ✉ {emailNotifyStatus}
                            </div>
                          )}
                          <div
                            style={{
                              marginTop: 4,
                              fontSize: "0.76rem",
                              opacity: 0.9,
                            }}
                          >
                            {t.reminder24h}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="step-nav-footer">
                    {stepIndex > 0 ? (
                      <button
                        type="button"
                        className="ghost-step-btn"
                        onClick={() => goToStep(stepIndex - 1)}
                      >
                        <ArrowLeft size={15} /> {t.prevBtn}
                      </button>
                    ) : (
                      <div
                        style={{ fontSize: "0.78rem", color: "var(--sand-gold)" }}
                      >
                        Seçim edin və ya «{t.nextBtn}» düyməsinə basın
                      </div>
                    )}

                    {stepIndex < screens.length - 1 && (
                      <button
                        type="button"
                        className="gold-submit-btn"
                        onClick={() => goToStep(stepIndex + 1)}
                      >
                        {t.nextBtn} <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

      <footer className="minimal-footer">
        <div>{t.footer}</div>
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