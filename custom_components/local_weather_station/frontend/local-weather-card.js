/*
 * Local Weather Card — an animated weather card for Home Assistant.
 * Bundled with the Local Weather Station integration, works with any weather entity.
 *
 * Everything is drawn on the viewing device (phone, tablet, browser): Home Assistant
 * only serves this file once and pushes ordinary state updates.
 *
 * For ❤ by f1x6r
 */

const CARD_VERSION = "0.2.0";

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
function sceneFor(condition, night) {
  const s = { clouds: 0, dark: false, rain: 0, snow: 0, fog: false, flash: false, sun: false, stars: false };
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

const STYLE = `
  :host { display: block; }
  ha-card {
    position: relative; overflow: hidden; isolation: isolate;
    border-radius: var(--ha-card-border-radius, 20px);
    color: #fff; background: #345;
    font-family: var(--ha-font-family-body, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    -webkit-font-smoothing: antialiased;
  }
  .sky { position: absolute; inset: 0; z-index: -1; transition: background 1.2s ease; }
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
    animation: drift linear infinite; will-change: transform; transition: opacity 1.5s;
  }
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
  .place { font-size: 1.05rem; font-weight: 500; letter-spacing: .02em; opacity: .95; }
  .temp { font-size: 4.6rem; font-weight: 200; line-height: 1.05; margin-left: .25em; }
  .cond { font-size: 1.05rem; font-weight: 500; opacity: .95; }
  .hl { font-size: .95rem; opacity: .9; margin-top: 2px; }
  .content > *, .tiles > * { min-width: 0; }
  .panel {
    background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.16);
    backdrop-filter: blur(14px) saturate(140%); -webkit-backdrop-filter: blur(14px) saturate(140%);
    border-radius: 16px; padding: 10px 12px;
  }
  .dark-ui .panel { background: rgba(0,0,0,.16); }
  .title { font-size: .72rem; text-transform: uppercase; letter-spacing: .06em; opacity: .75; padding-bottom: 8px; border-bottom: 1px solid rgba(255,255,255,.18); margin-bottom: 6px; display: flex; gap: 6px; align-items: center; }
  .title ha-icon { --mdc-icon-size: 14px; }
  .hours { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
  .hours::-webkit-scrollbar { display: none; }
  .hour { flex: 0 0 52px; display: grid; justify-items: center; gap: 5px; font-size: .9rem; }
  .hour .t { font-size: .78rem; opacity: .85; }
  .hour .v { font-weight: 500; }
  .hour ha-icon, .day ha-icon { --mdc-icon-size: 24px; }
  .pop { font-size: .68rem; color: #9fdcff; font-weight: 600; min-height: .8rem; }
  .day { display: grid; grid-template-columns: 4.4em 2.8em 2.6em 1fr 2.6em; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px solid rgba(255,255,255,.1); font-size: .95rem; }
  .day:first-of-type { border-top: none; }
  .day .name { font-weight: 500; }
  .day .ico { display: grid; justify-items: center; line-height: 1; }
  .day .lo { text-align: right; opacity: .7; }
  .day .hi { text-align: right; font-weight: 500; }
  .bar { position: relative; height: 5px; border-radius: 3px; background: rgba(0,0,0,.18); }
  .bar .fill { position: absolute; top: 0; bottom: 0; border-radius: 3px; }
  .bar .dot { position: absolute; top: 50%; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px rgba(0,0,0,.25); }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
  .tile { min-height: 96px; display: grid; align-content: space-between; gap: 6px; }
  .tile.wide { grid-column: 1 / -1; min-height: auto; }
  .tile .big { font-size: 1.7rem; font-weight: 400; display: flex; align-items: center; gap: 6px; }
  .tile .big small { font-size: .9rem; opacity: .8; }
  .tile .sub { font-size: .82rem; opacity: .85; line-height: 1.25; }
  .tile .text { font-size: 1.05rem; font-weight: 500; overflow-wrap: anywhere; hyphens: auto; }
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
    this._update();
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
    const key = [stateObj?.last_updated, stateObj?.state, sun?.state, this._forecast.hourly?.length, this._forecast.daily?.length, this._lang].join("|");
    if (key === this._lastKey) return;
    this._lastKey = key;

    if (!stateObj) {
      this._el.content.innerHTML = `<div class="warn">${esc(this._t.noEntity)}: ${esc(this._config.entity)}</div>`;
      return;
    }
    const night = this._isNight();
    const condition = stateObj.state;
    this._applySky(condition, night);
    this._el.content.innerHTML = this._renderContent(stateObj, night);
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
      <div class="hero">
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
        `<div class="hour"><div class="t">${esc(t.now)}</div><ha-icon class="${!night && stateObj.state === "sunny" ? "sun-ico" : ""}" icon="${this._icon(stateObj.state, night)}"></ha-icon><div class="pop"></div><div class="v">${round(a.temperature)}°</div></div>`,
      ];
      for (const f of hourly.slice(0, hCount)) {
        const d = new Date(f.datetime);
        const h = Number(hourFmt.format(d));
        const n = h + 0.5 < rise || h + 0.5 >= set; // judge by the middle of the hour
        const pop = f.precipitation_probability >= 20 ? `${Math.round(f.precipitation_probability)}%` : "";
        items.push(
          `<div class="hour"><div class="t">${esc(fmt.format(d))}</div><ha-icon class="${!n && f.condition === "sunny" ? "sun-ico" : ""}" icon="${this._icon(f.condition, n)}"></ha-icon><div class="pop">${pop}</div><div class="v">${round(f.temperature)}°</div></div>`,
        );
      }
      html += `<div class="panel"><div class="title"><ha-icon icon="mdi:clock-outline"></ha-icon>${esc(t.hourly)}</div><div class="hours">${items.join("")}</div></div>`;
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
        return `<div class="day">
            <div class="name">${esc(label.charAt(0).toUpperCase() + label.slice(1))}</div>
            <div class="ico"><ha-icon class="${d.condition === "sunny" ? "sun-ico" : ""}" icon="${this._icon(d.condition, false)}"></ha-icon>${pop}</div>
            <div class="lo">${round(lo)}°</div>
            <div class="bar"><div class="fill" style="left:${left}%;width:${width}%;background:linear-gradient(90deg,${c0},${c1})"></div>${dot}</div>
            <div class="hi">${round(d.temperature)}°</div>
          </div>`;
      });
      html += `<div class="panel"><div class="title"><ha-icon icon="mdi:calendar-blank-outline"></ha-icon>${esc(t.daily)}</div>${rows.join("")}</div>`;
    }

    if (this._config.show_details) html += this._renderTiles(a, deg);
    return html;
  }

  _renderTiles(a, deg) {
    const t = this._t;
    const tiles = [];
    const tile = (icon, title, body, sub = "", cls = "") =>
      `<div class="panel tile ${cls}"><div class="title"><ha-icon icon="${icon}"></ha-icon>${esc(title)}</div>${body}${sub ? `<div class="sub">${sub}</div>` : ""}</div>`;

    if (a.zambretti) {
      const key = `component.local_weather_station.entity.sensor.zambretti.state.${a.zambretti}`;
      let text = this._hass.localize?.(key);
      if (!text || text === key) {
        const idx = ZAMBRETTI.keys.indexOf(a.zambretti);
        const lang = this._lang.startsWith("ru") ? "ru" : "en";
        text = idx >= 0 ? ZAMBRETTI[lang][idx] : a.zambretti.replace(/_/g, " ");
      }
      tiles.push(tile("mdi:gauge", t.barometer, `<div class="text">${esc(text)}</div>`, "", "wide"));
    }
    if (a.apparent_temperature !== undefined && a.temperature !== undefined) {
      const diff = a.apparent_temperature - a.temperature;
      const sub = diff <= -2 ? t.feelsColder : diff >= 2 ? t.feelsWarmer : t.feelsSame;
      tiles.push(tile("mdi:thermometer", t.feels, `<div class="big">${round(a.apparent_temperature)}${deg}</div>`, esc(sub)));
    }
    if (a.humidity !== undefined) {
      const sub = a.dew_point !== undefined ? `${esc(t.dew)}: ${round(a.dew_point)}${deg}` : "";
      tiles.push(tile("mdi:water-percent", t.humidity, `<div class="big">${round(a.humidity)}<small>%</small></div>`, sub));
    }
    if (a.pressure !== undefined) {
      const trend = a.pressure_trend;
      const rot = { falling_fast: 60, falling: 30, steady: 0, rising: -30, rising_fast: -60 }[trend];
      const arrow = rot !== undefined ? `<ha-icon class="arrow" icon="mdi:arrow-right" style="transform:rotate(${rot}deg)"></ha-icon>` : "";
      const change = a.pressure_change_3h !== undefined && a.pressure_change_3h !== null ? ` (${a.pressure_change_3h > 0 ? "+" : ""}${a.pressure_change_3h} / 3h)` : "";
      tiles.push(
        tile(
          "mdi:gauge",
          t.pressure,
          `<div class="big">${round(a.pressure)}<small>${esc(a.pressure_unit || "")}</small>${arrow}</div>`,
          trend ? esc((t.trend[trend] || trend) + change) : "",
        ),
      );
    }
    if (a.wind_speed !== undefined && a.wind_speed !== null) {
      const arrow = a.wind_bearing !== undefined && a.wind_bearing !== null ? `<ha-icon class="arrow" icon="mdi:navigation" style="transform:rotate(${(Number(a.wind_bearing) + 180) % 360}deg)"></ha-icon>` : "";
      tiles.push(tile("mdi:weather-windy", t.wind, `<div class="big">${round(a.wind_speed)}<small>${esc(a.wind_speed_unit || "")}</small>${arrow}</div>`));
    }
    if (a.air_quality) {
      const levels = ["good", "fair", "moderate", "poor", "very_poor", "extremely_poor"];
      const pos = ((levels.indexOf(a.air_quality) + 0.5) / levels.length) * 100;
      const pm = a.pm25 !== undefined && a.pm25 !== null ? `PM2.5 ${round(a.pm25)} µg/m³` : "";
      tiles.push(
        tile("mdi:air-filter", t.air, `<div class="text">${esc(t.aqi[a.air_quality] || a.air_quality)}</div>`, `<div class="gauge"><div class="dot" style="left:${pos}%"></div></div><div style="margin-top:6px">${esc(pm)}</div>`),
      );
    }
    if (a.forecast_confidence !== undefined) {
      const sub = a.history_days !== undefined ? `${esc(t.history)}: ${round(a.history_days)} ${esc(t.days)}` : "";
      tiles.push(tile("mdi:bullseye-arrow", t.confidence, `<div class="big">${round(a.forecast_confidence)}<small>%</small></div>`, sub));
    }
    return tiles.length ? `<div class="tiles">${tiles.join("")}</div>` : "";
  }

  // -------------------------------------------------------------- animation
  _animated() {
    return this._config?.animated !== false && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _applySky(condition, night) {
    const palette = SKIES[skyFor(condition)][night ? "night" : "day"];
    this._el.sky.style.background = `linear-gradient(180deg, ${palette[0]} 0%, ${palette[1]} 100%)`;
    const scene = sceneFor(condition, night);
    const sceneKey = JSON.stringify(scene);
    if (sceneKey === this._sceneKey) return;
    this._sceneKey = sceneKey;
    this._scene = scene;
    this._el.card.classList.toggle("dark-ui", scene.dark || night);
    this._el.card.classList.toggle("light-sky", !night && ["snow", "fog", "cloudy"].includes(skyFor(condition)));
    this._el.sky.classList.toggle("dark", scene.dark);
    this._el.sky.classList.toggle("static", !this._animated());
    this._el.glow.classList.toggle("on", scene.sun);

    // Clouds: soft blobs drifting at different speeds and heights.
    const width = this.clientWidth || 400;
    let clouds = "";
    for (let i = 0; i < scene.clouds; i++) {
      const w = 180 + ((i * 97) % 160);
      const top = -30 + ((i * 53) % 170);
      const dur = 70 + ((i * 37) % 80);
      const delay = -((i * 41) % dur);
      const opacity = scene.dark ? 0.85 : 0.55 + ((i * 13) % 30) / 100;
      clouds += `<div class="cloud" style="width:${w}px;top:${top}px;--travel:${width + 120}px;animation-duration:${dur}s;animation-delay:${delay}s;opacity:${opacity}"></div>`;
    }
    this._el.clouds.innerHTML = clouds;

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
      this._spawnParticles();
      this._drawFrame(performance.now(), 0);
    }
  }

  _spawnParticles() {
    const s = this._scene;
    const c = this._el?.canvas;
    if (!s || !c) return;
    const w = c.width;
    const h = c.height;
    const area = (w * h) / ((this._dpr || 1) ** 2);
    const parts = [];
    const rand = Math.random;
    const nRain = Math.min(220, Math.round((area / 2600) * s.rain));
    for (let i = 0; i < nRain; i++) {
      parts.push({ k: "r", x: rand() * w, y: rand() * h, v: (550 + rand() * 350) * (this._dpr || 1), l: (10 + rand() * 10) * (this._dpr || 1), a: 0.25 + rand() * 0.35 });
    }
    const nSnow = Math.min(160, Math.round((area / 3200) * s.snow));
    for (let i = 0; i < nSnow; i++) {
      parts.push({ k: "s", x: rand() * w, y: rand() * h, v: (25 + rand() * 45) * (this._dpr || 1), r: (1 + rand() * 2.2) * (this._dpr || 1), p: rand() * 6.28, a: 0.55 + rand() * 0.4 });
    }
    if (s.stars) {
      const nStars = Math.min(90, Math.round(area / 3500));
      for (let i = 0; i < nStars; i++) {
        parts.push({ k: "*", x: rand() * w, y: rand() * h * 0.55, r: (0.5 + rand() * 1.1) * (this._dpr || 1), p: rand() * 6.28, f: 0.6 + rand() * 1.6 });
      }
    }
    this._particles = parts;
  }

  _drawFrame(now, dt) {
    const ctx = this._ctx;
    const c = this._el?.canvas;
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const t = now / 1000;
    for (const p of this._particles) {
      if (p.k === "r") {
        p.y += p.v * dt;
        p.x += p.v * dt * 0.12;
        if (p.y > c.height) {
          p.y = -p.l;
          p.x = Math.random() * c.width;
        }
        ctx.strokeStyle = `rgba(210,230,255,${p.a})`;
        ctx.lineWidth = 1.1 * (this._dpr || 1);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.l * 0.12, p.y + p.l);
        ctx.stroke();
      } else if (p.k === "s") {
        p.y += p.v * dt;
        p.x += Math.sin(t * 0.9 + p.p) * 18 * dt * (this._dpr || 1);
        if (p.y > c.height) {
          p.y = -p.r;
          p.x = Math.random() * c.width;
        }
        ctx.fillStyle = `rgba(255,255,255,${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
      } else {
        const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * p.f + p.p));
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
      }
    }
  }

  _running() {
    return this._animated() && this._visible && !document.hidden && this.isConnected && this._particles.length > 0;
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

if (!customElements.get("local-weather-card")) {
  customElements.define("local-weather-card", LocalWeatherCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "local-weather-card",
    name: "Local Weather Card",
    description: "Animated weather card with a living sky: drifting clouds, rain, snow, fog and lightning.",
    preview: true,
    documentationURL: "https://github.com/FLab-Projects/local-weather-station",
  });
  console.info(`%c LOCAL-WEATHER-CARD %c ${CARD_VERSION} `, "background:#2b6fd6;color:#fff;border-radius:3px 0 0 3px", "background:#62b4f0;color:#000;border-radius:0 3px 3px 0");
}
