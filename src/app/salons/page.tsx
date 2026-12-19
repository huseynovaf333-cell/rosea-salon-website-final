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
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
});

type Lang = "az" | "ru" | "en" | "tr";

interface SalonBranch {
  id: string;
  name: Record<Lang, string>;
  area: Record<Lang, string>;
  address: Record<Lang, string>;
  hours: Record<Lang, string>;
  phone: string;
  image: string;
  externalMapUrl: string;
  note: Record<Lang, string>;
  arrivalTip: Record<Lang, string>;
  perks: Record<Lang, string[]>;
}

interface WidgetPos {
  x: number;
  y: number;
}

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const SALON_BRANCHES: SalonBranch[] = [
  {
    id: "port-baku",
    name: {
      az: "Rosēa Port Baku",
      ru: "Rosēa Port Baku",
      en: "Rosēa Port Baku",
      tr: "Rosēa Port Baku",
    },
    area: {
      az: "Dənizkənarı Filial",
      ru: "Приморский филиал",
      en: "Seaside Branch",
      tr: "Sahil Şubesi",
    },
    address: {
      az: "Neftçilər pr. 153, Port Baku Residence",
      ru: "просп. Нефтяников 153, Port Baku Residence",
      en: "153 Neftchilar Ave, Port Baku Residence",
      tr: "Neftçiler Cad. No:153, Port Baku Residence",
    },
    hours: {
      az: "Hər gün · 09:00 – 22:00",
      ru: "Ежедневно · 09:00 – 22:00",
      en: "Daily · 09:00 – 22:00",
      tr: "Her gün · 09:00 – 22:00",
    },
    phone: "+994 50 410 22 01",
    image: "https://agendaprox.com/assets/hero-salon-luxury-f4rTAv6a.jpg",
    externalMapUrl:
      "https://www.google.com/maps/search/?api=1&query=Port+Baku+Mall+Baku",
    note: {
      az: "Tam xidmət spektri, sakit atmosfer və rahat qonaq qarşılama.",
      ru: "Полный спектр услуг, спокойная атмосфера и внимательный сервис.",
      en: "Full service menu, calm poise, and attentive care.",
      tr: "Tüm bakım hizmetleri, huzurlu atmosfer ve özenli karşılama.",
    },
    arrivalTip: {
      az: "Dənizkənarı bulvar və Port Baku tərəfdən asan giriş, ətrafda rahat parklanma imkanı.",
      ru: "Удобный подъезд со стороны приморского бульвара и парковка рядом с комплексом.",
      en: "Easy access along the seaside boulevard with convenient nearby parking.",
      tr: "Sahil bulvarı yönünden kolay ulaşım ve çevrede rahat park imkanı.",
    },
    perks: {
      az: [
        "VIP özəl baxım otaqları",
        "Orqanik bitki çayı və barista qəhvəsi",
        "Rahat parklanma və taksi girişi",
        "Sakit dənizkənarı ab-hava",
      ],
      ru: [
        "VIP-кабинеты для уединения",
        "Органический чай и кофе от бариста",
        "Удобная парковка и подъезд",
        "Спокойная атмосфера у моря",
      ],
      en: [
        "Private VIP treatment suites",
        "Organic herbal tea & barista coffee",
        "Convenient parking & drop-off",
        "Calm seaside ambiance",
      ],
      tr: [
        "Özel VIP bakım odaları",
        "Organik bitki çayı ve barista kahvesi",
        "Rahat otopark ve giriş imkanı",
        "Huzurlu sahil atmosferi",
      ],
    },
  },
  {
    id: "narimanov",
    name: {
      az: "Rosēa Nərimanov",
      ru: "Rosēa Нариманов",
      en: "Rosēa Narimanov",
      tr: "Rosēa Nerimanov",
    },
    area: {
      az: "Mərkəzi Filial",
      ru: "Центральный филиал",
      en: "Central Branch",
      tr: "Merkez Şube",
    },
    address: {
      az: "Ə. bəy Ağaoğlu küç. 24, Nərimanov",
      ru: "ул. Ахмед бека Агаоглу 24, Нариманов",
      en: "24 Ahmad bey Aghayev St, Narimanov",
      tr: "Ahmet Bey Ağaoğlu Sok. No:24, Nerimanov",
    },
    hours: {
      az: "Hər gün · 09:30 – 21:30",
      ru: "Ежедневно · 09:30 – 21:30",
      en: "Daily · 09:30 – 21:30",
      tr: "Her gün · 09:30 – 21:30",
    },
    phone: "+994 50 410 22 02",
    image: "https://nuvolashesnails.com/images/hero-home.jpg",
    externalMapUrl:
      "https://www.google.com/maps/search/?api=1&query=Narimanov+Baku",
    note: {
      az: "Bütün gözəllik və baxım xidmətləri, rahat məkan və dəqiq vaxt planlaması.",
      ru: "Все процедуры красоты и ухода, уютное пространство и точная запись.",
      en: "Complete beauty and care offerings in a warm, unhurried setting.",
      tr: "Tüm güzellik ve bakım hizmetleri, sıcak ve düzenli ortam.",
    },
    arrivalTip: {
      az: "Nərimanov mərkəzinə yaxın, sakit küçə və taksi/şəxsi nəqliyyat üçün əlverişli dayanacaq.",
      ru: "Спокойный район рядом с центром Нариманова, удобно для такси и личного авто.",
      en: "Peaceful central spot near Narimanov, convenient for drop-offs and daily visits.",
      tr: "Nerimanov merkezine yakın, sakin konum ve kolay ulaşım.",
    },
    perks: {
      az: [
        "İsti, ev rahatlığında interyer",
        "Dəqiq vaxt və fərdi konsultasiya",
        "Ailəvi və dostlarla ziyarətə uyğun",
        "Mərkəzdə sakit küçə yerləşimi",
      ],
      ru: [
        "Тёплый и уютный интерьер",
        "Точный график и персональный подход",
        "Комфортно для визитов с близкими",
        "Тихая улочка в центре района",
      ],
      en: [
        "Warm, intimate salon interior",
        "Punctual scheduling & personal care",
        "Welcoming for solo & duo visits",
        "Quiet central street access",
      ],
      tr: [
        "Sıcak ve samimi salon dekorasyonu",
        "Dakik randevu ve kişisel ilgi",
        "Arkadaş ve aile ziyaretlerine uygun",
        "Merkezde sakin sokak konumu",
      ],
    },
  },
  {
    id: "ganjlik",
    name: {
      az: "Rosēa Gənclik",
      ru: "Rosēa Гянджлик",
      en: "Rosēa Ganjlik",
      tr: "Rosēa Gençlik",
    },
    area: {
      az: "Gənclik Filialı",
      ru: "Филиал Гянджлик",
      en: "Ganjlik Branch",
      tr: "Gençlik Şubesi",
    },
    address: {
      az: "F. xan Xoyski pr. 88, Gənclik",
      ru: "просп. Фатали хана Хойского 88, Гянджлик",
      en: "88 Fatali Khan Khoyski Ave, Ganjlik",
      tr: "Feteli Han Hoyski Cad. No:88, Gençlik",
    },
    hours: {
      az: "Hər gün · 10:00 – 22:00",
      ru: "Ежедневно · 10:00 – 22:00",
      en: "Daily · 10:00 – 22:00",
      tr: "Her gün · 10:00 – 22:00",
    },
    phone: "+994 50 410 22 03",
    image: "https://www.salon3636.com/og-image.jpg",
    externalMapUrl:
      "https://www.google.com/maps/search/?api=1&query=Ganjlik+Mall+Baku",
    note: {
      az: "Tam xidmət siyahısı, estetik interyer və gündəlik rahat ziyarət imkanı.",
      ru: "Полный перечень услуг, эстетичный интерьер и удобное расположение.",
      en: "Full treatment menu, refined design, and effortless everyday visits.",
      tr: "Eksiksiz hizmet menüsü, zarif tasarım ve kolay ulaşım.",
    },
    arrivalTip: {
      az: "Gənclik istiqamətində əsas prospekt üzərində, metro və avtobus xətlərinə yaxın.",
      ru: "На главном проспекте в районе Гянджлик, рядом с метро и остановками.",
      en: "Along a main Ganjlik avenue within easy reach of transit and metro.",
      tr: "Gençlik ana caddesi üzerinde, toplu taşıma ve metroya yakın.",
    },
    perks: {
      az: [
        "Estetik güzgü və işıqlandırma zonası",
        "Metro və əsas xətlərə yaxınlıq",
        "Axşam saatlarına qədər açıq rejim",
        "Sürətli və səliqəli xidmət axını",
      ],
      ru: [
        "Эстетичная зона зеркал и света",
        "Рядом с метро и транспортом",
        "Открыто до позднего вечера",
        "Чёткая и бережная организация",
      ],
      en: [
        "Refined lighting & mirror stations",
        "Steps from metro & transit lines",
        "Evening hours for busy days",
        "Smooth, unhurried workflow",
      ],
      tr: [
        "Zarif ışık ve ayna düzeni",
        "Metro ve toplu taşımaya yakın",
        "Akşam saatlerine kadar açık",
        "Düzenli ve özenli hizmet akışı",
      ],
    },
  },
];

const translations: Record<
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
    helloTag: string;
    helloTitle: string;
    helloDesc: string;
    viewOnMap: string;
    bookBranch: string;
    guideLabel: string;
    atmosphereTitle: string;
    atmosphereDesc: string;
    beforeVisitTitle: string;
    beforeVisitNotes: string[];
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
    helloTag: "Salamlar · Rosēa Salonları",
    helloTitle: "Salamlar, Xoş Gəlmisiniz!",
    helloDesc:
      "Bakıdakı üç filialımızda — Port Baku, Nərimanov və Gənclikdə zərif atmosfer və diqqətli xidmətlə sizi gözləyirik.",
    viewOnMap: "Xəritədə bax",
    bookBranch: "Rezerv Et",
    guideLabel: "Gəliş & Rahatlıq Qeydi",
    atmosphereTitle: "Filial Atmosferi & VIP İmkanlar",
    atmosphereDesc:
      "Hər üç filialımız sakitlik, gigiyena və qonaq rahatlığı nəzərə alınmaqla hazırlanıb.",
    beforeVisitTitle: "Ziyarət Öncəsi Qısa Qeydlər",
    beforeVisitNotes: [
      "Seans vaxtından 5–10 dəqiqə əvvəl gəlməyiniz sakit qarşılama və hazırlıq üçün kifayətdir.",
      "Planınız dəyişərsə, seçdiyiniz filialın nömrəsi ilə əvvəlcədən xəbər verə bilərsiniz.",
      "Səhər saatları daha sakit temp, axşam saatları isə işdən sonra rahatlama üçün uyğundur.",
    ],
    feedbackBtnLabel: "+ Rəy",
    feedbackTitle: "Salamlar & Rəyiniz",
    feedbackDesc: "Filialımız haqqında qısa fikrinizi buradan paylaşın.",
    namePlaceholder: "Adınız və Soyadınız",
    branchLabel: "Filial seçin",
    ratingLabel: "Qiymət",
    messagePlaceholder: "Rəyinizi yazın...",
    sendBtn: "Göndər",
    sentMessage: "Təşəkkür edirik! Rəyiniz qeydə alındı.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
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
    ctaTop: "Кабинет",
    helloTag: "Приветствуем · Салоны Rosēa",
    helloTitle: "Приветствуем Вас!",
    helloDesc:
      "Ждём вас в трёх филиалах в Баку — Port Baku, Нариманов и Гянджлик — в уютной и спокойной обстановке.",
    viewOnMap: "Открыть на карте",
    bookBranch: "Записаться",
    guideLabel: "Как добраться и комфорт",
    atmosphereTitle: "Атмосфера Филиалов и VIP-Комфорт",
    atmosphereDesc:
      "Каждый филиал создан с заботой о тишине, чистоте и комфорте гостей.",
    beforeVisitTitle: "Короткие Заметки Перед Визитом",
    beforeVisitNotes: [
      "Приходите за 5–10 минут до записи, чтобы спокойно настроиться перед процедурой.",
      "Если планы изменятся, позвоните напрямую в выбранный филиал заранее.",
      "Утренние часы подойдут для спокойного ритма, вечерние — для отдыха после дня.",
    ],
    feedbackBtnLabel: "+ Отзыв",
    feedbackTitle: "Ваш Отзыв",
    feedbackDesc: "Оставьте короткий отзыв о выбранном филиале.",
    namePlaceholder: "Ваше имя и фамилия",
    branchLabel: "Выберите филиал",
    ratingLabel: "Оценка",
    messagePlaceholder: "Напишите ваш отзыв...",
    sendBtn: "Отправить",
    sentMessage: "Спасибо! Ваш отзыв сохранён.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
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
    ctaTop: "Account",
    helloTag: "Greetings · Rosēa Salons",
    helloTitle: "Warm Greetings & Welcome!",
    helloDesc:
      "Welcome to our three Baku locations — Port Baku, Narimanov, and Ganjlik — crafted for calm, attentive care.",
    viewOnMap: "View on map",
    bookBranch: "Book Now",
    guideLabel: "Arrival & Access Note",
    atmosphereTitle: "Salon Atmosphere & VIP Touches",
    atmosphereDesc:
      "Each location is designed around calm energy, polish, and effortless comfort.",
    beforeVisitTitle: "Helpful Notes Before Your Visit",
    beforeVisitNotes: [
      "Arriving 5–10 minutes early gives you a calm settle-in before your session.",
      "If your schedule shifts, a quick call to your chosen branch helps us adjust smoothly.",
      "Morning slots feel extra unhurried, while evenings offer a quiet wind-down.",
    ],
    feedbackBtnLabel: "+ Review",
    feedbackTitle: "Greetings & Feedback",
    feedbackDesc: "Share a brief note about your visit or favorite branch.",
    namePlaceholder: "Your Full Name",
    branchLabel: "Select branch",
    ratingLabel: "Rating",
    messagePlaceholder: "Write your feedback...",
    sendBtn: "Send",
    sentMessage: "Thank you! Your feedback has been recorded.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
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
    ctaTop: "Hesabım",
    helloTag: "Selamlar · Rosēa Salonları",
    helloTitle: "Selamlar, Hoş Geldiniz!",
    helloDesc:
      "Bakü'deki üç şubemizde — Port Baku, Nerimanov ve Gençlik — huzurlu ve özenli bir atmosferde sizi bekliyoruz.",
    viewOnMap: "Haritada gör",
    bookBranch: "Rezerve Et",
    guideLabel: "Ulaşım & Rahatlık Notu",
    atmosphereTitle: "Şube Atmosferi & VIP İmkanlar",
    atmosphereDesc:
      "Her şubemiz huzur, düzen ve misafir konforu düşünülerek hazırlandı.",
    beforeVisitTitle: "Ziyaret Öncesi Kısa Notlar",
    beforeVisitNotes: [
      "Randevunuzdan 5–10 dakika önce gelmeniz rahat bir başlangıç için yeterlidir.",
      "Planınız değişirse seçtiğiniz şubeye telefonla önceden bilgi verebilirsiniz.",
      "Sabah saatleri sakin bir tempoya, akşam saatleri ise gün sonu rahatlamanıza uygundur.",
    ],
    feedbackBtnLabel: "+ Yorum",
    feedbackTitle: "Selamlar & Yorumunuz",
    feedbackDesc: "Şubemiz hakkındaki kısa görüşünüzü paylaşın.",
    namePlaceholder: "Adınız ve Soyadınız",
    branchLabel: "Şube seçin",
    ratingLabel: "Puan",
    messagePlaceholder: "Yorumunuzu yazın...",
    sendBtn: "Gönder",
    sentMessage: "Teşekkür ederiz! Yorumunuz kaydedildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

export default function SalonsPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeBranchId, setActiveBranchId] = useState<string>("port-baku");

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [widgetPos, setWidgetPos] = useState<WidgetPos | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [clientName, setClientName] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("port-baku");
  const [clickedBranchId, setClickedBranchId] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [clickedStar, setClickedStar] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  const langBoxRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLButtonElement>(null);
  const dragStateRef = useRef<{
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
    const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
    if (savedLang && translations[savedLang]) {
      setLang(savedLang);
    }

    const savedPos = localStorage.getItem("rosea_feedback_pos");
    if (savedPos) {
      try {
        const parsed = JSON.parse(savedPos) as WidgetPos;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setWidgetPos(parsed);
          return;
        }
      } catch {
        // ignore invalid json
      }
    }

    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const h = typeof window !== "undefined" ? window.innerHeight : 800;
    setWidgetPos({
      x: Math.max(16, w - 108),
      y: Math.min(Math.max(110, Math.round(h * 0.44)), h - 84),
    });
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
    const handleOutside = (e: MouseEvent) => {
      if (
        langBoxRef.current &&
        !langBoxRef.current.contains(e.target as Node)
      ) {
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

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!widgetPos) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: widgetPos.x,
      originY: widgetPos.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragStateRef.current;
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

    const nextX = Math.min(Math.max(10, st.originX + dx), maxX);
    const nextY = Math.min(Math.max(82, st.originY + dy), maxY);
    setWidgetPos({ x: nextX, y: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const wasMoved = st.moved;
    dragStateRef.current.pointerId = null;
    setIsDragging(false);

    if (widgetPos) {
      localStorage.setItem("rosea_feedback_pos", JSON.stringify(widgetPos));
    }

    if (!wasMoved) {
      setSubmittedNote(false);
      setFeedbackOpen(true);
    }
  };

  const handleBranchSelect = (branchId: string) => {
    setSelectedBranchId(branchId);
    setClickedBranchId(branchId);
    setTimeout(() => {
      setClickedBranchId((prev) => (prev === branchId ? null : prev));
    }, 520);
  };

  const handleStarSelect = (num: number) => {
    setRating(num);
    setClickedStar(num);
    setTimeout(() => {
      setClickedStar((prev) => (prev === num ? null : prev));
    }, 450);
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setSubmittedNote(true);
    setClientName("");
    setFeedbackText("");
  };

  const t = translations[lang];
  const currentBranch =
    SALON_BRANCHES.find((b) => b.id === activeBranchId) || SALON_BRANCHES[0];
  const chosenFeedbackBranch =
    SALON_BRANCHES.find((b) => b.id === selectedBranchId) || SALON_BRANCHES[0];

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-champagne", active: false },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-warm", active: true },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: false },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: false },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm", active: false },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: false },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: false },
  ];

  return (
    <div className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}>
      <style jsx global>{`
        :root {
          --champagne-warm: #e6d8bc;
          --sand-gold: #dfd0b0;
          --sand-deep: #cdb98e;
          --bronze-sand: #bfa472;
          --emerald: #183a32;
          --emerald-dark: #112a24;
          --emerald-rich: #1e463c;
          --gold: #c6a467;
          --gold-soft: #dec188;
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
          background-color: var(--emerald-dark);
          color: var(--emerald);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 17.75px;
          overflow-x: hidden;
        }

        .top-bar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 100;
          background: rgba(24, 58, 50, 0.95);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(198, 164, 103, 0.45);
          padding: 14px 3.5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 8px 26px rgba(17, 42, 36, 0.28);
        }

        .brand-mark {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.7rem;
          color: var(--champagne-warm);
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
          flex-wrap: nowrap;
        }

        .atelier-pill-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.22rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 7px 15px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(223, 208, 176, 0.06);
          border: 1px solid rgba(198, 164, 103, 0.32);
          transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px);
          background: rgba(198, 164, 103, 0.18);
          border-color: var(--gold);
        }

        .atelier-pill-link:active {
          transform: translateY(0) scale(0.95);
        }

        .nav-g-warm {
          color: var(--gold-soft);
        }
        .nav-g-warm:hover {
          color: var(--champagne-warm);
          background: rgba(198, 164, 103, 0.22);
          border-color: var(--gold);
        }

        .nav-g-champagne {
          color: var(--champagne-warm);
        }
        .nav-g-champagne:hover {
          color: var(--gold-soft);
        }

        .nav-g-sand {
          color: var(--sand-gold);
        }
        .nav-g-sand:hover {
          color: var(--champagne-warm);
        }

        .atelier-pill-link.is-active {
          color: var(--emerald-dark);
          background: linear-gradient(
            135deg,
            #f3e2bc 0%,
            var(--gold-soft) 48%,
            var(--gold) 100%
          );
          border: 1.5px solid #fff2d6;
          box-shadow:
            0 0 18px rgba(235, 204, 138, 0.72),
            0 4px 14px rgba(17, 42, 36, 0.35),
            inset 0 1px 1px rgba(255, 255, 255, 0.75);
          transform: translateY(-1px);
          animation: activeTabShimmer 2.8s ease-in-out infinite;
        }

        .active-sparkle-dot {
          font-size: 0.82rem;
          line-height: 1;
          color: var(--emerald);
          text-shadow: 0 0 8px rgba(255, 248, 225, 0.9);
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

        .right-controls {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .lang-box {
          position: relative;
        }

        .lang-trigger {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.52);
          border-radius: 999px;
          color: var(--gold);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 700;
          font-size: 0.9rem;
          letter-spacing: 0.8px;
          padding: 7px 14px;
          cursor: pointer;
          transition: all 0.28s ease;
        }

        .lang-trigger:hover,
        .lang-trigger.open {
          border-color: var(--gold);
          color: var(--champagne-warm);
        }

        .lang-trigger:active {
          transform: scale(0.95);
        }

        .lang-caret {
          font-size: 0.8rem;
          color: var(--gold);
          transition: transform 0.25s ease;
        }

        .lang-trigger.open .lang-caret {
          transform: rotate(180deg);
        }

        .lang-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 84px;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.52);
          border-radius: 14px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          box-shadow: 0 14px 30px rgba(17, 42, 36, 0.45);
          z-index: 150;
          animation: popInSoft 0.22s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .lang-option {
          border: none;
          background: transparent;
          color: var(--champagne-warm);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 600;
          font-size: 0.9rem;
          padding: 7px 11px;
          border-radius: 9px;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .lang-option:hover {
          background: rgba(198, 164, 103, 0.18);
          color: var(--gold-soft);
          transform: translateX(2px);
        }

        .lang-option.selected {
          background: rgba(198, 164, 103, 0.28);
          color: var(--champagne-warm);
          font-weight: 700;
        }

        .account-text-link {
          text-decoration: none;
          font-size: 0.96rem;
          font-weight: 700;
          color: var(--emerald-dark);
          background: var(--sand-gold);
          padding: 7px 16px;
          border-radius: 999px;
          white-space: nowrap;
          transition: all 0.3s ease;
        }

        .account-text-link:hover {
          background: var(--gold);
          color: var(--emerald-dark);
          transform: translateY(-2px);
        }

        .account-text-link:active {
          transform: scale(0.95);
        }

        .burger-btn {
          display: none;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.52);
          border-radius: 8px;
          padding: 5px 11px;
          font-size: 1.35rem;
          color: var(--gold);
          cursor: pointer;
          transition: transform 0.2s ease;
        }

        .burger-btn:active {
          transform: scale(0.92);
        }

        .salons-container {
          position: relative;
          padding: 112px 4% 78px;
          background:
            linear-gradient(
              145deg,
              rgba(223, 208, 176, 0.84) 0%,
              rgba(198, 164, 103, 0.68) 48%,
              rgba(24, 58, 50, 0.84) 100%
            ),
            url("https://www.ceebeedesignstudio.com/blogs/wp-content/uploads/2025/11/img-6.png")
              center / cover fixed no-repeat;
          animation: bgPanSlow 22s ease-in-out infinite alternate;
        }

        .salons-container > * {
          position: relative;
          z-index: 1;
        }

        .hello-strip {
          max-width: 1240px;
          margin: 0 auto 32px;
          padding: 28px 32px;
          border-radius: 24px;
          background: linear-gradient(
            120deg,
            rgba(24, 58, 50, 0.94) 0%,
            rgba(24, 58, 50, 0.88) 72%,
            rgba(198, 164, 103, 0.32) 100%
          );
          backdrop-filter: blur(10px);
          border: 1px solid rgba(198, 164, 103, 0.58);
          box-shadow: 0 16px 36px rgba(17, 42, 36, 0.24);
          animation: riseGentle 0.8s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .hello-tag {
          font-size: 0.92rem;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 6px;
        }

        .hello-title {
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.95rem, 5vw, 4.3rem);
          font-weight: 400;
          line-height: 1.15;
          background: linear-gradient(
            115deg,
            var(--champagne-warm) 0%,
            var(--sand-gold) 55%,
            var(--gold) 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-bottom: 8px;
        }

        .hello-desc {
          font-family: var(--font-cormorant), serif;
          font-size: clamp(1.36rem, 2vw, 1.62rem);
          font-style: italic;
          color: var(--champagne-warm);
          line-height: 1.48;
        }

        .branches-three-col {
          max-width: 1240px;
          margin: 0 auto 36px;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 22px;
        }

        .branch-col-card {
          background: linear-gradient(
            160deg,
            rgba(230, 216, 188, 0.96) 0%,
            rgba(205, 185, 142, 0.94) 100%
          );
          backdrop-filter: blur(10px);
          border: 1px solid rgba(198, 164, 103, 0.72);
          border-radius: 22px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 14px 32px rgba(17, 42, 36, 0.24);
          transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.35s ease, box-shadow 0.35s ease;
          cursor: pointer;
        }

        .branch-col-card:hover {
          transform: translateY(-6px);
          border-color: var(--emerald);
          box-shadow: 0 20px 40px rgba(17, 42, 36, 0.32);
        }

        .branch-col-card:active {
          transform: translateY(-2px) scale(0.99);
        }

        .branch-col-card.selected-card {
          border-color: var(--emerald);
          box-shadow: 0 0 0 2px rgba(198, 164, 103, 0.55),
            0 18px 38px rgba(17, 42, 36, 0.34);
        }

        .branch-col-photo {
          height: 205px;
          overflow: hidden;
          border-bottom: 2px solid var(--emerald);
        }

        .branch-col-photo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.6s ease;
        }

        .branch-col-card:hover .branch-col-photo img {
          transform: scale(1.05);
        }

        .branch-col-body {
          padding: 20px 22px 24px;
          display: flex;
          flex-direction: column;
          flex: 1;
          gap: 10px;
        }

        .branch-col-area {
          font-size: 0.9rem;
          font-weight: 700;
          letter-spacing: 1.4px;
          text-transform: uppercase;
          color: var(--emerald);
        }

        .branch-col-name {
          font-family: var(--font-cormorant), serif;
          font-size: 2.12rem;
          font-weight: 700;
          color: var(--emerald-dark);
          line-height: 1.15;
        }

        .branch-col-note {
          font-size: 1.05rem;
          color: var(--emerald-dark);
          line-height: 1.52;
        }

        .branch-col-meta {
          font-size: 1.01rem;
          color: var(--champagne-warm);
          background: var(--emerald);
          border-left: 3px solid var(--gold);
          padding: 10px 13px;
          border-radius: 10px;
          line-height: 1.58;
        }

        .branch-col-btns {
          margin-top: auto;
          padding-top: 10px;
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .map-link-pill {
          flex: 1;
          min-width: 115px;
          text-align: center;
          text-decoration: none;
          padding: 10px 15px;
          border-radius: 999px;
          border: 1px solid var(--emerald);
          background: var(--sand-deep);
          color: var(--emerald-dark);
          font-size: 0.98rem;
          font-weight: 700;
          transition: all 0.25s ease;
        }

        .map-link-pill:hover {
          background: var(--emerald);
          color: var(--champagne-warm);
          transform: translateY(-2px);
        }

        .map-link-pill:active {
          transform: scale(0.95);
        }

        .book-link-pill {
          flex: 1;
          min-width: 115px;
          text-align: center;
          text-decoration: none;
          padding: 10px 15px;
          border-radius: 999px;
          background: var(--emerald);
          color: var(--sand-gold);
          font-size: 0.98rem;
          font-weight: 700;
          transition: all 0.25s ease;
        }

        .book-link-pill:hover {
          background: var(--gold);
          color: var(--emerald-dark);
          transform: translateY(-2px);
        }

        .book-link-pill:active {
          transform: scale(0.95);
        }

        .arrival-box {
          max-width: 1240px;
          margin: 0 auto 18px;
          background: linear-gradient(
            135deg,
            rgba(24, 58, 50, 0.94) 0%,
            rgba(30, 70, 60, 0.92) 65%,
            rgba(198, 164, 103, 0.34) 100%
          );
          backdrop-filter: blur(10px);
          border: 1px solid rgba(198, 164, 103, 0.65);
          border-radius: 16px;
          padding: 14px 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          box-shadow: 0 10px 22px rgba(17, 42, 36, 0.22);
        }

        .arrival-top-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .arrival-heading {
          font-family: var(--font-cormorant), serif;
          font-size: 2.18rem;
          font-weight: 700;
          color: var(--gold);
        }

        .arrival-tabs {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .arrival-tab {
          padding: 6px 13px;
          border-radius: 999px;
          border: 1px solid rgba(198, 164, 103, 0.55);
          background: var(--sand-deep);
          color: var(--emerald-dark);
          font-size: 0.98rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .arrival-tab:hover {
          background: var(--gold);
          color: var(--emerald-dark);
          transform: translateY(-2px);
        }

        .arrival-tab:active {
          transform: scale(0.95);
        }

        .arrival-tab.active {
          background: var(--gold);
          color: var(--emerald-dark);
          border-color: var(--gold-soft);
          font-weight: 700;
          box-shadow: 0 6px 16px rgba(198, 164, 103, 0.35);
        }

        .arrival-detail {
          font-size: 1.11rem;
          color: var(--champagne-warm);
          background: rgba(17, 42, 36, 0.55);
          border-left: 3px solid var(--gold);
          padding: 9px 14px;
          border-radius: 10px;
          line-height: 1.48;
          animation: popInSoft 0.28s ease;
        }

        .arrival-detail strong {
          color: var(--sand-gold);
        }

        .atmosphere-box {
          max-width: 1240px;
          margin: 0 auto 18px;
          background: linear-gradient(
            145deg,
            rgba(24, 58, 50, 0.95) 0%,
            rgba(17, 42, 36, 0.96) 100%
          );
          backdrop-filter: blur(10px);
          border: 1px solid rgba(198, 164, 103, 0.62);
          border-radius: 16px;
          padding: 15px 20px;
          box-shadow: 0 10px 22px rgba(17, 42, 36, 0.22);
        }

        .atmosphere-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 10px;
        }

        .atmosphere-heading {
          font-family: var(--font-cormorant), serif;
          font-size: 2.18rem;
          font-weight: 700;
          color: var(--gold);
        }

        .atmosphere-sub {
          font-size: 1.05rem;
          color: var(--sand-gold);
          line-height: 1.4;
        }

        .atmosphere-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .atmosphere-col {
          background: linear-gradient(
            160deg,
            rgba(230, 216, 188, 0.95) 0%,
            rgba(205, 185, 142, 0.92) 100%
          );
          border: 1px solid rgba(198, 164, 103, 0.72);
          border-radius: 12px;
          padding: 11px 14px;
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.28s ease;
        }

        .atmosphere-col:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 20px rgba(17, 42, 36, 0.26);
        }

        .atmosphere-col.highlighted {
          box-shadow: 0 0 0 2px var(--gold), 0 12px 24px rgba(17, 42, 36, 0.3);
        }

        .atmosphere-col-title {
          font-family: var(--font-cormorant), serif;
          font-size: 1.76rem;
          font-weight: 700;
          color: var(--emerald-dark);
          margin-bottom: 6px;
          padding-bottom: 4px;
          border-bottom: 1px solid rgba(24, 58, 50, 0.22);
        }

        .perks-list {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .perks-list li {
          font-size: 1.04rem;
          font-weight: 600;
          color: var(--emerald-dark);
          display: flex;
          align-items: center;
          gap: 7px;
          line-height: 1.38;
        }

        .perk-dot {
          color: var(--emerald);
          font-weight: 700;
          flex-shrink: 0;
        }

        .notes-card {
          max-width: 1240px;
          margin: 0 auto;
          background: rgba(24, 58, 50, 0.92);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(198, 164, 103, 0.55);
          border-radius: 16px;
          padding: 14px 20px;
          box-shadow: 0 10px 22px rgba(17, 42, 36, 0.22);
        }

        .notes-heading {
          font-family: var(--font-cormorant), serif;
          font-size: 2.08rem;
          font-weight: 700;
          color: var(--sand-gold);
          margin-bottom: 8px;
        }

        .notes-list {
          list-style: none;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }

        .notes-list li {
          background: linear-gradient(
            155deg,
            var(--sand-gold) 0%,
            var(--sand-deep) 100%
          );
          border: 1px solid var(--gold);
          border-radius: 11px;
          padding: 9px 13px;
          font-size: 1.04rem;
          font-weight: 500;
          color: var(--emerald-dark);
          line-height: 1.44;
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.28s ease;
        }

        .notes-list li:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 20px rgba(17, 42, 36, 0.26);
        }

        .floating-review-btn {
          position: fixed;
          z-index: 140;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 11px 20px;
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
          font-size: 1.26rem;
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
          transform: scale(1.05);
          box-shadow: 0 14px 28px rgba(17, 42, 36, 0.48),
            0 0 0 3px rgba(222, 193, 136, 0.55);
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
          background: rgba(17, 42, 36, 0.72);
          backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: popInSoft 0.2s ease;
        }

        .feedback-box {
          position: relative;
          width: 100%;
          max-width: 740px;
          max-height: 88vh;
          overflow-y: auto;
          background: linear-gradient(
            145deg,
            rgba(24, 58, 50, 0.98) 0%,
            rgba(17, 42, 36, 0.99) 100%
          );
          color: var(--champagne-warm);
          border: 1.5px solid rgba(198, 164, 103, 0.72);
          border-radius: 24px;
          padding: 26px 28px;
          box-shadow: 0 24px 54px rgba(0, 0, 0, 0.5);
          animation: popInSoft 0.28s cubic-bezier(0.22, 1, 0.36, 1);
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
          font-size: 1.08rem;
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
          font-size: 2.24rem;
          font-weight: 700;
          color: var(--gold);
          margin-bottom: 4px;
          padding-right: 36px;
        }

        .feedback-desc {
          font-size: 1.05rem;
          color: var(--sand-gold);
          margin-bottom: 16px;
          line-height: 1.48;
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

        .field-lbl-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .field-lbl {
          font-size: 0.92rem;
          font-weight: 700;
          letter-spacing: 0.7px;
          text-transform: uppercase;
          color: var(--sand-gold);
        }

        .chosen-branch-badge {
          font-size: 0.94rem;
          font-weight: 700;
          color: var(--gold-soft);
          background: rgba(198, 164, 103, 0.14);
          border: 1px solid rgba(198, 164, 103, 0.45);
          padding: 4px 13px;
          border-radius: 999px;
          animation: popInSoft 0.28s cubic-bezier(0.22, 1, 0.36, 1);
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
          padding: 12px 15px;
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 1.04rem;
          font-weight: 600;
          outline: none;
          transition: border-color 0.25s ease, box-shadow 0.25s ease,
            transform 0.25s ease;
        }

        .field-ctrl::placeholder,
        .field-area::placeholder {
          color: rgba(17, 42, 36, 0.72);
        }

        .field-ctrl:focus,
        .field-area:focus {
          border-color: var(--gold-soft);
          box-shadow: 0 0 0 3px rgba(198, 164, 103, 0.35),
            0 8px 20px rgba(0, 0, 0, 0.22);
          transform: translateY(-1px);
        }

        .field-area {
          min-height: 94px;
          resize: vertical;
        }

        .branch-selector-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
        }

        .branch-choice-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          white-space: nowrap;
          padding: 10px 14px;
          border-radius: 999px;
          border: 1.5px solid var(--gold-soft);
          background: linear-gradient(
            135deg,
            var(--bronze-sand) 0%,
            var(--sand-deep) 100%
          );
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 0.98rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.32);
          transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
            background 0.28s ease, color 0.28s ease, border-color 0.28s ease,
            box-shadow 0.28s ease;
        }

        .branch-choice-btn::before {
          content: "";
          position: absolute;
          top: 0;
          left: -135%;
          width: 85%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(230, 216, 188, 0.55),
            transparent
          );
          transform: skewX(-22deg);
          transition: left 0.55s ease;
        }

        .branch-choice-btn::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 999px;
          background: radial-gradient(
            circle,
            rgba(230, 216, 188, 0.65) 0%,
            transparent 70%
          );
          opacity: 0;
          transform: scale(0.35);
          transition: opacity 0.45s ease, transform 0.45s ease;
          pointer-events: none;
        }

        .branch-choice-btn:hover {
          transform: translateY(-3px) scale(1.03);
          background: linear-gradient(
            135deg,
            var(--gold-soft) 0%,
            var(--gold) 100%
          );
          color: var(--emerald-dark);
          border-color: var(--sand-gold);
          box-shadow: 0 12px 24px rgba(198, 164, 103, 0.42);
        }

        .branch-choice-btn:hover::before {
          left: 145%;
        }

        .branch-choice-btn:active {
          transform: translateY(0) scale(0.94);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
        }

        .branch-choice-btn.clicked-pulse::after {
          opacity: 1;
          transform: scale(1.65);
        }

        .branch-choice-btn.active {
          background: linear-gradient(
            135deg,
            var(--gold-soft) 0%,
            var(--gold) 100%
          );
          color: var(--emerald-dark);
          border-color: var(--sand-gold);
          transform: translateY(-2px);
          box-shadow: 0 0 0 2px rgba(198, 164, 103, 0.5),
            0 10px 24px rgba(198, 164, 103, 0.48);
          animation: activePillPulse 2.2s ease-in-out infinite;
        }

        .branch-choice-dot {
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;
          background: var(--emerald-dark);
          transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
            background 0.25s ease;
        }

        .branch-choice-btn:hover .branch-choice-dot {
          transform: scale(1.3) rotate(45deg);
        }

        .branch-choice-btn.active .branch-choice-dot {
          background: var(--emerald-dark);
          transform: scale(1.35);
        }

        .stars-group {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .star-chip {
          position: relative;
          overflow: hidden;
          border: 1px solid rgba(198, 164, 103, 0.65);
          background: var(--sand-gold);
          color: var(--emerald-dark);
          border-radius: 10px;
          padding: 8px 14px;
          font-size: 1.01rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
            background 0.24s ease, box-shadow 0.24s ease;
        }

        .star-chip:hover {
          transform: translateY(-2px) scale(1.04);
          background: var(--gold-soft);
          box-shadow: 0 6px 14px rgba(198, 164, 103, 0.32);
        }

        .star-chip:active,
        .star-chip.star-pop {
          transform: scale(0.92) rotate(-3deg);
        }

        .star-chip.active {
          background: var(--gold);
          color: var(--emerald-dark);
          border-color: var(--gold-soft);
          transform: translateY(-1px) scale(1.04);
          box-shadow: 0 7px 18px rgba(198, 164, 103, 0.42);
        }

        .send-btn {
          position: relative;
          overflow: hidden;
          justify-self: start;
          padding: 12px 32px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(
            135deg,
            var(--gold-soft) 0%,
            var(--gold) 100%
          );
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 1.05rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(198, 164, 103, 0.35);
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 0.26s ease, background 0.26s ease;
        }

        .send-btn::before {
          content: "";
          position: absolute;
          top: 0;
          left: -130%;
          width: 80%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(230, 216, 188, 0.6),
            transparent
          );
          transform: skewX(-22deg);
          transition: left 0.55s ease;
        }

        .send-btn:hover {
          background: linear-gradient(
            135deg,
            var(--sand-gold) 0%,
            var(--gold-soft) 100%
          );
          transform: translateY(-3px) scale(1.02);
          box-shadow: 0 12px 26px rgba(198, 164, 103, 0.48);
        }

        .send-btn:hover::before {
          left: 145%;
        }

        .send-btn:active {
          transform: scale(0.95);
        }

        .sent-note {
          background: rgba(198, 164, 103, 0.22);
          border: 1px solid var(--gold);
          color: var(--champagne-warm);
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 1.04rem;
          animation: popInSoft 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .minimal-footer {
          background: var(--emerald-dark);
          color: var(--sand-gold);
          padding: 20px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          font-size: 1.05rem;
          border-top: 1px solid rgba(198, 164, 103, 0.45);
        }

        .footer-links {
          display: flex;
          gap: 20px;
        }

        .footer-links a {
          color: var(--gold);
          text-decoration: none;
          font-size: 1.05rem;
          font-weight: 500;
          transition: transform 0.22s ease, color 0.22s ease;
        }

        .footer-links a:hover {
          color: var(--champagne-warm);
          transform: translateY(-2px);
        }

        @keyframes popInSoft {
          from {
            opacity: 0;
            transform: translateY(6px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes activePillPulse {
          0%,
          100% {
            box-shadow: 0 0 0 2px rgba(198, 164, 103, 0.35),
              0 8px 18px rgba(198, 164, 103, 0.32);
          }
          50% {
            box-shadow: 0 0 0 4px rgba(222, 193, 136, 0.65),
              0 12px 26px rgba(198, 164, 103, 0.52);
          }
        }

        @keyframes bgPanSlow {
          0% {
            background-position: center 20%;
          }
          100% {
            background-position: center 80%;
          }
        }

        @keyframes riseGentle {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 1180px) {
          .atelier-pill-nav {
            display: none;
          }
          .atelier-pill-nav.open {
            display: block;
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: var(--emerald);
            padding: 20px 6%;
            border-bottom: 1px solid rgba(198, 164, 103, 0.35);
          }
          .atelier-pill-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .burger-btn {
            display: inline-block;
          }
        }

        @media (max-width: 960px) {
          .branches-three-col,
          .atmosphere-grid,
          .notes-list,
          .branch-selector-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 640px) {
          .hello-strip,
          .arrival-box,
          .atmosphere-box,
          .notes-card,
          .feedback-box {
            padding: 18px 16px;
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
              aria-label="Dil seçimi"
            >
              <span>{lang.toUpperCase()}</span>
              <span className="lang-caret">▾</span>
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

      <main className="salons-container">
        <section className="hello-strip">
          <div className="hello-tag">{t.helloTag}</div>
          <h1 className="hello-title">{t.helloTitle}</h1>
          <p className="hello-desc">{t.helloDesc}</p>
        </section>

        <section className="branches-three-col">
          {SALON_BRANCHES.map((branch) => (
            <article
              key={branch.id}
              className={`branch-col-card ${
                activeBranchId === branch.id ? "selected-card" : ""
              }`}
              onClick={() => setActiveBranchId(branch.id)}
            >
              <div className="branch-col-photo">
                <img src={branch.image} alt={branch.name[lang]} />
              </div>

              <div className="branch-col-body">
                <div className="branch-col-area">{branch.area[lang]}</div>
                <h2 className="branch-col-name">{branch.name[lang]}</h2>
                <p className="branch-col-note">{branch.note[lang]}</p>

                <div className="branch-col-meta">
                  <div>📍 {branch.address[lang]}</div>
                  <div>🕒 {branch.hours[lang]}</div>
                  <div>📞 {branch.phone}</div>
                </div>

                <div className="branch-col-btns">
                  <a
                    href={branch.externalMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-link-pill"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {t.viewOnMap} ↗
                  </a>
                  <Link
                    href={`/booking?branch=${branch.id}`}
                    className="book-link-pill"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {t.bookBranch}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="arrival-box">
          <div className="arrival-top-row">
            <h2 className="arrival-heading">{t.guideLabel}</h2>
            <div className="arrival-tabs">
              {SALON_BRANCHES.map((branch) => (
                <button
                  key={branch.id}
                  type="button"
                  className={`arrival-tab ${
                    activeBranchId === branch.id ? "active" : ""
                  }`}
                  onClick={() => setActiveBranchId(branch.id)}
                >
                  {branch.name[lang]}
                </button>
              ))}
            </div>
          </div>
          <div key={currentBranch.id} className="arrival-detail">
            <strong>{currentBranch.name[lang]}:</strong>{" "}
            {currentBranch.arrivalTip[lang]}
          </div>
        </section>

        <section className="atmosphere-box">
          <div className="atmosphere-head">
            <h2 className="atmosphere-heading">{t.atmosphereTitle}</h2>
            <p className="atmosphere-sub">{t.atmosphereDesc}</p>
          </div>
          <div className="atmosphere-grid">
            {SALON_BRANCHES.map((branch) => (
              <div
                key={branch.id}
                className={`atmosphere-col ${
                  activeBranchId === branch.id ? "highlighted" : ""
                }`}
                onClick={() => setActiveBranchId(branch.id)}
              >
                <h3 className="atmosphere-col-title">{branch.name[lang]}</h3>
                <ul className="perks-list">
                  {branch.perks[lang].map((perk) => (
                    <li key={perk}>
                      <span className="perk-dot">✦</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="notes-card">
          <h2 className="notes-heading">{t.beforeVisitTitle}</h2>
          <ul className="notes-list">
            {t.beforeVisitNotes.map((item) => (
              <li key={item}>✦ {item}</li>
            ))}
          </ul>
        </section>
      </main>

      {widgetPos && (
        <button
          ref={widgetRef}
          type="button"
          className={`floating-review-btn ${isDragging ? "dragging" : ""}`}
          style={{ left: `${widgetPos.x}px`, top: `${widgetPos.y}px` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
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
          <div
            className="feedback-box"
            onClick={(e) => e.stopPropagation()}
          >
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
                <div className="field-lbl-row">
                  <label className="field-lbl">{t.branchLabel}</label>
                  <span key={chosenFeedbackBranch.id} className="chosen-branch-badge">
                    ✦ {chosenFeedbackBranch.name[lang]}
                  </span>
                </div>
                <div className="branch-selector-grid">
                  {SALON_BRANCHES.map((b) => {
                    const isChosen = selectedBranchId === b.id;
                    const isClicked = clickedBranchId === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        className={`branch-choice-btn ${
                          isChosen ? "active" : ""
                        } ${isClicked ? "clicked-pulse" : ""}`}
                        onClick={() => handleBranchSelect(b.id)}
                      >
                        <span className="branch-choice-dot" />
                        <span>{b.name[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field-col">
                <label className="field-lbl">{t.ratingLabel}</label>
                <div className="stars-group">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`star-chip ${rating >= num ? "active" : ""} ${
                        clickedStar === num ? "star-pop" : ""
                      }`}
                      onClick={() => handleStarSelect(num)}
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
            href="https://wa.me/994500000000"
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