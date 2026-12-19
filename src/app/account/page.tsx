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
  CalendarClock,
  XCircle,
  LogOut,
  RotateCcw,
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
  presetId?: string;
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
  bioNote?: string;
  studentDocName?: string;
  studentVerifiedPhoto?: string;
  studentCardStatus?: StudentCardReviewStatus;
  studentCardNote?: string;
}

function createEmptyUser(): RoseaUser {
  return {
    id: "",
    presetId: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
    password: "",
    bonusPoints: 0,
    vipTier: "None",
    createdAt: "",
    avatarUrl: "",
    bioNote: "",
    studentDocName: "",
    studentVerifiedPhoto: "",
    studentCardStatus: "none",
    studentCardNote: "",
  };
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

const POINT_TO_AZN_TIERS = [
  { points: 20, azn: 2 },
  { points: 35, azn: 4 },
  { points: 50, azn: 5 },
  { points: 75, azn: 8 },
];

const BG_FOUR_POINT_STARS: BgStarItem[] = [
  { id: "s1", top: "8%", left: "3%", size: 36, variant: "gold", delay: "0s", duration: "4.4s", rotate: 0 },
  { id: "s2", top: "22%", left: "13%", size: 24, variant: "emerald", delay: "0.7s", duration: "4.9s", rotate: 18 },
  { id: "s3", top: "52%", left: "5%", size: 38, variant: "emerald", delay: "0.4s", duration: "5.2s", rotate: 10 },
  { id: "s4", top: "80%", left: "11%", size: 30, variant: "champagne", delay: "1.1s", duration: "4.8s", rotate: -8 },
  { id: "s5", top: "14%", left: "88%", size: 36, variant: "emerald", delay: "0.5s", duration: "4.6s", rotate: 14 },
  { id: "s6", top: "48%", left: "93%", size: 36, variant: "gold", delay: "1.2s", duration: "5.1s", rotate: -6 },
  { id: "s7", top: "82%", left: "90%", size: 34, variant: "gold", delay: "0.9s", duration: "4.7s", rotate: -18 },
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
    resetLocal: string;
    logout: string;
    pointsEq: string;
    registerTitle: string;
    loginTitle: string;
    registerTab: string;
    loginTab: string;
    createAccountBtn: string;
    creatingAccount: string;
    loginBtn: string;
    checking: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    emailPlaceholder: string;
    phonePlaceholder: string;
    authReqError: string;
    loginReqError: string;
    userNotFound: string;
    accountCreated: string;
    loggedIn: string;
    localResetDone: string;
    defaultAccountName: string;
    bdayActive: string;
    uploadPhoto: string;
    uploading: string;
    photoUploaded: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    birthDate: string;
    bioNote: string;
    bioPlaceholder: string;
    studentCardLabel: string;
    studentCardDefault: string;
    studentVerified: string;
    studentPending: string;
    studentFormatErr: string;
    studentSizeErr: string;
    studentForbiddenErr: string;
    studentKeywordErr: string;
    studentReadErr: string;
    studentUploadedMsg: string;
    studentUploadFail: string;
    studentLogTitle: string;
    studentNotifTitle: string;
    studentNotifMsg: string;
    saveBtn: string;
    saving: string;
    savedMsg: string;
    memberPrefix: string;
    sessionsStat: string;
    pointsUnit: string;
    birthdayStat: string;
    studentStat: string;
    statusStat: string;
    pointsEquivalentLine: string;
    pointsToNext: string;
    maxTier: string;
    historyTitle: string;
    selectedSessions: string;
    restoreBtn: string;
    sessionsHidden: string;
    noBookingsTitle: string;
    noBookingsDesc: string;
    goBooking: string;
    personsSuffix: string;
    guestPrefix: string;
    reasonLabel: string;
    rescheduleBtn: string;
    cancelBtn: string;
    busySlot: string;
    freeSlot: string;
    updateTimeBtn: string;
    closeBtn: string;
    confirmCancelBtn: string;
    goBackBtn: string;
    otherReasonPlaceholder: string;
    cancelReasons: string[];
    rescheduledMsg: string;
    cancelledMsg: string;
    statusMap: Record<BookingStatusType, string>;
    suggested: {
      facialTitle: string;
      facialDesc: string;
      facialAction: string;
      stylingTitle: string;
      stylingDesc: string;
      stylingAction: string;
    };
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
    pageSub: "Sıfırdan hesab yaradın, daxil olun və seanslarınızı izləyin",
    resetLocal: "Lokal Məlumatları Sıfırla",
    logout: "Çıxış",
    pointsEq: "Xal =",
    registerTitle: "✦ Sıfırdan Qeydiyyat ✧",
    loginTitle: "✦ Hesaba Giriş ✧",
    registerTab: "Qeydiyyat",
    loginTab: "Daxil ol",
    createAccountBtn: "Hesabı Yarat",
    creatingAccount: "Yaradılır...",
    loginBtn: "Daxil ol",
    checking: "Yoxlanılır...",
    passwordLabel: "Şifrə",
    passwordPlaceholder: "Şifrə yaradın",
    emailPlaceholder: "name@example.com",
    phonePlaceholder: "+994 ...",
    authReqError: "Ad, e-poçt və şifrə mütləqdir.",
    loginReqError: "E-poçt və şifrəni daxil edin.",
    userNotFound: "Bu e-poçtla hesab tapılmadı. Əvvəl qeydiyyatdan keçin.",
    accountCreated: "✦ Yeni hesab sıfırdan yaradıldı!",
    loggedIn: "✦ Hesabınıza daxil oldunuz.",
    localResetDone: "✦ Lokal məlumatlar tam sıfırlandı.",
    defaultAccountName: "Yeni Hesab",
    bdayActive: `Bu gün sizin ad gününüzdür! ${BIRTHDAY_DISCOUNT_PERCENT}% Ad Günü Endirimi aktivdir.`,
    uploadPhoto: "Profil Şəkli Yüklə",
    uploading: "Yüklənir...",
    photoUploaded: "✦ Profil şəkli yükləndi!",
    firstName: "Ad",
    lastName: "Soyad",
    email: "E-poçt",
    phone: "Telefon",
    birthDate: "Doğum tarixi",
    bioNote: "Fərdi Qeyd & İstək",
    bioPlaceholder: "Sakit kabinet, sevdiyiniz ətir və ya qeyd...",
    studentCardLabel: "Tələbə kartı şəkli",
    studentCardDefault: "Tələbə kartı",
    studentVerified: "Təsdiqləndi",
    studentPending: "Gözləmədə",
    studentFormatErr: "Yalnız JPG, PNG və ya WEBP formatında tələbə kartı qəbul olunur.",
    studentSizeErr: "Şəkil ölçüsü 12 KB – 8 MB aralığında olmalıdır.",
    studentForbiddenErr: "Bu tələbə kartı şəkli deyil.",
    studentKeywordErr: "Fayl adında tələbə kartı açar sözü olmalıdır.",
    studentReadErr: "Şəkil oxuna bilmədi.",
    studentUploadedMsg: "✦ Tələbə kartı göndərildi və admin təsdiqi gözləyir.",
    studentUploadFail: "Tələbə kartı yüklənmədi.",
    studentLogTitle: "Tələbə kartı yükləndi",
    studentNotifTitle: "Tələbə kartı göndərildi",
    studentNotifMsg: "admin təsdiqinə göndərildi.",
    saveBtn: "Dəyişiklikləri Saxla",
    saving: "Saxlanılır...",
    savedMsg: "✦ Profil məlumatlarınız yadda saxlanıldı!",
    memberPrefix: "Üzv:",
    sessionsStat: "Seanslar",
    pointsUnit: "Xal",
    birthdayStat: "Ad Günü",
    studentStat: "Tələbə",
    statusStat: "Status",
    pointsEquivalentLine: "Xal qarşılığı:",
    pointsToNext: "xal üçün {need} xal qalıb",
    maxTier: "Maksimum pillə",
    historyTitle: "Rezervasiya Tarixçəsi",
    selectedSessions: "✦ Seçilmiş Seanslar",
    restoreBtn: "Bərpa Et",
    sessionsHidden: "Seçilmiş seanslar gizlədilib.",
    noBookingsTitle: "✦ Hələ rezervasiya yoxdur ✧",
    noBookingsDesc: "Port Baku, Nərimanov və ya Gənclik filialında seans yaradın.",
    goBooking: "Yeni Rezervasiya",
    personsSuffix: "nəfər",
    guestPrefix: "-ci şəxs:",
    reasonLabel: "Səbəb:",
    rescheduleBtn: "Gün / Saatı Dəyiş",
    cancelBtn: "Ləğv Et",
    busySlot: "Dolu",
    freeSlot: "Boş",
    updateTimeBtn: "Vaxtı Yenilə",
    closeBtn: "Bağla",
    confirmCancelBtn: "Ləğvi Təsdiqlə",
    goBackBtn: "Geri Qayıt",
    otherReasonPlaceholder: "Səbəbi qısa yazın...",
    cancelReasons: [
      "İş və ya şəxsi planımda dəyişiklik oldu",
      "Seçdiyim gün və ya saat uyğun gəlmədi",
      "Səhhətimlə bağlı gələ bilməyəcəyəm",
      "Başqa filial və ya mütəxəssis seçmək istəyirəm",
      "Digər səbəb",
    ],
    rescheduledMsg: "✦ Rezervasiya {date} {slot} saatına dəyişdirildi.",
    cancelledMsg: "Rezervasiya ləğv edildi. Səbəb: «{reason}».",
    statusMap: {
      Aktiv: "Aktiv",
      Təsdiqləndi: "Təsdiqləndi",
      "Vaxt Dəyişdirildi": "Vaxt Dəyişdirildi",
      "Ləğv Edildi": "Ləğv Edildi",
    },
    suggested: {
      facialTitle: "Dərin Üz Baxımı & Parıltı",
      facialDesc: "Port Baku / Gənclik",
      facialAction: "Seç",
      stylingTitle: "Axşam Parıltı & Styling Paketi",
      stylingDesc: "2 nəfərlik qrup imkanı",
      stylingAction: "Bax",
    },
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
  ru: {
    nav: {
      home: "Главная",
      salons: "Салоны",
      services: "Услуги",
      specialists: "Специалисты",
      cards: "VIP и карты",
      guide: "Гид",
      contact: "Контакты",
    },
    account: "Кабинет",
    pageTitle: "Личный кабинет",
    pageSub: "Создайте аккаунт, войдите и следите за визитами",
    resetLocal: "Сброс данных",
    logout: "Выйти",
    pointsEq: "Баллы =",
    registerTitle: "✦ Регистрация ✧",
    loginTitle: "✦ Вход в кабинет ✧",
    registerTab: "Регистрация",
    loginTab: "Войти",
    createAccountBtn: "Создать",
    creatingAccount: "Создание...",
    loginBtn: "Войти",
    checking: "Проверка...",
    passwordLabel: "Пароль",
    passwordPlaceholder: "Придумайте пароль",
    emailPlaceholder: "name@example.com",
    phonePlaceholder: "+994 ...",
    authReqError: "Имя, e-mail и пароль обязательны.",
    loginReqError: "Введите e-mail и пароль.",
    userNotFound: "Аккаунт с таким e-mail не найден.",
    accountCreated: "✦ Новый аккаунт создан!",
    loggedIn: "✦ Вы вошли в аккаунт.",
    localResetDone: "✦ Локальные данные сброшены.",
    defaultAccountName: "Новый аккаунт",
    bdayActive: `Сегодня ваш день рождения! Скидка ${BIRTHDAY_DISCOUNT_PERCENT}% активна.`,
    uploadPhoto: "Фото профиля",
    uploading: "Загрузка...",
    photoUploaded: "✦ Фото профиля загружено!",
    firstName: "Имя",
    lastName: "Фамилия",
    email: "E-mail",
    phone: "Телефон",
    birthDate: "Дата рождения",
    bioNote: "Заметка и пожелания",
    bioPlaceholder: "Тихий кабинет, аромат или заметка...",
    studentCardLabel: "Студенческий билет",
    studentCardDefault: "Студ. билет",
    studentVerified: "Подтверждено",
    studentPending: "Ожидание",
    studentFormatErr: "Принимаются только форматы JPG, PNG или WEBP.",
    studentSizeErr: "Размер файла должен быть от 12 КБ до 8 МБ.",
    studentForbiddenErr: "Это не фото студенческого билета.",
    studentKeywordErr: "В имени файла должно быть слово о студенческом билете.",
    studentReadErr: "Не удалось прочитать изображение.",
    studentUploadedMsg: "✦ Студенческий билет отправлен на проверку.",
    studentUploadFail: "Не удалось загрузить файл.",
    studentLogTitle: "Загружен студенческий билет",
    studentNotifTitle: "Студенческий билет отправлен",
    studentNotifMsg: "отправлен на проверку.",
    saveBtn: "Сохранить",
    saving: "Сохранение...",
    savedMsg: "✦ Профиль сохранен!",
    memberPrefix: "Статус:",
    sessionsStat: "Визиты",
    pointsUnit: "Баллов",
    birthdayStat: "День рожд.",
    studentStat: "Студент",
    statusStat: "Статус",
    pointsEquivalentLine: "Эквивалент:",
    pointsToNext: "до {need} баллов",
    maxTier: "Макс. уровень",
    historyTitle: "История записей",
    selectedSessions: "✦ Выбранные сеансы",
    restoreBtn: "Вернуть",
    sessionsHidden: "Сеансы скрыты.",
    noBookingsTitle: "✦ Записей пока нет ✧",
    noBookingsDesc: "Создайте визит в Port Baku, Нариманов или Гянджлик.",
    goBooking: "Новая запись",
    personsSuffix: "чел.",
    guestPrefix: "-й гость:",
    reasonLabel: "Причина:",
    rescheduleBtn: "Перенести",
    cancelBtn: "Отменить",
    busySlot: "Занято",
    freeSlot: "Свободно",
    updateTimeBtn: "Обновить",
    closeBtn: "Закрыть",
    confirmCancelBtn: "Подтвердить",
    goBackBtn: "Назад",
    otherReasonPlaceholder: "Укажите причину...",
    cancelReasons: [
      "Изменились рабочие или личные планы",
      "Не подошел выбранный день или время",
      "Не смогу прийти по состоянию здоровья",
      "Хочу выбрать другой филиал или специалиста",
      "Другая причина",
    ],
    rescheduledMsg: "✦ Запись перенесена на {date} в {slot}.",
    cancelledMsg: "Запись отменена. Причина: «{reason}».",
    statusMap: {
      Aktiv: "Активна",
      Təsdiqləndi: "Подтверждена",
      "Vaxt Dəyişdirildi": "Изменена",
      "Ləğv Edildi": "Отменена",
    },
    suggested: {
      facialTitle: "Уход за лицом и сияние",
      facialDesc: "Port Baku / Гянджлик",
      facialAction: "Выбрать",
      stylingTitle: "Вечерний стайлинг-пакет",
      stylingDesc: "Группа на 2 чел.",
      stylingAction: "Смотреть",
    },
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
    pageTitle: "Personal Account",
    pageSub: "Create an account, sign in, and track your sessions",
    resetLocal: "Reset Local",
    logout: "Log Out",
    pointsEq: "Pts =",
    registerTitle: "✦ Registration ✧",
    loginTitle: "✦ Account Sign In ✧",
    registerTab: "Register",
    loginTab: "Sign In",
    createAccountBtn: "Create",
    creatingAccount: "Creating...",
    loginBtn: "Sign In",
    checking: "Checking...",
    passwordLabel: "Password",
    passwordPlaceholder: "Create a password",
    emailPlaceholder: "name@example.com",
    phonePlaceholder: "+994 ...",
    authReqError: "First name, email, and password are required.",
    loginReqError: "Enter your email and password.",
    userNotFound: "No account found with this email.",
    accountCreated: "✦ New account created!",
    loggedIn: "✦ Signed in to your account.",
    localResetDone: "✦ Local data reset.",
    defaultAccountName: "New Account",
    bdayActive: `Happy Birthday! ${BIRTHDAY_DISCOUNT_PERCENT}% Discount is active.`,
    uploadPhoto: "Upload Photo",
    uploading: "Uploading...",
    photoUploaded: "✦ Profile photo uploaded!",
    firstName: "First Name",
    lastName: "Last Name",
    email: "Email",
    phone: "Phone",
    birthDate: "Birth Date",
    bioNote: "Note & Preference",
    bioPlaceholder: "Quiet room, scent, or note...",
    studentCardLabel: "Student ID photo",
    studentCardDefault: "Student ID",
    studentVerified: "Verified",
    studentPending: "Pending",
    studentFormatErr: "Only JPG, PNG, or WEBP student ID images are accepted.",
    studentSizeErr: "File size must be between 12 KB and 8 MB.",
    studentForbiddenErr: "This is not a student ID image.",
    studentKeywordErr: "File name must include a student ID keyword.",
    studentReadErr: "Could not read image.",
    studentUploadedMsg: "✦ Student ID submitted for approval.",
    studentUploadFail: "Failed to upload file.",
    studentLogTitle: "Student ID uploaded",
    studentNotifTitle: "Student ID submitted",
    studentNotifMsg: "submitted for approval.",
    saveBtn: "Save Changes",
    saving: "Saving...",
    savedMsg: "✦ Profile saved!",
    memberPrefix: "Tier:",
    sessionsStat: "Sessions",
    pointsUnit: "Pts",
    birthdayStat: "Birthday",
    studentStat: "Student",
    statusStat: "Status",
    pointsEquivalentLine: "Value:",
    pointsToNext: "{need} pts to next",
    maxTier: "Max tier",
    historyTitle: "Booking History",
    selectedSessions: "✦ Featured Sessions",
    restoreBtn: "Restore",
    sessionsHidden: "Sessions hidden.",
    noBookingsTitle: "✦ No bookings yet ✧",
    noBookingsDesc: "Book at Port Baku, Narimanov, or Ganjlik.",
    goBooking: "New Booking",
    personsSuffix: "guests",
    guestPrefix: "guest:",
    reasonLabel: "Reason:",
    rescheduleBtn: "Reschedule",
    cancelBtn: "Cancel",
    busySlot: "Booked",
    freeSlot: "Free",
    updateTimeBtn: "Update",
    closeBtn: "Close",
    confirmCancelBtn: "Confirm",
    goBackBtn: "Go Back",
    otherReasonPlaceholder: "Enter reason...",
    cancelReasons: [
      "Work or personal plans changed",
      "Selected date or time no longer fits",
      "Unable to attend due to health",
      "Want to choose another branch or specialist",
      "Other reason",
    ],
    rescheduledMsg: "✦ Booking rescheduled to {date} at {slot}.",
    cancelledMsg: "Booking cancelled. Reason: «{reason}».",
    statusMap: {
      Aktiv: "Active",
      Təsdiqləndi: "Confirmed",
      "Vaxt Dəyişdirildi": "Rescheduled",
      "Ləğv Edildi": "Cancelled",
    },
    suggested: {
      facialTitle: "Deep Facial & Glow",
      facialDesc: "Port Baku / Ganjlik",
      facialAction: "Select",
      stylingTitle: "Evening Styling Set",
      stylingDesc: "2-guest option",
      stylingAction: "View",
    },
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
    pageTitle: "Kişisel Hesap",
    pageSub: "Hesap oluşturun, giriş yapın ve seansları izleyin",
    resetLocal: "Yerel Sıfırla",
    logout: "Çıkış",
    pointsEq: "Puan =",
    registerTitle: "✦ Kayıt Ol ✧",
    loginTitle: "✦ Hesaba Giriş ✧",
    registerTab: "Kayıt Ol",
    loginTab: "Giriş Yap",
    createAccountBtn: "Oluştur",
    creatingAccount: "Oluşturuluyor...",
    loginBtn: "Giriş Yap",
    checking: "Kontrol...",
    passwordLabel: "Şifre",
    passwordPlaceholder: "Şifre oluşturun",
    emailPlaceholder: "name@example.com",
    phonePlaceholder: "+994 ...",
    authReqError: "Ad, e-posta ve şifre zorunludur.",
    loginReqError: "E-posta ve şifreyi girin.",
    userNotFound: "Bu e-posta ile hesap bulunamadı.",
    accountCreated: "✦ Yeni hesap oluşturuldu!",
    loggedIn: "✦ Hesabınıza giriş yaptınız.",
    localResetDone: "✦ Yerel veriler sıfırlandı.",
    defaultAccountName: "Yeni Hesap",
    bdayActive: `Doğum gününüz kutlu olsun! %${BIRTHDAY_DISCOUNT_PERCENT} indirim aktif.`,
    uploadPhoto: "Fotoğraf Yükle",
    uploading: "Yükleniyor...",
    photoUploaded: "✦ Profil fotoğrafı yüklendi!",
    firstName: "Ad",
    lastName: "Soyad",
    email: "E-posta",
    phone: "Telefon",
    birthDate: "Doğum Tarihi",
    bioNote: "Not & İstek",
    bioPlaceholder: "Sessiz oda, koku veya not...",
    studentCardLabel: "Öğrenci kartı",
    studentCardDefault: "Öğrenci kartı",
    studentVerified: "Onaylandı",
    studentPending: "Beklemede",
    studentFormatErr: "Yalnızca JPG, PNG veya WEBP öğrenci kartı kabul edilir.",
    studentSizeErr: "Dosya boyutu 12 KB – 8 MB arasında olmalıdır.",
    studentForbiddenErr: "Bu bir öğrenci kartı görseli değildir.",
    studentKeywordErr: "Dosya adında öğrenci kartı anahtar kelimesi olmalıdır.",
    studentReadErr: "Görsel okunamadı.",
    studentUploadedMsg: "✦ Öğrenci kartı onaya gönderildi.",
    studentUploadFail: "Dosya yüklenemedi.",
    studentLogTitle: "Öğrenci kartı yüklendi",
    studentNotifTitle: "Öğrenci kartı gönderildi",
    studentNotifMsg: "onaya gönderildi.",
    saveBtn: "Kaydet",
    saving: "Kaydediliyor...",
    savedMsg: "✦ Profiliniz kaydedildi!",
    memberPrefix: "Üye:",
    sessionsStat: "Seanslar",
    pointsUnit: "Puan",
    birthdayStat: "Doğum Günü",
    studentStat: "Öğrenci",
    statusStat: "Durum",
    pointsEquivalentLine: "Karşılığı:",
    pointsToNext: "{need} puan kaldı",
    maxTier: "Maks. seviye",
    historyTitle: "Randevu Geçmişi",
    selectedSessions: "✦ Seçilmiş Seanslar",
    restoreBtn: "Geri Yükle",
    sessionsHidden: "Seanslar gizlendi.",
    noBookingsTitle: "✦ Henüz randevu yok ✧",
    noBookingsDesc: "Port Baku, Nerimanov veya Gençlik'te oluşturun.",
    goBooking: "Yeni Rezervasyon",
    personsSuffix: "kişi",
    guestPrefix: ". kişi:",
    reasonLabel: "Sebep:",
    rescheduleBtn: "Saat Değiştir",
    cancelBtn: "İptal Et",
    busySlot: "Dolu",
    freeSlot: "Boş",
    updateTimeBtn: "Güncelle",
    closeBtn: "Kapat",
    confirmCancelBtn: "Onayla",
    goBackBtn: "Geri Dön",
    otherReasonPlaceholder: "Sebebi yazın...",
    cancelReasons: [
      "İş veya kişisel planımda değişiklik oldu",
      "Seçtiğim gün veya saat uygun olmadı",
      "Sağlık durumum nedeniyle gelemeyeceğim",
      "Başka şube veya uzman seçmek istiyorum",
      "Diğer sebep",
    ],
    rescheduledMsg: "✦ Randevu {date} {slot} saatine değiştirildi.",
    cancelledMsg: "Randevu iptal edildi. Sebep: «{reason}».",
    statusMap: {
      Aktiv: "Aktif",
      Təsdiqləndi: "Onaylandı",
      "Vaxt Dəyişdirildi": "Değiştirildi",
      "Ləğv Edildi": "İptal Edildi",
    },
    suggested: {
      facialTitle: "Derin Bakım & Parıltı",
      facialDesc: "Port Baku / Gençlik",
      facialAction: "Seç",
      stylingTitle: "Akşam Styling Paketi",
      stylingDesc: "2 kişilik seçenek",
      stylingAction: "İncele",
    },
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

function validateStudentCardFile(
  fileName: string,
  mimeType: string,
  fileSize: number,
  dataUrl: string,
  ui: (typeof UI_TEXT)[Lang]
): { valid: boolean; message: string } {
  const allowedMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (!allowedMimes.includes(mimeType.toLowerCase())) {
    return { valid: false, message: ui.studentFormatErr };
  }
  if (fileSize < 12 * 1024 || fileSize > 8 * 1024 * 1024) {
    return { valid: false, message: ui.studentSizeErr };
  }
  const lower = fileName.toLowerCase();
  const forbiddenWords = [
    "selfie", "avatar", "profile", "cat", "dog", "beach", "nature",
    "food", "burger", "car", "meme", "screenshot", "wallpaper", "flower",
  ];
  if (forbiddenWords.some((w) => lower.includes(w))) {
    return { valid: false, message: ui.studentForbiddenErr };
  }
  const studentWords = [
    "telebe", "tələbə", "student", "kart", "card", "bilet", "uni",
    "universitet", "university", "college", "kollec", "akademiya", "academy", "id",
    "ogrenci", "öğrenci", "студ",
  ];
  if (!studentWords.some((k) => lower.includes(k))) {
    return { valid: false, message: ui.studentKeywordErr };
  }
  if (!dataUrl.startsWith("data:image/")) {
    return { valid: false, message: ui.studentReadErr };
  }
  return { valid: true, message: ui.studentUploadedMsg };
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
    presetId: row.preset_id ?? fallback?.presetId ?? "",
    firstName: row.first_name || fallback?.firstName || "",
    lastName: row.last_name || fallback?.lastName || "",
    email: row.email,
    phone: row.phone || fallback?.phone || "",
    birthDate: row.birth_date || fallback?.birthDate || "",
    password: fallback?.password || "",
    bonusPoints: Number(row.bonus_points ?? fallback?.bonusPoints ?? 0),
    vipTier: normalizeVipTier(row.vip_tier || fallback?.vipTier),
    createdAt: fallback?.createdAt || new Date().toISOString(),
    avatarUrl: row.avatar_url ?? fallback?.avatarUrl ?? "",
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
    id: existingRow?.id || user.id || `USR-${Date.now()}`,
    preset_id: existingRow?.preset_id ?? user.presetId ?? "",
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email.trim().toLowerCase(),
    phone: user.phone,
    birth_date: user.birthDate,
    bonus_points: user.bonusPoints,
    vip_tier: user.vipTier,
    avatar_url: user.avatarUrl || "",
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

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authEmail, setAuthEmail] = useState<string>("");
  const [authPassword, setAuthPassword] = useState<string>("");
  const [authError, setAuthError] = useState<string>("");

  const [user, setUser] = useState<RoseaUser>(createEmptyUser);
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
  const [cancelReasonIndex, setCancelReasonIndex] = useState<number>(0);
  const [cancelCustomReason, setCancelCustomReason] = useState<string>("");

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const langBoxRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const t = UI_TEXT[lang];

  const suggestedSessions = useMemo(
    () => [
      {
        id: "facial-glow",
        title: t.suggested.facialTitle,
        desc: t.suggested.facialDesc,
        href: "/booking",
        actionLabel: t.suggested.facialAction,
      },
      {
        id: "evening-styling",
        title: t.suggested.stylingTitle,
        desc: t.suggested.stylingDesc,
        href: "/services",
        actionLabel: t.suggested.stylingAction,
      },
    ],
    [t]
  );

  const loadBookingsForEmail = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setBookings([]);
      return;
    }

    if (isSupabaseConfigured) {
      const remoteBookings = await fetchBookingsFromSupabase();
      const mine = (remoteBookings ?? [])
        .map(bookingRowToSavedBooking)
        .filter(
          (bk) => (bk.customerEmail || "").trim().toLowerCase() === cleanEmail
        );
      setBookings(mine);
    } else {
      const raw = localStorage.getItem(STORAGE_BOOKINGS_KEY);
      if (!raw) {
        setBookings([]);
        return;
      }
      try {
        const list = JSON.parse(raw) as SavedBooking[];
        setBookings(
          list.filter(
            (bk) => (bk.customerEmail || "").trim().toLowerCase() === cleanEmail
          )
        );
      } catch {
        setBookings([]);
      }
    }
  };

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

    const hydrateSession = async () => {
      const savedUserRaw = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
      if (!savedUserRaw) {
        setIsAuthenticated(false);
        setUser(createEmptyUser());
        setBookings([]);
        return;
      }

      try {
        const parsed = JSON.parse(savedUserRaw) as RoseaUser;
        const email = (parsed.email || "").trim().toLowerCase();
        if (!email) {
          setIsAuthenticated(false);
          setUser(createEmptyUser());
          setBookings([]);
          return;
        }

        let hydrated: RoseaUser = { ...createEmptyUser(), ...parsed };
        if (isSupabaseConfigured) {
          const remoteProfile = await fetchProfileByEmailFromSupabase(email);
          if (remoteProfile) {
            hydrated = profileRowToRoseaUser(remoteProfile, parsed);
          }
        }

        setUser(hydrated);
        setIsAuthenticated(true);
        await loadBookingsForEmail(email);
      } catch {
        setIsAuthenticated(false);
        setUser(createEmptyUser());
        setBookings([]);
      }
    };

    hydrateSession();

    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("rosea_owner_bridge");
      channelRef.current = bc;
      bc.onmessage = () => {
        hydrateSession();
      };
    }

    const handleStorage = () => {
      hydrateSession();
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
    setSavedNotice("");
    setStudentError("");
    setAuthError("");
    localStorage.setItem("rosea_lang", newLang);
  };

  const isBirthday = useMemo(
    () => checkIsBirthday(user.birthDate),
    [user.birthDate]
  );

  const hasStudentCardPhoto = Boolean(
    user.studentVerifiedPhoto && user.studentCardStatus !== "rejected"
  );

  const pointsSummary = useMemo(() => {
    const safePoints = Math.max(0, Number(user.bonusPoints) || 0);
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
    return { safePoints, aznValue, nextTier, pointsToNext };
  }, [user.bonusPoints]);

  const visibleSuggestedSessions = useMemo(
    () =>
      suggestedSessions.filter((item) => !dismissedSessionIds.includes(item.id)),
    [suggestedSessions, dismissedSessionIds]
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
    const cleanEmail = nextUser.email.trim().toLowerCase();
    const normalizedUser: RoseaUser = {
      ...nextUser,
      id: nextUser.id || `USR-${Date.now()}`,
      email: cleanEmail,
      createdAt: nextUser.createdAt || new Date().toISOString(),
    };

    setUser(normalizedUser);
    localStorage.setItem(
      STORAGE_CURRENT_USER_KEY,
      JSON.stringify(normalizedUser)
    );

    const rawUsers = localStorage.getItem(STORAGE_USERS_KEY);
    let list: RoseaUser[] = [];
    if (rawUsers) {
      try {
        list = JSON.parse(rawUsers) as RoseaUser[];
      } catch {
        list = [];
      }
    }

    const exists = list.some(
      (item) => item.email.toLowerCase() === cleanEmail || item.id === normalizedUser.id
    );
    const updatedList = exists
      ? list.map((item) =>
          item.email.toLowerCase() === cleanEmail || item.id === normalizedUser.id
            ? { ...item, ...normalizedUser }
            : item
        )
      : [normalizedUser, ...list];
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(updatedList));

    if (isSupabaseConfigured && cleanEmail) {
      const existingRow = await fetchProfileByEmailFromSupabase(cleanEmail);
      await upsertProfileToSupabase(
        roseaUserToProfileRow(normalizedUser, existingRow)
      );
    }

    channelRef.current?.postMessage({ type: "SYNC_USER", user: normalizedUser });
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const cleanEmail = user.email.trim().toLowerCase();
    if (!user.firstName.trim() || !cleanEmail || !user.password.trim()) {
      setAuthError(t.authReqError);
      return;
    }

    setIsBusy(true);
    try {
      const newUser: RoseaUser = {
        ...createEmptyUser(),
        ...user,
        id: `USR-${Date.now()}`,
        email: cleanEmail,
        bonusPoints: 0,
        vipTier: "None",
        createdAt: new Date().toISOString(),
      };
      await persistUserPermanently(newUser);
      setIsAuthenticated(true);
      setBookings([]);
      setSavedNotice(t.accountCreated);
    } finally {
      setIsBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const cleanEmail = authEmail.trim().toLowerCase();
    if (!cleanEmail || !authPassword.trim()) {
      setAuthError(t.loginReqError);
      return;
    }

    setIsBusy(true);
    try {
      let matched: RoseaUser | null = null;
      const rawUsers = localStorage.getItem(STORAGE_USERS_KEY);
      if (rawUsers) {
        try {
          const list = JSON.parse(rawUsers) as RoseaUser[];
          matched =
            list.find(
              (u) =>
                u.email.toLowerCase() === cleanEmail &&
                (!u.password || u.password === authPassword)
            ) || null;
        } catch {
          matched = null;
        }
      }

      if (!matched && isSupabaseConfigured) {
        const remote = await fetchProfileByEmailFromSupabase(cleanEmail);
        if (remote) {
          matched = profileRowToRoseaUser(remote);
        }
      }

      if (!matched) {
        setAuthError(t.userNotFound);
        return;
      }

      localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(matched));
      setUser(matched);
      setIsAuthenticated(true);
      await loadBookingsForEmail(cleanEmail);
      setSavedNotice(t.loggedIn);
    } finally {
      setIsBusy(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
    setIsAuthenticated(false);
    setUser(createEmptyUser());
    setBookings([]);
    setAuthEmail("");
    setAuthPassword("");
    setSavedNotice("");
    setAuthError("");
  };

  const handleResetAllLocalData = () => {
    localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
    localStorage.removeItem(STORAGE_USERS_KEY);
    localStorage.removeItem(STORAGE_BOOKINGS_KEY);
    localStorage.removeItem(STORAGE_DISMISSED_SESSIONS_KEY);
    setIsAuthenticated(false);
    setAuthMode("register");
    setUser(createEmptyUser());
    setBookings([]);
    setDismissedSessionIds([]);
    setAuthEmail("");
    setAuthPassword("");
    setSavedNotice(t.localResetDone);
    setAuthError("");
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
        finalAvatarUrl = (await uploadPublicFile("avatars", filePath, file)) || "";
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
        await persistUserPermanently({ ...user, avatarUrl: finalAvatarUrl });
        setSavedNotice(t.photoUploaded);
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
        dataUrl,
        t
      );
      if (!check.valid) {
        setStudentError(check.message);
        setSavedNotice("");
        await persistUserPermanently({
          ...user,
          studentDocName: file.name,
          studentVerifiedPhoto: "",
          studentCardStatus: "rejected",
          studentCardNote: check.message,
        });
        return;
      }

      let storedCardUrl = dataUrl;
      if (isSupabaseConfigured) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `student-card/${Date.now()}-${safeName}`;
        const uploaded = await uploadPublicFile("student-cards", filePath, file);
        if (!uploaded) throw new Error(t.studentUploadFail);
        storedCardUrl = uploaded;
      }

      setStudentError("");
      await persistUserPermanently({
        ...user,
        studentDocName: file.name,
        studentVerifiedPhoto: storedCardUrl,
        studentCardStatus: "pending_admin",
        studentCardNote: check.message,
      });
      setSavedNotice(check.message);

      if (isSupabaseConfigured) {
        const nowLabel = new Date().toLocaleString("az-AZ", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
        await createAdminLogInSupabase({
          id: `std-up-${Date.now()}`,
          type: "student_card_upload",
          title: `${t.studentLogTitle}: ${user.firstName} ${user.lastName}`,
          detail: file.name,
          timestamp_label: nowLabel,
        });
        if (user.email) {
          await createNotificationInSupabase({
            id: `notif-std-${Date.now()}`,
            recipient_email: user.email,
            title: t.studentNotifTitle,
            message: `${file.name} — ${t.studentNotifMsg}`,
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
      await persistUserPermanently(user);
      setSavedNotice(t.savedMsg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    const next = bookings.filter((b) => b.id !== bookingId);
    setBookings(next);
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
      return { ...gd, date: rescheduleDate, timeSlot: rescheduleSlot, price: nextPrice };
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
    setEditingBookingId(null);
    if (isSupabaseConfigured) {
      await upsertBookingToSupabase(savedBookingToBookingRow(updatedBooking));
    }
    channelRef.current?.postMessage({ type: "SYNC_BOOKINGS", bookings: updated });
    setSavedNotice(
      t.rescheduledMsg
        .replace("{date}", rescheduleDate)
        .replace("{slot}", rescheduleSlot)
    );
  };

  const startCancelBooking = (bk: SavedBooking) => {
    setEditingBookingId(null);
    setCancellingBookingId(bk.id);
    setCancelReasonIndex(0);
    setCancelCustomReason("");
  };

  const handleConfirmCancelBooking = async (bk: SavedBooking) => {
    const selectedReason = t.cancelReasons[cancelReasonIndex] || t.cancelReasons[0];
    const isOther = cancelReasonIndex === t.cancelReasons.length - 1;
    const finalReason =
      isOther && cancelCustomReason.trim()
        ? `${selectedReason}: ${cancelCustomReason.trim()}`
        : selectedReason;
    const cancelledBooking: SavedBooking = {
      ...bk,
      status: "Ləğv Edildi",
      cancelReason: finalReason,
    };
    const updated = bookings.map((item) =>
      item.id === bk.id ? cancelledBooking : item
    );
    setBookings(updated);
    setCancellingBookingId(null);
    if (isSupabaseConfigured) {
      await upsertBookingToSupabase(savedBookingToBookingRow(cancelledBooking));
    }
    channelRef.current?.postMessage({ type: "SYNC_BOOKINGS", bookings: updated });
    setSavedNotice(t.cancelledMsg.replace("{reason}", finalReason));
  };

  const displayFullName =
    `${user.firstName} ${user.lastName}`.trim() || t.defaultAccountName;
  const initials =
    `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "R";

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
        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
        html, body {
          background-color: #cfa963;
          color: var(--emerald);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 17px;
          overflow-x: hidden;
        }
        .top-bar {
          position: fixed; top: 0; left: 0; width: 100%; height: 74px; z-index: 100;
          background: rgba(17, 42, 36, 0.96); backdrop-filter: blur(12px);
          border-bottom: 1.5px solid rgba(230, 202, 148, 0.65);
          padding: 0 3%; display: flex; align-items: center; justify-content: space-between; gap: 12px;
        }
        .brand-mark {
          font-family: var(--font-great-vibes), cursive; font-size: 2.75rem;
          color: var(--champagne-bg); text-decoration: none; line-height: 1; flex-shrink: 0;
        }
        .brand-mark span { color: var(--gold); }
        .atelier-pill-nav { min-width: 0; overflow: hidden; }
        .atelier-pill-nav ul {
          list-style: none; display: flex; align-items: center; gap: 8px; flex-wrap: nowrap;
        }
        .atelier-pill-link {
          display: inline-flex; align-items: center; justify-content: center; text-decoration: none;
          font-family: var(--font-cormorant), serif; font-size: 1.18rem; font-weight: 700;
          height: 36px; padding: 0 13px; border-radius: 999px; white-space: nowrap;
          background: rgba(249, 247, 242, 0.08); border: 1px solid rgba(240, 216, 168, 0.45);
          max-width: 165px; overflow: hidden; text-overflow: ellipsis;
        }
        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--champagne-bg); }
        .nav-g-sand { color: var(--sand-gold); }
        .right-controls { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .lang-box { position: relative; flex-shrink: 0; }
        .lang-trigger {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          height: 36px; width: 76px;
          background: var(--emerald-dark); border: 1.5px solid #ffe29e; border-radius: 999px;
          color: #ffe8b5; font-weight: 700; font-size: 0.92rem; cursor: pointer; white-space: nowrap;
        }
        .lang-menu {
          position: absolute; top: calc(100% + 8px); right: 0; min-width: 84px;
          background: var(--emerald-dark); border: 1.5px solid #ffe29e; border-radius: 14px; padding: 6px;
          display: flex; flex-direction: column; gap: 3px; z-index: 150;
        }
        .lang-option { border: none; background: transparent; color: var(--champagne-bg); font-size: 0.92rem; font-weight: 600; padding: 7px 11px; border-radius: 9px; cursor: pointer; }
        .lang-option.selected { background: #ffe8b5; color: var(--emerald-dark); font-weight: 700; }
        .account-text-link {
          display: inline-flex; align-items: center; justify-content: center;
          height: 36px; min-width: 104px; max-width: 135px;
          text-decoration: none; font-size: 0.94rem; font-weight: 700; color: var(--emerald-dark);
          background: linear-gradient(135deg, #fff2cc, var(--gold-soft)); border: 1.5px solid #ffffff;
          padding: 0 14px; border-radius: 999px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .burger-btn { display: none; background: var(--emerald-dark); border: 1px solid var(--gold-soft); border-radius: 8px; padding: 5px 11px; font-size: 1.35rem; color: var(--gold-soft); }
        .rosea-account-stage {
          position: relative; padding: 98px 3% 36px; overflow: hidden; min-height: calc(100vh - 70px);
          background: linear-gradient(145deg, #efd396 0%, #dfb96f 46%, #cfa352 100%);
        }
        .bg-stars-layer { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
        .bg-four-point-star { position: absolute; opacity: 0.55; animation: softStarPulse var(--star-dur, 4.6s) ease-in-out var(--star-delay, 0s) infinite; }
        @keyframes softStarPulse {
          0%, 100% { opacity: 0.35; transform: scale(0.92) rotate(var(--star-rot, 0deg)); }
          50% { opacity: 0.82; transform: scale(1.08) rotate(calc(var(--star-rot, 0deg) + 12deg)); }
        }
        .account-container { position: relative; z-index: 1; max-width: 1440px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
        .fancy-script-banner {
          border-radius: 26px; padding: 16px 26px; min-height: 98px;
          background: linear-gradient(135deg, rgba(30, 70, 60, 0.98) 0%, rgba(17, 42, 36, 0.99) 100%);
          border: 1.5px solid #ffe8b0; display: flex; align-items: center; justify-content: space-between; gap: 14px;
        }
        .banner-copy { min-width: 0; flex: 1; overflow: hidden; }
        .ornate-calligraphy-heading {
          display: flex; align-items: center; gap: 10px;
          font-family: var(--font-great-vibes), cursive; font-size: clamp(2.45rem, 4.1vw, 3.65rem);
          font-weight: 400; line-height: 1.08; color: #f8e2a8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .calligraphy-sub-script {
          font-family: var(--font-cormorant), serif; font-style: italic; font-size: 1.24rem;
          font-weight: 700; color: var(--gold-soft); margin-top: 4px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .calligraphy-star { color: #fff2d2; font-family: var(--font-cormorant), serif; font-size: 0.52em; flex-shrink: 0; }
        .banner-actions { display: flex; flex-wrap: nowrap; gap: 10px; align-items: center; flex-shrink: 0; }
        .auth-card-wrap { max-width: 520px; width: 100%; margin: 12px auto; }
        .auth-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
        .auth-tab {
          height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(230, 202, 148, 0.55);
          background: rgba(249, 247, 242, 0.08); color: var(--champagne-bg); font-weight: 700; font-size: 0.96rem;
          cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .auth-tab.active { background: linear-gradient(135deg, #fff4d6, var(--gold-soft)); color: var(--emerald-dark); }
        .account-grid { display: grid; grid-template-columns: minmax(0, 42fr) minmax(0, 58fr); gap: 18px; align-items: stretch; }
        .luxury-panel {
          position: relative; overflow: hidden; border-radius: 24px; padding: 22px 24px; min-width: 0;
          background: linear-gradient(155deg, var(--emerald) 0%, var(--emerald-dark) 100%);
          color: var(--champagne-bg); border: 1.5px solid #ffe8b0;
          display: flex; flex-direction: column; gap: 14px; height: 100%;
        }
        .fancy-section-title {
          font-family: var(--font-great-vibes), cursive; font-size: 2.45rem; font-weight: 400;
          color: var(--gold-soft); line-height: 1.08; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .avatar-showcase {
          display: flex; align-items: center; gap: 14px; padding: 12px 14px; height: 94px;
          border-radius: 16px; background: rgba(10, 26, 22, 0.48); border: 1.5px solid rgba(230, 202, 148, 0.52);
        }
        .avatar-circle { width: 68px; height: 68px; border-radius: 999px; border: 2.5px solid #fff5d6; background: linear-gradient(135deg, #fff5d6 0%, #e6ca94 45%, #b88a3d 100%); color: var(--emerald-dark); display: flex; align-items: center; justify-content: center; font-family: var(--font-cormorant), serif; font-size: 1.85rem; font-weight: 700; overflow: hidden; flex-shrink: 0; }
        .avatar-circle img { width: 100%; height: 100%; object-fit: cover; }
        .preset-pill {
          display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
          height: 32px; min-width: 76px;
          border: 1px solid rgba(230, 202, 148, 0.52); background: rgba(249, 247, 242, 0.08); color: var(--champagne-bg);
          border-radius: 999px; padding: 0 14px; font-family: var(--font-cormorant), serif; font-style: italic; font-size: 1.05rem; font-weight: 700;
          cursor: pointer; text-align: center; text-decoration: none; white-space: nowrap;
        }
        .preset-pill:hover { background: linear-gradient(135deg, #fff5d6, var(--gold-soft)); color: var(--emerald-dark); border-color: #ffffff; }
        .form-stack { display: flex; flex-direction: column; gap: 11px; flex: 1; }
        .two-col-inputs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .field-group { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .field-label {
          font-family: var(--font-cormorant), serif; font-style: italic; font-size: 1.16rem; font-weight: 700;
          color: var(--gold-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .input-wrap { position: relative; display: flex; align-items: center; }
        .input-icon { position: absolute; left: 11px; color: var(--gold); pointer-events: none; }
        .rosea-input {
          width: 100%; height: 42px; padding: 0 11px 0 34px; border-radius: 12px; border: 1.5px solid rgba(230, 202, 148, 0.62);
          background: var(--champagne-bg); color: var(--emerald-dark); font-family: var(--font-jakarta), sans-serif; font-size: 0.96rem; font-weight: 600; outline: none;
        }
        .gold-submit-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          height: 40px; padding: 0 18px; border-radius: 999px; flex-shrink: 0;
          border: 1.5px solid #fff5d6; background: linear-gradient(135deg, #fff4d6 0%, var(--gold-soft) 50%, var(--gold) 100%);
          color: var(--emerald-dark); font-size: 0.95rem; font-weight: 700; cursor: pointer; text-decoration: none;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 240px;
        }
        .ghost-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          height: 36px; padding: 0 14px; border-radius: 999px; flex-shrink: 0;
          border: 1px solid rgba(230, 202, 148, 0.55); background: rgba(249, 247, 242, 0.08);
          color: var(--gold-soft); font-size: 0.9rem; font-weight: 700; cursor: pointer;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 185px;
        }
        .stats-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        .stat-box {
          height: 98px; padding: 14px 12px; border-radius: 16px;
          background: linear-gradient(135deg, #fffdf7, var(--sand-gold)); color: var(--emerald-dark);
          border: 1.5px solid #fff2d2; display: flex; flex-direction: column; align-items: center; justify-content: center;
          overflow: hidden;
        }
        .stat-num { font-family: var(--font-cormorant), serif; font-size: 1.95rem; font-weight: 700; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
        .stat-cap { font-family: var(--font-cormorant), serif; font-style: italic; font-weight: 700; font-size: 1.2rem; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
        .points-simple-line {
          min-height: 48px; padding: 11px 16px; border-radius: 15px;
          background: rgba(249, 247, 242, 0.09); border: 1px solid rgba(230, 202, 148, 0.5);
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          font-size: 1.02rem; color: #fff3d6;
        }
        .points-simple-line > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .history-card { padding: 14px 16px; border-radius: 16px; background: rgba(249, 247, 242, 0.08); border: 1.5px solid rgba(230, 202, 148, 0.52); display: flex; flex-direction: column; gap: 7px; }
        .booking-status-chip { padding: 3px 11px; border-radius: 999px; font-size: 0.88rem; font-weight: 700; border: 1px solid rgba(230, 202, 148, 0.55); background: rgba(230, 202, 148, 0.18); color: #fff3d6; white-space: nowrap; flex-shrink: 0; }
        .booking-status-chip.cancelled { background: rgba(239, 68, 68, 0.22); border-color: rgba(252, 165, 165, 0.7); color: #fecaca; }
        .booking-action-row { margin-top: 4px; display: flex; flex-wrap: nowrap; gap: 8px; height: 34px; align-items: center; }
        .reschedule-btn { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 999px; border: 1px solid #fff3d6; background: linear-gradient(135deg, #fff2d2, var(--gold-soft)); color: var(--emerald-dark); font-size: 0.88rem; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
        .cancel-booking-btn { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(252, 165, 165, 0.7); background: rgba(153, 27, 27, 0.35); color: #fecaca; font-size: 0.88rem; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
        .inline-manage-box { margin-top: 6px; padding: 12px; border-radius: 14px; background: rgba(10, 26, 22, 0.72); border: 1px solid rgba(230, 202, 148, 0.55); display: flex; flex-direction: column; gap: 10px; }
        .reschedule-slots-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(106px, 1fr)); gap: 7px; }
        .slot-card-btn { padding: 8px; border-radius: 11px; border: 1px solid rgba(230, 202, 148, 0.52); background: rgba(249, 247, 242, 0.08); color: var(--champagne-bg); font-size: 0.9rem; font-weight: 700; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; }
        .slot-card-btn.selected { background: linear-gradient(135deg, #fff3d6, var(--gold-soft)); color: var(--emerald-dark); border-color: #ffffff; }
        .slot-card-btn.busy { opacity: 0.55; background: rgba(153, 27, 27, 0.24); color: #fecaca; cursor: not-allowed; }
        .cancel-reason-list { display: flex; flex-direction: column; gap: 6px; }
        .cancel-reason-option { display: flex; align-items: center; gap: 8px; padding: 8px 11px; border-radius: 10px; background: rgba(249, 247, 242, 0.06); border: 1px solid rgba(230, 202, 148, 0.32); font-size: 0.92rem; font-weight: 600; color: var(--champagne-bg); cursor: pointer; }
        .cancel-reason-option.active { background: rgba(230, 202, 148, 0.2); border-color: #fff3d6; }
        .spotlight-ribbon {
          min-height: 92px; padding: 18px 22px; border-radius: 16px;
          background: linear-gradient(135deg, #fffdf7, var(--champagne-warm)); color: var(--emerald-dark);
          border: 1.5px solid #fff2d2; display: flex; align-items: center; justify-content: space-between; gap: 14px;
        }
        .spotlight-ribbon > div { min-width: 0; flex: 1; overflow: hidden; }
        .spotlight-ribbon p { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .suggested-sessions-box { padding: 14px 16px; border-radius: 16px; background: rgba(10, 26, 22, 0.45); border: 1px solid rgba(230, 202, 148, 0.45); display: flex; flex-direction: column; gap: 10px; margin-top: auto; }
        .suggested-row {
          height: 54px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
          font-size: 1.02rem; color: var(--champagne-bg); padding: 0 14px; border-radius: 12px; background: rgba(249, 247, 242, 0.06);
        }
        .suggested-row > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 1; }
        .dismiss-session-btn { width: 30px; height: 30px; border-radius: 999px; flex-shrink: 0; border: 1px solid rgba(252, 165, 165, 0.65); background: rgba(239, 68, 68, 0.16); color: #fecaca; font-size: 0.92rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
        .restore-sessions-btn { background: transparent; border: 1px solid rgba(230, 202, 148, 0.45); color: var(--gold-soft); border-radius: 999px; height: 30px; padding: 0 12px; font-size: 0.88rem; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }
        .msg-success { padding: 10px 14px; border-radius: 12px; font-size: 0.95rem; font-weight: 700; background: rgba(230, 202, 148, 0.25); color: #fff5dc; border: 1px solid var(--gold-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .msg-error { padding: 9px 12px; border-radius: 11px; font-size: 0.92rem; font-weight: 700; background: rgba(239, 68, 68, 0.22); color: #fecaca; border: 1px solid rgba(252, 165, 165, 0.65); }
        .minimal-footer { position: relative; z-index: 1; background: var(--emerald-dark); color: var(--sand-gold); padding: 20px 4%; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; font-size: 0.96rem; border-top: 1.5px solid rgba(230, 202, 148, 0.6); }
        .footer-links { display: flex; gap: 20px; }
        .footer-links a { color: var(--gold-soft); text-decoration: none; font-weight: 600; }
        @media (max-width: 1180px) {
          .atelier-pill-nav { display: none; }
          .atelier-pill-nav.open { display: block; position: absolute; top: 100%; left: 0; width: 100%; background: var(--emerald); padding: 20px 6%; overflow: visible; }
          .atelier-pill-nav.open ul { flex-direction: column; align-items: flex-start; gap: 10px; }
          .burger-btn { display: inline-block; }
          .account-grid { grid-template-columns: 1fr; }
          .fancy-script-banner { flex-wrap: wrap; height: auto; }
        }
        @media (max-width: 680px) {
          .two-col-inputs, .stats-strip { grid-template-columns: 1fr; }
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
            <div className="banner-copy">
              <h1 className="ornate-calligraphy-heading">
                <span className="calligraphy-star">✦</span>
                <span>{t.pageTitle}</span>
                <span className="calligraphy-star">✧</span>
              </h1>
              <p className="calligraphy-sub-script">{t.pageSub}</p>
            </div>
            <div className="banner-actions">
              <button
                type="button"
                className="ghost-btn"
                onClick={handleResetAllLocalData}
              >
                <RotateCcw size={15} /> {t.resetLocal}
              </button>
              {isAuthenticated && (
                <>
                  <button type="button" className="ghost-btn" onClick={handleLogout}>
                    <LogOut size={15} /> {t.logout}
                  </button>
                  <span className="gold-submit-btn" style={{ cursor: "default", height: 36 }}>
                    <Award size={15} /> {pointsSummary.safePoints} {t.pointsEq}{" "}
                    {pointsSummary.aznValue} AZN
                  </span>
                  <Link href="/booking" className="gold-submit-btn" style={{ height: 36 }}>
                    {t.goBooking} <ArrowRight size={15} />
                  </Link>
                </>
              )}
            </div>
          </section>

          {!isAuthenticated ? (
            <section className="luxury-panel auth-card-wrap">
              <div className="fancy-section-title" style={{ textAlign: "center" }}>
                {authMode === "register" ? t.registerTitle : t.loginTitle}
              </div>
              <div className="auth-tabs" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className={`auth-tab ${authMode === "register" ? "active" : ""}`}
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                  }}
                >
                  {t.registerTab}
                </button>
                <button
                  type="button"
                  className={`auth-tab ${authMode === "login" ? "active" : ""}`}
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                >
                  {t.loginTab}
                </button>
              </div>

              {authError && (
                <div className="msg-error" style={{ marginBottom: 10 }}>
                  {authError}
                </div>
              )}

              {authMode === "register" ? (
                <form onSubmit={handleRegisterSubmit} className="form-stack">
                  <div className="two-col-inputs">
                    <div className="field-group">
                      <label className="field-label">{t.firstName}</label>
                      <input
                        type="text"
                        className="rosea-input"
                        style={{ paddingLeft: 12 }}
                        placeholder={t.firstName}
                        value={user.firstName}
                        onChange={(e) => setUser({ ...user, firstName: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">{t.lastName}</label>
                      <input
                        type="text"
                        className="rosea-input"
                        style={{ paddingLeft: 12 }}
                        placeholder={t.lastName}
                        value={user.lastName}
                        onChange={(e) => setUser({ ...user, lastName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label">{t.email}</label>
                    <input
                      type="email"
                      className="rosea-input"
                      style={{ paddingLeft: 12 }}
                      placeholder={t.emailPlaceholder}
                      value={user.email}
                      onChange={(e) => setUser({ ...user, email: e.target.value })}
                    />
                  </div>
                  <div className="two-col-inputs">
                    <div className="field-group">
                      <label className="field-label">{t.phone}</label>
                      <input
                        type="tel"
                        className="rosea-input"
                        style={{ paddingLeft: 12 }}
                        placeholder={t.phonePlaceholder}
                        value={user.phone}
                        onChange={(e) => setUser({ ...user, phone: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">{t.birthDate}</label>
                      <input
                        type="date"
                        className="rosea-input"
                        style={{ paddingLeft: 12 }}
                        value={user.birthDate}
                        onChange={(e) => setUser({ ...user, birthDate: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label">{t.passwordLabel}</label>
                    <input
                      type="password"
                      className="rosea-input"
                      style={{ paddingLeft: 12 }}
                      placeholder={t.passwordPlaceholder}
                      value={user.password}
                      onChange={(e) => setUser({ ...user, password: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="gold-submit-btn" style={{ maxWidth: "100%" }} disabled={isBusy}>
                    {isBusy ? t.creatingAccount : t.createAccountBtn}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLoginSubmit} className="form-stack">
                  <div className="field-group">
                    <label className="field-label">{t.email}</label>
                    <input
                      type="email"
                      className="rosea-input"
                      style={{ paddingLeft: 12 }}
                      placeholder={t.emailPlaceholder}
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">{t.passwordLabel}</label>
                    <input
                      type="password"
                      className="rosea-input"
                      style={{ paddingLeft: 12 }}
                      placeholder={t.passwordLabel}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="gold-submit-btn" style={{ maxWidth: "100%" }} disabled={isBusy}>
                    {isBusy ? t.checking : t.loginBtn}
                  </button>
                </form>
              )}
            </section>
          ) : (
            <>
              {isBirthday && (
                <div className="msg-success" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Sparkles size={17} style={{ flexShrink: 0 }} />
                  <span>{t.bdayActive}</span>
                </div>
              )}

              <div className="account-grid">
                <section className="luxury-panel">
                  <div className="fancy-section-title">✦ {displayFullName} ✧</div>

                  <div className="avatar-showcase">
                    <div className="avatar-circle">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt={t.uploadPhoto} />
                      ) : (
                        <span>{initials}</span>
                      )}
                    </div>
                    <label className="gold-submit-btn" style={{ height: 38, padding: "0 16px", fontSize: "0.92rem" }}>
                      <Camera size={15} /> {isBusy ? t.uploading : t.uploadPhoto}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isBusy}
                        onChange={handlePhotoUpload}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>

                  <form onSubmit={handleSaveProfile} className="form-stack">
                    <div className="two-col-inputs">
                      <div className="field-group">
                        <label className="field-label">{t.firstName}</label>
                        <div className="input-wrap">
                          <User size={15} className="input-icon" />
                          <input
                            type="text"
                            className="rosea-input"
                            value={user.firstName}
                            onChange={(e) => setUser({ ...user, firstName: e.target.value })}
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
                            value={user.lastName}
                            onChange={(e) => setUser({ ...user, lastName: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label">{t.email}</label>
                      <div className="input-wrap">
                        <Mail size={15} className="input-icon" />
                        <input
                          type="email"
                          className="rosea-input"
                          value={user.email}
                          onChange={(e) => setUser({ ...user, email: e.target.value })}
                        />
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
                            value={user.phone}
                            onChange={(e) => setUser({ ...user, phone: e.target.value })}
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
                            value={user.birthDate}
                            onChange={(e) => setUser({ ...user, birthDate: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="field-group">
                      <label className="field-label">{t.bioNote}</label>
                      <div className="input-wrap">
                        <Heart size={15} className="input-icon" />
                        <input
                          type="text"
                          className="rosea-input"
                          value={user.bioNote || ""}
                          onChange={(e) => setUser({ ...user, bioNote: e.target.value })}
                          placeholder={t.bioPlaceholder}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        minHeight: 54,
                        padding: "11px 14px",
                        borderRadius: 13,
                        border: "1px dashed rgba(230, 202, 148, 0.55)",
                        background: "rgba(10, 26, 22, 0.38)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                      }}
                    >
                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          fontFamily: "var(--font-cormorant), serif",
                          fontStyle: "italic",
                          fontSize: "1.14rem",
                          fontWeight: 700,
                          color: "var(--gold-soft)",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        <GraduationCap size={17} style={{ flexShrink: 0 }} />
                        <span>{t.studentCardLabel}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          disabled={isBusy}
                          onChange={handleStudentCardUpload}
                          style={{ display: "none" }}
                        />
                      </label>

                      {studentError && (
                        <div className="msg-error" style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}>
                          <AlertCircle size={15} style={{ flexShrink: 0 }} />
                          <span>{studentError}</span>
                        </div>
                      )}

                      {hasStudentCardPhoto && !studentError && (
                        <div style={{ marginTop: 5, fontSize: "0.92rem", color: "#fff3d6", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          ✦ {user.studentDocName || t.studentCardDefault} (
                          {user.studentCardStatus === "verified" ? t.studentVerified : t.studentPending})
                        </div>
                      )}
                    </div>

                    {savedNotice && !studentError && (
                      <div className="msg-success" style={{ display: "flex", alignItems: "center", gap: 7 }}>
                        <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                        <span>{savedNotice}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="gold-submit-btn"
                      disabled={isBusy}
                      style={{ marginTop: "auto", maxWidth: "100%" }}
                    >
                      <Save size={15} /> {isBusy ? t.saving : t.saveBtn}
                    </button>
                  </form>
                </section>

                <section className="luxury-panel">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, height: 42 }}>
                    <div className="fancy-section-title">
                      <History size={23} style={{ display: "inline", marginRight: 8 }} />
                      {t.historyTitle}
                    </div>
                    <span style={{ fontFamily: "var(--font-cormorant), serif", fontStyle: "italic", fontSize: "1.3rem", fontWeight: 700, color: "var(--gold-soft)", whiteSpace: "nowrap", flexShrink: 0 }}>
                      <Crown size={17} style={{ display: "inline", marginRight: 5 }} />
                      {t.memberPrefix} {user.vipTier}
                    </span>
                  </div>

                  <div className="stats-strip">
                    <div className="stat-box">
                      <div className="stat-num">{bookings.length}</div>
                      <div className="stat-cap">{t.sessionsStat}</div>
                    </div>
                    <div className="stat-box">
                      <div className="stat-num">{pointsSummary.safePoints} {t.pointsUnit}</div>
                      <div className="stat-cap">{pointsSummary.aznValue} AZN</div>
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
                        {isBirthday ? t.birthdayStat : hasStudentCardPhoto ? t.studentStat : t.statusStat}
                      </div>
                    </div>
                  </div>

                  <div className="points-simple-line">
                    <span>
                      <b>{t.pointsEquivalentLine}</b> {pointsSummary.safePoints} {t.pointsUnit.toLowerCase()} = {pointsSummary.aznValue} AZN
                    </span>
                    <span style={{ color: "var(--gold-soft)", fontWeight: 700, flexShrink: 0 }}>
                      {pointsSummary.nextTier
                        ? `${pointsSummary.nextTier.points} ${t.pointsToNext.replace("{need}", String(pointsSummary.pointsToNext))}`
                        : t.maxTier}
                    </span>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="spotlight-ribbon">
                      <div>
                        <div style={{ fontFamily: "var(--font-great-vibes), cursive", fontSize: "2.25rem", lineHeight: 1.08, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {t.noBookingsTitle}
                        </div>
                        <p style={{ fontSize: "1.02rem", marginTop: 4, fontWeight: 600 }}>
                          {t.noBookingsDesc}
                        </p>
                      </div>
                      <Link href="/booking" className="gold-submit-btn" style={{ height: 42, padding: "0 20px", fontSize: "0.98rem" }}>
                        <Star size={16} /> {t.goBooking}
                      </Link>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {bookings.map((bk) => {
                        const isCancelled = bk.status === "Ləğv Edildi";
                        const isEditing = editingBookingId === bk.id;
                        const isCancelling = cancellingBookingId === bk.id;
                        const occupiedSlots = isEditing
                          ? getOccupiedSlotsForBooking(bk, rescheduleDate)
                          : new Set<string>();
                        const statusKey = (bk.status || "Aktiv") as BookingStatusType;

                        return (
                          <div key={bk.id} className="history-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, overflow: "hidden", fontWeight: 700, fontSize: "1.06rem", color: "#fff3d6" }}>
                                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  ✦ {bk.branch} · {bk.guestsCount} {t.personsSuffix} · <b>{bk.finalPrice} AZN</b>
                                </span>
                                <span className={`booking-status-chip ${isCancelled ? "cancelled" : ""}`}>
                                  {t.statusMap[statusKey] || statusKey}
                                </span>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                                <span style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--gold-soft)", whiteSpace: "nowrap" }}>
                                  +{bk.earnedPoints} {t.pointsUnit.toLowerCase()}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBooking(bk.id)}
                                  aria-label={t.cancelBtn}
                                  style={{ background: "transparent", border: "none", color: "#fca5a5", cursor: "pointer", display: "inline-flex" }}
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: "0.98rem", color: "var(--champagne-bg)" }}>
                              {bk.guestsDetails.map((gd) => (
                                <div key={`${bk.id}-${gd.guestNumber}`} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  - {bk.guestsCount > 1 ? `${gd.guestNumber}${t.guestPrefix} ` : ""}
                                  <b>{gd.serviceName}</b> — {gd.specialistName} ({gd.date} · {gd.timeSlot})
                                </div>
                              ))}
                            </div>

                            {isCancelled && bk.cancelReason && (
                              <div style={{ fontSize: "0.94rem", color: "#fecaca", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {t.reasonLabel} {bk.cancelReason}
                              </div>
                            )}

                            {!isCancelled && (
                              <div className="booking-action-row">
                                <button type="button" className="reschedule-btn" onClick={() => startRescheduleBooking(bk)}>
                                  <CalendarClock size={15} /> {t.rescheduleBtn}
                                </button>
                                <button type="button" className="cancel-booking-btn" onClick={() => startCancelBooking(bk)}>
                                  <XCircle size={15} /> {t.cancelBtn}
                                </button>
                              </div>
                            )}

                            {isEditing && (
                              <div className="inline-manage-box">
                                <div style={{ maxWidth: 220 }}>
                                  <input
                                    type="date"
                                    min={todayIso}
                                    value={rescheduleDate}
                                    onChange={(e) => {
                                      const nextDate = e.target.value;
                                      setRescheduleDate(nextDate);
                                      const busySet = getOccupiedSlotsForBooking(bk, nextDate);
                                      if (busySet.has(rescheduleSlot)) {
                                        const firstFree = SLOT_RULES.find((s) => !busySet.has(s.time));
                                        setRescheduleSlot(firstFree ? firstFree.time : "");
                                      }
                                    }}
                                    style={{ width: "100%", padding: "7px 10px", borderRadius: 10, border: "1px solid #e6ca94", background: "#f9f7f2", color: "#112a24", fontWeight: 700, fontSize: "0.94rem" }}
                                  />
                                </div>
                                <div className="reschedule-slots-grid">
                                  {SLOT_RULES.map((rule) => {
                                    const busy = occupiedSlots.has(rule.time);
                                    const active = !busy && rescheduleSlot === rule.time;
                                    return (
                                      <button
                                        key={rule.time}
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setRescheduleSlot(rule.time)}
                                        className={`slot-card-btn ${active ? "selected" : ""} ${busy ? "busy" : ""}`}
                                      >
                                        <span>{rule.time}</span>
                                        <span style={{ fontSize: "0.8rem" }}>
                                          {busy ? t.busySlot : rule.discountPercent > 0 ? `-${rule.discountPercent}%` : t.freeSlot}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button
                                    type="button"
                                    disabled={!rescheduleSlot || occupiedSlots.has(rescheduleSlot)}
                                    className="reschedule-btn"
                                    onClick={() => handleSaveReschedule(bk)}
                                  >
                                    <CheckCircle2 size={15} /> {t.updateTimeBtn}
                                  </button>
                                  <button type="button" onClick={() => setEditingBookingId(null)} className="restore-sessions-btn">
                                    {t.closeBtn}
                                  </button>
                                </div>
                              </div>
                            )}

                            {isCancelling && (
                              <div className="inline-manage-box">
                                <div className="cancel-reason-list">
                                  {t.cancelReasons.map((reason, idx) => {
                                    const checked = cancelReasonIndex === idx;
                                    return (
                                      <label key={reason} className={`cancel-reason-option ${checked ? "active" : ""}`}>
                                        <input
                                          type="radio"
                                          name={`cancel-reason-${bk.id}`}
                                          checked={checked}
                                          onChange={() => setCancelReasonIndex(idx)}
                                          style={{ accentColor: "#c6a467" }}
                                        />
                                        <span>{reason}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                                {cancelReasonIndex === t.cancelReasons.length - 1 && (
                                  <input
                                    type="text"
                                    value={cancelCustomReason}
                                    onChange={(e) => setCancelCustomReason(e.target.value)}
                                    placeholder={t.otherReasonPlaceholder}
                                    style={{ width: "100%", padding: "8px 11px", borderRadius: 10, border: "1px solid #e6ca94", background: "#f9f7f2", color: "#112a24", fontSize: "0.94rem", fontWeight: 600 }}
                                  />
                                )}
                                <div style={{ display: "flex", gap: 8 }}>
                                  <button type="button" className="cancel-booking-btn" onClick={() => handleConfirmCancelBooking(bk)}>
                                    <XCircle size={15} /> {t.confirmCancelBtn}
                                  </button>
                                  <button type="button" onClick={() => setCancellingBookingId(null)} className="restore-sessions-btn">
                                    {t.goBackBtn}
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
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, height: 32 }}>
                      <span style={{ fontFamily: "var(--font-cormorant), serif", fontStyle: "italic", fontSize: "1.24rem", fontWeight: 700, color: "var(--gold-soft)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {t.selectedSessions}
                      </span>
                      {dismissedSessionIds.length > 0 && (
                        <button type="button" className="restore-sessions-btn" onClick={handleRestoreSuggestedSessions}>
                          {t.restoreBtn}
                        </button>
                      )}
                    </div>
                    {visibleSuggestedSessions.length === 0 ? (
                      <div style={{ height: 54, display: "flex", alignItems: "center", fontSize: "1.02rem", color: "var(--sand-gold)", padding: "0 14px", borderRadius: 12, background: "rgba(249, 247, 242, 0.05)" }}>
                        {t.sessionsHidden}
                      </div>
                    ) : (
                      visibleSuggestedSessions.map((item) => (
                        <div key={item.id} className="suggested-row">
                          <span><b>{item.title}</b> · {item.desc}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                            <Link href={item.href} className="preset-pill">
                              {item.actionLabel}
                            </Link>
                            <button
                              type="button"
                              className="dismiss-session-btn"
                              onClick={() => handleDismissSuggestedSession(item.id)}
                              aria-label={item.title}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </main>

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