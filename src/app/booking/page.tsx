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
  CheckCircle2,
  Clock,
  GraduationCap,
  ArrowLeft,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  CreditCard,
  XCircle,
  Shuffle,
  SlidersHorizontal,
  X,
  ChevronDown,
  MapPin,
  Users,
} from "lucide-react";
import {
  upsertBookingToSupabase,
  upsertProfileToSupabase,
  uploadPublicFile,
  createNotificationInSupabase,
  createAdminLogInSupabase,
} from "@/lib/roseaSupabase";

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

interface SelectedBookingCard {
  id?: string;
  kind?: "vip" | "gift";
  title: string;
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
  randomSpecialist?: boolean;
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
  type: "register" | "booking" | "confirm" | "reschedule" | "cancel" | "reminder";
  title: string;
  detail: string;
  timestamp: string;
}

interface ComputedTimeSlot {
  slot: string;
  discountPct: 0 | 3 | 5;
  booked: boolean;
}

type QuizScreen =
  | { kind: "q1_service"; guestIndex: number }
  | { kind: "q2_specialist_time"; guestIndex: number; isFinal: boolean };

interface DropdownItem<T extends string | number> {
  value: T;
  label: string;
  meta?: string;
}

interface BookingDraftState {
  isResetDraft: boolean;
  hasPickedService: boolean;
  guestsCount: number;
  selectedBranch: BranchName;
  guestsData: GuestSelection[];
  stepIndex: number;
  activeCategoryTab: CategoryKey;
  reminderChannel: ReminderChannel;
  selectedPointTier: number;
  cardClearedByUser?: boolean;
}

function LuxuryDropdown<T extends string | number>({
  value,
  items,
  onChange,
  icon,
  ariaLabel,
}: {
  value: T;
  items: DropdownItem<T>[];
  onChange: (val: T) => void;
  icon: React.ReactNode;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const current = items.find((i) => i.value === value) || items[0];

  return (
    <div className="lux-dd" ref={boxRef}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        className={`lux-dd-trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="lux-dd-icon">{icon}</span>
        <span>{current?.label}</span>
        <ChevronDown size={15} className="lux-dd-chevron" />
      </button>

      {open && (
        <div className="lux-dd-menu" role="listbox">
          {items.map((item) => {
            const active = item.value === value;
            return (
              <button
                key={String(item.value)}
                type="button"
                role="option"
                aria-selected={active}
                className={`lux-dd-option ${active ? "is-active" : ""}`}
                onClick={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
              >
                <span>{item.label}</span>
                {item.meta && <span className="lux-dd-meta">{item.meta}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const SELECTED_BOOKING_CARD_KEY = "rosea_selected_booking_card";
const BOOKING_DRAFT_KEY = "rosea_booking_draft_v1";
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

const POINT_REDEMPTION_TIERS: { points: number; aznOff: number }[] = [
  { points: 20, aznOff: 2 },
  { points: 35, aznOff: 4 },
  { points: 50, aznOff: 5 },
  { points: 75, aznOff: 8 },
];

const REMINDER_CHANNEL_IDS: ReminderChannel[] = [
  "all",
  "email",
  "browser",
  "sms_whatsapp",
];

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const BRANCHES: BranchName[] = ["Port Baku", "Nərimanov", "Gənclik"];

const CATEGORIES: { key: CategoryKey; label: Record<Lang, string> }[] = [
  { key: "nails", label: { az: "Dırnaq", ru: "Ногти", en: "Nails", tr: "Tırnak" } },
  { key: "facial", label: { az: "Üz Baxımı", ru: "Лицо", en: "Facial", tr: "Yüz Bakımı" } },
  { key: "hair", label: { az: "Saç", ru: "Волосы", en: "Hair", tr: "Saç" } },
  { key: "makeup", label: { az: "Makiyaj", ru: "Макияж", en: "Makeup", tr: "Makyaj" } },
  { key: "brows", label: { az: "Qaş & Kiprik", ru: "Брови", en: "Brows", tr: "Kaş & Kirpik" } },
  { key: "massage", label: { az: "Masaj", ru: "Массаж", en: "Massage", tr: "Masaj" } },
  { key: "laser", label: { az: "Lazer", ru: "Лазер", en: "Laser", tr: "Lazer" } },
  { key: "ink", label: { az: "Pirsinq & Tatu", ru: "Тату", en: "Ink", tr: "Dövme" } },
];

const SERVICES_CATALOG: ServiceOption[] = [
  { id: "classic-manicure", category: "nails", name: { az: "Klassik Manikür", ru: "Классический маникюр", en: "Classic Manicure", tr: "Klasik Manikür" }, price: 35, duration: 60, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "gel-polish-nails", category: "nails", name: { az: "Gel-Lak", ru: "Гель-лак", en: "Gel Polish", tr: "Kalıcı Oje" }, price: 55, duration: 90, branches: ["Port Baku", "Gənclik"] },
  { id: "nail-hand-spa", category: "nails", name: { az: "Əl & Dırnaq SPA", ru: "SPA рук", en: "Hand SPA", tr: "El SPA" }, price: 65, duration: 90, branches: ["Port Baku", "Gənclik"] },
  { id: "french-minimal-nails", category: "nails", name: { az: "Zərif French", ru: "Френч", en: "French Art", tr: "French" }, price: 60, duration: 90, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "hydraglow-facial", category: "facial", name: { az: "HydraGlow Baxım", ru: "HydraGlow", en: "HydraGlow Facial", tr: "HydraGlow" }, price: 95, duration: 75, branches: ["Port Baku", "Gənclik"] },
  { id: "oxygen-lift-facial", category: "facial", name: { az: "Oksigen Lifting", ru: "Лифтинг", en: "Oxygen Lift", tr: "Oksijen Lifting" }, price: 110, duration: 75, branches: ["Port Baku"] },
  { id: "soothing-facial", category: "facial", name: { az: "Sakitləşdirici Baxım", ru: "Уход", en: "Soothing Facial", tr: "Bakım" }, price: 85, duration: 60, branches: ["Nərimanov"] },
  { id: "silk-keratin-hair", category: "hair", name: { az: "İpək Keratin", ru: "Кератин", en: "Silk Keratin", tr: "İpek Keratin" }, price: 120, duration: 120, branches: ["Port Baku"] },
  { id: "hair-botox", category: "hair", name: { az: "Saç Botoksu", ru: "Ботокс", en: "Hair Botox", tr: "Botoks" }, price: 90, duration: 90, branches: ["Nərimanov", "Gənclik"] },
  { id: "tailored-haircut", category: "hair", name: { az: "Saç Kəsimi", ru: "Стрижка", en: "Haircut", tr: "Kesim" }, price: 45, duration: 60, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "voluminous-blowout", category: "hair", name: { az: "Həcimli Fön", ru: "Укладка", en: "Blowout", tr: "Fön" }, price: 70, duration: 60, branches: ["Port Baku"] },
  { id: "evening-makeup", category: "makeup", name: { az: "Ziyafət Makiyajı", ru: "Макияж", en: "Evening Makeup", tr: "Makyaj" }, price: 80, duration: 75, branches: ["Port Baku", "Nərimanov"] },
  { id: "signature-waves", category: "makeup", name: { az: "Saç Düzümü", ru: "Волны", en: "Signature Waves", tr: "Düzüm" }, price: 55, duration: 60, branches: ["Nərimanov", "Gənclik"] },
  { id: "brow-lamination", category: "brows", name: { az: "Qaş Laminasiyası", ru: "Ламинирование", en: "Brow Lamination", tr: "Laminasyon" }, price: 45, duration: 45, branches: ["Port Baku", "Gənclik"] },
  { id: "lash-lift", category: "brows", name: { az: "Kiprik Lift", ru: "Лифтинг", en: "Lash Lift", tr: "Lifting" }, price: 50, duration: 60, branches: ["Nərimanov"] },
  { id: "lash-extensions", category: "brows", name: { az: "Kiprik Qaynağı", ru: "Наращивание", en: "Lash Extensions", tr: "İpek Kirpik" }, price: 75, duration: 120, branches: ["Port Baku", "Nərimanov", "Gənclik"] },
  { id: "aroma-massage", category: "massage", name: { az: "Aromaterapiya", ru: "Аромамассаж", en: "Aroma Massage", tr: "Aromaterapi" }, price: 85, duration: 60, branches: ["Port Baku", "Nərimanov"] },
  { id: "back-neck-massage", category: "massage", name: { az: "Kürək & Boyun", ru: "Спина", en: "Back & Neck", tr: "Sırt & Boyun" }, price: 55, duration: 45, branches: ["Gənclik"] },
  { id: "lymph-massage", category: "massage", name: { az: "Limfa Drenaj", ru: "Лимфодренаж", en: "Lymph Massage", tr: "Lenf Drenaj" }, price: 95, duration: 75, branches: ["Port Baku"] },
  { id: "laser-full-body", category: "laser", name: { az: "Lazer Tam Bədən", ru: "Лазер", en: "Laser Full Body", tr: "Lazer" }, price: 140, duration: 75, branches: ["Port Baku"] },
  { id: "laser-legs-arms", category: "laser", name: { az: "Lazer Ayaq & Qol", ru: "Лазер", en: "Laser Legs/Arms", tr: "Lazer" }, price: 85, duration: 45, branches: ["Nərimanov"] },
  { id: "cosmo-glow-peel", category: "laser", name: { az: "Parıltı Pilinqi", ru: "Пилинг", en: "Glow Peel", tr: "Peeling" }, price: 105, duration: 60, branches: ["Gənclik"] },
  { id: "ear-piercing", category: "ink", name: { az: "Qulaq Pirsinqi", ru: "Пирсинг", en: "Ear Piercing", tr: "Piercing" }, price: 40, duration: 30, branches: ["Port Baku", "Gənclik"] },
  { id: "mini-tattoo", category: "ink", name: { az: "Mini Tatu", ru: "Тату", en: "Mini Tattoo", tr: "Tatu" }, price: 90, duration: 60, branches: ["Port Baku", "Gənclik"] },
];

const SPECIALISTS_CATALOG: SpecialistOption[] = [
  { id: "pb-nails-1", name: "Nigar Əliyeva", branch: "Port Baku", category: "nails", rating: 5.0, experienceYears: 7 },
  { id: "pb-nails-2", name: "Könül Həsənova", branch: "Port Baku", category: "nails", rating: 4.9, experienceYears: 5 },
  { id: "pb-facial-1", name: "Dr. Səbinə Kərimova", branch: "Port Baku", category: "facial", rating: 5.0, experienceYears: 9 },
  { id: "pb-hair-1", name: "Kamran Quliyev", branch: "Port Baku", category: "hair", rating: 5.0, experienceYears: 8 },
  { id: "pb-makeup-1", name: "Nəzrin Vəliyeva", branch: "Port Baku", category: "makeup", rating: 5.0, experienceYears: 7 },
  { id: "pb-brows-1", name: "Fidan Mikayılova", branch: "Port Baku", category: "brows", rating: 5.0, experienceYears: 6 },
  { id: "pb-massage-1", name: "Elvin Həsənov", branch: "Port Baku", category: "massage", rating: 5.0, experienceYears: 8 },
  { id: "pb-laser-1", name: "Aytən Əliyeva", branch: "Port Baku", category: "laser", rating: 4.9, experienceYears: 6 },
  { id: "pb-ink-1", name: "Rəşad Sadıqov", branch: "Port Baku", category: "ink", rating: 5.0, experienceYears: 7 },
  { id: "nr-nails-1", name: "Aysel Məmmədova", branch: "Nərimanov", category: "nails", rating: 4.9, experienceYears: 4 },
  { id: "nr-facial-1", name: "Zəhra Hüseynova", branch: "Nərimanov", category: "facial", rating: 4.8, experienceYears: 5 },
  { id: "nr-hair-1", name: "Murad İsmayılov", branch: "Nərimanov", category: "hair", rating: 4.8, experienceYears: 7 },
  { id: "nr-makeup-1", name: "Fatimə Bağırova", branch: "Nərimanov", category: "makeup", rating: 4.9, experienceYears: 5 },
  { id: "nr-brows-1", name: "Nilufər Zeynalova", branch: "Nərimanov", category: "brows", rating: 4.8, experienceYears: 4 },
  { id: "nr-massage-1", name: "Fərid Əliyev", branch: "Nərimanov", category: "massage", rating: 4.8, experienceYears: 5 },
  { id: "nr-laser-1", name: "Nərminə Məmmədova", branch: "Nərimanov", category: "laser", rating: 4.8, experienceYears: 4 },
  { id: "gn-nails-1", name: "Ləman Rzayeva", branch: "Gənclik", category: "nails", rating: 4.8, experienceYears: 5 },
  { id: "gn-facial-1", name: "Mələk İbrahimova", branch: "Gənclik", category: "facial", rating: 4.7, experienceYears: 4 },
  { id: "gn-hair-1", name: "Sevil Rüstəmova", branch: "Gənclik", category: "hair", rating: 4.8, experienceYears: 5 },
  { id: "gn-makeup-1", name: "Cəmilə Cəfərova", branch: "Gənclik", category: "makeup", rating: 4.7, experienceYears: 4 },
  { id: "gn-brows-1", name: "Günay Süleymanova", branch: "Gənclik", category: "brows", rating: 4.8, experienceYears: 5 },
  { id: "gn-massage-1", name: "İlkin Qarayev", branch: "Gənclik", category: "massage", rating: 4.7, experienceYears: 4 },
  { id: "gn-laser-1", name: "Lalə Səfərova", branch: "Gənclik", category: "laser", rating: 4.8, experienceYears: 5 },
  { id: "gn-ink-1", name: "Tural Məlikov", branch: "Gənclik", category: "ink", rating: 4.9, experienceYears: 6 },
];

const ALL_SLOTS_BASE = ["10:00", "11:30", "13:00", "14:30", "16:30", "18:30", "20:00"];

function getDefaultServiceId(branch: BranchName, category: CategoryKey): string {
  const match = SERVICES_CATALOG.find(
    (s) => s.category === category && s.branches.includes(branch)
  );
  return match ? match.id : SERVICES_CATALOG[0].id;
}

function getDefaultSpecialistId(branch: BranchName, category: CategoryKey): string {
  const match = SPECIALISTS_CATALOG.find(
    (sp) => sp.branch === branch && sp.category === category
  );
  return match ? match.id : SPECIALISTS_CATALOG[0].id;
}

function pickRandomSpecialist(branch: BranchName, category: CategoryKey): SpecialistOption {
  const pool = SPECIALISTS_CATALOG.filter(
    (sp) => sp.branch === branch && sp.category === category
  );
  const candidates = pool.length > 0 ? pool : SPECIALISTS_CATALOG.filter((sp) => sp.category === category);
  const list = candidates.length > 0 ? candidates : SPECIALISTS_CATALOG;
  return list[Math.floor(Math.random() * list.length)];
}

function findSelectedBookingCard(): SelectedBookingCard | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SELECTED_BOOKING_CARD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SelectedBookingCard | string | null;
    if (!parsed) return null;
    return typeof parsed === "string" ? { title: parsed } : parsed.title ? parsed : null;
  } catch {
    return null;
  }
}

function readBookingDraft(): BookingDraftState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(BOOKING_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BookingDraftState;
  } catch {
    return null;
  }
}

function writeBookingDraft(draft: BookingDraftState) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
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
  const specialistName = SPECIALISTS_CATALOG.find((sp) => sp.id === specialistId)?.name;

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
    const bookedChance = isWeekend ? 0.34 : 0.24;
    const isBooked =
      alreadyBookedInHistory ||
      takenByOtherGuest ||
      (slotSeed % 100) / 100 < bookedChance;

    let discountPct: 0 | 3 | 5 = 0;
    const mod = (slotSeed + idx) % 5;
    if (slot === "10:00" || slot === "11:30") {
      discountPct = mod === 0 ? 0 : mod <= 2 ? 3 : 5;
    } else if (slot === "13:00" || slot === "14:30") {
      discountPct = mod === 0 || mod === 1 ? 0 : 3;
    } else if (slot === "20:00") {
      discountPct = mod >= 3 ? 5 : 0;
    } else {
      discountPct = 0;
    }

    return { slot, discountPct, booked: isBooked };
  });
}

function createInitialGuest(index: number, branch: BranchName, todayIso: string): GuestSelection {
  const defaultCat: CategoryKey =
    index === 0 ? "nails" : index === 1 ? "facial" : index === 2 ? "hair" : "brows";
  return {
    guestIndex: index,
    category: defaultCat,
    serviceId: getDefaultServiceId(branch, defaultCat),
    specialistId: getDefaultSpecialistId(branch, defaultCat),
    randomSpecialist: false,
    date: todayIso,
    timeSlot: "10:00",
  };
}

function buildTwoQuestionPerPersonScreens(peopleCount: number): QuizScreen[] {
  const screens: QuizScreen[] = [];
  for (let i = 0; i < peopleCount; i += 1) {
    screens.push({ kind: "q1_service", guestIndex: i });
    screens.push({
      kind: "q2_specialist_time",
      guestIndex: i,
      isFinal: i === peopleCount - 1,
    });
  }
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
    localStorage.setItem("rosea_admin_logs", JSON.stringify([entry, ...existing]));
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

async function triggerRealBrowserNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  try {
    if (Notification.permission === "default") await Notification.requestPermission();
    if (Notification.permission === "granted") new Notification(title, { body });
  } catch {
    // ignore
  }
}

function checkIsBirthdayForDate(birthDateStr?: string, targetDateStr?: string): boolean {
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

const UI_TEXT: Record<
  Lang,
  {
    nav: { home: string; salons: string; services: string; specialists: string; cards: string; guide: string; contact: string };
    account: string;
    calendarTitle: string;
    pointsBadge: string;
    hoursBadge: string;
    gmailCodeHint: string;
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
    gmailCodeLabel: string;
    resetCodeLabel: string;
    sendBtn: string;
    resendBtn: string;
    verifyBtn: string;
    verifiedOk: string;
    sixDigitsPlaceholder: string;
    newPasswordPlaceholder: string;
    repeatPasswordPlaceholder: string;
    btnLogin: string;
    btnRegister: string;
    btnReset: string;
    backLogin: string;
    bdayActive: string;
    studentTitle: string;
    prevBtn: string;
    restartBtn: string;
    confirmBookingBtn: string;
    bookingSuccess: string;
    footer: string;
    branchLabel: string;
    bonusLabel: string;
    bookingsLabel: string;
    personSuffix: string;
    stepService: string;
    stepSpecialistTime: string;
    guestCountLabel: (n: number) => string;
    extrasBtn: string;
    extrasTitle: string;
    noServiceSelected: string;
    toSpecialistTime: string;
    servicesCountLabel: (n: number) => string;
    serviceSelectHint: string;
    durationUnit: string;
    specialistTitle: string;
    randomSpecialist: string;
    experienceUnit: string;
    dateTimeTitle: string;
    bookedLabel: string;
    channels: Record<ReminderChannel, string>;
    pointsFree: string;
    pointsTierLabel: (pts: number, azn: number) => string;
    cardOwnerConfirm: string;
    cancelBtn: string;
    removeBtn: string;
    discountHour: (pct: number) => string;
    discountGroup: (pct: number) => string;
    discountBirthday: (pct: number) => string;
    discountStudent: (pct: number) => string;
    discountPoints: (azn: number) => string;
    errInvalidGmail: string;
    errSendCode: string;
    codeSent: string;
    emailVerified: string;
    errWrongCode: string;
    errAccountNotFound: string;
    resetCodeSent: string;
    errResetValidation: string;
    passwordUpdated: string;
    errRegisterFields: string;
    registerSuccess: string;
    errInvalidCredentials: string;
    welcomeBack: (name: string) => string;
    errPickService: string;
    errContactRequired: string;
    errStudentConfirm: string;
    notifySent: (email: string) => string;
    errFileType: string;
    errFileSize: string;
    studentUploaded: string;
    bookingTitleLog: (branch: BranchName) => string;
  }
> = {
  az: {
    nav: { home: "Ana Səhifə", salons: "Salonlar", services: "Xidmətlər", specialists: "Mütəxəssislər", cards: "VIP & Hədiyyə", guide: "Bələdçi", contact: "Əlaqələr" },
    account: "Hesabım",
    calendarTitle: "Rezervasiya",
    pointsBadge: "+2 Xal",
    hoursBadge: "24 Saat",
    gmailCodeHint: "6 rəqəmli Gmail kodu",
    loginTab: "Daxil ol",
    registerTab: "Qeydiyyat",
    firstName: "Ad",
    lastName: "Soyad",
    phone: "Telefon",
    birthDate: "Doğum tarixi",
    email: "Gmail",
    password: "Şifrə",
    confirmPassword: "Şifrə təkrar",
    forgotBtn: "Şifrəni unutmusunuz?",
    resetTitle: "Şifrə bərpası",
    gmailCodeLabel: "Gmail Kod",
    resetCodeLabel: "Bərpa Kod",
    sendBtn: "Göndər",
    resendBtn: "Yenidən",
    verifyBtn: "Təsdiq",
    verifiedOk: "OK",
    sixDigitsPlaceholder: "6 rəqəm",
    newPasswordPlaceholder: "Yeni şifrə",
    repeatPasswordPlaceholder: "Təkrar",
    btnLogin: "Daxil ol",
    btnRegister: "Qeydiyyat (+2)",
    btnReset: "Yenilə",
    backLogin: "Girişə qayıt",
    bdayActive: `${BIRTHDAY_DISCOUNT_PCT}% Ad Günü`,
    studentTitle: `Tələbə (-${STUDENT_DISCOUNT_PCT}%)`,
    prevBtn: "Geri",
    restartBtn: "Sıfırla",
    confirmBookingBtn: "Rezervasiyanı Təsdiqlə",
    bookingSuccess: "Rezervasiya tamamlandı (+2 bonus xal).",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    branchLabel: "Filial",
    bonusLabel: "Bonus",
    bookingsLabel: "Rezervasiya",
    personSuffix: "-ci nəfər",
    stepService: "Xidmət seçimi",
    stepSpecialistTime: "Usta və saat",
    guestCountLabel: (n) => `${n} nəfər`,
    extrasBtn: "Əlavə seçimlər",
    extrasTitle: "Əlavə seçimlər",
    noServiceSelected: "Xidmət seçilməyib",
    toSpecialistTime: "Usta və saat →",
    servicesCountLabel: (n) => `${n} xidmət`,
    serviceSelectHint: "Xidmət seçin",
    durationUnit: "dəq",
    specialistTitle: "Mütəxəssis",
    randomSpecialist: "Təsadüfi usta",
    experienceUnit: "il",
    dateTimeTitle: "Tarix və saat",
    bookedLabel: "Dolu",
    channels: { all: "Hamısı", email: "Gmail", browser: "Brauzer", sms_whatsapp: "SMS / WP" },
    pointsFree: "Xalsız",
    pointsTierLabel: (pts, azn) => `${pts} xal · -${azn} AZN`,
    cardOwnerConfirm: "Mənə məxsusdur",
    cancelBtn: "Ləğv",
    removeBtn: "Sil",
    discountHour: (pct) => `Saat -${pct}%`,
    discountGroup: (pct) => `Qrup -${pct}%`,
    discountBirthday: (pct) => `Ad Günü -${pct}%`,
    discountStudent: (pct) => `Tələbə -${pct}%`,
    discountPoints: (azn) => `Xal -${azn} AZN`,
    errInvalidGmail: "Düzgün Gmail daxil edin.",
    errSendCode: "Kod göndərilə bilmədi.",
    codeSent: "Kod göndərildi.",
    emailVerified: "Gmail təsdiqləndi.",
    errWrongCode: "Kod yanlışdır.",
    errAccountNotFound: "Hesab tapılmadı.",
    resetCodeSent: "Bərpa kodu göndərildi.",
    errResetValidation: "Məlumatları və kodu yoxlayın.",
    passwordUpdated: "Şifrə yeniləndi.",
    errRegisterFields: "Bütün xanaları və kodu təsdiqləyin.",
    registerSuccess: "Qeydiyyat tamamlandı (+2 Xal).",
    errInvalidCredentials: "E-poçt və ya şifrə yanlışdır.",
    welcomeBack: (name) => `Xoş gəlmisiniz, ${name}.`,
    errPickService: "Əvvəlcə xidmət seçin.",
    errContactRequired: "Ad, soyad və telefon daxil edin.",
    errStudentConfirm: "Tələbə kartının sizə məxsus olduğunu təsdiqləyin.",
    notifySent: (email) => `Bildiriş göndərildi: ${email}`,
    errFileType: "Yalnız JPG, PNG və ya WEBP yükləyin.",
    errFileSize: "Şəkil 5 MB-dan böyük ola bilməz.",
    studentUploaded: "Tələbə kartı göndərildi.",
    bookingTitleLog: (branch) => `Rezervasiya (${branch})`,
  },
  ru: {
    nav: { home: "Главная", salons: "Салоны", services: "Услуги", specialists: "Специалисты", cards: "VIP и карты", guide: "Гид", contact: "Контакты" },
    account: "Кабинет",
    calendarTitle: "Бронирование",
    pointsBadge: "+2 Балла",
    hoursBadge: "24 Часа",
    gmailCodeHint: "6-значный код Gmail",
    loginTab: "Войти",
    registerTab: "Регистрация",
    firstName: "Имя",
    lastName: "Фамилия",
    phone: "Телефон",
    birthDate: "Дата рождения",
    email: "Gmail",
    password: "Пароль",
    confirmPassword: "Повтор пароля",
    forgotBtn: "Забыли пароль?",
    resetTitle: "Восстановление пароля",
    gmailCodeLabel: "Код Gmail",
    resetCodeLabel: "Код сброса",
    sendBtn: "Отправить",
    resendBtn: "Повторно",
    verifyBtn: "Проверить",
    verifiedOk: "OK",
    sixDigitsPlaceholder: "6 цифр",
    newPasswordPlaceholder: "Новый пароль",
    repeatPasswordPlaceholder: "Повтор",
    btnLogin: "Войти",
    btnRegister: "Регистрация (+2)",
    btnReset: "Обновить",
    backLogin: "Назад ко входу",
    bdayActive: `${BIRTHDAY_DISCOUNT_PCT}% День рождения`,
    studentTitle: `Студент (-${STUDENT_DISCOUNT_PCT}%)`,
    prevBtn: "Назад",
    restartBtn: "Сбросить",
    confirmBookingBtn: "Подтвердить запись",
    bookingSuccess: "Запись завершена (+2 бонусных балла).",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    branchLabel: "Филиал",
    bonusLabel: "Бонусы",
    bookingsLabel: "Записи",
    personSuffix: "-й гость",
    stepService: "Выбор услуги",
    stepSpecialistTime: "Мастер и время",
    guestCountLabel: (n) => `${n} чел.`,
    extrasBtn: "Доп. опции",
    extrasTitle: "Дополнительные опции",
    noServiceSelected: "Услуга не выбрана",
    toSpecialistTime: "Мастер и время →",
    servicesCountLabel: (n) => `${n} услуг`,
    serviceSelectHint: "Выберите услугу",
    durationUnit: "мин",
    specialistTitle: "Специалист",
    randomSpecialist: "Случайный мастер",
    experienceUnit: "лет",
    dateTimeTitle: "Дата и время",
    bookedLabel: "Занято",
    channels: { all: "Все", email: "Gmail", browser: "Браузер", sms_whatsapp: "SMS / WP" },
    pointsFree: "Без баллов",
    pointsTierLabel: (pts, azn) => `${pts} бал. · -${azn} AZN`,
    cardOwnerConfirm: "Принадлежит мне",
    cancelBtn: "Отмена",
    removeBtn: "Удалить",
    discountHour: (pct) => `Время -${pct}%`,
    discountGroup: (pct) => `Группа -${pct}%`,
    discountBirthday: (pct) => `День рождения -${pct}%`,
    discountStudent: (pct) => `Студент -${pct}%`,
    discountPoints: (azn) => `Баллы -${azn} AZN`,
    errInvalidGmail: "Введите корректный Gmail.",
    errSendCode: "Не удалось отправить код.",
    codeSent: "Код отправлен.",
    emailVerified: "Gmail подтверждён.",
    errWrongCode: "Неверный код.",
    errAccountNotFound: "Аккаунт не найден.",
    resetCodeSent: "Код восстановления отправлен.",
    errResetValidation: "Проверьте данные и код.",
    passwordUpdated: "Пароль обновлён.",
    errRegisterFields: "Заполните все поля и подтвердите код.",
    registerSuccess: "Регистрация завершена (+2 балла).",
    errInvalidCredentials: "Неверный email или пароль.",
    welcomeBack: (name) => `С возвращением, ${name}.`,
    errPickService: "Сначала выберите услугу.",
    errContactRequired: "Введите имя, фамилию и телефон.",
    errStudentConfirm: "Подтвердите, что студенческий билет принадлежит вам.",
    notifySent: (email) => `Уведомление отправлено: ${email}`,
    errFileType: "Загрузите только JPG, PNG или WEBP.",
    errFileSize: "Размер файла не должен превышать 5 МБ.",
    studentUploaded: "Студенческий билет отправлен.",
    bookingTitleLog: (branch) => `Бронирование (${branch})`,
  },
  en: {
    nav: { home: "Home", salons: "Salons", services: "Services", specialists: "Specialists", cards: "VIP & Gifts", guide: "Guide", contact: "Contact" },
    account: "Account",
    calendarTitle: "Booking",
    pointsBadge: "+2 Points",
    hoursBadge: "24 Hours",
    gmailCodeHint: "6-digit Gmail code",
    loginTab: "Sign In",
    registerTab: "Register",
    firstName: "First Name",
    lastName: "Last Name",
    phone: "Phone",
    birthDate: "Birth date",
    email: "Gmail",
    password: "Password",
    confirmPassword: "Confirm password",
    forgotBtn: "Forgot password?",
    resetTitle: "Reset password",
    gmailCodeLabel: "Gmail Code",
    resetCodeLabel: "Reset Code",
    sendBtn: "Send",
    resendBtn: "Resend",
    verifyBtn: "Verify",
    verifiedOk: "OK",
    sixDigitsPlaceholder: "6 digits",
    newPasswordPlaceholder: "New password",
    repeatPasswordPlaceholder: "Repeat",
    btnLogin: "Sign In",
    btnRegister: "Register (+2)",
    btnReset: "Reset",
    backLogin: "Back to Sign In",
    bdayActive: `${BIRTHDAY_DISCOUNT_PCT}% Birthday`,
    studentTitle: `Student (-${STUDENT_DISCOUNT_PCT}%)`,
    prevBtn: "Back",
    restartBtn: "Reset",
    confirmBookingBtn: "Confirm Booking",
    bookingSuccess: "Booking confirmed (+2 bonus points).",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    branchLabel: "Branch",
    bonusLabel: "Bonus",
    bookingsLabel: "Bookings",
    personSuffix: "st guest",
    stepService: "Service selection",
    stepSpecialistTime: "Specialist & time",
    guestCountLabel: (n) => `${n} ${n === 1 ? "guest" : "guests"}`,
    extrasBtn: "Extra options",
    extrasTitle: "Extra options",
    noServiceSelected: "No service selected",
    toSpecialistTime: "Specialist & time →",
    servicesCountLabel: (n) => `${n} ${n === 1 ? "service" : "services"}`,
    serviceSelectHint: "Select a service",
    durationUnit: "min",
    specialistTitle: "Specialist",
    randomSpecialist: "Random specialist",
    experienceUnit: "yrs",
    dateTimeTitle: "Date & time",
    bookedLabel: "Booked",
    channels: { all: "All", email: "Gmail", browser: "Browser", sms_whatsapp: "SMS / WP" },
    pointsFree: "No points",
    pointsTierLabel: (pts, azn) => `${pts} pts · -${azn} AZN`,
    cardOwnerConfirm: "Belongs to me",
    cancelBtn: "Cancel",
    removeBtn: "Remove",
    discountHour: (pct) => `Time -${pct}%`,
    discountGroup: (pct) => `Group -${pct}%`,
    discountBirthday: (pct) => `Birthday -${pct}%`,
    discountStudent: (pct) => `Student -${pct}%`,
    discountPoints: (azn) => `Points -${azn} AZN`,
    errInvalidGmail: "Enter a valid Gmail address.",
    errSendCode: "Could not send code.",
    codeSent: "Code sent.",
    emailVerified: "Gmail verified.",
    errWrongCode: "Invalid code.",
    errAccountNotFound: "Account not found.",
    resetCodeSent: "Reset code sent.",
    errResetValidation: "Check your details and code.",
    passwordUpdated: "Password updated.",
    errRegisterFields: "Fill in all fields and verify the code.",
    registerSuccess: "Registration complete (+2 Points).",
    errInvalidCredentials: "Invalid email or password.",
    welcomeBack: (name) => `Welcome back, ${name}.`,
    errPickService: "Please select a service first.",
    errContactRequired: "Enter first name, last name, and phone.",
    errStudentConfirm: "Confirm that the student card belongs to you.",
    notifySent: (email) => `Notification sent: ${email}`,
    errFileType: "Upload JPG, PNG, or WEBP only.",
    errFileSize: "File size cannot exceed 5 MB.",
    studentUploaded: "Student card submitted.",
    bookingTitleLog: (branch) => `Booking (${branch})`,
  },
  tr: {
    nav: { home: "Ana Sayfa", salons: "Salonlar", services: "Hizmetler", specialists: "Uzmanlar", cards: "VIP & Hediye", guide: "Rehber", contact: "İletişim" },
    account: "Hesabım",
    calendarTitle: "Rezervasyon",
    pointsBadge: "+2 Puan",
    hoursBadge: "24 Saat",
    gmailCodeHint: "6 haneli Gmail kodu",
    loginTab: "Giriş yap",
    registerTab: "Kayıt ol",
    firstName: "Ad",
    lastName: "Soyad",
    phone: "Telefon",
    birthDate: "Doğum tarihi",
    email: "Gmail",
    password: "Şifre",
    confirmPassword: "Şifre tekrar",
    forgotBtn: "Şifremi unuttum?",
    resetTitle: "Şifre sıfırlama",
    gmailCodeLabel: "Gmail Kod",
    resetCodeLabel: "Sıfırlama Kod",
    sendBtn: "Gönder",
    resendBtn: "Tekrar",
    verifyBtn: "Doğrula",
    verifiedOk: "OK",
    sixDigitsPlaceholder: "6 hane",
    newPasswordPlaceholder: "Yeni şifre",
    repeatPasswordPlaceholder: "Tekrar",
    btnLogin: "Giriş yap",
    btnRegister: "Kayıt ol (+2)",
    btnReset: "Yenile",
    backLogin: "Girişe dön",
    bdayActive: `${BIRTHDAY_DISCOUNT_PCT}% Doğum Günü`,
    studentTitle: `Öğrenci (-${STUDENT_DISCOUNT_PCT}%)`,
    prevBtn: "Geri",
    restartBtn: "Sıfırla",
    confirmBookingBtn: "Rezervasyonu Onayla",
    bookingSuccess: "Rezervasyon tamamlandı (+2 bonus puan).",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    branchLabel: "Şube",
    bonusLabel: "Bonus",
    bookingsLabel: "Rezervasyon",
    personSuffix: ". kişi",
    stepService: "Hizmet seçimi",
    stepSpecialistTime: "Uzman ve saat",
    guestCountLabel: (n) => `${n} kişi`,
    extrasBtn: "Ek seçenekler",
    extrasTitle: "Ek seçenekler",
    noServiceSelected: "Hizmet seçilmedi",
    toSpecialistTime: "Uzman ve saat →",
    servicesCountLabel: (n) => `${n} hizmet`,
    serviceSelectHint: "Hizmet seçin",
    durationUnit: "dk",
    specialistTitle: "Uzman",
    randomSpecialist: "Rastgele uzman",
    experienceUnit: "yıl",
    dateTimeTitle: "Tarih ve saat",
    bookedLabel: "Dolu",
    channels: { all: "Tümü", email: "Gmail", browser: "Tarayıcı", sms_whatsapp: "SMS / WP" },
    pointsFree: "Puansız",
    pointsTierLabel: (pts, azn) => `${pts} puan · -${azn} AZN`,
    cardOwnerConfirm: "Bana ait",
    cancelBtn: "İptal",
    removeBtn: "Sil",
    discountHour: (pct) => `Saat -${pct}%`,
    discountGroup: (pct) => `Grup -${pct}%`,
    discountBirthday: (pct) => `Doğum Günü -${pct}%`,
    discountStudent: (pct) => `Öğrenci -${pct}%`,
    discountPoints: (azn) => `Puan -${azn} AZN`,
    errInvalidGmail: "Geçerli bir Gmail girin.",
    errSendCode: "Kod gönderilemedi.",
    codeSent: "Kod gönderildi.",
    emailVerified: "Gmail doğrulandı.",
    errWrongCode: "Kod hatalı.",
    errAccountNotFound: "Hesap bulunamadı.",
    resetCodeSent: "Sıfırlama kodu gönderildi.",
    errResetValidation: "Bilgileri ve kodu kontrol edin.",
    passwordUpdated: "Şifre güncellendi.",
    errRegisterFields: "Tüm alanları doldurun ve kodu doğrulayın.",
    registerSuccess: "Kayıt tamamlandı (+2 Puan).",
    errInvalidCredentials: "E-posta veya şifre hatalı.",
    welcomeBack: (name) => `Hoş geldiniz, ${name}.`,
    errPickService: "Önce bir hizmet seçin.",
    errContactRequired: "Ad, soyad ve telefon girin.",
    errStudentConfirm: "Öğrenci kartının size ait olduğunu onaylayın.",
    notifySent: (email) => `Bildirim gönderildi: ${email}`,
    errFileType: "Yalnızca JPG, PNG veya WEBP yükleyin.",
    errFileSize: "Dosya boyutu 5 MB'dan büyük olamaz.",
    studentUploaded: "Öğrenci kartı gönderildi.",
    bookingTitleLog: (branch) => `Rezervasyon (${branch})`,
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
  const [currentUser, setCurrentUser] = useState<RoseaUser | null>(null);
  const [savedBookings, setSavedBookings] = useState<SavedBooking[]>([]);
  const [authMsg, setAuthMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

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

  const [draftHydrated, setDraftHydrated] = useState<boolean>(false);
  const [isResetDraft, setIsResetDraft] = useState<boolean>(false);
  const [cardClearedByUser, setCardClearedByUser] = useState<boolean>(false);
  const [selectedCard, setSelectedCard] = useState<SelectedBookingCard | null>(null);
  const [guestsCount, setGuestsCount] = useState<number>(1);
  const [selectedBranch, setSelectedBranch] = useState<BranchName>("Port Baku");
  const [hasPickedService, setHasPickedService] = useState<boolean>(true);

  const [guestsData, setGuestsData] = useState<GuestSelection[]>(() => [
    createInitialGuest(0, "Port Baku", new Date().toISOString().slice(0, 10)),
  ]);

  const screens = useMemo(() => buildTwoQuestionPerPersonScreens(guestsCount), [guestsCount]);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [stepDir, setStepDir] = useState<"forward" | "back">("forward");
  const [stageAnimKey, setStageAnimKey] = useState<number>(0);
  const [activeCategoryTab, setActiveCategoryTab] = useState<CategoryKey>("nails");
  const [extrasOpen, setExtrasOpen] = useState<boolean>(false);

  const [reminderChannel, setReminderChannel] = useState<ReminderChannel>("all");
  const [selectedPointTier, setSelectedPointTier] = useState<number>(0);

  const [studentDiscountChecked, setStudentDiscountChecked] = useState<boolean>(false);
  const [studentCardOwnerConfirmed, setStudentCardOwnerConfirmed] = useState<boolean>(false);
  const [studentPhotoName, setStudentPhotoName] = useState<string>("");
  const [studentPhotoDataUrl, setStudentPhotoDataUrl] = useState<string>("");
  const [studentCardStatus, setStudentCardStatus] = useState<StudentCardReviewStatus>("none");
  const [studentCardFeedback, setStudentCardFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [studentInputKey, setStudentInputKey] = useState<number>(0);

  const [bookingBanner, setBookingBanner] = useState<string>("");
  const [emailNotifyStatus, setEmailNotifyStatus] = useState<string>("");
  const [bookingError, setBookingError] = useState<string>("");

  const langBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
    if (savedLang && UI_TEXT[savedLang]) setLang(savedLang);

    const savedUserRaw = localStorage.getItem("rosea_current_user");
    if (savedUserRaw) {
      try {
        const parsed = JSON.parse(savedUserRaw) as RoseaUser;
        setCurrentUser(parsed);
        if (parsed.birthDate) setForm((prev) => ({ ...prev, birthDate: parsed.birthDate }));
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

    const draft = readBookingDraft();
    if (draft) {
      setIsResetDraft(Boolean(draft.isResetDraft));
      setHasPickedService(Boolean(draft.hasPickedService));
      setGuestsCount(draft.guestsCount || 1);
      setSelectedBranch(draft.selectedBranch || "Port Baku");
      if (Array.isArray(draft.guestsData) && draft.guestsData.length > 0) {
        setGuestsData(draft.guestsData);
      }
      setStepIndex(draft.stepIndex || 0);
      setActiveCategoryTab(draft.activeCategoryTab || "nails");
      setReminderChannel(draft.reminderChannel || "all");
      setSelectedPointTier(draft.selectedPointTier || 0);
      setCardClearedByUser(Boolean(draft.cardClearedByUser));
      setSelectedCard(draft.cardClearedByUser ? null : findSelectedBookingCard());
    } else {
      setSelectedCard(findSelectedBookingCard());
    }
    setDraftHydrated(true);
  }, []);

  useEffect(() => {
    if (!draftHydrated) return;
    writeBookingDraft({
      isResetDraft,
      hasPickedService,
      guestsCount,
      selectedBranch,
      guestsData,
      stepIndex,
      activeCategoryTab,
      reminderChannel,
      selectedPointTier,
      cardClearedByUser,
    });
  }, [
    draftHydrated,
    isResetDraft,
    hasPickedService,
    guestsCount,
    selectedBranch,
    guestsData,
    stepIndex,
    activeCategoryTab,
    reminderChannel,
    selectedPointTier,
    cardClearedByUser,
  ]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langBoxRef.current && !langBoxRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const t = UI_TEXT[lang];

  const resetForgotState = () => {
    setResetSentCode("");
    setResetEnteredCode("");
    setIsResetCodeVerified(false);
    setNewResetPassword("");
    setConfirmResetPassword("");
  };

  const handleCancelStudentCard = () => {
    setStudentPhotoName("");
    setStudentPhotoDataUrl("");
    setStudentDiscountChecked(false);
    setStudentCardOwnerConfirmed(false);
    setStudentCardStatus("none");
    setStudentCardFeedback(null);
    setStudentInputKey((k) => k + 1);
  };

  const handleFullReset = () => {
    const resetGuests = [createInitialGuest(0, "Port Baku", todayIso)];
    setBookingBanner("");
    setEmailNotifyStatus("");
    setBookingError("");
    setExtrasOpen(false);
    setIsResetDraft(true);
    setGuestsCount(1);
    setSelectedBranch("Port Baku");
    setActiveCategoryTab("nails");
    setHasPickedService(false);
    setGuestsData(resetGuests);
    setReminderChannel("all");
    setSelectedPointTier(0);
    setCardClearedByUser(true);
    setSelectedCard(null);
    handleCancelStudentCard();
    if (!currentUser) {
      setForm({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        birthDate: "",
        password: "",
        confirmPassword: "",
      });
    }
    setStepDir("back");
    setStepIndex(0);
    setStageAnimKey((k) => k + 1);
    writeBookingDraft({
      isResetDraft: true,
      hasPickedService: false,
      guestsCount: 1,
      selectedBranch: "Port Baku",
      guestsData: resetGuests,
      stepIndex: 0,
      activeCategoryTab: "nails",
      reminderChannel: "all",
      selectedPointTier: 0,
      cardClearedByUser: true,
    });
  };

  const goToStep = (targetIdx: number) => {
    const bounded = Math.min(screens.length - 1, Math.max(0, targetIdx));
    setStepDir(bounded >= stepIndex ? "forward" : "back");
    setStepIndex(bounded);
    setStageAnimKey((k) => k + 1);
    const nextScr = screens[bounded];
    if (nextScr && guestsData[nextScr.guestIndex]) {
      setActiveCategoryTab(guestsData[nextScr.guestIndex].category);
    }
  };

  const handleSelectPeople = (count: number) => {
    setIsResetDraft(false);
    setGuestsCount(count);
    setGuestsData((prev) => {
      const next: GuestSelection[] = [];
      for (let i = 0; i < count; i += 1) {
        if (prev[i]) next.push({ ...prev[i], guestIndex: i });
        else next.push(createInitialGuest(i, selectedBranch, todayIso));
      }
      return next;
    });
    setStepDir("forward");
    setStepIndex(0);
    setStageAnimKey((k) => k + 1);
  };

  const handleSelectBranch = (branch: BranchName) => {
    setSelectedBranch(branch);
    setGuestsData((prev) =>
      prev.map((g) => {
        const nextSpec = g.randomSpecialist
          ? pickRandomSpecialist(branch, g.category).id
          : getDefaultSpecialistId(branch, g.category);
        return {
          ...g,
          serviceId: getDefaultServiceId(branch, g.category),
          specialistId: nextSpec,
        };
      })
    );
  };

  const updatePersonField = (personIdx: number, patch: Partial<GuestSelection>) => {
    setGuestsData((prev) =>
      prev.map((g) => {
        if (g.guestIndex !== personIdx) return g;
        const updated = { ...g, ...patch };
        if (patch.category && patch.category !== g.category) {
          updated.serviceId = getDefaultServiceId(selectedBranch, patch.category);
          updated.specialistId = updated.randomSpecialist
            ? pickRandomSpecialist(selectedBranch, patch.category).id
            : getDefaultSpecialistId(selectedBranch, patch.category);
        }
        return updated;
      })
    );
  };

  const handlePickRandomSpecialist = (personIdx: number) => {
    const person = guestsData[personIdx];
    const picked = pickRandomSpecialist(selectedBranch, person.category);
    updatePersonField(personIdx, {
      specialistId: picked.id,
      randomSpecialist: true,
    });
  };

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    localStorage.setItem("rosea_lang", newLang);
  };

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
      const srv = SERVICES_CATALOG.find((s) => s.id === g.serviceId) || catServices[0] || SERVICES_CATALOG[0];
      const catSpecialists = SPECIALISTS_CATALOG.filter(
        (sp) => sp.branch === selectedBranch && sp.category === g.category
      );
      const sp = SPECIALISTS_CATALOG.find((item) => item.id === g.specialistId) || catSpecialists[0] || SPECIALISTS_CATALOG[0];
      const blockedByOtherGuests = guestsData
        .filter((other) => other.guestIndex !== g.guestIndex && other.date === g.date && other.specialistId === sp.id)
        .map((other) => other.timeSlot);
      const slots = buildDailySchedule(g.date, selectedBranch, sp.id, savedBookings, blockedByOtherGuests);
      const chosenSlotObj = slots.find((s) => s.slot === g.timeSlot && !s.booked) || slots.find((s) => !s.booked) || slots[0];
      return { guest: g, catServices, service: srv, catSpecialists, specialist: sp, slots, activeSlot: chosenSlotObj };
    });
  }, [guestsData, selectedBranch, savedBookings]);

  const userBalance = currentUser?.bonusPoints ?? 0;

  const pricingSummary = useMemo(() => {
    if (!hasPickedService) {
      return { baseTotal: 0, finalPrice: 0, cappedPct: 0, groupDiscountPct: 0, pointAznOff: 0, redeemedPoints: 0, discounts: [] as string[] };
    }
    const baseTotal = computedGuests.reduce((sum, item) => sum + item.service.price, 0);
    const discounts: string[] = [];
    let totalPct = 0;

    const avgSlotDiscount =
      computedGuests.length > 0
        ? Math.round(
            computedGuests.reduce(
              (acc, item) => acc + (!item.activeSlot?.booked ? item.activeSlot?.discountPct || 0 : 0),
              0
            ) / computedGuests.length
          )
        : 0;

    if (avgSlotDiscount > 0) {
      totalPct += avgSlotDiscount;
      discounts.push(t.discountHour(avgSlotDiscount));
    }
    const groupDiscountPct = getGroupDiscountByGuests(guestsCount);
    if (groupDiscountPct > 0) {
      totalPct += groupDiscountPct;
      discounts.push(t.discountGroup(groupDiscountPct));
    }
    if (isBirthday) {
      totalPct += BIRTHDAY_DISCOUNT_PCT;
      discounts.push(t.discountBirthday(BIRTHDAY_DISCOUNT_PCT));
    }
    if (studentDiscountChecked && studentPhotoName && studentCardOwnerConfirmed && studentCardStatus === "pending_admin") {
      totalPct += STUDENT_DISCOUNT_PCT;
      discounts.push(t.discountStudent(STUDENT_DISCOUNT_PCT));
    }

    const cappedPct = Math.min(totalPct, MAX_TOTAL_DISCOUNT_PCT);
    const afterPctPrice = baseTotal * (1 - cappedPct / 100);
    const activeTier =
      selectedPointTier > 0 && userBalance >= selectedPointTier
        ? POINT_REDEMPTION_TIERS.find((tr) => tr.points === selectedPointTier) || null
        : null;
    const pointAznOff = activeTier ? activeTier.aznOff : 0;
    const redeemedPoints = activeTier ? activeTier.points : 0;
    if (activeTier) discounts.push(t.discountPoints(activeTier.aznOff));

    const finalPrice = Number(Math.max(0, afterPctPrice - pointAznOff).toFixed(2));
    return { baseTotal, finalPrice, cappedPct, groupDiscountPct, pointAznOff, redeemedPoints, discounts };
  }, [hasPickedService, computedGuests, guestsCount, isBirthday, studentDiscountChecked, studentPhotoName, studentCardOwnerConfirmed, studentCardStatus, selectedPointTier, userBalance, t]);

  const analyzeStudentCardPhoto = async (file: File): Promise<{
    ok: boolean;
    dataUrl: string;
    uploadedUrl?: string;
    message: string;
  }> => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return { ok: false, dataUrl: "", message: t.errFileType };
    }
    if (file.size > 5 * 1024 * 1024) {
      return { ok: false, dataUrl: "", message: t.errFileSize };
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Read error"));
      reader.readAsDataURL(file);
    });
    let uploadedUrl: string | undefined;
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const uploaded = await uploadPublicFile("student-cards", safePath, file);
      if (uploaded) uploadedUrl = uploaded;
    } catch {
      // ignore
    }
    return { ok: true, dataUrl, uploadedUrl, message: t.studentUploaded };
  };

  const handleStudentFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setBookingError("");
    if (!file) return;
    const check = await analyzeStudentCardPhoto(file);
    if (!check.ok) {
      setStudentCardFeedback({ ok: false, text: check.message });
    } else {
      setStudentPhotoName(file.name);
      setStudentPhotoDataUrl(check.uploadedUrl || check.dataUrl);
      setStudentDiscountChecked(true);
      setStudentCardStatus("pending_admin");
      setStudentCardFeedback({ ok: true, text: check.message });
    }
  };

  const handleSendGmailVerificationCode = async () => {
    setAuthMsg(null);
    const cleanEmail = form.email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.endsWith("@gmail.com")) {
      setAuthMsg({ type: "error", text: t.errInvalidGmail });
      return;
    }
    setSendingCode(true);
    setEnteredSixDigitCode("");
    setIsEmailVerified(false);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, purpose: "booking" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAuthMsg({ type: "error", text: data.message || t.errSendCode });
        return;
      }
      setSentVerificationCode("sent");
      setAuthMsg({ type: "success", text: t.codeSent });
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifySixDigitCode = async () => {
    const cleanEmail = form.email.trim().toLowerCase();
    const res = await fetch("/api/auth/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, code: enteredSixDigitCode.trim(), purpose: "booking" }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setIsEmailVerified(true);
      setAuthMsg({ type: "success", text: t.emailVerified });
    } else {
      setAuthMsg({ type: "error", text: t.errWrongCode });
    }
  };

  const handleSendResetVerificationCode = async () => {
    const cleanEmail = form.email.trim().toLowerCase();
    const users: RoseaUser[] = JSON.parse(localStorage.getItem("rosea_users") || "[]");
    if (!users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      setAuthMsg({ type: "error", text: t.errAccountNotFound });
      return;
    }
    setResetSentCode("sent");
    setSendingResetCode(true);
    try {
      await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, purpose: "reset" }),
      });
      setAuthMsg({ type: "success", text: t.resetCodeSent });
    } finally {
      setSendingResetCode(false);
    }
  };

  const handleVerifyResetCode = async () => {
    const cleanEmail = form.email.trim().toLowerCase();
    const res = await fetch("/api/auth/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, code: resetEnteredCode.trim(), purpose: "reset" }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setIsResetCodeVerified(true);
      setAuthMsg({ type: "success", text: t.emailVerified });
    } else {
      setAuthMsg({ type: "error", text: t.errWrongCode });
    }
  };

  const handleAuthSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthMsg(null);
    const users: RoseaUser[] = JSON.parse(localStorage.getItem("rosea_users") || "[]");
    const cleanEmail = form.email.trim().toLowerCase();

    if (forgotMode) {
      const idx = users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
      if (idx === -1 || !isResetCodeVerified || newResetPassword.length < 8 || newResetPassword !== confirmResetPassword) {
        setAuthMsg({ type: "error", text: t.errResetValidation });
        return;
      }
      users[idx] = { ...users[idx], password: newResetPassword };
      localStorage.setItem("rosea_users", JSON.stringify(users));
      void upsertProfileToSupabase(toSupabaseProfileRow(users[idx]));
      resetForgotState();
      setForgotMode(false);
      setAuthMode("login");
      setAuthMsg({ type: "success", text: t.passwordUpdated });
      return;
    }

    if (authMode === "register") {
      if (!form.firstName.trim() || !form.lastName.trim() || !form.phone.trim() || !form.birthDate || !isEmailVerified || form.password.length < 8 || form.password !== form.confirmPassword) {
        setAuthMsg({ type: "error", text: t.errRegisterFields });
        return;
      }
      const newUser: RoseaUser = {
        id: `USR-${Date.now()}`,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: cleanEmail,
        phone: form.phone.trim(),
        birthDate: form.birthDate,
        password: form.password,
        bonusPoints: 2,
        vipTier: "None",
        createdAt: new Date().toISOString(),
      };
      const nextUsers = [...users.filter((u) => u.email.toLowerCase() !== cleanEmail), newUser];
      localStorage.setItem("rosea_users", JSON.stringify(nextUsers));
      localStorage.setItem("rosea_current_user", JSON.stringify(newUser));
      setCurrentUser(newUser);
      void upsertProfileToSupabase(toSupabaseProfileRow(newUser));
      setAuthMsg({ type: "success", text: t.registerSuccess });
      return;
    }

    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found || found.password !== form.password) {
      setAuthMsg({ type: "error", text: t.errInvalidCredentials });
      return;
    }
    localStorage.setItem("rosea_current_user", JSON.stringify(found));
    setCurrentUser(found);
    setAuthMsg({ type: "success", text: t.welcomeBack(found.firstName) });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError("");
    setEmailNotifyStatus("");

    if (!hasPickedService) {
      setBookingError(t.errPickService);
      return;
    }

    if (!currentUser && (!form.firstName.trim() || !form.lastName.trim() || !form.phone.trim())) {
      setExtrasOpen(true);
      setBookingError(t.errContactRequired);
      return;
    }

    const hasUploadedStudentCard = studentDiscountChecked && Boolean(studentPhotoName) && Boolean(studentPhotoDataUrl);
    if (hasUploadedStudentCard && !studentCardOwnerConfirmed) {
      setExtrasOpen(true);
      setBookingError(t.errStudentConfirm);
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

    const resolvedEmail = (currentUser?.email || form.email || "").trim().toLowerCase();
    const newBooking: SavedBooking = {
      id: `BK-${Date.now()}`,
      customerName: currentUser
        ? `${currentUser.firstName} ${currentUser.lastName}`
        : `${form.firstName} ${form.lastName}`.trim() || "Guest",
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
      studentCardImage: hasUploadedStudentCard ? studentPhotoDataUrl : undefined,
      studentCardConfirmedByUser: hasUploadedStudentCard ? studentCardOwnerConfirmed : false,
      studentCardStatus: hasUploadedStudentCard ? "pending_admin" : "none",
      reminderChannel,
      status: "Aktiv",
      createdAt: new Date().toISOString(),
    };

    const nextBookings = [newBooking, ...savedBookings];
    setSavedBookings(nextBookings);
    localStorage.setItem("rosea_bookings", JSON.stringify(nextBookings));
    await upsertBookingToSupabase(toSupabaseBookingRow(newBooking));

    if (currentUser) {
      const updatedUser: RoseaUser = {
        ...currentUser,
        bonusPoints: Math.max(0, currentUser.bonusPoints - pricingSummary.redeemedPoints + COMPLETION_BONUS_POINTS),
      };
      setCurrentUser(updatedUser);
      localStorage.setItem("rosea_current_user", JSON.stringify(updatedUser));
      await upsertProfileToSupabase(toSupabaseProfileRow(updatedUser));
      setSelectedPointTier(0);
    }

    appendAdminLog({
      id: `bk-${Date.now()}`,
      type: "booking",
      title: t.bookingTitleLog(selectedBranch),
      detail: `${pricingSummary.finalPrice} AZN`,
      timestamp: new Date().toLocaleString("az-AZ"),
    });

    if (resolvedEmail) {
      await createNotificationInSupabase({
        id: `notif-bk-${Date.now()}`,
        recipient_email: resolvedEmail,
        title: t.bookingTitleLog(selectedBranch),
        message: `${pricingSummary.finalPrice} AZN`,
        channel: reminderChannel,
        status: "sent",
      });
      setEmailNotifyStatus(t.notifySent(resolvedEmail));
    }

    if (reminderChannel === "browser" || reminderChannel === "all") {
      await triggerRealBrowserNotification("Rosēa", `${selectedBranch} · ${pricingSummary.finalPrice} AZN`);
    }

    setBookingBanner(`${t.bookingSuccess} ${pricingSummary.finalPrice} AZN`);
  };

  const currentScreen = screens[stepIndex] || screens[0];
  const questionNumInPerson = (stepIndex % 2) + 1;
  const activeGuest = computedGuests[currentScreen.guestIndex];
  const filteredServices = SERVICES_CATALOG.filter(
    (s) => s.category === activeCategoryTab && s.branches.includes(selectedBranch)
  );
  const specialistsForGuest = SPECIALISTS_CATALOG.filter(
    (sp) => sp.branch === selectedBranch && sp.category === activeGuest.guest.category
  );

  const branchItems: DropdownItem<BranchName>[] = BRANCHES.map((br) => ({
    value: br,
    label: br,
  }));

  const guestItems: DropdownItem<number>[] = [1, 2, 3, 4].map((num) => ({
    value: num,
    label: t.guestCountLabel(num),
    meta: getGroupDiscountByGuests(num) > 0 ? `-${getGroupDiscountByGuests(num)}%` : undefined,
  }));

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm" },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne" },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand" },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne" },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm" },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand" },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne" },
  ];

  return (
    <div className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}>
      <style jsx global>{`
        :root {
          --bg-cream: #f8f5ee;
          --bg-warm: #e6d8bc;
          --emerald: #183a32;
          --emerald-dark: #102721;
          --gold: #c6a467;
          --gold-soft: #e6ca94;
          --ease-smooth: cubic-bezier(0.22, 1, 0.36, 1);
        }
        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
        html, body {
          background: #d7be8b;
          color: var(--emerald);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 18px;
          overflow-x: hidden;
        }

        @keyframes stepNext {
          from { opacity: 0; transform: translateX(16px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes stepBack {
          from { opacity: 0; transform: translateX(-16px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes menuPop {
          from { opacity: 0; transform: translateY(-6px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .top-bar {
          position: fixed; top: 0; left: 0; width: 100%; z-index: 100;
          background: rgba(16, 39, 33, 0.98); backdrop-filter: blur(12px);
          border-bottom: 1.5px solid rgba(230, 202, 148, 0.55);
          padding: 8px 2.5%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
        }
        .brand-mark { font-family: var(--font-great-vibes), cursive; font-size: 2.15rem; color: var(--bg-cream); text-decoration: none; line-height: 1; }
        .brand-mark span { color: var(--gold); }
        .atelier-pill-nav ul { list-style: none; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .atelier-pill-link {
          display: inline-flex; align-items: center; text-decoration: none;
          font-family: var(--font-cormorant), serif; font-size: 1.15rem; font-weight: 700;
          padding: 5px 15px; border-radius: 999px; white-space: nowrap;
          border: 1.2px solid rgba(230, 202, 148, 0.55);
          background: rgba(248, 245, 238, 0.08);
          transition: all 0.22s var(--ease-smooth);
        }
        .atelier-pill-link:hover { background: rgba(230, 202, 148, 0.22); transform: translateY(-1px); }
        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--bg-cream); }
        .nav-g-sand { color: var(--bg-warm); }
        .right-controls { display: flex; align-items: center; gap: 6px; }
        .lang-box { position: relative; }
        .lang-trigger { background: var(--emerald); border: 1.2px solid rgba(230, 202, 148, 0.55); border-radius: 999px; color: var(--gold-soft); font-weight: 700; font-size: 0.92rem; padding: 5px 12px; cursor: pointer; }
        .lang-menu { position: absolute; top: calc(100% + 6px); right: 0; background: var(--emerald-dark); border: 1.2px solid rgba(230, 202, 148, 0.55); border-radius: 18px; padding: 5px; display: flex; flex-direction: column; gap: 2px; z-index: 150; animation: menuPop 0.18s var(--ease-smooth); }
        .lang-option { border: none; background: transparent; color: var(--bg-cream); font-size: 0.92rem; padding: 5px 12px; border-radius: 999px; cursor: pointer; }
        .lang-option.selected { background: rgba(230, 202, 148, 0.24); color: var(--gold-soft); font-weight: 700; }
        .account-text-link { text-decoration: none; font-size: 0.94rem; font-weight: 800; color: var(--emerald-dark); background: var(--gold-soft); padding: 5px 15px; border-radius: 999px; border: 1.2px solid #fff0cb; }
        .burger-btn { display: none; background: var(--emerald); border: 1.2px solid rgba(230, 202, 148, 0.55); border-radius: 999px; padding: 5px 11px; font-size: 1.15rem; color: var(--gold-soft); }

        .rosea-stage {
          min-height: 100vh;
          padding: 72px 2.5% 22px;
          background: linear-gradient(140deg, #e7d0a0 0%, #c7a669 52%, #24473e 100%);
        }
        .container { max-width: 1360px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }

        .header-card {
          min-height: 92px; border-radius: 34px; padding: 14px 26px;
          background: linear-gradient(135deg, #183a32, #102721);
          border: 1.5px solid rgba(230, 202, 148, 0.68);
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
          box-shadow: 0 12px 28px rgba(16, 39, 33, 0.22);
        }
        .script-title { font-family: var(--font-great-vibes), cursive; font-size: 3.35rem; color: var(--gold-soft); font-weight: 400; line-height: 1.05; }
        .badge-row { display: flex; gap: 10px; flex-wrap: wrap; }
        .info-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 16px; border-radius: 999px; font-size: 0.94rem; font-weight: 700;
          background: rgba(248, 245, 238, 0.09); color: var(--gold-soft);
          border: 1px solid rgba(230, 202, 148, 0.5);
        }

        .main-grid {
          display: grid;
          grid-template-columns: 335px 1fr;
          gap: 16px;
          align-items: stretch;
        }
        .panel {
          height: 100%;
          border-radius: 30px; padding: 20px 22px;
          background: linear-gradient(160deg, #183a32, #102721);
          color: var(--bg-cream); border: 1.5px solid rgba(230, 202, 148, 0.6);
          display: flex; flex-direction: column; gap: 12px;
          box-shadow: 0 12px 26px rgba(16, 39, 33, 0.2);
        }
        .panel-title { font-family: var(--font-cormorant), serif; font-size: 1.95rem; font-weight: 700; color: var(--gold-soft); line-height: 1.08; }
        .panel-desc { font-size: 0.94rem; color: var(--bg-warm); }

        .sticky-confirm-bar {
          padding: 12px 16px;
          border-radius: 22px;
          background:
            linear-gradient(135deg, rgba(248, 245, 238, 0.06), rgba(230, 202, 148, 0.04)),
            rgba(13, 33, 28, 0.88);
          border: 1px solid rgba(230, 202, 148, 0.34);
          box-shadow:
            inset 0 1px 0 rgba(255, 244, 214, 0.14),
            0 10px 24px rgba(8, 20, 17, 0.24);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .confirm-summary-group {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .confirm-price {
          font-family: var(--font-cormorant), serif;
          font-size: 1.72rem;
          font-weight: 700;
          letter-spacing: 0.01em;
          color: #f3dfb3;
          font-variant-numeric: tabular-nums;
          line-height: 1;
        }
        .confirm-meta-pill {
          display: inline-flex;
          align-items: center;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 0.86rem;
          font-weight: 600;
          color: var(--bg-warm);
          background: rgba(248, 245, 238, 0.06);
          border: 1px solid rgba(230, 202, 148, 0.22);
        }
        .confirm-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .confirm-extras-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 9px 16px;
          border-radius: 999px;
          border: 1px solid rgba(230, 202, 148, 0.36);
          background: rgba(248, 245, 238, 0.05);
          color: var(--bg-cream);
          font-size: 0.92rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s var(--ease-smooth), border-color 0.2s var(--ease-smooth);
        }
        .confirm-extras-btn:hover {
          background: rgba(230, 202, 148, 0.14);
          border-color: rgba(230, 202, 148, 0.62);
        }
        .confirm-big-btn {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          padding: 10px 24px;
          border-radius: 999px;
          border: 1px solid rgba(255, 244, 214, 0.78);
          background: linear-gradient(135deg, #efe0be 0%, #d9bc82 55%, #c5a364 100%);
          color: var(--emerald-dark);
          font-size: 0.98rem;
          font-weight: 800;
          letter-spacing: 0.01em;
          cursor: pointer;
          box-shadow:
            inset 0 1px 0 rgba(255, 252, 242, 0.65),
            0 6px 18px rgba(198, 164, 103, 0.22);
          transition: transform 0.2s var(--ease-smooth), box-shadow 0.2s var(--ease-smooth), filter 0.2s var(--ease-smooth);
        }
        .confirm-big-btn:hover {
          transform: translateY(-1px);
          filter: brightness(1.03);
          box-shadow:
            inset 0 1px 0 rgba(255, 252, 242, 0.8),
            0 10px 22px rgba(230, 202, 148, 0.3);
        }

        .mode-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; background: rgba(0, 0, 0, 0.28); padding: 4px; border-radius: 999px; }
        .mode-tab { border: none; border-radius: 999px; padding: 7px 12px; font-size: 0.94rem; font-weight: 700; background: transparent; color: var(--bg-warm); cursor: pointer; transition: all 0.2s var(--ease-smooth); }
        .mode-tab.active { background: var(--gold-soft); color: var(--emerald-dark); }

        .form-stack { flex: 1; display: flex; flex-direction: column; gap: 10px; }
        .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .field { display: flex; flex-direction: column; gap: 4px; }
        .label { font-size: 0.93rem; font-weight: 700; color: var(--gold-soft); }
        .input-wrap { position: relative; display: flex; align-items: center; }
        .input-icon { position: absolute; left: 13px; color: var(--gold); pointer-events: none; }
        .input {
          width: 100%; padding: 10px 38px; border-radius: 999px;
          border: 1px solid rgba(230, 202, 148, 0.5); background: var(--bg-cream);
          color: var(--emerald-dark); font-size: 0.96rem; font-weight: 600; outline: none;
        }
        .eye-btn { position: absolute; right: 11px; border: none; background: transparent; color: var(--emerald); cursor: pointer; }

        .otp-box { padding: 10px 14px; border-radius: 22px; background: rgba(0, 0, 0, 0.25); border: 1px solid rgba(230, 202, 148, 0.35); display: flex; flex-direction: column; gap: 6px; }
        .otp-row { display: flex; gap: 6px; }
        .otp-btn { border: 1px solid rgba(230, 202, 148, 0.6); background: rgba(248, 245, 238, 0.12); color: var(--gold-soft); border-radius: 999px; padding: 7px 13px; font-size: 0.9rem; font-weight: 700; cursor: pointer; }

        .btn-gold {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          padding: 10px 18px; border-radius: 999px; border: none;
          background: linear-gradient(135deg, #f5e2b5, var(--gold-soft));
          color: var(--emerald-dark); font-size: 0.98rem; font-weight: 800; cursor: pointer;
          transition: transform 0.2s var(--ease-smooth);
        }
        .btn-gold:hover { transform: translateY(-1px); }
        .btn-ghost {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          padding: 7px 15px; border-radius: 999px; border: 1px solid rgba(230, 202, 148, 0.52);
          background: rgba(248, 245, 238, 0.04); color: var(--bg-cream); font-size: 0.94rem; font-weight: 700; cursor: pointer;
          transition: background 0.2s var(--ease-smooth);
        }
        .btn-ghost:hover { background: rgba(230, 202, 148, 0.16); }

        .msg { padding: 9px 15px; border-radius: 999px; font-size: 0.94rem; font-weight: 700; }
        .msg-err { background: #fee2e2; color: #7f1d1d; }
        .msg-ok { background: rgba(230, 202, 148, 0.22); color: #fff5dc; border: 1px solid rgba(230, 202, 148, 0.55); }

        .account-perk-box {
          margin-top: auto;
          padding: 12px 16px; border-radius: 22px;
          background: rgba(248, 245, 238, 0.07); border: 1px solid rgba(230, 202, 148, 0.32);
          display: flex; flex-direction: column; gap: 7px; font-size: 0.92rem; color: var(--bg-warm);
        }
        .account-perk-row { display: flex; justify-content: space-between; align-items: center; }

        .progress-track { display: flex; gap: 7px; }
        .progress-seg { flex: 1; height: 8px; border-radius: 999px; background: rgba(248, 245, 238, 0.16); cursor: pointer; transition: background 0.25s var(--ease-smooth); }
        .progress-seg.done { background: var(--gold-soft); }

        .quiz-body { flex: 1; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
        .quiz-body.next { animation: stepNext 0.26s var(--ease-smooth) both; }
        .quiz-body.back { animation: stepBack 0.26s var(--ease-smooth) both; }
        .quiz-top-group { display: flex; flex-direction: column; gap: 12px; }

        .toolbar-row {
          display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
          padding: 9px 14px; border-radius: 999px;
          background: rgba(0, 0, 0, 0.22); border: 1px solid rgba(230, 202, 148, 0.26);
        }

        .lux-dd { position: relative; }
        .lux-dd-trigger {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 7px 15px; border-radius: 999px;
          border: 1.2px solid rgba(230, 202, 148, 0.72);
          background: linear-gradient(135deg, #f8f3e6, #ead8b3);
          color: var(--emerald-dark); font-size: 0.94rem; font-weight: 800; cursor: pointer;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
          transition: transform 0.2s var(--ease-smooth), box-shadow 0.2s var(--ease-smooth);
        }
        .lux-dd-trigger:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(230, 202, 148, 0.32); }
        .lux-dd-icon { display: inline-flex; color: var(--emerald); }
        .lux-dd-chevron { transition: transform 0.22s var(--ease-smooth); }
        .lux-dd-trigger.is-open .lux-dd-chevron { transform: rotate(180deg); }
        .lux-dd-menu {
          position: absolute; top: calc(100% + 8px); left: 0; min-width: 185px; z-index: 80;
          padding: 6px; border-radius: 22px;
          background: linear-gradient(165deg, #1a3f36, #0f241f);
          border: 1.5px solid var(--gold-soft);
          box-shadow: 0 18px 36px rgba(0, 0, 0, 0.42);
          display: flex; flex-direction: column; gap: 3px;
          animation: menuPop 0.2s var(--ease-smooth);
        }
        .lux-dd-option {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 9px 14px; border-radius: 16px; border: none;
          background: transparent; color: var(--bg-cream);
          font-size: 0.94rem; font-weight: 700; text-align: left; cursor: pointer;
          transition: background 0.18s var(--ease-smooth), transform 0.18s var(--ease-smooth);
        }
        .lux-dd-option:hover { background: rgba(230, 202, 148, 0.18); transform: translateX(3px); }
        .lux-dd-option.is-active { background: var(--gold-soft); color: var(--emerald-dark); font-weight: 800; }
        .lux-dd-meta { font-size: 0.8rem; padding: 2px 7px; border-radius: 999px; background: rgba(16, 39, 33, 0.22); }

        .date-pill {
          padding: 7px 14px; border-radius: 999px;
          border: 1.2px solid rgba(230, 202, 148, 0.72);
          background: linear-gradient(135deg, #f8f3e6, #ead8b3);
          color: var(--emerald-dark); font-size: 0.93rem; font-weight: 800; cursor: pointer;
        }

        .pill-row { display: flex; gap: 7px; flex-wrap: wrap; }
        .pill-chip {
          padding: 6px 15px; border-radius: 999px; border: 1px solid rgba(230, 202, 148, 0.42);
          background: transparent; color: var(--bg-warm); font-size: 0.94rem; font-weight: 700; cursor: pointer;
          transition: all 0.2s var(--ease-smooth);
        }
        .pill-chip:hover { border-color: var(--gold-soft); transform: translateY(-1px); }
        .pill-chip.active { background: var(--gold-soft); color: var(--emerald-dark); border-color: var(--gold-soft); }

        .choice-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(225px, 1fr));
          gap: 10px;
          align-content: start;
        }
        .choice-card {
          position: relative; overflow: hidden;
          text-align: left; padding: 13px 16px; border-radius: 20px;
          border: 1.2px solid rgba(230, 202, 148, 0.36); background: rgba(248, 245, 238, 0.06);
          color: var(--bg-cream); cursor: pointer;
          display: flex; flex-direction: column; gap: 3px;
          transition: transform 0.22s var(--ease-smooth), background 0.22s var(--ease-smooth), box-shadow 0.22s var(--ease-smooth);
        }
        .choice-card:hover { transform: translateY(-2px); border-color: var(--gold-soft); box-shadow: 0 8px 18px rgba(0, 0, 0, 0.22); }
        .choice-card.selected { background: var(--bg-cream); color: var(--emerald-dark); border-color: var(--bg-cream); box-shadow: 0 6px 16px rgba(230, 202, 148, 0.24); }
        .choice-title { font-size: 1.04rem; font-weight: 800; }
        .choice-sub { font-size: 0.9rem; opacity: 0.85; }

        .slot-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)); gap: 8px; }
        .slot-btn {
          padding: 10px 8px; border-radius: 999px; border: 1px solid rgba(230, 202, 148, 0.44);
          background: rgba(248, 245, 238, 0.07); color: var(--bg-cream); font-size: 0.98rem; font-weight: 800; cursor: pointer;
          display: flex; flex-direction: column; align-items: center; gap: 1px;
          transition: transform 0.18s var(--ease-smooth), background 0.18s var(--ease-smooth);
        }
        .slot-btn:hover:not(:disabled) { transform: translateY(-2px); border-color: var(--gold-soft); }
        .slot-btn.active { background: var(--gold-soft); color: var(--emerald-dark); }
        .slot-btn:disabled { opacity: 0.32; text-decoration: line-through; cursor: not-allowed; }
        .slot-disc { font-size: 0.8rem; }

        .panel-bottom-strip {
          margin-top: auto;
          padding: 11px 16px;
          border-radius: 20px;
          background: rgba(0, 0, 0, 0.24);
          border: 1px solid rgba(230, 202, 148, 0.32);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .extras-backdrop {
          position: fixed; inset: 0; z-index: 200;
          background: rgba(10, 24, 20, 0.72); backdrop-filter: blur(6px);
          display: flex; align-items: center; justify-content: center; padding: 18px;
        }
        .extras-modal {
          width: 100%; max-width: 680px; max-height: 86vh; overflow-y: auto;
          border-radius: 32px; padding: 22px 24px;
          background: var(--bg-cream); color: var(--emerald-dark);
          border: 2px solid var(--gold-soft);
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
          display: flex; flex-direction: column; gap: 14px;
          animation: menuPop 0.22s var(--ease-smooth);
        }
        .modal-head { display: flex; justify-content: space-between; align-items: center; }
        .pill-btn {
          padding: 6px 13px; border-radius: 999px; border: 1px solid rgba(24, 58, 50, 0.3);
          background: transparent; color: var(--emerald-dark); font-size: 0.92rem; font-weight: 700; cursor: pointer;
        }
        .pill-btn.active { background: var(--emerald); color: var(--gold-soft); border-color: var(--emerald); }
        .pill-btn:disabled { opacity: 0.4; }
        .strip { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; border-radius: 999px; background: rgba(24, 58, 50, 0.08); font-size: 0.94rem; font-weight: 700; }
        .btn-danger { display: inline-flex; align-items: center; gap: 4px; padding: 4px 11px; border-radius: 999px; border: none; background: #fee2e2; color: #7f1d1d; font-size: 0.86rem; font-weight: 700; cursor: pointer; }

        .minimal-footer { background: var(--emerald-dark); color: var(--bg-warm); padding: 12px 3%; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 0.95rem; }
        .footer-links { display: flex; gap: 16px; }
        .footer-links a { color: var(--gold-soft); text-decoration: none; font-weight: 700; }

        @media (max-width: 1120px) {
          .atelier-pill-nav { display: none; }
          .atelier-pill-nav.open { display: block; position: absolute; top: 100%; left: 0; width: 100%; background: var(--emerald-dark); padding: 10px 4%; }
          .burger-btn { display: inline-block; }
          .main-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
          .two-col { grid-template-columns: 1fr; }
          .header-card, .sticky-confirm-bar, .toolbar-row { border-radius: 26px; }
        }
      `}</style>

      <header className="top-bar">
        <Link href="/" className="brand-mark">Ros<span>ē</span>a</Link>
        <nav className={`atelier-pill-nav ${menuOpen ? "open" : ""}`}>
          <ul>
            {navItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`atelier-pill-link ${item.tone}`} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="right-controls">
          <div className="lang-box" ref={langBoxRef}>
            <button type="button" className="lang-trigger" onClick={() => setLangOpen((p) => !p)}>
              {lang.toUpperCase()} ▾
            </button>
            {langOpen && (
              <div className="lang-menu">
                {LANG_OPTIONS.map((opt) => (
                  <button key={opt.code} type="button" className={`lang-option ${lang === opt.code ? "selected" : ""}`} onClick={() => changeLang(opt.code)}>
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Link href="/account" className="account-text-link">{t.account}</Link>
          <button type="button" className="burger-btn" onClick={() => setMenuOpen(!menuOpen)}>☰</button>
        </div>
      </header>

      <main className="rosea-stage">
        <div className="container">
          <section className="header-card">
            <h1 className="script-title">{t.calendarTitle}</h1>
            <div className="badge-row">
              <span className="info-pill">{t.pointsBadge}</span>
              <span className="info-pill">{t.bdayActive}</span>
              <span className="info-pill">{t.hoursBadge}</span>
            </div>
          </section>

          <div className="main-grid">
            <section className="panel">
              <div>
                <div className="panel-title">
                  {forgotMode ? t.resetTitle : currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : authMode === "login" ? t.loginTab : t.registerTab}
                </div>
                <div className="panel-desc">
                  {currentUser ? `${currentUser.bonusPoints} · ${currentUser.vipTier}` : t.gmailCodeHint}
                </div>
              </div>
              {isBirthday && <div className="msg msg-ok"><Sparkles size={15} /> {t.bdayActive}</div>}

              {!forgotMode && (
                <div className="mode-switch">
                  <button type="button" className={`mode-tab ${authMode === "login" ? "active" : ""}`} onClick={() => { setAuthMode("login"); setAuthMsg(null); }}>{t.loginTab}</button>
                  <button type="button" className={`mode-tab ${authMode === "register" ? "active" : ""}`} onClick={() => { setAuthMode("register"); setAuthMsg(null); setIsEmailVerified(false); }}>{t.registerTab}</button>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="form-stack">
                {!forgotMode && authMode === "register" && (
                  <>
                    <div className="two-col">
                      <div className="field">
                        <label className="label">{t.firstName}</label>
                        <div className="input-wrap"><User size={15} className="input-icon" /><input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
                      </div>
                      <div className="field">
                        <label className="label">{t.lastName}</label>
                        <div className="input-wrap"><User size={15} className="input-icon" /><input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
                      </div>
                    </div>
                    <div className="two-col">
                      <div className="field">
                        <label className="label">{t.phone}</label>
                        <div className="input-wrap"><Phone size={15} className="input-icon" /><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                      </div>
                      <div className="field">
                        <label className="label">{t.birthDate}</label>
                        <div className="input-wrap"><CalendarDays size={15} className="input-icon" /><input type="date" className="input" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} /></div>
                      </div>
                    </div>
                  </>
                )}

                <div className="field">
                  <label className="label">{t.email}</label>
                  <div className="input-wrap"><Mail size={15} className="input-icon" /><input type="email" className="input" value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setIsEmailVerified(false); setIsResetCodeVerified(false); }} placeholder="name@gmail.com" /></div>
                </div>

                {!forgotMode && authMode === "register" && (
                  <div className="otp-box">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="label">{t.gmailCodeLabel}</span>
                      <button type="button" className="otp-btn" disabled={sendingCode} onClick={handleSendGmailVerificationCode}>
                        {sendingCode ? "..." : sentVerificationCode ? t.resendBtn : t.sendBtn}
                      </button>
                    </div>
                    <div className="otp-row">
                      <input className="input" style={{ padding: "7px 12px" }} maxLength={6} value={enteredSixDigitCode} onChange={(e) => setEnteredSixDigitCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder={t.sixDigitsPlaceholder} />
                      <button type="button" className="otp-btn" onClick={handleVerifySixDigitCode}>{isEmailVerified ? t.verifiedOk : t.verifyBtn}</button>
                    </div>
                  </div>
                )}

                {forgotMode && (
                  <div className="otp-box">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="label">{t.resetCodeLabel}</span>
                      <button type="button" className="otp-btn" disabled={sendingResetCode} onClick={handleSendResetVerificationCode}>{resetSentCode ? t.resendBtn : t.sendBtn}</button>
                    </div>
                    <div className="otp-row">
                      <input className="input" style={{ padding: "7px 12px" }} maxLength={6} value={resetEnteredCode} onChange={(e) => setResetEnteredCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder={t.sixDigitsPlaceholder} />
                      <button type="button" className="otp-btn" onClick={handleVerifyResetCode}>{isResetCodeVerified ? t.verifiedOk : t.verifyBtn}</button>
                    </div>
                    {isResetCodeVerified && (
                      <>
                        <input type="password" className="input" style={{ padding: "7px 12px" }} value={newResetPassword} onChange={(e) => setNewResetPassword(e.target.value)} placeholder={t.newPasswordPlaceholder} />
                        <input type="password" className="input" style={{ padding: "7px 12px" }} value={confirmResetPassword} onChange={(e) => setConfirmResetPassword(e.target.value)} placeholder={t.repeatPasswordPlaceholder} />
                      </>
                    )}
                  </div>
                )}

                {!forgotMode && (
                  <div className="field">
                    <label className="label">{t.password}</label>
                    <div className="input-wrap">
                      <LockKeyhole size={15} className="input-icon" />
                      <input type={showPass ? "text" : "password"} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                      <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>{showPass ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    </div>
                  </div>
                )}

                {!forgotMode && authMode === "register" && (
                  <div className="field">
                    <label className="label">{t.confirmPassword}</label>
                    <div className="input-wrap">
                      <LockKeyhole size={15} className="input-icon" />
                      <input type={showConfirmPass ? "text" : "password"} className="input" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
                      <button type="button" className="eye-btn" onClick={() => setShowConfirmPass(!showConfirmPass)}>{showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    </div>
                  </div>
                )}

                {!forgotMode && authMode === "login" && (
                  <button type="button" onClick={() => { resetForgotState(); setForgotMode(true); }} style={{ alignSelf: "flex-end", background: "none", border: "none", color: "var(--gold-soft)", fontSize: "0.92rem", cursor: "pointer", textDecoration: "underline" }}>
                    {t.forgotBtn}
                  </button>
                )}

                {authMsg && <div className={`msg ${authMsg.type === "error" ? "msg-err" : "msg-ok"}`}>{authMsg.text}</div>}
                <button type="submit" className="btn-gold">{forgotMode ? t.btnReset : authMode === "login" ? t.btnLogin : t.btnRegister}</button>
                {forgotMode && <button type="button" onClick={() => { resetForgotState(); setForgotMode(false); }} style={{ background: "none", border: "none", color: "var(--bg-warm)", fontSize: "0.92rem", cursor: "pointer" }}>← {t.backLogin}</button>}

                <div className="account-perk-box">
                  <div className="account-perk-row"><span>{t.branchLabel}</span><strong style={{ color: "var(--gold-soft)" }}>{selectedBranch}</strong></div>
                  <div className="account-perk-row"><span>{t.bonusLabel}</span><strong style={{ color: "var(--gold-soft)" }}>{userBalance}</strong></div>
                  <div className="account-perk-row"><span>{t.bookingsLabel}</span><strong style={{ color: "var(--gold-soft)" }}>{savedBookings.length}</strong></div>
                </div>
              </form>
            </section>

            <section className="panel">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <span className="panel-title">{currentScreen.guestIndex + 1}{t.personSuffix} · {questionNumInPerson}/2</span>
                  <span className="panel-desc">{currentScreen.kind === "q1_service" ? t.stepService : t.stepSpecialistTime}</span>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {stepIndex > 0 && (
                    <button type="button" className="btn-ghost" onClick={() => goToStep(stepIndex - 1)}>
                      <ArrowLeft size={15} /> {t.prevBtn}
                    </button>
                  )}
                  <button type="button" className="btn-ghost" onClick={handleFullReset}>
                    <RotateCcw size={15} /> {t.restartBtn}
                  </button>
                </div>
              </div>

              <div className="progress-track">
                {screens.map((_, idx) => (
                  <div key={idx} className={`progress-seg ${idx <= stepIndex ? "done" : ""}`} onClick={() => goToStep(idx)} />
                ))}
              </div>

              <form onSubmit={handleConfirmBooking} className="form-stack">
                <div className="sticky-confirm-bar">
                  <div className="confirm-summary-group">
                    <strong className="confirm-price">{pricingSummary.finalPrice} AZN</strong>
                    <span className="confirm-meta-pill">
                      {selectedBranch} · {t.guestCountLabel(guestsCount)}
                    </span>
                  </div>
                  <div className="confirm-actions">
                    <button
                      type="button"
                      className="confirm-extras-btn"
                      onClick={() => setExtrasOpen(true)}
                    >
                      <SlidersHorizontal size={15} /> {t.extrasBtn}
                    </button>
                    <button type="submit" className="confirm-big-btn">
                      <CheckCircle2 size={17} strokeWidth={2.2} /> {t.confirmBookingBtn}
                    </button>
                  </div>
                </div>

                <div key={`${stepIndex}-${stageAnimKey}`} className={`quiz-body ${stepDir === "forward" ? "next" : "back"}`}>
                  <div className="quiz-top-group">
                    {currentScreen.kind === "q1_service" && (
                      <>
                        <div className="toolbar-row">
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                            <LuxuryDropdown
                              ariaLabel={t.branchLabel}
                              value={selectedBranch}
                              items={branchItems}
                              icon={<MapPin size={14} />}
                              onChange={handleSelectBranch}
                            />
                            <LuxuryDropdown
                              ariaLabel={t.guestCountLabel(guestsCount)}
                              value={guestsCount}
                              items={guestItems}
                              icon={<Users size={14} />}
                              onChange={handleSelectPeople}
                            />
                          </div>
                          <span className="panel-desc">
                            {hasPickedService ? `${activeGuest.service.name[lang]} · ${activeGuest.service.price} AZN` : t.serviceSelectHint}
                          </span>
                        </div>

                        <div className="pill-row">
                          {CATEGORIES.map((cat) => (
                            <button
                              key={cat.key}
                              type="button"
                              className={`pill-chip ${activeCategoryTab === cat.key ? "active" : ""}`}
                              onClick={() => {
                                setActiveCategoryTab(cat.key);
                                updatePersonField(currentScreen.guestIndex, { category: cat.key });
                              }}
                            >
                              {cat.label[lang]}
                            </button>
                          ))}
                        </div>

                        <div className="choice-grid">
                          {filteredServices.map((srv) => {
                            const isSel = hasPickedService && activeGuest.service.id === srv.id;
                            return (
                              <button
                                key={srv.id}
                                type="button"
                                className={`choice-card ${isSel ? "selected" : ""}`}
                                onClick={() => {
                                  setIsResetDraft(false);
                                  setHasPickedService(true);
                                  updatePersonField(currentScreen.guestIndex, { category: srv.category, serviceId: srv.id });
                                  goToStep(stepIndex + 1);
                                }}
                              >
                                <div className="choice-title">{srv.name[lang]}</div>
                                <div className="choice-sub">{srv.duration} {t.durationUnit} · {srv.price} AZN</div>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {currentScreen.kind === "q2_specialist_time" && (
                      <>
                        <div className="toolbar-row">
                          <span className="label">{t.specialistTitle}</span>
                          <button type="button" className="btn-gold" style={{ padding: "6px 14px", fontSize: "0.92rem" }} onClick={() => handlePickRandomSpecialist(currentScreen.guestIndex)}>
                            <Shuffle size={14} /> {t.randomSpecialist}
                          </button>
                        </div>

                        <div className="choice-grid">
                          {specialistsForGuest.map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              className={`choice-card ${activeGuest.specialist.id === sp.id ? "selected" : ""}`}
                              onClick={() => updatePersonField(currentScreen.guestIndex, { specialistId: sp.id, randomSpecialist: false })}
                            >
                              <div className="choice-title">{sp.name}</div>
                              <div className="choice-sub">★ {sp.rating.toFixed(1)} · {sp.experienceYears} {t.experienceUnit}</div>
                            </button>
                          ))}
                        </div>

                        <div className="toolbar-row">
                          <span className="label"><Clock size={15} style={{ display: "inline", marginRight: 5 }} /> {t.dateTimeTitle}</span>
                          <input
                            type="date"
                            min={todayIso}
                            className="date-pill"
                            value={activeGuest.guest.date}
                            onChange={(e) => updatePersonField(currentScreen.guestIndex, { date: e.target.value })}
                          />
                        </div>

                        <div className="slot-grid">
                          {activeGuest.slots.map((ts) => (
                            <button
                              key={ts.slot}
                              type="button"
                              disabled={ts.booked}
                              className={`slot-btn ${!ts.booked && activeGuest.activeSlot?.slot === ts.slot ? "active" : ""}`}
                              onClick={() => {
                                updatePersonField(currentScreen.guestIndex, { timeSlot: ts.slot });
                                if (!currentScreen.isFinal) goToStep(stepIndex + 1);
                              }}
                            >
                              <span>{ts.slot}</span>
                              <span className="slot-disc">
                                {ts.booked ? t.bookedLabel : ts.discountPct > 0 ? `-${ts.discountPct}%` : "0%"}
                              </span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    {bookingError && <div className="msg msg-err">{bookingError}</div>}
                    {bookingBanner && (
                      <div className="msg msg-ok">
                        <div>{bookingBanner}</div>
                        {emailNotifyStatus && <div style={{ fontSize: "0.88rem" }}>{emailNotifyStatus}</div>}
                      </div>
                    )}
                  </div>

                  <div className="panel-bottom-strip">
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: "0.94rem" }}>
                      <strong style={{ color: "var(--gold-soft)" }}>
                        {hasPickedService ? activeGuest.service.name[lang] : t.noServiceSelected}
                      </strong>
                      <span className="panel-desc">· {activeGuest.specialist.name}</span>
                      <span className="panel-desc">
                        · {activeGuest.guest.date} · {activeGuest.activeSlot?.slot || activeGuest.guest.timeSlot}
                      </span>
                      {pricingSummary.discounts.length > 0 && (
                        <span className="info-pill" style={{ padding: "3px 10px", fontSize: "0.84rem" }}>
                          {pricingSummary.discounts.join(" · ")}
                        </span>
                      )}
                    </div>

                    {currentScreen.kind === "q1_service" ? (
                      <button
                        type="button"
                        className="btn-gold"
                        style={{ padding: "8px 16px", fontSize: "0.92rem" }}
                        onClick={() => {
                          setIsResetDraft(false);
                          setHasPickedService(true);
                          goToStep(stepIndex + 1);
                        }}
                      >
                        {t.toSpecialistTime}
                      </button>
                    ) : (
                      <span className="panel-desc">
                        {t.servicesCountLabel(computedGuests.length)} · {pricingSummary.finalPrice} AZN
                      </span>
                    )}
                  </div>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

      {extrasOpen && (
        <div className="extras-backdrop" onClick={() => setExtrasOpen(false)}>
          <div className="extras-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <strong style={{ fontSize: "1.2rem" }}>{t.extrasTitle}</strong>
              <button type="button" className="pill-btn" onClick={() => setExtrasOpen(false)}><X size={16} /></button>
            </div>

            {!currentUser && (
              <div className="two-col">
                <input className="input" style={{ padding: "8px 14px" }} placeholder={t.firstName} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                <input className="input" style={{ padding: "8px 14px" }} placeholder={t.lastName} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                <input className="input" style={{ padding: "8px 14px" }} type="tel" placeholder={t.phone} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <input className="input" style={{ padding: "8px 14px" }} type="email" placeholder={t.email} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            )}

            <div className="pill-row">
              {REMINDER_CHANNEL_IDS.map((ch) => (
                <button key={ch} type="button" className={`pill-btn ${reminderChannel === ch ? "active" : ""}`} onClick={() => setReminderChannel(ch)}>
                  {t.channels[ch]}
                </button>
              ))}
            </div>

            {currentUser && (
              <div className="pill-row">
                <button type="button" className={`pill-btn ${selectedPointTier === 0 ? "active" : ""}`} onClick={() => setSelectedPointTier(0)}>{t.pointsFree}</button>
                {POINT_REDEMPTION_TIERS.map((tr) => (
                  <button key={tr.points} type="button" disabled={userBalance < tr.points} className={`pill-btn ${selectedPointTier === tr.points ? "active" : ""}`} onClick={() => setSelectedPointTier(tr.points)}>
                    {t.pointsTierLabel(tr.points, tr.aznOff)}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: "0.94rem", fontWeight: 700 }}>
              <GraduationCap size={16} />
              <span>{t.studentTitle}</span>
              <input key={studentInputKey} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleStudentFileChange} />
              {studentDiscountChecked && studentPhotoDataUrl && (
                <>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <input type="checkbox" checked={studentCardOwnerConfirmed} onChange={(e) => setStudentCardOwnerConfirmed(e.target.checked)} />
                    {t.cardOwnerConfirm}
                  </label>
                  <button type="button" className="btn-danger" onClick={handleCancelStudentCard}><XCircle size={14} /> {t.cancelBtn}</button>
                </>
              )}
            </div>

            {selectedCard && (
              <div className="strip">
                <span><CreditCard size={15} /> {selectedCard.title}</span>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    setCardClearedByUser(true);
                    setSelectedCard(null);
                  }}
                >
                  <Trash2 size={14} /> {t.removeBtn}
                </button>
              </div>
            )}

            {studentCardFeedback && (
              <div style={{ fontSize: "0.92rem", fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                {studentCardFeedback.ok ? <ShieldCheck size={15} /> : <AlertTriangle size={15} />}
                {studentCardFeedback.text}
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="minimal-footer">
        <div>{t.footer}</div>
        <div className="footer-links">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="https://wa.me/994504102201" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </footer>
    </div>
  );
}