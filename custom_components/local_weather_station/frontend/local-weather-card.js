/*
 * Local Weather Card — an animated weather card for Home Assistant.
 * Bundled with the Local Weather Station integration, works with any weather entity.
 *
 * Everything is drawn on the viewing device (phone, tablet, browser): Home Assistant
 * only serves this file once and pushes ordinary state updates.
 *
 * With ❤️ by f1x6r
 * SPDX-License-Identifier: BSD-3-Clause
 */

const CARD_VERSION = "0.6.1";

const I18N = {
  en: {
    feels: "Feels like",
    hourly: "Next hours",
    daily: "7-day forecast",
    now: "Now",
    today: "Today",
    humidity: "Humidity",
    dew: "Dew point",
    pressure: "Pressure",
    wind: "Wind",
    air: "Air quality",
    barometer: "Barometer says",
    confidence: "Forecast confidence",
    history: "History",
    days: "d",
    feelsColder: "Feels colder than it is",
    feelsWarmer: "Feels warmer than it is",
    feelsSame: "Close to the actual temperature",
    trend: {
      falling_fast: "Falling fast",
      falling: "Falling",
      steady: "Steady",
      rising: "Rising",
      rising_fast: "Rising fast",
    },
    aqi: {
      good: "Good",
      fair: "Fair",
      moderate: "Moderate",
      poor: "Poor",
      very_poor: "Very poor",
      extremely_poor: "Extremely poor",
    },
    noEntity: "Entity not found",
    editor: {
      entity: "Weather entity",
      name: "Name (optional)",
      hourly_count: "Hours to show",
      daily_count: "Days to show",
      animated: "Animated sky",
      show_details: "Show detail tiles",
      info: "Second line",
      show_name: "Show the name",
      interactions: "Interactions",
      tap_action: "Tap behavior",
      hold_action: "Hold behavior",
      double_tap_action: "Double tap behavior",
    },
    badge: {
      info: {
        high_low: "Today's high and low",
        precipitation: "Chance of rain",
        condition: "Weather condition",
        feels_like: "Feels like",
        none: "Temperature only",
      },
      feels: "feels",
    },
  },
  ru: {
    feels: "Ощущается как",
    hourly: "Ближайшие часы",
    daily: "Прогноз на 7 дней",
    now: "Сейчас",
    today: "Сегодня",
    humidity: "Влажность",
    dew: "Точка росы",
    pressure: "Давление",
    wind: "Ветер",
    air: "Качество воздуха",
    barometer: "Барометр обещает",
    confidence: "Уверенность прогноза",
    history: "История",
    days: "дн.",
    feelsColder: "Ощущается холоднее",
    feelsWarmer: "Ощущается теплее",
    feelsSame: "Почти как на термометре",
    trend: {
      falling_fast: "Быстро падает",
      falling: "Падает",
      steady: "Стабильно",
      rising: "Растёт",
      rising_fast: "Быстро растёт",
    },
    aqi: {
      good: "Хорошее",
      fair: "Удовлетворительное",
      moderate: "Умеренное",
      poor: "Плохое",
      very_poor: "Очень плохое",
      extremely_poor: "Крайне плохое",
    },
    noEntity: "Сущность не найдена",
    editor: {
      entity: "Погодная сущность",
      name: "Название (необязательно)",
      hourly_count: "Сколько часов показывать",
      daily_count: "Сколько дней показывать",
      animated: "Анимированное небо",
      show_details: "Показывать плитки с деталями",
      info: "Вторая строка",
      show_name: "Показывать название",
      interactions: "Взаимодействия",
      tap_action: "Действие при нажатии",
      hold_action: "Действие при удержании",
      double_tap_action: "Действие при двойном нажатии",
    },
    badge: {
      info: {
        high_low: "Максимум и минимум сегодня",
        precipitation: "Вероятность осадков",
        condition: "Погодные условия",
        feels_like: "Ощущается как",
        none: "Только температура",
      },
      feels: "ощущ.",
    },
  },
};

const CONDITION_FALLBACK = {
  en: {
    "clear-night": "Clear night", cloudy: "Cloudy", exceptional: "Exceptional", fog: "Fog", hail: "Hail",
    lightning: "Lightning", "lightning-rainy": "Thunderstorm", partlycloudy: "Partly cloudy", pouring: "Pouring",
    rainy: "Rainy", snowy: "Snowy", "snowy-rainy": "Sleet", sunny: "Sunny", windy: "Windy", "windy-variant": "Windy",
  },
  ru: {
    "clear-night": "Ясно", cloudy: "Облачно", exceptional: "Чрезвычайное", fog: "Туман", hail: "Град",
    lightning: "Гроза", "lightning-rainy": "Гроза с дождём", partlycloudy: "Переменная облачность",
    pouring: "Ливень", rainy: "Дождь", snowy: "Снег", "snowy-rainy": "Снег с дождём", sunny: "Солнечно",
    windy: "Ветрено", "windy-variant": "Ветрено",
  },
};

const ZAMBRETTI = {
  keys: ["settled_fine", "fine_weather", "becoming_fine", "fine_becoming_less_settled", "fine_possible_showers", "fairly_fine_improving", "fairly_fine_showers_early", "fairly_fine_showery_later", "showery_early_improving", "changeable_mending", "fairly_fine_showers_likely", "unsettled_clearing_later", "unsettled_probably_improving", "showery_bright_intervals", "showery_becoming_less_settled", "changeable_some_rain", "unsettled_short_fine_intervals", "unsettled_rain_later", "unsettled_some_rain", "mostly_very_unsettled", "occasional_rain_worsening", "rain_at_times_very_unsettled", "rain_at_frequent_intervals", "rain_very_unsettled", "stormy_may_improve", "stormy_much_rain"],
  en: ["Settled fine", "Fine weather", "Becoming fine", "Fine, becoming less settled", "Fine, possible showers", "Fairly fine, improving", "Fairly fine, possible showers early", "Fairly fine, showery later", "Showery early, improving", "Changeable, mending", "Fairly fine, showers likely", "Rather unsettled, clearing later", "Unsettled, probably improving", "Showery, bright intervals", "Showery, becoming less settled", "Changeable, some rain", "Unsettled, short fine intervals", "Unsettled, rain later", "Unsettled, some rain", "Mostly very unsettled", "Occasional rain, worsening", "Rain at times, very unsettled", "Rain at frequent intervals", "Rain, very unsettled", "Stormy, may improve", "Stormy, much rain"],
  ru: ["Устойчивая ясная погода", "Ясно", "Прояснение", "Ясно, но погода портится", "Ясно, возможны ливни", "Преимущественно ясно, улучшение", "Преимущественно ясно, вначале возможны ливни", "Преимущественно ясно, позже ливни", "Вначале ливни, затем улучшение", "Переменчиво, улучшение", "Преимущественно ясно, вероятны ливни", "Неустойчиво, позже прояснение", "Неустойчиво, вероятно улучшение", "Ливни с прояснениями", "Ливни, погода портится", "Переменчиво, небольшой дождь", "Неустойчиво, короткие прояснения", "Неустойчиво, позже дождь", "Неустойчиво, временами дождь", "Очень неустойчивая погода", "Временами дождь, ухудшение", "Периодический дождь, очень неустойчиво", "Частые дожди", "Дождь, очень неустойчиво", "Шторм, возможно улучшение", "Шторм, сильный дождь"],
};

const ICONS = {
  "clear-night": "mdi:weather-night",
  cloudy: "mdi:weather-cloudy",
  exceptional: "mdi:alert-circle-outline",
  fog: "mdi:weather-fog",
  hail: "mdi:weather-hail",
  lightning: "mdi:weather-lightning",
  "lightning-rainy": "mdi:weather-lightning-rainy",
  partlycloudy: "mdi:weather-partly-cloudy",
  pouring: "mdi:weather-pouring",
  rainy: "mdi:weather-rainy",
  snowy: "mdi:weather-snowy",
  "snowy-rainy": "mdi:weather-snowy-rainy",
  sunny: "mdi:weather-sunny",
  windy: "mdi:weather-windy",
  "windy-variant": "mdi:weather-windy-variant",
};

// Sky palettes: [top, bottom] for day and night.
const SKIES = {
  clear: { day: ["#2b6fd6", "#62b4f0"], night: ["#0b1630", "#26406b"] },
  partly: { day: ["#3c6fa8", "#7fa9d3"], night: ["#142238", "#34496a"] },
  cloudy: { day: ["#5b6a7d", "#93a3b5"], night: ["#1f2833", "#414e5e"] },
  rain: { day: ["#3d4b5c", "#687b8f"], night: ["#161e28", "#2f3c4b"] },
  storm: { day: ["#272b3a", "#4b4f68"], night: ["#0f1119", "#2a2c3e"] },
  snow: { day: ["#71849c", "#b7c5d5"], night: ["#25324a", "#4d6079"] },
  fog: { day: ["#8593a0", "#bcc6ce"], night: ["#343d47", "#58626c"] },
};

function skyFor(condition) {
  switch (condition) {
    case "sunny":
    case "clear-night":
      return "clear";
    case "partlycloudy":
    case "windy":
    case "windy-variant":
      return "partly";
    case "rainy":
    case "pouring":
    case "hail":
      return "rain";
    case "lightning":
    case "lightning-rainy":
      return "storm";
    case "snowy":
    case "snowy-rainy":
      return "snow";
    case "fog":
      return "fog";
    default:
      return "cloudy";
  }
}

// What the animated sky shows for a condition.
// The chance of precipitation each condition "usually" comes with. A higher
// chance than that brings more (and greyer) clouds, a lower one thins them out.
const EXPECTED_PRECIP = {
  sunny: 0, "clear-night": 0, partlycloudy: 0.1, windy: 0.1, "windy-variant": 0.15, cloudy: 0.25, fog: 0.1,
  rainy: 0.7, pouring: 0.85, hail: 0.8, lightning: 0.5, "lightning-rainy": 0.75, snowy: 0.6, "snowy-rainy": 0.65,
};

// Chance of precipitation in the next hours, 0…1, or null when unknown.
function nearPrecip(attributes, forecast) {
  const hourly = (forecast?.hourly || [])
    .slice(0, 3)
    .map((f) => f.precipitation_probability)
    .filter((v) => typeof v === "number" && Number.isFinite(v));
  if (hourly.length) return Math.max(...hourly) / 100;
  const chance = attributes?.precipitation_chance;
  if (typeof chance === "number" && Number.isFinite(chance)) return chance / 100;
  const today = forecast?.daily?.[0]?.precipitation_probability;
  if (typeof today === "number" && Number.isFinite(today)) return today / 100;
  return null;
}

function sceneFor(condition, night, precip = null) {
  const s = { clouds: 0, dark: false, rain: 0, snow: 0, fog: false, flash: false, sun: false, stars: false, grey: 0 };
  const scene = baseScene(condition, night, s);
  if (typeof precip === "number") {
    const expected = EXPECTED_PRECIP[condition] ?? 0.3;
    const p = Math.min(1, Math.max(0, precip));
    const min = scene.clouds > 0 ? 1 : 0;
    scene.clouds = Math.min(9, Math.max(min, Math.round(scene.clouds + (p - expected) * 6)));
    // rain on the way: the clouds turn grey before the sky does
    if (!scene.dark) scene.grey = Math.round(Math.min(1, Math.max(0, (p - 0.3) / 0.6)) * 10) / 10;
  }
  return scene;
}

function baseScene(condition, night, s) {
  switch (condition) {
    case "sunny":
      s.sun = !night;
      s.stars = night;
      break;
    case "clear-night":
      s.stars = true;
      break;
    case "partlycloudy":
    case "windy":
    case "windy-variant":
      s.clouds = 3;
      s.sun = !night;
      s.stars = night;
      break;
    case "cloudy":
      s.clouds = 6;
      break;
    case "rainy":
      s.clouds = 6;
      s.dark = true;
      s.rain = 1;
      break;
    case "pouring":
    case "hail":
      s.clouds = 7;
      s.dark = true;
      s.rain = 2.4;
      break;
    case "lightning":
      s.clouds = 7;
      s.dark = true;
      s.flash = true;
      break;
    case "lightning-rainy":
      s.clouds = 7;
      s.dark = true;
      s.rain = 1.8;
      s.flash = true;
      break;
    case "snowy":
      s.clouds = 5;
      s.snow = 1;
      break;
    case "snowy-rainy":
      s.clouds = 6;
      s.snow = 0.6;
      s.rain = 0.6;
      break;
    case "fog":
      s.clouds = 2;
      s.fog = true;
      break;
    default:
      s.clouds = 4;
  }
  return s;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function round(value) {
  return value === undefined || value === null || Number.isNaN(Number(value)) ? "–" : Math.round(Number(value));
}

// Colour for a temperature in °C on a cold → hot scale.
function tempColor(celsius) {
  const stops = [
    [-25, [120, 120, 255]],
    [-10, [90, 170, 255]],
    [0, [100, 215, 230]],
    [10, [130, 220, 150]],
    [20, [250, 210, 90]],
    [30, [255, 140, 70]],
    [40, [240, 80, 80]],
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


// ---------------------------------------------------------------- actions
// Tap / hold / double tap, executed by Home Assistant itself through the
// `hass-action` event (navigate, url, more-info, perform-action, assist…).
const ACTION_KEYS = ["tap_action", "hold_action", "double_tap_action"];
const HOLD_MS = 500;
const DOUBLE_TAP_MS = 250;
const MOVE_TOLERANCE_PX = 10;

function interactionsSchema(labels, tapDefault) {
  return {
    name: "interactions",
    type: "expandable",
    flatten: true,
    title: labels.interactions,
    schema: ACTION_KEYS.map((key) => ({
      name: key,
      selector: { ui_action: { default_action: key === "tap_action" ? tapDefault : "none" } },
    })),
  };
}

function hasAction(config, key) {
  const action = config?.[key]?.action;
  return Boolean(action) && action !== "none";
}

function fireAction(node, config, action) {
  const event = new Event("hass-action", { bubbles: true, composed: true });
  event.detail = {
    config: {
      entity: config.entity,
      tap_action: config.tap_action,
      hold_action: config.hold_action,
      double_tap_action: config.double_tap_action,
    },
    action,
  };
  node.dispatchEvent(event);
}

// Listens on `target`, reads the current config through `getConfig` (it can change).
function bindActions(target, getConfig, host) {
  let start = null;
  let holdTimer = null;
  let held = false;
  let tapTimer = null;
  const cancelHold = () => {
    clearTimeout(holdTimer);
    holdTimer = null;
  };
  target.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    held = false;
    cancelHold();
    if (hasAction(getConfig(), "hold_action")) {
      holdTimer = setTimeout(() => {
        held = true;
        fireAction(host, getConfig(), "hold");
      }, HOLD_MS);
    }
  });
  target.addEventListener("pointermove", (e) => {
    // A swipe (scrolling the hourly strip or the page) is not a tap.
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_TOLERANCE_PX) {
      start = null;
      cancelHold();
    }
  });
  const abort = () => {
    start = null;
    cancelHold();
  };
  target.addEventListener("pointercancel", abort);
  target.addEventListener("pointerleave", abort);
  target.addEventListener("pointerup", () => {
    cancelHold();
    if (!start || held) {
      start = null;
      return;
    }
    start = null;
    const config = getConfig();
    if (hasAction(config, "double_tap_action")) {
      if (tapTimer) {
        clearTimeout(tapTimer);
        tapTimer = null;
        fireAction(host, config, "double_tap");
      } else {
        tapTimer = setTimeout(() => {
          tapTimer = null;
          if (hasAction(getConfig(), "tap_action")) fireAction(host, getConfig(), "tap");
        }, DOUBLE_TAP_MS);
      }
    } else if (hasAction(config, "tap_action")) {
      fireAction(host, config, "tap");
    }
  });
  target.addEventListener("contextmenu", (e) => {
    if (hasAction(getConfig(), "hold_action")) e.preventDefault();
  });
  target.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && hasAction(getConfig(), "tap_action")) {
      e.preventDefault();
      fireAction(host, getConfig(), "tap");
    }
  });
}

const STYLE = `
  :host { display: block; }
  ha-card {
    position: relative; overflow: hidden; isolation: isolate;
    border-radius: var(--ha-card-border-radius, 20px);
    color: #fff; background: #345;
    font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif);
    font-weight: var(--ha-font-weight-body, 400);
    -webkit-font-smoothing: var(--ha-font-smoothing, antialiased);
    -moz-osx-font-smoothing: var(--ha-moz-osx-font-smoothing, grayscale);
    /* Home Assistant's own type scale (it follows the user's font size setting) */
    --lws-s: var(--ha-font-size-s, 12px);
    --lws-m: var(--ha-font-size-m, 14px);
    --lws-l: var(--ha-font-size-l, 16px);
    --lws-xl: var(--ha-font-size-xl, 20px);
    --lws-4xl: var(--ha-font-size-4xl, 32px);
    --lws-hero: calc(84px * var(--ha-font-size-scale, 1));
    --lws-medium: var(--ha-font-weight-medium, 500);
    --lws-bold: var(--ha-font-weight-bold, 700);
  }
  .sky { position: absolute; inset: 0; z-index: -1; transition: background 1.2s ease; }
  /* the sidebar app: a full-page sky, two columns on wide screens */
  ha-card.panel-layout { border-radius: 0; box-shadow: none; border: none; min-height: var(--lws-panel-height, 100vh); container-type: inline-size; }
  .panel-layout .content { max-width: 1120px; margin: 0 auto; padding: calc(var(--header-height, 56px) + 8px) 16px calc(32px + env(safe-area-inset-bottom)); gap: 16px; }
  .panel-layout .temp { font-size: calc(112px * var(--ha-font-size-scale, 1)); }
  .panel-layout .hero { padding: 12px 0 8px; }
  @container (min-width: 880px) {
    .panel-layout .content {
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
      grid-template-areas: "hero hero" "hourly tiles" "daily tiles";
      align-items: start; column-gap: 20px; padding-left: 32px; padding-right: 32px;
    }
    .panel-layout .hero { grid-area: hero; }
    .panel-layout [data-k="hourly"] { grid-area: hourly; }
    .panel-layout [data-k="daily"] { grid-area: daily; }
    .panel-layout .tiles { grid-area: tiles; grid-row: 2 / span 2; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  .details [data-detail] { cursor: pointer; -webkit-tap-highlight-color: transparent; transition: background .2s ease, transform .15s ease; border-radius: 12px; }
  .details .hour[data-detail]:hover, .details .day[data-detail]:hover { background: rgba(255,255,255,.1); }
  .details .tile[data-detail]:hover { background: rgba(255,255,255,.2); }
  .details [data-detail]:active { transform: scale(.98); }
  .details .day { padding-left: 6px; padding-right: 6px; margin: 0 -6px; }
  .details .hour { padding: 6px 0; }
  ha-card.clickable { cursor: pointer; transition: transform .15s ease; -webkit-tap-highlight-color: transparent; }
  ha-card.clickable:active { transform: scale(.992); }
  ha-card:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .sky > * { position: absolute; pointer-events: none; }
  canvas { inset: 0; width: 100%; height: 100%; }
  .glow {
    width: 360px; height: 360px; right: -120px; top: -140px; border-radius: 50%;
    background: radial-gradient(circle, rgba(255,236,170,.75) 0%, rgba(255,214,120,.28) 32%, rgba(255,214,120,0) 68%);
    animation: pulse 9s ease-in-out infinite; opacity: 0; transition: opacity 1.5s;
  }
  .glow.on { opacity: 1; }
  .cloud {
    top: 0; left: 0; height: 110px; border-radius: 60px; filter: blur(10px); opacity: .0;
    background:
      radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0)) 10% 60% / 45% 80% no-repeat,
      radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0)) 40% 35% / 55% 100% no-repeat,
      radial-gradient(closest-side, rgba(255,255,255,.95), rgba(255,255,255,0)) 75% 60% / 50% 85% no-repeat;
    animation: drift linear infinite; will-change: transform; transition: opacity 1.5s, filter 2s;
  }
  .cloud { filter: blur(10px) brightness(var(--cloud-light, 1)); }
  .dark .cloud { filter: blur(12px) brightness(.55); }
  .fog {
    left: -50%; width: 200%; height: 90px; opacity: 0; filter: blur(14px); transition: opacity 1.5s;
    background: linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.55) 20%, rgba(255,255,255,.25) 45%, rgba(255,255,255,.6) 70%, rgba(255,255,255,0));
    animation: fog ease-in-out infinite alternate;
  }
  .fog.on { opacity: .55; }
  .flash { inset: 0; background: #fff; opacity: 0; }
  .flash.go { animation: flash .9s ease-out; }
  .paused .cloud, .paused .fog, .paused .glow { animation-play-state: paused; }
  .static .cloud, .static .fog, .static .glow { animation: none; }
  @keyframes drift { from { transform: translateX(-70%); } to { transform: translateX(var(--travel, 900px)); } }
  @keyframes fog { from { transform: translateX(-12%); } to { transform: translateX(12%); } }
  @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
  @keyframes flash { 0% { opacity: 0; } 6% { opacity: .75; } 12% { opacity: .1; } 18% { opacity: .55; } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .cloud, .fog, .glow { animation: none !important; }
  }

  .content { position: relative; padding: 18px 16px 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; text-shadow: 0 1px 2px rgba(0,0,0,.18); }
  .hero { text-align: center; padding: 6px 0 4px; }
  .place { font-size: var(--lws-xl); font-weight: var(--lws-medium); letter-spacing: .01em; }
  .temp { font-size: var(--lws-hero); font-weight: var(--ha-font-weight-normal, 400); line-height: 1.05; margin-left: .2em; letter-spacing: -.02em; }
  .cond { font-size: var(--lws-xl); font-weight: var(--lws-medium); }
  .hl { font-size: var(--lws-l); font-weight: var(--lws-medium); opacity: .92; margin-top: 4px; }
  .content > *, .tiles > * { min-width: 0; }
  .panel {
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.16);
    backdrop-filter: blur(14px) saturate(140%); -webkit-backdrop-filter: blur(14px) saturate(140%);
    border-radius: 16px; padding: 10px 12px;
  }
  .dark-ui .panel { background: rgba(0,0,0,.16); }
  .title { font-size: var(--lws-s); font-weight: var(--lws-medium); text-transform: uppercase; letter-spacing: .06em; opacity: .8; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,.18); margin-bottom: 6px; display: flex; gap: 6px; align-items: center; }
  .title ha-icon { --mdc-icon-size: 16px; }
  /* The system scrollbar is hidden everywhere; a thin bar of our own shows up
     while the strip is scrolled (or a mouse moves over it) and fades out. */
  .hscroll { position: relative; }
  .hours { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; -ms-overflow-style: none; padding-bottom: 10px; overscroll-behavior-x: contain; }
  .hours::-webkit-scrollbar { display: none; width: 0; height: 0; background: transparent; }
  .sbar { position: absolute; left: 0; right: 0; bottom: 0; height: 8px; opacity: 0; pointer-events: none; transition: opacity .4s ease .1s; }
  .sbar.on { opacity: 1; pointer-events: auto; transition-delay: 0s; transition-duration: .15s; }
  .sbar .thumb { position: absolute; top: 2px; height: 4px; min-width: 24px; border-radius: 3px; background: rgba(255,255,255,.5); cursor: grab; touch-action: none;
    transition: top .15s ease, height .15s ease, background .15s ease; box-shadow: 0 0 2px rgba(0,0,0,.15); }
  .sbar:hover .thumb, .sbar .thumb.drag { top: 1px; height: 6px; background: rgba(255,255,255,.75); }
  .sbar .thumb.drag { cursor: grabbing; }
  .hour { flex: 0 0 58px; display: grid; justify-items: center; gap: 6px; font-size: var(--lws-l); }
  .hour .t { font-size: var(--lws-m); font-weight: var(--lws-medium); opacity: .88; }
  .hour .v { font-weight: var(--lws-medium); }
  .hour ha-icon, .day ha-icon { --mdc-icon-size: 26px; }
  .pop { font-size: var(--lws-s); color: #a8e0ff; font-weight: var(--lws-bold); min-height: 1em; line-height: 1; }
  .day { display: grid; grid-template-columns: 4.2em 2.6em 2.4em 1fr 2.4em; align-items: center; gap: 8px; padding: 8px 0; border-top: 1px solid rgba(255,255,255,.1); font-size: var(--lws-l); }
  .day:first-of-type { border-top: none; }
  .day .name { font-weight: var(--lws-medium); }
  .day .ico { display: grid; justify-items: center; line-height: 1; }
  .day .lo { text-align: right; opacity: .7; }
  .day .hi { text-align: right; font-weight: var(--lws-medium); }
  .bar { position: relative; height: 5px; border-radius: 3px; background: rgba(0,0,0,.18); }
  .bar .fill { position: absolute; top: 0; bottom: 0; border-radius: 3px; }
  .bar .dot { position: absolute; top: 50%; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px rgba(0,0,0,.25); }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
  .tile { min-height: 96px; display: grid; align-content: space-between; gap: 6px; }
  .tile.wide { grid-column: 1 / -1; min-height: auto; }
  .tile .big { font-size: var(--lws-4xl); font-weight: var(--ha-font-weight-normal, 400); display: flex; align-items: center; gap: 6px; line-height: 1.1; }
  .tile .big small { font-size: var(--lws-l); font-weight: var(--lws-medium); opacity: .85; margin-left: 2px; }
  .tile .sub { font-size: var(--lws-m); opacity: .88; line-height: 1.3; }
  .tile .text { font-size: var(--lws-xl); font-weight: var(--lws-medium); line-height: 1.25; overflow-wrap: anywhere; hyphens: auto; }
  .light-sky .panel { background: rgba(30,45,60,.2); }
  .light-sky .content { text-shadow: 0 1px 3px rgba(0,0,0,.35); }
  .arrow { --mdc-icon-size: 22px; transition: transform .6s; }
  .gauge { height: 5px; border-radius: 3px; background: linear-gradient(90deg, #4cd964, #ffd60a, #ff9f0a, #ff453a, #bf5af2); position: relative; }
  .gauge .dot { position: absolute; top: 50%; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px rgba(0,0,0,.3); }
  .warn { padding: 16px; }
  .sun-ico { color: #ffd76a; }
`;

class LocalWeatherCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._forecast = { hourly: null, daily: null };
    this._unsubs = [];
    this._visible = true;
    this._particles = [];
    this._splashes = [];
    this._panels = [];
    this._caps = [];
    this._prefill = 0;
    this._prefillUntil = 0;
    this._scene = null;
    this._raf = null;
    this._lastFrame = 0;
    this._flashTimer = null;
    this._built = false;
  }

  // ------------------------------------------------------------------ config
  static getConfigForm() {
    const lang = (document.documentElement.lang || navigator.language || "en").startsWith("ru") ? "ru" : "en";
    const labels = I18N[lang].editor;
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "weather" } } },
        { name: "name", selector: { text: {} } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "hourly_count", selector: { number: { min: 0, max: 48, mode: "box" } } },
            { name: "daily_count", selector: { number: { min: 0, max: 7, mode: "box" } } },
          ],
        },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "animated", selector: { boolean: {} } },
            { name: "show_details", selector: { boolean: {} } },
          ],
        },
        interactionsSchema(labels, "none"),
      ],
      computeLabel: (schema) => labels[schema.name],
    };
  }

  static getStubConfig(hass) {
    const weather = Object.keys(hass.states).filter((id) => id.startsWith("weather."));
    const ours = weather.find((id) => hass.states[id].attributes.model_status !== undefined);
    return { entity: ours || weather[0] || "", hourly_count: 12, daily_count: 7, animated: true, show_details: true };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("entity is required");
    const changedEntity = this._config && this._config.entity !== config.entity;
    this._config = { hourly_count: 12, daily_count: 7, animated: true, show_details: true, ...config };
    if (changedEntity) {
      this._forecast = { hourly: null, daily: null };
      this._resubscribe();
    }
    this._lastKey = null;
    this._syncInteractive();
    this._update();
  }

  // The card is clickable only when an action is configured.
  _syncInteractive() {
    if (!this._el) return;
    this._el.card.classList.toggle("panel-layout", this._config?.layout === "panel");
    this._el.card.classList.toggle("details", Boolean(this._config?.details));
    const interactive = ACTION_KEYS.some((key) => hasAction(this._config, key));
    this._el.card.classList.toggle("clickable", interactive);
    if (hasAction(this._config, "tap_action")) {
      this._el.card.setAttribute("role", "button");
      this._el.card.setAttribute("tabindex", "0");
    } else {
      this._el.card.removeAttribute("role");
      this._el.card.removeAttribute("tabindex");
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first || !this._unsubs.length) this._resubscribe();
    this._update();
  }

  getCardSize() {
    return 3 + (this._config?.hourly_count ? 2 : 0) + (this._config?.daily_count || 0) / 2 + (this._config?.show_details ? 3 : 0);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  get _t() {
    const lang = (this._hass?.locale?.language || this._hass?.language || "en").startsWith("ru") ? "ru" : "en";
    return I18N[lang];
  }

  get _lang() {
    return this._hass?.locale?.language || this._hass?.language || "en";
  }

  // --------------------------------------------------------------- lifecycle
  connectedCallback() {
    this._build();
    if (this._hass && !this._unsubs.length) this._resubscribe();
    this._observer = new IntersectionObserver((entries) => {
      this._visible = entries.some((e) => e.isIntersecting);
      this._syncRunning();
    });
    this._observer.observe(this);
    this._onVisibility = () => this._syncRunning();
    document.addEventListener("visibilitychange", this._onVisibility);
    this._resizeObs = new ResizeObserver(() => this._resizeCanvas());
    this._resizeObs.observe(this);
    this._syncRunning();
  }

  disconnectedCallback() {
    this._unsubscribe();
    this._observer?.disconnect();
    this._resizeObs?.disconnect();
    document.removeEventListener("visibilitychange", this._onVisibility);
    this._stop();
  }

  _unsubscribe() {
    this._unsubs.forEach((p) => p.then((unsub) => unsub && unsub()).catch(() => {}));
    this._unsubs = [];
  }

  _resubscribe() {
    this._unsubscribe();
    if (!this._hass?.connection || !this._config?.entity || !this.isConnected) return;
    for (const type of ["hourly", "daily"]) {
      const sub = this._hass.connection
        .subscribeMessage(
          (msg) => {
            this._forecast[type] = msg.forecast || [];
            this._lastKey = null;
            this._update();
          },
          { type: "weather/subscribe_forecast", entity_id: this._config.entity, forecast_type: type },
        )
        .catch(() => {
          this._forecast[type] = [];
          return null;
        });
      this._unsubs.push(sub);
    }
  }

  // ----------------------------------------------------------------- render
  _build() {
    if (this._built) return;
    this._built = true;
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="sky">
          <div class="glow"></div>
          <div class="clouds"></div>
          <div class="fogs"></div>
          <canvas></canvas>
          <div class="flash"></div>
        </div>
        <div class="content"></div>
      </ha-card>`;
    this._el = {
      card: this.shadowRoot.querySelector("ha-card"),
      sky: this.shadowRoot.querySelector(".sky"),
      glow: this.shadowRoot.querySelector(".glow"),
      clouds: this.shadowRoot.querySelector(".clouds"),
      fogs: this.shadowRoot.querySelector(".fogs"),
      canvas: this.shadowRoot.querySelector("canvas"),
      flash: this.shadowRoot.querySelector(".flash"),
      content: this.shadowRoot.querySelector(".content"),
    };
    this._ctx = this._el.canvas.getContext("2d");
    bindActions(this._el.card, () => this._config || {}, this);
    // With `details: true` (the sidebar app) every hour, day, tile and the big
    // temperature can be tapped; the host decides what to show.
    this._el.content.addEventListener("click", (e) => {
      if (!this._config?.details) return;
      const target = e.target.closest?.("[data-detail]");
      if (!target) return;
      e.stopPropagation();
      this.dispatchEvent(
        new CustomEvent("lws-detail", {
          detail: { kind: target.dataset.detail, index: Number(target.dataset.index ?? 0) },
          bubbles: true,
          composed: true,
        }),
      );
    });
    this._syncInteractive();
  }

  _isNight() {
    const sun = this._hass?.states["sun.sun"];
    if (sun) return sun.state === "below_horizon";
    const h = new Date().getHours();
    return h < 7 || h >= 19;
  }

  _sunHours() {
    const sun = this._hass?.states["sun.sun"];
    const tz = this._tz();
    const hourOf = (iso) => {
      if (!iso) return null;
      const parts = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "numeric", hourCycle: "h23", timeZone: tz }).formatToParts(new Date(iso));
      const get = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
      return get("hour") + get("minute") / 60;
    };
    return { rise: hourOf(sun?.attributes.next_rising) ?? 7, set: hourOf(sun?.attributes.next_setting) ?? 19 };
  }

  _tz() {
    return this._hass?.locale?.time_zone === "local" ? undefined : this._hass?.config?.time_zone;
  }

  _conditionName(condition) {
    const key = `component.weather.entity_component._.state.${condition}`;
    const localized = this._hass?.localize?.(key);
    if (localized && localized !== key) return localized;
    const lang = this._lang.startsWith("ru") ? "ru" : "en";
    return CONDITION_FALLBACK[lang][condition] || condition || "";
  }

  _icon(condition, night) {
    if (night && condition === "partlycloudy") return "mdi:weather-night-partly-cloudy";
    if (night && condition === "sunny") return "mdi:weather-night";
    return ICONS[condition] || "mdi:weather-cloudy";
  }

  _toCelsius(value, unit) {
    return unit === "°F" ? (value - 32) / 1.8 : value;
  }

  _update() {
    if (!this._hass || !this._config) return;
    this._build();
    const stateObj = this._hass.states[this._config.entity];
    const sun = this._hass.states["sun.sun"];
    const precip = nearPrecip(stateObj?.attributes, this._forecast);
    const key = [stateObj?.last_updated, stateObj?.state, sun?.state, this._forecast.hourly?.length, this._forecast.daily?.length, this._lang, precip].join("|");
    if (key === this._lastKey) return;
    this._lastKey = key;

    if (!stateObj) {
      this._el.content.innerHTML = `<div class="warn">${esc(this._t.noEntity)}: ${esc(this._config.entity)}</div>`;
      return;
    }
    const night = this._isNight();
    const condition = stateObj.state;
    this._applySky(condition, night, precip);
    // keep the hourly strip where the user scrolled it across re-renders
    const scrolled = this._el.content.querySelector(".hours")?.scrollLeft || 0;
    this._el.content.innerHTML = this._renderContent(stateObj, night);
    const hours = this._el.content.querySelector(".hours");
    if (hours) {
      hours.scrollLeft = scrolled;
      this._bindScrollbar(hours, scrolled > 0);
    }
    this._measurePanels();
    this._syncRunning();
    if (!this._raf) this._drawFrame(performance.now(), 0);
  }

  // A scrollbar that only appears while there is something going on.
  _bindScrollbar(strip, restored) {
    const bar = strip.parentElement.querySelector(".sbar");
    const thumb = bar?.querySelector(".thumb");
    if (!thumb) return;
    let hideTimer = null;
    let drag = null;
    const place = () => {
      const visible = strip.clientWidth;
      const total = strip.scrollWidth;
      if (total <= visible + 1) return false;
      const track = bar.clientWidth;
      const width = Math.max(24, (visible / total) * track);
      const left = (strip.scrollLeft / (total - visible)) * (track - width);
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translateX(${left}px)`;
      return true;
    };
    const show = () => {
      if (!place()) return;
      bar.classList.add("on");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        if (!drag && !bar.matches(":hover")) bar.classList.remove("on");
      }, 1200);
    };
    // restoring the position after a re-render is not the user's scrolling
    let quiet = restored;
    strip.addEventListener(
      "scroll",
      () => {
        if (quiet) quiet = false;
        else show();
      },
      { passive: true },
    );
    // a mouse moving over the strip counts as activity, so the bar can be grabbed;
    // touch and pen just scroll
    strip.parentElement.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") show();
    });
    bar.addEventListener("pointerleave", show);
    thumb.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      drag = { x: e.clientX, left: strip.scrollLeft };
      thumb.classList.add("drag");
      thumb.setPointerCapture?.(e.pointerId);
    });
    thumb.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const track = bar.clientWidth - thumb.offsetWidth;
      const range = strip.scrollWidth - strip.clientWidth;
      if (track > 0) strip.scrollLeft = drag.left + ((e.clientX - drag.x) / track) * range;
    });
    const end = () => {
      if (!drag) return;
      drag = null;
      thumb.classList.remove("drag");
      show();
    };
    thumb.addEventListener("pointerup", end);
    thumb.addEventListener("pointercancel", end);
    // a click on the track pages the strip
    bar.addEventListener("pointerdown", (e) => {
      if (e.target !== bar) return;
      const rect = thumb.getBoundingClientRect();
      strip.scrollBy({ left: (e.clientX < rect.left ? -1 : 1) * strip.clientWidth * 0.8, behavior: "smooth" });
    });
    // taps and actions on the bar must not reach the card
    for (const type of ["click", "pointerup"]) bar.addEventListener(type, (e) => e.stopPropagation());
  }

  _renderContent(stateObj, night) {
    const t = this._t;
    const a = stateObj.attributes;
    const unit = a.temperature_unit || "°";
    const deg = unit === "°C" || unit === "°F" ? "°" : unit;
    const daily = this._forecast.daily || [];
    const hourly = this._forecast.hourly || [];
    const today = daily[0];
    const name = this._config.name || a.friendly_name || "";
    const tz = this._tz();

    let html = `
      <div class="hero" data-detail="temperature">
        <div class="place">${esc(name)}</div>
        <div class="temp">${round(a.temperature)}°</div>
        <div class="cond">${esc(this._conditionName(stateObj.state))}</div>
        <div class="hl">${
          today ? `↑${round(today.temperature)}${deg} ↓${round(today.templow)}${deg}` : ""
        }${a.apparent_temperature !== undefined ? ` · ${esc(t.feels)} ${round(a.apparent_temperature)}${deg}` : ""}</div>
      </div>`;

    const hCount = Number(this._config.hourly_count) || 0;
    if (hCount > 0 && hourly.length) {
      const { rise, set } = this._sunHours();
      const fmt = new Intl.DateTimeFormat(this._lang, { hour: "numeric", timeZone: tz });
      const hourFmt = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz });
      const items = [
        `<div class="hour" data-detail="hour" data-index="-1"><div class="t">${esc(t.now)}</div><ha-icon class="${!night && stateObj.state === "sunny" ? "sun-ico" : ""}" icon="${this._icon(stateObj.state, night)}"></ha-icon><div class="pop"></div><div class="v">${round(a.temperature)}°</div></div>`,
      ];
      for (const [index, f] of hourly.slice(0, hCount).entries()) {
        const d = new Date(f.datetime);
        const h = Number(hourFmt.format(d));
        const n = h + 0.5 < rise || h + 0.5 >= set; // judge by the middle of the hour
        const pop = f.precipitation_probability >= 20 ? `${Math.round(f.precipitation_probability)}%` : "";
        items.push(
          `<div class="hour" data-detail="hour" data-index="${index}"><div class="t">${esc(fmt.format(d))}</div><ha-icon class="${!n && f.condition === "sunny" ? "sun-ico" : ""}" icon="${this._icon(f.condition, n)}"></ha-icon><div class="pop">${pop}</div><div class="v">${round(f.temperature)}°</div></div>`,
        );
      }
      html += `<div class="panel" data-k="hourly"><div class="title"><ha-icon icon="mdi:clock-outline"></ha-icon>${esc(t.hourly)}</div><div class="hscroll"><div class="hours">${items.join("")}</div><div class="sbar" aria-hidden="true"><div class="thumb"></div></div></div></div>`;
    }

    const dCount = Math.min(Number(this._config.daily_count) || 0, daily.length);
    if (dCount > 0) {
      const days = daily.slice(0, dCount);
      const lows = days.map((d) => d.templow ?? d.temperature);
      const highs = days.map((d) => d.temperature);
      const min = Math.min(...lows);
      const max = Math.max(...highs);
      const span = Math.max(1, max - min);
      const dayFmt = new Intl.DateTimeFormat(this._lang, { weekday: "short", timeZone: tz });
      const rows = days.map((d, i) => {
        const lo = d.templow ?? d.temperature;
        const left = ((lo - min) / span) * 100;
        const width = Math.max(4, ((d.temperature - lo) / span) * 100);
        const c0 = tempColor(this._toCelsius(lo, unit));
        const c1 = tempColor(this._toCelsius(d.temperature, unit));
        const dot =
          i === 0 && a.temperature !== undefined
            ? `<div class="dot" style="left:${Math.min(100, Math.max(0, ((a.temperature - min) / span) * 100))}%"></div>`
            : "";
        const pop = d.precipitation_probability >= 20 ? `<div class="pop">${Math.round(d.precipitation_probability)}%</div>` : "";
        const label = i === 0 ? t.today : dayFmt.format(new Date(d.datetime));
        return `<div class="day" data-detail="day" data-index="${i}">
            <div class="name">${esc(label.charAt(0).toUpperCase() + label.slice(1))}</div>
            <div class="ico"><ha-icon class="${d.condition === "sunny" ? "sun-ico" : ""}" icon="${this._icon(d.condition, false)}"></ha-icon>${pop}</div>
            <div class="lo">${round(lo)}°</div>
            <div class="bar"><div class="fill" style="left:${left}%;width:${width}%;background:linear-gradient(90deg,${c0},${c1})"></div>${dot}</div>
            <div class="hi">${round(d.temperature)}°</div>
          </div>`;
      });
      html += `<div class="panel" data-k="daily"><div class="title"><ha-icon icon="mdi:calendar-blank-outline"></ha-icon>${esc(t.daily)}</div>${rows.join("")}</div>`;
    }

    if (this._config.show_details) html += this._renderTiles(a, deg);
    return html;
  }

  _renderTiles(a, deg) {
    const t = this._t;
    const tiles = [];
    const tile = (kind, icon, title, body, sub = "", cls = "") =>
      `<div class="panel tile ${cls}" data-k="${kind}" data-detail="${kind}"><div class="title"><ha-icon icon="${icon}"></ha-icon>${esc(title)}</div>${body}${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;

    if (a.zambretti) {
      const key = `component.local_weather_station.entity.sensor.zambretti.state.${a.zambretti}`;
      let text = this._hass.localize?.(key);
      if (!text || text === key) {
        const idx = ZAMBRETTI.keys.indexOf(a.zambretti);
        const lang = this._lang.startsWith("ru") ? "ru" : "en";
        text = idx >= 0 ? ZAMBRETTI[lang][idx] : a.zambretti.replace(/_/g, " ");
      }
      tiles.push(tile("barometer", "mdi:gauge", t.barometer, `<div class="text">${esc(text)}</div>`, "", "wide"));
    }
    if (a.apparent_temperature !== undefined && a.temperature !== undefined) {
      const diff = a.apparent_temperature - a.temperature;
      const sub = diff <= -2 ? t.feelsColder : diff >= 2 ? t.feelsWarmer : t.feelsSame;
      tiles.push(tile("feels_like", "mdi:thermometer", t.feels, `<div class="big">${round(a.apparent_temperature)}${deg}</div>`, esc(sub)));
    }
    if (a.humidity !== undefined) {
      const sub = a.dew_point !== undefined ? `${esc(t.dew)}: ${round(a.dew_point)}${deg}` : "";
      tiles.push(tile("humidity", "mdi:water-percent", t.humidity, `<div class="big">${round(a.humidity)}<small>%</small></div>`, sub));
    }
    if (a.pressure !== undefined) {
      const trend = a.pressure_trend;
      const rot = { falling_fast: 60, falling: 30, steady: 0, rising: -30, rising_fast: -60 }[trend];
      const arrow = rot !== undefined ? `<ha-icon class="arrow" icon="mdi:arrow-right" style="transform:rotate(${rot}deg)"></ha-icon>` : "";
      const change = a.pressure_change_3h !== undefined && a.pressure_change_3h !== null ? ` (${a.pressure_change_3h > 0 ? "+" : ""}${a.pressure_change_3h} / 3h)` : "";
      tiles.push(
        tile(
          "pressure",
          "mdi:gauge",
          t.pressure,
          `<div class="big">${round(a.pressure)}<small>${esc(a.pressure_unit || "")}</small>${arrow}</div>`,
          trend ? esc((t.trend[trend] || trend) + change) : "",
        ),
      );
    }
    if (a.wind_speed !== undefined && a.wind_speed !== null) {
      const arrow = a.wind_bearing !== undefined && a.wind_bearing !== null ? `<ha-icon class="arrow" icon="mdi:navigation" style="transform:rotate(${(Number(a.wind_bearing) + 180) % 360}deg)"></ha-icon>` : "";
      tiles.push(tile("wind", "mdi:weather-windy", t.wind, `<div class="big">${round(a.wind_speed)}<small>${esc(a.wind_speed_unit || "")}</small>${arrow}</div>`));
    }
    if (a.air_quality) {
      const levels = ["good", "fair", "moderate", "poor", "very_poor", "extremely_poor"];
      const pos = ((levels.indexOf(a.air_quality) + 0.5) / levels.length) * 100;
      const pm = a.pm25 !== undefined && a.pm25 !== null ? `PM2.5 ${round(a.pm25)} µg/m³` : "";
      tiles.push(
        tile("air", "mdi:air-filter", t.air, `<div class="text">${esc(t.aqi[a.air_quality] || a.air_quality)}</div>`, `<div class="gauge"><div class="dot" style="left:${pos}%"></div></div><div style="margin-top:6px">${esc(pm)}</div>`),
      );
    }
    if (a.forecast_confidence !== undefined) {
      const sub = a.history_days !== undefined ? `${esc(t.history)}: ${round(a.history_days)} ${esc(t.days)}` : "";
      tiles.push(tile("confidence", "mdi:bullseye-arrow", t.confidence, `<div class="big">${round(a.forecast_confidence)}<small>%</small></div>`, sub));
    }
    return tiles.length ? `<div class="tiles">${tiles.join("")}</div>` : "";
  }

  // -------------------------------------------------------------- animation
  // Clouds: soft blobs drifting at different speeds and heights. When their
  // number changes, the ones already in the sky keep drifting; new ones fade
  // in and surplus ones fade out, so the sky never jumps.
  _syncClouds(scene) {
    const box = this._el.clouds;
    box.style.setProperty("--cloud-light", String(1 - 0.32 * (scene.grey || 0)));
    const width = this.clientWidth || 400;
    const opacityFor = (i) => (scene.dark ? 0.85 : 0.55 + ((i * 13) % 30) / 100);
    const live = [...box.children].filter((el) => !el.classList.contains("leaving"));
    live.forEach((el) => {
      const i = Number(el.dataset.i);
      if (i < scene.clouds) el.style.opacity = String(opacityFor(i));
      else {
        el.classList.add("leaving");
        el.style.opacity = "0";
        setTimeout(() => el.remove(), 1600);
      }
    });
    const have = new Set(live.map((el) => Number(el.dataset.i)));
    const fresh = [];
    for (let i = 0; i < scene.clouds; i++) {
      if (have.has(i)) continue;
      const el = document.createElement("div");
      const w = 180 + ((i * 97) % 160);
      const top = -30 + ((i * 53) % 170);
      const dur = 70 + ((i * 37) % 80);
      const delay = -((i * 41) % dur);
      el.className = "cloud";
      el.dataset.i = String(i);
      el.style.cssText = `width:${w}px;top:${top}px;--travel:${width + 120}px;animation-duration:${dur}s;animation-delay:${delay}s;opacity:0`;
      box.appendChild(el);
      fresh.push([el, opacityFor(i)]);
    }
    if (fresh.length) {
      // let the browser see opacity 0 first, so the opacity transition runs
      requestAnimationFrame(() => requestAnimationFrame(() => fresh.forEach(([el, o]) => (el.style.opacity = String(o)))));
    }
  }

  _animated() {
    return this._config?.animated !== false && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _applySky(condition, night, precip = null) {
    const palette = SKIES[skyFor(condition)][night ? "night" : "day"];
    this._el.sky.style.background = `linear-gradient(180deg, ${palette[0]} 0%, ${palette[1]} 100%)`;
    const scene = sceneFor(condition, night, precip);
    const sceneKey = JSON.stringify(scene);
    if (sceneKey === this._sceneKey) return;
    const firstScene = !this._scene;
    this._sceneKey = sceneKey;
    this._scene = scene;
    if (scene.snow && (firstScene || !this._animated())) {
      // Opening the card mid-snowfall: the panels already carry some snow.
      this._prefill = this._animated() ? 0.55 : 0.75;
      this._prefillUntil = performance.now() + (this._animated() ? 5000 : Infinity);
    }
    this._el.card.classList.toggle("dark-ui", scene.dark || night);
    this._el.card.classList.toggle("light-sky", !night && ["snow", "fog", "cloudy"].includes(skyFor(condition)));
    this._el.sky.classList.toggle("dark", scene.dark);
    this._el.sky.classList.toggle("static", !this._animated());
    this._el.glow.classList.toggle("on", scene.sun);

    this._syncClouds(scene);

    let fogs = "";
    if (scene.fog) {
      for (let i = 0; i < 4; i++) {
        fogs += `<div class="fog on" style="top:${40 + i * 110}px;animation-duration:${18 + i * 7}s;animation-delay:${-i * 5}s"></div>`;
      }
    }
    this._el.fogs.innerHTML = fogs;

    this._resizeCanvas();
    this._spawnParticles();
    this._scheduleFlash();
    this._syncRunning();
    this._drawFrame(performance.now(), 0);
  }

  _resizeCanvas() {
    if (!this._el) return;
    const rect = this._el.card.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this._el.canvas.width !== w || this._el.canvas.height !== h) {
      this._el.canvas.width = w;
      this._el.canvas.height = h;
      this._dpr = dpr;
      this._measurePanels();
      this._spawnParticles();
      this._drawFrame(performance.now(), 0);
    }
  }

  // ---------------------------------------------- panels: splashes and snow
  // Top edges of the glass panels in canvas pixels. "Near" raindrops burst on them and
  // "near" snowflakes settle on them, so the panels feel like objects standing in the weather.
  _measurePanels() {
    if (!this._el) return;
    const dpr = this._dpr || Math.min(window.devicePixelRatio || 1, 1.5);
    const card = this._el.card.getBoundingClientRect();
    const panels = [];
    for (const el of this._el.content.querySelectorAll(".panel")) {
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 10) continue;
      const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 16, r.width / 2);
      panels.push({ key: el.dataset.k || String(panels.length), x: (r.left - card.left) * dpr, y: (r.top - card.top) * dpr, w: r.width * dpr, r: radius * dpr });
    }
    this._panels = panels;
    this._syncCaps();
  }

  // Height of the panel's top outline at canvas x (follows the rounded corners).
  _edgeY(p, x) {
    const local = x - p.x;
    const fromEdge = Math.min(local, p.w - local);
    if (fromEdge >= p.r) return p.y;
    const d = p.r - Math.max(0, fromEdge);
    return p.y + p.r - Math.sqrt(Math.max(0, p.r * p.r - d * d));
  }

  _syncCaps() {
    const dpr = this._dpr || 1;
    const old = new Map((this._caps || []).map((cap) => [cap.key, cap]));
    const now = performance.now();
    this._caps = (this._panels || []).map((p, i) => {
      const n = Math.max(2, Math.round(p.w / (3 * dpr)) + 1);
      const prev = old.get(p.key);
      const h = new Float32Array(n);
      const max = new Float32Array(n);
      const grow = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1);
        const fromEdge = Math.min(u, 1 - u) * p.w;
        // Snow slides off the steep part of a rounded corner.
        const k = Math.min(1, Math.max(0, (fromEdge / p.r - 0.25) / 0.75));
        const taper = k * k * (3 - 2 * k);
        const lumps = 0.78 + 0.22 * Math.sin(j * 0.41 + i * 1.7) * Math.sin(j * 0.13 + i * 0.6);
        max[j] = 8 * dpr * taper * lumps;
        grow[j] = 0.6 + 0.8 * (0.5 + 0.5 * Math.sin(j * 0.29 + i * 2.3));
        if (prev && prev.h.length) {
          const src = prev.h[Math.round(u * (prev.h.length - 1))];
          h[j] = Math.min(max[j], src);
        } else if (this._prefill && now < this._prefillUntil) {
          // Panels that appear while the card is opening get the same "already snowed" look.
          h[j] = max[j] * this._prefill * (0.85 + 0.1 * grow[j]);
        }
      }
      return { key: p.key, h, max, grow, step: p.w / (n - 1) };
    });
  }

  _capsActive() {
    return (this._caps || []).some((cap) => cap.h.some((v) => v > 0.05));
  }

  _capIndexAt(p, x) {
    const cap = this._caps?.find((c) => c.key === p.key);
    if (!cap) return null;
    return { cap, j: Math.min(cap.h.length - 1, Math.max(0, Math.round((x - p.x) / cap.step))) };
  }

  _surfaceY(p, x) {
    const c = this._capIndexAt(p, x);
    return this._edgeY(p, x) - (c ? c.cap.h[c.j] : 0);
  }

  _deposit(p, x, amount) {
    const c = this._capIndexAt(p, x);
    if (!c) return;
    for (let d = -3; d <= 3; d++) {
      const j = c.j + d;
      if (j < 0 || j >= c.cap.h.length) continue;
      c.cap.h[j] = Math.min(c.cap.max[j], c.cap.h[j] + amount * Math.exp(-(d * d) / 4));
    }
  }

  // Pick a panel for a "near" particle to land on, weighted by panel width.
  _aim(part, drift) {
    const panels = this._panels || [];
    if (!panels.length) {
      part.target = null;
      return;
    }
    const total = panels.reduce((sum, p) => sum + p.w, 0);
    let pick = Math.random() * total;
    let target = panels[0];
    for (const p of panels) {
      pick -= p.w;
      if (pick <= 0) {
        target = p;
        break;
      }
    }
    const landX = target.x + target.r * 0.4 + Math.random() * (target.w - target.r * 0.8);
    part.target = target;
    part.x = landX - drift * (target.y - part.y);
  }

  _splash(x, y) {
    if (!this._splashes) this._splashes = [];
    if (this._splashes.length > 160) return;
    const dpr = this._dpr || 1;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      this._splashes.push({
        x,
        y: y - dpr,
        y0: y,
        vx: (Math.random() * 2 - 1) * 75 * dpr,
        vy: -(60 + Math.random() * 120) * dpr,
        r: (0.55 + Math.random() * 0.75) * dpr,
        t: 0,
        life: 0.3 + Math.random() * 0.25,
      });
    }
    this._splashes.push({ ring: true, x, y, t: 0, life: 0.2 });
  }

  _spawnParticles() {
    const s = this._scene;
    const c = this._el?.canvas;
    if (!s || !c) return;
    const dpr = this._dpr || 1;
    const w = c.width;
    const h = c.height;
    const area = (w * h) / (dpr * dpr);
    const parts = [];
    const rand = Math.random;
    const nRain = Math.min(220, Math.round((area / 2600) * s.rain));
    for (let i = 0; i < nRain; i++) {
      const near = rand() < 0.35;
      const d = { k: "r", near, x: rand() * w, y: rand() * h, v: (near ? 750 : 550) * dpr + rand() * 300 * dpr, l: (near ? 15 : 10) * dpr + rand() * 8 * dpr, a: near ? 0.45 + rand() * 0.3 : 0.2 + rand() * 0.25 };
      if (near) this._aim(d, 0.12);
      parts.push(d);
    }
    const nSnow = Math.min(160, Math.round((area / 3200) * s.snow));
    for (let i = 0; i < nSnow; i++) {
      const near = rand() < 0.4;
      const f = { k: "s", near, x: rand() * w, y: rand() * h, v: (25 + rand() * 45) * dpr, r: (near ? 1.8 + rand() * 1.6 : 0.9 + rand() * 1.4) * dpr, p: rand() * 6.28, a: near ? 0.8 + rand() * 0.2 : 0.45 + rand() * 0.35 };
      if (near) this._aim(f, 0);
      parts.push(f);
    }
    if (s.stars) {
      const nStars = Math.min(90, Math.round(area / 3500));
      for (let i = 0; i < nStars; i++) {
        parts.push({ k: "*", x: rand() * w, y: rand() * h * 0.55, r: (0.5 + rand() * 1.1) * dpr, p: rand() * 6.28, f: 0.6 + rand() * 1.6 });
      }
    }
    this._particles = parts;
  }

  _updateCaps(dt) {
    if (!this._caps || !dt) return;
    const dpr = this._dpr || 1;
    const snowing = this._scene?.snow || 0;
    const raining = this._scene?.rain || 0;
    for (const cap of this._caps) {
      const h = cap.h;
      for (let j = 0; j < h.length; j++) {
        if (snowing) {
          // Flakes we don't draw settle too, so caps build up in a few minutes.
          h[j] = Math.min(cap.max[j], h[j] + 0.03 * dpr * snowing * cap.grow[j] * dt);
        } else if (h[j] > 0) {
          h[j] = Math.max(0, h[j] - (raining ? 0.3 : 0.12) * dpr * dt);
        }
      }
      // Let steep steps slump so the cap stays soft and rounded.
      for (let j = 0; j < h.length - 1; j++) {
        const diff = h[j] - h[j + 1];
        if (Math.abs(diff) > 1.1 * dpr) {
          const move = diff * 0.2;
          h[j] -= move;
          h[j + 1] = Math.min(cap.max[j + 1], h[j + 1] + move);
        }
      }
    }
  }

  _capPath(ctx, p, cap, dy) {
    const n = cap.h.length;
    const dpr = this._dpr || 1;
    ctx.beginPath();
    for (let j = 0; j < n; j++) {
      const x = p.x + j * cap.step;
      const y = this._edgeY(p, x) - cap.h[j] + dy;
      if (j === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let j = n - 1; j >= 0; j--) {
      const x = p.x + j * cap.step;
      ctx.lineTo(x, this._edgeY(p, x) + 0.8 * dpr + dy);
    }
    ctx.closePath();
  }

  _drawCaps(ctx) {
    if (!this._caps) return;
    const dpr = this._dpr || 1;
    this._caps.forEach((cap, i) => {
      const p = this._panels[i];
      if (!p || !cap.h.some((v) => v > 0.15)) return;
      // A soft contact shadow without shadowBlur (which is expensive on weak devices).
      ctx.fillStyle = "rgba(0,0,0,0.13)";
      this._capPath(ctx, p, cap, 0.9 * dpr);
      ctx.fill();
      const grad = ctx.createLinearGradient(0, p.y - 8 * dpr, 0, p.y + dpr);
      grad.addColorStop(0, "rgba(255,255,255,0.98)");
      grad.addColorStop(1, "rgba(218,231,246,0.96)");
      ctx.fillStyle = grad;
      this._capPath(ctx, p, cap, 0);
      ctx.fill();
    });
  }

  _drawFrame(now, dt) {
    const ctx = this._ctx;
    const c = this._el?.canvas;
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const dpr = this._dpr || 1;
    const t = now / 1000;
    if (!this._animated() && !this._scene?.snow && this._caps) {
      this._caps.forEach((cap) => cap.h.fill(0));
    }
    this._updateCaps(dt);

    for (const p of this._particles) {
      if (p.k !== "*") continue;
      const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * p.f + p.p));
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
    }

    this._drawCaps(ctx);

    for (const p of this._particles) {
      if (p.k === "r") {
        const tipBefore = p.y + p.l;
        p.y += p.v * dt;
        p.x += p.v * dt * 0.12;
        const tip = p.y + p.l;
        const tx = p.x + p.l * 0.12;
        const target = p.near ? p.target : null;
        if (target && dt && tx > target.x && tx < target.x + target.w) {
          const surface = this._surfaceY(target, tx);
          if (tipBefore <= surface && tip >= surface) {
            this._splash(tx, surface);
            p.y = -p.l - Math.random() * c.height * 0.3;
            this._aim(p, 0.12);
            continue;
          }
        }
        if (p.y > c.height) {
          p.y = -p.l;
          p.x = Math.random() * c.width;
          if (p.near) this._aim(p, 0.12);
        }
        // Use the drop's position after a possible respawn, or the streak would join
        // the bottom of the card to its new spot at the top for one frame.
        ctx.strokeStyle = `rgba(210,230,255,${p.a})`;
        ctx.lineWidth = (p.near ? 1.4 : 1) * dpr;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.l * 0.12, p.y + p.l);
        ctx.stroke();
      } else if (p.k === "s") {
        const bottomBefore = p.y + p.r;
        p.y += p.v * dt;
        p.x += Math.sin(t * 0.9 + p.p) * 18 * dt * dpr;
        const target = p.near ? p.target : null;
        if (target && dt && p.x > target.x && p.x < target.x + target.w) {
          const surface = this._surfaceY(target, p.x);
          if (bottomBefore <= surface && p.y + p.r >= surface) {
            this._deposit(target, p.x, 0.35 * p.r);
            p.y = -p.r - Math.random() * c.height * 0.3;
            this._aim(p, 0);
            continue;
          }
        }
        if (p.y > c.height) {
          p.y = -p.r;
          p.x = Math.random() * c.width;
          if (p.near) this._aim(p, 0);
        }
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
      }
    }

    if (this._splashes?.length) {
      const gravity = 900 * dpr;
      this._splashes = this._splashes.filter((s) => {
        s.t += dt;
        if (s.t > s.life) return false;
        const fade = 1 - s.t / s.life;
        if (s.ring) {
          const rx = (2.5 + 6 * (s.t / s.life)) * dpr;
          ctx.strokeStyle = `rgba(225,238,255,${0.55 * fade})`;
          ctx.lineWidth = 0.8 * dpr;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y - 0.4 * dpr, rx, 0.9 * dpr, 0, Math.PI, 2 * Math.PI);
          ctx.stroke();
          return true;
        }
        s.vy += gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > s.y0) return false;
        ctx.fillStyle = `rgba(225,238,255,${0.85 * fade})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.283);
        ctx.fill();
        return true;
      });
    }
  }

  _running() {
    return (
      this._animated() &&
      this._visible &&
      !document.hidden &&
      this.isConnected &&
      (this._particles.length > 0 || this._capsActive())
    );
  }

  _syncRunning() {
    if (!this._el) return;
    const active = this._animated() && this._visible && !document.hidden;
    this._el.sky.classList.toggle("paused", !active);
    if (this._running()) this._start();
    else this._stop();
    if (!active) this._clearFlash();
    else if (this._scene?.flash && !this._flashTimer) this._scheduleFlash();
  }

  _start() {
    if (this._raf) return;
    this._lastFrame = performance.now();
    const loop = (now) => {
      this._raf = requestAnimationFrame(loop);
      const dt = (now - this._lastFrame) / 1000;
      if (dt < 1 / 32) return; // ~30 fps is plenty for weather and halves the work
      this._lastFrame = now;
      this._drawFrame(now, Math.min(dt, 0.1));
    };
    this._raf = requestAnimationFrame(loop);
  }

  _stop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }

  _clearFlash() {
    clearTimeout(this._flashTimer);
    this._flashTimer = null;
  }

  _scheduleFlash() {
    this._clearFlash();
    if (!this._scene?.flash || !this._animated()) return;
    const next = 4000 + Math.random() * 9000;
    this._flashTimer = setTimeout(() => {
      this._flashTimer = null;
      if (this._visible && !document.hidden) {
        const el = this._el.flash;
        el.classList.remove("go");
        void el.offsetWidth; // restart the CSS animation
        el.classList.add("go");
      }
      this._scheduleFlash();
    }, next);
  }
}


// ============================================================================
// Local Weather Badge — a small sky for the top of a dashboard view.
// ============================================================================

const BADGE_STYLE = `
  :host { display: inline-block; -webkit-tap-highlight-color: transparent; }
  .badge {
    position: relative; isolation: isolate; overflow: hidden;
    display: inline-flex; align-items: center; gap: 7px;
    height: var(--ha-badge-size, 36px); box-sizing: border-box; padding: 0 13px 0 5px;
    border-radius: var(--ha-badge-border-radius, calc(var(--ha-badge-size, 36px) / 2));
    color: #fff; cursor: pointer; user-select: none; white-space: nowrap;
    font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif);
    -webkit-font-smoothing: var(--ha-font-smoothing, antialiased);
    box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0, 0, 0, .18)), inset 0 1px 0 rgba(255, 255, 255, .22);
    text-shadow: 0 1px 2px rgba(0, 0, 0, .22); transition: background 1s ease;
  }
  .badge.light { text-shadow: 0 1px 3px rgba(0, 0, 0, .45); }
  .badge.light .ico { background: rgba(30, 45, 60, .22); }
  .badge { transition: background 1s ease, transform .15s ease; }
  .badge:active { transform: scale(.96); }
  .badge.inert { cursor: default; }
  .badge.inert:active { transform: none; }
  .badge:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .fx { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
  .fx > * { position: absolute; }
  .ico {
    width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; flex: none;
    background: rgba(255, 255, 255, .2); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .18);
  }
  .ico ha-icon { --mdc-icon-size: 18px; display: flex; }
  .ico.sun { color: #ffd76a; }
  .txt { display: flex; align-items: baseline; gap: 6px; line-height: 1; }
  .name { font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); opacity: .88; }
  .temp { font-size: var(--ha-font-size-m, 14px); font-weight: var(--ha-font-weight-bold, 700); letter-spacing: .01em; }
  .info { font-size: var(--ha-font-size-s, 12px); font-weight: var(--ha-font-weight-medium, 500); opacity: .92; display: inline-flex; align-items: center; gap: 2px; }
  .info ha-icon { --mdc-icon-size: 13px; display: flex; }

  .glow { right: -14px; top: -22px; width: 56px; height: 56px; border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 236, 170, .85), rgba(255, 214, 120, .25) 45%, rgba(255, 214, 120, 0) 70%);
    animation: b-pulse 6s ease-in-out infinite; }
  /* a small cloud: a flat base with two round tops */
  .puff { height: 9px; border-radius: 5px; background: rgba(255, 255, 255, var(--a, .7)); filter: blur(.5px) brightness(var(--cloud-light, 1));
    animation: b-drift linear infinite; }
  .puff::before, .puff::after { content: ""; position: absolute; border-radius: 50%; background: inherit; }
  .puff::before { width: 42%; aspect-ratio: 1; left: 12%; bottom: 3px; }
  .puff::after { width: 54%; aspect-ratio: 1; left: 36%; bottom: 2px; }
  .dark .puff { background: rgba(165, 176, 192, calc(var(--a, .5) * .8)); }
  .light .puff { background: rgba(255, 255, 255, calc(var(--a, .5) * .75)); }
  .drop { top: -10px; width: 1.4px; height: 8px; border-radius: 1px; background: rgba(215, 233, 255, .75);
    transform: rotate(8deg); animation: b-fall linear infinite; }
  .flake { top: -6px; width: 3px; height: 3px; border-radius: 50%; background: rgba(255, 255, 255, .9);
    animation: b-snow linear infinite; }
  .star { width: 2px; height: 2px; border-radius: 50%; background: #fff; animation: b-twinkle ease-in-out infinite; }
  .band { left: -40%; width: 180%; height: 14px; border-radius: 8px; background: rgba(255, 255, 255, .35);
    filter: blur(4px); animation: b-fog ease-in-out infinite alternate; }
  .flash { inset: 0; background: #fff; opacity: 0; animation: b-flash 7s linear infinite; }

  @keyframes b-pulse { 50% { transform: scale(1.12); } }
  @keyframes b-drift { from { transform: translateX(-60px); } to { transform: translateX(var(--w, 160px)); } }
  @keyframes b-fall { from { transform: translate(0, 0) rotate(8deg); } to { transform: translate(-5px, 52px) rotate(8deg); } }
  @keyframes b-snow { 0% { transform: translate(0, 0); } 50% { transform: translate(3px, 22px); } 100% { transform: translate(-2px, 46px); } }
  @keyframes b-twinkle { 50% { opacity: .2; } }
  @keyframes b-fog { from { transform: translateX(-8%); } to { transform: translateX(8%); } }
  @keyframes b-flash { 0%, 90% { opacity: 0; } 91% { opacity: .55; } 92% { opacity: .1; } 93% { opacity: .4; } 100% { opacity: 0; } }

  .static .fx > *, .paused .fx > * { animation-play-state: paused; }
  .static .drop, .static .flake { display: none; }
  @media (prefers-reduced-motion: reduce) { .fx > * { animation: none !important; } .drop, .flake, .flash { display: none; } }
`;

const BADGE_INFO = ["high_low", "precipitation", "condition", "feels_like", "none"];

class LocalWeatherBadge extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._forecast = { hourly: null, daily: null };
    this._subs = {};
    this._fxKey = null;
  }

  static getConfigForm() {
    const lang = (document.documentElement.lang || navigator.language || "en").startsWith("ru") ? "ru" : "en";
    const t = I18N[lang];
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "weather" } } },
        {
          name: "info",
          selector: { select: { mode: "dropdown", options: BADGE_INFO.map((value) => ({ value, label: t.badge.info[value] })) } },
        },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "show_name", selector: { boolean: {} } },
            { name: "animated", selector: { boolean: {} } },
          ],
        },
        { name: "name", selector: { text: {} } },
        interactionsSchema(t.editor, "more-info"),
      ],
      computeLabel: (schema) => t.editor[schema.name],
    };
  }

  static getStubConfig(hass) {
    const weather = Object.keys(hass.states).filter((id) => id.startsWith("weather."));
    const ours = weather.find((id) => hass.states[id].attributes.model_status !== undefined);
    return { entity: ours || weather[0] || "", info: "high_low" };
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("entity is required");
    if (config.info && !BADGE_INFO.includes(config.info)) throw new Error(`info must be one of ${BADGE_INFO.join(", ")}`);
    const old = this._config;
    this._config = { info: "high_low", animated: true, show_name: false, tap_action: { action: "more-info" }, ...config };
    if (old && (old.entity !== this._config.entity || old.info !== this._config.info)) {
      this._forecast = { hourly: null, daily: null };
      this._unsubscribe();
    }
    this._key = null;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._subscribe();
    this._render();
  }

  connectedCallback() {
    this._subscribe();
    this._render();
    this._observer = new IntersectionObserver((entries) => {
      this._visible = entries.some((e) => e.isIntersecting);
      this.shadowRoot.querySelector(".badge")?.classList.toggle("paused", !this._visible);
    });
    this._observer.observe(this);
  }

  disconnectedCallback() {
    this._unsubscribe();
    this._observer?.disconnect();
  }

  get _lang() {
    return this._hass?.locale?.language || this._hass?.language || "en";
  }

  get _t() {
    return I18N[this._lang.startsWith("ru") ? "ru" : "en"];
  }

  // Only the forecast the chosen second line needs.
  _neededForecast() {
    const a = this._hass?.states[this._config?.entity]?.attributes || {};
    if (this._config?.info === "high_low") return "daily";
    if (this._config?.info === "precipitation" && a.precipitation_chance === undefined) return "hourly";
    return null;
  }

  _subscribe() {
    const type = this._neededForecast();
    if (!type || this._subs[type] || !this._hass?.connection || !this.isConnected) return;
    this._subs[type] = this._hass.connection
      .subscribeMessage(
        (msg) => {
          this._forecast[type] = msg.forecast || [];
          this._key = null;
          this._render();
        },
        { type: "weather/subscribe_forecast", entity_id: this._config.entity, forecast_type: type },
      )
      .catch(() => null);
  }

  _unsubscribe() {
    Object.values(this._subs).forEach((p) => p.then((unsub) => unsub && unsub()).catch(() => {}));
    this._subs = {};
  }

  _night() {
    const sun = this._hass?.states["sun.sun"];
    if (sun) return sun.state === "below_horizon";
    const h = new Date().getHours();
    return h < 7 || h >= 19;
  }

  _conditionName(condition) {
    const key = `component.weather.entity_component._.state.${condition}`;
    const localized = this._hass?.localize?.(key);
    if (localized && localized !== key) return localized;
    return CONDITION_FALLBACK[this._lang.startsWith("ru") ? "ru" : "en"][condition] || condition || "";
  }

  _info(stateObj) {
    const a = stateObj.attributes;
    const t = this._t;
    switch (this._config.info) {
      case "high_low": {
        const today = this._forecast.daily?.[0];
        return today ? `↑${round(today.temperature)}° ↓${round(today.templow)}°` : "";
      }
      case "precipitation": {
        let p = a.precipitation_chance;
        if (p === undefined && this._forecast.hourly) {
          const values = this._forecast.hourly.slice(0, 12).map((f) => f.precipitation_probability).filter((v) => v !== undefined && v !== null);
          p = values.length ? Math.max(...values) : undefined;
        }
        return p === undefined ? "" : `<ha-icon icon="mdi:umbrella-outline"></ha-icon>${Math.round(p)}%`;
      }
      case "condition":
        return esc(this._conditionName(stateObj.state));
      case "feels_like":
        return a.apparent_temperature === undefined ? "" : `${esc(t.badge.feels)} ${round(a.apparent_temperature)}°`;
      default:
        return "";
    }
  }

  _fx(condition, night, precip) {
    const s = sceneFor(condition, night, precip);
    const parts = [];
    if (s.sun) parts.push('<div class="glow"></div>');
    if (s.stars) {
      [[18, 7, 3.1], [46, 24, 4.3], [71, 10, 2.6], [88, 26, 3.7]].forEach(([x, y, d], i) =>
        parts.push(`<div class="star" style="left:${x}%;top:${y}px;animation-duration:${d}s;animation-delay:-${i * 0.7}s"></div>`),
      );
    }
    const puffs = Math.min(4, Math.round(s.clouds / 2.2));
    for (let i = 0; i < puffs; i++) {
      const w = 26 + ((i * 11) % 14);
      // along the top and bottom edges, clear of the text in the middle
      const top = [1, 30, 3, 31][i];
      const dur = 26 + ((i * 9) % 17);
      const alpha = 0.42 + ((i * 7) % 3) / 10;
      parts.push(`<div class="puff" style="width:${w}px;top:${top}px;--a:${alpha};animation-duration:${dur}s;animation-delay:-${(i * 11) % dur}s"></div>`);
    }
    if (s.fog) {
      parts.push('<div class="band" style="top:8px;animation-duration:7s"></div><div class="band" style="top:20px;animation-duration:9s;animation-delay:-3s"></div>');
    }
    const drops = Math.round(6 * s.rain);
    for (let i = 0; i < drops; i++) {
      parts.push(`<div class="drop" style="left:${8 + ((i * 37) % 88)}%;animation-duration:${0.55 + ((i * 13) % 5) / 20}s;animation-delay:-${(i * 0.17) % 1}s"></div>`);
    }
    const flakes = Math.round(6 * s.snow);
    for (let i = 0; i < flakes; i++) {
      parts.push(`<div class="flake" style="left:${6 + ((i * 41) % 90)}%;animation-duration:${2.4 + (i % 3) * 0.5}s;animation-delay:-${(i * 0.53) % 2.4}s"></div>`);
    }
    if (s.flash) parts.push('<div class="flash"></div>');
    return { html: parts.join(""), dark: s.dark || night, grey: s.grey };
  }

  _render() {
    if (!this._config || !this._hass) return;
    const stateObj = this._hass.states[this._config.entity];
    const night = this._night();
    const key = [stateObj?.last_updated, stateObj?.state, night, this._forecast.daily?.length, this._forecast.hourly?.length, this._lang, JSON.stringify(this._config)].join("|");
    if (key === this._key) return;
    this._key = key;

    if (!this.shadowRoot.querySelector(".badge")) {
      this.shadowRoot.innerHTML = `<style>${BADGE_STYLE}</style><div class="badge" role="button" tabindex="0"><div class="fx"></div><div class="ico"><ha-icon></ha-icon></div><div class="txt"></div></div>`;
      bindActions(this.shadowRoot.querySelector(".badge"), () => this._config || {}, this);
    }
    const badge = this.shadowRoot.querySelector(".badge");
    const txt = this.shadowRoot.querySelector(".txt");
    if (!stateObj) {
      badge.style.background = "var(--secondary-background-color, #555)";
      txt.innerHTML = `<span class="info">${esc(this._t.noEntity)}</span>`;
      return;
    }
    const condition = stateObj.state;
    const palette = SKIES[skyFor(condition)][night ? "night" : "day"];
    badge.style.background = `linear-gradient(135deg, ${palette[0]} 0%, ${palette[1]} 100%)`;
    badge.classList.toggle("static", this._config.animated === false);
    badge.classList.toggle("inert", !ACTION_KEYS.some((key) => hasAction(this._config, key)));
    badge.classList.toggle("light", !night && ["snow", "fog", "cloudy"].includes(skyFor(condition)));

    const precip = nearPrecip(stateObj.attributes, this._forecast);
    const scene = sceneFor(condition, night, precip);
    const fxKey = `${condition}|${night}|${scene.clouds}|${scene.grey}`;
    if (fxKey !== this._fxKey) {
      this._fxKey = fxKey;
      const fx = this._fx(condition, night, precip);
      const box = this.shadowRoot.querySelector(".fx");
      box.innerHTML = fx.html;
      box.style.setProperty("--cloud-light", String(1 - 0.32 * (fx.grey || 0)));
      badge.classList.toggle("dark", fx.dark);
    }

    const ico = this.shadowRoot.querySelector(".ico");
    const iconName = night && condition === "partlycloudy" ? "mdi:weather-night-partly-cloudy" : night && condition === "sunny" ? "mdi:weather-night" : ICONS[condition] || "mdi:weather-cloudy";
    ico.querySelector("ha-icon").setAttribute("icon", iconName);
    ico.classList.toggle("sun", condition === "sunny" && !night);

    const name = this._config.name || stateObj.attributes.friendly_name || "";
    const info = this._info(stateObj);
    txt.innerHTML = `${this._config.show_name ? `<span class="name">${esc(name)}</span>` : ""}<span class="temp">${round(stateObj.attributes.temperature)}°</span>${info ? `<span class="info">${info}</span>` : ""}`;
    badge.setAttribute("aria-label", `${name}: ${round(stateObj.attributes.temperature)}°, ${this._conditionName(condition)}`);
  }
}

if (!customElements.get("local-weather-card")) {
  customElements.define("local-weather-card", LocalWeatherCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "local-weather-card",
    name: "Local Weather Card",
    description: "Animated weather card with a living sky: drifting clouds, rain, snow, fog and lightning.",
    preview: true,
    documentationURL: "https://github.com/FLab-Projects/Local-weather-station",
  });
  customElements.define("local-weather-badge", LocalWeatherBadge);
  window.customBadges = window.customBadges || [];
  window.customBadges.push({
    type: "local-weather-badge",
    name: "Local Weather Badge",
    description: "A tiny living sky with the temperature for the top of a dashboard.",
    preview: true,
    documentationURL: "https://github.com/FLab-Projects/Local-weather-station",
  });
  console.info(`%c LOCAL-WEATHER-CARD %c ${CARD_VERSION} `, "background:#2b6fd6;color:#fff;border-radius:3px 0 0 3px", "background:#62b4f0;color:#000;border-radius:0 3px 3px 0");
}
