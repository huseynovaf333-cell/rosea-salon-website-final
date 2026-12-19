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
type BranchName = "Port Baku" | "Nərimanov" | "Gənclik";
type GroupKey =
  | "nails"
  | "facial"
  | "hair"
  | "makeup"
  | "brows"
  | "massage"
  | "laser"
  | "ink";

interface ServiceItem {
  id: string;
  group: GroupKey;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  detailNote: Record<Lang, string>;
  aftercareNote: Record<Lang, string>;
  branches: BranchName[];
  specialists: string[];
  price: number;
  duration: number;
  image: string;
}

export interface PreselectedServicePayload {
  id: string;
  group: GroupKey;
  name: Record<Lang, string>;
  price: number;
  duration: number;
  branches: BranchName[];
  specialists: string[];
  image: string;
  lockedFromCatalog: true;
  selectedAt: string;
}

interface WidgetPos {
  x: number;
  y: number;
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

const PRESELECTED_SERVICE_STORAGE_KEY = "rosea_preselected_service";
const SELECTED_SERVICE_ID_STORAGE_KEY = "rosea_selected_service_id";
const FAVORITE_SERVICES_STORAGE_KEY = "rosea_favorite_services";

export function clearPreselectedServiceStorage() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PRESELECTED_SERVICE_STORAGE_KEY);
    localStorage.removeItem(SELECTED_SERVICE_ID_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

const BRANCH_LABELS: Record<BranchName, Record<Lang, string>> = {
  "Port Baku": {
    az: "Port Baku",
    ru: "Port Baku",
    en: "Port Baku",
    tr: "Port Baku",
  },
  Nərimanov: {
    az: "Nərimanov",
    ru: "Нариманов",
    en: "Narimanov",
    tr: "Nerimanov",
  },
  Gənclik: {
    az: "Gənclik",
    ru: "Гянджлик",
    en: "Ganjlik",
    tr: "Gençlik",
  },
};

const BG_FOUR_POINT_STARS: BgStarItem[] = [
  { id: "s1", top: "14%", left: "6%", size: 30, variant: "gold", delay: "0s", duration: "3.4s", rotate: 0 },
  { id: "s2", top: "22%", left: "19%", size: 18, variant: "emerald", delay: "0.7s", duration: "4.1s", rotate: 18 },
  { id: "s3", top: "38%", left: "4%", size: 22, variant: "champagne", delay: "1.4s", duration: "3.8s", rotate: -12 },
  { id: "s4", top: "56%", left: "9%", size: 34, variant: "emerald", delay: "0.4s", duration: "4.5s", rotate: 10 },
  { id: "s5", top: "73%", left: "5%", size: 20, variant: "gold", delay: "1.9s", duration: "3.6s", rotate: 24 },
  { id: "s6", top: "85%", left: "16%", size: 26, variant: "champagne", delay: "1.1s", duration: "4.2s", rotate: -8 },

  { id: "s7", top: "15%", left: "82%", size: 28, variant: "emerald", delay: "0.5s", duration: "3.9s", rotate: 14 },
  { id: "s8", top: "20%", left: "94%", size: 34, variant: "gold", delay: "1.2s", duration: "4.3s", rotate: -15 },
  { id: "s9", top: "36%", left: "91%", size: 20, variant: "champagne", delay: "0.9s", duration: "3.5s", rotate: 22 },
  { id: "s10", top: "52%", left: "95%", size: 30, variant: "gold", delay: "1.7s", duration: "4.4s", rotate: -6 },
  { id: "s11", top: "68%", left: "88%", size: 24, variant: "emerald", delay: "0.2s", duration: "3.7s", rotate: 16 },
  { id: "s12", top: "84%", left: "93%", size: 32, variant: "gold", delay: "1.5s", duration: "4.0s", rotate: -18 },

  { id: "s13", top: "28%", left: "12%", size: 16, variant: "gold", delay: "2.1s", duration: "3.2s", rotate: 30 },
  { id: "s14", top: "46%", left: "15%", size: 19, variant: "champagne", delay: "0.8s", duration: "4.6s", rotate: -20 },
  { id: "s15", top: "30%", left: "86%", size: 17, variant: "gold", delay: "1.3s", duration: "3.6s", rotate: 12 },
  { id: "s16", top: "78%", left: "81%", size: 22, variant: "champagne", delay: "2.0s", duration: "4.2s", rotate: -14 },
  { id: "s17", top: "90%", left: "48%", size: 20, variant: "emerald", delay: "0.6s", duration: "3.8s", rotate: 8 },
  { id: "s18", top: "12%", left: "50%", size: 18, variant: "gold", delay: "1.6s", duration: "4.1s", rotate: -10 },
];

const BRANCH_OPTIONS: { id: string; label: Record<Lang, string> }[] = [
  {
    id: "port-baku",
    label: {
      az: "Rosēa Port Baku",
      ru: "Rosēa Port Baku",
      en: "Rosēa Port Baku",
      tr: "Rosēa Port Baku",
    },
  },
  {
    id: "narimanov",
    label: {
      az: "Rosēa Nərimanov",
      ru: "Rosēa Нариманов",
      en: "Rosēa Narimanov",
      tr: "Rosēa Nerimanov",
    },
  },
  {
    id: "ganjlik",
    label: {
      az: "Rosēa Gənclik",
      ru: "Rosēa Гянджлик",
      en: "Rosēa Ganjlik",
      tr: "Rosēa Gençlik",
    },
  },
];

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const GROUPS: {
  id: GroupKey;
  num: string;
  label: Record<Lang, string>;
  quote: Record<Lang, string>;
}[] = [
  {
    id: "nails",
    num: "01",
    label: { az: "Dırnaq", ru: "Ногти", en: "Nails", tr: "Tırnak" },
    quote: {
      az: "“Hər incə detala səliqə və sakitliklə toxunuruq.”",
      ru: "«Каждая деталь создаётся с выверенной аккуратностью.»",
      en: "“Every delicate detail is shaped with calm precision.”",
      tr: "“Her ince ayrıntıya özen ve zarafetle dokunuyoruz.”",
    },
  },
  {
    id: "facial",
    num: "02",
    label: { az: "Üz Baxımı", ru: "Уход за лицом", en: "Facial Care", tr: "Yüz Bakımı" },
    quote: {
      az: "“Dərinin təbii nəfəsi və işığı ilk toxunuşda oyanır.”",
      ru: "«Естественное сияние кожи раскрывается мягко и глубоко.»",
      en: "“Natural radiance awakens through unhurried care.”",
      tr: "“Cildin doğal ışıltısı nazik bir bakımla ortaya çıkar.”",
    },
  },
  {
    id: "hair",
    num: "03",
    label: { az: "Saç", ru: "Волосы", en: "Hair", tr: "Saç" },
    quote: {
      az: "“Hərəkətdə sərbəstlik, toxunuşda ipək yumşaqlıq.”",
      ru: "«Живое движение волос и шёлковая мягкость.»",
      en: "“Effortless movement with silky softness.”",
      tr: "“Doğal hareket ve ipek gibi yumuşak bir doku.”",
    },
  },
  {
    id: "makeup",
    num: "04",
    label: {
      az: "Makiyaj & Düzüm",
      ru: "Макияж и укладка",
      en: "Makeup & Styling",
      tr: "Makyaj & Düzüm",
    },
    quote: {
      az: "“Zərif işıq və özünəinamlı, yormayan görünüş.”",
      ru: "«Утончённый свет и гармоничный образ на весь вечер.»",
      en: "“Refined light and composed elegance.”",
      tr: "“Zarif bir ışıltı ve dengeli, şık bir görünüm.”",
    },
  },
  {
    id: "brows",
    num: "05",
    label: { az: "Qaş & Kiprik", ru: "Брови и ресницы", en: "Brows & Lashes", tr: "Kaş & Kirpik" },
    quote: {
      az: "“Təbii çərçivə, aydın və sakit baxış.”",
      ru: "«Естественная гармония и выразительный взгляд.»",
      en: "“Natural framing for a calm, expressive gaze.”",
      tr: "“Doğal hatlar ve etkileyici, sade bir ifade.”",
    },
  },
  {
    id: "massage",
    num: "06",
    label: { az: "Masaj", ru: "Массаж", en: "Massage", tr: "Masaj" },
    quote: {
      az: "“Sakit temp, isti yağlar və bədəndə yüngüllük.”",
      ru: "«Тихий ритм, тепло масел и лёгкость во всём теле.»",
      en: "“Quiet rhythm, warm oils, and restored ease.”",
      tr: "“Sakin ritim, sıcak yağlar ve bedende hafiflik.”",
    },
  },
  {
    id: "laser",
    num: "07",
    label: { az: "Lazer & Estetik", ru: "Лазер и эстетика", en: "Laser & Esthetics", tr: "Lazer & Estetik" },
    quote: {
      az: "“Komfortlu, planlı və dəriyə həssas yanaşma.”",
      ru: "«Комфорт, точность и бережное отношение к коже.»",
      en: "“Measured comfort and attentive skin care.”",
      tr: "“Konforlu, planlı ve cilde özenli yaklaşım.”",
    },
  },
  {
    id: "ink",
    num: "08",
    label: { az: "Pirsinq & Tatu", ru: "Пирсинг и тату", en: "Piercing & Tattoo", tr: "Piercing & Dövme" },
    quote: {
      az: "“İncə xətt, tam steril mühit və şəxsi məna.”",
      ru: "«Тонкая линия, полная стерильность и личный смысл.»",
      en: "“Fine line work with sterile care and quiet meaning.”",
      tr: "“İnce çizgi, tam steril ortam ve özel anlam.”",
    },
  },
];

const SERVICES: ServiceItem[] = [
  {
    id: "classic-manicure",
    group: "nails",
    name: {
      az: "Klassik & Aparat Manikür",
      ru: "Классический и аппаратный маникюр",
      en: "Classic & E-File Manicure",
      tr: "Klasik & Medikal Manikür",
    },
    desc: {
      az: "Dırnaq forması, kutikul baxımı və qidalandırıcı yağ.",
      ru: "Форма ногтей, уход за кутикулой и питательное масло.",
      en: "Nail shaping, cuticle care, and nourishing oil.",
      tr: "Tırnak formu, kütikül bakımı ve besleyici yağ.",
    },
    detailNote: {
      az: "Steril alətlərlə dəqiq kutikul təmizliyi, dırnaq kənarlarının hamarlanması və təbii səliqəli nəticə.",
      ru: "Точная обработка кутикулы стерильным инструментом, выравнивание формы и аккуратный финиш.",
      en: "Precision cuticle work with sterile instruments, balanced nail shaping, and a clean natural finish.",
      tr: "Steril aletlerle özenli kütikül bakımı, düzgün tırnak formu ve doğal bitiş.",
    },
    aftercareNote: {
      az: "İlk 24 saat ərzində isti su və sərt yuyucu vasitələrlə uzunmüddətli təmasdan çəkinin; gündəlik kutikul yağı tətbiq edin.",
      ru: "В первые 24 часа избегайте длительного контакта с горячей водой и ежедневно наносите масло для кутикулы.",
      en: "Avoid prolonged hot water exposure for 24 hours and apply cuticle oil daily for lasting softness.",
      tr: "İlk 24 saat sıcak suyla uzun temastan kaçının ve günlük kütikül yağı uygulayın.",
    },
    branches: ["Port Baku", "Nərimanov", "Gənclik"],
    specialists: ["Nigar Əliyeva", "Xədicə Kərimli", "Ləman Rzayeva"],
    price: 35,
    duration: 60,
    image:
      "https://media.istockphoto.com/id/1167657805/photo/closeup-of-beautician-applying-nail-at-salon.jpg?s=612x612&w=0&k=20&c=vvlunaNGKkcFRZNb-4o9i-qtZjLSXeTJ8eg9oHePhfg=",
  },
  {
    id: "gel-polish-nails",
    group: "nails",
    name: {
      az: "Gel-Lak & Dırnaq Gücləndirmə",
      ru: "Гель-лак и укрепление ногтей",
      en: "Gel Polish & Strengthening",
      tr: "Kalıcı Oje & Güçlendirme",
    },
    desc: {
      az: "Uzunömürlü parıltı, möhkəm baza və səliqəli arxitektura.",
      ru: "Стойкий блеск, укрепляющая база и аккуратная форма.",
      en: "Long-wear shine, strengthening base, and neat structure.",
      tr: "Kalıcı parlaklık, güçlendirici baz ve düzgün form.",
    },
    detailNote: {
      az: "Dırnaq lövhəsini qoruyan elastik baza qatı, hamar örtük və 3 həftəyədək qalıcı parıltı.",
      ru: "Эластичная база для защиты ногтевой пластины, ровное покрытие и стойкий глянец.",
      en: "Flexible strengthening base to protect the nail plate with smooth coverage and lasting gloss.",
      tr: "Tırnağı koruyan esnek güçlendirici baz, pürüzsüz kaplama ve kalıcı parlaklık.",
    },
    aftercareNote: {
      az: "Dırnaqları alət kimi istifadə etməyin; ev işlərində əlcək taxın və kütikul yağını müntəzəm istifadə edin.",
      ru: "Не используйте ногти как инструмент, применяйте перчатки при уборке и увлажняйте кутикулу.",
      en: "Avoid prying with nails, wear gloves for household chores, and keep cuticles moisturized.",
      tr: "Tırnakları sert yüzeylerde kullanmayın, temizlikte eldiven takın ve bakım yağı sürün.",
    },
    branches: ["Port Baku", "Gənclik"],
    specialists: ["Könül Həsənova", "Dəniz Əhmədli", "Nigar Əliyeva"],
    price: 55,
    duration: 90,
    image:
      "https://nailbeautysalonorcutt.net/wp-content/uploads/2026/09/nail-beauty-salon-manicures-15.jpg",
  },
  {
    id: "nail-hand-spa",
    group: "nails",
    name: {
      az: "Əl & Dırnaq SPA Baxımı",
      ru: "SPA-уход за руками и ногтями",
      en: "Hand & Nail SPA Care",
      tr: "El & Tırnak SPA Bakımı",
    },
    desc: {
      az: "Zərif pilinq, nəmləndirici maska və sakitləşdirici əl masajı.",
      ru: "Мягкий пилинг, увлажняющая маска и расслабляющий массаж.",
      en: "Gentle exfoliation, hydrating mask, and soothing hand massage.",
      tr: "Nazik peeling, nem maskesi ve rahatlatıcı el masajı.",
    },
    detailNote: {
      az: "Quru dəri hissini aradan qaldıran yumşaq eksfoliasiya, dərin nəmləndirici maska və rahatladıcı masaj.",
      ru: "Деликатное обновление кожи, увлажняющая маска и успокаивающий массаж кистей.",
      en: "Gentle smoothing scrub, moisture-rich mask, and calm hand massage for supple skin.",
      tr: "Ölü deriyi nazikçe arındıran bakım, nem maskesi ve rahatlatıcı masaj.",
    },
    aftercareNote: {
      az: "Əl yuduqdan sonra yüngül nəmləndirici krem tətbiq edin və günəşli günlərdə SPF qoruyucu istifadə edin.",
      ru: "Наносите крем после мытья рук и защищайте кожу от солнца в дневное время.",
      en: "Apply hand cream after washing and protect hands from sun exposure during daytime hours.",
      tr: "Ellerinizi yıkadıktan sonra nemlendirici krem sürün ve gündüz güneşten koruyun.",
    },
    branches: ["Port Baku", "Gənclik"],
    specialists: ["Leyla Qasımova", "Ləman Rzayeva"],
    price: 65,
    duration: 90,
    image:
      "https://media.istockphoto.com/id/153425390/photo/woman-in-a-nail-salon-receiving-a-manicure.jpg?s=612x612&w=0&k=20&c=m72RBkODRacE4OqjK1XmiPe9X7UNDOEw8lt1gXzBvFU=",
  },
  {
    id: "french-minimal-nails",
    group: "nails",
    name: {
      az: "Zərif French & Minimal Dizayn",
      ru: "Нежный френч и минимал дизайн",
      en: "Refined French & Minimal Art",
      tr: "Zarif French & Minimal Tasarım",
    },
    desc: {
      az: "İncə xətli klassik French və ya zövqlü minimal naxışlar.",
      ru: "Аккуратный френч или тонкий минималистичный дизайн.",
      en: "Delicate French smile line or subtle minimal nail art.",
      tr: "İnce French çizgisi veya zarif minimal tasarım.",
    },
    detailNote: {
      az: "Dırnaq uzunluğuna uyğun proporsional French xətti və ya incə fırça ilə işlənmiş minimal detallar.",
      ru: "Выверенная линия френча или тонкие графичные акценты по выбранному эскизу.",
      en: "Balanced French line proportions or fine hand-painted minimal accents for an understated look.",
      tr: "Tırnak formuna uygun dengeli French hattı veya zarif minimal çizgiler.",
    },
    aftercareNote: {
      az: "Ağ və pastel ucların təmizliyini qorumaq üçün kəskin kimyəvi məhlullardan uzaq durun.",
      ru: "Избегайте контакта с агрессивной бытовой химией, чтобы сохранить чистоту оттенка.",
      en: "Keep away from harsh chemicals to preserve crisp edges and clean pastel tones.",
      tr: "Açık tonların ve çizgilerin netliğini korumak için sert kimyasallardan kaçının.",
    },
    branches: ["Port Baku", "Nərimanov", "Gənclik"],
    specialists: ["Aysel Məmmədova", "Könül Həsənova", "Dəniz Əhmədli"],
    price: 60,
    duration: 90,
    image:
      "https://media.istockphoto.com/id/1250022422/photo/woman-receiving-french-manicure-by-beautician.jpg?s=612x612&w=0&k=20&c=33XzHUKzLTK2xqSpk9yT0s9c-geujO1tj8Eb9ULb9fA=",
  },
  {
    id: "hydraglow-facial",
    group: "facial",
    name: {
      az: "HydraGlow Dərin Üz Baxımı",
      ru: "Глубокое увлажнение HydraGlow",
      en: "HydraGlow Deep Facial",
      tr: "HydraGlow Derin Yüz Bakımı",
    },
    desc: {
      az: "Məsamələrin təmizlənməsi, hialuron nəmləndirmə və parıltı.",
      ru: "Очищение, увлажнение и естественное сияние кожи.",
      en: "Pore renewal, hyaluronic hydration, and radiant glow.",
      tr: "Gözenek temizliği, hyaluronik nem ve ışıltı.",
    },
    detailNote: {
      az: "Dərini yormadan təmizləyən, nəm balansını bərpa edən və canlı, işıqlı görünüş yaradan baxım.",
      ru: "Бережное очищение, интенсивное увлажнение и ровный тон без покраснений.",
      en: "Gentle cleansing and deep hydration that restore moisture balance and fresh luminosity.",
      tr: "Cildi yormadan arındıran, nem dengesini sağlayan ve canlı ışıltı veren bakım.",
    },
    aftercareNote: {
      az: "Seansdan sonra 24 saat sauna, hamam və ağır makiyajdan çəkinin; gündüz SPF 50 istifadə edin.",
      ru: "В первые сутки избегайте сауны и плотного макияжа, днём обязательно наносите SPF.",
      en: "Skip saunas and heavy makeup for 24 hours post-session and wear daily SPF protection.",
      tr: "İlk 24 saat sauna ve yoğun makyajdan kaçının; gündüzleri SPF koruyucu kullanın.",
    },
    branches: ["Port Baku", "Gənclik"],
    specialists: ["Dr. Səbinə Kərimova", "Mələk İbrahimova"],
    price: 95,
    duration: 75,
    image: "https://fuchsiaspa.com/wp-content/uploads/Facials_Spa-02.jpg",
  },
  {
    id: "oxygen-lift-facial",
    group: "facial",
    name: {
      az: "Oksigen & Lifting Üz Baxımı",
      ru: "Кислородный лифтинг-уход",
      en: "Oxygen & Lifting Facial",
      tr: "Oksijen & Lifting Bakımı",
    },
    desc: {
      az: "Dəri tonusunu artıran və konturu təravətləndirən seans.",
      ru: "Тонус, свежесть и мягкая поддержка овала лица.",
      en: "Tone-reviving session for fresh contour definition.",
      tr: "Cilt tonusunu destekleyen ve tazelik veren bakım.",
    },
    detailNote: {
      az: "Yorğunluq əlamətlərini azaldan, dəriyə oksigen təravəti və yumşaq toparlanma verən prosedura.",
      ru: "Процедура для снятия следов усталости, свежести и деликатного тонуса кожи.",
      en: "Revitalizing care that eases signs of fatigue and leaves skin looking rested and firm.",
      tr: "Yorgunluk görünümünü azaltan, tazelik ve nazik toparlanma sağlayan uygulama.",
    },
    aftercareNote: {
      az: "Axşam yüngül nəmləndirici serumla baxımı tamamlayın və bol su içməyə diqqət edin.",
      ru: "Вечером нанесите лёгкую увлажняющую сыворотку и поддерживайте водный баланс.",
      en: "Follow with a hydrating serum in the evening and stay well hydrated throughout the day.",
      tr: "Akşam hafif nemlendirici serum uygulayın ve gün içinde bol su tüketin.",
    },
    branches: ["Port Baku"],
    specialists: ["Günay Babayeva", "Dr. Səbinə Kərimova"],
    price: 110,
    duration: 75,
    image: "https://fuchsiaspa.com/wp-content/uploads/Facials_Spa-01.jpg",
  },
  {
    id: "soothing-facial",
    group: "facial",
    name: {
      az: "Həssas Dəri Sakitləşdirici Baxım",
      ru: "Успокаивающий уход для кожи",
      en: "Soothing Barrier Facial",
      tr: "Hassas Cilt Yatıştırıcı Bakım",
    },
    desc: {
      az: "Dəri baryerini gücləndirən və rahatlıq verən yumşaq baxım.",
      ru: "Деликатный уход для комфорта и барьера кожи.",
      en: "Gentle care to calm sensitivity and support skin barrier.",
      tr: "Hassasiyeti yatıştıran ve cilt bariyerini koruyan bakım.",
    },
    detailNote: {
      az: "Həssas və reaktiv dərilər üçün nəzərdə tutulmuş sakitləşdirici, qıcıqlandırmayan baxım protokolu.",
      ru: "Мягкий протокол для чувствительной кожи, возвращающий комфорт и баланс.",
      en: "Calm, non-irritating care tailored for delicate skin to ease tightness and restore comfort.",
      tr: "Hassas ciltler için kuruluk ve gerginliği azaltan nazik, dengeli bakım.",
    },
    aftercareNote: {
      az: "Bir neçə gün ərzində turşulu və abraziv məhsullardan istifadə etməyin.",
      ru: "В ближайшие дни воздержитесь от кислот и скрабов в домашнем уходе.",
      en: "Pause exfoliating acids and granular scrubs for a few days following treatment.",
      tr: "Birkaç gün boyunca asitli ve tanecikli peeling ürünlerine ara verin.",
    },
    branches: ["Nərimanov"],
    specialists: ["Zəhra Hüseynova"],
    price: 85,
    duration: 60,
    image:
      "https://images.squarespace-cdn.com/content/v1/5b8962ea4eddec1828a9ee2b/0269b17e-d2bf-471f-9352-f8a47812c4f0/Facial-providence-ri.jpg",
  },
  {
    id: "silk-keratin-hair",
    group: "hair",
    name: {
      az: "İpək Keratin & Saç Bərpası",
      ru: "Шёлковый кератин для волос",
      en: "Silk Keratin Hair Repair",
      tr: "İpek Keratin & Saç Onarımı",
    },
    desc: {
      az: "Kabarmağın azaldılması, hamarlıq və təbii saç parıltısı.",
      ru: "Устранение пушистости, гладкость и блеск волос.",
      en: "Frizz control, silky smoothness, and natural shine.",
      tr: "Kabarma kontrolü, yumuşaklık ve doğal parlaklık.",
    },
    detailNote: {
      az: "Saç tellərini hamarlaşdıran, daranmanı asanlaşdıran və ipək kimi yumşaq toxuma yaradan baxım.",
      ru: "Разглаживающий уход для лёгкого расчёсывания, мягкости и ухоженного блеска.",
      en: "Smoothing hair treatment that tames frizz, aids detangling, and leaves a silky finish.",
      tr: "Saç tellerini yumuşatan, kolay taranma ve ipeksi parlaklık sağlayan bakım.",
    },
    aftercareNote: {
      az: "Ustanın tövsiyə etdiyi müddət ərzində saçı islatmamağa və sulfatsız şampun seçməyə diqqət edin.",
      ru: "Соблюдайте рекомендации мастера по мытью головы и используйте мягкий шампунь.",
      en: "Follow your stylist's wash timing advice and use a gentle, sulfate-free cleanser.",
      tr: "Uzmanın önerdiği süre boyunca saçınızı yıkamayın ve nazik şampuan tercih edin.",
    },
    branches: ["Port Baku"],
    specialists: ["Kamran Quliyev"],
    price: 120,
    duration: 120,
    image:
      "https://cdn.behindthechair.com/behindthechair/wp-content/uploads/2026/02/@danewakefieldhair-e1780093639499.png",
  },
  {
    id: "hair-botox",
    group: "hair",
    name: {
      az: "Saç Botoksu & Nəmləndirmə",
      ru: "Ботокс и увлажнение волос",
      en: "Hair Botox & Hydration",
      tr: "Saç Botoksu & Nem Bakımı",
    },
    desc: {
      az: "Quru və yorulmuş saç uclarını bəsləyən intensiv maska.",
      ru: "Интенсивное питание для сухих и тусклых волос.",
      en: "Deep conditioning mask for dry, tired strands.",
      tr: "Kuru ve yıpranmış saçlara yoğun nem bakımı.",
    },
    detailNote: {
      az: "Saçın elastikliyini və nəmliyini artıran, mat görünüşü yumşaq parıltı ilə əvəz edən baxım.",
      ru: "Питательный уход для возвращения эластичности, мягкости и живого блеска.",
      en: "Restorative moisture treatment that softens coarse ends and revives natural bounce.",
      tr: "Saçın esnekliğini ve nemini artıran, yumuşak ışıltı kazandıran bakım.",
    },
    aftercareNote: {
      az: "İstilik alətlərindən istifadə edərkən mütləq termomüdafiə spreyi və ya krem tətbiq edin.",
      ru: "Перед сушкой или укладкой горячими приборами используйте термозащиту.",
      en: "Apply thermal protection before blow-drying or using heated styling tools.",
      tr: "Fön veya ısı uygulamasından önce mutlaka ısı koruyucu ürün kullanın.",
    },
    branches: ["Nərimanov", "Gənclik"],
    specialists: ["Nigar Rəsulova", "Sevil Rüstəmova"],
    price: 90,
    duration: 90,
    image: "https://cdn.mos.cms.futurecdn.net/ucnJmRkn5YXt5JQw3C2zfM.jpg",
  },
  {
    id: "tailored-haircut",
    group: "hair",
    name: {
      az: "Fərdi Saç Kəsimi",
      ru: "Индивидуальная стрижка",
      en: "Tailored Haircut",
      tr: "Özel Saç Kesimi",
    },
    desc: {
      az: "Üz quruluşuna və saçın təbii düşümünə uyğun kəsim.",
      ru: "Стрижка с учётом формы лица и текстуры волос.",
      en: "Precision cut tailored to facial balance and hair fall.",
      tr: "Yüz hattına ve saç dokusuna özel kesim.",
    },
    detailNote: {
      az: "Gündəlik həyatda asan forma alan, saçın həcmini və hərəkətini qoruyan fərdi kəsim.",
      ru: "Продуманная форма, которая сохраняет естественный объём и легко укладывается.",
      en: "Thoughtful shaping that preserves natural movement and styles effortlessly day to day.",
      tr: "Günlük kullanımda kolay şekil alan, doğal hacim ve hareket sunan kesim.",
    },
    aftercareNote: {
      az: "Kəsim formasının səliqəli qalması üçün hər 6–8 həftədən bir yüngül korreksiya tövsiyə olunur.",
      ru: "Для поддержания формы рекомендуется лёгкое обновление каждые 6–8 недель.",
      en: "A light trim every 6–8 weeks helps keep the silhouette crisp and balanced.",
      tr: "Formun korunması için 6–8 haftada bir hafif uç düzeltmesi önerilir.",
    },
    branches: ["Port Baku", "Nərimanov", "Gənclik"],
    specialists: ["Kamran Quliyev", "Murad İsmayılov", "Rüfət Məmmədov"],
    price: 45,
    duration: 60,
    image:
      "https://www.changessaloninc.com/wp-content/uploads/2025/08/Hair-Styling-Blowouts-Prom-Hair-Updos-and-Wedding-Hair-in-Chagrin-Falls-OH-684x1024.jpg",
  },
  {
    id: "voluminous-blowout",
    group: "hair",
    name: {
      az: "Saç Baxımı & Həcimli Fön",
      ru: "Уход и объёмная укладка",
      en: "Hair Care & Voluminous Blowout",
      tr: "Saç Bakımı & Hacimli Fön",
    },
    desc: {
      az: "Yüngül baxım maskası, canlı həcm və səliqəli fön.",
      ru: "Лёгкий уход, живой объём и аккуратная укладка.",
      en: "Light conditioning, airy volume, and smooth blowout.",
      tr: "Hafif bakım, canlı hacim ve özenli fön.",
    },
    detailNote: {
      az: "Saçı ağırlaşdırmadan kökdən uca təravət və zərif həcm verən gündəlik və xüsusi fön.",
      ru: "Укладка с мягким объёмом у корней и подвижными прядями без утяжеления.",
      en: "Weightless volume and smooth movement finished for a fresh, polished look.",
      tr: "Saçı ağırlaştırmadan canlı hacim ve düzenli görünüm sağlayan fön.",
    },
    aftercareNote: {
      az: "Həcmi qorumaq üçün yatmazdan əvvəl saçları yumşaq saten rezinlə yüngül yığa bilərsiniz.",
      ru: "Чтобы сохранить объём, на ночь можно свободно собрать волосы мягкой резинкой.",
      en: "Gather hair loosely with a soft scrunchie at night to help preserve volume.",
      tr: "Hacmi korumak için gece saçlarınızı yumuşak bir toka ile gevşek toplayabilirsiniz.",
    },
    branches: ["Port Baku"],
    specialists: ["Aynur Abbasova"],
    price: 70,
    duration: 60,
    image: "https://salonziba.com/wp-content/uploads/2019/02/1-1.jpg",
  },
  {
    id: "evening-makeup",
    group: "makeup",
    name: {
      az: "Ziyafət & Gündüz Makiyajı",
      ru: "Вечерний и дневной макияж",
      en: "Evening & Radiant Makeup",
      tr: "Davet & Günlük Makyaj",
    },
    desc: {
      az: "Dəridə yüngül oturan, işıqlı və qalıcı makiyaj.",
      ru: "Стойкий, деликатный макияж с естественным свечением.",
      en: "Breathable, luminous makeup tailored for day or evening.",
      tr: "Kalıcı, zarif ve doğal ışıltılı makyaj.",
    },
    detailNote: {
      az: "Dəri tonuna uyğun hazırlanmış dəri hazırlığı, zərif göz vurğusu və uzunmüddətli qalıcılıq.",
      ru: "Подготовка кожи, гармоничные акценты и стойкость на протяжении всего события.",
      en: "Balanced skin prep, refined features, and lasting wear for photos and evening light.",
      tr: "Cilt hazırlığı, zarif vurgular ve davet boyunca kalıcı görünüm.",
    },
    aftercareNote: {
      az: "Gün sonunda makiyajı iki mərhələli yumşaq təmizləyici ilə təmizləyib nəmləndirici çəkin.",
      ru: "Вечером снимите макияж мягким очищающим средством и нанесите увлажняющий крем.",
      en: "Cleanse gently at the end of the day and replenish skin with a soothing moisturizer.",
      tr: "Gün sonunda makyajı nazik temizleyiciyle çıkarıp nemlendirici uygulayın.",
    },
    branches: ["Port Baku", "Nərimanov"],
    specialists: ["Nəzrin Vəliyeva", "Fatimə Bağırova"],
    price: 80,
    duration: 75,
    image:
      "https://avedainspiregreatness.com/wp-content/uploads/2025/04/makeup-artist-doing-professional-makeup-in-studio.jpg",
  },
  {
    id: "signature-waves",
    group: "makeup",
    name: {
      az: "Zərif Saç Düzümü & Dalğalar",
      ru: "Элегантная укладка и волны",
      en: "Signature Waves & Styling",
      tr: "Özel Saç Düzümü & Dalgalar",
    },
    desc: {
      az: "Tədbirlər və çəkilişlər üçün yumşaq dalğa və topuz.",
      ru: "Мягкие волны и аккуратные причёски для событий.",
      en: "Soft waves or refined updos for special occasions.",
      tr: "Özel günler için zarif dalga ve topuz.",
    },
    detailNote: {
      az: "Geyim tərzinə və tədbir atmosferinə uyğun seçilən zərif dalğalar və ya səliqəli topuz.",
      ru: "Элегантные волны или собранная укладка, подобранные под образ и формат вечера.",
      en: "Graceful waves or neat updo styling chosen to complement your outfit and occasion.",
      tr: "Kombininize ve etkinliğe uygun zarif dalgalar veya şık saç düzümü.",
    },
    aftercareNote: {
      az: "Saç düzümünü açarkən sancaqları yavaş-yavaş çıxarıb qidalandırıcı saç yağı tətbiq edin.",
      ru: "Снимайте шпильки аккуратно и нанесите немного масла для мягкости волос.",
      en: "Remove pins gently at the end of the night and smooth lengths with a drop of hair oil.",
      tr: "Tokaları nazikçe çıkarıp saç uçlarına yumuşatıcı bakım yağı uygulayın.",
    },
    branches: ["Nərimanov", "Gənclik"],
    specialists: ["Səma Əlizadə", "Cəmilə Cəfərova", "Fatimə Bağırova"],
    price: 55,
    duration: 60,
    image:
      "https://images.squarespace-cdn.com/content/v1/633c62a0f0e6e662d4794c5a/1726516725347-0PN92SZJ7D0SLZXNJW8J/90%27s+Blowout.jpg/",
  },
  {
    id: "brow-lamination",
    group: "brows",
    name: {
      az: "Qaş Laminasiyası & Korreksiya",
      ru: "Ламинирование и коррекция бровей",
      en: "Brow Lamination & Shaping",
      tr: "Kaş Laminasyon & Şekillendirme",
    },
    desc: {
      az: "Üz cizgilərinə uyğun forma, baxım və yumşaq rəng.",
      ru: "Аккуратная форма, уход и деликатный оттенок.",
      en: "Balanced shaping, conditioning care, and soft tint.",
      tr: "Dengeli form, bakım ve yumuşak renklendirme.",
    },
    detailNote: {
      az: "Qaş tüklərinə səliqəli istiqamət verən, qidalandıran və təbii simmetriya yaradan baxım.",
      ru: "Придание направления волоскам, уход и мягкая коррекция для гармонии черт.",
      en: "Grooms brows into a neat lift with nourishing care and soft, balanced definition.",
      tr: "Kaşlara düzgün yön veren, besleyen ve doğal simetri kazandıran bakım.",
    },
    aftercareNote: {
      az: "İlk 24 saat qaş nahiyəsini islatmayın və hər səhər təmiz fırça ilə yüngül darayın.",
      ru: "В первые 24 часа избегайте намокания и ежедневно расчёсывайте брови чистой щёточкой.",
      en: "Keep brows dry for 24 hours and brush gently into place each morning with a clean spoolie.",
      tr: "İlk 24 saat kaş bölgesini ıslatmayın ve her sabah temiz fırçayla nazikçe tarayın.",
    },
    branches: ["Port Baku", "Gənclik"],
    specialists: ["Fidan Mikayılova", "Günay Süleymanova"],
    price: 45,
    duration: 45,
    image:
      "https://www.lashbrowbeauty.com.au/wp-content/uploads/2024/09/beautician-doing-microblading-procedure-woman-beauty-salon-1-edited-scaled.jpg",
  },
  {
    id: "lash-lift",
    group: "brows",
    name: {
      az: "Kiprik Lift & Keratin",
      ru: "Лифтинг и кератин ресниц",
      en: "Lash Lift & Keratin",
      tr: "Kirpik Lifting & Keratin",
    },
    desc: {
      az: "Təbii kipriklərə zərif əyrilik və keratin qidalanması.",
      ru: "Естественный изгиб и кератиновый уход ресниц.",
      en: "Natural curl lift with nourishing keratin care.",
      tr: "Doğal kıvrım ve besleyici keratin bakımı.",
    },
    detailNote: {
      az: "Kiprikləri qıvırmadan və ağırlaşdırmadan açıq, dincəlmiş baxış yaradan keratin seansı.",
      ru: "Деликатный изгиб натуральных ресниц и питание кератином для открытого взгляда.",
      en: "Lifts natural lashes from the root with keratin nourishment for a rested, open gaze.",
      tr: "Doğal kirpiklere nazik kıvrım ve keratin bakımı kazandıran seans.",
    },
    aftercareNote: {
      az: "İlk 24 saat su, buxar və yağlı göz makiyajı təmizləyicilərindən çəkinin.",
      ru: "В первые сутки избегайте воды, пара и масляных средств для снятия макияжа.",
      en: "Avoid water, steam, and oil-based eye removers for the first 24 hours.",
      tr: "İlk 24 saat su, buhar ve yağlı göz temizleyicilerinden uzak durun.",
    },
    branches: ["Nərimanov"],
    specialists: ["Nilufər Zeynalova"],
    price: 50,
    duration: 60,
    image:
      "https://www.thelashlounge.com/wp-content/uploads/2023/06/lash-and-brow-close-up.png",
  },
  {
    id: "lash-extensions",
    group: "brows",
    name: {
      az: "Zərif Kiprik Qaynağı",
      ru: "Деликатное наращивание ресниц",
      en: "Delicate Lash Extensions",
      tr: "Zarif İpek Kirpik",
    },
    desc: {
      az: "Göz formasına uyğun seçilən yüngül və təbii həcm.",
      ru: "Лёгкий объём, подобранный по форме глаз.",
      en: "Feather-light custom volume tailored to your eyes.",
      tr: "Göz yapısına uygun hafif ve dengeli hacim.",
    },
    detailNote: {
      az: "Təbii kiprikləri yormayan incə liflərlə hazırlanmış zərif, səliqəli və rahat qaynaq.",
      ru: "Аккуратное наращивание тонкими волокнами без утяжеления для комфортной носки.",
      en: "Fine, lightweight fibers placed with care for comfortable all-day wear and soft definition.",
      tr: "Gözü yormayan ince liflerle hazırlanan konforlu ve zarif uygulama.",
    },
    aftercareNote: {
      az: "Göz ətrafında yağlı kremlərdən istifadə etməyin və kiprikləri ehtiyatla darayın.",
      ru: "Избегайте жирных кремов вокруг глаз и аккуратно расчёсывайте ресницы.",
      en: "Keep rich oil creams away from the lash line and brush lashes gently when dry.",
      tr: "Kirpik çevresinde yağlı kremlerden kaçının ve kuru halde nazikçe tarayın.",
    },
    branches: ["Port Baku", "Nərimanov", "Gənclik"],
    specialists: ["Fidan Mikayılova", "Nilufər Zeynalova", "Günay Süleymanova"],
    price: 75,
    duration: 120,
    image:
      "https://www.exquisitebrows.com.au/wp-content/uploads/al_opt_content/IMAGE/www.exquisitebrows.com.au/wp-content/uploads/2023/10/3.jpeg.bv.webp",
  },
  {
    id: "aroma-massage",
    group: "massage",
    name: {
      az: "Aromaterapiya Bədən Masajı",
      ru: "Ароматерапевтический массаж",
      en: "Aromatherapy Body Massage",
      tr: "Aromaterapi Vücut Masajı",
    },
    desc: {
      az: "İsti aromatik yağlarla sakit və bərpaedici bədən masajı.",
      ru: "Расслабляющий массаж тела с тёплыми эфирными маслами.",
      en: "Calming full-body massage with warm aromatic oils.",
      tr: "Ilık aromatik yağlarla rahatlatıcı vücut masajı.",
    },
    detailNote: {
      az: "Sakit ritmli hərəkətlər və təbii yağlarla əzələ gərginliyini yumşaldan rahatladıcı seans.",
      ru: "Плавные техники и ароматные масла для глубокого расслабления и спокойного ритма.",
      en: "Steady, unhurried strokes with aromatic oils to soften tension and quiet the mind.",
      tr: "Sakin ritim ve doğal yağlarla gerginliği azaltan rahatlatıcı seans.",
    },
    aftercareNote: {
      az: "Seansdan sonra bir qədər dincəlin, isti su için və tələsmədən gündəlik ritmə qayıdın.",
      ru: "После сеанса выпейте тёплой воды и избегайте резких физических нагрузок.",
      en: "Sip warm water afterward and ease back into your day without rushed exertion.",
      tr: "Seans sonrası ılık su için ve gününüze acele etmeden, sakin tempoda devam edin.",
    },
    branches: ["Port Baku", "Nərimanov"],
    specialists: ["Elvin Həsənov", "Fərid Əliyev"],
    price: 85,
    duration: 60,
    image:
      "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "back-neck-massage",
    group: "massage",
    name: {
      az: "Kürək & Boyun Masajı",
      ru: "Массаж спины и шеи",
      en: "Back & Neck Massage",
      tr: "Sırt & Boyun Masajı",
    },
    desc: {
      az: "Boyun, çiyin və kürək gərginliyinə fokuslu rahatladıcı masaj.",
      ru: "Снятие напряжения в области шеи, плеч и спины.",
      en: "Targeted tension relief for neck, shoulders, and back.",
      tr: "Boyun, omuz ve sırt gerginliğine odaklanmış masaj.",
    },
    detailNote: {
      az: "Uzun müddət masa arxasında işləməkdən yaranan sıxılmanı yüngülləşdirən dəqiq seans.",
      ru: "Фокусированная проработка спины и воротниковой зоны для снятия скованности.",
      en: "Focused work on upper back and neck stiffness to restore comfortable posture and ease.",
      tr: "Boyun ve sırt bölgesindeki tutulmayı hafifleten hedef odaklı seans.",
    },
    aftercareNote: {
      az: "Çiyin və boyun nahiyəsini soyuq hava axınından qoruyun və gün ərzində yüngül esnəmə edin.",
      ru: "Берегите шею и плечи от сквозняков и делайте лёгкую разминку в течение дня.",
      en: "Keep neck and shoulders warm away from drafts and take brief stretch breaks.",
      tr: "Boyun ve omuz bölgesini cereyandan koruyun ve gün içinde kısa esneme hareketleri yapın.",
    },
    branches: ["Gənclik"],
    specialists: ["İlkin Qarayev"],
    price: 55,
    duration: 45,
    image:
      "https://www.aquasana.co.uk/treatments/massage-treatments/swedish-body-massage-55/_jcr_content/root/hero.coreimg.jpeg/1786526849159/full-body-massage.jpeg",
  },
  {
    id: "lymph-massage",
    group: "massage",
    name: {
      az: "Limfa Drenaj Masajı",
      ru: "Лимфодренажный массаж",
      en: "Lymphatic Drainage Massage",
      tr: "Lenf Drenaj Masajı",
    },
    desc: {
      az: "Bədəndə yüngüllük və təravət hissi yaradan ritmik masaj.",
      ru: "Мягкий ритмичный массаж для лёгкости и обновления.",
      en: "Gentle rhythmic massage for a lighter, refreshed feel.",
      tr: "Bedende hafiflik ve yenilenme sağlayan ritmik masaj.",
    },
    detailNote: {
      az: "Ağırlaşma hissini azaldan, axıcı və yumşaq ritmlə aparılan drenaj baxımı.",
      ru: "Деликатный лимфодренажный сеанс в спокойном темпе для ощущения лёгкости.",
      en: "Smooth, rhythmic drainage movements supporting lightness and circulation comfort.",
      tr: "Akıcı ve nazik hareketlerle uygulanan, hafiflik hissi veren drenaj masajı.",
    },
    aftercareNote: {
      az: "Seansdan sonra bol su için və duzlu qidalardan mümkün qədər uzaq durun.",
      ru: "Пейте больше чистой воды после сеанса и ограничьте избыток соли в рационе.",
      en: "Drink plenty of water after your session and keep sodium intake moderate.",
      tr: "Seans sonrasında bol su için ve aşırı tuz tüketiminden kaçının.",
    },
    branches: ["Port Baku"],
    specialists: ["Elvin Həsənov"],
    price: 95,
    duration: 75,
    image:
      "https://caudalie-europe.imgix.net/media/catalog/product/b/o/body_treatments_-_vinothe_rapist-1.jpg?auto=format,compress&cs=srgb&fm=auto&w=1200",
  },
  {
    id: "laser-full-body",
    group: "laser",
    name: {
      az: "Lazer Epilyasiya — Tam Bədən",
      ru: "Лазерная эпиляция — всё тело",
      en: "Laser Hair Removal — Full Body",
      tr: "Lazer Epilasyon — Tüm Vücut",
    },
    desc: {
      az: "Soyutma sistemi ilə komfortlu və planlı tam bədən seansı.",
      ru: "Комфортный сеанс для всего тела с охлаждением.",
      en: "Smooth full-body session with integrated cooling.",
      tr: "Soğutma destekli konforlu tüm vücut seansı.",
    },
    detailNote: {
      az: "Dəri tipinə uyğun parametrlərlə və soyutma dəstəyi ilə səliqəli, planlı seans.",
      ru: "Подбор параметров под тип кожи и система охлаждения для комфортной процедуры.",
      en: "Calibrated settings and cooling comfort tailored to your skin type across full-body zones.",
      tr: "Cilt tipine uygun ayarlar ve soğutma konforuyla planlı tüm vücut uygulaması.",
    },
    aftercareNote: {
      az: "İlk 48 saat isti duş, sauna və günəş vannasından çəkinin; mütəxəssisin tövsiyə etdiyi kremi sürün.",
      ru: "В первые 48 часов избегайте горячей воды, сауны и загара, наносите успокаивающий крем.",
      en: "Avoid hot showers, saunas, and sun exposure for 48 hours and apply soothing care as advised.",
      tr: "İlk 48 saat sıcak duş, sauna ve güneşten kaçının; önerilen yatıştırıcı kremi kullanın.",
    },
    branches: ["Port Baku"],
    specialists: ["Aytən Əliyeva"],
    price: 140,
    duration: 75,
    image:
      "https://www.datocms-assets.com/142027/1726533909-laser-treatment.jpg?auto=format,compress&w=1920",
  },
  {
    id: "laser-legs-arms",
    group: "laser",
    name: {
      az: "Lazer Epilyasiya — Ayaq & Qol",
      ru: "Лазерная эпиляция — ноги и руки",
      en: "Laser Hair Removal — Legs & Arms",
      tr: "Lazer Epilasyon — Bacak & Kol",
    },
    desc: {
      az: "Ayaq və qol nahiyələri üzrə səliqəli və rahat seans.",
      ru: "Комфортный сеанс для кожи рук и ног.",
      en: "Focused, comfortable session for arms and legs.",
      tr: "Kol ve bacak bölgeleri için özenli seans.",
    },
    detailNote: {
      az: "Qol və ayaq zonalarında hamarlıq və komfort üçün diqqətli tətbiq olunan seans.",
      ru: "Аккуратная обработка зон рук и ног с заботой о комфорте кожи.",
      en: "Attentive session covering legs and arms with smooth comfort and care.",
      tr: "Kol ve bacak bölgelerinde konforlu ve özenli lazer uygulaması.",
    },
    aftercareNote: {
      az: "Seansdan sonra 2 gün ərzində sərt skrab istifadə etməyin və açıq zonalara SPF tətbiq edin.",
      ru: "Не используйте жёсткие скрабы 2 дня и защищайте открытые участки кожи от солнца.",
      en: "Avoid abrasive scrubs for 2 days and apply SPF on exposed areas outdoors.",
      tr: "2 gün sert peeling kullanmayın ve güneşe çıkan bölgelere SPF sürün.",
    },
    branches: ["Nərimanov"],
    specialists: ["Nərminə Məmmədova"],
    price: 85,
    duration: 45,
    image: "https://dentistry.co.uk/app/uploads/2025/10/laser.jpg",
  },
  {
    id: "cosmo-glow-peel",
    group: "laser",
    name: {
      az: "Kosmetoloji Parıltı Pilinqi",
      ru: "Косметологический пилинг сияния",
      en: "Cosmetology Glow Peel",
      tr: "Kozmetoloji Işıltı Peeling",
    },
    desc: {
      az: "Dəri tonunu bərabərləşdirən və təravət verən baxım.",
      ru: "Выравнивание тона и обновление текстуры кожи.",
      en: "Smooths texture and brightens skin tone.",
      tr: "Cilt tonunu eşitleyen ve canlılık veren bakım.",
    },
    detailNote: {
      az: "Dərinin səthini zərif yeniləyən, daha hamar tekstura və təmiz parıltı verən baxım.",
      ru: "Мягкое обновление кожи для ровного тона, гладкости и свежего сияния.",
      en: "Refines surface texture and brightens tone for a clearer, fresher complexion.",
      tr: "Cilt dokusunu pürüzsüzleştiren ve aydınlık görünüm kazandıran bakım.",
    },
    aftercareNote: {
      az: "Günəşdən qoruyucu kremi mütləq istifadə edin və dəriyə sakitləşdirici nəmləndirici çəkin.",
      ru: "Обязательно используйте солнцезащитный крем и увлажняйте кожу мягким средством.",
      en: "Use daily broad-spectrum SPF and keep skin comfortably hydrated with gentle care.",
      tr: "Gündüzleri düzenli güneş koruyucu sürün ve cildi nazik nemlendiriciyle destekleyin.",
    },
    branches: ["Gənclik"],
    specialists: ["Lalə Səfərova"],
    price: 105,
    duration: 60,
    image: "https://healthbayclinic.com/wp-content/uploads/2026/06/9-2.jpg",
  },
  {
    id: "ear-piercing",
    group: "ink",
    name: {
      az: "Steril Qulaq Pirsinqi",
      ru: "Стерильный пирсинг ушей",
      en: "Sterile Ear Piercing",
      tr: "Steril Kulak Piercing",
    },
    desc: {
      az: "Tam steril mühitdə dəqiq yerləşdirmə və baxım qeydi.",
      ru: "Аккуратный прокол в стерильных условиях и уход.",
      en: "Sterile placement with clear aftercare guidance.",
      tr: "Steril ortamda özenli uygulama ve bakım rehberi.",
    },
    detailNote: {
      az: "Simmetriya yoxlanışı, steril alətlər və sağalma dövrü üçün aydın addım-addım qulluq qaydaları.",
      ru: "Проверка симметрии, стерильность и понятные рекомендации по уходу до заживления.",
      en: "Careful placement check, sterile technique, and straightforward aftercare steps.",
      tr: "Özenli hizalama, steril uygulama ve iyileşme süreci için net bakım adımları.",
    },
    aftercareNote: {
      az: "Sağalma müddətində pirsinqə təmiz əllə toxunun və mütəxəssisin göstərdiyi məhlulla təmizləyin.",
      ru: "Прикасайтесь только чистыми руками и обрабатывайте место прокола по рекомендации.",
      en: "Touch only with clean hands and follow your specialist's cleansing routine consistently.",
      tr: "Yalnız temiz ellerle dokunun ve uzmanın önerdiği bakım adımlarını düzenli uygulayın.",
    },
    branches: ["Port Baku", "Gənclik"],
    specialists: ["Tural Məlikov", "Rəşad Sadıqov"],
    price: 40,
    duration: 30,
    image:
      "https://cdn.eversite.com/media/9cda7a81db1111585144938b473c5082354b13a9/68580/lily-tattoo-gold-earring-jewelry.webp",
  },
  {
    id: "mini-tattoo",
    group: "ink",
    name: {
      az: "Fine-Line Mini Tatu",
      ru: "Мини-тату fine-line",
      en: "Fine-Line Mini Tattoo",
      tr: "Fine-Line Mini Dövme",
    },
    desc: {
      az: "İncə xətli fərdi eskiz və steril şəraitdə sakit tətbiq.",
      ru: "Тонкая линия по индивидуальному эскизу в стерильном кабинете.",
      en: "Delicate custom fine-line design in sterile care.",
      tr: "İnce çizgili özel tasarım ve steril uygulama.",
    },
    detailNote: {
      az: "Ölçüsünə və yerləşməsinə görə dəqiq uyğunlaşdırılan incə xətli fərdi eskiz seansı.",
      ru: "Индивидуальный эскиз с точной проработкой тонких линий и комфортным темпом.",
      en: "Custom fine-line sketch sized and placed thoughtfully with steady, sterile precision.",
      tr: "Bölgeye uygun boyutlandırılan, ince çizgili özel tasarım ve özenli uygulama.",
    },
    aftercareNote: {
      az: "İlk günlərdə birbaşa günəşdən, hovuzdan və qabıqlanmanı qoparmaqdan çəkinin.",
      ru: "Избегайте прямого солнца и бассейна, не сдирайте образующуюся корочку.",
      en: "Keep away from direct sun and pools early on, and let natural flaking settle on its own.",
      tr: "İlk günlerde doğrudan güneşten ve havuzdan kaçının; kabuklanmaya müdahale etmeyin.",
    },
    branches: ["Port Baku", "Gənclik"],
    specialists: ["Rəşad Sadıqov", "Tural Məlikov"],
    price: 90,
    duration: 60,
    image: "https://cdntattoofilter.com/tattoo/431676/l.jpg",
  },
];

const UI: Record<
  Lang,
  {
    nav: {
      home: string;
      salons: string;
      services: string;
      specialists: string;
      vipGiftCard: string;
      guide: string;
      contact: string;
    };
    account: string;
    coverTitle: string;
    coverSub: string;
    coverRibbon: string;
    openBook: string;
    closeBook: string;
    pageWord: string;
    dragCoverNote: string;
    dragNote: string;
    lastPageCloseNote: string;
    favorites: string;
    book: string;
    min: string;
    currency: string;
    emptyFav: string;
    footer: string;
    atelierTag: string;
    durationLabel: string;
    branchesLabel: string;
    specialistsLabel: string;
    priceLabel: string;
    aftercareLabel: string;
    saveToFav: string;
    removeFromFav: string;
    feedbackBtnLabel: string;
    feedbackTitle: string;
    feedbackDesc: string;
    namePlaceholder: string;
    branchLabel: string;
    ratingLabel: string;
    messagePlaceholder: string;
    sendBtn: string;
    sentMessage: string;
    ariaLang: string;
    ariaMenu: string;
    ariaClose: string;
  }
> = {
  az: {
    nav: {
      home: "Ana Səhifə",
      salons: "Salonlar",
      services: "Xidmətlər",
      specialists: "Mütəxəssislər",
      vipGiftCard: "VIP & Hədiyyə Kartı",
      guide: "Bələdçi",
      contact: "Əlaqələr",
    },
    account: "Hesabım",
    coverTitle: "Rosēa Xidmət Kataloqu",
    coverSub: "Atelye nəşri",
    coverRibbon: "✦  ROSĒA ATELIER · ULDUZLU BƏZƏKLİ NƏŞR  ✦",
    openBook: "Kataloqu Aç",
    closeBook: "Kitabı Bağla",
    pageWord: "Vərəq",
    dragCoverNote: "Qapağı siçanla basıb sola çəkin və ya basın",
    dragNote: "Vərəqi siçanla basıb sola/sağa çəkərək çevirin",
    lastPageCloseNote: "Son vərəqdir — kitabı bağlamaq üçün sağ vərəqi sola çəkin",
    favorites: "Sevimlilərim",
    book: "Rezerv Et",
    min: "dəq",
    currency: "AZN",
    emptyFav: "Sevimli xidmət hələ seçilməyib.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    atelierTag: "ROSĒA ATELYE · PORT BAKU · NƏRİMANOV · GƏNCLİK",
    durationLabel: "Müddət",
    branchesLabel: "Filiallar",
    specialistsLabel: "Mütəxəssislər",
    priceLabel: "Qiymət",
    aftercareLabel: "Seansdan sonra qulluq",
    saveToFav: "Sevimlilərə əlavə et",
    removeFromFav: "Sevimlilərdən çıxar",
    feedbackBtnLabel: "+ Rəy",
    feedbackTitle: "Salamlar & Rəyiniz",
    feedbackDesc: "Kataloq və xidmətlərimiz haqqında qısa fikrinizi paylaşın.",
    namePlaceholder: "Adınız və Soyadınız",
    branchLabel: "Filial seçin",
    ratingLabel: "Qiymət",
    messagePlaceholder: "Rəyinizi yazın...",
    sendBtn: "Göndər",
    sentMessage: "Təşəkkür edirik! Rəyiniz qeydə alındı.",
    ariaLang: "Dil seçimi",
    ariaMenu: "Menyu",
    ariaClose: "Bağla",
  },
  ru: {
    nav: {
      home: "Главная",
      salons: "Салоны",
      services: "Услуги",
      specialists: "Специалисты",
      vipGiftCard: "VIP и подарочная карта",
      guide: "Гид",
      contact: "Контакты",
    },
    account: "Мой аккаунт",
    coverTitle: "Каталог услуг Rosēa",
    coverSub: "Издание ателье",
    coverRibbon: "✦  ROSĒA ATELIER · ЗВЁЗДНОЕ ИЗДАНИЕ  ✦",
    openBook: "Открыть каталог",
    closeBook: "Закрыть книгу",
    pageWord: "Лист",
    dragCoverNote: "Потяните обложку влево мышью или нажмите",
    dragNote: "Потяните лист мышью влево/вправо",
    lastPageCloseNote: "Последний лист — потяните правый лист влево, чтобы закрыть",
    favorites: "Избранное",
    book: "Записаться",
    min: "мин",
    currency: "AZN",
    emptyFav: "В избранном пока нет услуг.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    atelierTag: "ROSĒA ATELYE · PORT BAKU · НАРИМАНОВ · ГЯНДЖЛИК",
    durationLabel: "Длительность",
    branchesLabel: "Филиалы",
    specialistsLabel: "Специалисты",
    priceLabel: "Стоимость",
    aftercareLabel: "Уход после сеанса",
    saveToFav: "В избранное",
    removeFromFav: "Убрать из избранного",
    feedbackBtnLabel: "+ Отзыв",
    feedbackTitle: "Ваш Отзыв",
    feedbackDesc: "Оставьте короткий отзыв о каталоге и филиалах.",
    namePlaceholder: "Ваше имя и фамилия",
    branchLabel: "Выберите филиал",
    ratingLabel: "Оценка",
    messagePlaceholder: "Напишите ваш отзыв...",
    sendBtn: "Отправить",
    sentMessage: "Спасибо! Ваш отзыв сохранён.",
    ariaLang: "Выбор языка",
    ariaMenu: "Меню",
    ariaClose: "Закрыть",
  },
  en: {
    nav: {
      home: "Home",
      salons: "Salons",
      services: "Services",
      specialists: "Specialists",
      vipGiftCard: "VIP & Gift Card",
      guide: "Guide",
      contact: "Contact",
    },
    account: "My Account",
    coverTitle: "Rosēa Service Catalog",
    coverSub: "Atelier Edition",
    coverRibbon: "✦  ROSĒA ATELIER · STARLIGHT EDITION  ✦",
    openBook: "Open Catalog",
    closeBook: "Close Book",
    pageWord: "Sheet",
    dragCoverNote: "Drag cover left with mouse or click to open",
    dragNote: "Press and drag sheet left/right with mouse",
    lastPageCloseNote: "Final sheet — drag right sheet left to close the book",
    favorites: "Favorites",
    book: "Book Now",
    min: "min",
    currency: "AZN",
    emptyFav: "No favorite services saved yet.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    atelierTag: "ROSĒA ATELYE · PORT BAKU · NARIMANOV · GANJLIK",
    durationLabel: "Duration",
    branchesLabel: "Branches",
    specialistsLabel: "Specialists",
    priceLabel: "Price",
    aftercareLabel: "Post-session care",
    saveToFav: "Add to favorites",
    removeFromFav: "Remove favorite",
    feedbackBtnLabel: "+ Review",
    feedbackTitle: "Greetings & Feedback",
    feedbackDesc: "Share a brief note about our catalog or branches.",
    namePlaceholder: "Your Full Name",
    branchLabel: "Select branch",
    ratingLabel: "Rating",
    messagePlaceholder: "Write your feedback...",
    sendBtn: "Send",
    sentMessage: "Thank you! Your feedback has been recorded.",
    ariaLang: "Language selector",
    ariaMenu: "Menu",
    ariaClose: "Close",
  },
  tr: {
    nav: {
      home: "Ana Sayfa",
      salons: "Salonlar",
      services: "Hizmetler",
      specialists: "Uzmanlar",
      vipGiftCard: "VIP & Hediye Kartı",
      guide: "Rehber",
      contact: "İletişim",
    },
    account: "Hesabım",
    coverTitle: "Rosēa Hizmet Kataloğu",
    coverSub: "Atölye Baskısı",
    coverRibbon: "✦  ROSĒA ATELIER · YILDIZLI BASKI  ✦",
    openBook: "Kataloğu Aç",
    closeBook: "Kitabı Kapat",
    pageWord: "Yaprak",
    dragCoverNote: "Kapağı fareyle sola çekin veya tıklayın",
    dragNote: "Yaprağı fareyle basılı tutup sola/sağa çekin",
    lastPageCloseNote: "Son yaprak — kitabı kapatmak için sağ yaprağı sola çekin",
    favorites: "Favorilerim",
    book: "Rezervasyon Yap",
    min: "dk",
    currency: "AZN",
    emptyFav: "Henüz favori hizmet eklenmedi.",
    footer: "© 2026 Rosēa Beauty & Wellness Atelier",
    atelierTag: "ROSĒA ATELYE · PORT BAKU · NERİMANOV · GENÇLİK",
    durationLabel: "Süre",
    branchesLabel: "Şubeler",
    specialistsLabel: "Uzmanlar",
    priceLabel: "Ücret",
    aftercareLabel: "Seans sonrası bakım",
    saveToFav: "Favorilere ekle",
    removeFromFav: "Favoriden çıkar",
    feedbackBtnLabel: "+ Yorum",
    feedbackTitle: "Selamlar & Yorumunuz",
    feedbackDesc: "Katalog ve şubelerimiz hakkında kısa görüşünüzü paylaşın.",
    namePlaceholder: "Adınız ve Soyadınız",
    branchLabel: "Şube seçin",
    ratingLabel: "Puan",
    messagePlaceholder: "Yorumunuzu yazın...",
    sendBtn: "Gönder",
    sentMessage: "Teşekkür ederiz! Yorumunuz kaydedildi.",
    ariaLang: "Dil seçimi",
    ariaMenu: "Menü",
    ariaClose: "Kapat",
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
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M18 1C20.2 11.4 24.6 15.8 35 18C24.6 20.2 20.2 24.6 18 35C15.8 24.6 11.4 20.2 1 18C11.4 15.8 15.8 11.4 18 1Z"
        fill={fillColor}
      />
      <circle cx="18" cy="18" r="2.2" fill={accentColor} />
    </svg>
  );
}

function OrnateStarRibbon({ flip = false }: { flip?: boolean }) {
  return (
    <div
      className={`ornate-star-ribbon ${flip ? "is-flipped" : ""}`}
      aria-hidden="true"
    >
      <span className="ribbon-star">✧</span>
      <span className="ribbon-rule" />
      <svg
        width="84"
        height="18"
        viewBox="0 0 84 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 9C16 9 22 3 42 9C62 15 68 9 80 9"
          stroke="#967237"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M42 2L44.2 6.8L49 9L44.2 11.2L42 16L39.8 11.2L35 9L39.8 6.8L42 2Z"
          fill="#183a32"
        />
        <path
          d="M20 4.5L21.2 7.3L24 8.5L21.2 9.7L20 12.5L18.8 9.7L16 8.5L18.8 7.3L20 4.5Z"
          fill="#b38a46"
        />
        <path
          d="M64 5.5L65.2 8.3L68 9.5L65.2 10.7L64 13.5L62.8 10.7L60 9.5L62.8 8.3L64 5.5Z"
          fill="#b38a46"
        />
      </svg>
      <span className="ribbon-rule" />
      <span className="ribbon-star">✧</span>
    </div>
  );
}

function CornerStarCluster({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) {
  return (
    <div className={`corner-star-cluster ${pos}`} aria-hidden="true">
      <svg
        width="38"
        height="38"
        viewBox="0 0 38 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 28V12C4 7.58172 7.58172 4 12 4H28"
          stroke="#967237"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M9 26V14C9 11.2386 11.2386 9 14 9H26"
          stroke="#b38a46"
          strokeWidth="1"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />
        <path
          d="M11 5L12.5 9.5L17 11L12.5 12.5L11 17L9.5 12.5L5 11L9.5 9.5L11 5Z"
          fill="#183a32"
        />
        <circle cx="23" cy="6.5" r="1.4" fill="#967237" />
        <circle cx="6.5" cy="23" r="1.4" fill="#967237" />
      </svg>
    </div>
  );
}

export default function ServicesPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [coverOpenProgress, setCoverOpenProgress] = useState(0);
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [pulsedKey, setPulsedKey] = useState<string | null>(null);

  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [widgetPos, setWidgetPos] = useState<WidgetPos | null>(null);
  const [isWidgetDragging, setIsWidgetDragging] = useState(false);
  const [clientName, setClientName] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("port-baku");
  const [rating, setRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  const coverStartXRef = useRef<number | null>(null);
  const coverDragRef = useRef<number>(0);

  const [dragSide, setDragSide] = useState<"right" | "left" | null>(null);
  const [dragProgress, setDragProgress] = useState(0);
  const [isSettling, setIsSettling] = useState(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragProgressRef = useRef<number>(0);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const langBoxRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLButtonElement>(null);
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
      const savedLang = localStorage.getItem("rosea_lang") as Lang | null;
      if (savedLang && UI[savedLang]) {
        setLang(savedLang);
      }
    } catch {
      // ignore
    }

    try {
      const savedFavs = localStorage.getItem(FAVORITE_SERVICES_STORAGE_KEY);
      if (savedFavs !== null) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) {
          setFavorites(
            parsed.filter((item): item is string => typeof item === "string")
          );
        }
      }
    } catch {
      // ignore
    } finally {
      setFavoritesLoaded(true);
    }

    try {
      const savedPos = localStorage.getItem("rosea_feedback_pos");
      if (savedPos) {
        const parsed = JSON.parse(savedPos) as WidgetPos;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          setWidgetPos(parsed);
        }
      } else {
        const w = typeof window !== "undefined" ? window.innerWidth : 1280;
        const h = typeof window !== "undefined" ? window.innerHeight : 800;
        setWidgetPos({
          x: Math.max(16, w - 108),
          y: Math.min(Math.max(110, Math.round(h * 0.44)), h - 84),
        });
      }
    } catch {
      // ignore
    }

    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!favoritesLoaded) return;
    try {
      localStorage.setItem(
        FAVORITE_SERVICES_STORAGE_KEY,
        JSON.stringify(favorites)
      );
    } catch {
      // ignore
    }
  }, [favorites, favoritesLoaded]);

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
      if (langBoxRef.current && !langBoxRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const persistServiceForBooking = (srv: ServiceItem) => {
    const payload: PreselectedServicePayload = {
      id: srv.id,
      group: srv.group,
      name: srv.name,
      price: srv.price,
      duration: srv.duration,
      branches: srv.branches,
      specialists: srv.specialists,
      image: srv.image,
      lockedFromCatalog: true,
      selectedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(
        PRESELECTED_SERVICE_STORAGE_KEY,
        JSON.stringify(payload)
      );
      localStorage.setItem(SELECTED_SERVICE_ID_STORAGE_KEY, srv.id);
    } catch {
      // ignore storage errors
    }
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (dragSide || coverStartXRef.current !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      rx: Number((-ny * 2.2).toFixed(2)),
      ry: Number((nx * 3.0).toFixed(2)),
    });
  };

  const handleStageMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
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
        localStorage.setItem("rosea_feedback_pos", JSON.stringify(widgetPos));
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
    setSubmittedNote(true);
    setClientName("");
    setFeedbackText("");
  };

  const triggerPulse = (key: string) => {
    setPulsedKey(key);
    setTimeout(() => {
      setPulsedKey((prev) => (prev === key ? null : prev));
    }, 420);
  };

  const changeLang = (newLang: Lang) => {
    setLang(newLang);
    setLangOpen(false);
    try {
      localStorage.setItem("rosea_lang", newLang);
    } catch {
      // ignore
    }
  };

  const activeList = showFavOnly
    ? SERVICES.filter((s) => favorites.includes(s.id))
    : SERVICES;

  const safeIndex =
    activeList.length === 0 ? 0 : Math.min(sheetIndex, activeList.length - 1);

  const openCoverSmoothly = () => {
    setSheetIndex(0);
    setCoverOpenProgress(1);
    setTimeout(() => {
      setIsBookOpen(true);
    }, 560);
  };

  const closeCoverSmoothly = () => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    setIsSettling(false);
    setDragSide(null);
    setDragProgress(0);
    setIsBookOpen(false);
    setShowFavOnly(false);
    setSheetIndex(0);
    setTimeout(() => {
      setCoverOpenProgress(0);
    }, 30);
  };

  const handleCoverPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, a")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    coverStartXRef.current = e.clientX;
    coverDragRef.current = 0;
  };

  const handleCoverPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (coverStartXRef.current === null) return;
    const dx = e.clientX - coverStartXRef.current;
    if (dx < 0) {
      const p = Math.min(1, Math.abs(dx) / 210);
      coverDragRef.current = p;
      setCoverOpenProgress(p);
    } else {
      coverDragRef.current = 0;
      setCoverOpenProgress(0);
    }
  };

  const handleCoverPointerUp = () => {
    if (coverStartXRef.current === null) return;
    const p = coverDragRef.current;
    coverStartXRef.current = null;
    coverDragRef.current = 0;

    if (p >= 0.25) {
      openCoverSmoothly();
    } else {
      setCoverOpenProgress(0);
    }
  };

  const handlePagePointerDown = (
    e: React.PointerEvent<HTMLElement>,
    side: "left" | "right"
  ) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, a")) return;
    if (!isBookOpen || isSettling || activeList.length === 0) return;
    if (side === "left" && safeIndex <= 0) return;

    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartXRef.current = e.clientX;
    setDragSide(side);
    setDragProgress(0);
    dragProgressRef.current = 0;
  };

  const handlePagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || !dragSide || isSettling) return;
    const dx = e.clientX - dragStartXRef.current;
    const valid =
      (dragSide === "right" && dx < 0) || (dragSide === "left" && dx > 0);

    if (valid) {
      const p = Math.min(1, Math.max(0, Math.abs(dx) / 260));
      dragProgressRef.current = p;
      setDragProgress(p);
    } else {
      dragProgressRef.current = 0;
      setDragProgress(0);
    }
  };

  const handlePagePointerUp = () => {
    if (dragStartXRef.current === null || !dragSide) return;
    const p = dragProgressRef.current;
    const side = dragSide;
    dragStartXRef.current = null;
    setIsSettling(true);

    if (p >= 0.35) {
      setDragProgress(1);
      settleTimerRef.current = setTimeout(() => {
        if (side === "right") {
          if (safeIndex < activeList.length - 1) {
            setSheetIndex((prev) => prev + 1);
          } else {
            closeCoverSmoothly();
            return;
          }
        } else if (side === "left" && safeIndex > 0) {
          setSheetIndex((prev) => prev - 1);
        }

        setDragSide(null);
        setDragProgress(0);
        dragProgressRef.current = 0;
        setIsSettling(false);
      }, 460);
    } else {
      setDragProgress(0);
      settleTimerRef.current = setTimeout(() => {
        setDragSide(null);
        dragProgressRef.current = 0;
        setIsSettling(false);
      }, 460);
    }
  };

  const jumpToGroup = (groupId: GroupKey) => {
    if (isSettling) return;
    const idx = SERVICES.findIndex((s) => s.group === groupId);
    if (idx === -1) return;
    setShowFavOnly(false);
    if (!isBookOpen) {
      setSheetIndex(idx);
      setCoverOpenProgress(1);
      setTimeout(() => setIsBookOpen(true), 460);
      return;
    }
    setSheetIndex(idx);
  };

  const toggleFav = (id: string) => {
    triggerPulse(`fav-${id}`);
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const t = UI[lang];
  const currentService = activeList[safeIndex] || SERVICES[0];
  const currentGroup =
    GROUPS.find((g) => g.id === currentService.group) || GROUPS[0];
  const chosenFeedbackBranch =
    BRANCH_OPTIONS.find((b) => b.id === selectedBranchId) || BRANCH_OPTIONS[0];

  const formatBranches = (branches: BranchName[]) =>
    branches.map((b) => BRANCH_LABELS[b][lang]).join(" · ");

  const formatBranchesComma = (branches: BranchName[]) =>
    branches.map((b) => BRANCH_LABELS[b][lang]).join(", ");

  const isLastSheet = safeIndex >= activeList.length - 1;
  const nextService = !isLastSheet ? activeList[safeIndex + 1] : null;
  const nextGroup = nextService
    ? GROUPS.find((g) => g.id === nextService.group) || GROUPS[0]
    : null;

  const prevService = safeIndex > 0 ? activeList[safeIndex - 1] : null;
  const prevGroup = prevService
    ? GROUPS.find((g) => g.id === prevService.group) || GROUPS[0]
    : null;

  const baseLeftService =
    dragSide === "left" && prevService ? prevService : currentService;
  const baseLeftGroup =
    dragSide === "left" && prevGroup ? prevGroup : currentGroup;

  const baseRightService =
    dragSide === "right" && nextService ? nextService : currentService;
  const baseRightGroup =
    dragSide === "right" && nextGroup ? nextGroup : currentGroup;

  const formatNum = (n: number, total: number) => {
    const pad = total >= 100 ? 3 : 2;
    return `${String(n).padStart(pad, "0")} / ${String(total).padStart(
      pad,
      "0"
    )}`;
  };

  const navItems = [
    { href: "/", label: t.nav.home, tone: "nav-g-champagne", active: false },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-warm", active: false },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: true },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: false },
    { href: "/vip-cards", label: t.nav.vipGiftCard, tone: "nav-g-warm", active: false },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: false },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: false },
  ];

  const coverAngle = -(coverOpenProgress * 150);
  const rightAngle = dragSide === "right" ? -(dragProgress * 180) : 0;
  const leftAngle = dragSide === "left" ? dragProgress * 180 : 0;
  const isDraggingNow = dragSide !== null && !isSettling;

  const renderLeftSingleSheet = (
    srv: ServiceItem,
    grp: (typeof GROUPS)[number],
    idxForLabel: number
  ) => (
    <div className="left-inner">
      <CornerStarCluster pos="tl" />
      <CornerStarCluster pos="tr" />
      <CornerStarCluster pos="bl" />
      <CornerStarCluster pos="br" />

      <div className="left-top-row">
        <span className="sheet-kicker">{`${grp.num} · ${grp.label[lang]}`}</span>
        <div className="star-accent-cluster" aria-hidden="true">
          <span>✦</span>
          <span>✧</span>
          <span>✦</span>
        </div>
        <span className="sheet-folio-badge">
          {`${t.pageWord} ${formatNum(idxForLabel + 1, activeList.length)}`}
        </span>
      </div>

      <div className="framed-photo-stage">
        <div className="photo-top-stars" aria-hidden="true">
          <span>✧</span>
          <span className="mini-dash" />
          <span>✦</span>
          <span className="mini-dash" />
          <span>✧</span>
        </div>
        <div className="framed-photo-inner">
          <img src={srv.image} alt={srv.name[lang]} />
        </div>
        <div className="photo-bottom-stars" aria-hidden="true">
          <span>✦</span>
          <span className="mini-dash" />
          <span>✧</span>
          <span className="mini-dash" />
          <span>✦</span>
        </div>
      </div>

      <div className="left-note-card">
        <div className="left-note-header">
          <div className="left-note-title">{srv.name[lang]}</div>
          <span className="note-star-badge" aria-hidden="true">
            ✦ ✧
          </span>
        </div>
        <p className="left-note-sub">{srv.desc[lang]}</p>
      </div>

      <div className="left-bottom-panel">
        <blockquote className="soft-quote">{grp.quote[lang]}</blockquote>
        <OrnateStarRibbon flip />
        <div className="drag-hint-bar">
          ✦ {isLastSheet ? t.lastPageCloseNote : t.dragNote} ✦
        </div>
      </div>
    </div>
  );

  const renderRightSingleSheet = (
    srv: ServiceItem,
    grp: (typeof GROUPS)[number],
    interactiveButtons: boolean
  ) => {
    const isSaved = favorites.includes(srv.id);
    return (
      <div className="right-single-card">
        <CornerStarCluster pos="tl" />
        <CornerStarCluster pos="tr" />
        <CornerStarCluster pos="bl" />
        <CornerStarCluster pos="br" />

        <div className="right-main-panel">
          <div className="right-category-line">
            <span className="category-chip">{grp.label[lang]}</span>
            <span className="inline-stars" aria-hidden="true">
              ✦ ✧
            </span>
            <span className="branch-chip">{formatBranches(srv.branches)}</span>
          </div>

          <h2 className="service-serif-title">{srv.name[lang]}</h2>

          <OrnateStarRibbon />

          <p className="service-detail-copy">{srv.detailNote[lang]}</p>

          <div className="metrics-strip">
            <div className="metric-box metric-box-emerald">
              <div className="metric-top-line">
                <span className="metric-box-label">{t.durationLabel}</span>
                <span className="metric-star" aria-hidden="true">
                  ✦
                </span>
              </div>
              <span className="metric-box-value">
                {srv.duration} {t.min}
              </span>
            </div>

            <div className="metric-box metric-box-gold">
              <div className="metric-top-line">
                <span className="metric-box-label">{t.priceLabel}</span>
                <span className="metric-star" aria-hidden="true">
                  ✧
                </span>
              </div>
              <span className="metric-box-value">
                {srv.price} {t.currency}
              </span>
            </div>
          </div>

          <div className="details-stack">
            <div className="detail-row-item">
              <span className="detail-row-key">✦ {t.branchesLabel}:</span>
              <span className="detail-row-val">
                {formatBranchesComma(srv.branches)}
              </span>
            </div>

            <div className="detail-row-item">
              <span className="detail-row-key">✧ {t.specialistsLabel}:</span>
              <span className="detail-row-val">
                {srv.specialists.join(", ")}
              </span>
            </div>

            <div className="aftercare-box">
              <div className="aftercare-title">✦ {t.aftercareLabel} ✧</div>
              <p className="aftercare-text">{srv.aftercareNote[lang]}</p>
            </div>
          </div>
        </div>

        <div
          className={`single-card-actions ${
            interactiveButtons ? "" : "is-ghost-placeholder"
          }`}
          aria-hidden={!interactiveButtons}
        >
          <button
            type="button"
            tabIndex={interactiveButtons ? 0 : -1}
            className={`single-fav-btn ${isSaved ? "saved" : ""} ${
              pulsedKey === `fav-${srv.id}` ? "tap-pulse" : ""
            }`}
            onClick={() => interactiveButtons && toggleFav(srv.id)}
          >
            <span>{isSaved ? "♥" : "♡"}</span>
            <span>{isSaved ? t.removeFromFav : t.saveToFav}</span>
          </button>

          <Link
            href={`/booking?service=${encodeURIComponent(
              srv.id
            )}&group=${encodeURIComponent(srv.group)}&locked=1`}
            tabIndex={interactiveButtons ? 0 : -1}
            className="single-book-btn"
            onClick={() => {
              if (interactiveButtons) {
                persistServiceForBooking(srv);
              }
            }}
          >
            ✦ {t.book}
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
      style={{ "--cover-ribbon": `"${t.coverRibbon}"` } as React.CSSProperties}
    >
      <style>{`
        :root {
          --champagne-warm: #e6d8bc;
          --rich-gold-1: #e4cfa3;
          --rich-gold-2: #d3b070;
          --rich-gold-3: #bc924e;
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
          background-color: var(--rich-gold-2);
          color: var(--champagne-warm);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 17px;
          overflow-x: hidden;
        }

        button,
        a {
          cursor: pointer;
        }

        .top-bar {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 100;
          background: rgba(24, 58, 50, 0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1.5px solid rgba(222, 193, 136, 0.58);
          padding: 14px 3.5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 8px 26px rgba(17, 42, 36, 0.3);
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

        .brand-mark:hover { transform: scale(1.05); }
        .brand-mark span { color: var(--gold); }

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
          font-size: 1.22rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 7px 15px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(223, 208, 176, 0.06);
          border: 1px solid rgba(198, 164, 103, 0.34);
          transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .atelier-pill-link:hover {
          transform: translateY(-2px);
          background: rgba(198, 164, 103, 0.2);
          border-color: var(--gold);
        }

        .atelier-pill-link:active { transform: translateY(0) scale(0.95); }

        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--champagne-warm); }
        .nav-g-sand { color: var(--sand-gold); }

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
          0%, 100% {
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

        .lang-box { position: relative; }

        .lang-trigger {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.55);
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

        .lang-trigger:active { transform: scale(0.95); }

        .lang-caret {
          font-size: 0.8rem;
          color: var(--gold);
          transition: transform 0.25s ease;
        }

        .lang-trigger.open .lang-caret { transform: rotate(180deg); }

        .lang-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 84px;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.55);
          border-radius: 14px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          box-shadow: 0 14px 30px rgba(17, 42, 36, 0.45);
          z-index: 150;
          animation: popIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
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

        .account-text-link:active { transform: scale(0.95); }

        .burger-btn {
          display: none;
          background: var(--emerald-dark);
          border: 1px solid rgba(198, 164, 103, 0.55);
          border-radius: 8px;
          padding: 5px 11px;
          font-size: 1.35rem;
          color: var(--gold);
          cursor: pointer;
        }

        .catalog-book-stage {
          position: relative;
          min-height: 100vh;
          padding: 88px 2% 72px;
          overflow: hidden;
          perspective: 1900px;
          background:
            radial-gradient(ellipse 58% 46% at 12% 24%, rgba(24, 58, 50, 0.24), transparent 68%),
            radial-gradient(ellipse 62% 48% at 89% 74%, rgba(30, 70, 60, 0.26), transparent 70%),
            radial-gradient(ellipse 52% 40% at 50% 88%, rgba(24, 58, 50, 0.18), transparent 66%),
            radial-gradient(ellipse 74% 56% at 50% 42%, rgba(242, 222, 174, 0.72), transparent 68%),
            linear-gradient(148deg, #e3ce9e 0%, #c8ad72 46%, #35584c 100%);
        }

        .catalog-book-stage::before {
          content: "";
          position: absolute;
          inset: 78px 20px 24px;
          border: 2px solid rgba(24, 58, 50, 0.34);
          border-radius: 36px;
          box-shadow:
            inset 0 0 0 2px rgba(230, 216, 188, 0.55),
            inset 0 0 65px rgba(24, 58, 50, 0.18);
          pointer-events: none;
          z-index: 1;
        }

        .catalog-book-stage::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(rgba(24, 58, 50, 0.16) 1.2px, transparent 1.2px),
            linear-gradient(to right, rgba(24, 58, 50, 0.08) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(24, 58, 50, 0.08) 1px, transparent 1px);
          background-size: 34px 34px, 88px 88px, 88px 88px;
          transform: rotateX(10deg) scale(1.05);
          opacity: 0.85;
          pointer-events: none;
          z-index: 1;
        }

        .bg-stars-layer {
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
          overflow: hidden;
        }

        .bg-four-point-star {
          position: absolute;
          transform-origin: center;
          animation: fourPointTwinkle var(--star-dur, 3.8s) ease-in-out var(--star-delay, 0s) infinite;
        }

        .bg-four-point-star.is-gold svg {
          filter: drop-shadow(0 0 8px rgba(245, 214, 142, 0.85))
            drop-shadow(0 0 16px rgba(198, 164, 103, 0.55));
        }

        .bg-four-point-star.is-emerald svg {
          filter: drop-shadow(0 0 7px rgba(34, 84, 72, 0.45))
            drop-shadow(0 0 14px rgba(198, 164, 103, 0.45));
        }

        .bg-four-point-star.is-champagne svg {
          filter: drop-shadow(0 0 9px rgba(255, 248, 225, 0.92))
            drop-shadow(0 0 16px rgba(222, 193, 136, 0.6));
        }

        @keyframes fourPointTwinkle {
          0%, 100% {
            opacity: 0.42;
            transform: scale(0.84) rotate(var(--star-rot, 0deg));
          }
          50% {
            opacity: 0.96;
            transform: scale(1.16) rotate(calc(var(--star-rot, 0deg) + 12deg));
          }
        }

        .ambient-orb-left {
          position: absolute;
          top: 12%;
          left: -110px;
          width: 450px;
          height: 450px;
          border-radius: 999px;
          background: radial-gradient(
            circle,
            rgba(24, 58, 50, 0.34) 0%,
            rgba(38, 86, 74, 0.2) 52%,
            transparent 76%
          );
          filter: blur(10px);
          animation: floatOrb3D 9s ease-in-out infinite alternate;
          pointer-events: none;
          z-index: 1;
        }

        .ambient-orb-right {
          position: absolute;
          bottom: 6%;
          right: -110px;
          width: 480px;
          height: 480px;
          border-radius: 999px;
          background: radial-gradient(
            circle,
            rgba(24, 58, 50, 0.38) 0%,
            rgba(198, 164, 103, 0.28) 56%,
            transparent 78%
          );
          filter: blur(11px);
          animation: floatOrb3D 11s ease-in-out infinite alternate-reverse;
          pointer-events: none;
          z-index: 1;
        }

        .stage-container {
          position: relative;
          z-index: 2;
          max-width: 1380px;
          margin: 0 auto;
        }

        .atelier-header-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          row-gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 18px;
          padding: 14px 20px;
          border-radius: 18px;
          background: linear-gradient(125deg, rgba(24, 58, 50, 0.96) 0%, rgba(17, 42, 36, 0.98) 100%);
          border: 1.5px solid rgba(222, 193, 136, 0.72);
          box-shadow: 0 12px 28px rgba(17, 42, 36, 0.28);
        }

        .atelier-kicker {
          font-size: 0.86rem;
          font-weight: 700;
          letter-spacing: 2px;
          color: var(--gold-soft);
          animation: pulseGoldText 3.4s ease-in-out infinite;
        }

        .chapter-tabs {
          display: flex;
          align-items: center;
          gap: 12px;
          row-gap: 8px;
          flex-wrap: wrap;
        }

        .chapter-tab-btn {
          border: 1px solid rgba(198, 164, 103, 0.48);
          background: rgba(230, 216, 188, 0.08);
          color: var(--sand-gold);
          font-family: var(--font-cormorant), serif;
          font-size: 1.15rem;
          font-weight: 700;
          padding: 6px 15px;
          border-radius: 999px;
          cursor: pointer;
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .chapter-tab-btn:hover {
          transform: translateY(-2px);
          border-color: var(--gold);
          color: var(--champagne-warm);
          background: rgba(198, 164, 103, 0.24);
        }

        .chapter-tab-btn.active {
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          border-color: var(--champagne-warm);
          box-shadow: 0 4px 14px rgba(198, 164, 103, 0.5);
        }

        .top-action-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin: 0;
        }

        .top-action-row:empty {
          display: none;
        }

        .book-mode-btn,
        .fav-pill-btn {
          position: relative;
          overflow: hidden;
          padding: 8px 18px;
          border-radius: 999px;
          border: 1.5px solid var(--gold);
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--champagne-warm);
          font-size: 0.96rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(17, 42, 36, 0.3);
          transition: all 0.26s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .book-mode-btn:hover,
        .fav-pill-btn:hover {
          transform: translateY(-2px) scale(1.03);
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          box-shadow: 0 12px 26px rgba(198, 164, 103, 0.5);
        }

        .book-mode-btn:active,
        .fav-pill-btn:active { transform: scale(0.93); }

        .fav-pill-btn.active {
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          border-color: var(--emerald-dark);
          box-shadow: 0 0 0 3px rgba(198, 164, 103, 0.48),
            0 10px 24px rgba(198, 164, 103, 0.55);
        }

        .cover-hinge-scene {
          position: relative;
          max-width: 580px;
          margin: 0 auto 28px;
          perspective: 2600px;
          transform-style: preserve-3d;
          transition: transform 0.28s ease-out;
          animation: bookFloat3D 5.8s ease-in-out infinite;
        }

        .cover-hinge-scene::after {
          content: "";
          position: absolute;
          left: 8%;
          right: 4%;
          bottom: -26px;
          height: 36px;
          border-radius: 50%;
          background: radial-gradient(ellipse at center, rgba(17, 42, 36, 0.5) 0%, rgba(17, 42, 36, 0.18) 55%, transparent 75%);
          filter: blur(11px);
          z-index: 0;
          pointer-events: none;
        }

        .under-first-page-peek {
          position: absolute;
          inset: 6px 0 6px 9px;
          border-radius: 8px 22px 22px 8px;
          background:
            repeating-linear-gradient(
              to bottom,
              #efe3c8 0px,
              #efe3c8 3px,
              #c3a468 4px
            );
          border: 1.5px solid rgba(198, 164, 103, 0.85);
          padding: 34px 28px;
          color: var(--emerald-dark);
          display: flex;
          flex-direction: column;
          justify-content: center;
          box-shadow:
            0 28px 56px rgba(17, 42, 36, 0.48),
            6px 8px 0 #dec592,
            10px 12px 0 #9c793e,
            14px 16px 0 #c6a467;
        }

        .closed-hardcover {
          position: relative;
          z-index: 2;
          width: 100%;
          min-height: 580px;
          border-radius: 8px 24px 24px 8px;
          background:
            radial-gradient(circle at 52% 32%, rgba(222, 193, 136, 0.24), transparent 64%),
            linear-gradient(135deg, #225448 0%, #112a24 52%, #265b4e 100%);
          border: 2.5px solid var(--gold);
          border-left: 20px solid #0a1b16;
          padding: 40px 36px 72px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          align-items: center;
          text-align: center;
          cursor: pointer;
          user-select: none;
          transform-origin: left center;
          transform-style: preserve-3d;
          box-shadow:
            0 38px 76px rgba(17, 42, 36, 0.56),
            0 8px 0 #8f713e,
            0 13px 0 #c6a467,
            inset 6px 0 14px rgba(222, 193, 136, 0.28),
            inset 0 0 0 6px rgba(198, 164, 103, 0.28),
            inset 0 0 0 12px rgba(230, 216, 188, 0.14);
        }

        .closed-hardcover::before {
          content: var(--cover-ribbon);
          position: absolute;
          inset: 14px 14px 14px 9px;
          border: 1.5px double rgba(222, 193, 136, 0.58);
          border-radius: 6px 18px 18px 6px;
          font-family: var(--font-jakarta), sans-serif;
          font-size: 0.74rem;
          letter-spacing: 2.4px;
          color: rgba(222, 193, 136, 0.75);
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 12px;
          pointer-events: none;
        }

        .closed-hardcover::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 8px 24px 24px 8px;
          background: linear-gradient(
            115deg,
            transparent 20%,
            rgba(230, 216, 188, 0.1) 42%,
            rgba(222, 193, 136, 0.22) 50%,
            transparent 72%
          );
          transform: translateX(-120%);
          animation: coverLightSweep 5.2s ease-in-out infinite;
          pointer-events: none;
        }

        .closed-hardcover:active { cursor: grabbing; }

        .closed-book-kicker {
          font-size: 0.9rem;
          font-weight: 700;
          letter-spacing: 2.6px;
          text-transform: uppercase;
          color: var(--gold-soft);
        }

        .closed-book-brand {
          font-family: var(--font-great-vibes), cursive;
          font-size: 5.2rem;
          color: var(--champagne-warm);
          line-height: 1;
          margin-top: 10px;
          text-shadow: 0 6px 22px rgba(198, 164, 103, 0.45);
          animation: shimmerGlow 3.6s ease-in-out infinite;
        }

        .closed-book-brand span { color: var(--gold-soft); }

        .closed-book-title {
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(3.3rem, 5.2vw, 4.2rem);
          font-weight: 400;
          letter-spacing: 1.2px;
          background: linear-gradient(
            120deg,
            var(--champagne-warm) 0%,
            var(--gold-soft) 45%,
            var(--gold) 85%,
            var(--champagne-warm) 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          line-height: 1.15;
          margin-top: 10px;
          padding: 16px 24px;
          border-top: 1.5px solid rgba(222, 193, 136, 0.65);
          border-bottom: 1.5px solid rgba(222, 193, 136, 0.65);
          filter: drop-shadow(0 5px 14px rgba(0, 0, 0, 0.45));
        }

        .cover-drag-tip {
          font-size: 1.16rem;
          line-height: 1.45;
          color: var(--sand-gold);
          margin-top: 16px;
          margin-bottom: 0;
        }

        .open-catalog-cta {
          position: relative;
          overflow: hidden;
          margin: auto 0 6px;
          transform: translateY(6px);
          padding: 13px 36px;
          border-radius: 999px;
          border: 1.5px solid var(--champagne-warm);
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          font-size: 1.04rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 12px 28px rgba(198, 164, 103, 0.52);
          transition: all 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .open-catalog-cta::before {
          content: "";
          position: absolute;
          top: 0;
          left: -120%;
          width: 75%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(230, 216, 188, 0.6), transparent);
          transform: skewX(-22deg);
          animation: buttonSheen 3.2s ease-in-out infinite;
        }

        .open-catalog-cta:hover {
          transform: translateY(3px) scale(1.04);
          box-shadow: 0 16px 34px rgba(198, 164, 103, 0.68);
        }

        .open-catalog-cta:active { transform: translateY(6px) scale(0.94); }

        .open-book-shell {
          position: relative;
          margin-top: 6px;
          background: linear-gradient(140deg, #225448 0%, #112a24 50%, #265b4e 100%);
          border: 2.5px solid var(--gold);
          border-radius: 26px;
          padding: 18px 22px 24px;
          transform-style: preserve-3d;
          transition: transform 0.26s ease-out;
          box-shadow:
            0 40px 84px rgba(17, 42, 36, 0.56),
            0 9px 0 #8f713e,
            0 15px 0 #c6a467,
            0 22px 34px rgba(17, 42, 36, 0.34),
            inset 0 0 0 1.5px rgba(230, 216, 188, 0.38);
          animation: bookOpenReveal3D 0.68s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .open-book-shell::after {
          content: "";
          position: absolute;
          left: 18px;
          right: 18px;
          bottom: -14px;
          height: 12px;
          border-radius: 0 0 22px 22px;
          background: repeating-linear-gradient(
            to right,
            #efe3c8 0px,
            #efe3c8 4px,
            #bfa472 5px
          );
          border: 1px solid rgba(198, 164, 103, 0.72);
          z-index: -1;
          pointer-events: none;
        }

        .book-spread {
          position: relative;
          display: grid;
          grid-template-columns: 1fr 1fr;
          min-height: 640px;
          perspective: 2900px;
          transform-style: preserve-3d;
        }

        .center-spine-line {
          position: absolute;
          top: -2px;
          bottom: -2px;
          left: 50%;
          width: 26px;
          margin-left: -13px;
          background: linear-gradient(
            90deg,
            rgba(17, 42, 36, 0) 0%,
            rgba(17, 42, 36, 0.38) 32%,
            rgba(8, 22, 18, 0.78) 50%,
            rgba(17, 42, 36, 0.38) 68%,
            rgba(17, 42, 36, 0) 100%
          );
          box-shadow: 0 0 18px rgba(8, 22, 18, 0.45);
          z-index: 30;
          pointer-events: none;
        }

        .page-sheet-left,
        .page-sheet-right {
          min-height: 640px;
          padding: 20px 24px;
          color: var(--emerald-dark);
          user-select: none;
          touch-action: pan-y;
          cursor: pointer;
        }

        .page-sheet-left:active,
        .page-sheet-right:active {
          cursor: grabbing;
        }

        .page-sheet-left {
          border-radius: 16px 0 0 16px;
          background:
            radial-gradient(circle at 22% 18%, rgba(255, 248, 230, 0.45), transparent 55%),
            linear-gradient(
              90deg,
              #d4bc8c 0%,
              #e8d9b8 11%,
              #f3e7cd 90%,
              #d2b682 100%
            );
          box-shadow:
            inset -20px 0 28px rgba(24, 58, 50, 0.2),
            inset 0 0 0 1px rgba(198, 164, 103, 0.55);
        }

        .page-sheet-right {
          position: relative;
          border-radius: 0 16px 16px 0;
          background:
            radial-gradient(circle at 78% 20%, rgba(255, 248, 230, 0.45), transparent 55%),
            linear-gradient(
              270deg,
              #d4bc8c 0%,
              #e8d9b8 11%,
              #f3e7cd 90%,
              #d2b682 100%
            );
          box-shadow:
            inset 20px 0 28px rgba(24, 58, 50, 0.2),
            inset 0 0 0 1px rgba(198, 164, 103, 0.55);
        }

        .flip-leaf-wrapper {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 50%;
          z-index: 22;
          cursor: pointer;
          user-select: none;
          touch-action: pan-y;
          transform-style: preserve-3d;
        }

        .flip-leaf-wrapper:active { cursor: grabbing; }

        .flip-leaf-right {
          right: 0;
          transform-origin: left center;
        }

        .flip-leaf-left {
          left: 0;
          transform-origin: right center;
        }

        .leaf-face {
          position: absolute;
          inset: 0;
          padding: 20px 24px;
          color: var(--emerald-dark);
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          cursor: pointer;
        }

        .leaf-face:active { cursor: grabbing; }

        .leaf-face-front-right {
          border-radius: 0 16px 16px 0;
          background: linear-gradient(
            270deg,
            #d4bc8c 0%,
            #e8d9b8 11%,
            #f3e7cd 90%,
            #d2b682 100%
          );
          box-shadow: 14px 0 32px rgba(17, 42, 36, 0.32);
        }

        .leaf-face-back-right {
          border-radius: 16px 0 0 16px;
          background: linear-gradient(
            90deg,
            #d4bc8c 0%,
            #e8d9b8 12%,
            #f3e7cd 90%,
            #d2b682 100%
          );
          transform: rotateY(180deg);
          box-shadow: -14px 0 32px rgba(17, 42, 36, 0.32);
        }

        .leaf-face-front-left {
          border-radius: 16px 0 0 16px;
          background: linear-gradient(
            90deg,
            #d4bc8c 0%,
            #e8d9b8 11%,
            #f3e7cd 90%,
            #d2b682 100%
          );
          box-shadow: -14px 0 32px rgba(17, 42, 36, 0.32);
        }

        .leaf-face-back-left {
          border-radius: 0 16px 16px 0;
          background: linear-gradient(
            270deg,
            #d4bc8c 0%,
            #e8d9b8 12%,
            #f3e7cd 90%,
            #d2b682 100%
          );
          transform: rotateY(180deg);
          box-shadow: 14px 0 32px rgba(17, 42, 36, 0.32);
        }

        .corner-curl {
          position: absolute;
          bottom: 0;
          right: 0;
          width: 66px;
          height: 66px;
          border-radius: 24px 0 16px 0;
          background: linear-gradient(
            135deg,
            transparent 42%,
            rgba(198, 164, 103, 0.88) 50%,
            rgba(24, 58, 50, 0.35) 100%
          );
          box-shadow: -4px -4px 10px rgba(17, 42, 36, 0.22);
          transition: transform 0.25s ease;
          pointer-events: none;
        }

        .page-sheet-right:hover .corner-curl {
          transform: scale(1.1) translate(-2px, -2px);
        }

        .left-inner,
        .right-single-card {
          position: relative;
          height: 100%;
          padding: 18px 20px;
          border-radius: 16px;
          border: 1.5px solid rgba(150, 114, 55, 0.52);
          box-shadow: inset 0 0 0 4px rgba(248, 239, 219, 0.45),
            inset 0 0 0 5px rgba(179, 138, 70, 0.28);
          background-image:
            radial-gradient(rgba(150, 114, 55, 0.16) 0.85px, transparent 0.85px),
            radial-gradient(rgba(24, 58, 50, 0.07) 0.75px, transparent 0.75px);
          background-size: 24px 24px, 48px 48px;
          background-position: 0 0, 12px 12px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 11px;
        }

        .corner-star-cluster {
          position: absolute;
          width: 38px;
          height: 38px;
          pointer-events: none;
          z-index: 2;
        }

        .corner-star-cluster.tl { top: 2px; left: 2px; }
        .corner-star-cluster.tr { top: 2px; right: 2px; transform: scaleX(-1); }
        .corner-star-cluster.bl { bottom: 2px; left: 2px; transform: scaleY(-1); }
        .corner-star-cluster.br { bottom: 2px; right: 2px; transform: scale(-1, -1); }

        .ornate-star-ribbon {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0;
        }

        .ornate-star-ribbon.is-flipped svg { transform: scaleY(-1); }

        .ribbon-star {
          color: #8f6b31;
          font-size: 0.9rem;
          line-height: 1;
        }

        .ribbon-rule {
          flex: 1;
          height: 1px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(150, 114, 55, 0.58),
            transparent
          );
        }

        .left-top-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .star-accent-cluster {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: #8f6b31;
          font-size: 0.88rem;
          letter-spacing: 1px;
        }

        .sheet-kicker {
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 1.4px;
          text-transform: uppercase;
          color: var(--champagne-warm);
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          padding: 4px 13px;
          border-radius: 999px;
          border: 1px solid rgba(222, 193, 136, 0.72);
          box-shadow: 0 4px 12px rgba(17, 42, 36, 0.2);
        }

        .sheet-folio-badge {
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 1px;
          color: var(--emerald-dark);
          background: rgba(198, 164, 103, 0.44);
          border: 1px solid rgba(143, 113, 62, 0.65);
          padding: 4px 12px;
          border-radius: 999px;
        }

        .framed-photo-stage {
          padding: 8px 10px;
          border-radius: 18px;
          border: 1px solid rgba(150, 114, 55, 0.62);
          background: rgba(248, 239, 219, 0.66);
          box-shadow: 0 8px 18px rgba(17, 42, 36, 0.12);
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .photo-top-stars,
        .photo-bottom-stars {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 0.82rem;
          color: #8f6b31;
          padding: 0 6px;
        }

        .mini-dash {
          flex: 1;
          height: 1px;
          background: rgba(150, 114, 55, 0.42);
        }

        .framed-photo-inner {
          width: 100%;
          height: 265px;
          border-radius: 13px;
          overflow: hidden;
          border: 1.5px solid rgba(198, 164, 103, 0.88);
          background: linear-gradient(160deg, #dec79b 0%, #f2e5ca 55%, #cfb27c 100%);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .framed-photo-inner img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center;
          display: block;
          transition: transform 0.35s ease;
        }

        .framed-photo-stage:hover .framed-photo-inner img {
          transform: scale(1.025);
        }

        .left-note-card {
          padding: 13px 16px;
          border-radius: 14px;
          background: linear-gradient(
            135deg,
            rgba(24, 58, 50, 0.08) 0%,
            rgba(198, 164, 103, 0.28) 100%
          );
          border: 1px solid rgba(150, 114, 55, 0.48);
        }

        .left-note-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .note-star-badge {
          font-size: 0.9rem;
          color: #8f6b31;
          background: rgba(248, 239, 219, 0.75);
          padding: 2px 9px;
          border-radius: 999px;
          border: 1px solid rgba(150, 114, 55, 0.38);
        }

        .left-note-title {
          font-family: var(--font-cormorant), serif;
          font-size: 1.88rem;
          font-weight: 700;
          color: var(--emerald);
          line-height: 1.15;
        }

        .left-note-sub {
          font-size: 1.04rem;
          line-height: 1.48;
          color: var(--emerald-dark);
          margin-top: 4px;
        }

        .left-bottom-panel {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .soft-quote {
          font-family: var(--font-cormorant), serif;
          font-style: italic;
          font-size: 1.32rem;
          font-weight: 700;
          color: var(--emerald);
          padding: 10px 15px;
          border-left: 3px solid var(--emerald);
          border-right: 2px solid rgba(150, 114, 55, 0.42);
          background: rgba(198, 164, 103, 0.28);
          border-radius: 0 12px 12px 0;
        }

        .drag-hint-bar {
          padding-top: 6px;
          border-top: 1px solid rgba(150, 114, 55, 0.42);
          font-size: 0.9rem;
          font-weight: 700;
          color: var(--emerald);
          text-align: center;
        }

        .right-main-panel {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .right-category-line {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 0.85rem;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .category-chip {
          background: var(--emerald);
          color: var(--champagne-warm);
          padding: 4px 12px;
          border-radius: 999px;
          border: 1px solid var(--gold);
        }

        .inline-stars {
          color: #8f6b31;
          font-size: 0.9rem;
          letter-spacing: 1px;
        }

        .branch-chip {
          background: rgba(198, 164, 103, 0.36);
          color: var(--emerald-dark);
          padding: 4px 12px;
          border-radius: 999px;
          border: 1px solid rgba(150, 114, 55, 0.52);
        }

        .service-serif-title {
          font-family: var(--font-cormorant), serif;
          font-size: clamp(2.25rem, 3vw, 2.9rem);
          font-weight: 700;
          color: var(--emerald);
          line-height: 1.1;
          text-shadow: 0 1px 0 rgba(230, 216, 188, 0.65);
        }

        .service-detail-copy {
          font-size: 1.06rem;
          line-height: 1.5;
          color: var(--emerald-dark);
          padding: 11px 15px;
          border-radius: 12px;
          background: rgba(248, 239, 219, 0.72);
          border: 1px solid rgba(150, 114, 55, 0.44);
        }

        .metrics-strip {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .metric-box {
          padding: 11px 15px;
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          gap: 2px;
          transition: transform 0.24s ease, box-shadow 0.24s ease;
        }

        .metric-box:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 18px rgba(24, 58, 50, 0.16);
        }

        .metric-top-line {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .metric-star {
          font-size: 0.88rem;
          opacity: 0.88;
        }

        .metric-box-emerald {
          background: linear-gradient(135deg, #183a32 0%, #235448 100%);
          border: 1px solid var(--gold);
          color: var(--champagne-warm);
        }

        .metric-box-emerald .metric-box-label { color: var(--gold-soft); }
        .metric-box-emerald .metric-box-value { color: var(--champagne-warm); }

        .metric-box-gold {
          background: linear-gradient(135deg, rgba(198, 164, 103, 0.44) 0%, rgba(222, 193, 136, 0.3) 100%);
          border: 1px solid #967237;
          color: var(--emerald-dark);
        }

        .metric-box-gold .metric-box-label { color: var(--emerald); }
        .metric-box-gold .metric-box-value { color: var(--emerald-dark); }

        .metric-box-label {
          font-size: 0.82rem;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
        }

        .metric-box-value {
          font-family: var(--font-cormorant), serif;
          font-size: 1.82rem;
          font-weight: 700;
          line-height: 1.12;
        }

        .details-stack {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .detail-row-item {
          padding: 9px 14px;
          border-radius: 11px;
          background: rgba(248, 239, 219, 0.68);
          border: 1px solid rgba(150, 114, 55, 0.4);
          font-size: 0.99rem;
          line-height: 1.42;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .detail-row-key {
          font-weight: 700;
          color: var(--emerald);
        }

        .detail-row-val {
          font-weight: 600;
          color: var(--emerald-dark);
        }

        .aftercare-box {
          padding: 11px 14px;
          border-radius: 12px;
          background: linear-gradient(
            135deg,
            rgba(24, 58, 50, 0.08) 0%,
            rgba(198, 164, 103, 0.28) 100%
          );
          border: 1px solid rgba(150, 114, 55, 0.44);
          border-left: 3px solid var(--emerald);
        }

        .aftercare-title {
          font-size: 0.84rem;
          font-weight: 700;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: var(--emerald);
          margin-bottom: 3px;
        }

        .aftercare-text {
          font-size: 0.98rem;
          line-height: 1.44;
          color: var(--emerald-dark);
        }

        .single-card-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding-top: 9px;
          border-top: 1px solid rgba(150, 114, 55, 0.44);
        }

        .single-card-actions.is-ghost-placeholder {
          opacity: 0;
          pointer-events: none;
        }

        .single-fav-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 10px 19px;
          border-radius: 999px;
          border: 1.5px solid var(--emerald);
          background: rgba(248, 239, 219, 0.72);
          color: var(--emerald-dark);
          font-size: 0.96rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .single-fav-btn:hover {
          transform: translateY(-2px);
          background: rgba(24, 58, 50, 0.14);
        }

        .single-fav-btn:active,
        .single-fav-btn.tap-pulse { transform: scale(0.93); }

        .single-fav-btn.saved {
          background: var(--emerald);
          color: var(--champagne-warm);
        }

        .single-book-btn {
          position: relative;
          overflow: hidden;
          text-decoration: none;
          padding: 11px 25px;
          border-radius: 999px;
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--champagne-warm);
          border: 1.5px solid var(--gold);
          font-size: 0.98rem;
          font-weight: 700;
          white-space: nowrap;
          box-shadow: 0 6px 16px rgba(24, 58, 50, 0.28);
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .single-book-btn:hover {
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          border-color: var(--emerald-dark);
          transform: translateY(-2px);
          box-shadow: 0 8px 18px rgba(198, 164, 103, 0.48);
        }

        .single-book-btn:active { transform: scale(0.94); }

        .empty-note {
          padding: 48px 20px;
          text-align: center;
          font-size: 1.15rem;
          font-weight: 600;
          color: var(--emerald);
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
          font-size: 1.2rem;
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
          font-size: 1.15rem;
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
          font-size: 2.52rem;
          font-weight: 700;
          color: var(--gold);
          margin-bottom: 4px;
          padding-right: 36px;
        }

        .feedback-desc {
          font-size: 1.14rem;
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

        .field-lbl-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }

        .field-lbl {
          font-size: 0.98rem;
          font-weight: 700;
          letter-spacing: 0.7px;
          text-transform: uppercase;
          color: var(--sand-gold);
        }

        .chosen-branch-badge {
          font-size: 1.02rem;
          font-weight: 700;
          color: var(--gold-soft);
          background: rgba(198, 164, 103, 0.14);
          border: 1px solid rgba(198, 164, 103, 0.45);
          padding: 3px 11px;
          border-radius: 999px;
        }

        .field-ctrl,
        .field-area {
          width: 100%;
          background: linear-gradient(135deg, var(--sand-deep) 0%, var(--bronze-sand) 100%);
          border: 1.5px solid var(--gold);
          border-radius: 12px;
          padding: 12px 15px;
          color: var(--emerald-dark);
          font-family: var(--font-jakarta), sans-serif;
          font-size: 1.12rem;
          font-weight: 600;
          outline: none;
        }

        .field-area {
          min-height: 92px;
          resize: vertical;
        }

        .branch-selector-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }

        .stars-group {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .branch-choice-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 100%;
          white-space: nowrap;
          padding: 9px 10px;
          border-radius: 999px;
          border: 1px solid var(--gold-soft);
          background: var(--sand-gold);
          color: var(--emerald-dark);
          font-size: 1.02rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .branch-choice-dot {
          width: 7px;
          height: 7px;
          flex-shrink: 0;
          border-radius: 50%;
          background: var(--emerald-dark);
        }

        .star-chip {
          padding: 9px 17px;
          border-radius: 999px;
          border: 1px solid var(--gold-soft);
          background: var(--sand-gold);
          color: var(--emerald-dark);
          font-size: 1.08rem;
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
          padding: 12px 32px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-dark);
          font-size: 1.14rem;
          font-weight: 700;
          cursor: pointer;
        }

        .sent-note {
          background: rgba(198, 164, 103, 0.22);
          border: 1px solid var(--gold);
          color: var(--champagne-warm);
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 1.1rem;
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
          font-size: 0.98rem;
          border-top: 1.5px solid rgba(222, 193, 136, 0.55);
        }

        .footer-links {
          display: flex;
          gap: 20px;
        }

        .footer-links a {
          color: var(--gold);
          text-decoration: none;
          font-weight: 500;
          transition: transform 0.22s ease, color 0.22s ease;
        }

        .footer-links a:hover {
          color: var(--champagne-warm);
          transform: translateY(-2px);
        }

        @keyframes bookOpenReveal3D {
          from {
            opacity: 0.45;
            transform: rotateX(10deg) scale(0.94);
          }
          to {
            opacity: 1;
            transform: rotateX(0deg) scale(1);
          }
        }

        @keyframes bookFloat3D {
          0%, 100% { transform: translateY(0px) rotateX(1deg); }
          50% { transform: translateY(-8px) rotateX(-1deg); }
        }

        @keyframes floatOrb3D {
          0% { transform: translate3d(0px, 0px, 0px) scale(1); }
          100% { transform: translate3d(24px, -18px, 30px) scale(1.08); }
        }

        @keyframes coverLightSweep {
          0%, 65% { transform: translateX(-130%); }
          100% { transform: translateX(150%); }
        }

        @keyframes shimmerGlow {
          0%, 100% { filter: drop-shadow(0 4px 14px rgba(198, 164, 103, 0.3)); }
          50% { filter: drop-shadow(0 6px 24px rgba(222, 193, 136, 0.65)); }
        }

        @keyframes pulseGoldText {
          0%, 100% { opacity: 0.85; }
          50% { opacity: 1; text-shadow: 0 0 12px rgba(222, 193, 136, 0.45); }
        }

        @keyframes buttonSheen {
          0%, 70% { left: -120%; }
          100% { left: 150%; }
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
            border-bottom: 1px solid rgba(198, 164, 103, 0.35);
          }
          .atelier-pill-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .burger-btn { display: inline-block; }
        }

        @media (max-width: 980px) {
          .book-spread {
            grid-template-columns: 1fr;
          }
          .flip-leaf-wrapper,
          .center-spine-line {
            display: none;
          }
          .page-sheet-left,
          .page-sheet-right {
            min-height: auto;
            border-radius: 16px;
            margin-bottom: 12px;
          }
          .framed-photo-inner {
            height: 240px;
          }
          .metrics-strip,
          .branch-selector-grid {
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
              aria-label={t.ariaLang}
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
            {t.account}
          </Link>

          <button
            type="button"
            className="burger-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={t.ariaMenu}
          >
            ☰
          </button>
        </div>
      </header>

      <main
        className="catalog-book-stage"
        onMouseMove={handleStageMouseMove}
        onMouseLeave={handleStageMouseLeave}
      >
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

        <div
          className="ambient-orb-left"
          style={{
            transform: `translate3d(${tilt.ry * 5}px, ${tilt.rx * 5}px, 0)`,
          }}
          aria-hidden="true"
        />
        <div
          className="ambient-orb-right"
          style={{
            transform: `translate3d(${-tilt.ry * 6}px, ${-tilt.rx * 6}px, 0)`,
          }}
          aria-hidden="true"
        />

        <div className="stage-container">
          <div className="atelier-header-strip">
            <span className="atelier-kicker">{t.atelierTag}</span>
            <div className="chapter-tabs">
              {GROUPS.map((grp) => {
                const isGroupActive =
                  isBookOpen && !showFavOnly && currentService.group === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    className={`chapter-tab-btn ${
                      isGroupActive ? "active" : ""
                    }`}
                    onClick={() => jumpToGroup(grp.id)}
                  >
                    {grp.num} · {grp.label[lang]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="top-action-row">
            {isBookOpen && (
              <button
                type="button"
                className="book-mode-btn"
                onClick={closeCoverSmoothly}
              >
                {t.closeBook}
              </button>
            )}

            {isBookOpen && (
              <button
                type="button"
                className={`fav-pill-btn ${showFavOnly ? "active" : ""}`}
                onClick={() => {
                  triggerPulse("fav-top");
                  setShowFavOnly((prev) => {
                    const nextVal = !prev;
                    setSheetIndex(0);
                    return nextVal;
                  });
                }}
              >
                ♥ {t.favorites} ({favorites.length})
              </button>
            )}
          </div>

          {!isBookOpen ? (
            <div
              className="cover-hinge-scene"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <div className="under-first-page-peek" aria-hidden="true">
                <div className="sheet-kicker">
                  {`${t.pageWord} ${formatNum(1, SERVICES.length)}`}
                </div>
                <div className="service-serif-title">{SERVICES[0].name[lang]}</div>
                <p className="left-note-sub">{SERVICES[0].desc[lang]}</p>
              </div>

              <div
                className="closed-hardcover"
                style={{
                  transform: `rotateY(${coverAngle}deg)`,
                  transition:
                    coverOpenProgress > 0 && coverOpenProgress < 1
                      ? "none"
                      : "transform 0.68s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                onPointerDown={handleCoverPointerDown}
                onPointerMove={handleCoverPointerMove}
                onPointerUp={handleCoverPointerUp}
                onPointerCancel={handleCoverPointerUp}
              >
                <div>
                  <div className="closed-book-kicker">{t.coverSub}</div>
                  <div className="closed-book-brand">
                    Ros<span>ē</span>a
                  </div>
                  <h1 className="closed-book-title">{t.coverTitle}</h1>
                  <p className="cover-drag-tip">{t.dragCoverNote}</p>
                </div>

                <button
                  type="button"
                  className="open-catalog-cta"
                  onClick={openCoverSmoothly}
                >
                  {t.openBook}
                </button>
              </div>
            </div>
          ) : (
            <div
              className="open-book-shell"
              style={{
                transform: `rotateX(${tilt.rx * 0.65}deg) rotateY(${tilt.ry * 0.65}deg)`,
              }}
            >
              {activeList.length === 0 ? (
                <div className="page-sheet-left" style={{ width: "100%" }}>
                  <div className="empty-note">{t.emptyFav}</div>
                </div>
              ) : (
                <div className="book-spread">
                  <div className="center-spine-line" aria-hidden="true" />

                  <section
                    className="page-sheet-left"
                    onPointerDown={(e) => handlePagePointerDown(e, "left")}
                    onPointerMove={handlePagePointerMove}
                    onPointerUp={handlePagePointerUp}
                    onPointerCancel={handlePagePointerUp}
                  >
                    {renderLeftSingleSheet(
                      baseLeftService,
                      baseLeftGroup,
                      dragSide === "left" && prevService
                        ? safeIndex - 1
                        : safeIndex
                    )}
                  </section>

                  <section
                    className="page-sheet-right"
                    onPointerDown={(e) => handlePagePointerDown(e, "right")}
                    onPointerMove={handlePagePointerMove}
                    onPointerUp={handlePagePointerUp}
                    onPointerCancel={handlePagePointerUp}
                  >
                    {renderRightSingleSheet(
                      baseRightService,
                      baseRightGroup,
                      !(dragSide === "right" && dragProgress > 0.02)
                    )}
                    <div className="corner-curl" aria-hidden="true" />
                  </section>

                  {dragSide === "right" && (
                    <div
                      className="flip-leaf-wrapper flip-leaf-right"
                      style={{
                        transform: `rotateY(${rightAngle}deg)`,
                        transition: isDraggingNow
                          ? "none"
                          : "transform 0.46s cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      onPointerDown={(e) => handlePagePointerDown(e, "right")}
                      onPointerMove={handlePagePointerMove}
                      onPointerUp={handlePagePointerUp}
                      onPointerCancel={handlePagePointerUp}
                    >
                      <div className="leaf-face leaf-face-front-right">
                        {renderRightSingleSheet(
                          currentService,
                          currentGroup,
                          false
                        )}
                      </div>

                      <div className="leaf-face leaf-face-back-right">
                        {nextService &&
                          nextGroup &&
                          renderLeftSingleSheet(
                            nextService,
                            nextGroup,
                            safeIndex + 1
                          )}
                      </div>
                    </div>
                  )}

                  {dragSide === "left" && prevService && prevGroup && (
                    <div
                      className="flip-leaf-wrapper flip-leaf-left"
                      style={{
                        transform: `rotateY(${leftAngle}deg)`,
                        transition: isDraggingNow
                          ? "none"
                          : "transform 0.46s cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      onPointerDown={(e) => handlePagePointerDown(e, "left")}
                      onPointerMove={handlePagePointerMove}
                      onPointerUp={handlePagePointerUp}
                      onPointerCancel={handlePagePointerUp}
                    >
                      <div className="leaf-face leaf-face-front-left">
                        {renderLeftSingleSheet(
                          currentService,
                          currentGroup,
                          safeIndex
                        )}
                      </div>

                      <div className="leaf-face leaf-face-back-left">
                        {renderRightSingleSheet(
                          prevService,
                          prevGroup,
                          false
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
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
              aria-label={t.ariaClose}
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
                  <span className="chosen-branch-badge">
                    ✦ {chosenFeedbackBranch.label[lang]}
                  </span>
                </div>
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
                      <span className="branch-choice-dot" />
                      <span>{b.label[lang]}</span>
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
        <div>{t.footer}</div>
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