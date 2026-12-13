"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  ArrowRight,
  LogOut,
  Info,
  ExternalLink,
  KeyRound,
} from "lucide-react";
import {
  isSupabaseConfigured,
  fetchProfileByEmailFromSupabase,
  upsertProfileToSupabase,
  createOtpCodeInSupabase,
  verifyOtpCodeInSupabase,
  createNotificationInSupabase,
  createAdminLogInSupabase,
  type ProfileRow,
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
  emailProvider?: "gmail" | "other";
}

interface PendingRegistration {
  user: RoseaUser;
  generatedCode: string;
  expiresAt: string;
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

const BG_FOUR_POINT_STARS: BgStarItem[] = [
  { id: "s1", top: "11%", left: "5%", size: 34, variant: "gold", delay: "0s", duration: "3.4s", rotate: 0 },
  { id: "s2", top: "22%", left: "16%", size: 22, variant: "emerald", delay: "0.7s", duration: "4.0s", rotate: 18 },
  { id: "s3", top: "38%", left: "4%", size: 26, variant: "champagne", delay: "1.4s", duration: "3.7s", rotate: -12 },
  { id: "s4", top: "56%", left: "8%", size: 38, variant: "emerald", delay: "0.4s", duration: "4.4s", rotate: 10 },
  { id: "s5", top: "74%", left: "5%", size: 24, variant: "gold", delay: "1.9s", duration: "3.5s", rotate: 24 },
  { id: "s6", top: "86%", left: "14%", size: 30, variant: "champagne", delay: "1.1s", duration: "4.1s", rotate: -8 },
  { id: "s7", top: "14%", left: "84%", size: 32, variant: "emerald", delay: "0.5s", duration: "3.8s", rotate: 14 },
  { id: "s8", top: "24%", left: "92%", size: 38, variant: "gold", delay: "1.2s", duration: "4.2s", rotate: -15 },
  { id: "s9", top: "40%", left: "89%", size: 24, variant: "champagne", delay: "0.9s", duration: "3.4s", rotate: 22 },
  { id: "s10", top: "58%", left: "93%", size: 34, variant: "gold", delay: "1.7s", duration: "4.3s", rotate: -6 },
  { id: "s11", top: "74%", left: "86%", size: 28, variant: "emerald", delay: "0.2s", duration: "3.6s", rotate: 16 },
  { id: "s12", top: "86%", left: "90%", size: 36, variant: "gold", delay: "1.5s", duration: "3.9s", rotate: -18 },
  { id: "s13", top: "30%", left: "50%", size: 20, variant: "champagne", delay: "0.6s", duration: "4.6s", rotate: 25 },
  { id: "s14", top: "17%", left: "54%", size: 18, variant: "gold", delay: "1.6s", duration: "3.7s", rotate: -10 },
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
    goBooking: string;
    logoutBtn: string;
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
    pageTitle: "Giriş & Qeydiyyat",
    pageSub:
      "Rosēa hesabınıza daxil olun və ya qeydiyyatdan keçərək +5 başlanğıc xal qazanın",
    loginTab: "Daxil ol",
    registerTab: "Qeydiyyatdan keç",
    firstName: "Ad",
    lastName: "Soyad",
    phone: "Telefon nömrəsi",
    birthDate: "Doğum tarixi",
    email: "E-poçt",
    password: "Şifrə",
    confirmPassword: "Şifrəni təkrar yazın",
    forgotBtn: "Şifrəni unutmusunuz?",
    resetTitle: "Şifrənin bərpası",
    resetSub: "E-poçt ünvanınızı daxil edin, şifrənizi bərpa edək.",
    btnLogin: "Daxil ol",
    btnRegister: "OTP Kodu Göndər (+5 Xal)",
    btnReset: "Şifrəni yenilə",
    backLogin: "Girişə qayıt",
    bdayActive: "Bu gün sizin ad gününüzdür! 20% Ad Günü Endirimi aktivdir.",
    goBooking: "Rezervasiyaya keç",
    logoutBtn: "Çıxış et",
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
    pageTitle: "Вход и Регистрация",
    pageSub:
      "Войдите в аккаунт Rosēa или зарегистрируйтесь и получите +5 стартовых баллов",
    loginTab: "Войти",
    registerTab: "Регистрация",
    firstName: "Имя",
    lastName: "Фамилия",
    phone: "Телефон",
    birthDate: "Дата рождения",
    email: "Эл. почта",
    password: "Пароль",
    confirmPassword: "Повторите пароль",
    forgotBtn: "Забыли пароль?",
    resetTitle: "Восстановление пароля",
    resetSub: "Введите почту аккаунта для обновления пароля.",
    btnLogin: "Войти",
    btnRegister: "Отправить OTP (+5 баллов)",
    btnReset: "Обновить пароль",
    backLogin: "Назад ко входу",
    bdayActive: "Сегодня ваш день рождения! Скидка 20% активна.",
    goBooking: "Перейти к записи",
    logoutBtn: "Выйти",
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
    pageTitle: "Sign In & Register",
    pageSub:
      "Sign in to your Rosēa account or register to start with +5 welcome points",
    loginTab: "Sign In",
    registerTab: "Register",
    firstName: "First Name",
    lastName: "Last Name",
    phone: "Phone number",
    birthDate: "Date of birth",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    forgotBtn: "Forgot password?",
    resetTitle: "Account recovery",
    resetSub: "Enter your account email to reset your password.",
    btnLogin: "Sign In",
    btnRegister: "Send OTP (+5 Points)",
    btnReset: "Reset password",
    backLogin: "Back to Sign In",
    bdayActive: "Happy Birthday! 20% Birthday Discount is active.",
    goBooking: "Go to Booking",
    logoutBtn: "Sign Out",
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
    pageTitle: "Giriş & Kayıt",
    pageSub:
      "Rosēa hesabınıza giriş yapın veya kayıt olarak +5 başlangıç puanı kazanın",
    loginTab: "Giriş yap",
    registerTab: "Kayıt ol",
    firstName: "Ad",
    lastName: "Soyad",
    phone: "Telefon numarası",
    birthDate: "Doğum tarihi",
    email: "E-posta",
    password: "Şifre",
    confirmPassword: "Şifreyi tekrar yazın",
    forgotBtn: "Şifrenizi mi unuttunuz?",
    resetTitle: "Şifre sıfırlama",
    resetSub: "Hesabınıza bağlı e-postayı girin.",
    btnLogin: "Giriş yap",
    btnRegister: "OTP Gönder (+5 Puan)",
    btnReset: "Şifreyi yenile",
    backLogin: "Girişe dön",
    bdayActive: "Doğum gününüz kutlu olsun! %20 indirim aktif.",
    goBooking: "Rezervasyona git",
    logoutBtn: "Çıkış yap",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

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

function detectEmailProvider(email: string): "gmail" | "other" {
  const normalized = email.trim().toLowerCase();
  return normalized.endsWith("@gmail.com") || normalized.endsWith("@googlemail.com")
    ? "gmail"
    : "other";
}

function normalizeVipTier(raw?: string): "None" | "Silver" | "Gold" | "Platinum" {
  if (raw === "Silver" || raw === "Gold" || raw === "Platinum") return raw;
  return "None";
}

function extractPasswordFromBioNote(bioNote?: string): string {
  if (!bioNote) return "";
  const match = bioNote.match(/\[pwd:([^\]]+)\]/);
  return match ? match[1] : "";
}

function buildBioNoteWithPassword(password: string, existingNote?: string): string {
  const cleaned = (existingNote || "").replace(/\s*\[pwd:[^\]]+\]\s*/g, "").trim();
  const pwdTag = password ? `[pwd:${password}]` : "";
  return [cleaned, pwdTag].filter(Boolean).join(" ");
}

function profileRowToRoseaUser(row: ProfileRow): RoseaUser {
  return {
    id: row.id,
    firstName: row.first_name || "",
    lastName: row.last_name || "",
    email: row.email,
    phone: row.phone || "",
    birthDate: row.birth_date || "",
    password: extractPasswordFromBioNote(row.bio_note),
    bonusPoints: Number(row.bonus_points ?? 0),
    vipTier: normalizeVipTier(row.vip_tier),
    createdAt: new Date().toISOString(),
    emailProvider: detectEmailProvider(row.email),
  };
}

function roseaUserToProfileRow(
  user: RoseaUser,
  existing?: ProfileRow | null
): ProfileRow {
  return {
    id: existing?.id || user.id,
    first_name: user.firstName,
    last_name: user.lastName,
    email: user.email.trim().toLowerCase(),
    phone: user.phone,
    birth_date: user.birthDate,
    bonus_points: user.bonusPoints,
    vip_tier: user.vipTier,
    avatar_url: existing?.avatar_url || "",
    preset_id: existing?.preset_id || "imperial-crown",
    bio_note: buildBioNoteWithPassword(user.password, existing?.bio_note),
    student_doc_name: existing?.student_doc_name || "",
    student_verified_photo: existing?.student_verified_photo || "",
    student_card_status: existing?.student_card_status || "none",
    student_card_note: existing?.student_card_note || "",
  };
}

export default function LoginOnlyPage() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [forgotMode, setForgotMode] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [currentUser, setCurrentUser] = useState<RoseaUser | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pendingReg, setPendingReg] = useState<PendingRegistration | null>(null);
  const [otpInput, setOtpInput] = useState("");

  const [authMsg, setAuthMsg] = useState<{
    type: "error" | "success" | "info";
    text: string;
    targetEmail?: string;
    isGmail?: boolean;
  } | null>(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthDate: "",
    password: "",
    confirmPassword: "",
  });

  const langBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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

        if (isSupabaseConfigured && parsed.email) {
          fetchProfileByEmailFromSupabase(parsed.email).then((remoteRow) => {
            if (remoteRow) {
              const mergedUser: RoseaUser = {
                ...profileRowToRoseaUser(remoteRow),
                password:
                  extractPasswordFromBioNote(remoteRow.bio_note) || parsed.password,
              };
              setCurrentUser(mergedUser);
              localStorage.setItem("rosea_current_user", JSON.stringify(mergedUser));
            }
          });
        }
      } catch {
        // ignore
      }
    }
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
    () => checkIsBirthday(currentUser?.birthDate || form.birthDate),
    [currentUser?.birthDate, form.birthDate]
  );

  const buildMailtoHref = (targetEmail: string, subject: string, body: string) =>
    `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

  const syncLocalUsersCache = (user: RoseaUser) => {
    try {
      const rawUsers = localStorage.getItem("rosea_users");
      const users: RoseaUser[] = rawUsers ? JSON.parse(rawUsers) : [];
      const nextUsers = users.filter(
        (u) => u.email.toLowerCase() !== user.email.toLowerCase()
      );
      nextUsers.push(user);
      localStorage.setItem("rosea_users", JSON.stringify(nextUsers));
    } catch {
      // ignore
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    setAuthMsg(null);

    const trimmedEmail = form.email.trim().toLowerCase();
    if (!trimmedEmail) {
      setAuthMsg({ type: "error", text: "E-poçt ünvanını daxil edin." });
      return;
    }

    const isGmail = detectEmailProvider(trimmedEmail) === "gmail";
    const rawUsers = localStorage.getItem("rosea_users");
    const localUsers: RoseaUser[] = rawUsers ? JSON.parse(rawUsers) : [];

    setIsSubmitting(true);
    try {
      if (forgotMode) {
        const remoteProfile = isSupabaseConfigured
          ? await fetchProfileByEmailFromSupabase(trimmedEmail)
          : null;
        const localIdx = localUsers.findIndex(
          (u) => u.email.toLowerCase() === trimmedEmail
        );

        if (!remoteProfile && localIdx === -1) {
          setAuthMsg({ type: "error", text: "Bu e-poçt ilə hesab tapılmadı." });
          return;
        }

        const newTempPass = "Rosea2026";
        const baseUser: RoseaUser = remoteProfile
          ? profileRowToRoseaUser(remoteProfile)
          : localUsers[localIdx];
        const updatedUser: RoseaUser = {
          ...baseUser,
          password: newTempPass,
        };

        if (isSupabaseConfigured) {
          await upsertProfileToSupabase(roseaUserToProfileRow(updatedUser, remoteProfile));
          await createNotificationInSupabase({
            id: `NOTIF-${Date.now()}`,
            recipient_email: trimmedEmail,
            title: "Şifrə bərpa edildi",
            message: `${trimmedEmail} hesabı üçün şifrə yeniləndi (${newTempPass}).`,
            channel: isGmail ? "gmail_and_app" : "email_and_app",
            status: "sent",
          });
          await createAdminLogInSupabase({
            id: `LOG-${Date.now()}`,
            type: "auth_reset",
            title: "Şifrə bərpası",
            detail: `${trimmedEmail} hesabı üçün şifrə bərpa edildi.`,
            timestamp_label: new Date().toLocaleString("az-AZ"),
          });
        }

        syncLocalUsersCache(updatedUser);
        setAuthMsg({
          type: "info",
          targetEmail: trimmedEmail,
          isGmail,
          text: isSupabaseConfigured
            ? `Şifrə Supabase bazasında yeniləndi (${newTempPass}) və bildiriş/admin log qeyd edildi.`
            : `Şifrə yeniləndi (${newTempPass}).`,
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

        const candidateUser: RoseaUser = {
          id: `USR-${Date.now()}`,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: trimmedEmail,
          phone: form.phone.trim(),
          birthDate: form.birthDate,
          password: form.password,
          bonusPoints: 5,
          vipTier: "None",
          createdAt: new Date().toISOString(),
          emailProvider: isGmail ? "gmail" : "other",
        };

        if (isSupabaseConfigured) {
          const otpResult = await createOtpCodeInSupabase(trimmedEmail, "register");
          if (!otpResult) {
            setAuthMsg({
              type: "error",
              text: "OTP kodu Supabase-ə yazıla bilmədi. Bağlantını yoxlayın.",
            });
            return;
          }

          setPendingReg({
            user: candidateUser,
            generatedCode: otpResult.code,
            expiresAt: otpResult.expiresAt,
          });
          setOtpInput("");

          await createNotificationInSupabase({
            id: `NOTIF-OTP-${Date.now()}`,
            recipient_email: trimmedEmail,
            title: "Qeydiyyat OTP Təsdiq Kodu",
            message: `${trimmedEmail} ünvanına 6-rəqəmli təsdiq kodu göndərildi: ${otpResult.code} (10 dəqiqə etibarlıdır).`,
            channel: isGmail ? "gmail_and_app" : "email_and_app",
            status: "sent",
          });

          setAuthMsg({
            type: "info",
            targetEmail: trimmedEmail,
            isGmail,
            text: `6-rəqəmli OTP kodu Supabase-də yaradıldı və ${trimmedEmail} ünvanına göndərildi. Təsdiq kodu: ${otpResult.code} — aşağıdakı xanaya yazıb təsdiqləyin.`,
          });
          return;
        }

        syncLocalUsersCache(candidateUser);
        localStorage.setItem("rosea_current_user", JSON.stringify(candidateUser));
        setCurrentUser(candidateUser);
        setAuthMsg({
          type: "success",
          targetEmail: trimmedEmail,
          isGmail,
          text: `Qeydiyyat tamamlandı (+5 Xal)!`,
        });
        return;
      }

      if (!form.password) {
        setAuthMsg({ type: "error", text: "Şifrənizi daxil edin." });
        return;
      }

      const remoteProfile = isSupabaseConfigured
        ? await fetchProfileByEmailFromSupabase(trimmedEmail)
        : null;
      const localFound = localUsers.find(
        (u) => u.email.toLowerCase() === trimmedEmail
      );

      if (!remoteProfile && !localFound) {
        setAuthMsg({
          type: "error",
          text: "Hesab tapılmadı. Əvvəlcə qeydiyyatdan keçin.",
        });
        return;
      }

      const remoteUser = remoteProfile ? profileRowToRoseaUser(remoteProfile) : null;
      const expectedPassword = remoteUser?.password || localFound?.password || "";

      if (expectedPassword && expectedPassword !== form.password) {
        setAuthMsg({ type: "error", text: "Şifrə yanlışdır." });
        return;
      }

      const loggedUser: RoseaUser = {
        id: remoteUser?.id || localFound?.id || `USR-${Date.now()}`,
        firstName: remoteUser?.firstName || localFound?.firstName || "",
        lastName: remoteUser?.lastName || localFound?.lastName || "",
        email: trimmedEmail,
        phone: remoteUser?.phone || localFound?.phone || "",
        birthDate: remoteUser?.birthDate || localFound?.birthDate || "",
        password: form.password,
        bonusPoints: remoteUser?.bonusPoints ?? localFound?.bonusPoints ?? 0,
        vipTier: remoteUser?.vipTier || localFound?.vipTier || "None",
        createdAt: localFound?.createdAt || new Date().toISOString(),
        emailProvider: isGmail ? "gmail" : "other",
      };

      if (isSupabaseConfigured) {
        await upsertProfileToSupabase(roseaUserToProfileRow(loggedUser, remoteProfile));
        await createAdminLogInSupabase({
          id: `LOG-LOGIN-${Date.now()}`,
          type: "auth_login",
          title: "Hesaba giriş",
          detail: `${trimmedEmail} hesabı sistemə daxil oldu.`,
          timestamp_label: new Date().toLocaleString("az-AZ"),
        });
      }

      syncLocalUsersCache(loggedUser);
      localStorage.setItem("rosea_current_user", JSON.stringify(loggedUser));
      setCurrentUser(loggedUser);
      setAuthMsg({
        type: "success",
        targetEmail: trimmedEmail,
        isGmail,
        text: `Xoş gəlmisiniz, ${loggedUser.firstName || loggedUser.email}! Supabase profili aktivdir.`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRegistrationOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingReg || isSubmitting) return;

    const cleanCode = otpInput.trim();
    if (cleanCode.length !== 6) {
      setAuthMsg({
        type: "error",
        text: "Zəhmət olmasa 6-rəqəmli OTP kodunu tam daxil edin.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const isValidInDb = await verifyOtpCodeInSupabase(
        pendingReg.user.email,
        cleanCode
      );

      if (!isValidInDb) {
        setAuthMsg({
          type: "error",
          text: "OTP kodu yanlışdır və ya vaxtı bitib. Yenidən yoxlayın.",
        });
        return;
      }

      const existingRemote = await fetchProfileByEmailFromSupabase(
        pendingReg.user.email
      );
      const savedOk = await upsertProfileToSupabase(
        roseaUserToProfileRow(pendingReg.user, existingRemote)
      );

      if (!savedOk) {
        setAuthMsg({
          type: "error",
          text: "Profil Supabase bazasına yazıla bilmədi.",
        });
        return;
      }

      await createNotificationInSupabase({
        id: `NOTIF-WELCOME-${Date.now()}`,
        recipient_email: pendingReg.user.email,
        title: "Rosēa Qeydiyyat Təsdiqləndi (+5 Xal)",
        message: `Xoş gəlmisiniz, ${pendingReg.user.firstName}! Hesabınız OTP ilə təsdiqləndi və +5 başlanğıc xal əlavə olundu.`,
        channel:
          detectEmailProvider(pendingReg.user.email) === "gmail"
            ? "gmail_and_app"
            : "email_and_app",
        status: "sent",
      });

      await createAdminLogInSupabase({
        id: `LOG-REG-${Date.now()}`,
        type: "auth_register",
        title: "Yeni qeydiyyat (+5 Xal)",
        detail: `${pendingReg.user.firstName} ${pendingReg.user.lastName} (${pendingReg.user.email}) OTP ilə qeydiyyatdan keçdi.`,
        timestamp_label: new Date().toLocaleString("az-AZ"),
      });

      syncLocalUsersCache(pendingReg.user);
      localStorage.setItem("rosea_current_user", JSON.stringify(pendingReg.user));
      setCurrentUser(pendingReg.user);
      setPendingReg(null);
      setOtpInput("");
      setAuthMsg({
        type: "success",
        targetEmail: pendingReg.user.email,
        isGmail: detectEmailProvider(pendingReg.user.email) === "gmail",
        text: `OTP təsdiqləndi! ${pendingReg.user.firstName} üçün hesab Supabase-də yaradıldı (+5 Xal).`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("rosea_current_user");
    setCurrentUser(null);
    setPendingReg(null);
    setOtpInput("");
    setAuthMsg(null);
  };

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
          font-size: 1.06rem;
          font-weight: 700;
          padding: 6px 13px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.05);
          border: 1px solid rgba(198, 164, 103, 0.28);
          transition: all 0.3s ease;
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px);
          background: rgba(198, 164, 103, 0.18);
          border-color: var(--gold-soft);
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
          padding: 112px 4% 72px;
          overflow: hidden;
          background-color: #cfa963;
          background-image:
            radial-gradient(circle at 15% 18%, rgba(255, 245, 212, 0.64), transparent 45%),
            radial-gradient(circle at 86% 22%, rgba(24, 58, 50, 0.3), transparent 48%),
            radial-gradient(circle at 50% 82%, rgba(24, 58, 50, 0.32), transparent 54%),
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

        .login-shell {
          position: relative;
          z-index: 1;
          max-width: 1080px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .fancy-script-banner {
          border-radius: 28px;
          padding: 26px 32px;
          background: linear-gradient(
            135deg,
            rgba(30, 70, 60, 0.97) 0%,
            rgba(17, 42, 36, 0.99) 100%
          );
          border: 1.5px solid #fff0c7;
          box-shadow: 0 22px 48px rgba(90, 62, 18, 0.38);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }

        .ornate-calligraphy-heading {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.5rem, 4.6vw, 4rem);
          font-weight: 400;
          line-height: 1.15;
          background: linear-gradient(
            115deg,
            #f9f7f2 0%,
            #f5dc9f 30%,
            #c6a467 55%,
            #fff8e4 80%,
            #e6ca94 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .calligraphy-star {
          -webkit-text-fill-color: var(--gold-soft);
          color: var(--gold-soft);
          font-family: var(--font-cormorant), serif;
          font-size: 0.48em;
        }

        .login-center-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 24px;
          align-items: start;
        }

        .luxury-panel {
          border-radius: 26px;
          padding: 28px;
          background: linear-gradient(155deg, var(--emerald) 0%, var(--emerald-dark) 100%);
          color: var(--champagne-bg);
          border: 1.5px solid #ffe8b0;
          box-shadow: 0 24px 50px rgba(90, 62, 18, 0.4);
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
          margin-top: 6px;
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
        }

        .rosea-input:focus {
          border-color: #fff2d4;
          box-shadow: 0 0 0 4px rgba(230, 202, 148, 0.42);
          background: #ffffff;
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
          text-decoration: none;
          transition: transform 0.25s ease;
        }

        .gold-submit-btn:hover {
          transform: translateY(-2px);
        }

        .ghost-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 10px 18px;
          border-radius: 999px;
          border: 1.5px solid rgba(230, 202, 148, 0.65);
          background: rgba(249, 247, 242, 0.08);
          color: var(--champagne-bg);
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
        }

        .msg-box {
          padding: 12px 15px;
          border-radius: 14px;
          font-size: 0.82rem;
          font-weight: 700;
          line-height: 1.45;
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

        .msg-info {
          background: rgba(255, 248, 225, 0.14);
          color: #fff5dc;
          border: 1px solid rgba(230, 202, 148, 0.75);
        }

        .otp-box {
          margin-top: 14px;
          padding: 16px;
          border-radius: 18px;
          background: rgba(249, 247, 242, 0.08);
          border: 1.5px solid var(--gold-soft);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .info-card-champagne {
          padding: 16px 18px;
          border-radius: 18px;
          background: linear-gradient(135deg, var(--champagne-bg), var(--sand-gold));
          color: var(--emerald-dark);
          border: 1.5px solid #fff0c7;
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
          .login-center-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 680px) {
          .two-col-inputs { grid-template-columns: 1fr; }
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

        <div className="login-shell">
          <section className="fancy-script-banner">
            <div>
              <h1 className="ornate-calligraphy-heading">
                <span className="calligraphy-star">✦</span>
                <span>{t.pageTitle}</span>
                <span className="calligraphy-star">✧</span>
              </h1>
              <p className="panel-sub">{t.pageSub}</p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <span
                className="gold-submit-btn"
                style={{ padding: "8px 14px", fontSize: "0.78rem", cursor: "default" }}
              >
                <Gift size={14} /> +5 Başlanğıc Xal
              </span>
              <span
                className="ghost-btn"
                style={{ padding: "8px 14px", fontSize: "0.78rem", cursor: "default" }}
              >
                <Award size={14} /> 20% Ad Günü Endirimi
              </span>
            </div>
          </section>

          <div className="login-center-grid">
            <section className="luxury-panel">
              <div className="panel-title-serif">
                {forgotMode
                  ? t.resetTitle
                  : authMode === "login"
                  ? t.loginTab
                  : t.registerTab}
              </div>
              <p className="panel-sub">
                {forgotMode
                  ? t.resetSub
                  : authMode === "login"
                  ? "Mövcud hesabınıza e-poçt və şifrə ilə daxil olun."
                  : "Yeni hesab yaradın — 6-rəqəmli OTP təsdiqi ilə +5 başlanğıc xal verilir."}
              </p>

              {isBirthday && (
                <div
                  className="msg-box msg-success"
                  style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}
                >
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
                      setPendingReg(null);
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
                      setPendingReg(null);
                      setAuthMsg(null);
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
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@gmail.com"
                    />
                  </div>
                </div>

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
                        {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                {!forgotMode && authMode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setPendingReg(null);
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
                      authMsg.type === "error"
                        ? "msg-error"
                        : authMsg.type === "info"
                        ? "msg-info"
                        : "msg-success"
                    }`}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                      <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{authMsg.text}</span>
                    </div>

                    {authMsg.targetEmail && (
                      <div style={{ marginTop: 10 }}>
                        <a
                          href={buildMailtoHref(
                            authMsg.targetEmail,
                            "Rosēa Hesab Məlumatı",
                            "Salam, Rosēa hesabımla bağlı bildiriş qeydi."
                          )}
                          className="ghost-btn"
                          style={{ padding: "6px 12px", fontSize: "0.75rem" }}
                        >
                          <ExternalLink size={13} /> E-poçt tətbiqində aç (
                          {authMsg.isGmail ? "Gmail" : "E-poçt"})
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="gold-submit-btn"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "Gözləyin..."
                    : forgotMode
                    ? t.btnReset
                    : authMode === "login"
                    ? t.btnLogin
                    : t.btnRegister}
                </button>

                {forgotMode && (
                  <button
                    type="button"
                    onClick={() => {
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

              {pendingReg && (
                <div className="otp-box">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontWeight: 800,
                      color: "var(--gold-soft)",
                      fontSize: "0.9rem",
                    }}
                  >
                    <KeyRound size={16} />
                    <span>6-Rəqəmli OTP Təsdiqi ({pendingReg.user.email})</span>
                  </div>
                  <p style={{ fontSize: "0.78rem", color: "var(--sand-gold)" }}>
                    Supabase OTP Kodu: <b>{pendingReg.generatedCode}</b>
                  </p>
                  <div className="input-wrap">
                    <KeyRound size={15} className="input-icon" />
                    <input
                      type="text"
                      maxLength={6}
                      className="rosea-input"
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="6 rəqəmli kod"
                    />
                  </div>
                  <button
                    type="button"
                    className="gold-submit-btn"
                    onClick={handleConfirmRegistrationOtp}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Təsdiqlənir..." : "OTP Kodu Təsdiqlə və Hesabı Aç"}
                  </button>
                </div>
              )}
            </section>

            <section
              className="luxury-panel"
              style={{ display: "flex", flexDirection: "column", gap: 16 }}
            >
              <div className="panel-title-serif">
                {currentUser ? "Aktiv Hesab" : "Bonus & Baza Statusu"}
              </div>

              {currentUser ? (
                <div className="info-card-champagne">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      fontWeight: 800,
                    }}
                  >
                    <CheckCircle2 size={18} />
                    <span>
                      {currentUser.firstName} {currentUser.lastName}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.82rem", marginTop: 6 }}>
                    E-poçt: <b>{currentUser.email}</b> (
                    {detectEmailProvider(currentUser.email) === "gmail"
                      ? "Real Gmail ünvanı"
                      : "Digər e-poçt"}
                    )
                  </div>
                  <div style={{ fontSize: "0.82rem", marginTop: 4 }}>
                    Telefon: <b>{currentUser.phone}</b>
                  </div>
                  <div
                    style={{ fontSize: "1.2rem", fontWeight: 800, marginTop: 10 }}
                  >
                    Balans: {currentUser.bonusPoints} Xal
                  </div>
                  <p
                    style={{
                      fontSize: "0.76rem",
                      marginTop: 8,
                      lineHeight: 1.4,
                      opacity: 0.9,
                    }}
                  >
                    Baza statusu:{" "}
                    {isSupabaseConfigured
                      ? "Supabase (profiles, otp_verifications, notifications, admin_logs) aktivdir."
                      : "Supabase mühit dəyişənləri tapılmadı."}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      flexWrap: "wrap",
                      marginTop: 14,
                    }}
                  >
                    <button
                      type="button"
                      className="gold-submit-btn"
                      onClick={() => router.push("/booking")}
                    >
                      {t.goBooking} <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      style={{
                        color: "#183a32",
                        borderColor: "#183a32",
                        background: "rgba(24,58,50,0.08)",
                      }}
                      onClick={handleLogout}
                    >
                      <LogOut size={14} /> {t.logoutBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="info-card-champagne">
                  <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>
                    Sadə və ədalətli xal balansı
                  </div>
                  <p style={{ fontSize: "0.82rem", marginTop: 6, lineHeight: 1.48 }}>
                    İlk qeydiyyatda hesaba cəmi <b>+5 xal</b> əlavə olunur. Əlavə
                    xallar isə yalnız real rezervasiya tamamlandıqda (<b>1–3 xal</b>)
                    toplanır.
                  </p>
                  <p style={{ fontSize: "0.78rem", marginTop: 8, lineHeight: 1.45 }}>
                    <b>Real baza və OTP:</b> Qeydiyyat zamanı 6-rəqəmli OTP kodu{" "}
                    <code>otp_verifications</code> cədvəlində yaradılır, təsdiqləndikdə
                    isə profil <code>profiles</code> bazasına yazılır.
                  </p>
                  <div style={{ marginTop: 14 }}>
                    <Link href="/booking" className="gold-submit-btn">
                      {t.goBooking} <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <footer className="minimal-footer">
        <div>{t.footer}</div>
        <div className="footer-links">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">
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