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
type VipTierKey = "none" | "silver" | "gold" | "diamond";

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

interface FaqItem {
  id: string;
  q: Record<Lang, string>;
  a: Record<Lang, string>;
}

const OWNER_REVIEWS_KEY = "rosea_owner_reviews";
const ADMIN_REVIEWS_KEY = "rosea_admin_reviews";
const OWNER_ACTIVITY_LOG_KEY = "rosea_owner_activity_log";
const FEEDBACK_POS_STORAGE_KEY = "rosea_feedback_pos";

const MAX_DISCOUNT_PCT = 20;

function getGroupDiscountByGuests(count: number): number {
  if (count >= 4) return 10;
  if (count === 3) return 8;
  if (count === 2) return 5;
  return 0;
}

const BRANCH_OPTIONS: {
  id: string;
  ownerBranch: "Port Baku" | "Nərimanov" | "Gənclik";
  label: Record<Lang, string>;
}[] = [
  {
    id: "port-baku",
    ownerBranch: "Port Baku",
    label: {
      az: "Rosēa Port Baku",
      ru: "Rosēa Port Baku",
      en: "Rosēa Port Baku",
      tr: "Rosēa Port Baku",
    },
  },
  {
    id: "narimanov",
    ownerBranch: "Nərimanov",
    label: {
      az: "Rosēa Nərimanov",
      ru: "Rosēa Нариманов",
      en: "Rosēa Narimanov",
      tr: "Rosēa Nerimanov",
    },
  },
  {
    id: "ganjlik",
    ownerBranch: "Gənclik",
    label: {
      az: "Rosēa Gənclik",
      ru: "Rosēa Гянджлик",
      en: "Rosēa Ganjlik",
      tr: "Rosēa Gençlik",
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

const LANG_OPTIONS: { code: Lang; label: string }[] = [
  { code: "az", label: "AZ" },
  { code: "ru", label: "RU" },
  { code: "en", label: "EN" },
  { code: "tr", label: "TR" },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-1",
    q: {
      az: "01 · Rosēa salonlarının neçə filialı var və harada yerləşir?",
      ru: "01 · Сколько филиалов у салонов Rosēa и где они находятся?",
      en: "01 · How many Rosēa salon branches are there and where are they located?",
      tr: "01 · Rosēa salonlarının kaç şubesi var ve nerelerde bulunuyor?",
    },
    a: {
      az: "Rosēa-nın Port Baku, Nərimanov və Gənclik olmaqla 3 filialı var. Hər filialın öz mütəxəssisləri və xəritə üzərində dəqiq ünvanı mövcuddur.",
      ru: "У Rosēa 3 филиала — Порт Баку, Нариманов и Гянджлик. У каждого филиала своя команда мастеров и точный адрес на карте.",
      en: "Rosēa has 3 branches: Port Baku, Narimanov, and Ganjlik, each with its own dedicated specialists and map location.",
      tr: "Rosēa'nın Port Bakü, Nerimanov ve Gençlik olmak üzere 3 şubesi vardır; her şubenin kendi uzmanları ve harita konumu bulunur.",
    },
  },
  {
    id: "faq-2",
    q: {
      az: "02 · Rezervasiya etmək prosesi necə işləyir?",
      ru: "02 · Как устроен процесс онлайн-записи?",
      en: "02 · How does the booking process work?",
      tr: "02 · Rezervasyon süreci nasıl işler?",
    },
    a: {
      az: "Rezerv Et səhifəsində addım-addım xidmət, filial, mütəxəssis, qonaq sayı və real təqvimdən uyğun boş vaxtı seçərək rezervasiyanızı asanlıqla tamamlaya bilərsiniz.",
      ru: "На странице записи вы пошагово выбираете услугу, филиал, специалиста, число гостей и свободное время в реальном календаре.",
      en: "On the booking page, you choose your service, branch, specialist, guest count, and open slot on the live calendar step by step.",
      tr: "Rezervasyon sayfasında adım adım hizmet, şube, uzman, kişi sayısı ve canlı takvimden uygun saati seçerek randevu oluşturabilirsiniz.",
    },
  },
  {
    id: "faq-3",
    q: {
      az: "03 · Rezervasiyadan əvvəl bildiriş göndərilirmi?",
      ru: "03 · Отправляется ли напоминание до визита?",
      en: "03 · Is a reminder sent before the appointment?",
      tr: "03 · Randevudan önce bildirim gönderiliyor mu?",
    },
    a: {
      az: "Bəli, rezervasiya vaxtından 24 saat əvvəl e-poçt, WhatsApp və ya sayt daxili bildiriş sistemi vasitəsilə incə xatırlatma göndərilir.",
      ru: "Да, за 24 часа до визита отправляется напоминание по электронной почте, через WhatsApp или уведомление на сайте.",
      en: "Yes, a 24-hour reminder is sent via email, WhatsApp, or on-site notification ahead of your booking.",
      tr: "Evet, randevudan 24 saat önce e-posta, WhatsApp veya site içi bildirim üzerinden hatırlatma iletilir.",
    },
  },
  {
    id: "faq-4",
    q: {
      az: "04 · Rezervasiyanın vaxtını dəyişmək və ya ləğv etmək mümkündürmü?",
      ru: "04 · Можно ли перенести или отменить запись?",
      en: "04 · Can I reschedule or cancel a booking?",
      tr: "04 · Randevu saatini değiştirmek veya iptal etmek mümkün mü?",
    },
    a: {
      az: "Bəli, Hesabım / Rezervlərim bölməsindən aktiv rezervasiyanızın vaxtını rahatlıqla dəyişə və ya ləğv edə bilərsiniz.",
      ru: "Да, вы можете перенести время или отменить активную запись в разделе личного кабинета и ваших броней.",
      en: "Yes, you can reschedule or cancel an active booking directly from your account and bookings section.",
      tr: "Evet, hesabım ve rezervasyonlarım bölümünden aktif randevunuzun saatini değiştirebilir veya iptal edebilirsiniz.",
    },
  },
  {
    id: "faq-5",
    q: {
      az: "05 · Qrup (2, 3, 4 nəfər) endirimləri necə artan şəkildə tətbiq olunur?",
      ru: "05 · Как увеличиваются скидки для 2, 3 и 4 гостей?",
      en: "05 · How do multi-guest discounts increase for 2, 3, and 4 guests?",
      tr: "05 · 2, 3 ve 4 kişilik gruplarda indirim nasıl artar?",
    },
    a: {
      az: "İnsan sayı artdıqca qrup endirimi artır: 2 nəfər üçün 5%, 3 nəfər üçün 8%, 4 nəfər üçün 10% tətbiq olunur (ümumi faiz endirimi limiti 20%-dir).",
      ru: "С ростом числа гостей скидка увеличивается: 2 гостя — 5%, 3 гостя — 8%, 4 гостя — 10% (максимальный лимит общей скидки — 20%).",
      en: "Group discount grows with guest count: 2 guests get 5%, 3 guests get 8%, and 4 guests get 10% (up to a 20% total discount cap).",
      tr: "Kişi sayısı arttıkça grup indirimi artar: 2 kişi %5, 3 kişi %8, 4 kişi %10 indirim alır (toplam indirim sınırı %20'tir).",
    },
  },
  {
    id: "faq-6",
    q: {
      az: "06 · Ad günü (10%) və tələbə endirimi (5%) necə əldə edilir?",
      ru: "06 · Как получить скидку ко дню рождения (10%) и студенческую (5%)?",
      en: "06 · How do birthday (10%) and student (5%) discounts work?",
      tr: "06 · Doğum günü (%10) ve öğrenci (%5) indirimi nasıl alınır?",
    },
    a: {
      az: "Ad günü endirimi (10%) qeydiyyat zamanı qeyd etdiyiniz doğum tarixinə uyğun aktivləşir. Tələbə endirimi (5%) üçün isə tələbə kartının/vəsiqəsinin real şəkli yüklənməlidir.",
      ru: "Скидка ко дню рождения (10%) действует по дате рождения из профиля, а студенческая (5%) — при загрузке реального фото студенческого документа.",
      en: "The 10% birthday discount applies based on your registered birth date, while the 5% student discount requires uploading a real student ID photo.",
      tr: "%10 doğum günü indirimi kayıtlı doğum tarihine göre tanımlanır; %5 öğrenci indirimi için gerçek öğrenci belgesi/kartı fotoğrafı yüklenmelidir.",
    },
  },
  {
    id: "faq-7",
    q: {
      az: "07 · Silver, Gold və Diamond VIP kartların fərqi nədir?",
      ru: "07 · В чём разница между картами Silver, Gold и Diamond VIP?",
      en: "07 · What is the difference between Silver, Gold, and Diamond VIP cards?",
      tr: "07 · Silver, Gold ve Diamond VIP kartların farkı nedir?",
    },
    a: {
      az: "Silver (3 ay, 10% endirim), Gold (6 ay, 18% endirim) və Diamond (12 ay, 25% endirim) kartları fərqli müddət, öncəlik və əlavə üstünlüklər təqdim edir.",
      ru: "Карты Silver (3 мес., 10% скидка), Gold (6 мес., 18% скидка) и Diamond (12 мес., 25% скидка) отличаются сроком действия и привилегиями.",
      en: "Silver (3 mos, 10% off), Gold (6 mos, 18% off), and Diamond (12 mos, 25% off) differ in duration, priority, and perks.",
      tr: "Silver (3 ay, %10 indirim), Gold (6 ay, %18 indirim) ve Diamond (12 ay, %25 indirim) kartları süre ve ayrıcalık bakımından ayrılır.",
    },
  },
  {
    id: "faq-8",
    q: {
      az: "08 · Hədiyyə kartını kiməsə göndərərkən dizayn və mesaj seçə bilirəmmi?",
      ru: "08 · Можно ли выбрать дизайн и написать пожелание для подарочной карты?",
      en: "08 · Can I customize the design and message on a gift card?",
      tr: "08 · Hediye kartında tasarım seçip mesaj yazabilir miyim?",
    },
    a: {
      az: "Bəli, VIP & Hədiyyə Kartı səhifəsində müxtəlif zərif kart dizaynları, məbləğ seçimləri, alan şəxsin adı və şəxsi təbrik mesajı əlavə edə bilərsiniz.",
      ru: "Да, на странице карт доступны разные дизайны, выбор суммы, имя получателя и персональное поздравление.",
      en: "Yes, on the cards page you can pick a card design, preset or custom amount, recipient name, and personal greeting.",
      tr: "Evet, kartlar sayfasında tasarım seçebilir, tutar belirleyebilir, alıcı adını ve özel mesajınızı ekleyebilirsiniz.",
    },
  },
  {
    id: "faq-9",
    q: {
      az: "09 · Bonus xallar necə toplanır və nə üçün istifadə olunur?",
      ru: "09 · Как начисляются и тратятся бонусные баллы?",
      en: "09 · How are bonus points earned and used?",
      tr: "09 · Bonus puanlar nasıl kazanılır ve kullanılır?",
    },
    a: {
      az: "Xallar az-az (1–2 xal) yığılır və toplandıqca realistik manat endirimlərinə çevrilir: məsələn, 20 xal = 2 AZN, 35 xal = 4 AZN, 50 xal = 5 AZN və 75 xal = 8 AZN.",
      ru: "Баллы начисляются постепенно (1–2 балла) и превращаются в реалистичные скидки в манатах: например, 20 баллов = 2 AZN, 35 = 4 AZN, 50 = 5 AZN, 75 = 8 AZN.",
      en: "Points are earned gradually (1–2 points) and redeemed for realistic AZN discounts: e.g. 20 pts = 2 AZN, 35 pts = 4 AZN, 50 pts = 5 AZN, 75 pts = 8 AZN.",
      tr: "Puanlar az az (1–2 puan) birikir ve gerçekçi AZN indirimlerine dönüşür: örneğin 20 puan = 2 AZN, 35 puan = 4 AZN, 50 puan = 5 AZN, 75 puan = 8 AZN.",
    },
  },
  {
    id: "faq-10",
    q: {
      az: "10 · Mütəxəssislər və xidmətlər üzrə axtarış/filtr necə aparılır?",
      ru: "10 · Как работает фильтрация услуг и специалистов?",
      en: "10 · How can I filter services and specialists?",
      tr: "10 · Hizmet ve uzman filtreleme nasıl çalışır?",
    },
    a: {
      az: "Xidmətlər və Mütəxəssislər səhifələrində qiymət aralığı, müddət, filial və kateqoriya üzrə filtrləmə edə, bəyəndiyiniz xidmətləri Sevimlilərim bölməsində saxlaya bilərsiniz.",
      ru: "На страницах услуг и мастеров доступны фильтры по цене, длительности, филиалу и категории, а также список избранного.",
      en: "Services and Specialists pages let you filter by price range, duration, branch, and category, and save favorites.",
      tr: "Hizmetler ve Uzmanlar sayfalarında fiyat, süre, şube ve kategoriye göre filtreleme yapabilir, favorilerinizi kaydedebilirsiniz.",
    },
  },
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
    book: string;
    heroEyebrow: string;
    heroPhraseLeft: string;
    heroPhraseStar: string;
    heroPhraseRight: string;
    heroSub: string;
    guidePhraseLeft: string;
    guidePhraseStar: string;
    guidePhraseRight: string;
    guideSub: string;
    toolsPhraseLeft: string;
    toolsPhraseStar: string;
    toolsPhraseRight: string;
    toolsSub: string;
    basePriceLabel: string;
    selectedVipLabel: string;
    guestsLabel: string;
    specialDiscountLabel: string;
    finalPriceLabel: string;
    earnedPointsLabel: string;
    sendToBookingBtn: string;
    vipGuidePhraseLeft: string;
    vipGuidePhraseStar: string;
    vipGuidePhraseRight: string;
    vipGuideSub: string;
    applyTierBtn: string;
    activeTierBadge: string;
    feedbackBtnLabel: string;
    feedbackTitle: string;
    feedbackDesc: string;
    feedbackNamePlaceholder: string;
    feedbackBranchLabel: string;
    feedbackRatingLabel: string;
    feedbackTextPlaceholder: string;
    feedbackSendBtn: string;
    feedbackSentMsg: string;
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
    account: "Hesabım",
    book: "Rezerv Et",
    heroEyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Zərif Bələdçi",
    heroPhraseStar: "✦",
    heroPhraseRight: "Suallar & Büdcə",
    heroSub:
      "Tez-tez verilən 10 sualın aydın cavabları və səfər büdcənizi, VIP/artan qrup endirimlərini və ölçülü bonus xalları zümrüd, şampan və qızıl harmoniyasında hesablayan bələdçi.",
    guidePhraseLeft: "Tez-Tez Verilən",
    guidePhraseStar: "✦",
    guidePhraseRight: "Suallar",
    guideSub: "Cavabı açmaq və işıq dalğasını görmək üçün sual kartına klikləyin.",
    toolsPhraseLeft: "Səfər",
    toolsPhraseStar: "✦",
    toolsPhraseRight: "Kalkulyatoru",
    toolsSub: `Saat endirimi (5%–8%) Rezerv Et kalendarında seçilən saata görə bilinir; VIP kartı sağ bələdçidən seçin, burada insan sayına görə artan qrup endirimi (2 nəfər -5%, 3 nəfər -8%, 4 nəfər -10%) və xüsusi endirimlə (5% / 10%, maks. ${MAX_DISCOUNT_PCT}%) hesablayın.`,
    basePriceLabel: "Xidmət məbləği (AZN)",
    selectedVipLabel: "Aktiv VIP Kart (sağ bələdçidən seçilir)",
    guestsLabel: "İnsan sayı (artan qrup endirimi)",
    specialDiscountLabel: "Ad günü (10%) / Tələbə endirimi (5%)",
    finalPriceLabel: "Təxmini yekun məbləğ",
    earnedPointsLabel: "Bonus xal",
    sendToBookingBtn: "Rezervasiyaya Keç",
    vipGuidePhraseLeft: "VIP Kart",
    vipGuidePhraseStar: "✦",
    vipGuidePhraseRight: "Bələdçisi",
    vipGuideSub:
      "Səviyyəni seçərək endirim faizini və ölçülü bonus xalı bir kliklə kalkulyatora ötürün.",
    applyTierBtn: "Kalkulyatorda Seç",
    activeTierBadge: "Seçilib",
    feedbackBtnLabel: "+ Rəy",
    feedbackTitle: "Salamlar & Rəyiniz",
    feedbackDesc: "Bələdçi, suallar və filiallarımız haqqında fikrinizi paylaşın.",
    feedbackNamePlaceholder: "Adınız və Soyadınız",
    feedbackBranchLabel: "Filial seçin",
    feedbackRatingLabel: "Qiymət",
    feedbackTextPlaceholder: "Rəyinizi yazın...",
    feedbackSendBtn: "Göndər",
    feedbackSentMsg: "Təşəkkür edirik! Rəyiniz qeydə alındı və sahibkar panelinə göndərildi.",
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
    account: "Кабинет",
    book: "Записаться",
    heroEyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Изящный Гид",
    heroPhraseStar: "✦",
    heroPhraseRight: "Вопросы и Бюджет",
    heroSub:
      "10 частых вопросов с ответами и гид-калькулятор для оценки визита, VIP/растущих групповых скидок и умеренных бонусных баллов в гармонии изумруда, шампанского и золота.",
    guidePhraseLeft: "Частые",
    guidePhraseStar: "✦",
    guidePhraseRight: "Вопросы",
    guideSub: "Нажмите на карточку вопроса, чтобы раскрыть ответ с эффектом сияния.",
    toolsPhraseLeft: "Калькулятор",
    toolsPhraseStar: "✦",
    toolsPhraseRight: "Визита",
    toolsSub: `Скидка по времени (5%–8%) открывается в календаре записи; выберите VIP справа, а здесь укажите число гостей (2 чел. -5%, 3 чел. -8%, 4 чел. -10%) и спецскидку (5% / 10%, макс. ${MAX_DISCOUNT_PCT}%).`,
    basePriceLabel: "Стоимость услуги (AZN)",
    selectedVipLabel: "Активная VIP-карта (выбирается справа)",
    guestsLabel: "Число гостей (растущая скидка)",
    specialDiscountLabel: "Скидка ко дню рождения (10%) / студентам (5%)",
    finalPriceLabel: "Примерная сумма",
    earnedPointsLabel: "Бонусные баллы",
    sendToBookingBtn: "Перейти к записи",
    vipGuidePhraseLeft: "VIP",
    vipGuidePhraseStar: "✦",
    vipGuidePhraseRight: "Карты",
    vipGuideSub:
      "Выберите уровень карты, чтобы применить скидку и умеренные баллы в калькуляторе.",
    applyTierBtn: "Применить",
    activeTierBadge: "Выбрано",
    feedbackBtnLabel: "+ Отзыв",
    feedbackTitle: "Ваш Отзыв",
    feedbackDesc: "Оставьте короткий отзыв о гиде и филиалах.",
    feedbackNamePlaceholder: "Ваше имя и фамилия",
    feedbackBranchLabel: "Выберите филиал",
    feedbackRatingLabel: "Оценка",
    feedbackTextPlaceholder: "Напишите ваш отзыв...",
    feedbackSendBtn: "Отправить",
    feedbackSentMsg: "Спасибо! Ваш отзыв сохранён и передан владельцу.",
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
    account: "Account",
    book: "Book Now",
    heroEyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Refined Guide",
    heroPhraseStar: "✦",
    heroPhraseRight: "FAQ & Budget",
    heroSub:
      "Answers to 10 common questions and a guided calculator to estimate totals, VIP/increasing group discounts, and modest bonus points in emerald, champagne, and gold.",
    guidePhraseLeft: "Frequently Asked",
    guidePhraseStar: "✦",
    guidePhraseRight: "Questions",
    guideSub: "Click any question card to reveal its answer with a golden shimmer.",
    toolsPhraseLeft: "Visit",
    toolsPhraseStar: "✦",
    toolsPhraseRight: "Calculator",
    toolsSub: `Time-slot discounts (5%–8%) appear in the booking calendar; pick your VIP tier on the right and calculate with increasing group discounts (2 guests -5%, 3 guests -8%, 4 guests -10%) and special discounts (5% / 10%, max ${MAX_DISCOUNT_PCT}%) here.`,
    basePriceLabel: "Service price (AZN)",
    selectedVipLabel: "Active VIP Card (picked on the right)",
    guestsLabel: "Number of guests (tiered discount)",
    specialDiscountLabel: "Birthday (10%) / Student discount (5%)",
    finalPriceLabel: "Estimated total",
    earnedPointsLabel: "Bonus points",
    sendToBookingBtn: "Continue to Booking",
    vipGuidePhraseLeft: "VIP Tier",
    vipGuidePhraseStar: "✦",
    vipGuidePhraseRight: "Guide",
    vipGuideSub:
      "Pick a VIP tier to apply its discount percentage and modest point reward in one click.",
    applyTierBtn: "Select Tier",
    activeTierBadge: "Active",
    feedbackBtnLabel: "+ Review",
    feedbackTitle: "Greetings & Feedback",
    feedbackDesc: "Share a brief note about our guide or branches.",
    feedbackNamePlaceholder: "Your Full Name",
    feedbackBranchLabel: "Select branch",
    feedbackRatingLabel: "Rating",
    feedbackTextPlaceholder: "Write your feedback...",
    feedbackSendBtn: "Send",
    feedbackSentMsg: "Thank you! Your feedback has been recorded for the owner.",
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
    account: "Hesabım",
    book: "Rezerv Et",
    heroEyebrow: "ROSĒA BEAUTY & WELLNESS ATELIER",
    heroPhraseLeft: "Zarif Rehber",
    heroPhraseStar: "✦",
    heroPhraseRight: "Sorular & Bütçe",
    heroSub:
      "Sık sorulan 10 sorunun yanıtı ve toplam tutarı, VIP/artan grup indirimlerini ve ölçülü bonus puanları zümrüt, şampanya ve altın uyumunda hesaplayan rehber.",
    guidePhraseLeft: "Sıkça Sorulan",
    guidePhraseStar: "✦",
    guidePhraseRight: "Sorular",
    guideSub: "Yanıtı açmak ve işıltı dalgasını görmek için soru kartına tıklayın.",
    toolsPhraseLeft: "Ziyaret",
    toolsPhraseStar: "✦",
    toolsPhraseRight: "Hesaplayıcı",
    toolsSub: `Saat indirimi (%5–%8) rezervasyon takviminde belli olur; VIP kartı sağ rehberden seçin, burada kişi sayısına göre artan grup indirimi (2 kişi -%5, 3 kişi -%8, 4 kişi -%10) ve özel indirimle (%5 / %10, maks. %${MAX_DISCOUNT_PCT}) hesaplayın.`,
    basePriceLabel: "Hizmet tutarı (AZN)",
    selectedVipLabel: "Aktif VIP Kart (sağ rehberden seçilir)",
    guestsLabel: "Kişi sayısı (artan grup indirimi)",
    specialDiscountLabel: "Doğum günü (%10) / Öğrenci indirimi (%5)",
    finalPriceLabel: "Tahmini toplam",
    earnedPointsLabel: "Bonus puan",
    sendToBookingBtn: "Rezervasyona Geç",
    vipGuidePhraseLeft: "VIP Kart",
    vipGuidePhraseStar: "✦",
    vipGuidePhraseRight: "Rehberi",
    vipGuideSub:
      "Tek tıkla indirim oranını ve ölçülü puan kazancını hesaplayıcıya aktarmak için kart seçin.",
    applyTierBtn: "Kartı Seç",
    activeTierBadge: "Seçili",
    feedbackBtnLabel: "+ Yorum",
    feedbackTitle: "Selamlar & Yorumunuz",
    feedbackDesc: "Rehber ve şubelerimiz hakkında kısa görüşünüzü paylaşın.",
    feedbackNamePlaceholder: "Adınız ve Soyadınız",
    feedbackBranchLabel: "Şube seçin",
    feedbackRatingLabel: "Puan",
    feedbackTextPlaceholder: "Yorumunuzu yazın...",
    feedbackSendBtn: "Gönder",
    feedbackSentMsg: "Teşekkür ederiz! Yorumunuz kaydedildi ve sahibine iletildi.",
    footerText: "© 2026 Rosēa Beauty & Wellness Atelier",
  },
};

const VIP_TIER_CONFIG: Record<
  VipTierKey,
  {
    name: string;
    duration: Record<Lang, string>;
    perks: Record<Lang, string>;
    badgeText: Record<Lang, string>;
    discountPct: number;
    basePoints: number;
  }
> = {
  none: {
    name: "Standart",
    duration: {
      az: "Kart yoxdur",
      ru: "Без карты",
      en: "No card",
      tr: "Kartsız",
    },
    perks: {
      az: "Yalnız qrup (5%–10%) və xüsusi endirimlər (5% / 10%)",
      ru: "Только групповая (5%–10%) и спецскидки (5% / 10%)",
      en: "Group (5%–10%) & special offers (5% / 10%) only",
      tr: "Yalnız grup (%5–%10) ve özel indirimler (%5 / %10)",
    },
    badgeText: {
      az: "VIP Kart seçilməyib (0%)",
      ru: "VIP-карта не выбрана (0%)",
      en: "No VIP card selected (0%)",
      tr: "VIP kart seçilmedi (%0)",
    },
    discountPct: 0,
    basePoints: 1,
  },
  silver: {
    name: "Silver VIP",
    duration: {
      az: "3 ay müddət",
      ru: "Срок 3 мес.",
      en: "3 months validity",
      tr: "3 ay süre",
    },
    perks: {
      az: "10% endirim · ölçülü xal yığımı",
      ru: "10% скидка · умеренное начисление баллов",
      en: "10% discount · modest point accrual",
      tr: "%10 indirim · ölçülü puan kazanımı",
    },
    badgeText: {
      az: "Silver VIP · 3 ay (-10%)",
      ru: "Silver VIP · 3 мес. (-10%)",
      en: "Silver VIP · 3 mos (-10%)",
      tr: "Silver VIP · 3 ay (-%10)",
    },
    discountPct: 10,
    basePoints: 1,
  },
  gold: {
    name: "Gold VIP",
    duration: {
      az: "6 ay müddət",
      ru: "Срок 6 мес.",
      en: "6 months validity",
      tr: "6 ay süre",
    },
    perks: {
      az: "18% endirim · seçilmiş saat öncəliyi",
      ru: "18% скидка · приоритет в записи",
      en: "18% discount · booking priority",
      tr: "%18 indirim · randevu önceliği",
    },
    badgeText: {
      az: "Gold VIP · 6 ay (-18%)",
      ru: "Gold VIP · 6 мес. (-18%)",
      en: "Gold VIP · 6 mos (-18%)",
      tr: "Gold VIP · 6 ay (-%18)",
    },
    discountPct: 18,
    basePoints: 2,
  },
  diamond: {
    name: "Diamond VIP",
    duration: {
      az: "12 ay müddət",
      ru: "Срок 12 мес.",
      en: "12 months validity",
      tr: "12 ay süre",
    },
    perks: {
      az: "25% endirim · fərdi qayğı üstünlükləri",
      ru: "25% скидка · особые привилегии",
      en: "25% discount · signature privileges",
      tr: "%25 indirim · özel ayrıcalıklar",
    },
    badgeText: {
      az: "Diamond VIP · 12 ay (-25%)",
      ru: "Diamond VIP · 12 мес. (-25%)",
      en: "Diamond VIP · 12 mos (-25%)",
      tr: "Diamond VIP · 12 ay (-%25)",
    },
    discountPct: 25,
    basePoints: 2,
  },
};

const SPARKLE_DOTS = [
  { top: "14%", left: "9%", size: 7, delay: "0s" },
  { top: "28%", left: "86%", size: 9, delay: "1.2s" },
  { top: "54%", left: "4%", size: 6, delay: "2.1s" },
  { top: "68%", left: "92%", size: 8, delay: "0.7s" },
  { top: "84%", left: "18%", size: 7, delay: "2.8s" },
  { top: "42%", left: "95%", size: 6, delay: "1.8s" },
];

export default function GuideAndToolsPage() {
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [openFaqIds, setOpenFaqIds] = useState<string[]>(["faq-1"]);
  const [pulseFaqId, setPulseFaqId] = useState<string | null>("faq-1");
  const [calcPulseKey, setCalcPulseKey] = useState<number>(0);

  const [basePrice, setBasePrice] = useState<number>(80);
  const [vipTier, setVipTier] = useState<VipTierKey>("gold");
  const [guests, setGuests] = useState<number>(2);
  const [specialDiscount, setSpecialDiscount] = useState<number>(0);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [widgetPos, setWidgetPos] = useState<WidgetPos | null>(null);
  const [isWidgetDragging, setIsWidgetDragging] = useState(false);
  const [clientName, setClientName] = useState("");
  const [selectedBranchId, setSelectedBranchId] = useState("port-baku");
  const [rating, setRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedNote, setSubmittedNote] = useState(false);

  const widgetRef = useRef<HTMLButtonElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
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
      const saved = localStorage.getItem("rosea_lang") as Lang | null;
      if (saved && UI_TEXT[saved]) {
        setLang(saved);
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
          return;
        }
      }
    } catch {
      // ignore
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
    const onOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const handleLangChange = (next: Lang) => {
    setLang(next);
    setLangOpen(false);
    try {
      localStorage.setItem("rosea_lang", next);
    } catch {
      // ignore
    }
  };

  const triggerCalcPulse = () => {
    setCalcPulseKey((k) => k + 1);
  };

  const toggleFaq = (id: string) => {
    setPulseFaqId(id);
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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
  const vipInfo = VIP_TIER_CONFIG[vipTier];
  const groupDiscount = getGroupDiscountByGuests(guests);
  const totalDiscountPct = Math.min(
    MAX_DISCOUNT_PCT,
    vipInfo.discountPct + groupDiscount + specialDiscount
  );

  const rawGroupSubtotal = Math.max(0, basePrice) * Math.max(1, guests);
  const estimatedTotal = Math.round(
    rawGroupSubtotal * (1 - totalDiscountPct / 100)
  );
  const earnedPoints =
    estimatedTotal > 0
      ? estimatedTotal >= 70
        ? vipInfo.basePoints
        : 1
      : 0;

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    const branchObj =
      BRANCH_OPTIONS.find((b) => b.id === selectedBranchId) || BRANCH_OPTIONS[0];

    const record: OwnerReviewRecord = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourcePage: "/guide",
      sourceLabel: "Bələdçi",
      clientName: clientName.trim() || "Anonim Müştəri",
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

  const navLinks = [
    { href: "/", label: t.nav.home, tone: "nav-g-warm", active: false },
    { href: "/salons", label: t.nav.salons, tone: "nav-g-champagne", active: false },
    { href: "/services", label: t.nav.services, tone: "nav-g-sand", active: false },
    { href: "/specialists", label: t.nav.specialists, tone: "nav-g-champagne", active: false },
    { href: "/vip-cards", label: t.nav.cards, tone: "nav-g-warm", active: false },
    { href: "/guide", label: t.nav.guide, tone: "nav-g-sand", active: true },
    { href: "/contact", label: t.nav.contact, tone: "nav-g-champagne", active: false },
  ];

  const guideTiers: VipTierKey[] = ["silver", "gold", "diamond"];

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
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
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }

        @keyframes sparkleTwinkle {
          0%,
          100% {
            transform: scale(0.75) rotate(0deg);
            opacity: 0.25;
          }
          50% {
            transform: scale(1.35) rotate(45deg);
            opacity: 0.95;
          }
        }

        @keyframes auraDrift {
          0%,
          100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.55;
          }
          50% {
            transform: translate3d(28px, -20px, 0) scale(1.14);
            opacity: 0.9;
          }
        }

        @keyframes shimmerSweep {
          0%,
          62% {
            left: -120%;
          }
          100% {
            left: 155%;
          }
        }

        @keyframes fadeUpSoft {
          from {
            opacity: 0;
            transform: translateY(14px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes cardClickPop {
          0% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(222, 193, 136, 0.85), 0 14px 30px rgba(0, 0, 0, 0.22);
          }
          45% {
            transform: scale(1.02) translateY(-4px);
            box-shadow: 0 0 0 9px rgba(222, 193, 136, 0.3), 0 24px 44px rgba(198, 164, 103, 0.38);
          }
          100% {
            transform: scale(1) translateY(0);
            box-shadow: 0 0 0 1.5px rgba(222, 193, 136, 0.6), 0 16px 32px rgba(0, 0, 0, 0.24);
          }
        }

        @keyframes goldRingPulse {
          0%,
          100% {
            box-shadow: 0 10px 26px rgba(24, 58, 50, 0.32), 0 0 0 0 rgba(222, 193, 136, 0.48);
          }
          50% {
            box-shadow: 0 14px 30px rgba(24, 58, 50, 0.38), 0 0 0 8px rgba(222, 193, 136, 0.06);
          }
        }

        @keyframes badgeBounce {
          0% {
            transform: scale(0.88) translateY(3px);
          }
          60% {
            transform: scale(1.08) translateY(-2px);
          }
          100% {
            transform: scale(1) translateY(0);
          }
        }

        @keyframes goldShimmerWave {
          0%,
          100% {
            background-position: 0% center;
          }
          50% {
            background-position: 100% center;
          }
        }

        @keyframes activeNavGoldGlow {
          0%,
          100% {
            background-position: 0% center;
            box-shadow:
              0 0 16px rgba(235, 204, 138, 0.65),
              0 4px 14px rgba(0, 0, 0, 0.32),
              inset 0 1px 1px rgba(255, 255, 255, 0.75);
          }
          50% {
            background-position: 100% center;
            box-shadow:
              0 0 26px rgba(255, 232, 176, 0.95),
              0 6px 18px rgba(198, 164, 103, 0.58),
              inset 0 1px 2px rgba(255, 255, 255, 0.95);
          }
        }

        @keyframes starPulse {
          0%,
          100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.85;
          }
          50% {
            transform: scale(1.22) rotate(25deg);
            opacity: 1;
          }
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

        .rosea-header {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          z-index: 90;
          background: rgba(24, 58, 50, 0.96);
          backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(198, 164, 103, 0.36);
          padding: 14px 3.5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          box-shadow: 0 8px 26px rgba(0, 0, 0, 0.24);
        }

        .rosea-brand {
          font-family: var(--font-great-vibes), cursive;
          font-size: 2.35rem;
          color: var(--champagne);
          text-decoration: none;
          line-height: 1;
          white-space: nowrap;
          transition: transform 0.3s ease;
        }

        .rosea-brand:hover {
          transform: scale(1.04);
        }

        .rosea-brand span {
          color: var(--gold);
        }

        .rosea-nav ul {
          list-style: none;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .rosea-nav-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          text-decoration: none;
          font-family: var(--font-cormorant), serif;
          font-size: 1.08rem;
          font-weight: 700;
          letter-spacing: 0.3px;
          padding: 6px 14px;
          border-radius: 999px;
          white-space: nowrap;
          background: rgba(249, 247, 242, 0.04);
          border: 1px solid rgba(198, 164, 103, 0.26);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
          transition: all 0.32s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .rosea-nav-link:hover {
          transform: translateY(-2px);
          background: rgba(198, 164, 103, 0.16);
          border-color: var(--gold-soft);
          box-shadow: 0 6px 18px rgba(198, 164, 103, 0.24);
        }

        .rosea-nav-link:active {
          transform: translateY(0) scale(0.97);
        }

        .nav-g-warm {
          color: var(--gold-soft);
        }
        .nav-g-warm:hover {
          color: #fff2d4;
          background: rgba(198, 164, 103, 0.2);
          border-color: var(--gold-soft);
        }

        .nav-g-champagne {
          color: var(--champagne);
        }
        .nav-g-champagne:hover {
          color: var(--gold-soft);
        }

        .nav-g-sand {
          color: var(--sand-gold);
        }
        .nav-g-sand:hover {
          color: #fff4dc;
        }

        .rosea-nav-link.is-active {
          color: var(--emerald-deep);
          background: linear-gradient(
            120deg,
            #fff4d6 0%,
            var(--gold-soft) 35%,
            var(--gold) 65%,
            #fff6de 100%
          );
          background-size: 220% auto;
          border: 1.5px solid #fff5dc;
          transform: translateY(-1px);
          animation: activeNavGoldGlow 3s ease-in-out infinite;
        }

        .active-nav-star {
          font-size: 0.72rem;
          line-height: 1;
          color: var(--emerald-deep);
          animation: starPulse 2.4s ease-in-out infinite;
        }

        .rosea-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        .lang-wrap {
          position: relative;
        }

        .lang-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: linear-gradient(
            135deg,
            rgba(17, 42, 36, 0.95),
            rgba(24, 58, 50, 0.95)
          );
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 999px;
          color: var(--gold-soft);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 700;
          font-size: 0.78rem;
          letter-spacing: 0.8px;
          padding: 6px 12px;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 4px 12px rgba(0, 0, 0, 0.2);
          transition: all 0.28s ease;
        }

        .lang-btn:hover {
          border-color: var(--gold-soft);
          color: #fff3d6;
          box-shadow: 0 0 16px rgba(198, 164, 103, 0.28);
          transform: translateY(-1px);
        }

        .lang-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 78px;
          background: rgba(17, 42, 36, 0.98);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 14px;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.42);
          z-index: 120;
          animation: fadeUpSoft 0.2s ease both;
        }

        .lang-item {
          border: none;
          background: transparent;
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          font-weight: 600;
          font-size: 0.78rem;
          letter-spacing: 0.6px;
          padding: 6px 10px;
          border-radius: 9px;
          text-align: center;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .lang-item:hover {
          background: rgba(198, 164, 103, 0.16);
          color: var(--gold-soft);
        }

        .lang-item.selected {
          background: rgba(198, 164, 103, 0.24);
          color: #fff2d4;
          font-weight: 700;
        }

        .account-pill {
          text-decoration: none;
          font-size: 0.84rem;
          font-weight: 700;
          color: var(--emerald);
          background: var(--gold-soft);
          padding: 6px 14px;
          border-radius: 999px;
          white-space: nowrap;
          box-shadow: 0 4px 14px rgba(198, 164, 103, 0.28);
          transition: all 0.3s ease;
        }

        .account-pill:hover {
          background: var(--champagne);
          transform: translateY(-2px);
        }

        .mobile-toggle {
          display: none;
          background: var(--emerald-deep);
          border: 1px solid rgba(198, 164, 103, 0.5);
          border-radius: 8px;
          padding: 4px 10px;
          font-size: 1.2rem;
          color: var(--gold-soft);
          cursor: pointer;
        }

        .atelier-shimmer-hero {
          position: relative;
          display: inline-block;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.45rem, 4.6vw, 3.85rem);
          font-weight: 400;
          line-height: 1.15;
          padding: 0 18px 10px;
          background: linear-gradient(
            115deg,
            #183a32 0%,
            #7d5c20 28%,
            #c6a467 52%,
            #4b3713 76%,
            #183a32 100%
          );
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: goldShimmerWave 6s ease-in-out infinite;
        }

        .atelier-shimmer-hero::after {
          content: "";
          position: absolute;
          left: 6%;
          bottom: 0;
          width: 88%;
          height: 1.5px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(198, 164, 103, 0.85),
            #7d5c20,
            rgba(198, 164, 103, 0.85),
            transparent
          );
        }

        .atelier-shimmer-sec {
          position: relative;
          display: inline-block;
          font-family: var(--font-great-vibes), cursive;
          font-size: clamp(2.1rem, 3.8vw, 3.1rem);
          font-weight: 400;
          line-height: 1.15;
          padding: 0 14px 8px;
          background: linear-gradient(
            115deg,
            #f9f7f2 0%,
            #ebd098 30%,
            #c6a467 52%,
            #fff2d4 75%,
            #e6ca94 100%
          );
          background-size: 220% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: goldShimmerWave 6s ease-in-out infinite;
        }

        .atelier-shimmer-sec::after {
          content: "";
          position: absolute;
          left: 8%;
          bottom: 0;
          width: 84%;
          height: 1.5px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(230, 202, 148, 0.85),
            var(--gold),
            rgba(230, 202, 148, 0.85),
            transparent
          );
        }

        .star-ornament {
          font-family: var(--font-cormorant), serif;
          -webkit-text-fill-color: var(--gold);
          color: var(--gold);
          font-size: 0.56em;
          margin: 0 10px;
          display: inline-block;
          vertical-align: middle;
          animation: starPulse 3.2s ease-in-out infinite;
        }

        .star-ornament-light {
          font-family: var(--font-cormorant), serif;
          -webkit-text-fill-color: var(--gold-soft);
          color: var(--gold-soft);
          font-size: 0.56em;
          margin: 0 10px;
          display: inline-block;
          vertical-align: middle;
          animation: starPulse 3.2s ease-in-out infinite;
        }

        .guide-stage {
          position: relative;
          min-height: 100vh;
          background:
            radial-gradient(circle at 12% 14%, rgba(230, 216, 188, 0.2), transparent 46%),
            radial-gradient(circle at 88% 24%, rgba(198, 164, 103, 0.24), transparent 48%),
            radial-gradient(circle at 50% 85%, rgba(222, 193, 136, 0.14), transparent 52%),
            linear-gradient(160deg, var(--emerald-rich) 0%, var(--emerald) 48%, var(--emerald-deep) 100%);
          padding-top: 84px;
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
          width: 300px;
          height: 300px;
          top: 15%;
          left: 5%;
          background: radial-gradient(circle, rgba(230, 216, 188, 0.22), transparent 72%);
        }

        .ambient-orb.two {
          width: 360px;
          height: 360px;
          bottom: 14%;
          right: 5%;
          background: radial-gradient(circle, rgba(198, 164, 103, 0.24), transparent 72%);
          animation-delay: -4s;
        }

        .sparkle-star {
          position: fixed;
          border-radius: 2px;
          background: linear-gradient(135deg, var(--champagne), var(--gold-soft));
          box-shadow: 0 0 12px rgba(222, 193, 136, 0.75);
          pointer-events: none;
          z-index: 0;
          animation: sparkleTwinkle 3.8s ease-in-out infinite;
        }

        .guide-main {
          position: relative;
          z-index: 1;
          max-width: 1260px;
          margin: 0 auto;
          padding: 28px 4% 68px;
          display: flex;
          flex-direction: column;
          gap: 44px;
          animation: fadeUpSoft 0.45s ease both;
        }

        .guide-hero {
          position: relative;
          overflow: hidden;
          background: linear-gradient(
            135deg,
            rgba(249, 247, 242, 0.98) 0%,
            rgba(223, 208, 176, 0.95) 60%,
            rgba(230, 202, 148, 0.96) 100%
          );
          color: var(--ink-on-champagne);
          border: 1px solid rgba(198, 164, 103, 0.78);
          border-radius: 26px;
          padding: 32px 36px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          box-shadow: 0 22px 48px rgba(0, 0, 0, 0.3), 0 0 28px rgba(222, 193, 136, 0.16);
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease;
        }

        .guide-hero:hover {
          transform: translateY(-4px) scale(1.006);
          box-shadow: 0 28px 58px rgba(0, 0, 0, 0.36), 0 0 34px rgba(222, 193, 136, 0.25);
        }

        .guide-hero::after {
          content: "";
          position: absolute;
          top: -55%;
          left: -120%;
          width: 60%;
          height: 210%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.5),
            transparent
          );
          transform: rotate(22deg);
          animation: shimmerSweep 4.4s ease-in-out infinite;
          pointer-events: none;
        }

        .guide-eyebrow {
          font-size: 0.76rem;
          font-weight: 700;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: #7d5c20;
          margin-bottom: 8px;
        }

        .guide-hero-sub {
          font-size: 0.92rem;
          line-height: 1.65;
          color: var(--ink-muted-champagne);
          margin-top: 12px;
          max-width: 660px;
        }

        .hero-cta-btn {
          position: relative;
          z-index: 2;
          overflow: hidden;
          text-decoration: none;
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--champagne);
          border: 1px solid rgba(222, 193, 136, 0.78);
          padding: 12px 24px;
          border-radius: 999px;
          font-size: 0.84rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          animation: goldRingPulse 3s ease-in-out infinite;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease, filter 0.24s ease;
        }

        .hero-cta-btn:hover {
          transform: translateY(-3px) scale(1.04);
          filter: brightness(1.08);
          box-shadow: 0 16px 32px rgba(24, 58, 50, 0.44), 0 0 24px rgba(222, 193, 136, 0.48);
        }

        .sec-head {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .sec-sub {
          font-size: 0.86rem;
          color: var(--sand-gold);
        }

        .faq-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .faq-card {
          position: relative;
          overflow: hidden;
          background: linear-gradient(
            155deg,
            rgba(249, 247, 242, 0.96),
            rgba(223, 208, 176, 0.9)
          );
          color: var(--ink-on-champagne);
          border: 1px solid rgba(198, 164, 103, 0.58);
          border-radius: 20px;
          box-shadow: 0 14px 30px rgba(0, 0, 0, 0.22);
          transition: transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.26s ease, box-shadow 0.26s ease;
        }

        .faq-card:hover {
          transform: translateY(-4px) scale(1.012);
          border-color: var(--gold-soft);
          box-shadow: 0 22px 40px rgba(0, 0, 0, 0.3), 0 0 26px rgba(222, 193, 136, 0.28);
        }

        .faq-card.open {
          border-color: var(--gold-soft);
          box-shadow: 0 0 0 1.5px rgba(222, 193, 136, 0.68), 0 20px 38px rgba(0, 0, 0, 0.28);
        }

        .faq-card.clicked-pop {
          animation: cardClickPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .faq-btn {
          position: relative;
          z-index: 1;
          width: 100%;
          background: transparent;
          border: none;
          padding: 16px 18px;
          text-align: left;
          color: var(--emerald);
          font-size: 0.88rem;
          font-weight: 700;
          line-height: 1.45;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          transition: background 0.22s ease;
        }

        .faq-btn:hover {
          background: rgba(255, 255, 255, 0.24);
        }

        .faq-icon {
          width: 28px;
          height: 28px;
          border-radius: 999px;
          background: rgba(24, 58, 50, 0.12);
          color: var(--emerald);
          border: 1px solid rgba(24, 58, 50, 0.22);
          font-size: 1rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), background 0.24s ease, color 0.24s ease, box-shadow 0.24s ease;
        }

        .faq-card.open .faq-icon {
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--champagne);
          transform: rotate(180deg) scale(1.06);
        }

        .faq-answer {
          position: relative;
          z-index: 1;
          padding: 12px 18px 18px;
          font-size: 0.85rem;
          line-height: 1.65;
          color: var(--ink-muted-champagne);
          border-top: 1px solid rgba(24, 58, 50, 0.16);
          background: rgba(255, 255, 255, 0.26);
          animation: fadeUpSoft 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .tools-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 22px;
          align-items: start;
        }

        .calc-panel {
          position: relative;
          overflow: hidden;
          background: linear-gradient(
            155deg,
            rgba(249, 247, 242, 0.96),
            rgba(223, 208, 176, 0.9)
          );
          color: var(--ink-on-champagne);
          border: 1px solid rgba(198, 164, 103, 0.72);
          border-radius: 24px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          gap: 18px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.26);
        }

        .two-col {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .champagne-label {
          display: block;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.4px;
          color: var(--emerald);
          margin-bottom: 6px;
        }

        .champagne-input,
        .champagne-select {
          width: 100%;
          background: rgba(251, 249, 245, 0.84);
          color: var(--emerald-deep);
          border: 1px solid rgba(24, 58, 50, 0.25);
          border-radius: 12px;
          padding: 10px 13px;
          font-size: 0.86rem;
          font-weight: 600;
          outline: none;
        }

        .active-vip-readout {
          background: rgba(251, 249, 245, 0.72);
          border: 1px dashed rgba(24, 58, 50, 0.35);
          border-radius: 12px;
          padding: 10px 13px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          font-size: 0.83rem;
          font-weight: 700;
          color: var(--emerald);
        }

        .pills-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .guest-pill {
          border: 1px solid rgba(24, 58, 50, 0.3);
          background: rgba(251, 249, 245, 0.74);
          color: var(--emerald);
          border-radius: 999px;
          padding: 7px 14px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
        }

        .guest-pill.active {
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--champagne);
          border-color: var(--gold-soft);
        }

        .emerald-summary {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, var(--emerald), var(--emerald-deep));
          color: var(--champagne);
          border: 1px solid rgba(222, 193, 136, 0.68);
          border-radius: 18px;
          padding: 18px;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 14px;
        }

        .summary-caption {
          font-size: 0.73rem;
          color: var(--gold-soft);
          font-weight: 600;
        }

        .summary-value {
          font-family: var(--font-cormorant), serif;
          font-size: 1.82rem;
          font-weight: 700;
          color: var(--champagne);
          margin-top: 2px;
          display: inline-block;
          animation: badgeBounce 0.38s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .vip-guide-panel {
          position: relative;
          overflow: hidden;
          background: linear-gradient(155deg, var(--emerald-rich), var(--emerald-deep));
          color: var(--champagne);
          border: 1px solid rgba(198, 164, 103, 0.68);
          border-radius: 24px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.3);
        }

        .tier-guide-card {
          position: relative;
          overflow: hidden;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(198, 164, 103, 0.35);
          border-radius: 16px;
          padding: 14px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          transition: all 0.24s ease;
        }

        .tier-guide-card.selected {
          background: linear-gradient(
            135deg,
            rgba(249, 247, 242, 0.2),
            rgba(222, 193, 136, 0.16)
          );
          border-color: var(--gold-soft);
        }

        .tier-action-btn {
          border: 1px solid rgba(222, 193, 136, 0.65);
          background: linear-gradient(135deg, var(--champagne), var(--gold-soft));
          color: var(--emerald-deep);
          border-radius: 999px;
          padding: 6px 13px;
          font-size: 0.74rem;
          font-weight: 700;
          white-space: nowrap;
          cursor: pointer;
        }

        .tier-action-btn.is-active {
          background: var(--emerald);
          color: var(--gold-soft);
          border-color: var(--gold-soft);
        }

        .floating-review-btn {
          position: fixed;
          z-index: 140;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 10px 18px;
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
          font-size: 1.05rem;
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
          background: linear-gradient(
            145deg,
            rgba(24, 58, 50, 0.98) 0%,
            rgba(17, 42, 36, 0.99) 100%
          );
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
          font-size: 1rem;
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
          font-size: 1.9rem;
          font-weight: 700;
          color: var(--gold);
          margin-bottom: 4px;
          padding-right: 36px;
        }

        .feedback-desc {
          font-size: 0.88rem;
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

        .field-lbl {
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.7px;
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
          font-size: 0.88rem;
          font-weight: 600;
          outline: none;
        }

        .field-area {
          min-height: 88px;
          resize: vertical;
        }

        .branch-selector-grid,
        .stars-group {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .branch-choice-btn,
        .star-chip {
          padding: 8px 15px;
          border-radius: 999px;
          border: 1px solid var(--gold-soft);
          background: var(--sand-gold);
          color: var(--emerald-deep);
          font-size: 0.82rem;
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
          padding: 11px 28px;
          border-radius: 999px;
          border: none;
          background: linear-gradient(135deg, var(--gold-soft), var(--gold));
          color: var(--emerald-deep);
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
        }

        .sent-note {
          background: rgba(198, 164, 103, 0.22);
          border: 1px solid var(--gold);
          color: var(--champagne-warm);
          border-radius: 12px;
          padding: 10px 14px;
          font-size: 0.86rem;
        }

        .rosea-footer {
          position: relative;
          z-index: 1;
          border-top: 1px solid rgba(198, 164, 103, 0.4);
          background: var(--emerald-deep);
          color: var(--sand-gold);
          padding: 20px 4%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          flex-wrap: wrap;
          font-size: 0.82rem;
        }

        .rosea-footer-links {
          display: flex;
          gap: 20px;
        }

        .rosea-footer-links a {
          color: var(--gold-soft);
          text-decoration: none;
          font-weight: 600;
        }

        @media (max-width: 1180px) {
          .rosea-nav {
            display: none;
          }
          .rosea-nav.open {
            display: block;
            position: absolute;
            top: 100%;
            left: 0;
            width: 100%;
            background: var(--emerald);
            padding: 20px 6%;
            border-bottom: 1px solid rgba(198, 164, 103, 0.35);
          }
          .rosea-nav.open ul {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
          }
          .mobile-toggle {
            display: inline-block;
          }
          .faq-grid,
          .tools-grid,
          .two-col,
          .emerald-summary {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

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
              onClick={() => setLangOpen((p) => !p)}
              aria-label="Language"
            >
              <span>{lang.toUpperCase()}</span>
              <span>▾</span>
            </button>
            {langOpen && (
              <div className="lang-dropdown">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    className={`lang-item ${
                      lang === opt.code ? "selected" : ""
                    }`}
                    onClick={() => handleLangChange(opt.code)}
                  >
                    {opt.label}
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

      <div className="guide-stage">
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

        <main className="guide-main">
          <section className="guide-hero">
            <div>
              <div className="guide-eyebrow">{t.heroEyebrow}</div>
              <h1 className="atelier-shimmer-hero">
                <span>{t.heroPhraseLeft}</span>
                <span className="star-ornament">{t.heroPhraseStar}</span>
                <span>{t.heroPhraseRight}</span>
              </h1>
              <p className="guide-hero-sub">{t.heroSub}</p>
            </div>
            <Link href="/booking" className="hero-cta-btn">
              <span>{t.book}</span>
              <span>✦</span>
            </Link>
          </section>

          <section>
            <div className="sec-head">
              <h2 className="atelier-shimmer-sec">
                <span>{t.guidePhraseLeft}</span>
                <span className="star-ornament-light">{t.guidePhraseStar}</span>
                <span>{t.guidePhraseRight}</span>
              </h2>
              <p className="sec-sub">{t.guideSub}</p>
            </div>

            <div className="faq-grid">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqIds.includes(item.id);
                const isPopping = pulseFaqId === item.id;
                return (
                  <article
                    key={`${item.id}-${isPopping ? "pop" : "idle"}`}
                    className={`faq-card ${isOpen ? "open" : ""} ${
                      isPopping ? "clicked-pop" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="faq-btn"
                      onClick={() => toggleFaq(item.id)}
                    >
                      <span>{item.q[lang]}</span>
                      <span className="faq-icon">{isOpen ? "−" : "+"}</span>
                    </button>
                    {isOpen && <div className="faq-answer">{item.a[lang]}</div>}
                  </article>
                );
              })}
            </div>
          </section>

          <section>
            <div className="sec-head">
              <h2 className="atelier-shimmer-sec">
                <span>{t.toolsPhraseLeft}</span>
                <span className="star-ornament-light">{t.toolsPhraseStar}</span>
                <span>{t.toolsPhraseRight}</span>
              </h2>
              <p className="sec-sub">{t.toolsSub}</p>
            </div>

            <div className="tools-grid">
              <div className="calc-panel">
                <div className="two-col">
                  <div>
                    <label className="champagne-label" htmlFor="rosea-base-price">
                      {t.basePriceLabel}
                    </label>
                    <input
                      id="rosea-base-price"
                      type="number"
                      min={10}
                      className="champagne-input"
                      value={basePrice}
                      onChange={(e) => {
                        setBasePrice(Number(e.target.value) || 0);
                        triggerCalcPulse();
                      }}
                    />
                  </div>

                  <div>
                    <span className="champagne-label">{t.selectedVipLabel}</span>
                    <div className="active-vip-readout">
                      <span>{vipInfo.badgeText[lang]}</span>
                      {vipTier !== "none" && (
                        <button
                          type="button"
                          onClick={() => {
                            setVipTier("none");
                            triggerCalcPulse();
                          }}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#7c5d24",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            textDecoration: "underline",
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="champagne-label">{t.guestsLabel}</span>
                  <div className="pills-row">
                    {[1, 2, 3, 4].map((count) => {
                      const tierDisc = getGroupDiscountByGuests(count);
                      return (
                        <button
                          key={count}
                          type="button"
                          className={`guest-pill ${
                            guests === count ? "active" : ""
                          }`}
                          onClick={() => {
                            setGuests(count);
                            triggerCalcPulse();
                          }}
                        >
                          {count} nəfər
                          {tierDisc > 0 ? ` · -${tierDisc}%` : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    className="champagne-label"
                    htmlFor="rosea-special-disc"
                  >
                    {t.specialDiscountLabel}
                  </label>
                  <select
                    id="rosea-special-disc"
                    className="champagne-select"
                    value={specialDiscount}
                    onChange={(e) => {
                      setSpecialDiscount(Number(e.target.value));
                      triggerCalcPulse();
                    }}
                  >
                    <option value={0}>0%</option>
                    <option value={5}>5% (Tələbə)</option>
                    <option value={10}>10% (Ad günü)</option>
                  </select>
                </div>

                <div className="emerald-summary">
                  <div>
                    <span className="summary-caption">{t.finalPriceLabel}</span>
                    <div
                      key={`total-${calcPulseKey}-${estimatedTotal}`}
                      className="summary-value"
                    >
                      {estimatedTotal} AZN
                    </div>
                  </div>
                  <div>
                    <span className="summary-caption">
                      Ümumi endirim (maks. {MAX_DISCOUNT_PCT}%)
                    </span>
                    <div
                      key={`disc-${calcPulseKey}-${totalDiscountPct}`}
                      className="summary-value"
                    >
                      -{totalDiscountPct}%
                    </div>
                  </div>
                  <div>
                    <span className="summary-caption">{t.earnedPointsLabel}</span>
                    <div
                      key={`pts-${calcPulseKey}-${earnedPoints}`}
                      className="summary-value"
                    >
                      +{earnedPoints}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Link href="/booking" className="hero-cta-btn">
                    <span>{t.sendToBookingBtn}</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>

              <div className="vip-guide-panel">
                <div>
                  <h3 className="atelier-shimmer-sec">
                    <span>{t.vipGuidePhraseLeft}</span>
                    <span className="star-ornament-light">
                      {t.vipGuidePhraseStar}
                    </span>
                    <span>{t.vipGuidePhraseRight}</span>
                  </h3>
                  <p
                    style={{
                      fontSize: "0.84rem",
                      color: "var(--sand-gold)",
                      marginTop: 8,
                      lineHeight: 1.55,
                    }}
                  >
                    {t.vipGuideSub}
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {guideTiers.map((tierKey) => {
                    const info = VIP_TIER_CONFIG[tierKey];
                    const isSelected = vipTier === tierKey;
                    return (
                      <div
                        key={tierKey}
                        className={`tier-guide-card ${
                          isSelected ? "selected" : ""
                        }`}
                      >
                        <div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <strong
                              style={{
                                fontFamily: "var(--font-cormorant), serif",
                                fontSize: "1.25rem",
                                color: "var(--champagne)",
                              }}
                            >
                              {info.name}
                            </strong>
                            <span
                              style={{
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                color: "var(--gold-soft)",
                                background: "rgba(222, 193, 136, 0.14)",
                                padding: "2px 8px",
                                borderRadius: 999,
                              }}
                            >
                              -{info.discountPct}% · {info.duration[lang]}
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--sand-gold)",
                              marginTop: 4,
                            }}
                          >
                            {info.perks[lang]}
                          </div>
                        </div>

                        <button
                          type="button"
                          className={`tier-action-btn ${
                            isSelected ? "is-active" : ""
                          }`}
                          onClick={() => {
                            setVipTier(tierKey);
                            triggerCalcPulse();
                          }}
                        >
                          {isSelected ? `✦ ${t.activeTierBadge}` : t.applyTierBtn}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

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
              aria-label="Bağla"
            >
              ✕
            </button>

            <h2 className="feedback-title">{t.feedbackTitle}</h2>
            <p className="feedback-desc">{t.feedbackDesc}</p>

            <form className="feedback-form" onSubmit={handleFeedbackSubmit}>
              <div className="field-col">
                <label className="field-lbl">{t.feedbackNamePlaceholder}</label>
                <input
                  type="text"
                  className="field-ctrl"
                  placeholder={t.feedbackNamePlaceholder}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>

              <div className="field-col">
                <label className="field-lbl">{t.feedbackBranchLabel}</label>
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
                      {b.label[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-col">
                <label className="field-lbl">{t.feedbackRatingLabel}</label>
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
                  placeholder={t.feedbackTextPlaceholder}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  required
                />
              </div>

              {submittedNote && (
                <div className="sent-note">{t.feedbackSentMsg}</div>
              )}

              <button type="submit" className="send-btn">
                {t.feedbackSendBtn}
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="rosea-footer">
        <div>{t.footerText}</div>
        <div className="rosea-footer-links">
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram
          </a>
          <a
            href="https://www.facebook.com/"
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