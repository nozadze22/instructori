import {
  parseRouteI18n,
  parseRouteStepI18n,
  resolveStepVoiceText,
  routeSupportsContentLocales,
} from './route-i18n';

describe('route-i18n', () => {
  it('parses route bundle', () => {
    expect(
      parseRouteI18n({
        ru: { title: ' RU ', description: 'desc' },
        tr: { title: 'TR' },
        xx: { title: 'ignore' },
      }),
    ).toEqual({
      ru: { title: 'RU', description: 'desc' },
      tr: { title: 'TR' },
    });
  });

  it('resolves step voice by locale', () => {
    const step = {
      voiceText: 'ქართული',
      i18n: { ru: { voiceText: 'Русский' }, tr: { voiceText: 'Türkçe' } },
    };
    expect(resolveStepVoiceText(step, 'ka')).toBe('ქართული');
    expect(resolveStepVoiceText(step, 'ru')).toBe('Русский');
    expect(resolveStepVoiceText(step, 'tr')).toBe('Türkçe');
  });

  it('falls back to Georgian voice when locale missing', () => {
    expect(
      resolveStepVoiceText({ voiceText: 'ka only', i18n: {} }, 'ru'),
    ).toBe('ka only');
  });

  it('detects batumi source keys', () => {
    expect(routeSupportsContentLocales('batumi-1')).toBe(true);
    expect(routeSupportsContentLocales('tbilisi-1')).toBe(false);
  });

  it('parses step bundle', () => {
    expect(parseRouteStepI18n({ ru: { voiceText: ' A ' } })).toEqual({
      ru: { voiceText: 'A' },
    });
  });
});