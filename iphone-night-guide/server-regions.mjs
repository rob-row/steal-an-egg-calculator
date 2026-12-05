// RoValra's public data center list, checked on 2026-12-05.
const rows = [
  ['AR', 'アルゼンチン', 'Buenos Aires', 'ブエノスアイレス', 'America/Argentina/Buenos_Aires'],
  ['AU', 'オーストラリア', 'Sydney', 'シドニー', 'Australia/Sydney'],
  ['BR', 'ブラジル', 'São Paulo', 'サンパウロ', 'America/Sao_Paulo'],
  ['CH', 'スイス', 'Zürich', 'チューリッヒ', 'Europe/Zurich'],
  ['CL', 'チリ', 'Santiago', 'サンティアゴ', 'America/Santiago'],
  ['DE', 'ドイツ', 'Frankfurt am Main', 'フランクフルト', 'Europe/Berlin'],
  ['FR', 'フランス', 'Paris', 'パリ', 'Europe/Paris'],
  ['GB', 'イギリス', 'London', 'ロンドン', 'Europe/London'],
  ['GR', 'ギリシャ', 'Athens', 'アテネ', 'Europe/Athens'],
  ['ID', 'インドネシア', 'Jakarta', 'ジャカルタ', 'Asia/Jakarta'],
  ['IE', 'アイルランド', 'Dublin', 'ダブリン', 'Europe/Dublin'],
  ['IL', 'イスラエル', 'Tel Aviv', 'テルアビブ', 'Asia/Jerusalem'],
  ['IN', 'インド', 'Mumbai', 'ムンバイ', 'Asia/Kolkata'],
  ['IT', 'イタリア', 'Milan', 'ミラノ', 'Europe/Rome'],
  ['JP', '日本', 'Tokyo', '東京', 'Asia/Tokyo'],
  ['JP', '日本', 'Osaka', '大阪', 'Asia/Tokyo'],
  ['MX', 'メキシコ', 'Santiago de Querétaro', 'ケレタロ', 'America/Mexico_City'],
  ['MY', 'マレーシア', 'Kuala Lumpur', 'クアラルンプール', 'Asia/Kuala_Lumpur'],
  ['NL', 'オランダ', 'Amsterdam', 'アムステルダム', 'Europe/Amsterdam'],
  ['PE', 'ペルー', 'Lima', 'リマ', 'America/Lima'],
  ['PL', 'ポーランド', 'Warsaw', 'ワルシャワ', 'Europe/Warsaw'],
  ['QA', 'カタール', 'Doha', 'ドーハ', 'Asia/Qatar'],
  ['SG', 'シンガポール', 'Singapore', 'シンガポール', 'Asia/Singapore'],
  ['TR', 'トルコ', 'Istanbul', 'イスタンブール', 'Europe/Istanbul'],
  ['US', 'アメリカ', 'Ashburn', 'アッシュバーン', 'America/New_York'],
  ['US', 'アメリカ', 'Atlanta', 'アトランタ', 'America/New_York'],
  ['US', 'アメリカ', 'Boardman', 'ボードマン', 'America/Los_Angeles'],
  ['US', 'アメリカ', 'Chicago', 'シカゴ', 'America/Chicago'],
  ['US', 'アメリカ', 'Columbus', 'コロンバス', 'America/New_York'],
  ['US', 'アメリカ', 'Dallas', 'ダラス', 'America/Chicago'],
  ['US', 'アメリカ', 'Los Angeles', 'ロサンゼルス', 'America/Los_Angeles'],
  ['US', 'アメリカ', 'Miami', 'マイアミ', 'America/New_York'],
  ['US', 'アメリカ', 'New York City', 'ニューヨーク', 'America/New_York'],
  ['US', 'アメリカ', 'San Jose', 'サンノゼ', 'America/Los_Angeles'],
  ['US', 'アメリカ', 'Seattle', 'シアトル', 'America/Los_Angeles'],
  ['ZA', '南アフリカ', 'Cape Town', 'ケープタウン', 'Africa/Johannesburg'],
];

export const regions = rows.map(([code, country, city, localCity, timeZone]) => ({
  code, country, city, localCity, timeZone,
}));

const regionKey = (region) => `${region.code}/${region.city}`;
const knownRegions = new Set(regions.map(regionKey));

export function parseObservations(data) {
  const detail = data?.counts?.detailed_regions;
  if (data?.status !== 'success' || data.disabled || !detail ||
      typeof detail !== 'object' || Array.isArray(detail)) return null;

  const observations = new Map();
  for (const [area, region] of Object.entries(detail)) {
    const code = area.split('-')[0];
    for (const [city, count] of Object.entries(region?.cities ?? {})) {
      const key = `${code}/${city}`;
      if (knownRegions.has(key) && Number.isSafeInteger(count) && count > 0) {
        observations.set(key, Math.max(count, observations.get(key) ?? 0));
      }
    }
  }
  return [...observations].sort((a, b) => b[1] - a[1]).map(([key]) => key);
}

export function observedRegions(observations) {
  const rank = new Map(observations.map((key, index) => [key, index]));
  return regions.filter((region) => rank.has(regionKey(region)))
    .map((region) => ({ ...region, observationRank: rank.get(regionKey(region)) }));
}

const nightEnd = 6 * 60;
const nightMiddle = 3 * 60;
const minutesInDay = 24 * 60;
const timeFormatters = new Map();

export function getClock(instant, timeZone) {
  if (!timeFormatters.has(timeZone)) {
    timeFormatters.set(timeZone, new Intl.DateTimeFormat('en-GB', {
      timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }));
  }
  const [hour, minute] = timeFormatters.get(timeZone).format(instant).split(':');
  return { text: `${hour}:${minute}`, minutes: Number(hour) * 60 + Number(minute) };
}

export function getRegionStatus(instant, candidates = regions) {
  const clocks = new Map();
  const places = candidates.map((region) => {
    if (!clocks.has(region.timeZone)) {
      clocks.set(region.timeZone, getClock(instant, region.timeZone));
    }
    const clock = clocks.get(region.timeZone);
    return { ...region, clock, isNight: clock.minutes < nightEnd };
  });

  const deepNight = places.filter((place) => place.isNight)
    .sort((a, b) => {
      const distance = Math.abs(a.clock.minutes - nightMiddle) - Math.abs(b.clock.minutes - nightMiddle);
      return distance || a.clock.minutes - b.clock.minutes ||
        (a.observationRank ?? 0) - (b.observationRank ?? 0);
    });
  const countryPicks = new Map();
  for (const place of deepNight) {
    if (!countryPicks.has(place.code)) countryPicks.set(place.code, place);
  }

  return {
    rows: [...deepNight, ...places.filter((place) => !place.isNight)],
    countryPicks: [...countryPicks.values()],
    next: deepNight.length ? null : getNextMidnight(instant, places),
  };
}

function getNextMidnight(instant, places) {
  if (!places.length) return null;
  const minuteStart = Math.floor(instant.getTime() / 60_000) * 60_000;
  const byTimeZone = new Map();
  for (const place of places) {
    if (!byTimeZone.has(place.timeZone)) byTimeZone.set(place.timeZone, place);
  }
  const uniqueZones = [...byTimeZone.values()];
  // Check actual local time so a clock change near midnight is handled too.
  for (let minutes = 1; minutes <= minutesInDay + 120; minutes++) {
    const moment = new Date(minuteStart + minutes * 60_000);
    const place = uniqueZones.find((candidate) => getClock(moment, candidate.timeZone).minutes < nightEnd);
    if (place) return { place, moment };
  }
  return null;
}
