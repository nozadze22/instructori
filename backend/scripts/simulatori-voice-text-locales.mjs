/** simulatori.ge event kind → voice text for ru / tr (mirrors simulatori-voice-text.mjs). */

const LOCALES = ['ru', 'tr'];

function templateRu(k) {
  const isSoon = k.includes('soon') && !k.includes('300m');
  const prefix = k.includes('300m')
    ? 'Через 300 метров '
    : isSoon
      ? 'Скоро '
      : '';
  const roundaboutPlace = isSoon
    ? 'на круговом движении'
    : 'на круговом перекрёстке';

  if (k.includes('move-straight')) {
    return 'До следующего указателя продолжайте движение прямо.';
  }
  if (k.includes('roundabout-straight')) {
    return `${prefix}${roundaboutPlace} проезжайте прямо.`;
  }
  if (k.includes('roundabout-left-left')) {
    return `${prefix}${roundaboutPlace} поверните налево и снова налево.`;
  }
  if (k.includes('roundabout-left')) {
    return `${prefix}${roundaboutPlace} поверните налево.`;
  }
  if (k.includes('roundabout-right')) {
    return `${prefix}${roundaboutPlace} поверните направо.`;
  }
  if (k.includes('turn-left-left')) {
    return `${prefix}поверните налево и снова налево.`;
  }
  if (k.includes('turn-left')) {
    return `${prefix}поверните налево.`;
  }
  if (k.includes('turn-right')) {
    return `${prefix}поверните направо.`;
  }
  return null;
}

function templateTr(k) {
  const isSoon = k.includes('soon') && !k.includes('300m');
  const prefix = k.includes('300m')
    ? '300 metre sonra '
    : isSoon
      ? 'Yakında '
      : '';
  const roundaboutPlace = isSoon ? 'dönel kavşakta' : 'dönel kavşakta';

  if (k.includes('move-straight')) {
    return 'Sonraki işarete kadar düz devam edin.';
  }
  if (k.includes('roundabout-straight')) {
    return `${prefix}${roundaboutPlace} düz gidin.`;
  }
  if (k.includes('roundabout-left-left')) {
    return `${prefix}${roundaboutPlace} sola dönün ve tekrar sola dönün.`;
  }
  if (k.includes('roundabout-left')) {
    return `${prefix}${roundaboutPlace} sola dönün.`;
  }
  if (k.includes('roundabout-right')) {
    return `${prefix}${roundaboutPlace} sağa dönün.`;
  }
  if (k.includes('turn-left-left')) {
    return `${prefix}sola dönün ve tekrar sola dönün.`;
  }
  if (k.includes('turn-left')) {
    return `${prefix}sola dönün.`;
  }
  if (k.includes('turn-right')) {
    return `${prefix}sağa dönün.`;
  }
  return null;
}

/** @param {string} kind @param {'ru'|'tr'} locale */
export function voiceFromKindForLocale(kind, locale) {
  const k = String(kind ?? '');
  if (!k) return null;
  if (locale === 'ru') return templateRu(k);
  if (locale === 'tr') return templateTr(k);
  return null;
}

export function voiceFromKindAllLocales(kind) {
  /** @type {Record<string, { voiceText: string }>} */
  const out = {};
  for (const locale of LOCALES) {
    const voiceText = voiceFromKindForLocale(kind, locale);
    if (voiceText) {
      out[locale] = { voiceText };
    }
  }
  return out;
}

/** Batumi route №3 manual steps (no simulatori kinds in seed data). */
export const BATUMI_MANUAL_STEP_I18N = {
  'შემდეგ მინიშნებამდე გთხოვთ იმოძრაოთ პირდაპირ': {
    ru: { voiceText: 'До следующего указателя продолжайте движение прямо.' },
    tr: { voiceText: 'Sonraki işarete kadar düz devam edin.' },
  },
  '300 მეტრში მოუხვიეთ მარჯვნივ.': {
    ru: { voiceText: 'Через 300 метров поверните направо.' },
    tr: { voiceText: '300 metre sonra sağa dönün.' },
  },
  'მალე მოუხვიეთ მარჯვნივ': {
    ru: { voiceText: 'Скоро поверните направо.' },
    tr: { voiceText: 'Yakında sağa dönün.' },
  },
  '300 მეტრში მოუხვიეთ მარცხნივ.': {
    ru: { voiceText: 'Через 300 метров поверните налево.' },
    tr: { voiceText: '300 metre sonra sola dönün.' },
  },
  'მოახლოვდით საწყის წერტილს. დაიწყეთ დაპარკინგება.': {
    ru: { voiceText: 'Приближайтесь к начальной точке. Начните парковку.' },
    tr: { voiceText: 'Başlangıç noktasına yaklaşın. Park etmeye başlayın.' },
  },
};

export const BATUMI_ROUTE_I18N = {
  'batumi-1': {
    ru: {
      title: 'Батуми — экзаменационный маршрут №1',
      description:
        'Официальный экзаменационный маршрут категории B. Геометрия карты и голосовые команды.',
    },
    tr: {
      title: 'Batumi — sınav güzergahı №1',
      description:
        'Resmi B sınıfı sınav güzergahı. Harita geometrisi ve sesli komutlar.',
    },
  },
  'batumi-2': {
    ru: {
      title: 'Батуми — экзаменационный маршрут №2',
      description:
        'Официальный экзаменационный маршрут категории B. Геометрия карты и голосовые команды.',
    },
    tr: {
      title: 'Batumi — sınav güzergahı №2',
      description:
        'Resmi B sınıfı sınav güzergahı. Harita geometrisi ve sesli komutlar.',
    },
  },
  'batumi-3': {
    ru: {
      title: 'Батуми — экзаменационный маршрут №3',
      description:
        'Официальный экзаменационный маршрут категории B. Геометрия карты и голосовые команды.',
    },
    tr: {
      title: 'Batumi — sınav güzergahı №3',
      description:
        'Resmi B sınıfı sınav güzergahı. Harita geometrisi ve sesli komutlar.',
    },
  },
};