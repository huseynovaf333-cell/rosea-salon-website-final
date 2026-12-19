"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

interface ActionFxState {
  id: string;
  key: number;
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
      ru: "Rosēa Порт Баку",
      en: "Rosēa Port Baku",
      tr: "Rosēa Port Bakü",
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

const ACTIVITY_TITLE: Record<Lang, (sourceLabel: string) => string> = {
  az: (sourceLabel) => `Yeni müştəri rəyi (${sourceLabel})`,
  ru: (sourceLabel) => `Новый отзыв клиента (${sourceLabel})`,
  en: (sourceLabel) => `New client review (${sourceLabel})`,
  tr: (sourceLabel) => `Yeni müşteri yorumu (${sourceLabel})`,
};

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
          title: ACTIVITY_TITLE[record.lang](record.sourceLabel),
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
    currency: string;
    guestUnit: string;
    discountNone: string;
    discountStudent: string;
    discountBirthday: string;
    totalDiscountLabel: string;
    anonymousClient: string;
    closeAriaLabel: string;
    menuAriaLabel: string;
    langAriaLabel: string;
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
    currency: "AZN",
    guestUnit: "nəfər",
    discountNone: "0% · Endirim yoxdur",
    discountStudent: "5% · Tələbə endirimi",
    discountBirthday: "10% · Ad günü endirimi",
    totalDiscountLabel: "Ümumi endirim",
    anonymousClient: "Anonim Müştəri",
    closeAriaLabel: "Bağla",
    menuAriaLabel: "Menyu",
    langAriaLabel: "Dil seçimi",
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
    basePriceLabel: "Xidmət məbləği (AZN)",
    selectedVipLabel: "Aktiv VIP Kart",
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
    currency: "AZN",
    guestUnit: "чел.",
    discountNone: "0% · Без скидки",
    discountStudent: "5% · Студенческая",
    discountBirthday: "10% · День рождения",
    totalDiscountLabel: "Общая скидка",
    anonymousClient: "Анонимный клиент",
    closeAriaLabel: "Закрыть",
    menuAriaLabel: "Меню",
    langAriaLabel: "Выбор языка",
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
    basePriceLabel: "Стоимость услуги (AZN)",
    selectedVipLabel: "Активная VIP-карта",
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
    currency: "AZN",
    guestUnit: "guests",
    discountNone: "0% · No discount",
    discountStudent: "5% · Student",
    discountBirthday: "10% · Birthday",
    totalDiscountLabel: "Total discount",
    anonymousClient: "Anonymous Client",
    closeAriaLabel: "Close",
    menuAriaLabel: "Menu",
    langAriaLabel: "Language selector",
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
    basePriceLabel: "Service price (AZN)",
    selectedVipLabel: "Active VIP Card",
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
    currency: "AZN",
    guestUnit: "kişi",
    discountNone: "0% · İndirim yok",
    discountStudent: "5% · Öğrenci",
    discountBirthday: "10% · Doğum günü",
    totalDiscountLabel: "Toplam indirim",
    anonymousClient: "Anonim Müşteri",
    closeAriaLabel: "Kapat",
    menuAriaLabel: "Menü",
    langAriaLabel: "Dil seçimi",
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
    basePriceLabel: "Hizmet tutarı (AZN)",
    selectedVipLabel: "Aktif VIP Kart",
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
    name: Record<Lang, string>;
    duration: Record<Lang, string>;
    perks: Record<Lang, string>;
    badgeText: Record<Lang, string>;
    discountPct: number;
    basePoints: number;
  }
> = {
  none: {
    name: { az: "Standart", ru: "Стандарт", en: "Standard", tr: "Standart" },
    duration: { az: "Kart yoxdur", ru: "Без карты", en: "No card", tr: "Kartsız" },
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
    name: { az: "Silver VIP", ru: "Silver VIP", en: "Silver VIP", tr: "Silver VIP" },
    duration: { az: "3 ay müddət", ru: "Срок 3 мес.", en: "3 months validity", tr: "3 ay süre" },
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
    name: { az: "Gold VIP", ru: "Gold VIP", en: "Gold VIP", tr: "Gold VIP" },
    duration: { az: "6 ay müddət", ru: "Срок 6 мес.", en: "6 months validity", tr: "6 ay süre" },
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
    name: { az: "Diamond VIP", ru: "Diamond VIP", en: "Diamond VIP", tr: "Diamond VIP" },
    duration: { az: "12 ay müddət", ru: "Срок 12 мес.", en: "12 months validity", tr: "12 ay süre" },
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
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("az");
  const [langOpen, setLangOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [openFaqIds, setOpenFaqIds] = useState<string[]>([]);
  const [pulseFaqId, setPulseFaqId] = useState<string | null>(null);
  const [calcPulseKey, setCalcPulseKey] = useState<number>(0);
  const [calcGlow, setCalcGlow] = useState<boolean>(false);

  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const [actionFx, setActionFx] = useState<ActionFxState | null>(null);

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
  const pulseTimerRef = useRef<number | null>(null);
  const calcGlowTimerRef = useRef<number | null>(null);
  const actionFxTimerRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);
  const burstTimersRef = useRef<Set<number>>(new Set());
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
      x: Math.max(16, w - 122),
      y: Math.min(Math.max(116, Math.round(h * 0.44)), h - 94),
    });
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setWidgetPos((prev) => {
        if (!prev) return prev;
        const maxX = Math.max(12, window.innerWidth - 110);
        const maxY = Math.max(94, window.innerHeight - 72);
        return {
          x: Math.min(Math.max(12, prev.x), maxX),
          y: Math.min(Math.max(94, prev.y), maxY),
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

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      if (calcGlowTimerRef.current !== null) window.clearTimeout(calcGlowTimerRef.current);
      if (actionFxTimerRef.current !== null) window.clearTimeout(actionFxTimerRef.current);
      if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
      burstTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      burstTimersRef.current.clear();
    };
  }, []);

  const spawnBurst = (e: React.MouseEvent) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setBursts((prev) => [...prev.slice(-14), { id, x, y }]);
    const timer = window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
      burstTimersRef.current.delete(timer);
    }, 820);
    burstTimersRef.current.add(timer);
  };

  const triggerActionFx = (id: string) => {
    setActionFx({ id, key: Date.now() + Math.random() });
    if (actionFxTimerRef.current !== null) window.clearTimeout(actionFxTimerRef.current);
    actionFxTimerRef.current = window.setTimeout(() => {
      setActionFx(null);
    }, 860);
  };

  const handleLangChange = (next: Lang) => {
    triggerActionFx(`lang-${next}`);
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
    setCalcGlow(true);
    if (calcGlowTimerRef.current !== null) window.clearTimeout(calcGlowTimerRef.current);
    calcGlowTimerRef.current = window.setTimeout(() => {
      setCalcGlow(false);
    }, 700);
  };

  const toggleFaq = (id: string) => {
    triggerActionFx(`faq-${id}`);
    setPulseFaqId(id);
    if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setPulseFaqId((cur) => (cur === id ? null : cur));
    }, 680);
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAnimatedBookingNav = (
    e: React.MouseEvent<HTMLAnchorElement>,
    fxId: string
  ) => {
    e.preventDefault();
    triggerActionFx(fxId);
    if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
    navTimerRef.current = window.setTimeout(() => {
      router.push("/booking");
    }, 320);
  };

  const renderActionFx = (fxId: string) => {
    if (!actionFx || actionFx.id !== fxId) return null;
    return (
      <span key={actionFx.key} className="btn-click-fx" aria-hidden="true">
        <span className="btn-ripple" />
        <span className="btn-orb o1">✦</span>
        <span className="btn-orb o2">✦</span>
        <span className="btn-orb o3">✦</span>
        <span className="btn-orb o4">✦</span>
      </span>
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
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) st.moved = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const w = rect.width || 96;
    const h = rect.height || 52;
    const maxX = Math.max(10, window.innerWidth - w - 10);
    const maxY = Math.max(92, window.innerHeight - h - 10);
    setWidgetPos({
      x: Math.min(Math.max(10, st.originX + dx), maxX),
      y: Math.min(Math.max(92, st.originY + dy), maxY),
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
        window.localStorage.setItem(FEEDBACK_POS_STORAGE_KEY, JSON.stringify(widgetPos));
      } catch {
        // ignore
      }
    }
    if (!wasMoved) {
      triggerActionFx("feedback-open");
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
  const estimatedTotal = Math.round(rawGroupSubtotal * (1 - totalDiscountPct / 100));
  const earnedPoints =
    estimatedTotal > 0 ? (estimatedTotal >= 70 ? vipInfo.basePoints : 1) : 0;

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    triggerActionFx("feedback-send");

    const branchObj =
      BRANCH_OPTIONS.find((b) => b.id === selectedBranchId) || BRANCH_OPTIONS[0];

    const record: OwnerReviewRecord = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourcePage: "/guide",
      sourceLabel: t.nav.guide,
      clientName: clientName.trim() || t.anonymousClient,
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

  const faqRows: [FaqItem, FaqItem | undefined][] = [];
  for (let i = 0; i < FAQ_ITEMS.length; i += 2) {
    faqRows.push([FAQ_ITEMS[i], FAQ_ITEMS[i + 1]]);
  }

  return (
    <div
      className={`${cormorant.variable} ${greatVibes.variable} ${jakarta.variable}`}
      onClickCapture={spawnBurst}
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
          --gold-cream: #fff4d6;
          --ink-on-champagne: #183a32;
          --ink-muted-champagne: #2d4740;
        }

        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

        html, body {
          background-color: var(--emerald-deep);
          color: var(--champagne);
          font-family: var(--font-jakarta), sans-serif;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }

        /* 4-künclü ulduz partlayışı */
        .click-burst-overlay {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 999;
          overflow: hidden;
        }
        .burst-ring {
          position: fixed;
          width: 24px;
          height: 24px;
          margin: -12px 0 0 -12px;
          border-radius: 999px;
          border: 2px solid var(--gold-cream);
          box-shadow: 0 0 22px rgba(255, 244, 214, 0.9);
          animation: burstRingAnim 0.76s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }
        .burst-spark {
          position: fixed;
          font-size: 1.32rem;
          color: var(--gold-cream);
          text-shadow: 0 0 12px rgba(255, 244, 214, 0.98), 0 0 22px rgba(198, 164, 103, 0.85);
          transform: translate(-50%, -50%);
          animation: burstSparkAnim 0.8s cubic-bezier(0.14, 0.9, 0.25, 1) forwards;
        }
        .burst-spark.s1 { --tx: -48px; --ty: -42px; --r: -165deg; }
        .burst-spark.s2 { --tx: 48px; --ty: -42px; --r: 165deg; }
        .burst-spark.s3 { --tx: -46px; --ty: 46px; --r: -185deg; }
        .burst-spark.s4 { --tx: 46px; --ty: 46px; --r: 185deg; }

        @keyframes burstRingAnim {
          0% { transform: scale(0.2); opacity: 1; }
          100% { transform: scale(4.8); opacity: 0; }
        }
        @keyframes burstSparkAnim {
          0% { transform: translate(-50%, -50%) scale(0.35) rotate(0deg); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(1.48) rotate(var(--r)); opacity: 0; }
        }

        /* Element daxili dalğa + 4-künclü ulduzlar */
        .btn-click-fx {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          overflow: visible;
          pointer-events: none;
          z-index: 9;
        }
        .btn-ripple {
          position: absolute;
          inset: -3px;
          border-radius: inherit;
          border: 2px solid var(--gold-cream);
          box-shadow: 0 0 24px rgba(255, 244, 214, 0.95);
          animation: btnRippleWave 0.72s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .btn-orb {
          position: absolute;
          left: 50%;
          top: 50%;
          font-size: 1.05rem;
          color: var(--gold-cream);
          text-shadow: 0 0 12px #fff4d6;
          animation: btnOrbFly 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .btn-orb.o1 { --ox: -44px; --oy: -24px; --orot: -150deg; }
        .btn-orb.o2 { --ox: 44px; --oy: -24px; --orot: 150deg; }
        .btn-orb.o3 { --ox: -40px; --oy: 28px; --orot: -170deg; }
        .btn-orb.o4 { --ox: 40px; --oy: 28px; --orot: 170deg; }

        @keyframes btnRippleWave {
          0% { transform: scale(0.65); opacity: 1; }
          100% { transform: scale(2.15); opacity: 0; }
        }
        @keyframes btnOrbFly {
          0% { transform: translate(-50%, -50%) scale(0.3) rotate(0deg); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--ox)), calc(-50% + var(--oy))) scale(1.5) rotate(var(--orot)); opacity: 0; }
        }

        @keyframes sparkleTwinkle { 0%, 100% { transform: scale(0.75) rotate(0deg); opacity: 0.25; } 50% { transform: scale(1.42) rotate(45deg); opacity: 0.98; } }
        @keyframes auraDrift { 0%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.55; } 50% { transform: translate3d(32px, -22px, 0) scale(1.16); opacity: 0.95; } }
        @keyframes shimmerSweep { 0%, 58% { left: -120%; } 100% { left: 155%; } }
        @keyframes fadeUpSoft { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes faqSheenSweep {
          0% { transform: translateX(-140%) skewX(-20deg); opacity: 0; }
          25% { opacity: 0.95; }
          100% { transform: translateX(265%) skewX(-20deg); opacity: 0; }
        }
        @keyframes goldRingPulse { 0%, 100% { box-shadow: 0 12px 28px rgba(24, 58, 50, 0.34), 0 0 0 0 rgba(230, 202, 148, 0.65); } 50% { box-shadow: 0 18px 36px rgba(24, 58, 50, 0.48), 0 0 0 11px rgba(230, 202, 148, 0.08); } }
        @keyframes badgeBounce { 0% { transform: scale(0.84) translateY(4px); } 55% { transform: scale(1.12) translateY(-3px); } 100% { transform: scale(1) translateY(0); } }
        @keyframes goldShimmerWave { 0%, 100% { background-position: 0% center; } 50% { background-position: 100% center; } }
        @keyframes activeNavGoldGlow { 0%, 100% { background-position: 0% center; box-shadow: 0 0 18px rgba(235, 204, 138, 0.68); } 50% { background-position: 100% center; box-shadow: 0 0 30px rgba(255, 232, 176, 1); } }
        @keyframes starPulse { 0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.85; } 50% { transform: scale(1.28) rotate(30deg); opacity: 1; } }
        @keyframes popIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes calcUpdatePulse {
          0% { box-shadow: 0 0 0 0 rgba(255, 244, 214, 0.95), 0 22px 46px rgba(0, 0, 0, 0.35); }
          55% { box-shadow: 0 0 0 15px rgba(230, 202, 148, 0.3), 0 28px 56px rgba(198, 164, 103, 0.52); }
          100% { box-shadow: 0 0 0 0 rgba(230, 202, 148, 0), 0 22px 46px rgba(0, 0, 0, 0.3); }
        }
        @keyframes borderBreath {
          0%, 100% { border-color: rgba(230, 202, 148, 0.72); }
          50% { border-color: rgba(255, 244, 214, 1); }
        }
        @keyframes floatPulse {
          0%, 100% { box-shadow: 0 12px 28px rgba(17, 42, 36, 0.45), 0 0 0 0 rgba(230, 202, 148, 0.55); }
          50% { box-shadow: 0 16px 34px rgba(17, 42, 36, 0.55), 0 0 0 9px rgba(230, 202, 148, 0); }
        }

        .rosea-header { position: fixed; top: 0; left: 0; width: 100%; z-index: 90; background: rgba(24, 58, 50, 0.96); backdrop-filter: blur(14px); border-bottom: 1px solid rgba(198, 164, 103, 0.38); padding: 15px 3.5%; display: flex; align-items: center; justify-content: space-between; gap: 14px; }
        .rosea-brand { font-family: var(--font-great-vibes), cursive; font-size: 2.75rem; color: var(--champagne); text-decoration: none; line-height: 1; white-space: nowrap; flex-shrink: 0; transition: transform 0.25s ease, text-shadow 0.25s ease; }
        .rosea-brand:hover { transform: scale(1.05); text-shadow: 0 0 18px rgba(230, 202, 148, 0.7); }
        .rosea-brand span { color: var(--gold); }
        .rosea-nav ul { list-style: none; display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; }
        .rosea-nav-link { position: relative; display: inline-flex; align-items: center; gap: 7px; text-decoration: none; font-family: var(--font-cormorant), serif; font-size: 1.28rem; font-weight: 700; padding: 7px 16px; border-radius: 999px; white-space: nowrap; background: rgba(249, 247, 242, 0.04); border: 1px solid rgba(198, 164, 103, 0.28); transition: transform 0.24s ease, box-shadow 0.24s ease, border-color 0.24s ease; }
        .rosea-nav-link:hover { transform: translateY(-2px) scale(1.05); border-color: var(--gold-soft); box-shadow: 0 0 16px rgba(230, 202, 148, 0.42); }
        .nav-g-warm { color: var(--gold-soft); }
        .nav-g-champagne { color: var(--champagne); }
        .nav-g-sand { color: var(--sand-gold); }
        .rosea-nav-link.is-active { color: var(--emerald-deep); background: linear-gradient(120deg, #fff4d6 0%, var(--gold-soft) 45%, var(--gold) 100%); background-size: 220% auto; border: 1.5px solid #fff5dc; animation: activeNavGoldGlow 3s ease-in-out infinite; }
        .active-nav-star { font-size: 0.85rem; color: var(--emerald-deep); animation: starPulse 2.6s ease-in-out infinite; }

        .rosea-actions { display: flex; align-items: center; gap: 11px; flex-shrink: 0; }
        .lang-wrap { position: relative; }
        .lang-btn { position: relative; display: inline-flex; align-items: center; gap: 7px; background: var(--emerald-deep); border: 1px solid rgba(230, 202, 148, 0.55); border-radius: 999px; color: var(--gold-soft); font-weight: 700; font-size: 0.96rem; padding: 8px 15px; cursor: pointer; white-space: nowrap; transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .lang-btn:hover { transform: translateY(-2px); box-shadow: 0 0 16px rgba(230, 202, 148, 0.45); }
        .lang-dropdown { position: absolute; top: calc(100% + 8px); right: 0; min-width: 88px; background: rgba(17, 42, 36, 0.98); border: 1px solid rgba(230, 202, 148, 0.6); border-radius: 14px; padding: 6px; display: flex; flex-direction: column; gap: 3px; z-index: 120; box-shadow: 0 14px 28px rgba(0, 0, 0, 0.42); animation: popIn 0.18s ease; }
        .lang-item { position: relative; border: none; background: transparent; color: var(--champagne); font-weight: 600; font-size: 0.95rem; padding: 7px 12px; border-radius: 9px; cursor: pointer; transition: background 0.2s ease, transform 0.2s ease; }
        .lang-item:hover { background: rgba(198, 164, 103, 0.22); transform: translateX(2px); }
        .lang-item.selected { background: rgba(198, 164, 103, 0.3); color: #fff2d4; font-weight: 700; }
        .account-pill { position: relative; text-decoration: none; font-size: 1rem; font-weight: 700; color: var(--emerald); background: var(--gold-soft); padding: 8px 18px; border-radius: 999px; white-space: nowrap; transition: transform 0.22s ease, box-shadow 0.22s ease; }
        .account-pill:hover { transform: translateY(-2px) scale(1.06); box-shadow: 0 0 22px rgba(255, 244, 214, 0.8); }
        .mobile-toggle { display: none; background: var(--emerald-deep); border: 1px solid rgba(198, 164, 103, 0.5); border-radius: 10px; padding: 6px 13px; font-size: 1.35rem; color: var(--gold-soft); cursor: pointer; }

        .atelier-shimmer-hero { position: relative; display: inline-block; font-family: var(--font-great-vibes), cursive; font-size: clamp(3rem, 5.4vw, 4.55rem); font-weight: 400; line-height: 1.15; padding: 0 20px 12px; background: linear-gradient(115deg, #183a32 0%, #7d5c20 28%, #c6a467 52%, #4b3713 76%, #183a32 100%); background-size: 220% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: goldShimmerWave 6s ease-in-out infinite; }
        .atelier-shimmer-hero::after { content: ""; position: absolute; left: 6%; bottom: 0; width: 88%; height: 1.5px; background: linear-gradient(90deg, transparent, rgba(198, 164, 103, 0.85), #7d5c20, rgba(198, 164, 103, 0.85), transparent); }
        .atelier-shimmer-sec { position: relative; display: inline-block; font-family: var(--font-great-vibes), cursive; font-size: clamp(2.5rem, 4.2vw, 3.7rem); font-weight: 400; line-height: 1.15; padding: 0 14px 10px; background: linear-gradient(115deg, #f9f7f2 0%, #ebd098 30%, #c6a467 52%, #fff2d4 75%, #e6ca94 100%); background-size: 220% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: goldShimmerWave 6s ease-in-out infinite; white-space: nowrap; flex-shrink: 0; }
        .atelier-shimmer-sec::after { content: ""; position: absolute; left: 8%; bottom: 0; width: 84%; height: 1.5px; background: linear-gradient(90deg, transparent, rgba(230, 202, 148, 0.85), var(--gold), rgba(230, 202, 148, 0.85), transparent); }
        .atelier-shimmer-vip { position: relative; display: inline-block; max-width: 100%; font-family: var(--font-great-vibes), cursive; font-size: clamp(2.05rem, 3.1vw, 2.95rem); font-weight: 400; line-height: 1.18; padding: 0 10px 8px; background: linear-gradient(115deg, #f9f7f2 0%, #ebd098 30%, #c6a467 52%, #fff2d4 75%, #e6ca94 100%); background-size: 220% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: goldShimmerWave 6s ease-in-out infinite; white-space: nowrap; }
        .atelier-shimmer-vip::after { content: ""; position: absolute; left: 4%; bottom: 0; width: 92%; height: 1.5px; background: linear-gradient(90deg, transparent, rgba(230, 202, 148, 0.85), var(--gold), rgba(230, 202, 148, 0.85), transparent); }
        .star-ornament, .star-ornament-light { font-family: var(--font-cormorant), serif; color: var(--gold); -webkit-text-fill-color: var(--gold); font-size: 0.6em; margin: 0 10px; display: inline-block; vertical-align: middle; animation: starPulse 3.2s ease-in-out infinite; }

        .guide-stage { position: relative; min-height: 100vh; background: radial-gradient(circle at 12% 14%, rgba(230, 216, 188, 0.22), transparent 46%), radial-gradient(circle at 88% 24%, rgba(198, 164, 103, 0.28), transparent 48%), linear-gradient(160deg, var(--emerald-rich) 0%, var(--emerald) 48%, var(--emerald-deep) 100%); padding-top: 98px; }
        .ambient-orb { position: fixed; border-radius: 999px; pointer-events: none; z-index: 0; filter: blur(44px); animation: auraDrift 8.5s ease-in-out infinite; }
        .ambient-orb.one { width: 340px; height: 340px; top: 15%; left: 5%; background: radial-gradient(circle, rgba(230, 216, 188, 0.26), transparent 72%); }
        .ambient-orb.two { width: 400px; height: 400px; bottom: 14%; right: 5%; background: radial-gradient(circle, rgba(198, 164, 103, 0.28), transparent 72%); animation-delay: -4s; }
        .sparkle-star { position: fixed; border-radius: 2px; background: linear-gradient(135deg, var(--champagne), var(--gold-soft)); box-shadow: 0 0 14px rgba(255, 244, 214, 0.85); pointer-events: none; z-index: 0; animation: sparkleTwinkle 3.6s ease-in-out infinite; }

        .guide-main { position: relative; z-index: 1; max-width: 1340px; margin: 0 auto; padding: 34px 4% 78px; display: flex; flex-direction: column; gap: 52px; animation: fadeUpSoft 0.45s ease both; }

        .guide-hero { position: relative; overflow: hidden; background: linear-gradient(135deg, rgba(249, 247, 242, 0.98) 0%, rgba(223, 208, 176, 0.95) 60%, rgba(230, 202, 148, 0.96) 100%); color: var(--ink-on-champagne); border: 2px solid rgba(198, 164, 103, 0.88); border-radius: 28px; padding: 38px 42px; display: flex; align-items: center; justify-content: space-between; gap: 28px; flex-wrap: wrap; box-shadow: 0 24px 52px rgba(0, 0, 0, 0.34); }
        .guide-hero::after { content: ""; position: absolute; top: -55%; left: -120%; width: 60%; height: 210%; background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.58), transparent); transform: rotate(22deg); animation: shimmerSweep 4.2s ease-in-out infinite; pointer-events: none; }
        .guide-eyebrow { font-size: 0.98rem; font-weight: 700; letter-spacing: 2.6px; text-transform: uppercase; color: #7d5c20; margin-bottom: 10px; }
        .guide-hero-sub { font-size: 1.24rem; line-height: 1.72; color: var(--ink-muted-champagne); margin-top: 14px; max-width: 790px; font-weight: 500; }

        .hero-cta-btn { position: relative; z-index: 2; overflow: visible; text-decoration: none; background: linear-gradient(135deg, var(--emerald), var(--emerald-rich)); color: var(--champagne); border: 1.5px solid rgba(255, 244, 214, 0.95); padding: 15px 30px; border-radius: 999px; font-size: 1.12rem; font-weight: 700; display: inline-flex; align-items: center; gap: 10px; white-space: nowrap; flex-shrink: 0; animation: goldRingPulse 2.8s ease-in-out infinite; transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease; }
        .hero-cta-btn:hover { transform: translateY(-3px) scale(1.06); box-shadow: 0 18px 36px rgba(24, 58, 50, 0.5), 0 0 32px rgba(255, 244, 214, 0.8); }
        .hero-cta-btn:active { transform: scale(0.94); }

        .sec-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: nowrap;
          margin-bottom: 22px;
        }
        .sec-sub {
          font-size: 1.24rem;
          line-height: 1.5;
          color: var(--sand-gold);
          font-weight: 500;
          text-align: right;
          max-width: 560px;
        }

        .faq-rows { display: flex; flex-direction: column; gap: 12px; }
        .faq-row {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
          align-items: stretch;
        }
        .faq-card {
          position: relative;
          overflow: visible;
          min-width: 0;
          display: flex;
          flex-direction: column;
          background: linear-gradient(155deg, rgba(249, 247, 242, 0.98), rgba(223, 208, 176, 0.94));
          color: var(--ink-on-champagne);
          border: 1px solid rgba(198, 164, 103, 0.65);
          border-radius: 14px;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.18);
          transition: transform 0.24s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .faq-card:hover { transform: translateY(-2px); border-color: var(--gold-cream); box-shadow: 0 14px 28px rgba(0, 0, 0, 0.28), 0 0 22px rgba(230, 202, 148, 0.26); }
        .faq-card.row-open { border-color: rgba(230, 202, 148, 0.95); }
        .faq-card.is-pulsing::before {
          content: "";
          position: absolute;
          inset: 0;
          width: 52%;
          border-radius: 14px;
          background: linear-gradient(90deg, transparent, rgba(255, 252, 240, 0.85), transparent);
          pointer-events: none;
          z-index: 3;
          animation: faqSheenSweep 0.64s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .faq-btn {
          position: relative;
          width: 100%;
          min-height: 78px;
          background: transparent;
          border: none;
          padding: 13px 16px;
          text-align: left;
          color: var(--emerald);
          font-family: var(--font-cormorant), serif;
          font-size: 1.52rem;
          font-weight: 700;
          line-height: 1.38;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .faq-btn-label { position: relative; z-index: 1; min-width: 0; flex: 1; }
        .faq-icon {
          position: relative;
          z-index: 1;
          width: 32px;
          height: 32px;
          border-radius: 999px;
          background: rgba(24, 58, 50, 0.14);
          color: var(--emerald);
          border: 1px solid rgba(24, 58, 50, 0.32);
          font-size: 1.38rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), background 0.28s ease, color 0.28s ease, box-shadow 0.28s ease;
        }
        .faq-card.open .faq-icon {
          background: linear-gradient(135deg, var(--emerald), var(--emerald-rich));
          color: var(--gold-cream);
          box-shadow: 0 0 14px rgba(198, 164, 103, 0.65);
          transform: rotate(180deg) scale(1.08);
        }

        .faq-drawer {
          display: grid;
          grid-template-rows: 0fr;
          flex: 1 1 auto;
          border-radius: 0 0 14px 14px;
          overflow: hidden;
          transition: grid-template-rows 0.34s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .faq-card.row-open .faq-drawer {
          grid-template-rows: 1fr;
        }
        .faq-drawer-inner {
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .faq-answer {
          flex: 1 1 auto;
          padding: 12px 16px 15px;
          font-size: 1.18rem;
          line-height: 1.74;
          color: var(--ink-muted-champagne);
          border-top: 1px solid rgba(24, 58, 50, 0.15);
          background: rgba(255, 255, 255, 0.46);
        }
        .faq-answer-placeholder {
          flex: 1 1 auto;
          min-height: 86px;
          border-top: 1px solid rgba(24, 58, 50, 0.1);
          background: rgba(249, 247, 242, 0.56);
        }

        .tools-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
          align-items: stretch;
        }

        .calc-panel {
          position: relative;
          overflow: hidden;
          min-width: 0;
          height: 100%;
          background:
            radial-gradient(circle at 8% 6%, rgba(255, 244, 214, 0.58), transparent 36%),
            radial-gradient(circle at 95% 92%, rgba(198, 164, 103, 0.32), transparent 42%),
            linear-gradient(155deg, rgba(250, 247, 240, 0.99), rgba(225, 208, 172, 0.96));
          color: var(--ink-on-champagne);
          border: 1.5px solid var(--gold);
          border-radius: 22px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 18px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.28);
          animation: borderBreath 4.2s ease-in-out infinite;
          transition: transform 0.28s ease;
        }
        .calc-panel.is-pulsing {
          animation: calcUpdatePulse 0.68s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .calc-panel::after {
          content: "";
          position: absolute;
          top: -60%;
          left: -130%;
          width: 48%;
          height: 220%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
          transform: rotate(22deg);
          animation: shimmerSweep 4.6s ease-in-out infinite;
          pointer-events: none;
        }

        .two-col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
        .two-col > div { min-width: 0; }
        .champagne-label { display: block; font-size: 1.04rem; font-weight: 700; letter-spacing: 0.35px; color: var(--emerald); margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        .champagne-input { width: 100%; background: rgba(255, 253, 248, 0.95); color: var(--emerald-deep); border: 1.5px solid rgba(198, 164, 103, 0.85); border-radius: 14px; padding: 12px 16px; font-size: 1.18rem; font-weight: 700; outline: none; transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
        .champagne-input:focus { transform: translateY(-1px); border-color: var(--emerald); box-shadow: 0 0 0 3px rgba(198, 164, 103, 0.42); }

        .fancy-select-wrap { position: relative; }
        .fancy-select-wrap::after {
          content: "✦ ▾";
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 0.98rem;
          font-weight: 700;
          color: var(--emerald);
          pointer-events: none;
          transition: transform 0.22s ease;
        }
        .fancy-select-wrap:focus-within::after {
          transform: translateY(-50%) scale(1.18) rotate(12deg);
        }
        .champagne-select {
          appearance: none;
          width: 100%;
          background: linear-gradient(135deg, var(--champagne) 0%, var(--champagne-warm) 55%, var(--gold-soft) 100%);
          color: var(--emerald-deep);
          border: 1.6px solid var(--gold);
          border-radius: 14px;
          padding: 13px 64px 13px 18px;
          font-size: 1.18rem;
          font-weight: 700;
          outline: none;
          cursor: pointer;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          box-shadow: 0 6px 18px rgba(24, 58, 50, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.7);
          transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease;
        }
        .champagne-select:hover {
          transform: translateY(-2px);
          border-color: var(--emerald);
          box-shadow: 0 10px 24px rgba(198, 164, 103, 0.42);
        }
        .champagne-select option {
          background: var(--champagne);
          color: var(--emerald-deep);
          font-weight: 700;
        }

        .active-vip-readout { background: linear-gradient(135deg, rgba(255, 252, 244, 0.92), rgba(235, 219, 184, 0.72)); border: 1.5px solid var(--gold); border-radius: 14px; padding: 12px 14px; min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 1.06rem; font-weight: 700; color: var(--emerald); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .active-vip-readout > span { overflow: hidden; text-overflow: ellipsis; }

        .pills-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
        .guest-pill { position: relative; overflow: visible; border: 1.5px solid rgba(24, 58, 50, 0.34); background: rgba(255, 252, 245, 0.92); color: var(--emerald); border-radius: 999px; padding: 9px 8px; font-size: 0.94rem; font-weight: 700; white-space: nowrap; text-overflow: ellipsis; cursor: pointer; transition: transform 0.22s ease, box-shadow 0.22s ease; }
        .guest-pill:hover { transform: translateY(-2px) scale(1.03); box-shadow: 0 0 18px rgba(198, 164, 103, 0.55); }
        .guest-pill:active { transform: scale(0.94); }
        .guest-pill.active { background: linear-gradient(135deg, var(--emerald), var(--emerald-rich)); color: var(--gold-cream); border-color: var(--gold-soft); box-shadow: 0 8px 22px rgba(24, 58, 50, 0.38), 0 0 14px rgba(230, 202, 148, 0.45); }

        .emerald-summary { position: relative; overflow: hidden; background: linear-gradient(135deg, var(--emerald), var(--emerald-deep)); color: var(--champagne); border: 1.5px solid var(--gold-soft); border-radius: 18px; padding: 20px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; align-items: start; box-shadow: inset 0 1px 0 rgba(255, 244, 214, 0.28); }
        .emerald-summary > div { min-width: 0; }
        .summary-caption { display: block; font-size: 0.98rem; color: var(--gold-soft); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-height: 24px; line-height: 24px; }
        .summary-value { font-family: var(--font-cormorant), serif; font-size: 2.35rem; font-weight: 700; color: var(--gold-cream); margin-top: 4px; white-space: nowrap; display: inline-block; text-shadow: 0 0 14px rgba(255, 244, 214, 0.45); animation: badgeBounce 0.42s cubic-bezier(0.22, 1, 0.36, 1); }

        .vip-guide-panel {
          position: relative;
          overflow: hidden;
          min-width: 0;
          height: 100%;
          background: linear-gradient(155deg, var(--emerald-rich), var(--emerald-deep));
          color: var(--champagne);
          border: 1.5px solid var(--gold);
          border-radius: 22px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          gap: 24px;
          box-shadow: 0 20px 44px rgba(0, 0, 0, 0.28);
          animation: borderBreath 4.2s ease-in-out infinite;
        }
        .vip-guide-desc { font-size: 1.14rem; color: var(--sand-gold); margin-top: 8px; line-height: 1.52; }

        .tier-guide-list {
          display: flex;
          flex-direction: column;
          gap: 22px;
          flex: 1 1 auto;
          justify-content: space-between;
        }
        .tier-guide-card {
          position: relative;
          overflow: visible;
          background: rgba(249, 247, 242, 0.08);
          border: 1px solid rgba(230, 202, 148, 0.45);
          border-radius: 16px;
          padding: 16px 18px;
          min-height: 94px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          transition: transform 0.24s ease, border-color 0.24s ease, background 0.24s ease, box-shadow 0.24s ease;
        }
        .tier-guide-card > div:first-child { min-width: 0; flex: 1; }
        .tier-guide-card:hover { transform: translateX(4px); border-color: var(--gold-soft); box-shadow: 0 10px 24px rgba(0, 0, 0, 0.25), 0 0 18px rgba(230, 202, 148, 0.22); }
        .tier-guide-card.selected {
          background: linear-gradient(135deg, rgba(249, 247, 242, 0.18), rgba(222, 193, 136, 0.16));
          border-color: var(--gold-cream);
          box-shadow: 0 0 22px rgba(230, 202, 148, 0.28);
        }
        .tier-title { font-family: var(--font-cormorant), serif; font-size: 1.72rem; font-weight: 700; color: var(--champagne); line-height: 1.1; white-space: nowrap; }
        .tier-meta { font-size: 1.02rem; font-weight: 700; color: var(--gold-cream); background: rgba(222, 193, 136, 0.16); border: 1px solid rgba(230, 202, 148, 0.36); padding: 2px 10px; border-radius: 999px; white-space: nowrap; }
        .tier-perks { font-size: 1.12rem; color: var(--sand-gold); margin-top: 6px; line-height: 1.35; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; }
        .tier-action-btn { position: relative; overflow: visible; flex-shrink: 0; border: 1.5px solid var(--gold-cream); background: linear-gradient(135deg, var(--champagne), var(--gold-soft)); color: var(--emerald-deep); border-radius: 999px; padding: 10px 18px; font-size: 1.02rem; font-weight: 700; white-space: nowrap; cursor: pointer; transition: transform 0.22s ease, box-shadow 0.22s ease; }
        .tier-action-btn:hover { transform: translateY(-2px) scale(1.06); box-shadow: 0 0 22px rgba(255, 244, 214, 0.8); }
        .tier-action-btn:active { transform: scale(0.94); }
        .tier-action-btn.is-active { background: var(--emerald-deep); color: var(--gold-cream); border-color: var(--gold-cream); box-shadow: 0 0 16px rgba(230, 202, 148, 0.5); }

        .floating-review-btn { position: fixed; z-index: 140; display: inline-flex; align-items: center; gap: 7px; padding: 12px 22px; border-radius: 999px; border: 1.5px solid var(--gold-soft); background: linear-gradient(135deg, var(--champagne-warm) 0%, var(--sand-gold) 55%, var(--gold) 100%); color: var(--emerald-deep); font-family: var(--font-cormorant), serif; font-size: 1.38rem; font-weight: 700; white-space: nowrap; cursor: grab; touch-action: none; user-select: none; animation: floatPulse 3.2s ease-in-out infinite; transition: transform 0.2s ease; }
        .floating-review-btn:hover { transform: scale(1.07); }
        .feedback-modal-backdrop { position: fixed; inset: 0; z-index: 200; background: rgba(17, 42, 36, 0.78); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; padding: 22px; animation: popIn 0.2s ease; }
        .feedback-box { position: relative; width: 100%; max-width: 640px; max-height: 88vh; overflow-y: auto; background: linear-gradient(145deg, rgba(24, 58, 50, 0.99), rgba(17, 42, 36, 1)); color: var(--champagne-warm); border: 1.8px solid rgba(198, 164, 103, 0.85); border-radius: 26px; padding: 32px 34px; box-shadow: 0 28px 60px rgba(0, 0, 0, 0.55); }
        .close-modal-btn { position: absolute; top: 20px; right: 20px; width: 42px; height: 42px; border-radius: 50%; border: 1px solid rgba(198, 164, 103, 0.65); background: rgba(223, 208, 176, 0.14); color: var(--sand-gold); font-size: 1.3rem; font-weight: 700; cursor: pointer; transition: transform 0.22s ease, background 0.22s ease; }
        .close-modal-btn:hover { transform: rotate(90deg) scale(1.08); background: rgba(198, 164, 103, 0.28); }
        .feedback-title { font-family: var(--font-cormorant), serif; font-size: 2.55rem; font-weight: 700; color: var(--gold); margin-bottom: 6px; padding-right: 46px; }
        .feedback-desc { font-size: 1.18rem; line-height: 1.6; color: var(--sand-gold); margin-bottom: 20px; }
        .feedback-form { display: grid; grid-template-columns: 1fr; gap: 17px; }
        .field-col { display: flex; flex-direction: column; gap: 8px; }
        .field-lbl { font-size: 1.04rem; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; color: var(--sand-gold); }
        .field-ctrl, .field-area { width: 100%; background: linear-gradient(135deg, var(--sand-deep) 0%, var(--bronze-sand) 100%); border: 1.5px solid var(--gold); border-radius: 14px; padding: 13px 16px; color: var(--emerald-deep); font-size: 1.12rem; font-weight: 600; outline: none; transition: box-shadow 0.2s ease, border-color 0.2s ease; }
        .field-ctrl:focus, .field-area:focus { border-color: var(--gold-cream); box-shadow: 0 0 0 3px rgba(230, 202, 148, 0.38); }
        .field-area { min-height: 112px; resize: vertical; }
        .branch-selector-grid, .stars-group { display: flex; flex-wrap: wrap; gap: 10px; }
        .branch-choice-btn, .star-chip { position: relative; padding: 10px 18px; border-radius: 999px; border: 1px solid var(--gold-soft); background: var(--sand-gold); color: var(--emerald-deep); font-size: 1.04rem; font-weight: 700; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .branch-choice-btn:hover, .star-chip:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 0 14px rgba(230, 202, 148, 0.55); }
        .branch-choice-btn.active, .star-chip.active { background: linear-gradient(135deg, var(--gold-soft), var(--gold)); box-shadow: 0 0 16px rgba(255, 244, 214, 0.65); }
        .send-btn { position: relative; overflow: visible; justify-self: start; padding: 14px 34px; border-radius: 999px; border: 1.5px solid var(--gold-cream); background: linear-gradient(135deg, var(--gold-soft), var(--gold)); color: var(--emerald-deep); font-size: 1.16rem; font-weight: 700; cursor: pointer; transition: transform 0.22s ease, box-shadow 0.22s ease; }
        .send-btn:hover { transform: translateY(-2px) scale(1.05); box-shadow: 0 0 22px rgba(255, 244, 214, 0.78); }
        .sent-note { background: rgba(198, 164, 103, 0.24); border: 1px solid var(--gold); color: var(--champagne-warm); border-radius: 14px; padding: 14px 18px; font-size: 1.14rem; animation: popIn 0.25s ease; }

        .rosea-footer { position: relative; z-index: 1; border-top: 1px solid rgba(198, 164, 103, 0.42); background: var(--emerald-deep); color: var(--sand-gold); padding: 24px 4%; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; font-size: 1.14rem; }
        .rosea-footer-links { display: flex; gap: 22px; }
        .rosea-footer-links a { color: var(--gold-soft); text-decoration: none; font-weight: 600; transition: color 0.2s ease, text-shadow 0.2s ease; }
        .rosea-footer-links a:hover { color: var(--gold-cream); text-shadow: 0 0 12px rgba(255, 244, 214, 0.75); }

        @media (max-width: 1180px) {
          .rosea-nav { display: none; }
          .rosea-nav.open { display: block; position: absolute; top: 100%; left: 0; width: 100%; background: var(--emerald); padding: 20px 6%; border-bottom: 1px solid rgba(198, 164, 103, 0.35); }
          .rosea-nav.open ul { flex-direction: column; align-items: flex-start; gap: 10px; }
          .mobile-toggle { display: inline-block; }
          .sec-head { flex-wrap: wrap; }
          .sec-sub { text-align: left; max-width: none; }
          .faq-row, .tools-grid, .two-col, .emerald-summary { grid-template-columns: 1fr; }
          .pills-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
      `}</style>

      <div className="click-burst-overlay" aria-hidden="true">
        {bursts.map((b) => (
          <React.Fragment key={b.id}>
            <span className="burst-ring" style={{ left: `${b.x}px`, top: `${b.y}px` }} />
            <span className="burst-spark s1" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s2" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s3" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
            <span className="burst-spark s4" style={{ left: `${b.x}px`, top: `${b.y}px` }}>✦</span>
          </React.Fragment>
        ))}
      </div>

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
                  className={`rosea-nav-link ${item.tone} ${item.active ? "is-active" : ""}`}
                  onClick={() => {
                    triggerActionFx(`nav-${item.href}`);
                    setMenuOpen(false);
                  }}
                >
                  {renderActionFx(`nav-${item.href}`)}
                  {item.active && (
                    <span className="active-nav-star" aria-hidden="true">✦</span>
                  )}
                  <span style={{ position: "relative", zIndex: 1 }}>{item.label}</span>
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
              onClick={() => {
                triggerActionFx("lang-toggle");
                setLangOpen((p) => !p);
              }}
              aria-label={t.langAriaLabel}
            >
              {renderActionFx("lang-toggle")}
              <span style={{ position: "relative", zIndex: 1 }}>{lang.toUpperCase()}</span>
              <span style={{ position: "relative", zIndex: 1 }}>▾</span>
            </button>
            {langOpen && (
              <div className="lang-dropdown">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    className={`lang-item ${lang === opt.code ? "selected" : ""}`}
                    onClick={() => handleLangChange(opt.code)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/account"
            className="account-pill"
            onClick={() => triggerActionFx("account-pill")}
          >
            {renderActionFx("account-pill")}
            <span style={{ position: "relative", zIndex: 1 }}>{t.account}</span>
          </Link>

          <button
            type="button"
            className="mobile-toggle"
            onClick={() => {
              triggerActionFx("mobile-toggle");
              setMenuOpen((p) => !p);
            }}
            aria-label={t.menuAriaLabel}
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
            <Link
              href="/booking"
              className="hero-cta-btn"
              onClick={(e) => handleAnimatedBookingNav(e, "hero-book")}
            >
              {renderActionFx("hero-book")}
              <span style={{ position: "relative", zIndex: 1 }}>{t.book}</span>
              <span style={{ position: "relative", zIndex: 1 }}>✦</span>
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

            <div className="faq-rows">
              {faqRows.map(([leftItem, rightItem], rowIdx) => {
                const rowPair = [leftItem, rightItem].filter(Boolean) as FaqItem[];
                const rowIsOpen = rowPair.some((it) => openFaqIds.includes(it.id));

                return (
                  <div key={rowIdx} className="faq-row">
                    {rowPair.map((item) => {
                      const isOpen = openFaqIds.includes(item.id);
                      const isPulsing = pulseFaqId === item.id;
                      return (
                        <article
                          key={item.id}
                          className={`faq-card ${isOpen ? "open" : ""} ${rowIsOpen ? "row-open" : ""} ${isPulsing ? "is-pulsing" : ""}`}
                        >
                          <button
                            type="button"
                            className="faq-btn"
                            aria-expanded={isOpen}
                            onClick={() => toggleFaq(item.id)}
                          >
                            {renderActionFx(`faq-${item.id}`)}
                            <span className="faq-btn-label">{item.q[lang]}</span>
                            <span className="faq-icon">
                              {isOpen ? "−" : "+"}
                            </span>
                          </button>

                          <div className="faq-drawer">
                            <div className="faq-drawer-inner">
                              {isOpen ? (
                                <div className="faq-answer">{item.a[lang]}</div>
                              ) : (
                                <div className="faq-answer-placeholder" aria-hidden="true" />
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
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
            </div>

            <div className="tools-grid">
              <div className={`calc-panel ${calcGlow ? "is-pulsing" : ""}`}>
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  <div className="two-col">
                    <div>
                      <label className="champagne-label" htmlFor="rosea-base-price">
                        {t.basePriceLabel}
                      </label>
                      <input
                        id="rosea-base-price"
                        type="number"
                        min={0}
                        className="champagne-input"
                        value={basePrice}
                        onChange={(e) => {
                          setBasePrice(Math.max(0, Number(e.target.value) || 0));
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
                              triggerActionFx("clear-vip");
                              setVipTier("none");
                              triggerCalcPulse();
                            }}
                            style={{
                              position: "relative",
                              background: "transparent",
                              border: "none",
                              color: "#7c5d24",
                              fontSize: "1.08rem",
                              fontWeight: 700,
                              cursor: "pointer",
                              textDecoration: "underline",
                              flexShrink: 0,
                            }}
                          >
                            {renderActionFx("clear-vip")}
                            <span style={{ position: "relative", zIndex: 1 }}>✕</span>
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
                            className={`guest-pill ${guests === count ? "active" : ""}`}
                            onClick={() => {
                              triggerActionFx(`guest-${count}`);
                              setGuests(count);
                              triggerCalcPulse();
                            }}
                          >
                            {renderActionFx(`guest-${count}`)}
                            <span style={{ position: "relative", zIndex: 1 }}>
                              {count} {t.guestUnit}
                              {tierDisc > 0 ? ` · -${tierDisc}%` : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="champagne-label" htmlFor="rosea-special-disc">
                      {t.specialDiscountLabel}
                    </label>
                    <div className="fancy-select-wrap">
                      <select
                        id="rosea-special-disc"
                        className="champagne-select"
                        value={specialDiscount}
                        onChange={(e) => {
                          triggerActionFx("special-disc");
                          setSpecialDiscount(Number(e.target.value));
                          triggerCalcPulse();
                        }}
                      >
                        <option value={0}>{t.discountNone}</option>
                        <option value={5}>{t.discountStudent}</option>
                        <option value={10}>{t.discountBirthday}</option>
                      </select>
                    </div>
                  </div>

                  <div className="emerald-summary">
                    <div>
                      <span className="summary-caption">{t.finalPriceLabel}</span>
                      <div
                        key={`total-${calcPulseKey}-${estimatedTotal}`}
                        className="summary-value"
                      >
                        {estimatedTotal} {t.currency}
                      </div>
                    </div>
                    <div>
                      <span className="summary-caption">
                        {t.totalDiscountLabel} ({MAX_DISCOUNT_PCT}%)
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
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Link
                    href="/booking"
                    className="hero-cta-btn"
                    onClick={(e) => handleAnimatedBookingNav(e, "calc-book")}
                  >
                    {renderActionFx("calc-book")}
                    <span style={{ position: "relative", zIndex: 1 }}>{t.sendToBookingBtn}</span>
                    <span style={{ position: "relative", zIndex: 1 }}>→</span>
                  </Link>
                </div>
              </div>

              <div className="vip-guide-panel">
                <div>
                  <h3 className="atelier-shimmer-vip">
                    <span>{t.vipGuidePhraseLeft}</span>
                    <span className="star-ornament-light">{t.vipGuidePhraseStar}</span>
                    <span>{t.vipGuidePhraseRight}</span>
                  </h3>
                  <p className="vip-guide-desc">{t.vipGuideSub}</p>
                </div>

                <div className="tier-guide-list">
                  {guideTiers.map((tierKey) => {
                    const info = VIP_TIER_CONFIG[tierKey];
                    const isSelected = vipTier === tierKey;
                    return (
                      <div
                        key={tierKey}
                        className={`tier-guide-card ${isSelected ? "selected" : ""}`}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "nowrap", overflow: "hidden" }}>
                            <strong className="tier-title">{info.name[lang]}</strong>
                            <span className="tier-meta">
                              -{info.discountPct}% · {info.duration[lang]}
                            </span>
                          </div>
                          <div className="tier-perks">{info.perks[lang]}</div>
                        </div>
                        <button
                          type="button"
                          className={`tier-action-btn ${isSelected ? "is-active" : ""}`}
                          onClick={() => {
                            triggerActionFx(`tier-${tierKey}`);
                            setVipTier(tierKey);
                            triggerCalcPulse();
                          }}
                        >
                          {renderActionFx(`tier-${tierKey}`)}
                          <span style={{ position: "relative", zIndex: 1 }}>
                            {isSelected ? `✦ ${t.activeTierBadge}` : t.applyTierBtn}
                          </span>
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
          {renderActionFx("feedback-open")}
          <span style={{ position: "relative", zIndex: 1 }}>{t.feedbackBtnLabel}</span>
        </button>
      )}

      {feedbackOpen && (
        <div
          className="feedback-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setFeedbackOpen(false)}
        >
          <div className="feedback-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="close-modal-btn"
              onClick={() => setFeedbackOpen(false)}
              aria-label={t.closeAriaLabel}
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
                      className={`branch-choice-btn ${selectedBranchId === b.id ? "active" : ""}`}
                      onClick={() => {
                        triggerActionFx(`branch-${b.id}`);
                        setSelectedBranchId(b.id);
                      }}
                    >
                      {renderActionFx(`branch-${b.id}`)}
                      <span style={{ position: "relative", zIndex: 1 }}>{b.label[lang]}</span>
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
                      onClick={() => {
                        triggerActionFx(`rating-${num}`);
                        setRating(num);
                      }}
                    >
                      {renderActionFx(`rating-${num}`)}
                      <span style={{ position: "relative", zIndex: 1 }}>{num} ★</span>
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
                {renderActionFx("feedback-send")}
                <span style={{ position: "relative", zIndex: 1 }}>{t.feedbackSendBtn}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="rosea-footer">
        <div>{t.footerText}</div>
        <div className="rosea-footer-links">
          <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">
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