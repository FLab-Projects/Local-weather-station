/*
 * Local Weather — the sidebar app of the Local Weather Station integration.
 *
 * A full-page living sky with the forecast; tap any hour, day, tile or the big
 * temperature for details: a chart for any day of the week, the station's own
 * normals, explanations and how well the forecast has done so far.
 *
 * Plain web components, no build step. Data: the weather entity (state and
 * forecast subscriptions) and the integration's WebSocket commands.
 *
 * With ❤️ by f1x6r
 * SPDX-License-Identifier: BSD-3-Clause
 */

const DOMAIN = "local_weather_station";
const STORAGE_KEY = "local-weather-station:station";
const DETAILS_REFRESH_MS = 5 * 60 * 1000;

// ------------------------------------------------------------------ strings
const T = {
  en: {
    title: "Weather",
    noStations: "No weather station yet.",
    failed: "The weather app could not start.",
    addStation: "Add one in Settings → Devices & services → Local Weather Station.",
    open: "Open settings",
    close: "Close",
    today: "Today",
    now: "Now",
    normal: "Normal",
    summary: "Summary",
    about: "About",
    chartEmpty: "No data for this day yet.",
    metrics: {
      temperature: "Temperature",
      precipitation: "Precipitation",
      feels_like: "Feels like",
      humidity: "Humidity",
      dew_point: "Dew point",
      pressure: "Pressure",
      air: "Air quality",
      wind: "Wind",
      confidence: "Forecast quality",
    },
    s: {
      hiLo: (hi, hiT, lo, loT) => `High ${hi} around ${hiT}, low ${lo} around ${loT}.`,
      warmer: (d, n) => `That's ${d} warmer than normal for this day (${n}).`,
      colder: (d, n) => `That's ${d} colder than normal for this day (${n}).`,
      nearNormal: (n) => `Close to normal for this day (${n}).`,
      rainLikely: (a, b, p) => `Precipitation is likely from ${a} to ${b} (up to ${p}).`,
      rainSmall: (p, t) => `A small chance of precipitation, up to ${p} around ${t}.`,
      rainNone: "No precipitation expected.",
      feelsRange: (lo, hi) => `Feels like ${lo} to ${hi}.`,
      feelsColder: (d) => `On average it feels ${d} colder than the actual temperature.`,
      feelsWarmer: (d) => `On average it feels ${d} warmer than the actual temperature.`,
      feelsSame: "Close to the actual temperature.",
      humidity: (avg, lo, hi) => `Average humidity ${avg}, from ${lo} to ${hi}.`,
      dewNow: (v) => `The dew point is ${v} now.`,
      dewRange: (lo, hi) => `Dew point from ${lo} to ${hi}.`,
      dewDry: "The air feels dry.",
      dewComfort: "Comfortable.",
      dewHumid: "It starts to feel humid.",
      dewMuggy: "Muggy.",
      pressureNow: (v, trend, change) => `Now ${v}, ${trend}${change ? ` (${change} in 3 h)` : ""}.`,
      pressureDay: (v, delta) => `Mean ${v}; ${delta} over the day.`,
      barometer: (text) => `The barometer says: ${text}.`,
      airNow: (level, pm25, pm10) => `${level} now${pm25 ? ` — PM2.5 ${pm25}` : ""}${pm10 ? `, PM10 ${pm10}` : ""}.`,
      airPeak: (v, t) => `Highest PM2.5 expected: ${v} around ${t}.`,
      windNow: (v, dir) => `Now ${v}${dir ? ` from ${dir}` : ""}.`,
    },
    aboutText: {
      temperature:
        "Temperatures come from your own station. The forecast combines the barometer, similar situations from your station's history and its own climatology; the normal is your station's average for this date.",
      precipitation:
        "The chance that precipitation falls at some point during that hour. Without a rain gauge it is estimated from humidity and falling pressure — a rain gauge makes it far more accurate.",
      feels_like:
        "How warm or cold it feels in the shade, taking humidity into account (and wind, if the station measures it).",
      humidity:
        "Relative humidity — how close the air is to saturation. Together with the dew point it tells how damp the air feels.",
      dew_point:
        "The temperature to which the air must cool to become saturated. Above about 16 °C it feels humid; when the temperature falls to the dew point, dew and fog form.",
      pressure:
        "Pressure reduced to sea level. Falling pressure usually brings worse weather, rising pressure better weather — exactly what the Zambretti barometer forecast reads.",
      air: "Fine particles measured by your station, rated on the European Air Quality Index. The forecast follows the usual daily rhythm of your air.",
      wind: "Wind from your station. The local forecast does not predict wind.",
      confidence:
        "How much the forecast knows beyond the long-term average: it grows with history and the number of similar past situations. Every hour the station checks its old forecasts — the table shows their real mean error.",
    },
    trend: { falling_fast: "falling fast", falling: "falling", steady: "steady", rising: "rising", rising_fast: "rising fast" },
    delta: { up: "rising", down: "falling", flat: "steady" },
    aqi: { good: "Good", fair: "Fair", moderate: "Moderate", poor: "Poor", very_poor: "Very poor", extremely_poor: "Extremely poor" },
    model: {
      ahead24: "for the next 24 hours",
      status: "Model",
      states: { building: "building", no_statistics: "no statistics yet", learning: "learning", ready: "ready" },
      history: "History",
      days: (n) => `${n} days`,
      analogs: "Similar situations",
      precipitation: "Precipitation from",
      sources: { rain_sensor: "rain gauge", humidity_proxy: "humidity and pressure", none: "—" },
      correction: "Self-correction",
      on: "on",
      off: "off",
      error: "Mean error after",
      lead: (h) => (h < 24 ? `${h} h` : `${h / 24} d`),
      checks: (n) => `${n} checks`,
      notYet: "Not enough checks yet — the table fills in over the first days.",
    },
    zambretti: [
      "Settled fine", "Fine weather", "Becoming fine", "Fine, becoming less settled", "Fine, possible showers",
      "Fairly fine, improving", "Fairly fine, possible showers early", "Fairly fine, showery later",
      "Showery early, improving", "Changeable, mending", "Fairly fine, showers likely",
      "Rather unsettled, clearing later", "Unsettled, probably improving", "Showery, bright intervals",
      "Showery, becoming less settled", "Changeable, some rain", "Unsettled, short fine intervals",
      "Unsettled, rain later", "Unsettled, some rain", "Mostly very unsettled", "Occasional rain, worsening",
      "Rain at times, very unsettled", "Rain at frequent intervals", "Rain, very unsettled", "Stormy, may improve",
      "Stormy, much rain",
    ],
    conditions: {
      "clear-night": "Clear", cloudy: "Cloudy", exceptional: "Exceptional", fog: "Fog", hail: "Hail",
      lightning: "Lightning", "lightning-rainy": "Thunderstorm", partlycloudy: "Partly cloudy", pouring: "Pouring",
      rainy: "Rainy", snowy: "Snowy", "snowy-rainy": "Sleet", sunny: "Sunny", windy: "Windy", "windy-variant": "Windy, cloudy",
    },
    compass: ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"],
  },
  ru: {
    title: "Погода",
    noStations: "Метеостанций пока нет.",
    failed: "Не удалось запустить приложение погоды.",
    addStation: "Добавьте её в Настройки → Устройства и службы → Local Weather Station.",
    open: "Открыть настройки",
    close: "Закрыть",
    today: "Сегодня",
    now: "Сейчас",
    normal: "Норма",
    summary: "Итог дня",
    about: "Что это",
    chartEmpty: "Данных за этот день пока нет.",
    metrics: {
      temperature: "Температура",
      precipitation: "Осадки",
      feels_like: "Ощущается как",
      humidity: "Влажность",
      dew_point: "Точка росы",
      pressure: "Давление",
      air: "Качество воздуха",
      wind: "Ветер",
      confidence: "Качество прогноза",
    },
    s: {
      hiLo: (hi, hiT, lo, loT) => `Максимум ${hi} около ${hiT}, минимум ${lo} около ${loT}.`,
      warmer: (d, n) => `Это на ${d} теплее нормы для этого дня (${n}).`,
      colder: (d, n) => `Это на ${d} холоднее нормы для этого дня (${n}).`,
      nearNormal: (n) => `Близко к норме для этого дня (${n}).`,
      rainLikely: (a, b, p) => `Вероятны осадки с ${a} до ${b} (до ${p}).`,
      rainSmall: (p, t) => `Небольшая вероятность осадков, до ${p} около ${t}.`,
      rainNone: "Осадков не ожидается.",
      feelsRange: (lo, hi) => `Ощущается от ${lo} до ${hi}.`,
      feelsColder: (d) => `В среднем ощущается на ${d} холоднее, чем на термометре.`,
      feelsWarmer: (d) => `В среднем ощущается на ${d} теплее, чем на термометре.`,
      feelsSame: "Почти как на термометре.",
      humidity: (avg, lo, hi) => `Средняя влажность ${avg}, от ${lo} до ${hi}.`,
      dewNow: (v) => `Точка росы сейчас ${v}.`,
      dewRange: (lo, hi) => `Точка росы от ${lo} до ${hi}.`,
      dewDry: "Воздух ощущается сухим.",
      dewComfort: "Комфортно.",
      dewHumid: "Начинает ощущаться влажность.",
      dewMuggy: "Душно.",
      pressureNow: (v, trend, change) => `Сейчас ${v}, ${trend}${change ? ` (${change} за 3 ч)` : ""}.`,
      pressureDay: (v, delta) => `В среднем ${v}; за день ${delta}.`,
      barometer: (text) => `Барометр обещает: ${text.charAt(0).toLowerCase()}${text.slice(1)}.`,
      airNow: (level, pm25, pm10) => `Сейчас ${level.toLowerCase()}${pm25 ? ` — PM2.5 ${pm25}` : ""}${pm10 ? `, PM10 ${pm10}` : ""}.`,
      airPeak: (v, t) => `Наибольший ожидаемый PM2.5: ${v} около ${t}.`,
      windNow: (v, dir) => `Сейчас ${v}${dir ? `, направление ${dir}` : ""}.`,
    },
    aboutText: {
      temperature:
        "Температура — с вашей собственной станции. Прогноз объединяет барометр, похожие ситуации из истории станции и её собственную климатологию; норма — среднее вашей станции для этой даты.",
      precipitation:
        "Вероятность того, что в течение этого часа выпадут осадки. Без осадкомера она оценивается по влажности и падению давления — с осадкомером намного точнее.",
      feels_like:
        "Насколько тепло или холодно ощущается в тени с учётом влажности (и ветра, если станция его измеряет).",
      humidity:
        "Относительная влажность — насколько воздух близок к насыщению. Вместе с точкой росы она говорит, насколько сыро ощущается воздух.",
      dew_point:
        "Температура, до которой нужно охладить воздух, чтобы он стал насыщенным. Выше примерно 16 °C ощущается духота; когда температура опускается до точки росы, появляются роса и туман.",
      pressure:
        "Давление, приведённое к уровню моря. Падение давления обычно приносит ухудшение погоды, рост — улучшение; именно это и читает барометрический прогноз Zambretti.",
      air: "Мелкие частицы, которые измеряет ваша станция, по шкале европейского индекса качества воздуха. Прогноз следует обычному суточному ритму вашего воздуха.",
      wind: "Ветер с вашей станции. Локальный прогноз ветер не предсказывает.",
      confidence:
        "Насколько прогноз знает больше, чем многолетняя норма: растёт с историей и числом найденных похожих ситуаций. Каждый час станция проверяет свои старые прогнозы — в таблице их настоящая средняя ошибка.",
    },
    trend: { falling_fast: "быстро падает", falling: "падает", steady: "стабильно", rising: "растёт", rising_fast: "быстро растёт" },
    delta: { up: "растёт", down: "падает", flat: "почти не меняется" },
    aqi: { good: "Хорошее", fair: "Удовлетворительное", moderate: "Умеренное", poor: "Плохое", very_poor: "Очень плохое", extremely_poor: "Крайне плохое" },
    model: {
      ahead24: "на ближайшие 24 часа",
      status: "Модель",
      states: { building: "собирается", no_statistics: "статистики пока нет", learning: "обучается", ready: "готова" },
      history: "История",
      days: (n) => `${n} дн.`,
      analogs: "Похожих ситуаций",
      precipitation: "Осадки по",
      sources: { rain_sensor: "осадкомеру", humidity_proxy: "влажности и давлению", none: "—" },
      correction: "Самокоррекция",
      on: "включена",
      off: "выключена",
      error: "Средняя ошибка через",
      lead: (h) => (h < 24 ? `${h} ч` : `${h / 24} дн.`),
      checks: (n) => `${n} проверок`,
      notYet: "Проверок пока мало — таблица заполнится за первые дни.",
    },
    zambretti: [
      "Устойчивая ясная погода", "Ясно", "Прояснение", "Ясно, но погода портится", "Ясно, возможны ливни",
      "Преимущественно ясно, улучшение", "Преимущественно ясно, вначале возможны ливни",
      "Преимущественно ясно, позже ливни", "Вначале ливни, затем улучшение", "Переменчиво, улучшение",
      "Преимущественно ясно, вероятны ливни", "Неустойчиво, позже прояснение", "Неустойчиво, вероятно улучшение",
      "Ливни с прояснениями", "Ливни, погода портится", "Переменчиво, небольшой дождь",
      "Неустойчиво, короткие прояснения", "Неустойчиво, позже дождь", "Неустойчиво, временами дождь",
      "Очень неустойчивая погода", "Временами дождь, ухудшение", "Периодический дождь, очень неустойчиво",
      "Частые дожди", "Дождь, очень неустойчиво", "Шторм, возможно улучшение", "Шторм, сильный дождь",
    ],
    conditions: {
      "clear-night": "Ясно", cloudy: "Облачно", exceptional: "Аномально", fog: "Туман", hail: "Град",
      lightning: "Гроза", "lightning-rainy": "Гроза с дождём", partlycloudy: "Переменная облачность", pouring: "Ливень",
      rainy: "Дождь", snowy: "Снег", "snowy-rainy": "Снег с дождём", sunny: "Солнечно", windy: "Ветрено", "windy-variant": "Ветрено, облачно",
    },
    compass: ["С", "ССВ", "СВ", "ВСВ", "В", "ВЮВ", "ЮВ", "ЮЮВ", "Ю", "ЮЮЗ", "ЮЗ", "ЗЮЗ", "З", "ЗСЗ", "СЗ", "ССЗ"],
  },
};

const ZAMBRETTI_KEYS = [
  "settled_fine", "fine_weather", "becoming_fine", "fine_becoming_less_settled", "fine_possible_showers",
  "fairly_fine_improving", "fairly_fine_showers_early", "fairly_fine_showery_later", "showery_early_improving",
  "changeable_mending", "fairly_fine_showers_likely", "unsettled_clearing_later", "unsettled_probably_improving",
  "showery_bright_intervals", "showery_becoming_less_settled", "changeable_some_rain",
  "unsettled_short_fine_intervals", "unsettled_rain_later", "unsettled_some_rain", "mostly_very_unsettled",
  "occasional_rain_worsening", "rain_at_times_very_unsettled", "rain_at_frequent_intervals", "rain_very_unsettled",
  "stormy_may_improve", "stormy_much_rain",
];

const CONDITION_ICONS = {
  "clear-night": "mdi:weather-night", cloudy: "mdi:weather-cloudy", exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog", hail: "mdi:weather-hail", lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy", partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring", rainy: "mdi:weather-rainy", snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy", sunny: "mdi:weather-sunny", windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};

const AQI_LEVELS = ["good", "fair", "moderate", "poor", "very_poor", "extremely_poor"];
const AQI_COLORS = ["#50c878", "#a3d65c", "#f4d03f", "#f39c4a", "#e8584b", "#9b59b6"];
const PRESSURE_FACTORS = { hPa: 1, mbar: 1, Pa: 100, kPa: 0.1, cbar: 0.1, mmHg: 0.750062, inHg: 0.0295300, psi: 0.0145038 };

// ------------------------------------------------------------------ helpers
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function tempColor(celsius) {
  const stops = [
    [-25, [120, 120, 255]], [-10, [90, 170, 255]], [0, [100, 215, 230]], [10, [130, 220, 150]],
    [20, [250, 210, 90]], [30, [255, 140, 70]], [40, [240, 80, 80]],
  ];
  if (celsius <= stops[0][0]) return `rgb(${stops[0][1].join(",")})`;
  for (let i = 1; i < stops.length; i++) {
    if (celsius <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      const k = (celsius - t0) / (t1 - t0);
      return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(",")})`;
    }
  }
  return `rgb(${stops[stops.length - 1][1].join(",")})`;
}

// Time-zone aware day keys and hours (the server's zone, like Home Assistant).
class Clock {
  constructor(lang, timeZone) {
    this.lang = lang;
    this.timeZone = timeZone;
    this._key = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    this._hm = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" });
    this.time = new Intl.DateTimeFormat(lang, { timeZone, hour: "numeric", minute: "2-digit" });
    // axis labels: a plain hour of the day, independent of any zone
    this._axis = new Intl.DateTimeFormat(lang, { timeZone: "UTC", hour: "numeric" });
    this.weekday = new Intl.DateTimeFormat(lang, { timeZone, weekday: "short" });
    this.dayNum = new Intl.DateTimeFormat(lang, { timeZone, day: "numeric" });
    this.longDay = new Intl.DateTimeFormat(lang, { timeZone, weekday: "long", day: "numeric", month: "long" });
  }
  axisHour(h) {
    return this._axis.format(new Date(Date.UTC(2026, 0, 1, h)));
  }
  key(ms) {
    return this._key.format(new Date(ms));
  }
  // fractional hour of the local day
  hour(ms) {
    const parts = this._hm.formatToParts(new Date(ms));
    const get = (t) => Number(parts.find((p) => p.type === t)?.value || 0);
    return get("hour") + get("minute") / 60;
  }
}

// ------------------------------------------------------------------- styles
const FONT = `
  font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif);
  -webkit-font-smoothing: var(--ha-font-smoothing, antialiased);
  -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing, grayscale);
`;

const PANEL_STYLE = `
  /* Home Assistant wraps the panel in a block without a height (and pads it
     for the safe areas), so take the viewport height ourselves. */
  :host {
    display: block; position: relative; background: #1d3557; ${FONT}
    height: calc(100vh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
    height: calc(100dvh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
  }
  .toolbar {
    position: absolute; top: 0; left: 0; right: 0; z-index: 2; height: var(--header-height, 56px);
    display: flex; align-items: center; gap: 8px; padding: 0 12px; color: #fff; pointer-events: none;
  }
  .toolbar > * { pointer-events: auto; }
  .toolbar .name { font-size: var(--ha-font-size-xl, 20px); font-weight: var(--ha-font-weight-medium, 500); flex: 1; text-shadow: 0 1px 3px rgba(0,0,0,.25); }
  ha-menu-button { color: #fff; --mdc-icon-button-ink-color: #fff; }
  select {
    ${FONT} font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium, 500); color: #fff;
    background: rgba(255,255,255,.16); border: 1px solid rgba(255,255,255,.24); border-radius: 18px;
    padding: 7px 30px 7px 14px; appearance: none; -webkit-appearance: none; cursor: pointer;
    background-image: linear-gradient(45deg, transparent 50%, #fff 50%), linear-gradient(135deg, #fff 50%, transparent 50%);
    background-position: calc(100% - 16px) 50%, calc(100% - 11px) 50%; background-size: 5px 5px; background-repeat: no-repeat;
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  }
  select option { color: #000; }
  .scroll { position: absolute; inset: 0; overflow-y: auto; overscroll-behavior: contain; }
  local-weather-card {
    display: block;
    --lws-panel-height: calc(100vh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
    --lws-panel-height: calc(100dvh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
  }
  .empty { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 12px; color: #fff; padding: 24px;
    background: linear-gradient(180deg, #2b6fd6, #62b4f0); }
  .empty .big { font-size: var(--ha-font-size-2xl, 24px); font-weight: var(--ha-font-weight-medium, 500); }
  .empty .sub { font-size: var(--ha-font-size-l, 16px); opacity: .9; }
  .empty a { color: #fff; font-weight: var(--ha-font-weight-medium, 500); }
`;

const SHEET_STYLE = `
  :host { position: fixed; inset: 0; z-index: 10; display: none; ${FONT} color: #fff; }
  :host([open]) { display: block; }
  .backdrop { position: absolute; inset: 0; background: rgba(5, 12, 24, .45); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); animation: fade .2s ease; }
  /* One size for every tab: the header stays put, only the body scrolls. */
  .sheet {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: min(760px, calc(100vw - 32px)); height: min(860px, calc(100vh - 48px));
    display: flex; flex-direction: column; overflow: hidden;
    border-radius: 24px; background: linear-gradient(180deg, rgba(28, 46, 74, .97), rgba(18, 30, 50, .98));
    box-shadow: 0 24px 64px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .08);
    animation: pop .24s cubic-bezier(.2, .9, .3, 1.2);
  }
  .head { flex: none; padding: 18px 20px 12px; }
  .grab { display: none; }
  .body { flex: 1; min-height: 0; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; padding: 0 20px 24px; -webkit-overflow-scrolling: touch; }
  .body > * { max-width: 100%; }

  @keyframes fade { from { opacity: 0; } }
  @keyframes pop { from { opacity: 0; transform: translate(-50%, -46%) scale(.97); } }
  @keyframes up { from { transform: translateY(100%); } }
  @media (prefers-reduced-motion: reduce) { .sheet, .backdrop { animation: none; } }

  header { display: flex; align-items: center; gap: 10px; }
  header .title { flex: 1; display: flex; align-items: center; gap: 10px; font-size: var(--ha-font-size-2xl, 24px); font-weight: var(--ha-font-weight-bold, 700); }
  header .title ha-icon { --mdc-icon-size: 26px; opacity: .9; }
  button { ${FONT} cursor: pointer; color: inherit; border: none; background: none; -webkit-tap-highlight-color: transparent; }
  .close { position: relative; flex: none; width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,.12); display: grid; place-items: center; }
  .close:hover { background: rgba(255,255,255,.2); }
  .close ha-icon { --mdc-icon-size: 20px; }
  button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }

  .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-bottom: 14px; }
  .days button { display: grid; justify-items: center; gap: 4px; padding: 6px 0 8px; border-radius: 14px; }
  .days .short { display: none; }
  .days .today .wd { opacity: 1; color: #ffd27a; }
  .days .wd { white-space: nowrap; font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); opacity: .75; text-transform: uppercase; letter-spacing: .04em; }
  .days .dn { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500); }
  .days button:hover .dn { background: rgba(255,255,255,.12); }
  .days button.sel .dn { background: #fff; color: #17304f; font-weight: var(--ha-font-weight-bold, 700); }

  .metrics { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -20px 16px; padding: 0 20px; }
  .metrics::-webkit-scrollbar { display: none; }
  .metrics button { flex: none; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 18px;
    background: rgba(255,255,255,.1); font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-medium, 500); }
  .metrics button ha-icon { --mdc-icon-size: 18px; }
  .metrics button:hover { background: rgba(255,255,255,.18); }
  .metrics button.sel { background: #fff; color: #17304f; }

  .headline { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 14px; margin: 4px 0 2px; }
  .headline .big { font-size: var(--ha-font-size-4xl, 32px); font-weight: var(--ha-font-weight-bold, 700); line-height: 1.1; overflow-wrap: anywhere; hyphens: auto; }
  .headline .big .lo { opacity: .6; }
  .headline .cond { display: inline-flex; align-items: center; gap: 6px; font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500); }
  .headline .cond ha-icon { --mdc-icon-size: 24px; }
  .dayname { font-size: var(--ha-font-size-m, 14px); opacity: .75; margin-bottom: 10px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 12px; background: rgba(255,255,255,.12);
    font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); }

  .chart { position: relative; margin: 8px 0 6px; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
  .chart svg { display: block; width: 100%; height: auto; overflow: visible; }
  .chart .icons { display: grid; grid-template-columns: repeat(8, 1fr); margin: 0 0 4px; }
  .chart .icons ha-icon { --mdc-icon-size: 22px; justify-self: center; opacity: .95; }
  .chart .tip { position: absolute; top: 0; transform: translateX(-50%); pointer-events: none; white-space: nowrap;
    background: rgba(255,255,255,.95); color: #17304f; border-radius: 10px; padding: 3px 9px;
    font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-bold, 700); box-shadow: 0 2px 8px rgba(0,0,0,.25); }
  .chart .empty { padding: 48px 0; text-align: center; opacity: .7; font-size: var(--ha-font-size-m, 14px); }
  svg text { fill: rgba(255,255,255,.72); font-size: 12px; font-family: var(--ha-font-family-body, Roboto, sans-serif); }
  svg .grid { stroke: rgba(255,255,255,.12); stroke-width: 1; }
  svg .now { stroke: rgba(255,255,255,.55); stroke-width: 1.5; stroke-dasharray: 3 4; }
  svg .rule { stroke: #fff; stroke-width: 1.5; }

  section { margin-top: 18px; }
  section h3 { margin: 0 0 8px; font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); text-transform: uppercase; letter-spacing: .06em; opacity: .7; }
  .card { background: rgba(255,255,255,.08); border-radius: 16px; padding: 12px 14px; font-size: var(--ha-font-size-l, 16px); line-height: 1.45; }
  .card p { margin: 0; }
  .card p + p { margin-top: 6px; }
  .about { font-size: var(--ha-font-size-m, 14px); opacity: .85; line-height: 1.5; }
  .scale { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 3px; margin-top: 10px; }
  .scale div { height: 6px; border-radius: 3px; }
  .scale div.cur { outline: 2px solid #fff; outline-offset: 1px; }
  .scale-labels { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); overflow-wrap: anywhere; hyphens: auto; line-height: 1.2; gap: 3px; margin-top: 4px; font-size: var(--ha-font-size-xs, 10px); opacity: .8; text-align: center; }
  table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: var(--ha-font-size-m, 14px); }
  th:first-child, td:first-child { width: 26%; }
  th { overflow-wrap: anywhere; hyphens: auto; vertical-align: bottom; }
  th, td { padding: 7px 6px; text-align: right; border-bottom: 1px solid rgba(255,255,255,.08); }
  th:first-child, td:first-child { text-align: left; }
  th { font-weight: var(--ha-font-weight-medium, 500); opacity: .75; font-size: var(--ha-font-size-s, 12px); }
  td small { opacity: .6; }
  .facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .fact { background: rgba(255,255,255,.08); border-radius: 14px; padding: 10px 12px; }
  .fact .k { font-size: var(--ha-font-size-s, 12px); opacity: .7; }
  .fact .v { font-size: var(--ha-font-size-l, 16px); font-weight: var(--ha-font-weight-medium, 500); margin-top: 2px; }
  .compass { width: 120px; height: 120px; margin: 6px auto 0; display: block; }
  /* Phones (and short landscape screens): a sheet from the bottom that stops
     below the status bar, the same height for every tab; close it with the
     cross or by pulling it down. */
  @media (max-width: 600px), (max-height: 500px) and (pointer: coarse) {
    .sheet {
      --top: calc(max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px)) + 12px);
      left: 0; right: 0; bottom: 0; top: var(--top); transform: none; width: auto; height: auto;
      border-radius: 24px 24px 0 0; animation: up .3s cubic-bezier(.2, .9, .3, 1);
      will-change: transform;
    }
    .head { padding: 8px 16px 10px; touch-action: none; }
    .grab { display: block; width: 40px; height: 5px; border-radius: 3px; background: rgba(255,255,255,.35); margin: 0 auto 10px; }
    .body { padding: 0 16px calc(24px + max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px))); }
    .metrics { margin-left: -16px; margin-right: -16px; padding: 0 16px; }
    header .title { font-size: var(--ha-font-size-xl, 20px); }
    .close { width: 40px; height: 40px; }
    .close::after { content: ""; position: absolute; inset: -6px; }
    .headline .big.text { font-size: var(--ha-font-size-2xl, 24px); }
    table { font-size: var(--ha-font-size-s, 12px); }
    th, td { padding: 7px 4px; }
  }
  @media (max-width: 420px) {
    .days .long { display: none; }
    .days .short { display: inline; }
  }
`;

const METRIC_ICONS = {
  temperature: "mdi:thermometer",
  precipitation: "mdi:weather-rainy",
  feels_like: "mdi:account-outline",
  humidity: "mdi:water-percent",
  dew_point: "mdi:water-outline",
  pressure: "mdi:gauge",
  air: "mdi:air-filter",
  wind: "mdi:weather-windy",
  confidence: "mdi:bullseye-arrow",
};

// =================================================================== sheet
class LocalWeatherDetailSheet extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._onKey = (e) => {
      if (e.key === "Escape" && this.hasAttribute("open")) this.close();
    };
    this._onResize = () => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => this.hasAttribute("open") && this._render(true), 150);
    };
  }

  connectedCallback() {
    document.addEventListener("keydown", this._onKey);
    window.addEventListener("resize", this._onResize);
  }

  disconnectedCallback() {
    document.removeEventListener("keydown", this._onKey);
    window.removeEventListener("resize", this._onResize);
  }

  // ctx: { hass, entity, hourly, daily, details, lang }
  open(request, ctx) {
    this._ctx = ctx;
    const { kind, index } = request;
    const metric = { hour: "temperature", day: "temperature", barometer: "pressure" }[kind] || kind;
    this._metric = this._available().includes(metric) ? metric : "temperature";
    this._dayIndex = 0;
    this._focusHour = null;
    if (kind === "day") this._dayIndex = Math.max(0, Math.min(index, this._days().length - 1));
    if (kind === "hour" && index >= 0 && ctx.hourly?.[index]) {
      const ms = Date.parse(ctx.hourly[index].datetime);
      const key = this._clock().key(ms);
      this._dayIndex = Math.max(0, this._days().findIndex((d) => d.key === key));
      this._focusHour = this._clock().hour(ms);
    }
    this.setAttribute("open", "");
    this._render(false, true);
    // keyboard users land on the close button; on a phone that would only
    // draw a focus ring
    if (!this._sheetMode()) requestAnimationFrame(() => this.shadowRoot.querySelector(".close")?.focus());
  }

  _sheetMode() {
    return window.matchMedia?.("(max-width: 600px), (max-height: 500px) and (pointer: coarse)").matches;
  }

  // Pull the sheet down to close it: from the header at any time, from the
  // content when it is scrolled to the top. The first few pixels decide the
  // direction: sideways swipes (days, chips, scrubbing the chart) are left alone.
  _bindSwipe(sheet, backdrop) {
    let drag = null;
    const reset = (animate) => {
      sheet.style.transition = animate ? "transform .28s cubic-bezier(.2, .9, .3, 1)" : "none";
      sheet.style.transform = "";
      backdrop.style.transition = animate ? "opacity .28s ease" : "none";
      backdrop.style.opacity = "";
    };
    sheet.addEventListener(
      "touchstart",
      (e) => {
        drag = null;
        if (!this._sheetMode() || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const body = sheet.querySelector(".body");
        drag = {
          x: touch.clientX,
          y: touch.clientY,
          fromHead: Boolean(e.target.closest?.(".head")),
          atTop: !body || body.scrollTop <= 0,
          axis: null,
          dy: 0,
          lastY: touch.clientY,
          lastT: e.timeStamp,
          speed: 0,
        };
      },
      { passive: true },
    );
    sheet.addEventListener(
      "touchmove",
      (e) => {
        if (!drag) return;
        const touch = e.touches[0];
        const dx = touch.clientX - drag.x;
        const dy = touch.clientY - drag.y;
        if (!drag.axis) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          drag.axis = Math.abs(dy) > Math.abs(dx) ? "y" : "x";
          if (drag.axis !== "y" || dy < 0 || !(drag.fromHead || drag.atTop)) {
            drag = null;
            return;
          }
        }
        e.preventDefault();
        if (!drag.started) {
          drag.started = true;
          for (const el of sheet.querySelectorAll(".scrub, .tip")) el.style.display = "none";
        }
        const dt = Math.max(1, e.timeStamp - drag.lastT);
        drag.speed = (touch.clientY - drag.lastY) / dt;
        drag.lastY = touch.clientY;
        drag.lastT = e.timeStamp;
        drag.dy = Math.max(0, dy);
        sheet.style.transition = "none";
        sheet.style.transform = `translateY(${drag.dy}px)`;
        backdrop.style.transition = "none";
        backdrop.style.opacity = String(Math.max(0.25, 1 - drag.dy / (sheet.offsetHeight || 600)));
      },
      { passive: false },
    );
    const end = () => {
      if (!drag?.axis) {
        drag = null;
        return;
      }
      const { dy, speed } = drag;
      drag = null;
      // far enough, or a quick flick down
      if (dy > Math.min(140, sheet.offsetHeight * 0.25) || (speed > 0.5 && dy > 24)) this._dismiss();
      else reset(true);
    };
    sheet.addEventListener("touchend", end);
    sheet.addEventListener("touchcancel", end);
    this._resetSwipe = reset;
  }

  // Slide the sheet away, then close.
  _dismiss() {
    const sheet = this.shadowRoot.querySelector(".sheet");
    const backdrop = this.shadowRoot.querySelector(".backdrop");
    if (!sheet || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      this.close();
      return;
    }
    sheet.style.transition = "transform .22s cubic-bezier(.4, 0, 1, 1)";
    sheet.style.transform = "translateY(100%)";
    if (backdrop) {
      backdrop.style.transition = "opacity .22s ease";
      backdrop.style.opacity = "0";
    }
    setTimeout(() => this.close(), 220);
  }

  // Home Assistant hands the panel a new `hass` on every state change in the
  // house — many times a minute. Redraw only when something this sheet shows
  // has changed, and never rebuild the dialog itself (that replayed its
  // opening animation and made it flicker).
  update(ctx) {
    this._ctx = ctx;
    if (!this.hasAttribute("open")) return;
    const key = this._dataKey();
    if (key === this._lastDataKey) return;
    this._render(true);
  }

  _dataKey() {
    const c = this._ctx;
    const st = c.hass?.states?.[c.entity];
    const sun = c.hass?.states?.["sun.sun"];
    if (!this._refs) this._refs = new WeakMap();
    // forecasts and details arrive as new objects when they change
    const id = (obj) => {
      if (!obj) return 0;
      if (!this._refs.has(obj)) this._refs.set(obj, (this._refSeq = (this._refSeq || 0) + 1));
      return this._refs.get(obj);
    };
    return [st?.last_updated, sun?.state, id(c.hourly), id(c.daily), id(c.details), c.lang, c.timeZone].join("|");
  }

  close() {
    this.removeAttribute("open");
    // drop the dialog, so the next opening animates again
    this.shadowRoot.innerHTML = "";
    this.dispatchEvent(new CustomEvent("closed"));
  }

  get _t() {
    return T[this._ctx.lang];
  }

  _clock() {
    if (!this._clockCache || this._clockCache.lang !== this._ctx.lang || this._clockCache.timeZone !== this._ctx.timeZone) {
      this._clockCache = new Clock(this._ctx.lang, this._ctx.timeZone);
    }
    return this._clockCache;
  }

  _available() {
    const d = this._ctx.details;
    const a = this._ctx.hass.states[this._ctx.entity]?.attributes || {};
    const list = ["temperature", "precipitation", "feels_like", "humidity", "dew_point", "pressure"];
    if (d?.sources?.pm) list.push("air");
    if (isNum(a.wind_speed)) list.push("wind");
    if (d) list.push("confidence");
    return list;
  }

  // The 7 forecast days with their local date keys.
  _days() {
    const clock = this._clock();
    const daily = this._ctx.daily || [];
    const days = daily.slice(0, 7).map((f) => ({ key: clock.key(Date.parse(f.datetime)), f }));
    if (!days.length) days.push({ key: clock.key(Date.now()), f: null });
    return days;
  }

  // ------------------------------------------------------------- units
  _units() {
    const a = this._ctx.hass.states[this._ctx.entity]?.attributes || {};
    return { t: a.temperature_unit || "°C", p: a.pressure_unit || "hPa" };
  }

  _fromMetric(kind, value) {
    if (!isNum(value)) return null;
    const u = this._units();
    if (kind === "t") return u.t === "°F" ? value * 1.8 + 32 : value;
    if (kind === "p") return value * (PRESSURE_FACTORS[u.p] ?? 1);
    return value;
  }

  _toCelsius(value) {
    return this._units().t === "°F" ? (value - 32) / 1.8 : value;
  }

  _fmt(value, digits = 0) {
    if (!isNum(value)) return "–";
    return new Intl.NumberFormat(this._ctx.lang, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value);
  }

  _pressureDigits() {
    return { inHg: 2, kPa: 1, psi: 2, mmHg: 0 }[this._units().p] ?? 0;
  }

  // ---------------------------------------------------------- series
  // Points { x: fractional hour 0..24, v, ms, past } for the selected day.
  _series(metric) {
    const clock = this._clock();
    const day = this._days()[this._dayIndex];
    if (!day) return [];
    const key = day.key;
    const now = Date.now();
    const points = [];
    const field = {
      temperature: "temperature", feels_like: "apparent_temperature", humidity: "humidity",
      dew_point: "dew_point", pressure: "pressure", precipitation: "precipitation_probability",
    }[metric];
    const unitKind = { temperature: "t", feels_like: "t", dew_point: "t", pressure: "p" }[metric];

    // observed hours (only for temperature-like and pressure/humidity metrics)
    const obsField = { temperature: "temperature", humidity: "humidity", dew_point: "dew_point", pressure: "pressure" }[metric];
    if (obsField) {
      for (const o of this._ctx.details?.observed || []) {
        const ms = o.ts * 1000;
        if (clock.key(ms) !== key || !isNum(o[obsField])) continue;
        points.push({ x: clock.hour(ms), v: unitKind ? this._fromMetric(unitKind, o[obsField]) : o[obsField], ms, past: true });
      }
    }
    // forecast hours
    for (const f of this._ctx.hourly || []) {
      const ms = Date.parse(f.datetime);
      if (ms <= now - 30 * 60 * 1000 || clock.key(ms) !== key || !isNum(f[field])) continue;
      if (obsField && points.length && points[points.length - 1].past && ms <= points[points.length - 1].ms) continue;
      points.push({ x: clock.hour(ms), v: f[field], ms, past: false, condition: f.condition });
    }
    points.sort((a, b) => a.x - b.x);
    return points;
  }

  _airSeries() {
    const clock = this._clock();
    const key = this._days()[this._dayIndex]?.key;
    const out = { pm25: [], pm10: [] };
    const add = (o, ms, past) => {
      for (const k of ["pm25", "pm10"]) if (isNum(o[k])) out[k].push({ x: clock.hour(ms), v: o[k], ms, past });
    };
    for (const o of this._ctx.details?.observed || []) {
      const ms = o.ts * 1000;
      if (clock.key(ms) === key) add(o, ms, true);
    }
    const lastPast = Math.max(0, ...out.pm25.map((p) => p.ms), ...out.pm10.map((p) => p.ms));
    for (const o of this._ctx.details?.pm_forecast || []) {
      const ms = o.ts * 1000;
      if (clock.key(ms) === key && ms > lastPast) add(o, ms, false);
    }
    return out;
  }

  // ----------------------------------------------------------- render
  _render(keepScroll = false, revealChip = false) {
    this._chartGeom = null;
    this._lastDataKey = this._dataKey();
    const sheetScroll = this.shadowRoot.querySelector(".body")?.scrollTop || 0;
    const chipsScroll = this.shadowRoot.querySelector(".metrics")?.scrollLeft || 0;
    const t = this._t;
    const days = this._days();
    const clock = this._clock();
    const metric = this._metric;
    const today = clock.key(Date.now());

    const dayButtons = days
      .map((d, i) => {
        const ms = d.f ? Date.parse(d.f.datetime) : Date.now();
        const weekday = clock.weekday.format(new Date(ms));
        const isToday = d.key === today;
        // "Today" where it fits; on narrow phones today keeps its weekday, highlighted
        const label = isToday
          ? `<span class="wd long">${esc(t.today)}</span><span class="wd short">${esc(weekday)}</span>`
          : `<span class="wd">${esc(weekday)}</span>`;
        return `<button class="${[i === this._dayIndex ? "sel" : "", isToday ? "today" : ""].join(" ").trim()}" data-day="${i}" aria-pressed="${i === this._dayIndex}"${isToday ? ` aria-label="${esc(t.today)}"` : ""}>
          ${label}<span class="dn">${esc(clock.dayNum.format(new Date(ms)))}</span></button>`;
      })
      .join("");
    const metricButtons = this._available()
      .map(
        (m) => `<button class="${m === metric ? "sel" : ""}" data-metric="${m}" aria-pressed="${m === metric}">
          <ha-icon icon="${METRIC_ICONS[m]}"></ha-icon>${esc(t.metrics[m])}</button>`,
      )
      .join("");

    const body = metric === "confidence" ? this._renderConfidence() : metric === "wind" ? this._renderWind() : this._renderMetric(metric);

    const root = this.shadowRoot;
    let sheet = root.querySelector(".sheet");
    if (!sheet) {
      // the frame is built once per opening; only its contents change later
      root.innerHTML = `<style>${SHEET_STYLE}</style><div class="backdrop"></div><div class="sheet" role="dialog" aria-modal="true"></div>`;
      const backdrop = root.querySelector(".backdrop");
      backdrop.addEventListener("click", () => this.close());
      // the page behind must not scroll while the sheet is open
      backdrop.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
      sheet = root.querySelector(".sheet");
      this._bindSwipe(sheet, backdrop);
    }
    sheet.setAttribute("aria-label", t.metrics[metric]);
    sheet.setAttribute("lang", this._ctx.lang);
    sheet.innerHTML = `
      <div class="head">
        <div class="grab"></div>
        <header>
          <div class="title"><ha-icon icon="${METRIC_ICONS[metric]}"></ha-icon>${esc(t.metrics[metric])}</div>
          <button class="close" aria-label="${esc(t.close)}"><ha-icon icon="mdi:close"></ha-icon></button>
        </header>
      </div>
      <div class="body">
        ${metric === "confidence" || metric === "wind" ? "" : `<div class="days">${dayButtons}</div>`}
        <div class="metrics">${metricButtons}</div>
        ${body}
      </div>`;

    root.querySelector(".close").addEventListener("click", () => (this._sheetMode() ? this._dismiss() : this.close()));
    root.querySelectorAll("[data-day]").forEach((b) =>
      b.addEventListener("click", () => {
        this._dayIndex = Number(b.dataset.day);
        this._focusHour = null;
        this._render(true);
      }),
    );
    root.querySelectorAll("[data-metric]").forEach((b) =>
      b.addEventListener("click", () => {
        this._metric = b.dataset.metric;
        this._render(true, true);
      }),
    );
    this._bindChart();
    if (keepScroll) sheet.querySelector(".body").scrollTop = sheetScroll;
    const chips = root.querySelector(".metrics");
    chips.scrollLeft = chipsScroll;
    if (revealChip) {
      // bring the chosen chip into view without moving the sheet itself
      const sel = chips.querySelector(".sel");
      if (sel) {
        const left = sel.offsetLeft - chips.offsetLeft;
        if (left < chips.scrollLeft) chips.scrollLeft = left - 20;
        else if (left + sel.offsetWidth > chips.scrollLeft + chips.clientWidth) chips.scrollLeft = left + sel.offsetWidth - chips.clientWidth + 20;
      }
    }
  }

  // Headline, chart, summary and about for an hourly metric.
  _renderMetric(metric) {
    const t = this._t;
    const days = this._days();
    const day = days[this._dayIndex];
    const clock = this._clock();
    const deg = "°";
    const u = this._units();
    let headline = "";
    let summary = [];
    let chartHtml = "";
    let extra = "";

    if (metric === "air") {
      const air = this._airSeries();
      chartHtml = this._chart([{ points: air.pm25, color: "#f4d03f", label: "PM2.5" }, { points: air.pm10, color: "#a8e0ff", label: "PM10" }], {
        unit: " µg/m³", digits: 0, kind: "line", zero: true,
      });
      const level = this._ctx.details?.air?.eu;
      const obs = (this._ctx.details?.observed || []).filter((o) => o.now).pop();
      headline = `<div class="headline"><span class="big text">${esc(level ? t.aqi[level] : "–")}</span></div>`;
      if (level) summary.push(t.s.airNow(t.aqi[level], isNum(obs?.pm25) ? `${this._fmt(obs.pm25)} µg/m³` : "", isNum(obs?.pm10) ? `${this._fmt(obs.pm10)} µg/m³` : ""));
      const future = air.pm25.filter((p) => !p.past);
      if (future.length) {
        const peak = future.reduce((a, b) => (b.v > a.v ? b : a));
        summary.push(t.s.airPeak(`${this._fmt(peak.v)} µg/m³`, clock.time.format(new Date(peak.ms))));
      }
      const cur = AQI_LEVELS.indexOf(level);
      extra = `<div class="scale">${AQI_COLORS.map((c, i) => `<div style="background:${c}" class="${i === cur ? "cur" : ""}"></div>`).join("")}</div>
        <div class="scale-labels">${AQI_LEVELS.map((l) => `<span>${esc(t.aqi[l])}</span>`).join("")}</div>`;
    } else {
      const points = this._series(metric);
      const dayName = day?.f ? clock.longDay.format(new Date(Date.parse(day.f.datetime))) : "";
      if (metric === "temperature") {
        const f = day?.f;
        const vals = points.map((p) => p.v);
        // the day's extremes: the forecast's, widened by what was already measured today
        const his = [f?.temperature, ...vals].filter(isNum);
        const los = [f?.templow ?? f?.temperature, ...vals].filter(isNum);
        const hi = his.length ? Math.max(...his) : null;
        const lo = los.length ? Math.min(...los) : null;
        const cond = f?.condition;
        headline = `<div class="headline"><span class="big">${this._fmt(hi)}${deg} <span class="lo">${this._fmt(lo)}${deg}</span></span>
          ${cond ? `<span class="cond"><ha-icon icon="${CONDITION_ICONS[cond] || "mdi:weather-cloudy"}"></ha-icon>${esc(this._conditionName(cond))}</span>` : ""}</div>`;
        if (points.length) {
          const max = points.reduce((a, b) => (b.v > a.v ? b : a));
          const min = points.reduce((a, b) => (b.v < a.v ? b : a));
          summary.push(t.s.hiLo(`${this._fmt(max.v)}${deg}`, clock.time.format(new Date(max.ms)), `${this._fmt(min.v)}${deg}`, clock.time.format(new Date(min.ms))));
        }
        const normal = (this._ctx.details?.normals || []).find((n) => n.date === day?.key);
        if (normal && isNum(hi)) {
          const nhi = this._fromMetric("t", normal.high);
          const nlo = this._fromMetric("t", normal.low);
          const nText = `${this._fmt(nhi)}${deg} / ${this._fmt(nlo)}${deg}`;
          const diff = hi - nhi;
          summary.push(Math.abs(diff) < 1 ? t.s.nearNormal(nText) : diff > 0 ? t.s.warmer(`${this._fmt(diff)}${deg}`, nText) : t.s.colder(`${this._fmt(-diff)}${deg}`, nText));
          headline += `<div class="dayname">${esc(dayName)} · <span class="chip">${esc(t.normal)} ↑${this._fmt(nhi)}${deg} ↓${this._fmt(nlo)}${deg}</span></div>`;
        } else {
          headline += `<div class="dayname">${esc(dayName)}</div>`;
        }
        chartHtml = this._chart([{ points, color: "temp" }], { unit: deg, digits: 0, kind: "line", icons: true });
      } else if (metric === "precipitation") {
        const max = points.length ? points.reduce((a, b) => (b.v > a.v ? b : a)) : null;
        const dayPop = isNum(day?.f?.precipitation_probability) ? day.f.precipitation_probability : max?.v;
        headline = `<div class="headline"><span class="big">${isNum(dayPop) ? `${this._fmt(dayPop)}%` : "–"}</span></div><div class="dayname">${esc(dayName)}</div>`;
        if (!max || max.v < 20) summary.push(t.s.rainNone);
        else {
          const likely = points.filter((p) => p.v >= 50);
          if (likely.length) {
            const a = clock.time.format(new Date(likely[0].ms));
            const b = clock.time.format(new Date(likely[likely.length - 1].ms + 3600 * 1000));
            summary.push(t.s.rainLikely(a, b, `${this._fmt(max.v)}%`));
          } else summary.push(t.s.rainSmall(`${this._fmt(max.v)}%`, clock.time.format(new Date(max.ms))));
        }
        chartHtml = this._chart([{ points, color: "#64b5ff" }], { unit: "%", digits: 0, kind: "bars", min: 0, max: 100 });
      } else {
        const vals = points.map((p) => p.v);
        const lo = vals.length ? Math.min(...vals) : null;
        const hi = vals.length ? Math.max(...vals) : null;
        const unit = metric === "humidity" ? "%" : metric === "pressure" ? ` ${u.p}` : deg;
        const digits = metric === "pressure" ? this._pressureDigits() : 0;
        const now = this._ctx.hass.states[this._ctx.entity]?.attributes || {};
        const isToday = day?.key === clock.key(Date.now());
        if (metric === "humidity") {
          const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
          headline = `<div class="headline"><span class="big">${this._fmt(isToday && isNum(now.humidity) ? now.humidity : avg)}%</span></div>`;
          if (vals.length) summary.push(t.s.humidity(`${this._fmt(avg)}%`, `${this._fmt(lo)}%`, `${this._fmt(hi)}%`));
          if (isToday && isNum(now.dew_point)) summary.push(t.s.dewNow(`${this._fmt(now.dew_point)}${deg}`));
        } else if (metric === "dew_point") {
          headline = `<div class="headline"><span class="big">${this._fmt(isToday && isNum(now.dew_point) ? now.dew_point : hi)}${deg}</span></div>`;
          if (vals.length) {
            summary.push(t.s.dewRange(`${this._fmt(lo)}${deg}`, `${this._fmt(hi)}${deg}`));
            const c = this._toCelsius(hi);
            summary.push(c < 10 ? t.s.dewDry : c < 16 ? t.s.dewComfort : c < 20 ? t.s.dewHumid : t.s.dewMuggy);
          }
        } else if (metric === "feels_like") {
          headline = `<div class="headline"><span class="big">${this._fmt(isToday && isNum(now.apparent_temperature) ? now.apparent_temperature : hi)}${deg}</span></div>`;
          if (vals.length) {
            summary.push(t.s.feelsRange(`${this._fmt(lo)}${deg}`, `${this._fmt(hi)}${deg}`));
            const temps = this._series("temperature").filter((p) => !p.past);
            const pairs = points.map((p) => [p, temps.find((q) => Math.abs(q.x - p.x) < 0.01)]).filter(([, q]) => q);
            if (pairs.length) {
              const diff = pairs.reduce((s, [p, q]) => s + (p.v - q.v), 0) / pairs.length;
              summary.push(diff <= -1 ? t.s.feelsColder(`${this._fmt(-diff)}${deg}`) : diff >= 1 ? t.s.feelsWarmer(`${this._fmt(diff)}${deg}`) : t.s.feelsSame);
            }
          }
        } else if (metric === "pressure") {
          const b = this._ctx.details?.barometer || {};
          headline = `<div class="headline"><span class="big">${this._fmt(isToday && isNum(now.pressure) ? now.pressure : vals[0], digits)}<span style="font-size:var(--ha-font-size-l,16px);font-weight:500"> ${esc(u.p)}</span></span></div>`;
          if (isToday && isNum(now.pressure)) {
            const change = isNum(b.change_3h) ? `${b.change_3h > 0 ? "+" : ""}${this._fmt(this._fromMetric("p", b.change_3h), Math.max(1, digits))} ${u.p}` : "";
            summary.push(t.s.pressureNow(`${this._fmt(now.pressure, digits)} ${u.p}`, t.trend[b.trend] || t.trend.steady, change));
            if (b.zambretti) {
              const i = ZAMBRETTI_KEYS.indexOf(b.zambretti);
              if (i >= 0) summary.push(t.s.barometer(t.zambretti[i]));
            }
          } else if (vals.length) {
            const mean = vals.reduce((a, c) => a + c, 0) / vals.length;
            const delta = vals[vals.length - 1] - vals[0];
            const step = this._fromMetric("p", 1);
            const word = delta > step ? t.delta.up : delta < -step ? t.delta.down : t.delta.flat;
            summary.push(t.s.pressureDay(`${this._fmt(mean, digits)} ${u.p}`, word));
          }
        }
        headline += `<div class="dayname">${esc(dayName)}</div>`;
        chartHtml = this._chart([{ points, color: { humidity: "#7fd1ff", dew_point: "#9be7c4", feels_like: "temp", pressure: "#d7c4ff" }[metric] }], {
          unit, digits, kind: "line", min: metric === "humidity" ? 0 : undefined, max: metric === "humidity" ? 100 : undefined,
        });
      }
    }

    return `${headline}${chartHtml}
      ${summary.length ? `<section><h3>${esc(t.summary)}</h3><div class="card">${summary.map((s) => `<p>${esc(s)}</p>`).join("")}${extra}</div></section>` : extra ? `<section><div class="card">${extra}</div></section>` : ""}
      <section><h3>${esc(t.about)}</h3><div class="about">${esc(t.aboutText[metric])}</div></section>`;
  }

  _conditionName(condition) {
    const key = `component.weather.entity_component._.state.${condition}`;
    const localized = this._ctx.hass.localize?.(key);
    return localized && localized !== key ? localized : this._t.conditions[condition] || condition;
  }

  _renderWind() {
    const t = this._t;
    const a = this._ctx.hass.states[this._ctx.entity]?.attributes || {};
    const bearing = isNum(a.wind_bearing) ? a.wind_bearing : null;
    const dir = bearing !== null ? t.compass[Math.round(bearing / 22.5) % 16] : "";
    const speed = `${this._fmt(a.wind_speed, 1)} ${a.wind_speed_unit || ""}`;
    const compass = `<svg class="compass" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/>
      ${["N", "E", "S", "W"].map((c, i) => `<text x="${60 + 44 * Math.sin((i * Math.PI) / 2)}" y="${64 - 44 * Math.cos((i * Math.PI) / 2)}" text-anchor="middle">${esc(t.compass[i * 4])}</text>`).join("")}
      ${bearing !== null ? `<g transform="rotate(${(bearing + 180) % 360} 60 60)"><path d="M60 22 L68 62 L60 56 L52 62 Z" fill="#fff"/></g>` : ""}
    </svg>`;
    return `<div class="headline"><span class="big">${esc(speed)}</span></div>${compass}
      <section><h3>${esc(t.summary)}</h3><div class="card"><p>${esc(t.s.windNow(speed, dir))}</p></div></section>
      <section><h3>${esc(t.about)}</h3><div class="about">${esc(t.aboutText.wind)}</div></section>`;
  }

  _renderConfidence() {
    const t = this._t;
    const m = t.model;
    const d = this._ctx.details;
    if (!d) return "";
    const model = d.model || {};
    const u = this._units();
    const facts = [
      [m.status, m.states[model.status] || model.status],
      [m.history, m.days(this._fmt(model.history_days))],
      [m.analogs, this._fmt(model.analogs)],
      [m.precipitation, m.sources[model.precipitation_source] || model.precipitation_source],
      [m.correction, d.self_correction ? m.on : m.off],
    ];
    const leads = ["1", "6", "24", "72", "168"];
    const L = d.learning || {};
    const cell = (v, kind) => {
      const e = v?.mae;
      if (!isNum(e)) return "–";
      if (kind === "t") return `±${this._fmt(u.t === "°F" ? e * 1.8 : e, 1)}°`;
      if (kind === "p") return `±${this._fmt(e * (PRESSURE_FACTORS[u.p] ?? 1), Math.max(1, this._pressureDigits()))}`;
      return `±${this._fmt(e, 0)}%`;
    };
    const anyChecks = leads.some((h) => (L.temperature?.[h]?.samples || 0) >= 3);
    const rows = leads
      .map(
        (h) => `<tr><td>${esc(m.lead(Number(h)))}<br><small>${esc(m.checks(L.temperature?.[h]?.samples || 0))}</small></td>
          <td>${cell(L.temperature?.[h], "t")}</td><td>${cell(L.humidity?.[h], "h")}</td><td>${cell(L.pressure?.[h], "p")}</td></tr>`,
      )
      .join("");
    return `<div class="headline"><span class="big">${this._fmt(model.confidence_24h)}%</span></div>
      <div class="dayname">${esc(this._t.model.ahead24)}</div>
      <section><div class="facts">${facts.map(([k, v]) => `<div class="fact"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join("")}</div></section>
      <section><h3>${esc(m.error)}</h3><div class="card">
        <table><thead><tr><th></th><th>${esc(t.metrics.temperature)}</th><th>${esc(t.metrics.humidity)}</th><th>${esc(t.metrics.pressure)}, ${esc(u.p)}</th></tr></thead>
        <tbody>${rows}</tbody></table>
        ${anyChecks ? "" : `<p class="about" style="margin-top:8px">${esc(m.notYet)}</p>`}
      </div></section>
      <section><h3>${esc(t.about)}</h3><div class="about">${esc(t.aboutText.confidence)}</div></section>`;
  }

  // ------------------------------------------------------------ chart
  // series: [{ points, color: css color | "temp", label }]
  _chart(series, opts) {
    const all = series.flatMap((s) => s.points);
    if (!all.length) return `<div class="chart"><div class="empty">${esc(this._t.chartEmpty)}</div></div>`;
    // draw at the real width so labels keep their size on phones
    const W = Math.round(Math.min(680, Math.max(300, (window.innerWidth || 680) - 40)));
    const H = W < 500 ? 190 : 220;
    const left = 40;
    const right = 8;
    const top = 26;
    const bottom = 26;
    let min = opts.min ?? Math.min(...all.map((p) => p.v));
    let max = opts.max ?? Math.max(...all.map((p) => p.v));
    if (opts.zero) min = Math.min(0, min);
    if (max - min < 1e-6) {
      max += 1;
      min -= 1;
    }
    const fixed = opts.min !== undefined && opts.max !== undefined;
    if (!fixed) {
      const pad = (max - min) * 0.1;
      if (!opts.zero) min -= pad;
      max += pad;
    }
    // round the axis to a "nice" step so the labels read 2, 4, 6…
    const raw = (max - min) / 4;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = fixed ? raw : (raw >= 1 && !opts.digits ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((k) => k * mag).find((k) => k >= raw) || raw;
    if (!fixed) {
      min = Math.floor(min / step) * step;
      max = Math.ceil(max / step) * step;
    }
    const tickDigits = Math.max(opts.digits || 0, step < 1 ? Math.ceil(-Math.log10(step)) : 0);
    const x = (h) => left + (h / 24) * (W - left - right);
    const y = (v) => top + (1 - (v - min) / (max - min)) * (H - top - bottom);
    this._chartGeom = { W, H, left, right, top, bottom, min, max, series, opts };

    // grid + labels
    let grid = "";
    for (let v = min; v <= max + step / 1000; v += step) {
      grid += `<line class="grid" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/>
        <text x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${esc(this._fmt(v, tickDigits))}</text>`;
    }
    const clock = this._clock();
    for (let h = 0; h <= 24; h += 6) {
      const label = h === 24 ? "" : clock.axisHour(h);
      grid += `<text x="${x(h)}" y="${H - 6}" text-anchor="${h === 0 ? "start" : "middle"}">${esc(label)}</text>`;
    }
    const isToday = this._days()[this._dayIndex]?.key === clock.key(Date.now());
    if (isToday) {
      const nx = x(clock.hour(Date.now()));
      grid += `<line class="now" x1="${nx}" x2="${nx}" y1="${top - 6}" y2="${H - bottom}"/>`;
    }

    let defs = "";
    let marks = "";
    series.forEach((s, si) => {
      const pts = s.points;
      if (!pts.length) return;
      let stroke = s.color;
      if (s.color === "temp") {
        // a vertical gradient: each height gets the colour of its temperature
        const stops = [0, 0.25, 0.5, 0.75, 1]
          .map((k) => `<stop offset="${k}" stop-color="${tempColor(this._toCelsius(max - (max - min) * k))}"/>`)
          .join("");
        defs += `<linearGradient id="g${si}" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${H - bottom}">${stops}</linearGradient>`;
        stroke = `url(#g${si})`;
      }
      if (opts.kind === "bars") {
        const bw = Math.max(4, ((W - left - right) / 24) * 0.62);
        for (const p of pts) {
          const h0 = y(min);
          const h1 = y(p.v);
          marks += `<rect x="${x(p.x) - bw / 2 + ((W - left - right) / 48)}" y="${h1}" width="${bw}" height="${Math.max(1.5, h0 - h1)}" rx="3" fill="${stroke}" opacity="${p.v >= 50 ? 1 : 0.6}"/>`;
        }
        return;
      }
      const path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.x).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
      const fillId = `f${si}`;
      defs += `<linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color === "temp" ? "#fff" : s.color}" stop-opacity=".22"/><stop offset="1" stop-color="${s.color === "temp" ? "#fff" : s.color}" stop-opacity="0"/></linearGradient>`;
      if (series.length === 1) {
        marks += `<path d="${path} L${x(pts[pts.length - 1].x)},${y(min)} L${x(pts[0].x)},${y(min)} Z" fill="url(#${fillId})"/>`;
      }
      // observed part a little thinner and dimmer than the forecast
      const past = pts.filter((p) => p.past);
      const future = pts.filter((p) => !p.past);
      const seg = (arr) => arr.map((p, i) => `${i ? "L" : "M"}${x(p.x).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
      if (past.length > 1) marks += `<path d="${seg(past)}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>`;
      const futureStart = past.length ? [past[past.length - 1], ...future] : future;
      if (futureStart.length > 1) marks += `<path d="${seg(futureStart)}" fill="none" stroke="${stroke}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (pts.length === 1) marks += `<circle cx="${x(pts[0].x)}" cy="${y(pts[0].v)}" r="4" fill="${stroke}"/>`;
      if (s.label) {
        const lp = pts[pts.length - 1];
        marks += `<text x="${Math.min(x(lp.x) + 6, W - right - 40)}" y="${y(lp.v) - 8}" style="fill:${s.color};font-weight:700">${esc(s.label)}</text>`;
      }
    });

    let icons = "";
    if (opts.icons) {
      const conds = series[0].points.filter((p) => p.condition);
      const slots = [];
      for (let h = 0; h < 24; h += 3) {
        const p = conds.find((q) => q.x >= h && q.x < h + 3);
        slots.push(p ? `<ha-icon icon="${this._iconFor(p.condition, p.x)}"></ha-icon>` : "<span></span>");
      }
      const pl = (left / W) * 100;
      const pr = (right / W) * 100;
      icons = `<div class="icons" style="margin-left:${pl}%;margin-right:${pr}%">${slots.join("")}</div>`;
    }
    return `<div class="chart">${icons}
      <svg class="plot" viewBox="0 0 ${W} ${H}" role="img"><defs>${defs}</defs>${grid}${marks}
        <g class="scrub" style="display:none"><line class="rule" y1="${top - 6}" y2="${H - bottom}"/><circle r="6" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width="2"/></g>
      </svg><div class="tip" style="display:none"></div></div>`;
  }

  _iconFor(condition, hour) {
    const sun = this._ctx.hass.states["sun.sun"];
    let night = hour < 7 || hour >= 19;
    if (sun?.attributes?.next_rising && sun?.attributes?.next_setting) {
      const rise = this._clock().hour(Date.parse(sun.attributes.next_rising));
      const set = this._clock().hour(Date.parse(sun.attributes.next_setting));
      night = hour + 0.5 < rise || hour + 0.5 >= set;
    }
    if (night && condition === "sunny") return "mdi:weather-night";
    if (night && condition === "partlycloudy") return "mdi:weather-night-partly-cloudy";
    return CONDITION_ICONS[condition] || "mdi:weather-cloudy";
  }

  // Scrub along the chart: a rule, a dot and the value at that hour.
  _bindChart() {
    const chart = this.shadowRoot.querySelector(".chart");
    const svg = chart?.querySelector("svg.plot");
    const g = this._chartGeom;
    if (!svg || !g) return;
    const scrub = svg.querySelector(".scrub");
    const rule = scrub.querySelector("line");
    const dot = scrub.querySelector("circle");
    const tip = chart.querySelector(".tip");
    const pts = g.series.find((s) => s.points.length)?.points || [];
    const clock = this._clock();
    const show = (hour) => {
      if (!pts.length) return;
      const p = pts.reduce((a, b) => (Math.abs(b.x - hour) < Math.abs(a.x - hour) ? b : a));
      const px = g.left + (p.x / 24) * (g.W - g.left - g.right);
      const py = g.top + (1 - (p.v - g.min) / (g.max - g.min)) * (g.H - g.top - g.bottom);
      scrub.style.display = "";
      rule.setAttribute("x1", px);
      rule.setAttribute("x2", px);
      dot.setAttribute("cx", px);
      dot.setAttribute("cy", g.opts.kind === "bars" ? py : py);
      const scale = svg.getBoundingClientRect().width / g.W;
      tip.style.display = "";
      tip.style.left = `${px * scale}px`;
      tip.style.top = `${(chart.querySelector(".icons")?.offsetHeight || 0) - 4}px`;
      const unit = g.opts.unit || "";
      tip.textContent = `${clock.time.format(new Date(p.ms))} · ${this._fmt(p.v, g.opts.digits)}${unit}`;
      // keep it inside the chart near the edges instead of sticking out
      const half = tip.offsetWidth / 2;
      const width = chart.clientWidth;
      tip.style.left = `${Math.min(Math.max(px * scale, half), Math.max(half, width - half))}px`;
    };
    const hide = () => {
      this._focusHour = null;
      scrub.style.display = "none";
      tip.style.display = "none";
    };
    const hourAt = (e) => {
      const rect = svg.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * g.W;
      return Math.max(0, Math.min(24, ((sx - g.left) / (g.W - g.left - g.right)) * 24));
    };
    const track = (e) => {
      this._focusHour = hourAt(e);
      show(this._focusHour);
    };
    svg.addEventListener("pointermove", track);
    svg.addEventListener("pointerdown", track);
    svg.addEventListener("pointerleave", hide);
    if (this._focusHour !== null && this._focusHour !== undefined) show(this._focusHour);
  }
}

// =================================================================== panel
class LocalWeatherPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._stations = null;
    this._station = null;
    this._forecast = { hourly: null, daily: null };
    this._subs = [];
    this._details = null;
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._start();
    if (this._card) this._card.hass = hass;
    if (this._menu) this._menu.hass = hass;
    this._sheet?.update(this._ctx());
  }

  set narrow(narrow) {
    this._narrow = narrow;
    if (this._menu) this._menu.narrow = narrow;
  }

  set panel(panel) {
    this._panel = panel;
  }

  set route(route) {
    this._route = route;
  }

  get _lang() {
    return (this._hass?.locale?.language || this._hass?.language || "en").startsWith("ru") ? "ru" : "en";
  }

  _ctx() {
    const timeZone = this._hass?.locale?.time_zone === "local" ? undefined : this._hass?.config?.time_zone;
    return {
      hass: this._hass,
      entity: this._station?.weather_entity,
      hourly: this._forecast.hourly,
      daily: this._forecast.daily,
      details: this._details,
      lang: this._lang,
      timeZone,
    };
  }

  connectedCallback() {
    if (this._hass && !this._started) this._start();
    this._timer = setInterval(() => {
      if (!document.hidden) this._loadDetails();
    }, DETAILS_REFRESH_MS);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
    this._unsubscribe();
    this._started = false;
  }

  async _start() {
    if (this._started || !this.isConnected) return;
    this._started = true;
    try {
      await this._load();
    } catch (err) {
      // never leave an empty page: say what went wrong
      console.error("Local Weather Station app:", err);
      this.shadowRoot.innerHTML = `<style>${PANEL_STYLE}</style><div class="toolbar"></div>
        <div class="empty"><div class="big">${esc(T[this._lang].failed)}</div><div class="sub">${esc(err?.message || err)}</div></div>`;
      this._mountMenu();
    }
  }

  async _load() {
    // The card is loaded on every page already; make sure of it here too.
    const version = this._panel?.config?.asset_version;
    if (!customElements.get("local-weather-card")) {
      await import(`./local-weather-card.js${version ? `?v=${version}` : ""}`);
    }
    try {
      const result = await this._hass.connection.sendMessagePromise({ type: `${DOMAIN}/stations` });
      this._stations = result.stations || [];
    } catch (err) {
      this._stations = [];
    }
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      saved = null;
    }
    this._station = this._stations.find((s) => s.entry_id === saved) || this._stations[0] || null;
    this._render();
    this._selectStation(this._station);
  }

  _render() {
    const t = T[this._lang];
    if (!this._stations?.length) {
      this.shadowRoot.innerHTML = `<style>${PANEL_STYLE}</style>
        <div class="toolbar"></div>
        <div class="empty"><div class="big">${esc(t.noStations)}</div><div class="sub">${esc(t.addStation)}</div>
        <div><a href="/config/integrations/integration/${DOMAIN}">${esc(t.open)}</a></div></div>`;
      this._mountMenu();
      return;
    }
    const options = this._stations.length > 1
      ? `<select aria-label="Station">${this._stations.map((s) => `<option value="${esc(s.entry_id)}" ${s === this._station ? "selected" : ""}>${esc(s.title)}</option>`).join("")}</select>`
      : "";
    this.shadowRoot.innerHTML = `<style>${PANEL_STYLE}</style>
      <div class="scroll"><local-weather-card></local-weather-card></div>
      <div class="toolbar"><span class="name"></span>${options}</div>
      <local-weather-detail-sheet></local-weather-detail-sheet>`;
    this._mountMenu();
    this._card = this.shadowRoot.querySelector("local-weather-card");
    this._sheet = this.shadowRoot.querySelector("local-weather-detail-sheet");
    this._card.addEventListener("lws-detail", async (e) => {
      if (!this._details) await this._loadDetails();
      this._sheet.open(e.detail, this._ctx());
    });
    this.shadowRoot.querySelector("select")?.addEventListener("change", (e) => {
      const station = this._stations.find((s) => s.entry_id === e.target.value);
      this._selectStation(station);
    });
  }

  _mountMenu() {
    const toolbar = this.shadowRoot.querySelector(".toolbar");
    if (!toolbar) return;
    const menu = document.createElement("ha-menu-button");
    menu.hass = this._hass;
    menu.narrow = this._narrow;
    toolbar.prepend(menu);
    this._menu = menu;
  }

  _selectStation(station) {
    if (!station) return;
    this._station = station;
    try {
      localStorage.setItem(STORAGE_KEY, station.entry_id);
    } catch (err) {
      // private mode: just don't remember
    }
    this._details = null;
    this._forecast = { hourly: null, daily: null };
    if (this._card) {
      this._card.setConfig({
        entity: station.weather_entity,
        layout: "panel",
        details: true,
        hourly_count: 24,
        daily_count: 7,
        animated: true,
        show_details: true,
      });
      this._card.hass = this._hass;
    }
    this._subscribe();
    this._loadDetails();
  }

  _unsubscribe() {
    this._subs.forEach((p) => p.then((unsub) => unsub && unsub()).catch(() => {}));
    this._subs = [];
  }

  _subscribe() {
    this._unsubscribe();
    const entity = this._station?.weather_entity;
    if (!entity) return;
    for (const type of ["hourly", "daily"]) {
      this._subs.push(
        this._hass.connection
          .subscribeMessage(
            (msg) => {
              this._forecast[type] = msg.forecast || [];
              this._sheet?.update(this._ctx());
            },
            { type: "weather/subscribe_forecast", entity_id: entity, forecast_type: type },
          )
          .catch(() => null),
      );
    }
  }

  async _loadDetails() {
    if (!this._station || !this._hass) return;
    try {
      this._details = await this._hass.connection.sendMessagePromise({ type: `${DOMAIN}/details`, entry_id: this._station.entry_id });
      this._sheet?.update(this._ctx());
    } catch (err) {
      // keep the previous details
    }
  }
}

if (!customElements.get("local-weather-detail-sheet")) customElements.define("local-weather-detail-sheet", LocalWeatherDetailSheet);
if (!customElements.get("local-weather-panel")) customElements.define("local-weather-panel", LocalWeatherPanel);
