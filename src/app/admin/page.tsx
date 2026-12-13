"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Cormorant_Garamond,
  Great_Vibes,
  Plus_Jakarta_Sans,
} from "next/font/google";
import {
  Lock,
  Unlock,
  ShieldCheck,
  Users,
  CalendarDays,
  Clock,
  XCircle,
  Edit3,
  Check,
  CheckCircle2,
  Search,
  Activity,
  Sparkles,
  MapPin,
  BellRing,
  Send,
  GraduationCap,
  MessageSquareReply,
  Star,
  Cake,
  Trash2,
  Database,
  Mail,
  MessageCircle,
  Radio,
  Copy,
  ExternalLink,
} from "lucide-react";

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

const ADMIN_PASSCODE = "ROSEA2026";
const OWNER_WHATSAPP = "994504102200";
const OWNER_EMAIL = "concierge@rosea-atelier.az";

const STORAGE_INQUIRIES_KEY = "rosea_owner_inquiries";
const STORAGE_ADMIN_INBOX_KEY = "rosea_admin_inbox";
const STORAGE_USERS_KEY = "rosea_users";
const STORAGE_BOOKINGS_KEY = "rosea_bookings";
const STORAGE_LOGS_KEY = "rosea_admin_logs";
const OWNER_REVIEWS_KEY = "rosea_owner_reviews";
const ADMIN_REVIEWS_KEY = "rosea_admin_reviews";
const STORAGE_ALERT_QUEUE_KEY = "rosea_owner_alert_queue";
const STORAGE_ALERT_CONFIG_KEY = "rosea_alert_config";

type Lang = "az" | "ru" | "en" | "tr";
type BookingStatus =
  | "Aktiv"
  | "Təsdiqləndi"
  | "Vaxt Dəyişdirildi"
  | "Ləğv Edildi";
type ReminderChannel = "browser" | "email" | "sms_whatsapp" | "all";
type StudentCardReviewStatus =
  | "none"
  | "pending_admin"
  | "verified"
  | "rejected";

type AlertEventType =
  | "register"
  | "booking"
  | "confirm"
  | "reschedule"
  | "cancel"
  | "reminder"
  | "inquiry"
  | "reply"
  | "review"
  | "student_card"
  | "birthday";

interface RoseaUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate?: string;
  verifiedAt?: string;
  bonusPoints?: number;
  createdAt?: string;
}

interface GuestDetail {
  guestNumber: number;
  category: string;
  serviceName: string;
  specialistName: string;
  date: string;
  timeSlot: string;
  price: number;
}

interface SavedBooking {
  id: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  branch: string;
  guestsCount: number;
  guestsDetails: GuestDetail[];
  finalPrice: number;
  earnedPoints: number;
  discountsApplied?: string[];
  studentDocName?: string;
  studentCardImage?: string;
  studentCardConfirmedByUser?: boolean;
  studentCardStatus?: StudentCardReviewStatus;
  studentCardNote?: string;
  birthdayDiscountConfirmed?: boolean;
  reminderChannel?: ReminderChannel;
  status?: BookingStatus;
  reminder24hSent?: boolean;
  createdAt: string;
  updatedAt?: string;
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
  repliedAt?: string;
}

interface AdminReviewItem {
  id: string;
  sourcePage?: string;
  sourceLabel?: string;
  clientName: string;
  branchId?: string;
  branchName: string;
  rating: number;
  message: string;
  lang?: Lang;
  createdAt: string;
  status?: "unread" | "read" | "approved";
}

interface ActivityLogItem {
  id: string;
  type: AlertEventType;
  title: string;
  detail: string;
  timestamp: string;
}

interface OwnerAlertDispatch {
  id: string;
  eventType: AlertEventType;
  title: string;
  message: string;
  createdAt: string;
  channels: {
    browser: "sent" | "permission_needed" | "unsupported";
    email: "ready" | "sent";
    whatsapp: "ready" | "sent";
  };
  whatsappUrl: string;
  mailtoUrl: string;
}

interface AlertChannelConfig {
  autoOpenWhatsapp: boolean;
  autoOpenMailto: boolean;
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

interface BurstEffect {
  id: number;
  x: number;
  y: number;
}

const DEFAULT_ALERT_CONFIG: AlertChannelConfig = {
  autoOpenWhatsapp: false,
  autoOpenMailto: false,
};

function formatTimeNow(): string {
  return new Date().toLocaleString("az-AZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getAlertConfig(): AlertChannelConfig {
  if (typeof window === "undefined") return DEFAULT_ALERT_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_ALERT_CONFIG_KEY);
    if (!raw) return DEFAULT_ALERT_CONFIG;
    return { ...DEFAULT_ALERT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ALERT_CONFIG;
  }
}

function saveAlertConfig(cfg: AlertChannelConfig) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_ALERT_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

function readAlertQueue(): OwnerAlertDispatch[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_ALERT_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAlertQueue(items: OwnerAlertDispatch[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      STORAGE_ALERT_QUEUE_KEY,
      JSON.stringify(items.slice(0, 60))
    );
    window.dispatchEvent(new Event("rosea-alerts-updated"));
  } catch {
    // ignore
  }
}

async function triggerBrowserNotification(
  title: string,
  body: string
): Promise<"sent" | "permission_needed" | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    if (Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return "permission_needed";
    }
    if (Notification.permission === "granted") {
      new Notification(title, { body });
      return "sent";
    }
    return "permission_needed";
  } catch {
    return "permission_needed";
  }
}

async function dispatchOwnerAlert(params: {
  eventType: AlertEventType;
  title: string;
  detail: string;
  openPopupsIfEnabled?: boolean;
}): Promise<OwnerAlertDispatch> {
  const cfg = getAlertConfig();
  const fullText = `Rosēa Admin Xəbərdarlığı\nHadisə: ${params.title}\nDetal: ${params.detail}\nVaxt: ${formatTimeNow()}`;

  const whatsappUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
    fullText
  )}`;
  const mailtoUrl = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(
    `Rosēa Bildiriş: ${params.title}`
  )}&body=${encodeURIComponent(fullText)}`;

  const browserStatus = await triggerBrowserNotification(
    `Rosēa: ${params.title}`,
    params.detail
  );

  const dispatchItem: OwnerAlertDispatch = {
    id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    eventType: params.eventType,
    title: params.title,
    message: params.detail,
    createdAt: formatTimeNow(),
    channels: {
      browser: browserStatus,
      email: cfg.autoOpenMailto ? "sent" : "ready",
      whatsapp: cfg.autoOpenWhatsapp ? "sent" : "ready",
    },
    whatsappUrl,
    mailtoUrl,
  };

  const currentQueue = readAlertQueue();
  writeAlertQueue([dispatchItem, ...currentQueue]);

  if (params.openPopupsIfEnabled && typeof window !== "undefined") {
    if (cfg.autoOpenWhatsapp) {
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    }
    if (cfg.autoOpenMailto) {
      window.location.href = mailtoUrl;
    }
  }

  return dispatchItem;
}

const roseaCloudBridge = {
  readReviews(): AdminReviewItem[] {
    try {
      const rawAdmin = localStorage.getItem(ADMIN_REVIEWS_KEY);
      const rawOwner = localStorage.getItem(OWNER_REVIEWS_KEY);
      const listA: AdminReviewItem[] = rawAdmin ? JSON.parse(rawAdmin) : [];
      const listB: AdminReviewItem[] = rawOwner ? JSON.parse(rawOwner) : [];
      const mergedMap = new Map<string, AdminReviewItem>();
      [
        ...(Array.isArray(listA) ? listA : []),
        ...(Array.isArray(listB) ? listB : []),
      ].forEach((item) => {
        if (item && item.id) mergedMap.set(item.id, item);
      });
      return Array.from(mergedMap.values()).sort((a, b) =>
        (b.createdAt || "").localeCompare(a.createdAt || "")
      );
    } catch {
      return [];
    }
  },
  writeReviews(items: AdminReviewItem[]) {
    try {
      localStorage.setItem(ADMIN_REVIEWS_KEY, JSON.stringify(items));
      localStorage.setItem(OWNER_REVIEWS_KEY, JSON.stringify(items));
      window.dispatchEvent(new Event("rosea-reviews-updated"));
    } catch {
      // ignore
    }
  },
};

const BG_FOUR_POINT_STARS: BgStarItem[] = [
  { id: "s1", top: "7%", left: "3%", size: 42, variant: "gold", delay: "0s", duration: "2.7s", rotate: 0 },
  { id: "s2", top: "22%", left: "11%", size: 28, variant: "emerald", delay: "0.4s", duration: "3.2s", rotate: 18 },
  { id: "s3", top: "42%", left: "4%", size: 34, variant: "champagne", delay: "0.9s", duration: "2.9s", rotate: -14 },
  { id: "s4", top: "64%", left: "6%", size: 44, variant: "emerald", delay: "0.3s", duration: "3.6s", rotate: 12 },
  { id: "s5", top: "84%", left: "3%", size: 30, variant: "gold", delay: "1.2s", duration: "3.0s", rotate: 24 },
  { id: "s6", top: "10%", left: "86%", size: 40, variant: "emerald", delay: "0.5s", duration: "3.1s", rotate: 15 },
  { id: "s7", top: "28%", left: "93%", size: 46, variant: "gold", delay: "0.8s", duration: "3.5s", rotate: -18 },
  { id: "s8", top: "50%", left: "89%", size: 30, variant: "champagne", delay: "0.6s", duration: "2.8s", rotate: 22 },
  { id: "s9", top: "72%", left: "94%", size: 42, variant: "gold", delay: "1.1s", duration: "3.7s", rotate: -10 },
  { id: "s10", top: "88%", left: "87%", size: 34, variant: "emerald", delay: "0.2s", duration: "3.2s", rotate: 16 },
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
    pageTitle: "Rosēa Şəxsi Admin Mərkəzi",
    pageSub:
      "Sorğular, rəylər/xallar, qeydiyyatlar, tələbə kartı şəkilləri, ad günü endirimləri, 24 saatlıq xatırlatmalar və Brauzer + E-poçt + WhatsApp bildiriş mərkəzi",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier · Şəxsi İdarəetmə Mərkəzi",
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
    pageTitle: "Личный Центр Администратора",
    pageSub:
      "Запросы, отзывы и оценки, регистрации, студенческие билеты, день рождения, напоминания за 24 часа и уведомления в Браузер, Email и WhatsApp",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier · Личный центр управления",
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
    pageTitle: "Rosēa Private Admin Hub",
    pageSub:
      "Inquiries, reviews & ratings, registrations, student IDs, birthdays, 24-hour reminders, and Browser + Email + WhatsApp alerts",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier · Private Admin Hub",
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
    pageTitle: "Rosēa Özel Admin Merkezi",
    pageSub:
      "Talepler, yorum/puanlar, kayıtlar, öğrenci kartı fotoğrafları, doğum günü indirimleri, 24 saatlik hatırlatmalar ve Tarayıcı + E-posta + WhatsApp bildirimleri",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier · Özel Yönetim Merkezi",
  },
};

function isLikelyStudentCard(
  docName?: string,
  imageDataUrl?: string
): {
  valid: boolean;
  reason: string;
} {
  const cleanName = (docName || "").trim().toLowerCase();
  const forbiddenNames = [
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
  ];
  if (forbiddenNames.some((w) => cleanName.includes(w))) {
    return {
      valid: false,
      reason: "Adi/təsadüfi foto aşkarlandı — tələbə kartı sayılmır",
    };
  }

  const isImageData =
    typeof imageDataUrl === "string" &&
    (imageDataUrl.startsWith("data:image/jpeg") ||
      imageDataUrl.startsWith("data:image/jpg") ||
      imageDataUrl.startsWith("data:image/png") ||
      imageDataUrl.startsWith("data:image/webp"));

  if (!isImageData && !cleanName) {
    return {
      valid: false,
      reason: "Tələbə kartı şəkli seçilməyib",
    };
  }

  return {
    valid: true,
    reason: "Tələbə kartı şəkli hazırdır, admin təsdiqi/rəddi gözləyir",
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

function formatChannelLabel(ch?: ReminderChannel): string {
  if (ch === "email") return "E-poçt";
  if (ch === "sms_whatsapp") return "SMS / WhatsApp";
  if (ch === "all") return "Hamısı (Brauzer + E-poçt + WhatsApp)";
  return "Brauzer Bildirişi";
}

function formatStudentStatusBadge(status?: StudentCardReviewStatus): {
  label: string;
  className: string;
} {
  if (status === "verified") {
    return {
      label: "Tələbə Kartı Təsdiqləndi (-5%)",
      className: "badge-confirm",
    };
  }
  if (status === "rejected") {
    return {
      label: "Tələbə Kartı Rədd Edildi",
      className: "badge-cancel",
    };
  }
  return {
    label: "Tələbə Kartı Admin Təsdiqi Gözləyir",
    className: "badge-reminder",
  };
}

function isBirthdayMonthDay(birthDateStr?: string): boolean {
  if (!birthDateStr) return false;
  const parts = birthDateStr.split("-");
  if (parts.length !== 3) return false;
  const bMonth = Number(parts[1]);
  const bDay = Number(parts[2]);
  if (!bMonth || !bDay) return false;
  const now = new Date();
  return bMonth === now.getMonth() + 1 && bDay === now.getDate();
}

function parseBookingDateTime(dateStr?: string, timeStr?: string): Date | null {
  if (!dateStr) return null;
  const cleanDate = dateStr.trim();
  const cleanTime = (timeStr || "12:00").trim();
  const match = cleanTime.match(/^(\d{1,2}):(\d{2})/);
  const hh = match ? match[1].padStart(2, "0") : "12";
  const mm = match ? match[2] : "00";

  let isoDate = cleanDate;
  const dmyMatch = cleanDate.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmyMatch) {
    isoDate = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[1].padStart(2, "0")}`;
  }

  const candidate = new Date(`${isoDate}T${hh}:${mm}:00`);
  if (!Number.isNaN(candidate.getTime())) {
    return candidate;
  }
  return null;
}

export function AdminPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [lockError, setLockError] = useState("");

  const [alertBanner, setAlertBanner] = useState<string>(
    "✦ Bildiriş mərkəzi hazırdır: Brauzer, E-poçt və WhatsApp xəbərdarlıqları aktivdir."
  );

  const [alertConfig, setAlertConfig] = useState<AlertChannelConfig>(
    DEFAULT_ALERT_CONFIG
  );
  const [alertQueue, setAlertQueue] = useState<OwnerAlertDispatch[]>([]);
  const [users, setUsers] = useState<RoseaUser[]>([]);
  const [bookings, setBookings] = useState<SavedBooking[]>([]);
  const [inquiries, setInquiries] = useState<OwnerInquiry[]>([]);
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [bursts, setBursts] = useState<BurstEffect[]>([]);
  const [cardTilt, setCardTilt] = useState<
    Record<
      string,
      { rx: number; ry: number; gx: number; gy: number; active: boolean }
    >
  >({});

  const [filterTab, setFilterTab] = useState<"ALL" | BookingStatus>("ALL");
  const [searchText, setSearchText] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>("");
  const [editTime, setEditTime] = useState<string>("");

  const langBoxRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const seenIdsRef = useRef<{
    users: Set<string>;
    bookings: Set<string>;
    inquiries: Set<string>;
    reviews: Set<string>;
    initialized: boolean;
  }>({
    users: new Set(),
    bookings: new Set(),
    inquiries: new Set(),
    reviews: new Set(),
    initialized: false,
  });

  const readInquiriesFromStorage = (): OwnerInquiry[] => {
    try {
      const rawAdmin = localStorage.getItem(STORAGE_ADMIN_INBOX_KEY);
      const rawHist = localStorage.getItem(STORAGE_INQUIRIES_KEY);
      const parsed: OwnerInquiry[] = rawAdmin
        ? JSON.parse(rawAdmin)
        : rawHist
        ? JSON.parse(rawHist)
        : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const persistInquiriesList = (nextInquiries: OwnerInquiry[]) => {
    setInquiries(nextInquiries);
    try {
      localStorage.setItem(
        STORAGE_ADMIN_INBOX_KEY,
        JSON.stringify(nextInquiries)
      );
      localStorage.setItem(
        STORAGE_INQUIRIES_KEY,
        JSON.stringify(nextInquiries)
      );
      window.dispatchEvent(new Event("rosea-inquiries-updated"));
      channelRef.current?.postMessage({
        type: "SYNC_INQUIRIES",
        items: nextInquiries,
      });
    } catch {
      // ignore
    }
  };

  const normalizeBookingsWithValidation = (
    rawList: SavedBooking[],
    knownUsers: RoseaUser[] = []
  ): { normalized: SavedBooking[]; autoRejectedCount: number } => {
    let autoRejectedCount = 0;

    const normalized = rawList.map((b) => {
      const hasCard = Boolean(b.studentDocName || b.studentCardImage);
      let nextStatus: StudentCardReviewStatus =
        b.studentCardStatus || (hasCard ? "pending_admin" : "none");
      let nextNote = b.studentCardNote || "";
      let nextPrice = b.finalPrice;
      const nextDiscounts = [...(b.discountsApplied || [])];

      if (hasCard && nextStatus === "pending_admin") {
        const check = isLikelyStudentCard(b.studentDocName, b.studentCardImage);
        if (!check.valid) {
          nextStatus = "rejected";
          nextNote = check.reason;
          autoRejectedCount += 1;

          const discIdx = nextDiscounts.findIndex((d) =>
            d.toLowerCase().includes("tələbə")
          );
          if (discIdx !== -1) {
            nextDiscounts.splice(discIdx, 1);
            nextPrice = Number((b.finalPrice / 0.95).toFixed(2));
          }
        }
      }

      const matchedUser = knownUsers.find(
        (u) =>
          (b.customerEmail &&
            u.email.toLowerCase() === b.customerEmail.toLowerCase()) ||
          (b.customerName &&
            `${u.firstName} ${u.lastName}`.toLowerCase() ===
              b.customerName.toLowerCase())
      );
      const hasBirthdayDiscountApplied = nextDiscounts.some(
        (d) =>
          d.toLowerCase().includes("ad günü") ||
          d.toLowerCase().includes("doğum") ||
          d.toLowerCase().includes("birthday")
      );
      const birthdayVerified =
        Boolean(b.birthdayDiscountConfirmed) ||
        (hasBirthdayDiscountApplied &&
          isBirthdayMonthDay(matchedUser?.birthDate));

      return {
        ...b,
        finalPrice: nextPrice,
        discountsApplied: nextDiscounts,
        studentCardStatus: nextStatus,
        studentCardNote: nextNote,
        birthdayDiscountConfirmed: birthdayVerified,
        status: b.status || "Aktiv",
        reminder24hSent: Boolean(b.reminder24hSent),
        reminderChannel: b.reminderChannel || "all",
      };
    });

    return { normalized, autoRejectedCount };
  };

  useEffect(() => {
    const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
    if (savedLang && UI_TEXT[savedLang]) {
      setLang(savedLang);
    }

    const sessionAuth = sessionStorage.getItem("rosea_admin_unlocked");
    if (sessionAuth === "true") {
      setIsUnlocked(true);
    }

    setAlertConfig(getAlertConfig());
    setAlertQueue(readAlertQueue());

    let loadedUsers: RoseaUser[] = [];
    const rawUsers = localStorage.getItem(STORAGE_USERS_KEY);
    if (rawUsers) {
      try {
        loadedUsers = JSON.parse(rawUsers) as RoseaUser[];
        setUsers(loadedUsers);
      } catch {
        // ignore
      }
    }

    let loadedBookings: SavedBooking[] = [];
    const rawBookings = localStorage.getItem(STORAGE_BOOKINGS_KEY);
    if (rawBookings) {
      try {
        const parsed = JSON.parse(rawBookings) as SavedBooking[];
        const res = normalizeBookingsWithValidation(parsed, loadedUsers);
        loadedBookings = res.normalized;
        setBookings(loadedBookings);
        if (res.autoRejectedCount > 0) {
          localStorage.setItem(
            STORAGE_BOOKINGS_KEY,
            JSON.stringify(loadedBookings)
          );
        }
      } catch {
        // ignore
      }
    }

    const loadedInquiries = readInquiriesFromStorage();
    setInquiries(loadedInquiries);

    const loadedReviews = roseaCloudBridge.readReviews();
    setReviews(loadedReviews);

    seenIdsRef.current.users = new Set(
      loadedUsers.map((u) => u.id || u.email)
    );
    seenIdsRef.current.bookings = new Set(loadedBookings.map((b) => b.id));
    seenIdsRef.current.inquiries = new Set(loadedInquiries.map((i) => i.id));
    seenIdsRef.current.reviews = new Set(loadedReviews.map((r) => r.id));
    seenIdsRef.current.initialized = true;

    const rawLogs = localStorage.getItem(STORAGE_LOGS_KEY);
    if (rawLogs) {
      try {
        setLogs(JSON.parse(rawLogs) as ActivityLogItem[]);
      } catch {
        // ignore
      }
    } else {
      const initialLogs: ActivityLogItem[] = [];
      loadedReviews.forEach((rev) => {
        initialLogs.push({
          id: `rev-${rev.id}`,
          type: "review",
          title: `Yeni rəy və xal (${rev.rating}★): ${rev.clientName}`,
          detail: `${rev.branchName} · ${rev.message}`,
          timestamp: rev.createdAt
            ? new Date(rev.createdAt).toLocaleString("az-AZ")
            : formatTimeNow(),
        });
      });
      loadedInquiries.forEach((inq) => {
        initialLogs.push({
          id: `inq-${inq.id}`,
          type: inq.status === "answered" ? "reply" : "inquiry",
          title:
            inq.status === "answered"
              ? `${inq.name} sorğusu cavablandırıldı`
              : `Yeni sorğu gəldi: ${inq.name} (${inq.branch})`,
          detail: `${inq.channel} · ${inq.note}`,
          timestamp: inq.time || formatTimeNow(),
        });
      });
      loadedUsers.forEach((u) => {
        initialLogs.push({
          id: `reg-${u.id || u.email}`,
          type: "register",
          title: `${u.firstName} ${u.lastName} qeydiyyatdan keçdi`,
          detail: `${u.email} · ${u.phone || "Telefon qeyd edilməyib"}${
            u.birthDate ? ` · Doğum: ${u.birthDate}` : ""
          }`,
          timestamp: u.createdAt
            ? new Date(u.createdAt).toLocaleString("az-AZ")
            : "Qeyd olunub",
        });
      });
      loadedBookings.forEach((bk) => {
        const firstG = bk.guestsDetails?.[0];
        initialLogs.push({
          id: `bk-${bk.id}`,
          type:
            bk.status === "Ləğv Edildi"
              ? "cancel"
              : bk.status === "Vaxt Dəyişdirildi"
              ? "reschedule"
              : bk.status === "Təsdiqləndi"
              ? "confirm"
              : "booking",
          title:
            bk.status === "Ləğv Edildi"
              ? `Rezervasiya ləğv edildi (${bk.branch})`
              : bk.status === "Vaxt Dəyişdirildi"
              ? `Rezervasiya vaxtı dəyişdirildi (${bk.branch})`
              : bk.status === "Təsdiqləndi"
              ? `Rezervasiya təsdiqləndi (${bk.branch})`
              : `Yeni rezervasiya edildi (${bk.branch})`,
          detail: firstG
            ? `${firstG.serviceName} · Tarix: ${firstG.date} · Saat: ${
                firstG.timeSlot
              } · Bildiriş: ${formatChannelLabel(bk.reminderChannel)} · ${
                bk.finalPrice
              } AZN`
            : `${bk.branch} · Bildiriş: ${formatChannelLabel(
                bk.reminderChannel
              )} · ${bk.finalPrice} AZN`,
          timestamp: bk.createdAt
            ? new Date(bk.createdAt).toLocaleString("az-AZ")
            : "Bu gün",
        });
      });
      setLogs(initialLogs);
      if (initialLogs.length > 0) {
        localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(initialLogs));
      }
    }

    const syncFromStorage = async (ev?: Event) => {
      setAlertQueue(readAlertQueue());

      let currentUsers: RoseaUser[] = [];
      const uRaw = localStorage.getItem(STORAGE_USERS_KEY);
      if (uRaw) {
        try {
          currentUsers = JSON.parse(uRaw) as RoseaUser[];
          setUsers(currentUsers);
          if (seenIdsRef.current.initialized) {
            for (const u of currentUsers) {
              const uid = u.id || u.email;
              if (uid && !seenIdsRef.current.users.has(uid)) {
                seenIdsRef.current.users.add(uid);
                const detail = `${u.firstName} ${u.lastName} · ${u.email} · ${
                  u.phone || ""
                }`;
                setAlertBanner(`✦ Yeni Qeydiyyat: ${detail}`);
                await dispatchOwnerAlert({
                  eventType: "register",
                  title: "Yeni İstifadəçi Qeydiyyatı",
                  detail,
                  openPopupsIfEnabled: true,
                });
              }
            }
          }
        } catch {
          // ignore
        }
      }

      const bRaw = localStorage.getItem(STORAGE_BOOKINGS_KEY);
      if (bRaw) {
        try {
          const parsed = JSON.parse(bRaw) as SavedBooking[];
          const res = normalizeBookingsWithValidation(parsed, currentUsers);
          setBookings(res.normalized);
          if (res.autoRejectedCount > 0) {
            localStorage.setItem(
              STORAGE_BOOKINGS_KEY,
              JSON.stringify(res.normalized)
            );
          }

          if (seenIdsRef.current.initialized) {
            for (const bk of res.normalized) {
              if (!seenIdsRef.current.bookings.has(bk.id)) {
                seenIdsRef.current.bookings.add(bk.id);
                const g0 = bk.guestsDetails?.[0];
                const hasStudent = Boolean(
                  bk.studentCardImage || bk.studentDocName
                );
                const detail = `${bk.branch} · ${
                  g0?.serviceName || "Seans"
                } (${g0?.date || ""} ${g0?.timeSlot || ""}) · ${
                  bk.finalPrice
                } AZN${hasStudent ? " · Tələbə kartı yoxlama gözləyir" : ""}`;
                setAlertBanner(`✦ Yeni Rezervasiya: ${detail}`);
                await dispatchOwnerAlert({
                  eventType: hasStudent ? "student_card" : "booking",
                  title: hasStudent
                    ? "Yeni Rezervasiya + Tələbə Kartı Şəkli"
                    : "Yeni Rezervasiya Düşdü",
                  detail,
                  openPopupsIfEnabled: true,
                });
              }
            }
          }
        } catch {
          // ignore
        }
      }

      const nextInq = readInquiriesFromStorage();
      setInquiries(nextInq);
      if (seenIdsRef.current.initialized) {
        for (const inq of nextInq) {
          if (!seenIdsRef.current.inquiries.has(inq.id)) {
            seenIdsRef.current.inquiries.add(inq.id);
            const detail = `${inq.name} (${inq.branch}) · ${inq.phone} — "${inq.note}"`;
            setAlertBanner(`✦ Yeni Sorğu: ${detail}`);
            await dispatchOwnerAlert({
              eventType: "inquiry",
              title: "Yeni Müştəri Sorğusu",
              detail,
              openPopupsIfEnabled: true,
            });
          }
        }
      }

      const nextReviews = roseaCloudBridge.readReviews();
      setReviews(nextReviews);
      if (seenIdsRef.current.initialized) {
        for (const rev of nextReviews) {
          if (!seenIdsRef.current.reviews.has(rev.id)) {
            seenIdsRef.current.reviews.add(rev.id);
            const detail = `${rev.clientName} (${rev.branchName}) · ${rev.rating}★ — "${rev.message}"`;
            setAlertBanner(`★ Yeni Rəy və Xal: ${detail}`);
            await dispatchOwnerAlert({
              eventType: "review",
              title: `Yeni Rəy və Xal (${rev.rating}★)`,
              detail,
              openPopupsIfEnabled: true,
            });
          }
        }
      }

      if (
        ev instanceof CustomEvent &&
        ev.type === "rosea:new-review" &&
        ev.detail
      ) {
        const detailRev = ev.detail as AdminReviewItem;
        if (!seenIdsRef.current.reviews.has(detailRev.id)) {
          seenIdsRef.current.reviews.add(detailRev.id);
          const detail = `${detailRev.clientName} (${detailRev.branchName}) · ${detailRev.rating}★ — "${detailRev.message}"`;
          setAlertBanner(`★ Yeni Rəy: ${detail}`);
          await dispatchOwnerAlert({
            eventType: "review",
            title: `Yeni Rəy (${detailRev.rating}★)`,
            detail,
            openPopupsIfEnabled: true,
          });
        }
      }

      const lRaw = localStorage.getItem(STORAGE_LOGS_KEY);
      if (lRaw) {
        try {
          setLogs(JSON.parse(lRaw) as ActivityLogItem[]);
        } catch {
          // ignore
        }
      }

      setAlertQueue(readAlertQueue());
    };

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("rosea_owner_bridge");
      channelRef.current = bc;
      bc.onmessage = (ev) => {
        if (
          ev.data?.type === "SYNC_INQUIRIES" &&
          Array.isArray(ev.data.items)
        ) {
          setInquiries(ev.data.items);
          if (ev.data.items[0]) {
            setAlertBanner(
              `✦ Canlı Sorğu Yeniləndi: ${ev.data.items[0].name} (${ev.data.items[0].branch})`
            );
          }
        }
      };
    }

    window.addEventListener("storage", syncFromStorage);
    window.addEventListener("rosea-inquiries-updated", syncFromStorage);
    window.addEventListener("rosea-reviews-updated", syncFromStorage);
    window.addEventListener("rosea-alerts-updated", syncFromStorage);
    window.addEventListener("rosea:new-review", syncFromStorage);
    const intervalId = window.setInterval(syncFromStorage, 5000);

    return () => {
      window.removeEventListener("storage", syncFromStorage);
      window.removeEventListener("rosea-inquiries-updated", syncFromStorage);
      window.removeEventListener("rosea-reviews-updated", syncFromStorage);
      window.removeEventListener("rosea-alerts-updated", syncFromStorage);
      window.removeEventListener("rosea:new-review", syncFromStorage);
      window.clearInterval(intervalId);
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

  const updateAlertConfigField = <K extends keyof AlertChannelConfig>(
    key: K,
    value: AlertChannelConfig[K]
  ) => {
    const next = { ...alertConfig, [key]: value };
    setAlertConfig(next);
    saveAlertConfig(next);
  };

  const handleTestAllChannels = async () => {
    const item = await dispatchOwnerAlert({
      eventType: "inquiry",
      title: "Test Xəbərdarlığı (Brauzer + E-poçt + WhatsApp)",
      detail:
        "Bildiriş kanalları yoxlanılır: E-poçt və WhatsApp mesaj şablonları hazırlandı.",
      openPopupsIfEnabled: false,
    });
    setAlertQueue(readAlertQueue());
    setAlertBanner(
      `✦ Test Xəbərdarlığı Göndərildi (${item.createdAt}): Brauzer (${item.channels.browser}), WhatsApp & E-poçt hazır.`
    );
  };

  const handleCopyAlertText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setAlertBanner("✦ Bildiriş mətni mübadilə buferinə kopyalandı.");
    } catch {
      setAlertBanner("✦ Mətni kopyalamaq mümkün olmadı.");
    }
  };

  const spawnBurst = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-16), { id, x, y }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 900);
  };

  const handleCardMove = (key: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setCardTilt((prev) => ({
      ...prev,
      [key]: {
        rx: (0.5 - py) * 9,
        ry: (px - 0.5) * 11,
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
    const st = cardTilt[key] || {
      rx: 0,
      ry: 0,
      gx: 50,
      gy: 50,
      active: false,
    };
    return {
      transform: st.active
        ? `perspective(1100px) translateY(-4px) scale(1.012) rotateX(${st.rx.toFixed(
            2
          )}deg) rotateY(${st.ry.toFixed(2)}deg)`
        : "perspective(1100px) translateY(0px) scale(1) rotateX(0deg) rotateY(0deg)",
      transition: st.active
        ? "transform 0.08s linear"
        : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)",
      "--gx": `${st.gx}%`,
      "--gy": `${st.gy}%`,
    } as React.CSSProperties;
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === ADMIN_PASSCODE) {
      setIsUnlocked(true);
      setLockError("");
      setPassInput("");
      sessionStorage.setItem("rosea_admin_unlocked", "true");
    } else {
      setLockError(
        "Şifrə yanlışdır. Bu bölmə yalnız sayt sahibinin şəxsi girişi üçündür."
      );
    }
  };

  const handleLockPanel = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem("rosea_admin_unlocked");
  };

  const appendLogAndAlert = async (
    newLog: ActivityLogItem,
    alertText?: string,
    openPopups = false
  ) => {
    const nextLogs = [newLog, ...logs];
    setLogs(nextLogs);
    localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(nextLogs));

    if (alertText) {
      setAlertBanner(alertText);
      await dispatchOwnerAlert({
        eventType: newLog.type,
        title: newLog.title,
        detail: newLog.detail,
        openPopupsIfEnabled: openPopups,
      });
      setAlertQueue(readAlertQueue());
    }
  };

  const persistBookingsAndLog = async (
    nextBookings: SavedBooking[],
    newLog?: ActivityLogItem,
    alertText?: string,
    openPopups = false
  ) => {
    setBookings(nextBookings);
    localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(nextBookings));

    if (newLog) {
      await appendLogAndAlert(newLog, alertText, openPopups);
    } else if (alertText) {
      setAlertBanner(alertText);
      await dispatchOwnerAlert({
        eventType: "booking",
        title: "Rezervasiya Yeniləndi",
        detail: alertText,
        openPopupsIfEnabled: openPopups,
      });
      setAlertQueue(readAlertQueue());
    }
  };

  const handleOwnerReply = async (inquiryId: string) => {
    const draft = (replyDrafts[inquiryId] || "").trim();
    if (!draft) return;

    let targetInq: OwnerInquiry | undefined;
    const nextInquiries = inquiries.map((inq) => {
      if (inq.id !== inquiryId) return inq;
      targetInq = {
        ...inq,
        status: "answered",
        ownerReply: draft,
        repliedAt: formatTimeNow(),
      };
      return targetInq;
    });

    persistInquiriesList(nextInquiries);
    setReplyDrafts((prev) => ({ ...prev, [inquiryId]: "" }));

    if (targetInq) {
      await appendLogAndAlert(
        {
          id: `rep-${Date.now()}`,
          type: "reply",
          title: `${targetInq.name} sorğusuna cavab yazıldı`,
          detail: `${targetInq.branch} · Cavab: "${draft}"`,
          timestamp: formatTimeNow(),
        },
        `✦ Cavab Qeydə Alındı: ${targetInq.name} (${targetInq.branch}) üçün cavab yazıldı.`,
        false
      );
    }
  };

  const handleMarkReviewRead = (revId: string) => {
    const updated = reviews.map((r) =>
      r.id === revId ? { ...r, status: "read" as const } : r
    );
    setReviews(updated);
    roseaCloudBridge.writeReviews(updated);
    setAlertBanner("✦ Rəy statusu oxundu kimi qeyd edildi.");
  };

  const handleDeleteReview = (revId: string) => {
    const updated = reviews.filter((r) => r.id !== revId);
    setReviews(updated);
    roseaCloudBridge.writeReviews(updated);
    setAlertBanner("✦ Rəy siyahıdan silindi.");
  };

  const handleConfirmBirthdayDiscount = async (bkId: string) => {
    let infoText = "";
    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      infoText = `${bk.branch} · Ad günü (-10%) endirimi təsdiqləndi`;
      return {
        ...bk,
        birthdayDiscountConfirmed: true,
        updatedAt: new Date().toISOString(),
      };
    });
    await persistBookingsAndLog(
      nextBookings,
      {
        id: `bday-${Date.now()}`,
        type: "birthday",
        title: "Ad günü (-10%) endirimi təsdiqləndi",
        detail: infoText,
        timestamp: formatTimeNow(),
      },
      `🎂 ${infoText}.`,
      false
    );
  };

  const reviewStudentCard = async (
    bkId: string,
    decision: "verified" | "rejected"
  ) => {
    let infoText = "";
    let blockedByValidation = false;

    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      const docName = bk.studentDocName || "Tələbə kartı şəkli";

      if (decision === "verified") {
        const validation = isLikelyStudentCard(
          bk.studentDocName,
          bk.studentCardImage
        );
        if (!validation.valid) {
          blockedByValidation = true;
          infoText = `${bk.branch} · ${docName} → ${validation.reason}`;
          let nextPrice = bk.finalPrice;
          const nextDiscounts = [...(bk.discountsApplied || [])];
          const studentDiscIdx = nextDiscounts.findIndex((d) =>
            d.toLowerCase().includes("tələbə")
          );
          if (studentDiscIdx !== -1) {
            nextDiscounts.splice(studentDiscIdx, 1);
            nextPrice = Number((bk.finalPrice / 0.95).toFixed(2));
          }
          return {
            ...bk,
            finalPrice: nextPrice,
            discountsApplied: nextDiscounts,
            studentCardStatus: "rejected" as StudentCardReviewStatus,
            studentCardNote: validation.reason,
            updatedAt: new Date().toISOString(),
          };
        }
      }

      infoText = `${bk.branch} · ${docName} → ${
        decision === "verified" ? "Təsdiqləndi (-5%)" : "Rədd edildi"
      }`;

      let nextPrice = bk.finalPrice;
      const nextDiscounts = [...(bk.discountsApplied || [])];
      const studentDiscIdx = nextDiscounts.findIndex((d) =>
        d.toLowerCase().includes("tələbə")
      );

      if (decision === "rejected" && studentDiscIdx !== -1) {
        nextDiscounts.splice(studentDiscIdx, 1);
        nextPrice = Number((bk.finalPrice / 0.95).toFixed(2));
      } else if (decision === "verified" && studentDiscIdx !== -1) {
        nextDiscounts[studentDiscIdx] = "Tələbə (-5%, Təsdiqləndi)";
      }

      return {
        ...bk,
        finalPrice: nextPrice,
        discountsApplied: nextDiscounts,
        studentCardStatus: decision as StudentCardReviewStatus,
        studentCardNote:
          decision === "verified"
            ? "Admin tərəfindən təsdiqləndi"
            : "Admin tərəfindən rədd edildi",
        updatedAt: new Date().toISOString(),
      };
    });

    await persistBookingsAndLog(
      nextBookings,
      {
        id: `std-${Date.now()}`,
        type: "student_card",
        title:
          decision === "verified" && !blockedByValidation
            ? "Tələbə kartı şəkli təsdiqləndi"
            : "Tələbə kartı uyğun deyil / rədd edildi",
        detail: infoText,
        timestamp: formatTimeNow(),
      },
      `✦ Tələbə Kartı Yoxlaması: ${infoText}.`,
      false
    );
  };

  const upcoming24hBookings = useMemo(() => {
    const now = Date.now();
    const twentyFourHoursMs = 24 * 60 * 60 * 1000;

    return bookings.filter((bk) => {
      if ((bk.status || "Aktiv") === "Ləğv Edildi") return false;
      const firstG = bk.guestsDetails?.[0];
      const targetDate = parseBookingDateTime(firstG?.date, firstG?.timeSlot);
      if (!targetDate) return false;
      const diff = targetDate.getTime() - now;
      return diff > 0 && diff <= twentyFourHoursMs;
    });
  }, [bookings]);

  const sendReminderForBooking = async (bkId: string) => {
    let infoText = "";
    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      const firstG = bk.guestsDetails?.[0];
      infoText = `${bk.branch} · ${firstG?.serviceName || "Seans"} (${
        firstG?.date || ""
      } · ${firstG?.timeSlot || ""}) · Bildiriş: ${formatChannelLabel(
        bk.reminderChannel
      )}`;
      return {
        ...bk,
        reminder24hSent: true,
        updatedAt: new Date().toISOString(),
      };
    });

    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "reminder",
        title: "24 saatlıq xatırlatma bildirişi göndərildi",
        detail: infoText,
        timestamp: formatTimeNow(),
      },
      `✦ 24 Saatlıq Xatırlatma: ${infoText} üçün bildiriş qeydə alındı.`,
      false
    );
  };

  const run24hCheckNow = async () => {
    const unsent = upcoming24hBookings.filter((b) => !b.reminder24hSent);
    if (upcoming24hBookings.length === 0) {
      setAlertBanner(
        "✦ 24 Saatlıq Yoxlama: Hazırda yaxın 24 saat ərzində başlayan aktiv rezervasiya yoxdur."
      );
      return;
    }
    if (unsent.length === 0) {
      setAlertBanner(
        `✦ 24 Saatlıq Yoxlama: Yaxın 24 saatdakı ${upcoming24hBookings.length} rezervasiyanın hamısına artıq xatırlatma göndərilib.`
      );
      return;
    }
    const msg = `✦ 24 Saatlıq Yoxlama: Xatırlatma gözləyən ${unsent.length} rezervasiya aşkarlandı.`;
    setAlertBanner(msg);
    await dispatchOwnerAlert({
      eventType: "reminder",
      title: "24 Saatlıq Xatırlatma Xəbərdarlığı",
      detail: msg,
      openPopupsIfEnabled: false,
    });
    setAlertQueue(readAlertQueue());
  };

  const confirmBooking = async (bkId: string) => {
    let infoText = "";
    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      const firstG = bk.guestsDetails?.[0];
      infoText = `${bk.branch} · ${firstG?.serviceName || "Seans"} (${
        firstG?.date || ""
      } · ${firstG?.timeSlot || ""})`;
      return {
        ...bk,
        status: "Təsdiqləndi" as BookingStatus,
        updatedAt: new Date().toISOString(),
      };
    });

    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "confirm",
        title: "Rezervasiya təsdiqləndi",
        detail: infoText,
        timestamp: formatTimeNow(),
      },
      `✦ Bildiriş: ${infoText} təsdiqləndi.`,
      false
    );
  };

  const startEditingBooking = (bk: SavedBooking) => {
    const firstG = bk.guestsDetails?.[0];
    setEditingId(bk.id);
    setEditDate(firstG?.date || "");
    setEditTime(firstG?.timeSlot || "");
  };

  const saveReschedule = async (bkId: string) => {
    let changedInfo = "";
    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      const updatedGuests = bk.guestsDetails.map((g, idx) =>
        idx === 0
          ? {
              ...g,
              date: editDate || g.date,
              timeSlot: editTime || g.timeSlot,
            }
          : g
      );
      changedInfo = `${bk.branch} · ${
        updatedGuests[0]?.serviceName || "Seans"
      } → ${updatedGuests[0]?.date || ""} saat ${
        updatedGuests[0]?.timeSlot || ""
      }`;
      return {
        ...bk,
        guestsDetails: updatedGuests,
        status: "Vaxt Dəyişdirildi" as BookingStatus,
        reminder24hSent: false,
        updatedAt: new Date().toISOString(),
      };
    });

    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "reschedule",
        title: "Rezervasiya tarix/saatı dəyişdirildi",
        detail: changedInfo,
        timestamp: formatTimeNow(),
      },
      `✧ Bildiriş: Rezervasiya vaxtı yeniləndi — ${changedInfo}.`,
      false
    );

    setEditingId(null);
  };

  const cancelBooking = async (bkId: string) => {
    let cancelledInfo = "";
    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      const firstG = bk.guestsDetails?.[0];
      cancelledInfo = `${bk.branch} · ${firstG?.serviceName || "Seans"} (${
        firstG?.date || ""
      } · ${firstG?.timeSlot || ""}) · ${bk.finalPrice} AZN`;
      return {
        ...bk,
        status: "Ləğv Edildi" as BookingStatus,
        updatedAt: new Date().toISOString(),
      };
    });

    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "cancel",
        title: "Rezervasiya ləğv edildi",
        detail: cancelledInfo,
        timestamp: formatTimeNow(),
      },
      `❀ Bildiriş: Rezervasiya ləğv edildi — ${cancelledInfo}.`,
      false
    );
  };

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    localStorage.setItem("rosea_lang", newLang);
  };

  const t = UI_TEXT[lang];

  const stats = useMemo(() => {
    const pendingInquiriesCount = inquiries.filter(
      (i) => i.status !== "answered"
    ).length;
    const avgRating =
      reviews.length > 0
        ? (
            reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) /
            reviews.length
          ).toFixed(1)
        : "0.0";
    return {
      registeredUsers: users.length,
      totalBookings: bookings.length,
      pendingInquiries: pendingInquiriesCount,
      reviewsCount: reviews.length,
      avgRating,
    };
  }, [users, bookings, inquiries, reviews]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((bk) => {
      const currentStatus = bk.status || "Aktiv";
      const matchesStatus = filterTab === "ALL" || currentStatus === filterTab;
      const q = searchText.trim().toLowerCase();
      if (!q) return matchesStatus;
      const inBranch = bk.branch.toLowerCase().includes(q);
      const inCustomer = (bk.customerName || "").toLowerCase().includes(q);
      const inGuests = bk.guestsDetails.some(
        (g) =>
          g.serviceName.toLowerCase().includes(q) ||
          g.specialistName.toLowerCase().includes(q) ||
          g.date.toLowerCase().includes(q)
      );
      return matchesStatus && (inBranch || inCustomer || inGuests);
    });
  }, [bookings, filterTab, searchText]);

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
      onClickCapture={spawnBurst}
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

        .burst-layer {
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
          border: 2px solid #fff4d6;
          box-shadow: 0 0 24px rgba(255, 240, 199, 0.95);
          animation: burstRingAnim 0.88s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-star {
          position: fixed;
          font-size: 1.15rem;
          color: #fff6de;
          text-shadow: 0 0 14px rgba(255, 232, 176, 0.95);
          transform: translate(-50%, -50%);
          animation: burstStarAnim 0.9s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }

        .burst-star.b1 { --tx: -52px; --ty: -46px; --rot: -180deg; }
        .burst-star.b2 { --tx: 54px; --ty: -42px; --rot: 185deg; }
        .burst-star.b3 { --tx: -48px; --ty: 50px; --rot: -195deg; }
        .burst-star.b4 { --tx: 50px; --ty: 50px; --rot: 195deg; }
        .burst-star.b5 { --tx: 0px; --ty: -66px; --rot: 240deg; }
        .burst-star.b6 { --tx: 0px; --ty: 64px; --rot: -220deg; }

        @keyframes burstRingAnim {
          0% { transform: scale(0.25); opacity: 1; }
          100% { transform: scale(6.2); opacity: 0; }
        }

        @keyframes burstStarAnim {
          0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.6) rotate(var(--rot)); opacity: 0; }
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
          transition: transform 0.25s ease;
        }

        .brand-mark:hover { transform: scale(1.06); }
        .brand-mark span { color: var(--gold); }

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
          font-style: normal;
          font-size: 1.08rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 6px 14px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.04);
          border: 1px solid rgba(198, 164, 103, 0.26);
          transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px) scale(1.03);
          background: rgba(198, 164, 103, 0.18);
          border-color: var(--gold-soft);
          box-shadow: 0 6px 18px rgba(198, 164, 103, 0.28);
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

        .admin-stage {
          position: relative;
          min-height: 100vh;
          padding: 104px 3% 42px;
          overflow: hidden;
          background-color: #cfa963;
          background-image:
            radial-gradient(circle at 12% 16%, rgba(255, 247, 218, 0.86), transparent 44%),
            radial-gradient(circle at 88% 18%, rgba(24, 58, 50, 0.42), transparent 48%),
            radial-gradient(circle at 50% 85%, rgba(24, 58, 50, 0.45), transparent 55%),
            repeating-linear-gradient(
              45deg,
              rgba(255, 249, 230, 0.2) 0px,
              rgba(255, 249, 230, 0.2) 1px,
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
          animation: fourPointTwinkle var(--star-dur, 3s) ease-in-out var(--star-delay, 0s) infinite;
        }

        .bg-four-point-star svg {
          filter: drop-shadow(0 0 14px rgba(255, 230, 160, 0.95))
            drop-shadow(0 0 24px rgba(198, 164, 103, 0.8));
        }

        @keyframes fourPointTwinkle {
          0%, 100% {
            opacity: 0.45;
            transform: scale(0.84) rotate(var(--star-rot, 0deg));
          }
          50% {
            opacity: 1;
            transform: scale(1.42) rotate(calc(var(--star-rot, 0deg) + 34deg));
          }
        }

        .lock-gate-wrap {
          position: relative;
          z-index: 2;
          max-width: 520px;
          margin: 50px auto;
          border-radius: 28px;
          padding: 34px 30px;
          background: linear-gradient(155deg, rgba(28, 68, 58, 0.98), rgba(15, 38, 32, 0.99));
          border: 1.5px solid #fff2d2;
          box-shadow:
            0 26px 56px rgba(68, 44, 10, 0.5),
            0 0 38px rgba(230, 202, 148, 0.36);
          text-align: center;
          color: var(--champagne-bg);
          animation: grandRise 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .lock-halo-badge {
          width: 74px;
          height: 74px;
          margin: 0 auto 14px;
          border-radius: 999px;
          background: linear-gradient(135deg, #fff5d6, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #ffffff;
          animation: haloPulse 2.4s ease-in-out infinite;
        }

        @keyframes haloPulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 18px rgba(230, 202, 148, 0.65), 0 0 0 0 rgba(255, 242, 210, 0.45);
          }
          50% {
            transform: scale(1.07);
            box-shadow: 0 0 34px rgba(255, 243, 210, 0.95), 0 0 0 8px rgba(230, 202, 148, 0.12);
          }
        }

        .admin-wrap {
          position: relative;
          z-index: 1;
          max-width: 1420px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 18px;
          animation: grandRise 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .ornate-banner {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          border-radius: 28px;
          padding: 20px 28px;
          background: linear-gradient(135deg, rgba(30, 70, 60, 0.98) 0%, rgba(17, 42, 36, 0.99) 100%);
          border: 1.5px solid #fff2d2;
          box-shadow:
            0 24px 52px rgba(75, 48, 12, 0.45),
            0 0 34px rgba(230, 202, 148, 0.3);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          will-change: transform;
        }

        .ornate-banner::before,
        .panel-box::before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at var(--gx, 50%) var(--gy, 50%),
            rgba(255, 242, 212, 0.22),
            transparent 55%
          );
          pointer-events: none;
          z-index: 1;
        }

        .ornate-banner::after {
          content: "";
          position: absolute;
          top: -65%;
          left: -120%;
          width: 55%;
          height: 230%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 245, 214, 0.4),
            transparent
          );
          transform: rotate(22deg);
          animation: shimmerSweep 3.8s ease-in-out infinite;
          pointer-events: none;
          z-index: 2;
        }

        .ornate-banner > *,
        .panel-box > * {
          position: relative;
          z-index: 3;
        }

        .ornate-script-title {
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.5rem, 4.4vw, 3.8rem);
          font-weight: 400;
          line-height: 1.1;
          background: linear-gradient(
            115deg,
            #fffdf7 0%,
            #f8e2a8 28%,
            #c6a467 52%,
            #fff9e8 78%,
            #e6ca94 100%
          );
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 4px 16px rgba(230, 202, 148, 0.6));
          animation: goldShimmerWave 4s ease-in-out infinite;
        }

        .ornate-italic-sub {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.12rem;
          font-weight: 700;
          color: var(--gold-soft);
          margin-top: 3px;
        }

        .notification-strip {
          padding: 12px 18px;
          border-radius: 18px;
          background: linear-gradient(135deg, #fffdf7, var(--champagne-warm));
          color: var(--emerald-dark);
          border: 1.5px solid #fff2d2;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.22);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          font-size: 0.85rem;
          font-weight: 700;
          animation: bellGlow 2.8s ease-in-out infinite;
        }

        @keyframes bellGlow {
          0%, 100% { box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2), 0 0 12px rgba(230, 202, 148, 0.45); }
          50% { box-shadow: 0 12px 28px rgba(0, 0, 0, 0.26), 0 0 24px rgba(255, 240, 199, 0.85); }
        }

        .stats-row {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
        }

        .stat-tile {
          padding: 15px 16px;
          border-radius: 20px;
          background: linear-gradient(135deg, #fffdf7, var(--sand-gold));
          color: var(--emerald-dark);
          border: 1.5px solid #fff2d2;
          box-shadow: 0 12px 24px rgba(0, 0, 0, 0.22);
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.26s ease;
        }

        .stat-tile:hover {
          transform: translateY(-5px) scale(1.03);
          box-shadow: 0 18px 34px rgba(0, 0, 0, 0.28), 0 0 22px rgba(255, 242, 210, 0.75);
        }

        .stat-big {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.3rem;
          line-height: 1;
        }

        .stat-label {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.08rem;
          font-weight: 700;
          margin-top: 4px;
          color: var(--emerald);
        }

        .channel-settings-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
          margin-bottom: 14px;
        }

        .channel-toggle-box {
          padding: 12px 14px;
          border-radius: 14px;
          background: rgba(10, 26, 22, 0.5);
          border: 1px solid rgba(230, 202, 148, 0.45);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          font-size: 0.8rem;
        }

        .alert-dispatch-card {
          padding: 12px 14px;
          border-radius: 15px;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.45);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .two-col-main {
          display: grid;
          grid-template-columns: 445px 1fr;
          gap: 20px;
          align-items: stretch;
        }

        .col-stack {
          display: flex;
          flex-direction: column;
          gap: 16px;
          height: 100%;
        }

        .panel-box {
          --gx: 50%;
          --gy: 50%;
          position: relative;
          overflow: hidden;
          border-radius: 25px;
          padding: 20px 22px;
          background: linear-gradient(155deg, var(--emerald) 0%, var(--emerald-dark) 100%);
          color: var(--champagne-bg);
          border: 1.5px solid #ffe8b0;
          box-shadow:
            0 20px 44px rgba(70, 46, 12, 0.4),
            0 0 26px rgba(230, 202, 148, 0.22);
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.3s ease;
          will-change: transform;
        }

        .panel-box.fill-grow {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .panel-heading {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.85rem;
          font-weight: 700;
          color: var(--gold-soft);
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          text-shadow: 0 2px 12px rgba(230, 202, 148, 0.35);
        }

        .inquiry-admin-card {
          padding: 13px 14px;
          border-radius: 16px;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.48);
          display: flex;
          flex-direction: column;
          gap: 7px;
          transition: transform 0.22s ease, border-color 0.22s ease;
        }

        .inquiry-admin-card:hover {
          transform: translateX(3px);
          border-color: #fff3d6;
        }

        .owner-reply-row {
          display: flex;
          gap: 8px;
          margin-top: 4px;
        }

        .owner-reply-input {
          flex: 1;
          padding: 7px 11px;
          border-radius: 11px;
          border: 1px solid rgba(230, 202, 148, 0.55);
          background: rgba(10, 26, 22, 0.72);
          color: #fff8e7;
          font-size: 0.8rem;
          outline: none;
        }

        .owner-reply-input:focus {
          border-color: #fff2d4;
          box-shadow: 0 0 0 2px rgba(230, 202, 148, 0.28);
        }

        .log-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .log-card {
          padding: 12px 14px;
          border-radius: 15px;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.45);
          transition: transform 0.22s ease, border-color 0.22s ease;
        }

        .log-card:hover {
          transform: translateX(4px);
          border-color: #fff2d4;
        }

        .log-badge {
          display: inline-block;
          font-size: 0.7rem;
          font-weight: 700;
          padding: 2px 9px;
          border-radius: 999px;
          margin-bottom: 5px;
        }

        .badge-register {
          background: rgba(134, 239, 172, 0.2);
          color: #bbf7d0;
          border: 1px solid rgba(134, 239, 172, 0.45);
        }

        .badge-confirm {
          background: rgba(110, 231, 183, 0.22);
          color: #a7f3d0;
          border: 1px solid rgba(110, 231, 183, 0.5);
        }

        .badge-booking {
          background: rgba(230, 202, 148, 0.22);
          color: #fff3d6;
          border: 1px solid rgba(230, 202, 148, 0.5);
        }

        .badge-reschedule {
          background: rgba(147, 197, 253, 0.2);
          color: #dbeafe;
          border: 1px solid rgba(147, 197, 253, 0.45);
        }

        .badge-cancel {
          background: rgba(252, 165, 165, 0.2);
          color: #fecaca;
          border: 1px solid rgba(252, 165, 165, 0.45);
        }

        .badge-reminder {
          background: rgba(253, 224, 71, 0.22);
          color: #fef08a;
          border: 1px solid rgba(253, 224, 71, 0.5);
        }

        .filter-row {
          display: flex;
          gap: 7px;
          flex-wrap: wrap;
        }

        .filter-pill {
          border: 1px solid rgba(230, 202, 148, 0.48);
          background: rgba(249, 247, 242, 0.07);
          color: var(--champagne-bg);
          border-radius: 999px;
          padding: 6px 13px;
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 0.98rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .filter-pill.active,
        .filter-pill:hover {
          transform: translateY(-1px) scale(1.03);
          background: linear-gradient(135deg, #fff5d6, var(--gold-soft));
          color: var(--emerald-dark);
          border-color: #ffffff;
        }

        .search-box {
          position: relative;
          margin: 12px 0;
        }

        .search-input {
          width: 100%;
          padding: 9px 12px 9px 36px;
          border-radius: 12px;
          border: 1.5px solid rgba(230, 202, 148, 0.62);
          background: var(--champagne-bg);
          color: var(--emerald-dark);
          font-size: 0.84rem;
          font-weight: 600;
          outline: none;
        }

        .booking-card {
          padding: 14px 16px;
          border-radius: 16px;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.48);
          display: flex;
          flex-direction: column;
          gap: 8px;
          transition: transform 0.22s ease, border-color 0.22s ease;
        }

        .booking-card:hover {
          transform: translateY(-2px);
          border-color: #fff3d6;
        }

        .student-card-box {
          margin-top: 4px;
          padding: 10px 12px;
          border-radius: 13px;
          background: rgba(10, 26, 22, 0.48);
          border: 1px solid rgba(230, 202, 148, 0.42);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .action-mini-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 11px;
          border-radius: 999px;
          border: 1px solid rgba(230, 202, 148, 0.6);
          background: rgba(249, 247, 242, 0.12);
          color: #fff5dc;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
          text-decoration: none;
          transition: all 0.22s ease;
        }

        .action-mini-btn:hover {
          transform: scale(1.05);
          background: linear-gradient(135deg, #fff5d6, var(--gold-soft));
          color: var(--emerald-dark);
        }

        .action-mini-btn.danger {
          border-color: rgba(252, 165, 165, 0.6);
          color: #fecaca;
        }

        .action-mini-btn.danger:hover {
          background: #ef4444;
          color: #ffffff;
        }

        .gold-action-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 10px 22px;
          border-radius: 999px;
          border: 1.5px solid #fff5d6;
          background: linear-gradient(135deg, #fff4d6 0%, var(--gold-soft) 50%, var(--gold) 100%);
          color: var(--emerald-dark);
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3), 0 0 20px rgba(230, 202, 148, 0.45);
          transition: all 0.26s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .gold-action-btn:hover {
          transform: translateY(-3px) scale(1.04);
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.36), 0 0 28px rgba(255, 240, 199, 0.85);
        }

        .edit-inline-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          align-items: center;
          padding: 10px;
          border-radius: 12px;
          background: rgba(10, 26, 22, 0.58);
          border: 1px solid rgba(230, 202, 148, 0.45);
        }

        .edit-inline-input {
          padding: 6px 10px;
          border-radius: 9px;
          border: 1px solid var(--gold-soft);
          background: var(--champagne-bg);
          color: var(--emerald-dark);
          font-size: 0.8rem;
          font-weight: 600;
        }

        .users-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 9px;
        }

        .user-box {
          padding: 10px 12px;
          border-radius: 13px;
          background: rgba(10, 26, 22, 0.45);
          border: 1px solid rgba(230, 202, 148, 0.4);
          font-size: 0.79rem;
        }

        .minimal-footer {
          position: relative;
          z-index: 1;
          background: var(--emerald-dark);
          color: var(--sand-gold);
          padding: 18px 4%;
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

        @keyframes grandRise {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes goldShimmerWave {
          0%, 100% { background-position: 0% center; }
          50% { background-position: 100% center; }
        }

        @keyframes shimmerSweep {
          0%, 55% { left: -120%; }
          100% { left: 170%; }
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
          .two-col-main { grid-template-columns: 1fr; }
          .stats-row { grid-template-columns: repeat(2, 1fr); }
        }

        @media (max-width: 640px) {
          .stats-row,
          .users-grid,
          .channel-settings-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="burst-layer" aria-hidden="true">
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            <span
              className="burst-ring"
              style={{ left: `${b.x}px`, top: `${b.y}px` }}
            />
            <span className="burst-star b1" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b2" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b3" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b4" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b5" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-star b6" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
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

      <main className="admin-stage">
        <div className="bg-stars-layer" aria-hidden="true">
          {BG_FOUR_POINT_STARS.map((star) => (
            <div
              key={star.id}
              className="bg-four-point-star"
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

        {!isUnlocked ? (
          <section className="lock-gate-wrap">
            <div className="lock-halo-badge">
              <Lock size={32} />
            </div>

            <h1 className="ornate-script-title" style={{ fontSize: "2.8rem" }}>
              ✦ Şəxsi Admin Girişi ✧
            </h1>

            <p className="ornate-italic-sub" style={{ marginBottom: 18 }}>
              Bu bölmə yalnız sayt sahibinin şəxsi nəzarəti üçündür.
              İstifadəçilər şifrəsiz daxil ola bilməzlər.
            </p>

            <form
              onSubmit={handleUnlockSubmit}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <input
                type="password"
                className="search-input"
                style={{ paddingLeft: 16, textAlign: "center" }}
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="İdarəçi şifrəsini daxil edin..."
                required
              />

              {lockError && (
                <div
                  style={{
                    padding: "9px 12px",
                    borderRadius: 12,
                    background: "rgba(239, 68, 68, 0.2)",
                    border: "1px solid rgba(252, 165, 165, 0.6)",
                    color: "#fecaca",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                  }}
                >
                  {lockError}
                </div>
              )}

              <button type="submit" className="gold-action-btn">
                <Unlock size={16} />
                <span>Paneli Aç</span>
              </button>
            </form>
          </section>
        ) : (
          <div className="admin-wrap">
            <section
              className="ornate-banner"
              style={getCardTiltStyle("banner")}
              onMouseMove={(e) => handleCardMove("banner", e)}
              onMouseLeave={() => handleCardLeave("banner")}
            >
              <div>
                <h1 className="ornate-script-title">✦ {t.pageTitle} ✧</h1>
                <p className="ornate-italic-sub">{t.pageSub}</p>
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
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "8px 15px",
                    borderRadius: 999,
                    background: "rgba(230, 202, 148, 0.16)",
                    border: "1px solid rgba(230, 202, 148, 0.6)",
                    color: "#fff3d6",
                    fontSize: "0.8rem",
                    fontWeight: 700,
                  }}
                >
                  <ShieldCheck size={15} /> Şəxsi Rejim Aktivdir
                </span>

                <button
                  type="button"
                  onClick={handleLockPanel}
                  className="gold-action-btn"
                  style={{ padding: "8px 16px", fontSize: "0.8rem" }}
                >
                  <Lock size={14} /> Kilidlə
                </button>
              </div>
            </section>

            <div className="notification-strip">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <BellRing size={18} style={{ flexShrink: 0 }} />
                <span>{alertBanner}</span>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="action-mini-btn"
                  style={{
                    background: "var(--emerald)",
                    color: "#fff5dc",
                    borderColor: "var(--emerald-dark)",
                  }}
                  onClick={handleTestAllChannels}
                >
                  <Radio size={13} /> Kanalları Yoxla
                </button>
                <button
                  type="button"
                  className="action-mini-btn"
                  style={{
                    background: "var(--emerald)",
                    color: "#fff5dc",
                    borderColor: "var(--emerald-dark)",
                  }}
                  onClick={run24hCheckNow}
                >
                  <Clock size={13} /> 24 Saatı İndi Yoxla (
                  {upcoming24hBookings.length})
                </button>
              </div>
            </div>

            <section className="stats-row">
              <div className="stat-tile">
                <div className="stat-big">{stats.registeredUsers}</div>
                <div className="stat-label">✦ Qeydiyyatdan Keçənlər</div>
              </div>
              <div className="stat-tile">
                <div className="stat-big">{stats.totalBookings}</div>
                <div className="stat-label">✧ Ümumi Rezervasiya</div>
              </div>
              <div className="stat-tile">
                <div className="stat-big">{stats.pendingInquiries}</div>
                <div className="stat-label">✦ Cavab Gözləyən Sorğu</div>
              </div>
              <div className="stat-tile">
                <div className="stat-big">
                  {stats.reviewsCount} ({stats.avgRating}★)
                </div>
                <div className="stat-label">★ Rəylər və Xal</div>
              </div>
            </section>

            <section
              className="panel-box"
              style={getCardTiltStyle("alert-center")}
              onMouseMove={(e) => handleCardMove("alert-center", e)}
              onMouseLeave={() => handleCardLeave("alert-center")}
            >
              <h2 className="panel-heading">
                <Radio size={21} />
                <span>
                  ✦ Real Xəbərdarlıq Mərkəzi: E-poçt · WhatsApp · Brauzer ✧
                </span>
              </h2>

              <div className="channel-settings-grid">
                <label className="channel-toggle-box">
                  <span>
                    <MessageCircle
                      size={15}
                      style={{ display: "inline", marginRight: 6 }}
                    />
                    Yeni hadisədə WhatsApp pəncərəsini avtomatik aç
                  </span>
                  <input
                    type="checkbox"
                    checked={alertConfig.autoOpenWhatsapp}
                    onChange={(e) =>
                      updateAlertConfigField("autoOpenWhatsapp", e.target.checked)
                    }
                  />
                </label>

                <label className="channel-toggle-box">
                  <span>
                    <Mail
                      size={15}
                      style={{ display: "inline", marginRight: 6 }}
                    />
                    Yeni hadisədə E-poçt (`mailto`) pəncərəsini aç
                  </span>
                  <input
                    type="checkbox"
                    checked={alertConfig.autoOpenMailto}
                    onChange={(e) =>
                      updateAlertConfigField("autoOpenMailto", e.target.checked)
                    }
                  />
                </label>
              </div>

              {alertQueue.length === 0 ? (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 13,
                    background: "rgba(249, 247, 242, 0.07)",
                    fontSize: "0.82rem",
                    color: "var(--sand-gold)",
                  }}
                >
                  Hələ göndərilmiş bildiriş qeydi yoxdur. &ldquo;Kanalları Yoxla&rdquo;
                  düyməsini basaraq və ya saytda yeni sorğu/rezervasiya/qeydiyyat
                  edərək E-poçt, WhatsApp və Brauzer bildirişlərini yoxlaya
                  bilərsən.
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    maxHeight: "260px",
                    overflowY: "auto",
                  }}
                >
                  {alertQueue.slice(0, 8).map((al) => (
                    <div key={al.id} className="alert-dispatch-card">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                        }}
                      >
                        <strong style={{ fontSize: "0.84rem", color: "#fff5dc" }}>
                          {al.title}
                        </strong>
                        <span
                          style={{
                            fontSize: "0.72rem",
                            color: "var(--sand-gold)",
                          }}
                        >
                          {al.createdAt} · Brauzer: {al.channels.browser}
                        </span>
                      </div>

                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--champagne-bg)",
                        }}
                      >
                        {al.message}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          gap: 7,
                          flexWrap: "wrap",
                        }}
                      >
                        <a href={al.mailtoUrl} className="action-mini-btn">
                          <Mail size={12} /> E-poçt ({OWNER_EMAIL})
                        </a>
                        <a
                          href={al.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="action-mini-btn"
                        >
                          <ExternalLink size={12} /> WhatsApp
                        </a>
                        <button
                          type="button"
                          className="action-mini-btn"
                          onClick={() =>
                            handleCopyAlertText(
                              `${al.title}\n${al.message}\n${al.createdAt}`
                            )
                          }
                        >
                          <Copy size={12} /> Mətni Kopyala
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section
              className="panel-box"
              style={getCardTiltStyle("reminder")}
              onMouseMove={(e) => handleCardMove("reminder", e)}
              onMouseLeave={() => handleCardLeave("reminder")}
            >
              <h2 className="panel-heading">
                <BellRing size={21} />
                <span>✦ 24 Saat Əvvəlki Rezervasiya Xatırlatması ✧</span>
              </h2>

              {upcoming24hBookings.length === 0 ? (
                <div
                  style={{
                    padding: 13,
                    borderRadius: 14,
                    background: "rgba(249, 247, 242, 0.07)",
                    fontSize: "0.83rem",
                    color: "var(--sand-gold)",
                  }}
                >
                  Hazırda başlama vaxtına 24 saatdan az qalmış aktiv rezervasiya
                  yoxdur. Rezervasiya tarixi və saatı yaxın 24 saat aralığına
                  düşdükdə burada avtomatik görünəcək.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {upcoming24hBookings.map((bk) => {
                    const firstG = bk.guestsDetails?.[0];
                    return (
                      <div
                        key={`rem-${bk.id}`}
                        className="booking-card"
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <div style={{ fontSize: "0.84rem" }}>
                          <b style={{ color: "#fff5dc" }}>
                            {bk.branch} · {firstG?.serviceName || "Seans"}
                          </b>{" "}
                          <span style={{ color: "var(--gold-soft)" }}>
                            — Tarix: {firstG?.date} · Saat: {firstG?.timeSlot} ·
                            Bildiriş: {formatChannelLabel(bk.reminderChannel)}
                          </span>
                        </div>

                        {bk.reminder24hSent ? (
                          <span
                            className="log-badge badge-confirm"
                            style={{ marginBottom: 0 }}
                          >
                            ✓ Xatırlatma Göndərilib
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="action-mini-btn"
                            onClick={() => sendReminderForBooking(bk.id)}
                          >
                            <Send size={13} /> Xatırlatmanı Göndər
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="two-col-main">
              <div className="col-stack">
                <section
                  className="panel-box"
                  style={getCardTiltStyle("inquiries")}
                  onMouseMove={(e) => handleCardMove("inquiries", e)}
                  onMouseLeave={() => handleCardLeave("inquiries")}
                >
                  <h2 className="panel-heading">
                    <MessageSquareReply size={21} />
                    <span>✦ Gələn Sorğular & Cavab ✧</span>
                  </h2>

                  {inquiries.length === 0 ? (
                    <div
                      style={{
                        padding: 13,
                        borderRadius: 14,
                        background: "rgba(249, 247, 242, 0.07)",
                        fontSize: "0.82rem",
                        color: "var(--sand-gold)",
                      }}
                    >
                      Əlaqə səhifəsindən göndərilən sorğular burada toplanır və
                      buradan cavablandırıla bilər.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        maxHeight: "390px",
                        overflowY: "auto",
                      }}
                    >
                      {inquiries.map((inq) => {
                        const isAnswered = inq.status === "answered";
                        const waReplyText = `Salam ${inq.name}, Rosēa salon sorğunuz üzrə cavabımız: ${
                          replyDrafts[inq.id] || inq.ownerReply || ""
                        }`;

                        return (
                          <div key={inq.id} className="inquiry-admin-card">
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                flexWrap: "wrap",
                              }}
                            >
                              <strong
                                style={{ fontSize: "0.86rem", color: "#fff5dc" }}
                              >
                                {inq.name} · {inq.branch}
                              </strong>
                              <span
                                className={`log-badge ${
                                  isAnswered ? "badge-confirm" : "badge-reminder"
                                }`}
                                style={{ marginBottom: 0 }}
                              >
                                {isAnswered ? "Cavablandırıldı" : "Gözləyir"}
                              </span>
                            </div>

                            <div
                              style={{
                                fontSize: "0.75rem",
                                color: "var(--gold-soft)",
                              }}
                            >
                              {inq.phone} · {inq.channel} · {inq.time}
                            </div>

                            <p
                              style={{
                                fontSize: "0.82rem",
                                color: "var(--champagne-bg)",
                                lineHeight: 1.45,
                              }}
                            >
                              {inq.note}
                            </p>

                            {inq.ownerReply && (
                              <div
                                style={{
                                  padding: "7px 10px",
                                  borderRadius: 10,
                                  background: "rgba(230, 202, 148, 0.14)",
                                  borderLeft: "2.5px solid var(--gold-soft)",
                                  fontSize: "0.78rem",
                                  color: "#fff4d8",
                                }}
                              >
                                <b>Sahib Cavabı:</b> {inq.ownerReply}
                              </div>
                            )}

                            <div className="owner-reply-row">
                              <input
                                type="text"
                                className="owner-reply-input"
                                placeholder="Cavabınızı yazın..."
                                value={replyDrafts[inq.id] || ""}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [inq.id]: e.target.value,
                                  }))
                                }
                              />
                              <button
                                type="button"
                                className="action-mini-btn"
                                onClick={() => handleOwnerReply(inq.id)}
                              >
                                <Send size={12} /> Cavabla
                              </button>
                            </div>

                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <a
                                href={`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
                                  waReplyText
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="action-mini-btn"
                              >
                                WhatsApp ilə Göndər
                              </a>
                              <a
                                href={`mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(
                                  `Rosēa Cavab · ${inq.name}`
                                )}&body=${encodeURIComponent(waReplyText)}`}
                                className="action-mini-btn"
                              >
                                E-poçt ilə Göndər
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section
                  className="panel-box"
                  style={getCardTiltStyle("reviews")}
                  onMouseMove={(e) => handleCardMove("reviews", e)}
                  onMouseLeave={() => handleCardLeave("reviews")}
                >
                  <h2 className="panel-heading">
                    <Star size={21} />
                    <span>✦ Müştəri Rəyləri & Xallar ✧</span>
                  </h2>

                  {reviews.length === 0 ? (
                    <div
                      style={{
                        padding: 13,
                        borderRadius: 14,
                        background: "rgba(249, 247, 242, 0.07)",
                        fontSize: "0.82rem",
                        color: "var(--sand-gold)",
                      }}
                    >
                      Hələ müştəri rəyi və ya xalı daxil olmayıb. Saytdakı + Rəy
                      düyməsindən göndərilən rəylər burada görünəcək.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 9,
                        maxHeight: "340px",
                        overflowY: "auto",
                      }}
                    >
                      {reviews.map((rev) => (
                        <div key={rev.id} className="inquiry-admin-card">
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <strong
                              style={{ fontSize: "0.85rem", color: "#fff5dc" }}
                            >
                              {rev.clientName} · {rev.branchName}
                            </strong>
                            <span
                              className="log-badge badge-booking"
                              style={{ marginBottom: 0 }}
                            >
                              {"★".repeat(Math.max(1, Math.min(5, rev.rating)))} (
                              {rev.rating}/5)
                            </span>
                          </div>

                          <div
                            style={{
                              fontSize: "0.73rem",
                              color: "var(--gold-soft)",
                            }}
                          >
                            Səhifə: {rev.sourceLabel || rev.sourcePage || "Sayt"} ·{" "}
                            {rev.status === "read" ? "Oxunub" : "Yeni"}
                          </div>

                          <p
                            style={{
                              fontSize: "0.81rem",
                              color: "var(--champagne-bg)",
                              lineHeight: 1.4,
                            }}
                          >
                            {rev.message}
                          </p>

                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {rev.status !== "read" && (
                              <button
                                type="button"
                                className="action-mini-btn"
                                onClick={() => handleMarkReviewRead(rev.id)}
                              >
                                <Check size={12} /> Oxundu Et
                              </button>
                            )}
                            <button
                              type="button"
                              className="action-mini-btn danger"
                              onClick={() => handleDeleteReview(rev.id)}
                            >
                              <Trash2 size={12} /> Sil
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section
                  className="panel-box"
                  style={getCardTiltStyle("logs")}
                  onMouseMove={(e) => handleCardMove("logs", e)}
                  onMouseLeave={() => handleCardLeave("logs")}
                >
                  <h2 className="panel-heading">
                    <Activity size={21} />
                    <span>✦ Son Hərəkətlər Jurnalı ✧</span>
                  </h2>

                  {logs.length === 0 ? (
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        background: "rgba(249, 247, 242, 0.07)",
                        fontSize: "0.83rem",
                        color: "var(--sand-gold)",
                      }}
                    >
                      Hələ qeydə alınmış istifadəçi hərəkəti yoxdur. Saytda
                      qeydiyyat, sorğu, rəy, rezervasiya, vaxt dəyişmə və ya ləğv
                      etmə olanda burada görünəcək.
                    </div>
                  ) : (
                    <div className="log-list">
                      {logs.slice(0, 6).map((item) => {
                        const badgeClass =
                          item.type === "register"
                            ? "badge-register"
                            : item.type === "confirm" || item.type === "reply"
                            ? "badge-confirm"
                            : item.type === "reschedule"
                            ? "badge-reschedule"
                            : item.type === "cancel"
                            ? "badge-cancel"
                            : item.type === "reminder"
                            ? "badge-reminder"
                            : "badge-booking";

                        const badgeText =
                          item.type === "register"
                            ? "Qeydiyyat"
                            : item.type === "reply"
                            ? "Cavab Yazıldı"
                            : item.type === "inquiry"
                            ? "Yeni Sorğu"
                            : item.type === "review"
                            ? "Yeni Rəy/Xal"
                            : item.type === "student_card"
                            ? "Tələbə Kartı"
                            : item.type === "birthday"
                            ? "Ad Günü"
                            : item.type === "confirm"
                            ? "Təsdiqləndi"
                            : item.type === "reschedule"
                            ? "Vaxt Dəyişikliyi"
                            : item.type === "cancel"
                            ? "Ləğv Edildi"
                            : item.type === "reminder"
                            ? "24 Saat Xatırlatma"
                            : "Yeni Rezervasiya";

                        return (
                          <div key={item.id} className="log-card">
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                              }}
                            >
                              <span className={`log-badge ${badgeClass}`}>
                                {badgeText}
                              </span>
                              <span
                                style={{
                                  fontSize: "0.72rem",
                                  color: "var(--sand-gold)",
                                }}
                              >
                                {item.timestamp}
                              </span>
                            </div>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: "0.86rem",
                                color: "#fff5dc",
                              }}
                            >
                              {item.title}
                            </div>
                            <div
                              style={{
                                fontSize: "0.78rem",
                                color: "var(--sand-gold)",
                                marginTop: 2,
                              }}
                            >
                              {item.detail}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section
                  className="panel-box fill-grow"
                  style={getCardTiltStyle("users")}
                  onMouseMove={(e) => handleCardMove("users", e)}
                  onMouseLeave={() => handleCardLeave("users")}
                >
                  <div>
                    <h2 className="panel-heading">
                      <Users size={21} />
                      <span>✦ Qeydiyyatdan Keçmiş İstifadəçilər ✧</span>
                    </h2>

                    {users.length === 0 ? (
                      <div
                        style={{
                          fontSize: "0.83rem",
                          color: "var(--sand-gold)",
                        }}
                      >
                        Sistemdə hələ əlavə qeydiyyatlı istifadəçi görünmür.
                      </div>
                    ) : (
                      <div className="users-grid">
                        {users.map((u) => {
                          const isBdayToday = isBirthdayMonthDay(u.birthDate);
                          return (
                            <div key={u.id || u.email} className="user-box">
                              <div style={{ fontWeight: 700, color: "#fff4d8" }}>
                                ✦ {u.firstName} {u.lastName}
                              </div>
                              <div
                                style={{
                                  color: "var(--sand-gold)",
                                  marginTop: 2,
                                }}
                              >
                                {u.email}
                              </div>
                              {u.phone && (
                                <div
                                  style={{
                                    color: "var(--gold-soft)",
                                    marginTop: 2,
                                  }}
                                >
                                  {u.phone}
                                </div>
                              )}
                              {u.birthDate && (
                                <div
                                  style={{
                                    color: "var(--sand-gold)",
                                    marginTop: 2,
                                  }}
                                >
                                  Doğum: {u.birthDate}{" "}
                                  {isBdayToday ? "· 🎂 Ad günü (-10%)" : ""}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <div className="col-stack">
                <section
                  className="panel-box fill-grow"
                  style={getCardTiltStyle("bookings")}
                  onMouseMove={(e) => handleCardMove("bookings", e)}
                  onMouseLeave={() => handleCardLeave("bookings")}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 10,
                      }}
                    >
                      <h2 className="panel-heading" style={{ marginBottom: 0 }}>
                        <CalendarDays size={21} />
                        <span>✦ Rezervasiyalar və Tarix İdarəsi ✧</span>
                      </h2>

                      <div className="filter-row">
                        {(
                          [
                            "ALL",
                            "Aktiv",
                            "Təsdiqləndi",
                            "Vaxt Dəyişdirildi",
                            "Ləğv Edildi",
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            className={`filter-pill ${
                              filterTab === tab ? "active" : ""
                            }`}
                            onClick={() => setFilterTab(tab)}
                          >
                            {tab === "ALL" ? "Hamısı" : tab}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="search-box">
                      <Search
                        size={15}
                        style={{
                          position: "absolute",
                          left: 12,
                          top: "50%",
                          transform: "translateY(-50%)",
                          color: "var(--gold)",
                        }}
                      />
                      <input
                        type="text"
                        className="search-input"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder="Filial, müştəri, xidmət, usta və ya tarix üzrə axtar..."
                      />
                    </div>

                    {filteredBookings.length === 0 ? (
                      <div
                        style={{
                          padding: 18,
                          borderRadius: 16,
                          background: "rgba(249, 247, 242, 0.07)",
                          color: "var(--sand-gold)",
                          fontSize: "0.85rem",
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <Sparkles size={18} color="#e6ca94" />
                        <span>
                          Bu filtrə uyğun rezervasiya tapılmadı. Qonaqlar
                          rezervasiya etdikcə seçilən tarix və saatlar burada
                          görünəcək.
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 11,
                        }}
                      >
                        {filteredBookings.map((bk) => {
                          const currentStatus = bk.status || "Aktiv";
                          const isEditing = editingId === bk.id;
                          const hasStudentPhoto = Boolean(
                            bk.studentCardImage || bk.studentDocName
                          );
                          const studentBadge = formatStudentStatusBadge(
                            bk.studentCardStatus
                          );
                          const hasBirthdayDiscount = (
                            bk.discountsApplied || []
                          ).some(
                            (d) =>
                              d.toLowerCase().includes("ad günü") ||
                              d.toLowerCase().includes("doğum") ||
                              d.toLowerCase().includes("birthday")
                          );

                          return (
                            <div key={bk.id} className="booking-card">
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  flexWrap: "wrap",
                                  gap: 8,
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: 700,
                                    fontSize: "0.9rem",
                                    color: "#fff4d8",
                                  }}
                                >
                                  ✦{" "}
                                  <MapPin
                                    size={14}
                                    style={{
                                      display: "inline",
                                      marginRight: 4,
                                    }}
                                  />
                                  {bk.branch} · {bk.guestsCount} nəfər ·{" "}
                                  <b>{bk.finalPrice} AZN</b>{" "}
                                  {bk.customerName ? (
                                    <span
                                      style={{
                                        fontSize: "0.78rem",
                                        color: "#fff8e7",
                                      }}
                                    >
                                      · {bk.customerName}
                                    </span>
                                  ) : null}
                                  <span
                                    style={{
                                      fontSize: "0.78rem",
                                      color: "var(--gold-soft)",
                                    }}
                                  >
                                    · Bildiriş:{" "}
                                    {formatChannelLabel(bk.reminderChannel)}
                                  </span>
                                </div>

                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 7,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <span
                                    className={`log-badge ${
                                      currentStatus === "Ləğv Edildi"
                                        ? "badge-cancel"
                                        : currentStatus === "Vaxt Dəyişdirildi"
                                        ? "badge-reschedule"
                                        : currentStatus === "Təsdiqləndi"
                                        ? "badge-confirm"
                                        : "badge-booking"
                                    }`}
                                    style={{ marginBottom: 0 }}
                                  >
                                    {currentStatus}
                                  </span>

                                  {currentStatus !== "Ləğv Edildi" && (
                                    <>
                                      {currentStatus !== "Təsdiqləndi" && (
                                        <button
                                          type="button"
                                          className="action-mini-btn"
                                          onClick={() => confirmBooking(bk.id)}
                                        >
                                          <CheckCircle2 size={13} /> Təsdiqlə
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        className="action-mini-btn"
                                        onClick={() => startEditingBooking(bk)}
                                      >
                                        <Edit3 size={13} /> Vaxtı Dəyiş
                                      </button>

                                      <button
                                        type="button"
                                        className="action-mini-btn danger"
                                        onClick={() => cancelBooking(bk.id)}
                                      >
                                        <XCircle size={13} /> Ləğv Et
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 4,
                                  fontSize: "0.82rem",
                                  color: "var(--champagne-bg)",
                                }}
                              >
                                {bk.guestsDetails.map((gd) => (
                                  <div key={`${bk.id}-${gd.guestNumber}`}>
                                    - <b>{gd.serviceName}</b> —{" "}
                                    {gd.specialistName} ·{" "}
                                    <span
                                      style={{
                                        color: "var(--gold-soft)",
                                        fontWeight: 600,
                                      }}
                                    >
                                      Tarix: {gd.date} ·{" "}
                                      <Clock
                                        size={12}
                                        style={{ display: "inline" }}
                                      />{" "}
                                      Saat: {gd.timeSlot}
                                    </span>
                                  </div>
                                ))}
                              </div>

                              {hasBirthdayDiscount && (
                                <div className="student-card-box">
                                  <div style={{ fontSize: "0.78rem" }}>
                                    <b style={{ color: "#fff5dc" }}>
                                      <Cake
                                        size={14}
                                        style={{
                                          display: "inline",
                                          marginRight: 5,
                                        }}
                                      />
                                      Ad Günü Endirimi (-10%) Tətbiq Edilib
                                    </b>
                                    <div
                                      style={{
                                        color: "var(--sand-gold)",
                                        marginTop: 2,
                                      }}
                                    >
                                      Status:{" "}
                                      {bk.birthdayDiscountConfirmed
                                        ? "Təsdiqləndi"
                                        : "Təsdiq gözləyir"}
                                    </div>
                                  </div>
                                  {!bk.birthdayDiscountConfirmed && (
                                    <button
                                      type="button"
                                      className="action-mini-btn"
                                      onClick={() =>
                                        handleConfirmBirthdayDiscount(bk.id)
                                      }
                                    >
                                      <Check size={13} /> Ad Gününü Təsdiqlə
                                    </button>
                                  )}
                                </div>
                              )}

                              {hasStudentPhoto && (
                                <div className="student-card-box">
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 10,
                                    }}
                                  >
                                    {bk.studentCardImage && (
                                      <img
                                        src={bk.studentCardImage}
                                        alt={
                                          bk.studentDocName || "Tələbə kartı"
                                        }
                                        style={{
                                          width: 86,
                                          height: 54,
                                          borderRadius: 8,
                                          objectFit: "cover",
                                          border: "1px solid var(--gold-soft)",
                                        }}
                                      />
                                    )}
                                    <div style={{ fontSize: "0.78rem" }}>
                                      <div
                                        style={{
                                          fontWeight: 700,
                                          color: "#fff5dc",
                                        }}
                                      >
                                        <GraduationCap
                                          size={14}
                                          style={{
                                            display: "inline",
                                            marginRight: 5,
                                          }}
                                        />
                                        {bk.studentDocName ||
                                          "Tələbə kartı şəkli"}
                                      </div>
                                      <span
                                        className={`log-badge ${studentBadge.className}`}
                                        style={{ marginTop: 4, marginBottom: 0 }}
                                      >
                                        {studentBadge.label}
                                      </span>
                                      {bk.studentCardNote && (
                                        <div
                                          style={{
                                            fontSize: "0.72rem",
                                            color: "var(--sand-gold)",
                                            marginTop: 2,
                                          }}
                                        >
                                          {bk.studentCardNote}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div
                                    style={{
                                      display: "flex",
                                      gap: 7,
                                      flexWrap: "wrap",
                                    }}
                                  >
                                    {bk.studentCardStatus !== "verified" && (
                                      <button
                                        type="button"
                                        className="action-mini-btn"
                                        onClick={() =>
                                          reviewStudentCard(bk.id, "verified")
                                        }
                                      >
                                        <Check size={13} /> Kartı Təsdiqlə
                                      </button>
                                    )}
                                    {bk.studentCardStatus !== "rejected" && (
                                      <button
                                        type="button"
                                        className="action-mini-btn danger"
                                        onClick={() =>
                                          reviewStudentCard(bk.id, "rejected")
                                        }
                                      >
                                        <XCircle size={13} /> Rədd Et
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}

                              {isEditing && (
                                <div className="edit-inline-bar">
                                  <input
                                    type="date"
                                    className="edit-inline-input"
                                    value={editDate}
                                    onChange={(e) => setEditDate(e.target.value)}
                                  />
                                  <input
                                    type="text"
                                    className="edit-inline-input"
                                    value={editTime}
                                    onChange={(e) => setEditTime(e.target.value)}
                                    placeholder="Məs: 15:30"
                                  />
                                  <button
                                    type="button"
                                    className="action-mini-btn"
                                    onClick={() => saveReschedule(bk.id)}
                                  >
                                    <Check size={13} /> Təsdiqlə
                                  </button>
                                  <button
                                    type="button"
                                    className="action-mini-btn danger"
                                    onClick={() => setEditingId(null)}
                                  >
                                    Bağla
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                <section
                  className="panel-box"
                  style={getCardTiltStyle("owner-note")}
                  onMouseMove={(e) => handleCardMove("owner-note", e)}
                  onMouseLeave={() => handleCardLeave("owner-note")}
                >
                  <h2
                    className="panel-heading"
                    style={{ fontSize: "1.6rem", marginBottom: 6 }}
                  >
                    <Database size={19} />
                    <span>✦ Şəxsi İdarəçi Nəzarəti ✧</span>
                  </h2>
                  <p
                    style={{
                      fontSize: "0.84rem",
                      color: "var(--sand-gold)",
                      lineHeight: 1.55,
                    }}
                  >
                    Bütün sorğular, rəylər/xallar, qeydiyyatlar, tələbə kartı
                    şəkilləri, ad günü endirimləri, 24 saatlıq xatırlatmalar və
                    Brauzer + E-poçt + WhatsApp bildiriş axınları birbaşa
                    idarəçi nəzarətində saxlanılır.
                  </p>
                </section>
              </div>
            </div>
          </div>
        )}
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

export default AdminPage;