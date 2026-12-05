import { getClock, getRegionStatus, observedRegions } from './server-regions.mjs';
import { fetchObservations, observationCacheMs } from './region-observations.mjs';

const clock = document.querySelector('#japan-clock');
const recommendation = document.querySelector('#recommendation');
const optionList = document.querySelector('#night-options');
const regionRows = document.querySelector('#region-rows');
const regionStatus = document.querySelector('#region-status');
const regionsHeading = document.querySelector('#regions-heading');
const timeScale = document.querySelector('.time-scale');
const japanTimeZone = 'Asia/Tokyo';
const dateInJapan = new Intl.DateTimeFormat('ja-JP', {
  timeZone: japanTimeZone, year: 'numeric', month: 'numeric', day: 'numeric',
});
const midnightColor = [68, 76, 151];
const timeBands = [
  { hour: 0, label: '深夜', color: midnightColor },
  { hour: 6, label: '朝', color: [75, 155, 211] },
  { hour: 11, label: '昼', color: [227, 173, 52] },
  { hour: 17, label: '夕方', color: [209, 103, 82] },
  { hour: 20, label: '夜', color: [126, 79, 163] },
  { hour: 24, color: midnightColor },
];
const colorStops = timeBands.map(({ hour, color }) => `rgb(${color.join(', ')}) ${hour / 24 * 100}%`);
timeScale.style.backgroundImage = `linear-gradient(90deg, ${colorStops.join(', ')})`;
let lastRenderedMinute;
let gameData;
let candidates = [];
let fetching = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function localTime(text, className) {
  const time = element('time', text, className);
  time.dateTime = text;
  return time;
}

function renderRecommendation(top, next) {
  if (top) {
    const highlight = element('div', '', 'recommendation-main');
    highlight.append(element('h3', top.country), localTime(top.clock.text, 'primary-clock'));
    recommendation.replaceChildren(
      highlight,
      element('p', `${top.localCity} · ${top.city} (${top.code})`, 'recommended-city'),
      element('p', `まず、RoValraで ${top.city} のサーバーを探してみましょう。`, 'recommended-action'),
    );
    return;
  }

  recommendation.replaceChildren(element('h3', '今は深夜の候補がありません', 'no-night'));
  if (next) {
    const japanClock = getClock(next.moment, japanTimeZone).text;
    recommendation.append(element('p',
      `次は ${next.place.country}の${next.place.localCity}（${next.place.city}）。日本時間 ${japanClock} 頃から探す目安です。`,
      'recommended-action',
    ));
  }
}

function renderOption(place) {
  const row = document.createElement('li');
  const description = document.createElement('span');
  description.append(element('strong', place.country), element('small', place.city));
  row.append(description, localTime(place.clock.text));
  return row;
}

function timeBandAt(minutes) {
  const hour = minutes / 60;
  const next = timeBands.findIndex((band) => hour < band.hour);
  const current = timeBands[next - 1];
  const following = timeBands[next];
  const offset = (hour - current.hour) / (following.hour - current.hour);
  const color = current.color.map((channel, index) =>
    Math.round(channel + (following.color[index] - channel) * offset));
  return { label: current.label, color: color.join(', ') };
}

function renderRegion(place) {
  const row = document.createElement('tr');
  const band = timeBandAt(place.clock.minutes);
  row.className = 'time-row';
  row.style.setProperty('--time-color', band.color);
  const location = document.createElement('th');
  location.scope = 'row';
  location.textContent = place.country;
  const city = element('td', place.city);
  city.append(element('small', place.code, 'region-code'));
  const time = document.createElement('td');
  time.append(localTime(place.clock.text), element('small', band.label, 'time-band'));
  row.append(location, city, time);
  return row;
}

function renderRegionRows(places) {
  const ordered = places.slice().sort((a, b) => a.clock.minutes - b.clock.minutes);
  regionRows.replaceChildren(...ordered.map(renderRegion));
}

function tableMessage(message) {
  const row = document.createElement('tr');
  const cell = element('td', message);
  cell.colSpan = 3;
  row.append(cell);
  return row;
}

function render(force = false) {
  const now = new Date();
  const minute = Math.floor(now.getTime() / 60_000);
  if (!force && minute === lastRenderedMinute) return;

  const japanClock = getClock(now, japanTimeZone).text;
  clock.textContent = `日本時間 ${japanClock}`;
  clock.dateTime = now.toISOString();
  clock.hidden = false;
  lastRenderedMinute = minute;
  if (!gameData) return;

  if (gameData.observations === null) {
    recommendation.replaceChildren(
      element('h3', '地域情報を取得できませんでした', 'no-night'),
      element('p', 'RoValraで表示される都市を、下の現地時刻と見比べてください。', 'recommended-action'),
    );
    optionList.hidden = true;
    regionsHeading.textContent = '参考：掲載都市の現地時刻';
    renderRegionRows(getRegionStatus(now).rows);
    return;
  }
  regionsHeading.textContent = 'サーバー候補の現地時刻';
  if (!candidates.length) {
    recommendation.replaceChildren(
      element('h3', '観測された候補都市はありません', 'no-night'),
      element('p', 'Robloxのサーバー一覧で、人数の少ない順に探せます。', 'recommended-action'),
    );
    optionList.hidden = true;
    regionRows.replaceChildren(tableMessage('表示できる観測都市がありません。'));
    return;
  }

  const status = getRegionStatus(now, candidates);
  const [top, ...otherCountries] = status.countryPicks;
  renderRecommendation(top, status.next);

  const alternatives = otherCountries.slice(0, 2);
  if (top && alternatives.length < 2) {
    const sameCountry = status.rows.filter((place) => place.isNight && place.code === top.code && place.city !== top.city);
    alternatives.push(...sameCountry.slice(0, 2 - alternatives.length));
  }
  optionList.replaceChildren(...alternatives.map(renderOption));
  optionList.hidden = alternatives.length === 0;
  renderRegionRows(status.rows);
}

async function refresh() {
  render();
  if (fetching || (gameData && Date.now() - gameData.checkedAt < observationCacheMs)) return;
  fetching = true;
  try {
    gameData = await fetchObservations();
    candidates = observedRegions(gameData.observations ?? []);
    regionStatus.textContent = gameData.observations === null
      ? '地域別の一覧は時刻の参考です。'
      : `『卵を盗む』の観測地域 ${candidates.length}都市 · 現地00:00〜05:59が目安`;
    if (gameData.observedAt) {
      const snapshot = new Date(gameData.observedAt);
      regionStatus.textContent += ` · 地域情報の確認 ${dateInJapan.format(snapshot)} ${getClock(snapshot, japanTimeZone).text}（日本時間）`;
    }
    render(true);
  } finally {
    fetching = false;
  }
}

refresh();
window.setInterval(() => { if (!document.hidden) refresh(); }, 5_000);
window.addEventListener('pageshow', refresh);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh();
});
