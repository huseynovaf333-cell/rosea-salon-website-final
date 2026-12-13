"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from "next/font/google";
import {
  Camera,
  User,
  Mail,
  Phone,
  CalendarDays,
  Sparkles,
  Award,
  History,
  CheckCircle2,
  Save,
  Trash2,
  ArrowRight,
  Crown,
  Heart,
  GraduationCap,
  Star,
  AlertCircle,
  MapPin,
  Clock,
  Gift,
  CalendarClock,
  XCircle,
} from "lucide-react";
import {
  isSupabaseConfigured,
  fetchProfileByEmailFromSupabase,
  upsertProfileToSupabase,
  uploadPublicFile,
  fetchBookingsFromSupabase,
  upsertBookingToSupabase,
  deleteBookingFromSupabase,
  createNotificationInSupabase,
  createAdminLogInSupabase,
  type ProfileRow,
  type BookingRow,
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

const STORAGE_CURRENT_USER_KEY = "rosea_current_user";
const STORAGE_USERS_KEY = "rosea_users";
const STORAGE_BOOKINGS_KEY = "rosea_bookings";
const STORAGE_DISMISSED_SESSIONS_KEY = "rosea_dismissed_suggested_sessions";

const BIRTHDAY_DISCOUNT_PERCENT = 10;
const STUDENT_DISCOUNT_PERCENT = 5;

type Lang = "az" | "ru" | "en" | "tr";
type StudentCardReviewStatus =
  | "none"
  | "pending_admin"
  | "verified"
  | "rejected";
type BookingStatusType =
  | "Aktiv"
  | "Təsdiqləndi"
  | "Vaxt Dəyişdirildi"
  | "Ləğv Edildi";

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
  avatarUrl?: string;
  presetId?: string;
  bioNote?: string;
  studentDocName?: string;
  studentVerifiedPhoto?: string;
  studentCardStatus?: StudentCardReviewStatus;
  studentCardNote?: string;
}

interface SavedBooking {
  id: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  branch: string;
  guestsCount: number;
  guestsDetails: {
    guestNumber: number;
    category: string;
    serviceName: string;
    specialistName: string;
    date: string;
    timeSlot: string;
    price: number;
  }[];
  finalPrice: number;
  earnedPoints: number;
  discountsApplied: string[];
  studentDocName?: string;
  studentCardImage?: string;
  studentCardStatus?: StudentCardReviewStatus;
  studentCardNote?: string;
  status?: BookingStatusType;
  cancelReason?: string;
  reminder24hSent?: boolean;
  createdAt: string;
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

interface SlotRule {
  time: string;
  discountPercent: number;
}

const SLOT_RULES: SlotRule[] = [
  { time: "10:00", discountPercent: 5 },
  { time: "11:30", discountPercent: 3 },
  { time: "13:00", discountPercent: 0 },
  { time: "14:30", discountPercent: 0 },
  { time: "16:30", discountPercent: 0 },
  { time: "18:30", discountPercent: 0 },
  { time: "20:00", discountPercent: 0 },
];

const CANCEL_REASONS = [
  "İş və ya şəxsi planımda dəyişiklik oldu",
  "Seçdiyim gün və ya saat uyğun gəlmədi",
  "Səhhətimlə bağlı gələ bilməyəcəyəm",
  "Başqa filial və ya mütəxəssis seçmək istəyirəm",
  "Digər səbəb",
];

const POINT_TO_AZN_TIERS = [
  { points: 20, azn: 2 },
  { points: 35, azn: 4 },
  { points: 50, azn: 5 },
  { points: 75, azn: 8 },
];

const SUGGESTED_SESSIONS = [
  {
    id: "facial-glow",
    title: "Dərin Üz Baxımı & Parıltı",
    desc: "Sakit kabinetdə fərdi seans (Port Baku / Gənclik)",
    href: "/booking",
    actionLabel: "Seç",
  },
  {
    id: "evening-styling",
    title: "Axşam Parıltı & Styling Paketi",
    desc: "Rəfiqə ilə 2 nəfərlik qrup qeydiyyatı imkanı",
    href: "/services",
    actionLabel: "Bax",
  },
];

function getPointsAznSummary(points: number) {
  const safePoints = Math.max(0, Number(points) || 0);
  let activeTier: { points: number; azn: number } | null = null;
  for (const tier of POINT_TO_AZN_TIERS) {
    if (safePoints >= tier.points) {
      activeTier = tier;
    }
  }

  const nextTier =
    POINT_TO_AZN_TIERS.find((tier) => safePoints < tier.points) || null;

  const aznValue = activeTier
    ? activeTier.azn
    : Number(((safePoints / 20) * 2).toFixed(1));

  const pointsToNext = nextTier ? Math.max(0, nextTier.points - safePoints) : 0;

  return {
    safePoints,
    aznValue,
    activeTier,
    nextTier,
    pointsToNext,
  };
}

const FANCY_PROFILE_CHOICES = [
  {
    id: "imperial-crown",
    label: "İmperator Qızıl Tacı",
    glyph: "♛",
    aura: "linear-gradient(135deg, #fff5d6 0%, #e6ca94 45%, #b88a3d 100%)",
  },
  {
    id: "celestial-star",
    label: "Səmavi Parıltı",
    glyph: "✦",
    aura: "linear-gradient(135deg, #ffffff 0%, #f5dc9f 50%, #c6a467 100%)",
  },
  {
    id: "velvet-blossom",
    label: "Məxmər Gülüş",
    glyph: "❀",
    aura: "linear-gradient(135deg, #fff0c7 0%, #dfb874 55%, #8f6523 100%)",
  },
  {
    id: "royal-crescent",
    label: "Şahzadə Ulduzu",
    glyph: "✧",
    aura: "linear-gradient(135deg, #fff9e6 0%, #e9cb91 50%, #c6a467 100%)",
  },
];

const BG_FOUR_POINT_STARS: BgStarItem[] = [
  { id: "s1", top: "8%", left: "3%", size: 40, variant: "gold", delay: "0s", duration: "2.9s", rotate: 0 },
  { id: "s2", top: "18%", left: "14%", size: 26, variant: "emerald", delay: "0.5s", duration: "3.5s", rotate: 18 },
  { id: "s3", top: "32%", left: "3%", size: 30, variant: "champagne", delay: "1.1s", duration: "3.2s", rotate: -12 },
  { id: "s4", top: "48%", left: "6%", size: 44, variant: "emerald", delay: "0.3s", duration: "3.9s", rotate: 10 },
  { id: "s5", top: "66%", left: "3%", size: 28, variant: "gold", delay: "1.5s", duration: "3.1s", rotate: 24 },
  { id: "s6", top: "82%", left: "12%", size: 34, variant: "champagne", delay: "0.9s", duration: "3.6s", rotate: -8 },
  { id: "s7", top: "11%", left: "84%", size: 38, variant: "emerald", delay: "0.4s", duration: "3.3s", rotate: 14 },
  { id: "s8", top: "21%", left: "93%", size: 44, variant: "gold", delay: "1.0s", duration: "3.8s", rotate: -15 },
  { id: "s9", top: "36%", left: "89%", size: 28, variant: "champagne", delay: "0.7s", duration: "3.0s", rotate: 22 },
  { id: "s10", top: "53%", left: "94%", size: 40, variant: "gold", delay: "1.4s", duration: "4.0s", rotate: -6 },
  { id: "s11", top: "70%", left: "87%", size: 32, variant: "emerald", delay: "0.2s", duration: "3.2s", rotate: 16 },
  { id: "s12", top: "85%", left: "91%", size: 42, variant: "gold", delay: "1.3s", duration: "3.5s", rotate: -18 },
  { id: "s13", top: "26%", left: "50%", size: 24, variant: "champagne", delay: "0.6s", duration: "4.1s", rotate: 25 },
  { id: "s14", top: "14%", left: "55%", size: 22, variant: "gold", delay: "1.2s", duration: "3.3s", rotate: -10 },
  { id: "s15", top: "62%", left: "51%", size: 26, variant: "gold", delay: "0.8s", duration: "3.6s", rotate: 15 },
  { id: "s16", top: "79%", left: "48%", size: 24, variant: "champagne", delay: "1.1s", duration: "3.8s", rotate: -14 },
];

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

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
    pageTitle: string;
    pageSub: string;
    bdayActive: string;
    saveBtn: string;
    savedMsg: string;
    historyTitle: string;
    goBooking: string;
    footer: string;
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
    account: "Hesabım",
    pageTitle: "Şəxsi Hesab & Tarixçə",
    pageSub:
      "Bəzəkli profil seçin, şəxsi qeydlərinizi saxlayın və bütün seanslarınızı izləyin",
    bdayActive: `Bu gün sizin ad gününüzdür! ${BIRTHDAY_DISCOUNT_PERCENT}% Ad Günü Endirimi aktivdir.`,
    saveBtn: "Dəyişiklikləri Saxla",
    savedMsg: "✦ Profil və məlumatlarınız Supabase bazasında saxlanıldı!",
    historyTitle: "Rezervasiya Tarixçəsi",
    goBooking: "Yeni Rezervasiya",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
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
    account: "Кабинет",
    pageTitle: "Личный Кабинет и История",
    pageSub:
      "Выберите изысканный образ, сохраните заметки и следите за визитами",
    bdayActive: `Сегодня ваш день рождения! Скидка ${BIRTHDAY_DISCOUNT_PERCENT}% активна.`,
    saveBtn: "Сохранить изменения",
    savedMsg: "✦ Профиль и данные сохранены в базе Supabase!",
    historyTitle: "История записей",
    goBooking: "Новая запись",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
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
    account: "Account",
    pageTitle: "Personal Account & History",
    pageSub:
      "Select an ornate profile emblem, keep personal notes, and track every session",
    bdayActive: `Happy Birthday! ${BIRTHDAY_DISCOUNT_PERCENT}% Birthday Discount is active.`,
    saveBtn: "Save Changes",
    savedMsg: "✦ Your profile and details have been saved to Supabase!",
    historyTitle: "Booking History",
    goBooking: "Book Session",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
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
    account: "Hesabım",
    pageTitle: "Kişisel Hesap & Geçmiş",
    pageSub:
      "Gösterişli profil seçin, özel notlarınızı kaydedin ve randevularınızı izleyin",
    bdayActive: `Doğum gününüz kutlu olsun! %${BIRTHDAY_DISCOUNT_PERCENT} indirim aktif.`,
    saveBtn: "Değişiklikleri Kaydet",
    savedMsg: "✦ Profil ve bilgileriniz Supabase veritabanına kaydedildi!",
    historyTitle: "Randevu Geçmişi",
    goBooking: "Yeni Rezervasyon",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

function validateStudentCardFile(
  fileName: string,
  mimeType: string,
  fileSize: number,
  dataUrl: string
): { valid: boolean; message: string } {
  const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (!allowedMimes.includes(mimeType.toLowerCase())) {
    return {
      valid: false,
      message:
        "Yalnız JPG, PNG və ya WEBP formatında tələbə kartı şəkli qəbul olunur.",
    };
  }

  if (fileSize < 12 * 1024 || fileSize > 8 * 1024 * 1024) {
    return {
      valid: false,
      message:
        "Şəkil ölçüsü tələbə kartı sənədinə uyğun deyil (12 KB – 8 MB aralığında olmalıdır).",
    };
  }

  const lower = fileName.toLowerCase();
  const forbiddenWords = [
    "selfie",
    "avatar",
    "profile",
    "cat",
    "dog",
    "beach",
    "nature",
    "food",
    "burger",
    "car",
    "meme",
    "screenshot",
    "wallpaper",
    "flower",
  ];
  if (forbiddenWords.some((w) => lower.includes(w))) {
    return {
      valid: false,
      message:
        "Bu adi/təsadüfi şəkildir və tələbə kartı sayılmır. Yalnız tələbə kartının şəkli qəbul edilir.",
    };
  }

  const studentWords = [
    "telebe",
    "tələbə",
    "student",
    "kart",
    "card",
    "bilet",
    "uni",
    "universitet",
    "university",
    "college",
    "kollec",
    "akademiya",
    "academy",
    "id",
  ];
  const matchesKeyword = studentWords.some((k) => lower.includes(k));
  if (!matchesKeyword) {
    return {
      valid: false,
      message:
        "Fayl adı tələbə kartı kriteriyasına uyğun deyil. Fayl adında 'telebe/student/kart/bilet/universitet' ifadəsi olmalıdır.",
    };
  }

  if (!dataUrl.startsWith("data:image/")) {
    return {
      valid: false,
      message: "Şəkil məlumatı oxuna bilmədi.",
    };
  }

  return {
    valid: true,
    message:
      "✦ Tələbə kartı şəkli Storage-ə yükləndi və admin təsdiqinə göndərildi.",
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

function checkIsBirthday(birthDateStr: string): boolean {
  if (!birthDateStr) return false;
  const today = new Date();
  const [, month, day] = birthDateStr.split("-").map(Number);
  return today.getMonth() + 1 === month && today.getDate() === day;
}

function normalizeStudentStatus(raw?: string): StudentCardReviewStatus {
  if (raw === "pending_admin" || raw === "verified" || raw === "rejected") {
    return raw;
  }
  return "none";
}

function normalizeVipTier(raw?: string): "None" | "Silver" | "Gold" | "Platinum" {
  if (raw === "Silver" || raw === "Gold" || raw === "Platinum") return raw;
  return "None";
}

function profileRowToRoseaUser(
  row: ProfileRow,
  fallback?: Partial<RoseaUser>
): RoseaUser {
  return {
    id: row.id,
    firstName: row.first_name || fallback?.firstName || "Qonaq",
    lastName: row.last_name || fallback?.lastName || "",
    email: row.email,
    phone: row.phone || fallback?.phone || "",
    birthDate: row.birth_date || fallback?.birthDate || "",
    password: fallback?.password || "",
    bonusPoints: Number(row.bonus_points ?? fallback?.bonusPoints ?? 5),
    vipTier: normalizeVipTier(row.vip_tier || fallback?.vipTier),
    createdAt: fallback?.createdAt || new Date().toISOString(),
    avatarUrl: row.avatar_url ?? fallback?.avatarUrl ?? "",
    presetId: row.preset_id || fallback?.presetId || "imperial-crown",
    bioNote: row.bio_note ?? fallback?.bioNote ?? "",
    studentDocName: row.student_doc_name ?? fallback?.studentDocName ?? "",
    studentVerifiedPhoto:
      row.student_verified_photo ?? fallback?.studentVerifiedPhoto ?? "",
    studentCardStatus: normalizeStudentStatus(
      row.student_card_status || fallback?.studentCardStatus
    ),
    studentCardNote: row.student_card_note ?? fallback?.studentCardNote ?? "",
  };
}

function roseaUserToProfileRow(
  user: RoseaUser,
  existingRow?: ProfileRow | null
): ProfileRow {
  return {
    id: existingRow?.id || user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email.trim().toLowerCase(),
    phone: user.phone,
    birth_date: user.birthDate,
    bonus_points: user.bonusPoints,
    vip_tier: user.vipTier,
    avatar_url: user.avatarUrl || "",
    preset_id: user.presetId || "imperial-crown",
    bio_note: user.bioNote || "",
    student_doc_name: user.studentDocName || "",
    student_verified_photo: user.studentVerifiedPhoto || "",
    student_card_status: user.studentCardStatus || "none",
    student_card_note: user.studentCardNote || "",
  };
}

function bookingRowToSavedBooking(row: BookingRow): SavedBooking {
  const details = Array.isArray(row.guests_details) ? row.guests_details : [];
  return {
    id: row.id,
    customerName: row.customer_name || "",
    customerEmail: row.customer_email || "",
    customerPhone: row.customer_phone || "",
    branch: row.branch,
    guestsCount: Number(row.guests_count) || details.length || 1,
    guestsDetails: details as SavedBooking["guestsDetails"],
    finalPrice: Number(row.final_price) || 0,
    earnedPoints: Number(row.earned_points) || 0,
    discountsApplied: Array.isArray(row.discounts_applied)
      ? row.discounts_applied
      : [],
    studentDocName: row.student_doc_name || "",
    studentCardImage: row.student_card_image || "",
    studentCardStatus: normalizeStudentStatus(row.student_card_status),
    studentCardNote: row.student_card_note || "",
    status: (row.status as BookingStatusType) || "Aktiv",
    cancelReason: row.cancel_reason || "",
    reminder24hSent: Boolean(row.reminder_24h_sent),
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function savedBookingToBookingRow(bk: SavedBooking): BookingRow {
  return {
    id: bk.id,
    customer_name: bk.customerName || "",
    customer_email: bk.customerEmail || "",
    customer_phone: bk.customerPhone || "",
    branch: bk.branch,
    guests_count: bk.guestsCount,
    guests_details: bk.guestsDetails,
    final_price: bk.finalPrice,
    earned_points: bk.earnedPoints,
    discounts_applied: bk.discountsApplied || [],
    student_doc_name: bk.studentDocName || "",
    student_card_image: bk.studentCardImage || "",
    student_card_status: bk.studentCardStatus || "none",
    student_card_note: bk.studentCardNote || "",
    status: bk.status || "Aktiv",
    cancel_reason: bk.cancelReason || "",
    reminder_24h_sent: Boolean(bk.reminder24hSent),
    created_at: bk.createdAt,
  };
}

export default function AccountPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [user, setUser] = useState<RoseaUser>({
    id: "USR-GUEST",
    firstName: "Fidan",
    lastName: "Hüseynova",
    email: "guest@rosea.az",
    phone: "+994 50 000 00 00",
    birthDate: "",
    password: "",
    bonusPoints: 5,
    vipTier: "None",
    createdAt: new Date().toISOString(),
    avatarUrl: "",
    presetId: "imperial-crown",
    bioNote: "",
    studentDocName: "",
    studentVerifiedPhoto: "",
    studentCardStatus: "none",
    studentCardNote: "",
  });

  const [selectedPreset, setSelectedPreset] = useState<string>("imperial-crown");
  const [bookings, setBookings] = useState<SavedBooking[]>([]);
  const [dismissedSessionIds, setDismissedSessionIds] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState<string>("");
  const [studentError, setStudentError] = useState<string>("");
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>("");
  const [rescheduleSlot, setRescheduleSlot] = useState<string>("");

  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState<string>(CANCEL_REASONS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState<string>("");

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const langBoxRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
    if (savedLang && UI_TEXT[savedLang]) {
      setLang(savedLang);
    }

    const savedDismissedRaw = localStorage.getItem(STORAGE_DISMISSED_SESSIONS_KEY);
    if (savedDismissedRaw) {
      try {
        const parsedDismissed = JSON.parse(savedDismissedRaw);
        if (Array.isArray(parsedDismissed)) {
          setDismissedSessionIds(parsedDismissed);
        }
      } catch {
        // ignore
      }
    }

    const loadAllData = async () => {
      let activeEmail = "";
      let localUserFallback: Partial<RoseaUser> = {};

      const savedUserRaw = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
      if (savedUserRaw) {
        try {
          const parsed = JSON.parse(savedUserRaw) as RoseaUser;
          localUserFallback = parsed;
          activeEmail = parsed.email || "";
          setUser((prev) => ({ ...prev, ...parsed }));
          if (parsed.presetId) {
            setSelectedPreset(parsed.presetId);
          }
        } catch {
          // ignore
        }
      }

      if (isSupabaseConfigured) {
        if (activeEmail) {
          const remoteProfile = await fetchProfileByEmailFromSupabase(
            activeEmail
          );
          if (remoteProfile) {
            const hydratedUser = profileRowToRoseaUser(
              remoteProfile,
              localUserFallback
            );
            setUser(hydratedUser);
            setSelectedPreset(hydratedUser.presetId || "imperial-crown");
            localStorage.setItem(
              STORAGE_CURRENT_USER_KEY,
              JSON.stringify(hydratedUser)
            );
          }
        }

        const remoteBookings = await fetchBookingsFromSupabase();
        const mappedBookings = (remoteBookings ?? []).map(bookingRowToSavedBooking);
        setBookings(mappedBookings);
        localStorage.setItem(
          STORAGE_BOOKINGS_KEY,
          JSON.stringify(mappedBookings)
        );
      } else {
        const savedBookingsRaw = localStorage.getItem(STORAGE_BOOKINGS_KEY);
        if (savedBookingsRaw) {
          try {
            setBookings(JSON.parse(savedBookingsRaw) as SavedBooking[]);
          } catch {
            // ignore
          }
        }
      }
    };

    loadAllData();

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("rosea_owner_bridge");
      channelRef.current = bc;
      bc.onmessage = () => {
        loadAllData();
      };
    }

    const handleStorage = () => {
      loadAllData();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      channelRef.current?.close();
    };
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

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    localStorage.setItem("rosea_lang", newLang);
  };

  const t = UI_TEXT[lang];

  const isBirthday = useMemo(
    () => checkIsBirthday(user.birthDate),
    [user.birthDate]
  );

  const hasStudentCardPhoto = Boolean(
    user.studentVerifiedPhoto && user.studentCardStatus !== "rejected"
  );

  const pointsSummary = useMemo(
    () => getPointsAznSummary(user.bonusPoints),
    [user.bonusPoints]
  );

  const visibleSuggestedSessions = useMemo(
    () =>
      SUGGESTED_SESSIONS.filter((item) => !dismissedSessionIds.includes(item.id)),
    [dismissedSessionIds]
  );

  const handleDismissSuggestedSession = (sessionId: string) => {
    setDismissedSessionIds((prev) => {
      const next = prev.includes(sessionId) ? prev : [...prev, sessionId];
      localStorage.setItem(STORAGE_DISMISSED_SESSIONS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleRestoreSuggestedSessions = () => {
    setDismissedSessionIds([]);
    localStorage.removeItem(STORAGE_DISMISSED_SESSIONS_KEY);
  };

  const persistUserPermanently = async (nextUser: RoseaUser) => {
    setUser(nextUser);
    localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(nextUser));

    const rawUsers = localStorage.getItem(STORAGE_USERS_KEY);
    if (rawUsers) {
      try {
        const list: RoseaUser[] = JSON.parse(rawUsers);
        const exists = list.some(
          (item) =>
            (item.email &&
              nextUser.email &&
              item.email.toLowerCase() === nextUser.email.toLowerCase()) ||
            item.id === nextUser.id
        );
        const updatedList = exists
          ? list.map((item) =>
              (item.email &&
                nextUser.email &&
                item.email.toLowerCase() === nextUser.email.toLowerCase()) ||
              item.id === nextUser.id
                ? { ...item, ...nextUser }
                : item
            )
          : [nextUser, ...list];
        localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedList));
      } catch {
        // ignore
      }
    } else {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify([nextUser]));
    }

    if (isSupabaseConfigured && nextUser.email) {
      const existingRow = await fetchProfileByEmailFromSupabase(nextUser.email);
      await upsertProfileToSupabase(roseaUserToProfileRow(nextUser, existingRow));
    }

    channelRef.current?.postMessage({ type: "SYNC_USER", user: nextUser });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsBusy(true);
    try {
      let finalAvatarUrl = "";
      if (isSupabaseConfigured) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `profile/${Date.now()}-${safeName}`;
        const uploadedUrl = await uploadPublicFile("avatars", filePath, file);
        if (uploadedUrl) {
          finalAvatarUrl = uploadedUrl;
        }
      }

      if (!finalAvatarUrl) {
        finalAvatarUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve(typeof reader.result === "string" ? reader.result : "");
          reader.readAsDataURL(file);
        });
      }

      if (finalAvatarUrl) {
        const nextUser: RoseaUser = {
          ...user,
          avatarUrl: finalAvatarUrl,
        };
        await persistUserPermanently(nextUser);
        setSavedNotice("✦ Profil şəkli Supabase Storage-ə yükləndi!");
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleStudentCardUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === "string" ? reader.result : "");
        reader.readAsDataURL(file);
      });

      const check = validateStudentCardFile(
        file.name,
        file.type,
        file.size,
        dataUrl
      );

      if (!check.valid) {
        setStudentError(check.message);
        setSavedNotice("");
        const rejectedUser: RoseaUser = {
          ...user,
          studentDocName: file.name,
          studentVerifiedPhoto: "",
          studentCardStatus: "rejected",
          studentCardNote: check.message,
        };
        await persistUserPermanently(rejectedUser);
        return;
      }

      let storedCardUrl = dataUrl;

if (isSupabaseConfigured) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `student-card/${Date.now()}-${safeName}`;

  const uploadedCardUrl = await uploadPublicFile(
    "student-cards",
    filePath,
    file
  );

  if (!uploadedCardUrl) {
    throw new Error("Tələbə kartı Supabase Storage-ə yüklənmədi.");
  }

  storedCardUrl = uploadedCardUrl;
}

      setStudentError("");
      const verifiedCandidateUser: RoseaUser = {
        ...user,
        studentDocName: file.name,
        studentVerifiedPhoto: storedCardUrl,
        studentCardStatus: "pending_admin",
        studentCardNote: check.message,
      };
      await persistUserPermanently(verifiedCandidateUser);
      setSavedNotice(check.message);

      const nowLabel = new Date().toLocaleString("az-AZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      if (isSupabaseConfigured) {
        await createAdminLogInSupabase({
          id: `std-up-${Date.now()}`,
          type: "student_card_upload",
          title: `Tələbə kartı şəkli yükləndi: ${user.firstName} ${user.lastName}`,
          detail: `Fayl: ${file.name} · Admin təsdiqi gözləyir`,
          timestamp_label: nowLabel,
        });
        if (user.email) {
          await createNotificationInSupabase({
            id: `notif-std-${Date.now()}`,
            recipient_email: user.email,
            title: "Tələbə kartı göndərildi",
            message: `${file.name} faylı təhlükəsiz saxlanıldı və admin təsdiqinə göndərildi.`,
            channel: "app",
            status: "sent",
          });
        }
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    try {
      const nextUser: RoseaUser = {
        ...user,
        presetId: selectedPreset,
      };
      await persistUserPermanently(nextUser);
      setSavedNotice(t.savedMsg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const next = bookings.filter((b) => b.id !== bookingId);
    setBookings(next);
    localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(next));
    if (isSupabaseConfigured) {
      await deleteBookingFromSupabase(bookingId);
    }
    channelRef.current?.postMessage({ type: "SYNC_BOOKINGS", bookings: next });
  };

  const getOccupiedSlotsForBooking = (bk: SavedBooking, targetDate: string) => {
    const specName = bk.guestsDetails[0]?.specialistName || "";
    const occupied = new Set<string>();

    bookings.forEach((other) => {
      if (other.id === bk.id || other.status === "Ləğv Edildi") return;
      other.guestsDetails.forEach((gd) => {
        if (
          other.branch === bk.branch &&
          gd.specialistName === specName &&
          gd.date === targetDate
        ) {
          occupied.add(gd.timeSlot);
        }
      });
    });

    const seed = `${bk.branch}-${specName}-${targetDate}`
      .split("")
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    if (seed % 2 === 0) {
      occupied.add("18:30");
    }
    if (seed % 3 === 0) {
      occupied.add("14:30");
    }

    return occupied;
  };

  const startRescheduleBooking = (bk: SavedBooking) => {
    setCancellingBookingId(null);
    setEditingBookingId(bk.id);
    const first = bk.guestsDetails[0];
    const initialDate = first?.date || todayIso;
    const busySet = getOccupiedSlotsForBooking(bk, initialDate);
    const currentSlot = first?.timeSlot || "";
    const validSlot =
      currentSlot && !busySet.has(currentSlot)
        ? currentSlot
        : SLOT_RULES.find((s) => !busySet.has(s.time))?.time || "";
    setRescheduleDate(initialDate);
    setRescheduleSlot(validSlot);
  };

  const handleSaveReschedule = async (bk: SavedBooking) => {
    if (!rescheduleDate || !rescheduleSlot) return;
    const busySet = getOccupiedSlotsForBooking(bk, rescheduleDate);
    if (busySet.has(rescheduleSlot)) return;

    const rule = SLOT_RULES.find((s) => s.time === rescheduleSlot);
    const discountPct = rule?.discountPercent || 0;

    const updatedGuests = bk.guestsDetails.map((gd) => {
      const basePrice = Number(gd.price) || 0;
      const nextPrice =
        discountPct > 0
          ? Math.round(basePrice * (1 - discountPct / 100))
          : basePrice;
      return {
        ...gd,
        date: rescheduleDate,
        timeSlot: rescheduleSlot,
        price: nextPrice,
      };
    });

    const nextFinalPrice = updatedGuests.reduce(
      (sum, g) => sum + (Number(g.price) || 0),
      0
    );

    const updatedBooking: SavedBooking = {
      ...bk,
      status: "Vaxt Dəyişdirildi",
      finalPrice: nextFinalPrice,
      reminder24hSent: false,
      guestsDetails: updatedGuests,
    };

    const updated = bookings.map((item) =>
      item.id === bk.id ? updatedBooking : item
    );

    setBookings(updated);
    localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(updated));
    setEditingBookingId(null);
    setStudentError("");

    if (isSupabaseConfigured) {
      await upsertBookingToSupabase(savedBookingToBookingRow(updatedBooking));
      const nowLabel = new Date().toLocaleString("az-AZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      await createAdminLogInSupabase({
        id: `rsch-${Date.now()}`,
        type: "reschedule",
        title: `Rezervasiya günü/saatı dəyişdirildi (${
          bk.customerName || user.firstName
        })`,
        detail: `${
          updatedGuests[0]?.serviceName || "Seans"
        } · Yeni vaxt: ${rescheduleDate} ${rescheduleSlot}${
          discountPct > 0 ? ` (-${discountPct}% saat endirimi)` : ""
        } · ${nextFinalPrice} AZN`,
        timestamp_label: nowLabel,
      });
      const targetEmail = bk.customerEmail || user.email;
      if (targetEmail) {
        await createNotificationInSupabase({
          id: `notif-rsch-${Date.now()}`,
          recipient_email: targetEmail,
          title: "Rezervasiya vaxtı dəyişdirildi",
          message: `Yeni vaxt: ${rescheduleDate} saat ${rescheduleSlot} (${bk.branch}).`,
          channel: "email_and_app",
          status: "sent",
        });
      }
    }

    channelRef.current?.postMessage({ type: "SYNC_BOOKINGS", bookings: updated });

    setSavedNotice(
      `✦ Rezervasiyanız ${rescheduleDate} tarixində ${rescheduleSlot} saatına dəyişdirildi${
        discountPct > 0 ? ` (${discountPct}% boş saat endirimi ilə)` : ""
      }!`
    );
  };

  const startCancelBooking = (bk: SavedBooking) => {
    setEditingBookingId(null);
    setCancellingBookingId(bk.id);
    setCancelReason(CANCEL_REASONS[0]);
    setCancelCustomReason("");
  };

  const handleConfirmCancelBooking = async (bk: SavedBooking) => {
    const finalReason =
      cancelReason === "Digər səbəb" && cancelCustomReason.trim()
        ? `Digər səbəb: ${cancelCustomReason.trim()}`
        : cancelReason;

    const cancelledBooking: SavedBooking = {
      ...bk,
      status: "Ləğv Edildi",
      cancelReason: finalReason,
    };

    const updated = bookings.map((item) =>
      item.id === bk.id ? cancelledBooking : item
    );

    setBookings(updated);
    localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(updated));
    setCancellingBookingId(null);
    setStudentError("");

    const first = bk.guestsDetails[0];
    if (isSupabaseConfigured) {
      await upsertBookingToSupabase(savedBookingToBookingRow(cancelledBooking));
      const nowLabel = new Date().toLocaleString("az-AZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      await createAdminLogInSupabase({
        id: `cncl-${Date.now()}`,
        type: "cancel",
        title: `Rezervasiya ləğv edildi (${
          bk.customerName || user.firstName
        })`,
        detail: `${first?.serviceName || "Seans"} (${first?.date} ${
          first?.timeSlot
        }) · Səbəb: ${finalReason}`,
        timestamp_label: nowLabel,
      });
      const targetEmail = bk.customerEmail || user.email;
      if (targetEmail) {
        await createNotificationInSupabase({
          id: `notif-cncl-${Date.now()}`,
          recipient_email: targetEmail,
          title: "Rezervasiya ləğv edildi",
          message: `${first?.date || ""} ${
            first?.timeSlot || ""
          } rezervasiyası ləğv edildi. Səbəb: ${finalReason}`,
          channel: "email_and_app",
          status: "sent",
        });
      }
    }

    channelRef.current?.postMessage({ type: "SYNC_BOOKINGS", bookings: updated });

    setSavedNotice(`Rezervasiya ləğv edildi. Səbəb: «${finalReason}».`);
  };

  const activePresetObj =
    FANCY_PROFILE_CHOICES.find((p) => p.id === selectedPreset) ||
    FANCY_PROFILE_CHOICES[0];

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
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
    >
      <style jsx global>{`
        :root {
          --champagne-bg: #f9f7f2;
          --champagne-warm: #e6d8bc;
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
          border-bottom: 1.5px solid rgba(230, 202, 148, 0.6);
          padding: 13px 3%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.32);
        }

        .brand-mark {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.4rem;
          color: var(--champagne-bg);
          text-decoration: none;
          line-height: 1;
          white-space: nowrap;
          text-shadow: 0 0 16px rgba(230, 202, 148, 0.45);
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
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.08rem;
          font-weight: 700;
          padding: 6px 13px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.06);
          border: 1px solid rgba(230, 202, 148, 0.35);
          transition: all 0.3s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px) scale(1.03);
          background: rgba(230, 202, 148, 0.22);
          border-color: #fff2d4;
          box-shadow: 0 6px 18px rgba(230, 202, 148, 0.3);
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
          border: 1px solid rgba(230, 202, 148, 0.5);
          border-radius: 999px;
          color: var(--gold-soft);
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
          border: 1px solid rgba(230, 202, 148, 0.5);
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
          background: rgba(198, 164, 103, 0.28);
          color: #fff2d4;
          font-weight: 700;
        }

        .account-text-link {
          text-decoration: none;
          font-size: 0.84rem;
          font-weight: 700;
          color: var(--emerald);
          background: linear-gradient(135deg, #fff3d6, var(--gold-soft));
          padding: 6px 15px;
          border-radius: 999px;
          white-space: nowrap;
          box-shadow: 0 0 14px rgba(230, 202, 148, 0.45);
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

        .rosea-account-stage {
          position: relative;
          padding: 98px 3% 36px;
          overflow: hidden;
          background-color: #cfa963;
          background-image:
            radial-gradient(circle at 12% 16%, rgba(255, 247, 218, 0.82), transparent 44%),
            radial-gradient(circle at 88% 18%, rgba(24, 58, 50, 0.38), transparent 48%),
            radial-gradient(circle at 50% 85%, rgba(24, 58, 50, 0.42), transparent 55%),
            repeating-linear-gradient(
              45deg,
              rgba(255, 249, 230, 0.19) 0px,
              rgba(255, 249, 230, 0.19) 1px,
              transparent 1px,
              transparent 24px
            ),
            repeating-linear-gradient(
              -45deg,
              rgba(130, 93, 35, 0.14) 0px,
              rgba(130, 93, 35, 0.14) 1px,
              transparent 1px,
              transparent 24px
            ),
            linear-gradient(145deg, #efd08d 0%, #cfa963 48%, #224439 100%);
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
          animation: fourPointTwinkle var(--star-dur, 3.2s) ease-in-out var(--star-delay, 0s) infinite;
        }

        .bg-four-point-star.is-gold svg {
          filter: drop-shadow(0 0 14px rgba(255, 224, 150, 1))
            drop-shadow(0 0 26px rgba(198, 164, 103, 0.9));
        }

        .bg-four-point-star.is-emerald svg {
          filter: drop-shadow(0 0 11px rgba(24, 58, 50, 0.75))
            drop-shadow(0 0 20px rgba(230, 202, 148, 0.65));
        }

        .bg-four-point-star.is-champagne svg {
          filter: drop-shadow(0 0 14px rgba(255, 250, 230, 1))
            drop-shadow(0 0 24px rgba(230, 202, 148, 0.9));
        }

        @keyframes fourPointTwinkle {
          0%, 100% {
            opacity: 0.48;
            transform: scale(0.82) rotate(var(--star-rot, 0deg));
          }
          50% {
            opacity: 1;
            transform: scale(1.36) rotate(calc(var(--star-rot, 0deg) + 28deg));
          }
        }

        .account-container {
          position: relative;
          z-index: 1;
          max-width: 1420px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .fancy-script-banner {
          position: relative;
          overflow: hidden;
          border-radius: 26px;
          padding: 16px 26px;
          background: linear-gradient(
            135deg,
            rgba(30, 70, 60, 0.98) 0%,
            rgba(17, 42, 36, 0.99) 100%
          );
          border: 1.5px solid #fff2d2;
          box-shadow:
            0 24px 54px rgba(80, 54, 14, 0.45),
            0 0 36px rgba(230, 202, 148, 0.34),
            inset 0 0 36px rgba(230, 202, 148, 0.22);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          animation: riseIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .fancy-script-banner::after {
          content: "";
          position: absolute;
          top: -65%;
          left: -120%;
          width: 55%;
          height: 230%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 245, 214, 0.38),
            transparent
          );
          transform: rotate(22deg);
          animation: shimmerSweep 3.8s ease-in-out infinite;
          pointer-events: none;
        }

        .ornate-calligraphy-heading {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.4rem, 4.2vw, 3.65rem);
          font-weight: 400;
          line-height: 1.08;
          padding: 2px 14px 8px;
          background: linear-gradient(
            115deg,
            #fffdf7 0%,
            #f8e2a8 26%,
            #c6a467 52%,
            #fff9e8 78%,
            #e6ca94 100%
          );
          background-size: 230% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 4px 18px rgba(230, 202, 148, 0.65));
          animation: goldShimmerWave 4s ease-in-out infinite;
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
            #e6ca94 20%,
            #fff8e6 50%,
            #c6a467 80%,
            transparent
          );
        }

        .calligraphy-sub-script {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.08rem;
          font-weight: 700;
          color: var(--gold-soft);
          margin-top: 2px;
        }

        .calligraphy-star {
          -webkit-text-fill-color: #fff2d2;
          color: #fff2d2;
          font-family: var(--font-cormorant), serif;
          font-size: 0.5em;
          animation: starSpinPulse 2.4s ease-in-out infinite;
        }

        @keyframes goldShimmerWave {
          0%, 100% { background-position: 0% center; }
          50% { background-position: 100% center; }
        }

        @keyframes shimmerSweep {
          0%, 55% { left: -120%; }
          100% { left: 170%; }
        }

        @keyframes starSpinPulse {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.85; }
          50% { transform: scale(1.35) rotate(35deg); opacity: 1; }
        }

        .account-grid {
          display: grid;
          grid-template-columns: 455px 1fr;
          gap: 18px;
          align-items: stretch;
        }

        .luxury-panel {
          position: relative;
          overflow: hidden;
          border-radius: 24px;
          padding: 16px 20px;
          background: linear-gradient(155deg, var(--emerald) 0%, var(--emerald-dark) 100%);
          color: var(--champagne-bg);
          border: 1.5px solid #ffe8b0;
          box-shadow:
            0 22px 48px rgba(80, 54, 14, 0.44),
            0 0 28px rgba(230, 202, 148, 0.24),
            inset 0 0 24px rgba(230, 202, 148, 0.16);
          animation: riseIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .luxury-panel.history-equal-panel {
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 10px;
        }

        .luxury-panel::before {
          content: "";
          position: absolute;
          inset: 5px;
          border-radius: 19px;
          border: 1px solid rgba(230, 202, 148, 0.26);
          pointer-events: none;
        }

        .fancy-section-title {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.05rem;
          font-weight: 400;
          color: var(--gold-soft);
          line-height: 1.05;
          text-shadow: 0 3px 16px rgba(230, 202, 148, 0.5);
        }

        .avatar-showcase {
          margin-top: 8px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 9px 12px;
          border-radius: 16px;
          background: linear-gradient(135deg, rgba(230, 202, 148, 0.14), rgba(10, 26, 22, 0.58));
          border: 1.5px solid rgba(230, 202, 148, 0.52);
        }

        .avatar-circle {
          width: 68px;
          height: 68px;
          border-radius: 999px;
          border: 2.5px solid #fff5d6;
          color: var(--emerald-dark);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.2rem;
          overflow: hidden;
          flex-shrink: 0;
          animation: avatarPulseHalo 2.8s ease-in-out infinite;
        }

        .avatar-circle img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        @keyframes avatarPulseHalo {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 18px rgba(230, 202, 148, 0.55), 0 0 0 0 rgba(255, 242, 210, 0.45);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 0 32px rgba(255, 243, 210, 0.95), 0 0 0 7px rgba(230, 202, 148, 0.12);
          }
        }

        .preset-grid-fancy {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 5px;
          margin-top: 6px;
        }

        .preset-pill {
          border: 1px solid rgba(230, 202, 148, 0.52);
          background: rgba(249, 247, 242, 0.08);
          color: var(--champagne-bg);
          border-radius: 999px;
          padding: 4px 10px;
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
          text-align: center;
          text-decoration: none;
          white-space: nowrap;
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .preset-pill.active,
        .preset-pill:hover {
          transform: translateY(-1px) scale(1.02);
          background: linear-gradient(135deg, #fff5d6, var(--gold-soft));
          color: var(--emerald-dark);
          border-color: #ffffff;
          box-shadow: 0 4px 14px rgba(230, 202, 148, 0.45);
        }

        .form-stack {
          margin-top: 9px;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .two-col-inputs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
        }

        .field-group {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .field-label {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 0.98rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          color: var(--gold-soft);
        }

        .input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-icon {
          position: absolute;
          left: 11px;
          color: var(--gold);
          pointer-events: none;
        }

        .rosea-input {
          width: 100%;
          padding: 6px 11px 6px 34px;
          border-radius: 11px;
          border: 1.5px solid rgba(230, 202, 148, 0.62);
          background: var(--champagne-bg);
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 0.82rem;
          font-weight: 600;
          outline: none;
          transition: all 0.24s ease;
        }

        .rosea-input:focus {
          border-color: #fff4d8;
          box-shadow: 0 0 0 4px rgba(230, 202, 148, 0.45);
          background: #ffffff;
        }

        .gold-submit-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 8px 18px;
          border-radius: 999px;
          border: 1.5px solid #fff5d6;
          background: linear-gradient(135deg, #fff4d6 0%, var(--gold-soft) 50%, var(--gold) 100%);
          color: var(--emerald-dark);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3), 0 0 20px rgba(230, 202, 148, 0.45);
          transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .gold-submit-btn:hover {
          transform: translateY(-2px) scale(1.02);
          box-shadow: 0 14px 28px rgba(0, 0, 0, 0.36), 0 0 26px rgba(255, 240, 199, 0.85);
        }

        .stats-strip {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }

        .stat-box {
          padding: 9px 12px;
          border-radius: 15px;
          background: linear-gradient(135deg, #fffdf7, var(--sand-gold));
          color: var(--emerald-dark);
          border: 1.5px solid #fff2d2;
          text-align: center;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.22);
        }

        .stat-num {
          font-family: var(--font-great-vibes), cursive;
          font-size: 1.85rem;
          line-height: 1;
          color: var(--emerald-dark);
        }

        .stat-cap {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-weight: 700;
          font-size: 0.94rem;
          margin-top: 2px;
        }

        .points-conversion-banner {
          padding: 10px 14px;
          border-radius: 15px;
          background: linear-gradient(135deg, #fffdf7 0%, var(--champagne-warm) 100%);
          color: var(--emerald-dark);
          border: 1.5px solid #fff2d2;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .points-conversion-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }

        .points-conversion-pills {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
        }

        .points-tier-item {
          padding: 5px 8px;
          border-radius: 10px;
          font-size: 0.74rem;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          background: rgba(24, 58, 50, 0.08);
          border: 1px solid rgba(24, 58, 50, 0.22);
          color: var(--emerald-dark);
        }

        .points-tier-item.active-tier {
          background: var(--emerald);
          color: #fff4d6;
          border-color: var(--gold);
        }

        .history-card {
          padding: 12px 14px;
          border-radius: 15px;
          background: linear-gradient(135deg, rgba(249, 247, 242, 0.11), rgba(230, 202, 148, 0.06));
          border: 1.5px solid rgba(230, 202, 148, 0.52);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .booking-status-chip {
          padding: 2px 9px;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 800;
          border: 1px solid rgba(230, 202, 148, 0.55);
          background: rgba(230, 202, 148, 0.18);
          color: #fff3d6;
        }

        .booking-status-chip.cancelled {
          background: rgba(239, 68, 68, 0.22);
          border-color: rgba(252, 165, 165, 0.7);
          color: #fecaca;
        }

        .booking-action-row {
          margin-top: 4px;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .reschedule-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid #fff3d6;
          background: linear-gradient(135deg, #fff2d2, var(--gold-soft));
          color: var(--emerald-dark);
          font-size: 0.74rem;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .reschedule-btn:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .reschedule-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .cancel-booking-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid rgba(252, 165, 165, 0.7);
          background: rgba(153, 27, 27, 0.35);
          color: #fecaca;
          font-size: 0.74rem;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .cancel-booking-btn:hover {
          background: rgba(153, 27, 27, 0.55);
          color: #ffffff;
        }

        .inline-manage-box {
          margin-top: 6px;
          padding: 12px;
          border-radius: 14px;
          background: rgba(10, 26, 22, 0.72);
          border: 1px solid rgba(230, 202, 148, 0.55);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .reschedule-slots-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(108px, 1fr));
          gap: 7px;
        }

        .slot-card-btn {
          padding: 7px 8px;
          border-radius: 11px;
          border: 1px solid rgba(230, 202, 148, 0.52);
          background: rgba(249, 247, 242, 0.08);
          color: var(--champagne-bg);
          font-size: 0.76rem;
          font-weight: 800;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          transition: all 0.18s ease;
        }

        .slot-card-btn.selected {
          background: linear-gradient(135deg, #fff3d6, var(--gold-soft));
          color: var(--emerald-dark);
          border-color: #ffffff;
        }

        .slot-card-btn.busy {
          opacity: 0.55;
          background: rgba(153, 27, 27, 0.24);
          border-color: rgba(252, 165, 165, 0.45);
          color: #fecaca;
          cursor: not-allowed;
        }

        .cancel-reason-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .cancel-reason-option {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 10px;
          border-radius: 10px;
          background: rgba(249, 247, 242, 0.06);
          border: 1px solid rgba(230, 202, 148, 0.32);
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--champagne-bg);
          cursor: pointer;
        }

        .cancel-reason-option.active {
          background: rgba(230, 202, 148, 0.2);
          border-color: #fff3d6;
        }

        .spotlight-ribbon {
          padding: 11px 15px;
          border-radius: 16px;
          background: linear-gradient(135deg, #fffdf7, var(--champagne-warm));
          color: var(--emerald-dark);
          border: 1.5px solid #fff2d2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        .history-rich-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 9px;
        }

        .rich-mini-card {
          padding: 10px 12px;
          border-radius: 14px;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.42);
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .rich-mini-head {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.02rem;
          font-weight: 700;
          color: var(--gold-soft);
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .rich-mini-body {
          font-size: 0.77rem;
          color: var(--champagne-bg);
          line-height: 1.35;
        }

        .suggested-sessions-box {
          padding: 10px 13px;
          border-radius: 15px;
          background: rgba(10, 26, 22, 0.45);
          border: 1px solid rgba(230, 202, 148, 0.4);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .suggested-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 0.78rem;
          color: var(--champagne-bg);
          padding: 5px 8px;
          border-radius: 10px;
          background: rgba(249, 247, 242, 0.05);
        }

        .dismiss-session-btn {
          width: 24px;
          height: 24px;
          border-radius: 999px;
          border: 1px solid rgba(252, 165, 165, 0.65);
          background: rgba(239, 68, 68, 0.16);
          color: #fecaca;
          font-size: 0.78rem;
          font-weight: 800;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
          transition: all 0.2s ease;
        }

        .dismiss-session-btn:hover {
          background: rgba(239, 68, 68, 0.34);
          color: #ffffff;
          transform: scale(1.06);
        }

        .restore-sessions-btn {
          background: transparent;
          border: 1px solid rgba(230, 202, 148, 0.45);
          color: var(--gold-soft);
          border-radius: 999px;
          padding: 2px 9px;
          font-size: 0.7rem;
          font-weight: 700;
          cursor: pointer;
        }

        .restore-sessions-btn:hover {
          background: rgba(230, 202, 148, 0.16);
          color: #fff4d6;
        }

        .msg-success {
          padding: 8px 12px;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 700;
          background: rgba(230, 202, 148, 0.25);
          color: #fff5dc;
          border: 1px solid var(--gold-soft);
        }

        .msg-error {
          padding: 8px 11px;
          border-radius: 11px;
          font-size: 0.78rem;
          font-weight: 700;
          background: rgba(239, 68, 68, 0.22);
          color: #fecaca;
          border: 1px solid rgba(252, 165, 165, 0.65);
        }

        .minimal-footer {
          position: relative;
          z-index: 1;
          background: var(--emerald-dark);
          color: var(--sand-gold);
          padding: 16px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 0.85rem;
          border-top: 1.5px solid rgba(230, 202, 148, 0.6);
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
          .account-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 820px) {
          .history-rich-grid,
          .points-conversion-pills {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (max-width: 680px) {
          .two-col-inputs,
          .stats-strip,
          .preset-grid-fancy,
          .points-conversion-pills {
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
                    className={`lang-option ${
                      lang === opt.code ? "selected" : ""
                    }`}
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

      <main className="rosea-account-stage">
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

        <div className="account-container">
          <section className="fancy-script-banner">
            <div>
              <h1 className="ornate-calligraphy-heading">
                <span className="calligraphy-star">✦</span>
                <span>{t.pageTitle}</span>
                <span className="calligraphy-star">✧</span>
              </h1>
              <p className="calligraphy-sub-script">{t.pageSub}</p>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                alignItems: "center",
              }}
            >
              <span
                className="gold-submit-btn"
                style={{
                  padding: "7px 15px",
                  fontSize: "0.78rem",
                  cursor: "default",
                }}
              >
                <Award size={14} /> Balans: {pointsSummary.safePoints} Xal ={" "}
                {pointsSummary.aznValue} AZN
              </span>
              <Link
                href="/booking"
                className="gold-submit-btn"
                style={{ padding: "8px 16px", fontSize: "0.8rem" }}
              >
                {t.goBooking} <ArrowRight size={14} />
              </Link>
            </div>
          </section>

          {isBirthday && (
            <div
              className="msg-success"
              style={{ display: "flex", alignItems: "center", gap: 8 }}
            >
              <Sparkles size={16} />
              <span>{t.bdayActive}</span>
            </div>
          )}

          <div className="account-grid">
            <section className="luxury-panel">
              <div className="fancy-section-title">
                ✦ {user.firstName || "Qonaq"} {user.lastName || ""} ✧
              </div>

              <div className="avatar-showcase">
                <div
                  className="avatar-circle"
                  style={{
                    background: user.avatarUrl
                      ? "#112a24"
                      : activePresetObj.aura,
                  }}
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="Profil şəkli" />
                  ) : (
                    <span>{activePresetObj.glyph}</span>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <label
                    className="gold-submit-btn"
                    style={{ padding: "5px 12px", fontSize: "0.74rem" }}
                  >
                    <Camera size={12} />{" "}
                    {isBusy ? "Yüklənir..." : "Profil Şəkli Yüklə"}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isBusy}
                      onChange={handlePhotoUpload}
                      style={{ display: "none" }}
                    />
                  </label>

                  <div className="preset-grid-fancy">
                    {FANCY_PROFILE_CHOICES.map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        className={`preset-pill ${
                          !user.avatarUrl && selectedPreset === pr.id
                            ? "active"
                            : ""
                        }`}
                        onClick={() => {
                          setUser((prev) => ({
                            ...prev,
                            avatarUrl: "",
                            presetId: pr.id,
                          }));
                          setSelectedPreset(pr.id);
                        }}
                      >
                        {pr.glyph} {pr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="form-stack">
                <div className="two-col-inputs">
                  <div className="field-group">
                    <label className="field-label">Ad</label>
                    <div className="input-wrap">
                      <User size={14} className="input-icon" />
                      <input
                        type="text"
                        className="rosea-input"
                        value={user.firstName}
                        onChange={(e) =>
                          setUser({ ...user, firstName: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Soyad</label>
                    <div className="input-wrap">
                      <User size={14} className="input-icon" />
                      <input
                        type="text"
                        className="rosea-input"
                        value={user.lastName}
                        onChange={(e) =>
                          setUser({ ...user, lastName: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">E-poçt</label>
                  <div className="input-wrap">
                    <Mail size={14} className="input-icon" />
                    <input
                      type="email"
                      className="rosea-input"
                      value={user.email}
                      onChange={(e) =>
                        setUser({ ...user, email: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="two-col-inputs">
                  <div className="field-group">
                    <label className="field-label">Telefon</label>
                    <div className="input-wrap">
                      <Phone size={14} className="input-icon" />
                      <input
                        type="tel"
                        className="rosea-input"
                        value={user.phone}
                        onChange={(e) =>
                          setUser({ ...user, phone: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Doğum tarixi</label>
                    <div className="input-wrap">
                      <CalendarDays size={14} className="input-icon" />
                      <input
                        type="date"
                        className="rosea-input"
                        value={user.birthDate}
                        onChange={(e) =>
                          setUser({ ...user, birthDate: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">Fərdi Qeyd &amp; İstək</label>
                  <div className="input-wrap">
                    <Heart size={14} className="input-icon" />
                    <input
                      type="text"
                      className="rosea-input"
                      value={user.bioNote || ""}
                      onChange={(e) =>
                        setUser({ ...user, bioNote: e.target.value })
                      }
                      placeholder="Sakit kabinet, sevdiyiniz ətir və ya qeyd..."
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: "8px 11px",
                    borderRadius: 12,
                    border: "1px dashed rgba(230, 202, 148, 0.55)",
                    background: "rgba(10, 26, 22, 0.38)",
                  }}
                >
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: "var(--font-cormorant), serif",
                      fontStyle: "italic",
                      fontSize: "0.96rem",
                      fontWeight: 700,
                      color: "var(--gold-soft)",
                      cursor: "pointer",
                    }}
                  >
                    <GraduationCap size={14} />
                    <span>Tələbə kartı şəkli (100% tələbə kartı)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      disabled={isBusy}
                      onChange={handleStudentCardUpload}
                      style={{ display: "none" }}
                    />
                  </label>

                  {studentError && (
                    <div
                      className="msg-error"
                      style={{
                        marginTop: 6,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <AlertCircle size={14} />
                      <span>{studentError}</span>
                    </div>
                  )}

                  {hasStudentCardPhoto && !studentError && (
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: "0.75rem",
                        color: "#fff3d6",
                        fontWeight: 700,
                      }}
                    >
                      ✦ Tələbə kartı şəkli yoxlandı:{" "}
                      {user.studentDocName || "Tələbə kartı"} (
                      {user.studentCardStatus === "verified"
                        ? "Təsdiqləndi"
                        : "Admin təsdiqi gözləyir"}
                      )
                    </div>
                  )}
                </div>

                {savedNotice && !studentError && (
                  <div
                    className="msg-success"
                    style={{ display: "flex", alignItems: "center", gap: 7 }}
                  >
                    <CheckCircle2 size={15} />
                    <span>{savedNotice}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="gold-submit-btn"
                  disabled={isBusy}
                >
                  <Save size={14} /> {isBusy ? "Saxlanılır..." : t.saveBtn}
                </button>
              </form>
            </section>

            <section className="luxury-panel history-equal-panel">
              <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div className="fancy-section-title">
                    <History
                      size={19}
                      style={{ display: "inline", marginRight: 7 }}
                    />
                    {t.historyTitle}
                  </div>
                  <span
                    style={{
                      fontFamily: "var(--font-cormorant), serif",
                      fontStyle: "italic",
                      fontSize: "1.05rem",
                      fontWeight: 700,
                      color: "var(--gold-soft)",
                    }}
                  >
                    <Crown
                      size={14}
                      style={{ display: "inline", marginRight: 5 }}
                    />
                    Üzv: {user.vipTier}
                  </span>
                </div>

                <div className="stats-strip">
                  <div className="stat-box">
                    <div className="stat-num">{bookings.length}</div>
                    <div className="stat-cap">Seans Tarixçəsi</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-num">
                      {pointsSummary.safePoints} Xal ({pointsSummary.aznValue}{" "}
                      AZN)
                    </div>
                    <div className="stat-cap">Xal &amp; Manat Qarşılığı</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-num">
                      {isBirthday
                        ? `${BIRTHDAY_DISCOUNT_PERCENT}%`
                        : hasStudentCardPhoto
                        ? `${STUDENT_DISCOUNT_PERCENT}%`
                        : "✦"}
                    </div>
                    <div className="stat-cap">
                      {isBirthday
                        ? "Ad Günü"
                        : hasStudentCardPhoto
                        ? "Tələbə Kartı"
                        : "Rosēa Üzvü"}
                    </div>
                  </div>
                </div>

                <div className="points-conversion-banner">
                  <div className="points-conversion-top">
                    <div style={{ fontSize: "0.82rem", fontWeight: 800 }}>
                      ✦ Toplanan Xalların Manat Dəyəri:{" "}
                      <span>
                        {pointsSummary.safePoints} xal ={" "}
                        {pointsSummary.aznValue} AZN endirim
                      </span>
                    </div>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700 }}>
                      {pointsSummary.activeTier
                        ? `Aktiv pillə: ${pointsSummary.activeTier.points} xal → ${pointsSummary.activeTier.azn} AZN`
                        : pointsSummary.nextTier
                        ? `${pointsSummary.nextTier.points} xal (${pointsSummary.nextTier.azn} AZN) üçün ${pointsSummary.pointsToNext} xal qalıb`
                        : "Ən yüksək xal pilləsi aktivdir"}
                    </div>
                  </div>

                  <div className="points-conversion-pills">
                    {POINT_TO_AZN_TIERS.map((tier) => {
                      const isReached = pointsSummary.safePoints >= tier.points;
                      return (
                        <div
                          key={tier.points}
                          className={`points-tier-item ${
                            isReached ? "active-tier" : ""
                          }`}
                        >
                          <span>{tier.points} xal</span>
                          <span>→ {tier.azn} AZN</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {bookings.length === 0 ? (
                <div className="spotlight-ribbon">
                  <div>
                    <div
                      style={{
                        fontFamily: "var(--font-great-vibes), cursive",
                        fontSize: "1.75rem",
                        lineHeight: 1.05,
                      }}
                    >
                      ✦ İlk Zərif Seansınızı Planlaşdırın ✧
                    </div>
                    <p
                      style={{
                        fontSize: "0.78rem",
                        marginTop: 2,
                        fontWeight: 600,
                      }}
                    >
                      Port Baku, Nərimanov və Gənclik filiallarında fərdi və
                      ya qrup rezervasiyası yaradın.
                    </p>
                  </div>
                  <Link href="/booking" className="gold-submit-btn">
                    <Star size={13} /> {t.goBooking}
                  </Link>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  {bookings.map((bk) => {
                    const isCancelled = bk.status === "Ləğv Edildi";
                    const isEditing = editingBookingId === bk.id;
                    const isCancelling = cancellingBookingId === bk.id;
                    const occupiedSlots = isEditing
                      ? getOccupiedSlotsForBooking(bk, rescheduleDate)
                      : new Set<string>();

                    return (
                      <div key={bk.id} className="history-card">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                              fontWeight: 800,
                              fontSize: "0.85rem",
                              color: "#fff3d6",
                            }}
                          >
                            <span>
                              ✦ {bk.branch} · {bk.guestsCount} nəfər ·{" "}
                              <b>{bk.finalPrice} AZN</b>
                            </span>
                            <span
                              className={`booking-status-chip ${
                                isCancelled ? "cancelled" : ""
                              }`}
                            >
                              {bk.status || "Aktiv"}
                            </span>
                          </div>

                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            <span
                              style={{
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                color: "var(--gold-soft)",
                              }}
                            >
                              +{bk.earnedPoints} xal
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(bk.id)}
                              aria-label="Tarixçədən sil"
                              style={{
                                background: "transparent",
                                border: "none",
                                color: "#fca5a5",
                                cursor: "pointer",
                                display: "inline-flex",
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 2,
                            fontSize: "0.77rem",
                            color: "var(--champagne-bg)",
                          }}
                        >
                          {bk.guestsDetails.map((gd) => (
                            <div key={`${bk.id}-${gd.guestNumber}`}>
                              -{" "}
                              {bk.guestsCount > 1
                                ? `${gd.guestNumber}-ci şəxs: `
                                : ""}
                              <b>{gd.serviceName}</b> — {gd.specialistName} (
                              {gd.date} · {gd.timeSlot})
                            </div>
                          ))}
                        </div>

                        {isCancelled && bk.cancelReason && (
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "#fecaca",
                              fontWeight: 700,
                              padding: "5px 9px",
                              borderRadius: 9,
                              background: "rgba(153, 27, 27, 0.28)",
                              border: "1px solid rgba(252, 165, 165, 0.45)",
                            }}
                          >
                            Ləğvetmə səbəbi: {bk.cancelReason}
                          </div>
                        )}

                        {!isCancelled && (
                          <div className="booking-action-row">
                            <button
                              type="button"
                              className="reschedule-btn"
                              onClick={() => startRescheduleBooking(bk)}
                            >
                              <CalendarClock size={13} /> Gün / Saatı Dəyiş
                            </button>
                            <button
                              type="button"
                              className="cancel-booking-btn"
                              onClick={() => startCancelBooking(bk)}
                            >
                              <XCircle size={13} /> Rezervi Ləğv Et
                            </button>
                          </div>
                        )}

                        {isEditing && (
                          <div className="inline-manage-box">
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: 6,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "0.8rem",
                                  fontWeight: 800,
                                  color: "#fff3d6",
                                }}
                              >
                                Yeni gün və saat seçin (
                                {bk.guestsDetails[0]?.specialistName}):
                              </span>
                              <span
                                style={{
                                  fontSize: "0.72rem",
                                  color: "var(--gold-soft)",
                                  fontWeight: 700,
                                }}
                              >
                                Boş və dolu saatlar · Seçilmiş boş saatlarda
                                endirim
                              </span>
                            </div>

                            <div style={{ maxWidth: 220 }}>
                              <input
                                type="date"
                                min={todayIso}
                                value={rescheduleDate}
                                onChange={(e) => {
                                  const nextDate = e.target.value;
                                  setRescheduleDate(nextDate);
                                  const busySet = getOccupiedSlotsForBooking(
                                    bk,
                                    nextDate
                                  );
                                  if (busySet.has(rescheduleSlot)) {
                                    const firstFree = SLOT_RULES.find(
                                      (s) => !busySet.has(s.time)
                                    );
                                    setRescheduleSlot(
                                      firstFree ? firstFree.time : ""
                                    );
                                  }
                                }}
                                style={{
                                  width: "100%",
                                  padding: "6px 10px",
                                  borderRadius: 10,
                                  border: "1px solid #e6ca94",
                                  background: "#f9f7f2",
                                  color: "#112a24",
                                  fontWeight: 700,
                                  fontSize: "0.8rem",
                                }}
                              />
                            </div>

                            <div className="reschedule-slots-grid">
                              {SLOT_RULES.map((rule) => {
                                const busy = occupiedSlots.has(rule.time);
                                const active =
                                  !busy && rescheduleSlot === rule.time;

                                return (
                                  <button
                                    key={rule.time}
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setRescheduleSlot(rule.time)}
                                    className={`slot-card-btn ${
                                      active ? "selected" : ""
                                    } ${busy ? "busy" : ""}`}
                                  >
                                    <span>{rule.time}</span>
                                    <span style={{ fontSize: "0.68rem" }}>
                                      {busy
                                        ? "Dolu"
                                        : rule.discountPercent > 0
                                        ? `Boş · -${rule.discountPercent}%`
                                        : "Boş"}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div
                              style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                            >
                              <button
                                type="button"
                                disabled={
                                  !rescheduleSlot ||
                                  occupiedSlots.has(rescheduleSlot)
                                }
                                className="reschedule-btn"
                                onClick={() => handleSaveReschedule(bk)}
                              >
                                <CheckCircle2 size={13} /> Vaxtı Yenilə
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingBookingId(null)}
                                style={{
                                  padding: "5px 11px",
                                  borderRadius: 999,
                                  border: "1px solid rgba(230,202,148,0.45)",
                                  background: "transparent",
                                  color: "#dfd0b0",
                                  fontSize: "0.74rem",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Bağla
                              </button>
                            </div>
                          </div>
                        )}

                        {isCancelling && (
                          <div className="inline-manage-box">
                            <div
                              style={{
                                fontSize: "0.8rem",
                                fontWeight: 800,
                                color: "#fecaca",
                              }}
                            >
                              Rezervasiyanı niyə ləğv edirsiniz? Səbəb seçin:
                            </div>

                            <div className="cancel-reason-list">
                              {CANCEL_REASONS.map((reason) => {
                                const checked = cancelReason === reason;
                                return (
                                  <label
                                    key={reason}
                                    className={`cancel-reason-option ${
                                      checked ? "active" : ""
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`cancel-reason-${bk.id}`}
                                      checked={checked}
                                      onChange={() => setCancelReason(reason)}
                                      style={{ accentColor: "#c6a467" }}
                                    />
                                    <span>{reason}</span>
                                  </label>
                                );
                              })}
                            </div>

                            {cancelReason === "Digər səbəb" && (
                              <input
                                type="text"
                                value={cancelCustomReason}
                                onChange={(e) =>
                                  setCancelCustomReason(e.target.value)
                                }
                                placeholder="Səbəbi qısa yazın..."
                                style={{
                                  width: "100%",
                                  padding: "7px 11px",
                                  borderRadius: 10,
                                  border: "1px solid #e6ca94",
                                  background: "#f9f7f2",
                                  color: "#112a24",
                                  fontSize: "0.8rem",
                                  fontWeight: 600,
                                }}
                              />
                            )}

                            <div
                              style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                            >
                              <button
                                type="button"
                                className="cancel-booking-btn"
                                onClick={() => handleConfirmCancelBooking(bk)}
                              >
                                <XCircle size={13} /> Ləğvi Təsdiqlə
                              </button>
                              <button
                                type="button"
                                onClick={() => setCancellingBookingId(null)}
                                style={{
                                  padding: "5px 11px",
                                  borderRadius: 999,
                                  border: "1px solid rgba(230,202,148,0.45)",
                                  background: "transparent",
                                  color: "#dfd0b0",
                                  fontSize: "0.74rem",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Geri Qayıt
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="suggested-sessions-box">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--font-cormorant), serif",
                      fontStyle: "italic",
                      fontSize: "0.98rem",
                      fontWeight: 700,
                      color: "var(--gold-soft)",
                    }}
                  >
                    ✦ Seçilmiş Seanslar &amp; Bələdçi Qeydləri
                  </div>

                  {dismissedSessionIds.length > 0 && (
                    <button
                      type="button"
                      className="restore-sessions-btn"
                      onClick={handleRestoreSuggestedSessions}
                    >
                      Hamısını Bərpa Et
                    </button>
                  )}
                </div>

                {visibleSuggestedSessions.length === 0 ? (
                  <div
                    style={{
                      fontSize: "0.76rem",
                      color: "var(--sand-gold)",
                      padding: "4px 6px",
                    }}
                  >
                    Seçilmiş seanslar ləğv edildi. İstəsəniz yenidən bərpa edə
                    bilərsiniz.
                  </div>
                ) : (
                  visibleSuggestedSessions.map((item) => (
                    <div key={item.id} className="suggested-row">
                      <span>
                        <b>{item.title}</b> — {item.desc}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Link href={item.href} className="preset-pill">
                          {item.actionLabel}
                        </Link>
                        <button
                          type="button"
                          className="dismiss-session-btn"
                          onClick={() => handleDismissSuggestedSession(item.id)}
                          aria-label={`${item.title} seansını ləğv et`}
                          title="Ləğv et"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="history-rich-grid">
                <div className="rich-mini-card">
                  <div className="rich-mini-head">
                    <MapPin size={13} />
                    <span>Filiallar</span>
                  </div>
                  <div className="rich-mini-body">
                    Port Baku · Nərimanov · Gənclik
                  </div>
                </div>

                <div className="rich-mini-card">
                  <div className="rich-mini-head">
                    <Clock size={13} />
                    <span>İş Saatları</span>
                  </div>
                  <div className="rich-mini-body">
                    Hər gün 09:00 – 22:00 · 24 saat öncə xatırlatma
                  </div>
                </div>

                <div className="rich-mini-card">
                  <div className="rich-mini-head">
                    <Gift size={13} />
                    <span>Imtiyazlar</span>
                  </div>
                  <div className="rich-mini-body">
                    Ad günü {BIRTHDAY_DISCOUNT_PERCENT}% · Tələbə{" "}
                    {STUDENT_DISCOUNT_PERCENT}% · Bonus balansı
                  </div>
                </div>
              </div>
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