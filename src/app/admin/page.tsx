"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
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

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

const DEFAULT_ALERT_CONFIG: AlertChannelConfig = {
  autoOpenWhatsapp: false,
  autoOpenMailto: false,
};

const SPARKLE_DOTS = [
  { top: "14%", left: "5%", size: 7, delay: "0s" },
  { top: "24%", left: "94%", size: 8, delay: "1.1s" },
  { top: "44%", left: "2.5%", size: 6, delay: "2.0s" },
  { top: "62%", left: "96%", size: 8, delay: "0.6s" },
  { top: "78%", left: "9%", size: 7, delay: "2.7s" },
  { top: "88%", left: "88%", size: 6, delay: "1.6s" },
  { top: "36%", left: "52%", size: 5, delay: "3.1s" },
];

const LOCALE_MAP: Record<Lang, string> = {
  az: "az-AZ",
  ru: "ru-RU",
  en: "en-US",
  tr: "tr-TR",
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
    menuLabel: string;
    pageTitle: string;
    pageSub: string;
    activeBadge: string;
    lockBtn: string;
    lockTitle: string;
    lockSub: string;
    passPlaceholder: string;
    wrongPass: string;
    unlockBtn: string;
    alertReady: string;
    checkChannels: string;
    hours24: string;
    alertsBtn: string;
    hideBtn: string;
    statsUsers: string;
    statsBookings: string;
    statsPending: string;
    statsReviews: string;
    channelsTitle: string;
    autoWhatsapp: string;
    autoEmail: string;
    noAlerts: string;
    emailBtn: string;
    whatsappBtn: string;
    copyBtn: string;
    copiedMsg: string;
    copyErrMsg: string;
    remindersTitle: string;
    sentBadge: string;
    sendBtn: string;
    sessionFallback: string;
    inquiriesTitle: string;
    noInquiries: string;
    answeredBadge: string;
    pendingBadge: string;
    replyLabel: string;
    replyPlaceholder: string;
    replyBtn: string;
    reviewsTitle: string;
    noReviews: string;
    readBtn: string;
    deleteBtn: string;
    usersTitle: string;
    noUsers: string;
    birthdayTag: string;
    logsTitle: string;
    noLogs: string;
    bookingsTitle: string;
    filterAll: string;
    filterActive: string;
    filterConfirmed: string;
    filterRescheduled: string;
    filterCancelled: string;
    searchPlaceholder: string;
    noBookings: string;
    guestsSuffix: string;
    confirmBtn: string;
    rescheduleBtn: string;
    cancelBtn: string;
    saveBtn: string;
    closeBtn: string;
    birthdayDiscountTitle: string;
    confirmedState: string;
    pendingState: string;
    studentCardFallback: string;
    studentVerified: string;
    studentRejected: string;
    studentPending: string;
    rejectBtn: string;
    chBrowser: string;
    chEmail: string;
    chWhatsapp: string;
    chAll: string;
    testAlertTitle: string;
    testAlertDetail: string;
    testSentPrefix: string;
    noUpcoming24h: string;
    reminderSentSummary: string;
    reminderPendingSummary: string;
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
    menuLabel: "Menyu",
    pageTitle: "Admin Mərkəzi",
    pageSub: "Rezervasiyalar, sorğular, rəylər və bildirişlər",
    activeBadge: "Aktiv",
    lockBtn: "Kilidlə",
    lockTitle: "Admin Girişi",
    lockSub: "Yalnız sayt sahibi üçün şəxsi panel",
    passPlaceholder: "İdarəçi şifrəsi...",
    wrongPass: "Şifrə yanlışdır.",
    unlockBtn: "Paneli Aç",
    alertReady: "Bildiriş kanalları hazırdır: Brauzer, E-poçt və WhatsApp.",
    checkChannels: "Kanalları Yoxla",
    hours24: "24 Saat",
    alertsBtn: "Bildirişlər",
    hideBtn: "Gizlə",
    statsUsers: "İstifadəçilər",
    statsBookings: "Rezervasiyalar",
    statsPending: "Gözləyən Sorğu",
    statsReviews: "Rəylər və Xal",
    channelsTitle: "Bildiriş Kanalları",
    autoWhatsapp: "WhatsApp avtomatik açılsın",
    autoEmail: "E-poçt avtomatik açılsın",
    noAlerts: "Bildiriş qeydi yoxdur.",
    emailBtn: "E-poçt",
    whatsappBtn: "WhatsApp",
    copyBtn: "Kopyala",
    copiedMsg: "Bildiriş mətni kopyalandı.",
    copyErrMsg: "Mətni kopyalamaq mümkün olmadı.",
    remindersTitle: "24 Saatlıq Xatırlatmalar",
    sentBadge: "Göndərilib",
    sendBtn: "Göndər",
    sessionFallback: "Seans",
    inquiriesTitle: "Sorğular",
    noInquiries: "Gələn sorğu yoxdur.",
    answeredBadge: "Cavablandı",
    pendingBadge: "Gözləyir",
    replyLabel: "Cavab",
    replyPlaceholder: "Cavab yazın...",
    replyBtn: "Cavabla",
    reviewsTitle: "Rəylər",
    noReviews: "Rəy daxil olmayıb.",
    readBtn: "Oxundu",
    deleteBtn: "Sil",
    usersTitle: "İstifadəçilər",
    noUsers: "Qeydiyyatlı istifadəçi yoxdur.",
    birthdayTag: "Ad günü",
    logsTitle: "Son Hərəkətlər",
    noLogs: "Hərəkət yoxdur.",
    bookingsTitle: "Rezervasiyalar",
    filterAll: "Hamısı",
    filterActive: "Aktiv",
    filterConfirmed: "Təsdiqləndi",
    filterRescheduled: "Vaxt Dəyişdirildi",
    filterCancelled: "Ləğv Edildi",
    searchPlaceholder: "Filial, müştəri, xidmət və ya tarix üzrə axtar...",
    noBookings: "Uyğun rezervasiya tapılmadı.",
    guestsSuffix: "nəfər",
    confirmBtn: "Təsdiqlə",
    rescheduleBtn: "Vaxtı Dəyiş",
    cancelBtn: "Ləğv Et",
    saveBtn: "Yadda Saxla",
    closeBtn: "Bağla",
    birthdayDiscountTitle: "Ad günü (-10%)",
    confirmedState: "Təsdiqləndi",
    pendingState: "Gözləyir",
    studentCardFallback: "Tələbə kartı",
    studentVerified: "Təsdiqləndi (-5%)",
    studentRejected: "Rədd edildi",
    studentPending: "Gözləyir",
    rejectBtn: "Rədd Et",
    chBrowser: "Brauzer",
    chEmail: "E-poçt",
    chWhatsapp: "WhatsApp",
    chAll: "Hamısı",
    testAlertTitle: "Test Xəbərdarlığı",
    testAlertDetail: "Brauzer, E-poçt və WhatsApp kanalları yoxlandı.",
    testSentPrefix: "Test göndərildi",
    noUpcoming24h: "Yaxın 24 saatda aktiv rezervasiya yoxdur.",
    reminderSentSummary: "Yaxın 24 saatdakı rezervasiyalara xatırlatma göndərilib:",
    reminderPendingSummary: "Xatırlatma gözləyən rezervasiya sayı:",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
    nav: {
      home: "Главная",
      salons: "Салоны",
      services: "Услуги",
      specialists: "Специалисты",
      cards: "VIP и Карты",
      guide: "Гид",
      contact: "Контакты",
    },
    account: "Кабинет",
    menuLabel: "Меню",
    pageTitle: "Центр Админа",
    pageSub: "Бронирования, запросы, отзывы и оповещения",
    activeBadge: "Активно",
    lockBtn: "Закрыть",
    lockTitle: "Вход Админа",
    lockSub: "Личная панель только для владельца",
    passPlaceholder: "Пароль администратора...",
    wrongPass: "Неверный пароль.",
    unlockBtn: "Открыть",
    alertReady: "Каналы готовы: Браузер, Email и WhatsApp.",
    checkChannels: "Проверить",
    hours24: "24 Часа",
    alertsBtn: "Оповещения",
    hideBtn: "Скрыть",
    statsUsers: "Клиенты",
    statsBookings: "Брони",
    statsPending: "Ожидают",
    statsReviews: "Отзывы и Балл",
    channelsTitle: "Каналы Оповещений",
    autoWhatsapp: "Авто-открытие WhatsApp",
    autoEmail: "Авто-открытие Email",
    noAlerts: "Оповещений пока нет.",
    emailBtn: "Email",
    whatsappBtn: "WhatsApp",
    copyBtn: "Копия",
    copiedMsg: "Текст уведомления скопирован.",
    copyErrMsg: "Не удалось скопировать текст.",
    remindersTitle: "Напоминания за 24ч",
    sentBadge: "Отправлено",
    sendBtn: "Отправить",
    sessionFallback: "Сеанс",
    inquiriesTitle: "Запросы",
    noInquiries: "Входящих запросов нет.",
    answeredBadge: "Ответ дан",
    pendingBadge: "Ожидает",
    replyLabel: "Ответ",
    replyPlaceholder: "Введите ответ...",
    replyBtn: "Ответить",
    reviewsTitle: "Отзывы",
    noReviews: "Отзывов пока нет.",
    readBtn: "Прочитано",
    deleteBtn: "Удалить",
    usersTitle: "Клиенты",
    noUsers: "Зарегистрированных клиентов нет.",
    birthdayTag: "День рожд.",
    logsTitle: "Журнал Действий",
    noLogs: "Действий пока нет.",
    bookingsTitle: "Бронирования",
    filterAll: "Все",
    filterActive: "Активно",
    filterConfirmed: "Подтверждено",
    filterRescheduled: "Перенесено",
    filterCancelled: "Отменено",
    searchPlaceholder: "Поиск по филиалу, клиенту, услуге или дате...",
    noBookings: "Подходящих броней не найдено.",
    guestsSuffix: "гостей",
    confirmBtn: "Подтвердить",
    rescheduleBtn: "Перенести",
    cancelBtn: "Отменить",
    saveBtn: "Сохранить",
    closeBtn: "Закрыть",
    birthdayDiscountTitle: "День рожд. (-10%)",
    confirmedState: "Подтверждено",
    pendingState: "Ожидает",
    studentCardFallback: "Студ. билет",
    studentVerified: "Одобрено (-5%)",
    studentRejected: "Отклонено",
    studentPending: "Ожидает",
    rejectBtn: "Отклонить",
    chBrowser: "Браузер",
    chEmail: "Email",
    chWhatsapp: "WhatsApp",
    chAll: "Все",
    testAlertTitle: "Тест Уведомления",
    testAlertDetail: "Проверены каналы Браузера, Email и WhatsApp.",
    testSentPrefix: "Тест отправлен",
    noUpcoming24h: "В ближайшие 24 часа активных броней нет.",
    reminderSentSummary: "Напоминания за 24ч отправлены для броней:",
    reminderPendingSummary: "Ожидают напоминания броней:",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  en: {
    nav: {
      home: "Home",
      salons: "Salons",
      services: "Services",
      specialists: "Specialists",
      cards: "VIP & Cards",
      guide: "Guide",
      contact: "Contact",
    },
    account: "Account",
    menuLabel: "Menu",
    pageTitle: "Admin Hub",
    pageSub: "Bookings, inquiries, reviews, and alert controls",
    activeBadge: "Active",
    lockBtn: "Lock",
    lockTitle: "Admin Access",
    lockSub: "Private owner workspace only",
    passPlaceholder: "Admin passcode...",
    wrongPass: "Invalid passcode.",
    unlockBtn: "Unlock",
    alertReady: "Alert channels ready: Browser, Email, and WhatsApp.",
    checkChannels: "Test Channels",
    hours24: "24 Hours",
    alertsBtn: "Alerts",
    hideBtn: "Hide",
    statsUsers: "Users",
    statsBookings: "Bookings",
    statsPending: "Pending",
    statsReviews: "Reviews & Avg",
    channelsTitle: "Alert Channels",
    autoWhatsapp: "Auto-open WhatsApp",
    autoEmail: "Auto-open Email",
    noAlerts: "No alerts recorded yet.",
    emailBtn: "Email",
    whatsappBtn: "WhatsApp",
    copyBtn: "Copy",
    copiedMsg: "Alert text copied.",
    copyErrMsg: "Could not copy text.",
    remindersTitle: "24h Reminders",
    sentBadge: "Sent",
    sendBtn: "Send",
    sessionFallback: "Session",
    inquiriesTitle: "Inquiries",
    noInquiries: "No inquiries yet.",
    answeredBadge: "Answered",
    pendingBadge: "Pending",
    replyLabel: "Reply",
    replyPlaceholder: "Write a reply...",
    replyBtn: "Reply",
    reviewsTitle: "Reviews",
    noReviews: "No reviews yet.",
    readBtn: "Mark Read",
    deleteBtn: "Delete",
    usersTitle: "Users",
    noUsers: "No registered users yet.",
    birthdayTag: "Birthday",
    logsTitle: "Activity Log",
    noLogs: "No activity yet.",
    bookingsTitle: "Bookings",
    filterAll: "All",
    filterActive: "Aktiv",
    filterConfirmed: "Təsdiqləndi",
    filterRescheduled: "Vaxt Dəyişdirildi",
    filterCancelled: "Ləğv Edildi",
    searchPlaceholder: "Search branch, client, service, or date...",
    noBookings: "No matching bookings found.",
    guestsSuffix: "guests",
    confirmBtn: "Confirm",
    rescheduleBtn: "Reschedule",
    cancelBtn: "Cancel",
    saveBtn: "Save",
    closeBtn: "Close",
    birthdayDiscountTitle: "Birthday (-10%)",
    confirmedState: "Confirmed",
    pendingState: "Pending",
    studentCardFallback: "Student ID",
    studentVerified: "Verified (-5%)",
    studentRejected: "Rejected",
    studentPending: "Pending",
    rejectBtn: "Reject",
    chBrowser: "Browser",
    chEmail: "Email",
    chWhatsapp: "WhatsApp",
    chAll: "All",
    testAlertTitle: "Test Alert",
    testAlertDetail: "Browser, Email, and WhatsApp channels verified.",
    testSentPrefix: "Test sent",
    noUpcoming24h: "No active bookings in the next 24 hours.",
    reminderSentSummary: "24h reminders sent for bookings:",
    reminderPendingSummary: "Bookings awaiting reminder:",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  tr: {
    nav: {
      home: "Ana Sayfa",
      salons: "Salonlar",
      services: "Hizmetler",
      specialists: "Uzmanlar",
      cards: "VIP & Kartlar",
      guide: "Rehber",
      contact: "İletişim",
    },
    account: "Hesabım",
    menuLabel: "Menü",
    pageTitle: "Admin Merkezi",
    pageSub: "Rezervasyonlar, talepler, yorumlar ve bildirimler",
    activeBadge: "Aktif",
    lockBtn: "Kilitle",
    lockTitle: "Admin Girişi",
    lockSub: "Yalnızca site sahibi için özel panel",
    passPlaceholder: "Yönetici şifresi...",
    wrongPass: "Şifre hatalı.",
    unlockBtn: "Paneli Aç",
    alertReady: "Bildirim kanalları hazır: Tarayıcı, E-posta ve WhatsApp.",
    checkChannels: "Kanalları Test Et",
    hours24: "24 Saat",
    alertsBtn: "Bildirimler",
    hideBtn: "Gizle",
    statsUsers: "Kullanıcılar",
    statsBookings: "Rezervasyon",
    statsPending: "Bekleyen",
    statsReviews: "Yorum & Puan",
    channelsTitle: "Bildirim Kanalları",
    autoWhatsapp: "WhatsApp otomatik açılsın",
    autoEmail: "E-posta otomatik açılsın",
    noAlerts: "Bildirim kaydı yok.",
    emailBtn: "E-posta",
    whatsappBtn: "WhatsApp",
    copyBtn: "Kopyala",
    copiedMsg: "Bildirim metni kopyalandı.",
    copyErrMsg: "Metin kopyalanamadı.",
    remindersTitle: "24 Saatlik Hatırlatmalar",
    sentBadge: "Gönderildi",
    sendBtn: "Gönder",
    sessionFallback: "Seans",
    inquiriesTitle: "Talepler",
    noInquiries: "Gelen talep yok.",
    answeredBadge: "Yanıtlandı",
    pendingBadge: "Bekliyor",
    replyLabel: "Yanıt",
    replyPlaceholder: "Yanıt yazın...",
    replyBtn: "Yanıtla",
    reviewsTitle: "Yorumlar",
    noReviews: "Henüz yorum yok.",
    readBtn: "Okundu",
    deleteBtn: "Sil",
    usersTitle: "Kullanıcılar",
    noUsers: "Kayıtlı kullanıcı yok.",
    birthdayTag: "Doğum günü",
    logsTitle: "Son İşlemler",
    noLogs: "İşlem kaydı yok.",
    bookingsTitle: "Rezervasyonlar",
    filterAll: "Tümü",
    filterActive: "Aktiv",
    filterConfirmed: "Təsdiqləndi",
    filterRescheduled: "Vaxt Dəyişdirildi",
    filterCancelled: "Ləğv Edildi",
    searchPlaceholder: "Şube, müşteri, hizmet veya tarihe göre ara...",
    noBookings: "Uygun rezervasyon bulunamadı.",
    guestsSuffix: "kişi",
    confirmBtn: "Onayla",
    rescheduleBtn: "Saat Değiştir",
    cancelBtn: "İptal Et",
    saveBtn: "Kaydet",
    closeBtn: "Kapat",
    birthdayDiscountTitle: "Doğum günü (-10%)",
    confirmedState: "Onaylandı",
    pendingState: "Bekliyor",
    studentCardFallback: "Öğrenci kartı",
    studentVerified: "Onaylandı (-5%)",
    studentRejected: "Reddedildi",
    studentPending: "Bekliyor",
    rejectBtn: "Reddet",
    chBrowser: "Tarayıcı",
    chEmail: "E-posta",
    chWhatsapp: "WhatsApp",
    chAll: "Tümü",
    testAlertTitle: "Test Uyarısı",
    testAlertDetail: "Tarayıcı, E-posta ve WhatsApp kanalları kontrol edildi.",
    testSentPrefix: "Test gönderildi",
    noUpcoming24h: "Önümüzdeki 24 saatte aktif rezervasyon yok.",
    reminderSentSummary: "24 saatlik hatırlatma gönderilen rezervasyon:",
    reminderPendingSummary: "Hatırlatma bekleyen rezervasyon:",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

function formatStatusLabel(status: BookingStatus, lang: Lang): string {
  const dict = UI_TEXT[lang];
  if (status === "Təsdiqləndi") return dict.confirmedState;
  if (status === "Vaxt Dəyişdirildi") return dict.rescheduleBtn;
  if (status === "Ləğv Edildi") return dict.studentRejected;
  return dict.activeBadge;
}

function formatTimeNow(lang: Lang): string {
  return new Date().toLocaleString(LOCALE_MAP[lang], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function safeFormatDate(dateStr: string | undefined, lang: Lang, fallback: string): string {
  if (!dateStr) return fallback;
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime())
    ? dateStr
    : parsed.toLocaleString(LOCALE_MAP[lang]);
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
  lang: Lang;
  openPopupsIfEnabled?: boolean;
}): Promise<OwnerAlertDispatch> {
  const cfg = getAlertConfig();
  const stamp = formatTimeNow(params.lang);
  const fullText = `Rosēa Admin Alert\n${params.title}\n${params.detail}\n${stamp}`;

  const whatsappUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(
    fullText
  )}`;
  const mailtoUrl = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(
    `Rosēa: ${params.title}`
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
    createdAt: stamp,
    channels: {
      browser: browserStatus,
      email: cfg.autoOpenMailto ? "sent" : "ready",
      whatsapp: cfg.autoOpenWhatsapp ? "sent" : "ready",
    },
    whatsappUrl,
    mailtoUrl,
  };

  writeAlertQueue([dispatchItem, ...readAlertQueue()]);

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
    if (typeof window === "undefined") return [];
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
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(ADMIN_REVIEWS_KEY, JSON.stringify(items));
      localStorage.setItem(OWNER_REVIEWS_KEY, JSON.stringify(items));
      window.dispatchEvent(new Event("rosea-reviews-updated"));
    } catch {
      // ignore
    }
  },
};

function removeStudentDiscountPrice(booking: SavedBooking): {
  nextPrice: number;
  nextDiscounts: string[];
  removed: boolean;
} {
  const nextDiscounts = [...(booking.discountsApplied || [])];
  const studentDiscIdx = nextDiscounts.findIndex((d) =>
    d.toLowerCase().includes("tələbə")
  );
  if (studentDiscIdx === -1) {
    return { nextPrice: booking.finalPrice, nextDiscounts, removed: false };
  }
  nextDiscounts.splice(studentDiscIdx, 1);

  const subtotal = (booking.guestsDetails || []).reduce(
    (sum, g) => sum + (Number(g.price) || 0),
    0
  );
  const hasBirthday = nextDiscounts.some(
    (d) =>
      d.toLowerCase().includes("ad günü") ||
      d.toLowerCase().includes("doğum") ||
      d.toLowerCase().includes("birthday")
  );
  const recalculated =
    subtotal > 0
      ? Number((subtotal * (hasBirthday ? 0.9 : 1)).toFixed(2))
      : Number((booking.finalPrice / 0.95).toFixed(2));

  return { nextPrice: recalculated, nextDiscounts, removed: true };
}

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

function isLikelyStudentCard(
  docName?: string,
  imageDataUrl?: string
): { valid: boolean; reason: string } {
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
    return { valid: false, reason: "Invalid photo" };
  }
  const isImageData =
    typeof imageDataUrl === "string" &&
    (imageDataUrl.startsWith("data:image/jpeg") ||
      imageDataUrl.startsWith("data:image/jpg") ||
      imageDataUrl.startsWith("data:image/png") ||
      imageDataUrl.startsWith("data:image/webp"));
  if (!isImageData && !cleanName) {
    return { valid: false, reason: "Missing ID" };
  }
  return { valid: true, reason: "Pending" };
}

function formatChannelLabel(ch: ReminderChannel | undefined, lang: Lang): string {
  const dict = UI_TEXT[lang];
  if (ch === "email") return dict.chEmail;
  if (ch === "sms_whatsapp") return dict.chWhatsapp;
  if (ch === "all") return dict.chAll;
  return dict.chBrowser;
}

function formatStudentStatusBadge(
  status: StudentCardReviewStatus | undefined,
  lang: Lang
): { label: string; className: string } {
  const dict = UI_TEXT[lang];
  if (status === "verified") {
    return { label: dict.studentVerified, className: "badge-confirm" };
  }
  if (status === "rejected") {
    return { label: dict.studentRejected, className: "badge-cancel" };
  }
  return { label: dict.studentPending, className: "badge-reminder" };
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
  return Number.isNaN(candidate.getTime()) ? null : candidate;
}

export function AdminPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [lockError, setLockError] = useState("");

  const [bursts, setBursts] = useState<ClickBurst[]>([]);

  const [alertBanner, setAlertBanner] = useState<string>(
    UI_TEXT.az.alertReady
  );

  const [alertConfig, setAlertConfig] = useState<AlertChannelConfig>(
    DEFAULT_ALERT_CONFIG
  );
  const [alertQueue, setAlertQueue] = useState<OwnerAlertDispatch[]>([]);
  const [showAlerts, setShowAlerts] = useState(false);

  const [users, setUsers] = useState<RoseaUser[]>([]);
  const [bookings, setBookings] = useState<SavedBooking[]>([]);
  const [inquiries, setInquiries] = useState<OwnerInquiry[]>([]);
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);

  const [filterTab, setFilterTab] = useState<"ALL" | BookingStatus>("ALL");
  const [searchText, setSearchText] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>("");
  const [editTime, setEditTime] = useState<string>("");

  const langBoxRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const logsRef = useRef<ActivityLogItem[]>([]);
  const syncInFlightRef = useRef(false);
  const burstTimersRef = useRef<Set<number>>(new Set());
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

  useEffect(() => {
    logsRef.current = logs;
  }, [logs]);

  useEffect(() => {
    return () => {
      burstTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      burstTimersRef.current.clear();
    };
  }, []);

  const spawnBurst = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-10), { id, x, y }]);
    const timer = window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
      burstTimersRef.current.delete(timer);
    }, 760);
    burstTimersRef.current.add(timer);
  };

  const readInquiriesFromStorage = (): OwnerInquiry[] => {
    if (typeof window === "undefined") return [];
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
      localStorage.setItem(STORAGE_ADMIN_INBOX_KEY, JSON.stringify(nextInquiries));
      localStorage.setItem(STORAGE_INQUIRIES_KEY, JSON.stringify(nextInquiries));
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
      let nextDiscounts = [...(b.discountsApplied || [])];

      if (hasCard && nextStatus === "pending_admin") {
        const check = isLikelyStudentCard(b.studentDocName, b.studentCardImage);
        if (!check.valid) {
          nextStatus = "rejected";
          nextNote = check.reason;
          autoRejectedCount += 1;

          const removed = removeStudentDiscountPrice({
            ...b,
            discountsApplied: nextDiscounts,
          });
          if (removed.removed) {
            nextDiscounts = removed.nextDiscounts;
            nextPrice = removed.nextPrice;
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
        guestsDetails: Array.isArray(b.guestsDetails) ? b.guestsDetails : [],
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

  const appendLogAndAlert = useCallback(
    async (
      newLog: ActivityLogItem,
      alertText?: string,
      openPopups = false
    ) => {
      const nextLogs = [newLog, ...logsRef.current];
      logsRef.current = nextLogs;
      setLogs(nextLogs);
      try {
        localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(nextLogs));
      } catch {
        // ignore
      }

      if (alertText) {
        setAlertBanner(alertText);
        await dispatchOwnerAlert({
          eventType: newLog.type,
          title: newLog.title,
          detail: newLog.detail,
          lang,
          openPopupsIfEnabled: openPopups,
        });
        setAlertQueue(readAlertQueue());
      }
    },
    [lang]
  );

  const persistBookingsAndLog = useCallback(
    async (
      nextBookings: SavedBooking[],
      newLog?: ActivityLogItem,
      alertText?: string,
      openPopups = false
    ) => {
      setBookings(nextBookings);
      try {
        localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(nextBookings));
      } catch {
        // ignore
      }

      if (newLog) {
        await appendLogAndAlert(newLog, alertText, openPopups);
      } else if (alertText) {
        setAlertBanner(alertText);
        await dispatchOwnerAlert({
          eventType: "booking",
          title: UI_TEXT[lang].bookingsTitle,
          detail: alertText,
          lang,
          openPopupsIfEnabled: openPopups,
        });
        setAlertQueue(readAlertQueue());
      }
    },
    [appendLogAndAlert, lang]
  );

  useEffect(() => {
    const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
    const activeLang: Lang = savedLang && UI_TEXT[savedLang] ? savedLang : "az";
    setLang(activeLang);
    setAlertBanner(UI_TEXT[activeLang].alertReady);

    if (sessionStorage.getItem("rosea_admin_unlocked") === "true") {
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
          localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(loadedBookings));
        }
      } catch {
        // ignore
      }
    }

    const loadedInquiries = readInquiriesFromStorage();
    setInquiries(loadedInquiries);

    const loadedReviews = roseaCloudBridge.readReviews();
    setReviews(loadedReviews);

    seenIdsRef.current.users = new Set(loadedUsers.map((u) => u.id || u.email));
    seenIdsRef.current.bookings = new Set(loadedBookings.map((b) => b.id));
    seenIdsRef.current.inquiries = new Set(loadedInquiries.map((i) => i.id));
    seenIdsRef.current.reviews = new Set(loadedReviews.map((r) => r.id));
    seenIdsRef.current.initialized = true;

    const rawLogs = localStorage.getItem(STORAGE_LOGS_KEY);
    if (rawLogs) {
      try {
        const parsedLogs = JSON.parse(rawLogs) as ActivityLogItem[];
        logsRef.current = parsedLogs;
        setLogs(parsedLogs);
      } catch {
        // ignore
      }
    } else {
      const initialLogs: ActivityLogItem[] = [];
      loadedReviews.forEach((rev) => {
        initialLogs.push({
          id: `rev-${rev.id}`,
          type: "review",
          title: `${rev.rating}★ · ${rev.clientName}`,
          detail: `${rev.branchName} · ${rev.message}`,
          timestamp: safeFormatDate(rev.createdAt, activeLang, formatTimeNow(activeLang)),
        });
      });
      loadedInquiries.forEach((inq) => {
        initialLogs.push({
          id: `inq-${inq.id}`,
          type: inq.status === "answered" ? "reply" : "inquiry",
          title: `${inq.name} (${inq.branch})`,
          detail: inq.note,
          timestamp: inq.time || formatTimeNow(activeLang),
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
          title: `${bk.branch}`,
          detail: firstG
            ? `${firstG.serviceName} · ${firstG.date} ${firstG.timeSlot} · ${bk.finalPrice} AZN`
            : `${bk.finalPrice} AZN`,
          timestamp: safeFormatDate(bk.createdAt, activeLang, formatTimeNow(activeLang)),
        });
      });
      logsRef.current = initialLogs;
      setLogs(initialLogs);
      if (initialLogs.length > 0) {
        localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(initialLogs));
      }
    }

    const syncFromStorage = async (ev?: Event) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      try {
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
                  const detail = `${u.firstName} ${u.lastName} · ${u.email}`;
                  await dispatchOwnerAlert({
                    eventType: "register",
                    title: UI_TEXT[activeLang].statsUsers,
                    detail,
                    lang: activeLang,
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
              localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(res.normalized));
            }
          } catch {
            // ignore
          }
        }

        const nextInq = readInquiriesFromStorage();
        setInquiries(nextInq);

        const nextReviews = roseaCloudBridge.readReviews();
        setReviews(nextReviews);
        if (
          ev instanceof CustomEvent &&
          ev.type === "rosea:new-review" &&
          ev.detail
        ) {
          const detailRev = ev.detail as AdminReviewItem;
          if (!seenIdsRef.current.reviews.has(detailRev.id)) {
            seenIdsRef.current.reviews.add(detailRev.id);
            await dispatchOwnerAlert({
              eventType: "review",
              title: `${detailRev.rating}★ · ${detailRev.clientName}`,
              detail: `${detailRev.branchName} · ${detailRev.message}`,
              lang: activeLang,
              openPopupsIfEnabled: true,
            });
          }
        }

        const lRaw = localStorage.getItem(STORAGE_LOGS_KEY);
        if (lRaw) {
          try {
            const parsedLogs = JSON.parse(lRaw) as ActivityLogItem[];
            logsRef.current = parsedLogs;
            setLogs(parsedLogs);
          } catch {
            // ignore
          }
        }

        setAlertQueue(readAlertQueue());
      } finally {
        syncInFlightRef.current = false;
      }
    };

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("rosea_owner_bridge");
      channelRef.current = bc;
      bc.onmessage = (ev) => {
        if (ev.data?.type === "SYNC_INQUIRIES" && Array.isArray(ev.data.items)) {
          setInquiries(ev.data.items);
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

  const t = UI_TEXT[lang];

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
      title: t.testAlertTitle,
      detail: t.testAlertDetail,
      lang,
      openPopupsIfEnabled: false,
    });
    setAlertQueue(readAlertQueue());
    setAlertBanner(`${t.testSentPrefix} (${item.createdAt}) · ${item.channels.browser}`);
  };

  const handleCopyAlertText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setAlertBanner(t.copiedMsg);
    } catch {
      setAlertBanner(t.copyErrMsg);
    }
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === ADMIN_PASSCODE) {
      setIsUnlocked(true);
      setLockError("");
      setPassInput("");
      sessionStorage.setItem("rosea_admin_unlocked", "true");
    } else {
      setLockError(t.wrongPass);
    }
  };

  const handleLockPanel = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem("rosea_admin_unlocked");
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
        repliedAt: formatTimeNow(lang),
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
          title: `${targetInq.name}`,
          detail: draft,
          timestamp: formatTimeNow(lang),
        },
        `${t.replyLabel}: ${targetInq.name}`,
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
  };

  const handleDeleteReview = (revId: string) => {
    const updated = reviews.filter((r) => r.id !== revId);
    setReviews(updated);
    roseaCloudBridge.writeReviews(updated);
  };

  const handleConfirmBirthdayDiscount = async (bkId: string) => {
    const target = bookings.find((b) => b.id === bkId);
    if (!target) return;
    const nextBookings = bookings.map((bk) =>
      bk.id === bkId
        ? { ...bk, birthdayDiscountConfirmed: true, updatedAt: new Date().toISOString() }
        : bk
    );
    await persistBookingsAndLog(
      nextBookings,
      {
        id: `bday-${Date.now()}`,
        type: "birthday",
        title: t.birthdayDiscountTitle,
        detail: target.branch,
        timestamp: formatTimeNow(lang),
      },
      `${t.birthdayDiscountTitle} · ${target.branch}`,
      false
    );
  };

  const reviewStudentCard = async (
    bkId: string,
    decision: "verified" | "rejected"
  ) => {
    const target = bookings.find((b) => b.id === bkId);
    if (!target) return;

    const docName = target.studentDocName || t.studentCardFallback;
    let effectiveDecision: "verified" | "rejected" = decision;
    let note = decision === "verified" ? t.confirmedState : t.studentRejected;

    if (decision === "verified") {
      const validation = isLikelyStudentCard(target.studentDocName, target.studentCardImage);
      if (!validation.valid) {
        effectiveDecision = "rejected";
        note = validation.reason;
      }
    }

    const nextBookings = bookings.map((bk) => {
      if (bk.id !== bkId) return bk;
      let nextPrice = bk.finalPrice;
      let nextDiscounts = [...(bk.discountsApplied || [])];
      const studentDiscIdx = nextDiscounts.findIndex((d) =>
        d.toLowerCase().includes("tələbə")
      );
      if (effectiveDecision === "rejected") {
        const removed = removeStudentDiscountPrice({ ...bk, discountsApplied: nextDiscounts });
        nextPrice = removed.nextPrice;
        nextDiscounts = removed.nextDiscounts;
      } else if (studentDiscIdx !== -1) {
        nextDiscounts[studentDiscIdx] = t.studentVerified;
      }
      return {
        ...bk,
        finalPrice: nextPrice,
        discountsApplied: nextDiscounts,
        studentCardStatus: effectiveDecision,
        studentCardNote: note,
        updatedAt: new Date().toISOString(),
      };
    });

    await persistBookingsAndLog(
      nextBookings,
      {
        id: `std-${Date.now()}`,
        type: "student_card",
        title: effectiveDecision === "verified" ? t.studentVerified : t.studentRejected,
        detail: `${target.branch} · ${docName}`,
        timestamp: formatTimeNow(lang),
      },
      `${t.studentCardFallback} · ${note}`,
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
    const target = bookings.find((b) => b.id === bkId);
    if (!target) return;
    const firstG = target.guestsDetails?.[0];
    const nextBookings = bookings.map((bk) =>
      bk.id === bkId
        ? { ...bk, reminder24hSent: true, updatedAt: new Date().toISOString() }
        : bk
    );
    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "reminder",
        title: t.remindersTitle,
        detail: `${target.branch} · ${firstG?.serviceName || t.sessionFallback}`,
        timestamp: formatTimeNow(lang),
      },
      `${t.sentBadge} · ${target.branch}`,
      false
    );
  };

  const run24hCheckNow = async () => {
    const unsent = upcoming24hBookings.filter((b) => !b.reminder24hSent);
    if (upcoming24hBookings.length === 0) {
      setAlertBanner(t.noUpcoming24h);
      return;
    }
    const msg =
      unsent.length === 0
        ? `${t.reminderSentSummary} ${upcoming24hBookings.length}`
        : `${t.reminderPendingSummary} ${unsent.length}`;
    setAlertBanner(msg);
  };

  const confirmBooking = async (bkId: string) => {
    const target = bookings.find((b) => b.id === bkId);
    if (!target) return;
    const nextBookings = bookings.map((bk) =>
      bk.id === bkId
        ? { ...bk, status: "Təsdiqləndi" as BookingStatus, updatedAt: new Date().toISOString() }
        : bk
    );
    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "confirm",
        title: t.confirmedState,
        detail: target.branch,
        timestamp: formatTimeNow(lang),
      },
      `${t.confirmedState} · ${target.branch}`,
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
    const target = bookings.find((b) => b.id === bkId);
    if (!target) return;
    const updatedGuests = (target.guestsDetails || []).map((g, idx) =>
      idx === 0 ? { ...g, date: editDate || g.date, timeSlot: editTime || g.timeSlot } : g
    );
    const nextBookings = bookings.map((bk) =>
      bk.id === bkId
        ? {
            ...bk,
            guestsDetails: updatedGuests,
            status: "Vaxt Dəyişdirildi" as BookingStatus,
            reminder24hSent: false,
            updatedAt: new Date().toISOString(),
          }
        : bk
    );
    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "reschedule",
        title: t.rescheduleBtn,
        detail: `${target.branch} · ${updatedGuests[0]?.date || ""} ${updatedGuests[0]?.timeSlot || ""}`,
        timestamp: formatTimeNow(lang),
      },
      `${t.saveBtn} · ${target.branch}`,
      false
    );
    setEditingId(null);
  };

  const cancelBooking = async (bkId: string) => {
    const target = bookings.find((b) => b.id === bkId);
    if (!target) return;
    const nextBookings = bookings.map((bk) =>
      bk.id === bkId
        ? { ...bk, status: "Ləğv Edildi" as BookingStatus, updatedAt: new Date().toISOString() }
        : bk
    );
    await persistBookingsAndLog(
      nextBookings,
      {
        id: `log-${Date.now()}`,
        type: "cancel",
        title: t.cancelBtn,
        detail: target.branch,
        timestamp: formatTimeNow(lang),
      },
      `${t.cancelBtn} · ${target.branch}`,
      false
    );
  };

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    setAlertBanner(UI_TEXT[newLang].alertReady);
    localStorage.setItem("rosea_lang", newLang);
  };

  const stats = useMemo(() => {
    const pendingInquiriesCount = inquiries.filter((i) => i.status !== "answered").length;
    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1)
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
      return (
        matchesStatus &&
        (bk.branch.toLowerCase().includes(q) ||
          (bk.customerName || "").toLowerCase().includes(q) ||
          (bk.guestsDetails || []).some(
            (g) =>
              g.serviceName.toLowerCase().includes(q) ||
              g.specialistName.toLowerCase().includes(q) ||
              g.date.toLowerCase().includes(q)
          ))
      );
    });
  }, [bookings, filterTab, searchText]);

  const navItems = [
    { href: "/", label: t.nav.home },
    { href: "/salons", label: t.nav.salons },
    { href: "/services", label: t.nav.services },
    { href: "/specialists", label: t.nav.specialists },
    { href: "/vip-cards", label: t.nav.cards },
    { href: "/guide", label: t.nav.guide },
    { href: "/contact", label: t.nav.contact },
  ];

  const filterTabs: { key: "ALL" | BookingStatus; label: string }[] = [
    { key: "ALL", label: t.filterAll },
    { key: "Aktiv", label: t.filterActive },
    { key: "Təsdiqləndi", label: t.filterConfirmed },
    { key: "Vaxt Dəyişdirildi", label: t.filterRescheduled },
    { key: "Ləğv Edildi", label: t.filterCancelled },
  ];

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
      onClickCapture={spawnBurst}
    >
      <style jsx global>{`
        :root {
          --champagne: #f9f7f2;
          --sand-gold: #e6d7b7;
          --gold-light: #fff3d1;
          --gold-soft: #ead49b;
          --emerald: #183a32;
          --emerald-deep: #112a24;
          --emerald-rich: #1e463c;
        }

        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

        html, body {
          background-color: var(--emerald-deep);
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 17px;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
          font-variant-numeric: tabular-nums;
        }

        .click-burst-overlay {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 999;
          overflow: hidden;
        }
        .burst-ring {
          position: fixed;
          width: 22px;
          height: 22px;
          margin: -11px 0 0 -11px;
          border-radius: 999px;
          border: 2px solid var(--gold-light);
          box-shadow: 0 0 18px rgba(255, 243, 209, 0.95);
          animation: burstRingAnim 0.72s cubic-bezier(0.14, 0.92, 0.25, 1) forwards;
        }
        .burst-ring.outer {
          animation-delay: 0.06s;
          border-color: var(--gold-soft);
          animation-duration: 0.78s;
        }
        .burst-spark {
          position: fixed;
          font-size: 1.15rem;
          color: var(--gold-light);
          text-shadow: 0 0 12px rgba(255, 243, 209, 1);
          transform: translate(-50%, -50%);
          animation: burstSparkAnim 0.76s cubic-bezier(0.14, 0.92, 0.25, 1) forwards;
        }
        .burst-spark.s1 { --tx: -36px; --ty: -30px; --r: -165deg; }
        .burst-spark.s2 { --tx: 36px; --ty: -30px; --r: 165deg; }
        .burst-spark.s3 { --tx: -34px; --ty: 34px; --r: -190deg; }
        .burst-spark.s4 { --tx: 34px; --ty: 34px; --r: 190deg; }
        .burst-spark.s5 { --tx: 0px; --ty: -46px; --r: 120deg; }
        .burst-spark.s6 { --tx: 0px; --ty: 44px; --r: -120deg; }

        @keyframes burstRingAnim {
          0% { transform: scale(0.2); opacity: 1; }
          100% { transform: scale(4.1); opacity: 0; }
        }
        @keyframes burstSparkAnim {
          0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.32) rotate(var(--r)); opacity: 0; }
        }
        @keyframes sparkleTwinkle {
          0%, 100% { transform: scale(0.65) rotate(0deg); opacity: 0.25; }
          50% { transform: scale(1.45) rotate(45deg); opacity: 0.95; }
        }
        @keyframes auraDrift {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.5; }
          50% { transform: translate3d(30px, -20px, 0) scale(1.14); opacity: 0.85; }
        }
        @keyframes shimmerSweep {
          0%, 58% { left: -120%; }
          100% { left: 155%; }
        }
        @keyframes goldEdgeFlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes haloSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulseDot {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.38); opacity: 0.55; }
        }
        @keyframes cardReveal {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .top-bar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 100;
          background: rgba(24, 58, 50, 0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1.5px solid rgba(255, 243, 209, 0.45);
          padding: 9px 3.5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }

        .brand-mark {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.5rem;
          color: var(--gold-light);
          text-decoration: none;
          line-height: 1;
          flex-shrink: 0;
          transition: transform 0.25s ease, text-shadow 0.25s ease;
        }
        .brand-mark:hover { transform: scale(1.05); text-shadow: 0 0 18px rgba(255, 243, 209, 0.85); }
        .brand-mark span { color: var(--gold-soft); }

        .atelier-pill-nav ul {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 5px;
          flex-wrap: nowrap;
        }

        .atelier-pill-link {
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.18rem;
          font-weight: 700;
          padding: 5px 11px;
          border-radius: 999px;
          color: var(--champagne);
          background: rgba(255, 243, 209, 0.08);
          border: 1px solid rgba(255, 243, 209, 0.34);
          white-space: nowrap;
          flex-shrink: 0;
          transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        }
        .atelier-pill-link:hover {
          background: rgba(255, 243, 209, 0.22);
          border-color: var(--gold-light);
          box-shadow: 0 4px 14px rgba(255, 243, 209, 0.22);
        }

        .right-controls { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
        .lang-box { position: relative; }

        .lang-trigger {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-width: 72px;
          background: rgba(255, 243, 209, 0.14);
          border: 1.5px solid rgba(255, 243, 209, 0.55);
          border-radius: 999px;
          color: var(--gold-light);
          font-weight: 700;
          font-size: 1rem;
          padding: 6px 12px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s ease;
        }
        .lang-trigger:active { transform: scale(0.94); }

        .lang-menu {
          position: absolute;
          top: calc(100% + 6px);
          right: 0;
          background: var(--emerald-deep);
          border: 1.5px solid rgba(255, 243, 209, 0.6);
          border-radius: 14px;
          padding: 4px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          z-index: 150;
          animation: cardReveal 0.18s ease both;
        }

        .lang-option {
          border: none;
          background: transparent;
          color: var(--champagne);
          font-size: 1rem;
          padding: 6px 12px;
          border-radius: 10px;
          cursor: pointer;
          white-space: nowrap;
        }
        .lang-option.selected { background: rgba(255, 243, 209, 0.24); color: var(--gold-light); font-weight: 700; }

        .account-text-link {
          text-decoration: none;
          font-size: 1rem;
          font-weight: 700;
          color: var(--emerald-deep);
          background: linear-gradient(135deg, var(--gold-light), var(--gold-soft));
          padding: 6px 15px;
          border-radius: 999px;
          white-space: nowrap;
          flex-shrink: 0;
          transition: box-shadow 0.2s ease;
        }
        .account-text-link:hover { box-shadow: 0 6px 18px rgba(255, 243, 209, 0.42); }

        .burger-btn {
          display: none;
          background: rgba(255, 243, 209, 0.14);
          border: 1px solid rgba(255, 243, 209, 0.5);
          border-radius: 10px;
          padding: 5px 11px;
          font-size: 1.25rem;
          color: var(--gold-light);
          cursor: pointer;
        }

        .admin-stage {
          position: relative;
          min-height: 100vh;
          padding: 82px 3.5% 38px;
          background:
            radial-gradient(circle at 12% 14%, rgba(255, 243, 209, 0.16), transparent 46%),
            radial-gradient(circle at 88% 24%, rgba(234, 212, 155, 0.18), transparent 48%),
            linear-gradient(160deg, var(--emerald-rich) 0%, var(--emerald) 48%, var(--emerald-deep) 100%);
        }

        .ambient-orb {
          position: fixed;
          border-radius: 999px;
          pointer-events: none;
          z-index: 0;
          filter: blur(44px);
          animation: auraDrift 8.5s ease-in-out infinite;
        }
        .ambient-orb.one {
          width: 320px;
          height: 320px;
          top: 15%;
          left: 5%;
          background: radial-gradient(circle, rgba(255, 243, 209, 0.18), transparent 72%);
        }
        .ambient-orb.two {
          width: 360px;
          height: 360px;
          bottom: 14%;
          right: 5%;
          background: radial-gradient(circle, rgba(234, 212, 155, 0.2), transparent 72%);
          animation-delay: -4s;
        }
        .sparkle-star {
          position: fixed;
          border-radius: 2px;
          background: linear-gradient(135deg, #ffffff, var(--gold-light));
          box-shadow: 0 0 14px rgba(255, 243, 209, 0.95);
          pointer-events: none;
          z-index: 0;
          animation: sparkleTwinkle 3.4s ease-in-out infinite;
        }

        .lock-gate-wrap {
          position: relative;
          z-index: 1;
          max-width: 440px;
          margin: 64px auto;
          border-radius: 24px;
          padding: 24px 22px;
          background: linear-gradient(135deg, #1b4439 0%, #14322a 68%, #2a4d41 100%);
          border: 1.5px solid rgba(255, 243, 209, 0.65);
          box-shadow: 0 18px 40px rgba(0, 0, 0, 0.42), 0 0 24px rgba(255, 243, 209, 0.18);
          text-align: center;
          color: var(--champagne);
          animation: cardReveal 0.35s ease both;
        }

        .lock-halo-badge {
          width: 56px;
          height: 56px;
          margin: 0 auto 10px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--gold-light), var(--gold-soft));
          color: var(--emerald-deep);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 22px rgba(255, 243, 209, 0.55);
        }

        .admin-wrap {
          position: relative;
          z-index: 1;
          max-width: 1240px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          animation: cardReveal 0.35s ease both;
        }

        .ornate-banner {
          position: relative;
          overflow: hidden;
          min-height: 86px;
          border-radius: 22px;
          padding: 13px 20px;
          background: linear-gradient(115deg, #173a32 0%, #245749 52%, #4a5a44 82%, #d8c38c 100%);
          background-size: 200% 200%;
          animation: goldEdgeFlow 7s ease infinite;
          color: var(--gold-light);
          border: 1.5px solid rgba(255, 243, 209, 0.78);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 243, 209, 0.5);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }
        .ornate-banner::before {
          content: "";
          position: absolute;
          inset: -60%;
          background: conic-gradient(from 0deg, transparent, rgba(255, 243, 209, 0.16), transparent 45%);
          animation: haloSpin 14s linear infinite;
          pointer-events: none;
        }
        .ornate-banner::after {
          content: "";
          position: absolute;
          top: -55%;
          left: -120%;
          width: 48%;
          height: 210%;
          background: linear-gradient(90deg, transparent, rgba(255, 247, 224, 0.45), transparent);
          transform: rotate(20deg);
          animation: shimmerSweep 5s ease-in-out infinite;
          pointer-events: none;
        }

        .live-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: var(--gold-light);
          box-shadow: 0 0 12px rgba(255, 243, 209, 1);
          animation: pulseDot 2s ease-in-out infinite;
        }

        .ornate-script-title {
          position: relative;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.5rem, 3.8vw, 3.35rem);
          font-weight: 400;
          line-height: 1;
          color: var(--gold-light);
          text-shadow: 0 2px 12px rgba(0, 0, 0, 0.38);
          white-space: nowrap;
        }

        .ornate-italic-sub {
          position: relative;
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.32rem;
          color: var(--champagne);
          margin-top: 2px;
          font-weight: 600;
        }

        .notification-strip {
          min-height: 52px;
          padding: 9px 15px;
          border-radius: 18px;
          background: linear-gradient(90deg, #16372f 0%, #235346 68%, #475845 100%);
          color: var(--gold-light);
          border: 1.5px solid rgba(255, 243, 209, 0.58);
          box-shadow: 0 8px 22px rgba(0, 0, 0, 0.28);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 1.04rem;
          font-weight: 600;
        }

        .stats-row {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 11px;
        }

        .stat-tile {
          position: relative;
          overflow: hidden;
          min-height: 68px;
          padding: 10px 15px;
          border-radius: 19px;
          background: linear-gradient(125deg, #16372f 0%, #214e42 62%, #6d6b4c 92%, #ebd69e 100%);
          background-size: 180% 180%;
          animation: goldEdgeFlow 8s ease infinite;
          color: var(--gold-light);
          border: 1.5px solid rgba(255, 243, 209, 0.72);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 243, 209, 0.45);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          transition: border-color 0.22s ease, box-shadow 0.22s ease;
        }
        .stat-tile::after {
          content: "✦ ✧ ✦";
          position: absolute;
          top: 4px;
          right: 10px;
          font-size: 0.62rem;
          letter-spacing: 3px;
          color: rgba(255, 247, 224, 0.65);
          pointer-events: none;
        }
        .stat-tile:hover {
          border-color: #ffffff;
          box-shadow: 0 14px 28px rgba(0, 0, 0, 0.38), 0 0 20px rgba(255, 243, 209, 0.35);
        }

        .stat-big {
          font-family: var(--font-cormorant), serif;
          font-size: 2.2rem;
          font-weight: 700;
          line-height: 1;
          color: var(--gold-light);
          white-space: nowrap;
          flex-shrink: 0;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
        }

        .stat-label {
          font-size: 1.02rem;
          font-weight: 700;
          color: var(--champagne);
          text-align: right;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .uniform-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          align-items: stretch;
        }

        .panel-box {
          height: 100%;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          border-radius: 22px;
          padding: 13px 16px;
          background:
            radial-gradient(circle at 96% 6%, rgba(255, 243, 209, 0.24), transparent 28%),
            linear-gradient(145deg, #16372f 0%, #1d463b 58%, #285649 100%);
          color: var(--champagne);
          border: 1.5px solid rgba(255, 243, 209, 0.66);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 243, 209, 0.38);
          transition: border-color 0.24s ease, box-shadow 0.24s ease;
        }
        .panel-box::before {
          content: "";
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(circle at 18% 24%, rgba(255, 243, 209, 0.35) 1.2px, transparent 1.6px),
            radial-gradient(circle at 82% 18%, rgba(255, 243, 209, 0.45) 1.6px, transparent 2px),
            radial-gradient(circle at 68% 76%, rgba(255, 243, 209, 0.28) 1.2px, transparent 1.6px),
            radial-gradient(circle at 28% 84%, rgba(255, 243, 209, 0.24) 1.2px, transparent 1.6px);
          animation: sparkleTwinkle 4.5s ease-in-out infinite;
          pointer-events: none;
        }
        .panel-box::after {
          content: "";
          position: absolute;
          top: -60%;
          left: -120%;
          width: 34%;
          height: 220%;
          background: linear-gradient(90deg, transparent, rgba(255, 247, 224, 0.16), transparent);
          transform: rotate(22deg);
          animation: shimmerSweep 7.5s ease-in-out infinite;
          pointer-events: none;
        }
        .panel-box:hover {
          border-color: var(--gold-light);
          box-shadow: 0 14px 32px rgba(0, 0, 0, 0.4), 0 0 22px rgba(255, 243, 209, 0.22);
        }

        .panel-heading {
          position: relative;
          min-height: 36px;
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.8rem;
          font-weight: 700;
          color: var(--gold-light);
          margin-bottom: 9px;
          display: flex;
          align-items: center;
          gap: 8px;
          white-space: nowrap;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
        }

        .panel-body-scroll {
          position: relative;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 7px;
          height: 196px;
          max-height: 196px;
          overflow-y: auto;
          padding-right: 4px;
        }
        .panel-body-scroll::-webkit-scrollbar { width: 5px; }
        .panel-body-scroll::-webkit-scrollbar-thumb {
          background: rgba(255, 243, 209, 0.45);
          border-radius: 999px;
        }

        .channel-settings-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 8px;
        }

        .channel-toggle-box {
          padding: 8px 15px;
          border-radius: 999px;
          background: linear-gradient(90deg, #173a32 0%, #2a5f51 75%, #8a8361 100%);
          color: var(--gold-light);
          border: 1px solid rgba(255, 243, 209, 0.58);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 1.02rem;
          font-weight: 600;
          cursor: pointer;
        }

        .alert-dispatch-card,
        .user-box,
        .log-compact-row {
          min-height: 44px;
          padding: 8px 15px;
          border-radius: 999px;
          background: linear-gradient(90deg, #14322a 0%, #204c40 68%, #5b6852 100%);
          color: var(--gold-light);
          border: 1px solid rgba(255, 243, 209, 0.55);
          box-shadow: 0 5px 14px rgba(0, 0, 0, 0.24);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          font-size: 1.04rem;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .alert-dispatch-card:hover,
        .user-box:hover,
        .log-compact-row:hover {
          border-color: var(--gold-light);
          box-shadow: 0 7px 18px rgba(255, 243, 209, 0.22);
        }

        .alert-dispatch-info {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
          flex: 1;
          overflow: hidden;
        }
        .alert-dispatch-title,
        .card-title-strong { color: var(--gold-light); font-weight: 700; white-space: nowrap; }
        .alert-dispatch-msg { color: var(--champagne); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .alert-dispatch-time,
        .log-compact-time { color: var(--gold-soft); font-weight: 700; font-size: 0.94rem; white-space: nowrap; flex-shrink: 0; }
        .alert-dispatch-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

        .inquiry-admin-card,
        .booking-card {
          padding: 10px 15px;
          border-radius: 20px;
          background:
            radial-gradient(circle at 95% 15%, rgba(255, 243, 209, 0.16), transparent 24%),
            linear-gradient(125deg, #14322a 0%, #1f4a3e 68%, #475a49 100%);
          color: var(--champagne);
          border: 1.2px solid rgba(255, 243, 209, 0.56);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
          display: flex;
          flex-direction: column;
          gap: 6px;
          font-size: 1.05rem;
          line-height: 1.4;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .inquiry-admin-card:hover,
        .booking-card:hover {
          border-color: var(--gold-light);
          box-shadow: 0 10px 22px rgba(255, 243, 209, 0.2);
        }

        .card-inline-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }
        .card-inline-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          color: var(--champagne);
          font-weight: 600;
          min-width: 0;
        }

        .log-compact-main {
          min-width: 0;
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .log-compact-main b { color: var(--gold-light); }

        .owner-reply-row { display: flex; gap: 6px; margin-top: 2px; }
        .owner-reply-input {
          flex: 1;
          min-width: 0;
          padding: 7px 14px;
          border-radius: 999px;
          border: 1.2px solid rgba(255, 243, 209, 0.58);
          background: rgba(17, 42, 36, 0.92);
          color: var(--gold-light);
          font-size: 1.02rem;
          outline: none;
        }

        .log-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 96px;
          font-size: 0.9rem;
          font-weight: 700;
          padding: 2px 10px;
          border-radius: 999px;
          border: 1px solid rgba(255, 243, 209, 0.5);
          white-space: nowrap;
          flex-shrink: 0;
        }
        .badge-register { background: rgba(255, 243, 209, 0.22); color: var(--gold-light); }
        .badge-confirm { background: rgba(52, 168, 122, 0.36); color: #d6fff0; }
        .badge-booking { background: rgba(234, 212, 155, 0.25); color: var(--gold-light); }
        .badge-reschedule { background: rgba(120, 156, 134, 0.35); color: #f2fff7; }
        .badge-cancel { background: rgba(185, 28, 28, 0.52); color: #ffe0e0; }
        .badge-reminder { background: rgba(255, 243, 209, 0.18); color: var(--gold-light); }

        .filter-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .filter-pill {
          min-width: 96px;
          text-align: center;
          border: 1.2px solid rgba(255, 243, 209, 0.52);
          background: rgba(255, 243, 209, 0.12);
          color: var(--gold-light);
          border-radius: 999px;
          padding: 5px 13px;
          font-size: 0.96rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background 0.2s ease, color 0.2s ease;
        }
        .filter-pill.active, .filter-pill:hover {
          background: linear-gradient(135deg, var(--gold-light), var(--gold-soft));
          color: var(--emerald-deep);
        }

        .search-box { position: relative; margin: 8px 0 10px; }
        .search-input {
          width: 100%;
          padding: 9px 16px 9px 40px;
          border-radius: 999px;
          border: 1.2px solid rgba(255, 243, 209, 0.6);
          background: rgba(17, 42, 36, 0.92);
          color: var(--gold-light);
          font-size: 1.05rem;
          outline: none;
        }

        .student-card-box,
        .edit-inline-bar {
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(255, 243, 209, 0.12);
          border: 1px solid rgba(255, 243, 209, 0.48);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 1rem;
        }

        .action-mini-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-width: 82px;
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid rgba(255, 243, 209, 0.65);
          background: linear-gradient(135deg, rgba(255, 243, 209, 0.24), rgba(234, 212, 155, 0.2));
          color: var(--gold-light);
          font-size: 0.95rem;
          font-weight: 700;
          cursor: pointer;
          text-decoration: none;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
        }
        .action-mini-btn:hover {
          background: linear-gradient(135deg, var(--gold-light), var(--gold-soft));
          color: var(--emerald-deep);
          box-shadow: 0 4px 12px rgba(255, 243, 209, 0.35);
        }
        .action-mini-btn.danger {
          background: rgba(153, 27, 27, 0.58);
          border-color: rgba(254, 202, 202, 0.6);
          color: #ffe2e2;
        }
        .action-mini-btn.danger:hover { background: #dc2626; color: #fff; }

        .gold-action-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-width: 108px;
          padding: 8px 16px;
          border-radius: 999px;
          border: 1.2px solid #ffffff;
          background: linear-gradient(135deg, var(--gold-light), var(--gold-soft));
          color: var(--emerald-deep);
          font-size: 1.02rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 4px 16px rgba(255, 243, 209, 0.28);
          transition: box-shadow 0.2s ease;
        }
        .gold-action-btn::after {
          content: "";
          position: absolute;
          top: -40%;
          left: -120%;
          width: 45%;
          height: 180%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.65), transparent);
          transform: rotate(22deg);
          animation: shimmerSweep 4.6s ease-in-out infinite;
          pointer-events: none;
        }
        .gold-action-btn:hover { box-shadow: 0 8px 22px rgba(255, 243, 209, 0.48); }

        .edit-inline-input {
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid rgba(255, 243, 209, 0.6);
          background: rgba(17, 42, 36, 0.92);
          color: var(--gold-light);
          font-size: 1rem;
        }

        .minimal-footer {
          position: relative;
          z-index: 1;
          border-top: 1.5px solid rgba(255, 243, 209, 0.4);
          background: var(--emerald-deep);
          color: var(--sand-gold);
          padding: 14px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          font-size: 1.04rem;
        }
        .footer-links { display: flex; gap: 16px; }
        .footer-links a { color: var(--champagne); text-decoration: none; font-weight: 600; }
        .footer-links a:hover { color: var(--gold-light); }

        @media (max-width: 1180px) {
          .atelier-pill-nav { display: none; }
          .atelier-pill-nav.open {
            display: block;
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: var(--emerald);
            padding: 14px 6%;
            border-bottom: 1.5px solid rgba(255, 243, 209, 0.45);
          }
          .atelier-pill-nav.open ul { flex-direction: column; align-items: flex-start; gap: 6px; }
          .burger-btn { display: inline-block; }
          .uniform-grid-2 { grid-template-columns: 1fr; }
          .stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }

        @media (max-width: 640px) {
          .stats-row, .channel-settings-grid { grid-template-columns: 1fr; }
          .alert-dispatch-card, .user-box, .log-compact-row, .student-card-box, .edit-inline-bar {
            border-radius: 18px;
          }
        }
      `}</style>

      <div className="click-burst-overlay" aria-hidden="true">
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            <span className="burst-ring" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-ring outer" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-spark s1" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s2" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s3" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s4" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s5" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✧</span>
            <span className="burst-spark s6" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✧</span>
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
                  className="atelier-pill-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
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
            >
              <span>{lang.toUpperCase()}</span>
              <span>▾</span>
            </button>
            {langOpen && (
              <div className="lang-menu">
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
            aria-label={t.menuLabel}
          >
            ☰
          </button>
        </div>
      </header>

      <main className="admin-stage">
        <div className="ambient-orb one" aria-hidden="true" />
        <div className="ambient-orb two" aria-hidden="true" />
        {SPARKLE_DOTS.map((dot, idx) => (
          <span
            key={idx}
            className="sparkle-star"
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

        {!isUnlocked ? (
          <section className="lock-gate-wrap">
            <div className="lock-halo-badge">
              <Lock size={25} />
            </div>
            <h1 className="ornate-script-title">{t.lockTitle}</h1>
            <p className="ornate-italic-sub" style={{ marginBottom: 12 }}>
              {t.lockSub}
            </p>
            <form onSubmit={handleUnlockSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input
                type="password"
                className="search-input"
                style={{ paddingLeft: 14, textAlign: "center" }}
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder={t.passPlaceholder}
                required
              />
              {lockError && (
                <div style={{ color: "#ffb4b4", fontSize: "1rem", fontWeight: 700 }}>
                  {lockError}
                </div>
              )}
              <button type="submit" className="gold-action-btn">
                <Unlock size={17} />
                <span>{t.unlockBtn}</span>
              </button>
            </form>
          </section>
        ) : (
          <div className="admin-wrap">
            <section className="ornate-banner">
              <div>
                <h1 className="ornate-script-title">{t.pageTitle}</h1>
                <p className="ornate-italic-sub">{t.pageSub}</p>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    minWidth: 96,
                    justifyContent: "center",
                    padding: "6px 13px",
                    borderRadius: 999,
                    background: "rgba(17, 42, 36, 0.58)",
                    border: "1px solid rgba(255, 243, 209, 0.55)",
                    color: "var(--gold-light)",
                    fontSize: "0.98rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  <span className="live-dot" />
                  <ShieldCheck size={15} /> {t.activeBadge}
                </span>
                <button type="button" onClick={handleLockPanel} className="gold-action-btn">
                  <Lock size={15} /> {t.lockBtn}
                </button>
              </div>
            </section>

            <div className="notification-strip">
              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                <BellRing size={18} color="#fff3d1" style={{ flexShrink: 0 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {alertBanner}
                </span>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flexShrink: 0 }}>
                <button type="button" className="action-mini-btn" onClick={handleTestAllChannels}>
                  <Radio size={14} /> {t.checkChannels}
                </button>
                <button type="button" className="action-mini-btn" onClick={run24hCheckNow}>
                  <Clock size={14} /> {t.hours24} ({upcoming24hBookings.length})
                </button>
                <button type="button" className="action-mini-btn" onClick={() => setShowAlerts((prev) => !prev)}>
                  {showAlerts ? t.hideBtn : `${t.alertsBtn} (${alertQueue.length})`}
                </button>
              </div>
            </div>

            <section className="stats-row">
              <div className="stat-tile">
                <div className="stat-big">{stats.registeredUsers}</div>
                <div className="stat-label">{t.statsUsers}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-big">{stats.totalBookings}</div>
                <div className="stat-label">{t.statsBookings}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-big">{stats.pendingInquiries}</div>
                <div className="stat-label">{t.statsPending}</div>
              </div>
              <div className="stat-tile">
                <div className="stat-big">
                  {stats.reviewsCount} · {stats.avgRating}★
                </div>
                <div className="stat-label">{t.statsReviews}</div>
              </div>
            </section>

            {showAlerts && (
              <section className="panel-box">
                <h2 className="panel-heading">
                  <Radio size={20} />
                  <span>{t.channelsTitle}</span>
                </h2>
                <div className="channel-settings-grid">
                  <label className="channel-toggle-box">
                    <span>
                      <MessageCircle size={16} style={{ display: "inline", marginRight: 6 }} />
                      {t.autoWhatsapp}
                    </span>
                    <input
                      type="checkbox"
                      checked={alertConfig.autoOpenWhatsapp}
                      onChange={(e) => updateAlertConfigField("autoOpenWhatsapp", e.target.checked)}
                    />
                  </label>
                  <label className="channel-toggle-box">
                    <span>
                      <Mail size={16} style={{ display: "inline", marginRight: 6 }} />
                      {t.autoEmail}
                    </span>
                    <input
                      type="checkbox"
                      checked={alertConfig.autoOpenMailto}
                      onChange={(e) => updateAlertConfigField("autoOpenMailto", e.target.checked)}
                    />
                  </label>
                </div>

                {alertQueue.length === 0 ? (
                  <p style={{ color: "var(--gold-soft)", fontSize: "1rem" }}>{t.noAlerts}</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {alertQueue.slice(0, 6).map((al) => (
                      <div key={al.id} className="alert-dispatch-card">
                        <div className="alert-dispatch-info">
                          <strong className="alert-dispatch-title">{al.title}</strong>
                          <span style={{ color: "var(--gold-soft)" }}>·</span>
                          <span className="alert-dispatch-msg">{al.message}</span>
                        </div>
                        <div className="alert-dispatch-actions">
                          <span className="alert-dispatch-time">{al.createdAt}</span>
                          <a href={al.mailtoUrl} className="action-mini-btn">
                            <Mail size={13} /> {t.emailBtn}
                          </a>
                          <a href={al.whatsappUrl} target="_blank" rel="noopener noreferrer" className="action-mini-btn">
                            <ExternalLink size={13} /> {t.whatsappBtn}
                          </a>
                          <button
                            type="button"
                            className="action-mini-btn"
                            onClick={() => handleCopyAlertText(`${al.title}\n${al.message}`)}
                          >
                            <Copy size={13} /> {t.copyBtn}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {upcoming24hBookings.length > 0 && (
              <section className="panel-box">
                <h2 className="panel-heading">
                  <BellRing size={20} />
                  <span>{t.remindersTitle}</span>
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {upcoming24hBookings.map((bk) => {
                    const firstG = bk.guestsDetails?.[0];
                    return (
                      <div key={`rem-${bk.id}`} className="alert-dispatch-card">
                        <div className="alert-dispatch-info">
                          <b className="alert-dispatch-title">{bk.branch}</b>
                          <span className="alert-dispatch-msg">· {firstG?.serviceName || t.sessionFallback}</span>
                          <span className="alert-dispatch-time">
                            · {firstG?.date} {firstG?.timeSlot} · {formatChannelLabel(bk.reminderChannel, lang)}
                          </span>
                        </div>
                        <div className="alert-dispatch-actions">
                          {bk.reminder24hSent ? (
                            <span className="log-badge badge-confirm">{t.sentBadge}</span>
                          ) : (
                            <button type="button" className="action-mini-btn" onClick={() => sendReminderForBooking(bk.id)}>
                              <Send size={13} /> {t.sendBtn}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="uniform-grid-2">
              <section className="panel-box">
                <h2 className="panel-heading">
                  <MessageSquareReply size={20} />
                  <span>{t.inquiriesTitle}</span>
                </h2>
                {inquiries.length === 0 ? (
                  <div className="panel-body-scroll">
                    <p style={{ color: "var(--gold-soft)", fontSize: "1rem" }}>{t.noInquiries}</p>
                  </div>
                ) : (
                  <div className="panel-body-scroll">
                    {inquiries.map((inq) => {
                      const isAnswered = inq.status === "answered";
                      return (
                        <div key={inq.id} className="inquiry-admin-card">
                          <div className="card-inline-top">
                            <div className="card-inline-meta">
                              <strong className="card-title-strong">{inq.name}</strong>
                              <span>· {inq.branch}</span>
                              <span>· {inq.phone}</span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span className="alert-dispatch-time">{inq.time}</span>
                              <span className={`log-badge ${isAnswered ? "badge-confirm" : "badge-reminder"}`}>
                                {isAnswered ? t.answeredBadge : t.pendingBadge}
                              </span>
                            </div>
                          </div>
                          <div className="card-inline-top">
                            <p style={{ flex: 1 }}>{inq.note}</p>
                            {inq.ownerReply && (
                              <span className="card-title-strong">
                                <b>{t.replyLabel}:</b> {inq.ownerReply}
                              </span>
                            )}
                          </div>
                          <div className="owner-reply-row">
                            <input
                              type="text"
                              className="owner-reply-input"
                              placeholder={t.replyPlaceholder}
                              value={replyDrafts[inq.id] || ""}
                              onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                            />
                            <button type="button" className="action-mini-btn" onClick={() => handleOwnerReply(inq.id)}>
                              <Send size={13} /> {t.replyBtn}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="panel-box">
                <h2 className="panel-heading">
                  <Star size={20} />
                  <span>{t.reviewsTitle}</span>
                </h2>
                {reviews.length === 0 ? (
                  <div className="panel-body-scroll">
                    <p style={{ color: "var(--gold-soft)", fontSize: "1rem" }}>{t.noReviews}</p>
                  </div>
                ) : (
                  <div className="panel-body-scroll">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="inquiry-admin-card">
                        <div className="card-inline-top">
                          <div className="card-inline-meta">
                            <strong className="card-title-strong">{rev.clientName}</strong>
                            <span>· {rev.branchName}</span>
                            <span className="log-badge badge-booking">{rev.rating}/5 ★</span>
                          </div>
                          <div style={{ display: "flex", gap: 5 }}>
                            {rev.status !== "read" && (
                              <button type="button" className="action-mini-btn" onClick={() => handleMarkReviewRead(rev.id)}>
                                <Check size={13} /> {t.readBtn}
                              </button>
                            )}
                            <button type="button" className="action-mini-btn danger" onClick={() => handleDeleteReview(rev.id)}>
                              <Trash2 size={13} /> {t.deleteBtn}
                            </button>
                          </div>
                        </div>
                        <p>{rev.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="panel-box">
                <h2 className="panel-heading">
                  <Users size={20} />
                  <span>{t.usersTitle}</span>
                </h2>
                {users.length === 0 ? (
                  <div className="panel-body-scroll">
                    <p style={{ color: "var(--gold-soft)", fontSize: "1rem" }}>{t.noUsers}</p>
                  </div>
                ) : (
                  <div className="panel-body-scroll">
                    {users.map((u) => (
                      <div key={u.id || u.email} className="user-box">
                        <div className="card-inline-meta">
                          <strong className="card-title-strong">{u.firstName} {u.lastName}</strong>
                          <span>· {u.email}</span>
                        </div>
                        {u.birthDate && (
                          <span className="alert-dispatch-time">
                            {u.birthDate} {isBirthdayMonthDay(u.birthDate) ? `· ${t.birthdayTag}` : ""}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="panel-box">
                <h2 className="panel-heading">
                  <Activity size={20} />
                  <span>{t.logsTitle}</span>
                </h2>
                {logs.length === 0 ? (
                  <div className="panel-body-scroll">
                    <p style={{ color: "var(--gold-soft)", fontSize: "1rem" }}>{t.noLogs}</p>
                  </div>
                ) : (
                  <div className="panel-body-scroll">
                    {logs.slice(0, 10).map((item) => (
                      <div key={item.id} className="log-compact-row" title={`${item.title} — ${item.detail}`}>
                        <div className="log-compact-main">
                          <b>{item.title}</b> · {item.detail}
                        </div>
                        <span className="log-compact-time">{item.timestamp}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="panel-box">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <h2 className="panel-heading" style={{ marginBottom: 0 }}>
                  <CalendarDays size={20} />
                  <span>{t.bookingsTitle}</span>
                </h2>
                <div className="filter-row">
                  {filterTabs.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`filter-pill ${filterTab === tab.key ? "active" : ""}`}
                      onClick={() => setFilterTab(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="search-box">
                <Search size={17} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--gold-light)" }} />
                <input
                  type="text"
                  className="search-input"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={t.searchPlaceholder}
                />
              </div>

              {filteredBookings.length === 0 ? (
                <div style={{ padding: 12, borderRadius: 999, background: "rgba(255, 243, 209, 0.14)", border: "1px solid rgba(255, 243, 209, 0.5)", color: "var(--gold-light)", display: "flex", alignItems: "center", gap: 8, fontSize: "1.02rem" }}>
                  <Sparkles size={18} />
                  <span>{t.noBookings}</span>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {filteredBookings.map((bk) => {
                    const currentStatus = bk.status || "Aktiv";
                    const isEditing = editingId === bk.id;
                    const hasStudentPhoto = Boolean(bk.studentCardImage || bk.studentDocName);
                    const studentBadge = formatStudentStatusBadge(bk.studentCardStatus, lang);
                    const hasBirthdayDiscount = (bk.discountsApplied || []).some(
                      (d) =>
                        d.toLowerCase().includes("ad günü") ||
                        d.toLowerCase().includes("doğum") ||
                        d.toLowerCase().includes("birthday")
                    );

                    return (
                      <div key={bk.id} className="booking-card">
                        <div className="card-inline-top">
                          <div className="card-inline-meta" style={{ fontWeight: 700, color: "var(--gold-light)" }}>
                            <span>
                              <MapPin size={15} style={{ display: "inline", marginRight: 4 }} />
                              {bk.branch}
                            </span>
                            <span>· {bk.guestsCount} {t.guestsSuffix}</span>
                            <span>· <b>{bk.finalPrice} AZN</b></span>
                            {bk.customerName ? <span>· {bk.customerName}</span> : null}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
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
                            >
                              {formatStatusLabel(currentStatus, lang)}
                            </span>
                            {currentStatus !== "Ləğv Edildi" && (
                              <>
                                {currentStatus !== "Təsdiqləndi" && (
                                  <button type="button" className="action-mini-btn" onClick={() => confirmBooking(bk.id)}>
                                    <CheckCircle2 size={13} /> {t.confirmBtn}
                                  </button>
                                )}
                                <button type="button" className="action-mini-btn" onClick={() => startEditingBooking(bk)}>
                                  <Edit3 size={13} /> {t.rescheduleBtn}
                                </button>
                                <button type="button" className="action-mini-btn danger" onClick={() => cancelBooking(bk.id)}>
                                  <XCircle size={13} /> {t.cancelBtn}
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                          {(bk.guestsDetails || []).map((gd) => (
                            <div key={`${bk.id}-${gd.guestNumber}`}>
                              • <b style={{ color: "var(--gold-light)" }}>{gd.serviceName}</b> — {gd.specialistName}{" "}
                              <span className="alert-dispatch-time">
                                ({gd.date} · <Clock size={13} style={{ display: "inline" }} /> {gd.timeSlot})
                              </span>
                            </div>
                          ))}
                        </div>

                        {hasBirthdayDiscount && (
                          <div className="student-card-box">
                            <div>
                              <Cake size={15} style={{ display: "inline", marginRight: 5 }} />
                              <b>{t.birthdayDiscountTitle}</b> ·{" "}
                              {bk.birthdayDiscountConfirmed ? t.confirmedState : t.pendingState}
                            </div>
                            {!bk.birthdayDiscountConfirmed && (
                              <button type="button" className="action-mini-btn" onClick={() => handleConfirmBirthdayDiscount(bk.id)}>
                                <Check size={13} /> {t.confirmBtn}
                              </button>
                            )}
                          </div>
                        )}

                        {hasStudentPhoto && (
                          <div className="student-card-box">
                            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                              {bk.studentCardImage && (
                                <img
                                  src={bk.studentCardImage}
                                  alt={bk.studentDocName || t.studentCardFallback}
                                  style={{ width: 66, height: 42, borderRadius: 12, objectFit: "cover" }}
                                />
                              )}
                              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                                <span style={{ fontWeight: 700, color: "var(--gold-light)" }}>
                                  <GraduationCap size={15} style={{ display: "inline", marginRight: 4 }} />
                                  {bk.studentDocName || t.studentCardFallback}
                                </span>
                                <span className={`log-badge ${studentBadge.className}`}>
                                  {studentBadge.label}
                                </span>
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 5 }}>
                              {bk.studentCardStatus !== "verified" && (
                                <button type="button" className="action-mini-btn" onClick={() => reviewStudentCard(bk.id, "verified")}>
                                  <Check size={13} /> {t.confirmBtn}
                                </button>
                              )}
                              {bk.studentCardStatus !== "rejected" && (
                                <button type="button" className="action-mini-btn danger" onClick={() => reviewStudentCard(bk.id, "rejected")}>
                                  <XCircle size={13} /> {t.rejectBtn}
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {isEditing && (
                          <div className="edit-inline-bar">
                            <input type="date" className="edit-inline-input" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
                            <input type="text" className="edit-inline-input" value={editTime} onChange={(e) => setEditTime(e.target.value)} placeholder="15:30" />
                            <button type="button" className="action-mini-btn" onClick={() => saveReschedule(bk.id)}>
                              <Check size={13} /> {t.saveBtn}
                            </button>
                            <button type="button" className="action-mini-btn danger" onClick={() => setEditingId(null)}>
                              {t.closeBtn}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer className="minimal-footer">
        <div>{t.footer}</div>
        <div className="footer-links">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href={`https://wa.me/${OWNER_WHATSAPP}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </footer>
    </div>
  );
}

export default AdminPage;