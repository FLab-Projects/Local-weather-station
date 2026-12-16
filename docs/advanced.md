# Advanced guide

> 📖 [Русская версия](advanced.ru.md) · [Back to the README](../README.md)

Everything the [README](../README.md) leaves out: every entity and setting,
how the forecast engine works with all its constants, the weather card in
depth, performance and diagnostics.

- [Entities](#entities)
- [Settings](#settings)
- [The forecast engine](#the-forecast-engine)
  - [Where the data comes from](#where-the-data-comes-from)
  - [Climatology](#climatology)
  - [Analog ensemble](#analog-ensemble)
  - [Persistence and decaying anomalies](#persistence-and-decaying-anomalies)
  - [The Zambretti barometer](#the-zambretti-barometer)
  - [Chance of rain](#chance-of-rain)
  - [Weather conditions](#weather-conditions)
  - [Self-correction](#self-correction)
  - [Forecast confidence](#forecast-confidence)
- [Pressure, humidity and air quality formulas](#pressure-humidity-and-air-quality-formulas)
- [The weather card](#the-weather-card)
- [The Weather app](#the-weather-app)
- [The weather badge](#the-weather-badge)
- [Performance](#performance)
- [Diagnostics](#diagnostics)

## Entities

Every station is a device with these entities (PM entities only when a PM
sensor is configured):

| Platform | Entities |
|---|---|
| `weather` | The station: current conditions, hourly forecast (168 h) and daily forecast (7 days) |
| `sensor` | Dew point, Feels like, Absolute humidity, Sea-level pressure, Pressure change (3 h), Pressure trend, Barometric forecast, Precipitation chance (12 h), Forecast confidence (24 h) |
| `sensor` (PM) | Air quality (EU), Air quality index (US), PM2.5 forecast (24 h) |
| `sensor` (diagnostic) | Model status, History depth, Temperature / Humidity / Pressure error (24 h) |
| `number` (configuration) | Altitude, History depth |
| `switch` (configuration) | Self-correction |
| `button` (configuration) | Rebuild model, Reset learning |

Entity IDs follow the station's name and your language — look them up on
the device page.

**Weather entity attributes** — besides the standard ones (temperature,
humidity, pressure at sea level, dew point, feels like, wind):

| Attribute | Meaning |
|---|---|
| `zambretti`, `zambretti_letter` | The barometer's forecast (key and dial letter A–Z) |
| `pressure_trend`, `pressure_change_3h` | `falling_fast` … `rising_fast`, and the change in hPa over 3 hours |
| `precipitation_chance` | Chance of rain in the next 12 hours, % |
| `forecast_confidence` | Confidence of the 24-hour forecast, % |
| `analogs` | How many past situations the analog search found |
| `air_quality`, `pm25` | European AQI level and the current PM2.5 (with PM sensors) |
| `model_status`, `history_days` | `no_statistics`, `learning` (< 30 days), `ready`; days of usable history |

**Sensor states with fixed values**:

| Sensor | States |
|---|---|
| Pressure trend | `falling_fast` (≤ −3.5 hPa / 3 h), `falling` (≤ −1), `steady`, `rising` (≥ 1), `rising_fast` (≥ 3.5) |
| Barometric forecast | 26 Zambretti forecasts, from `settled_fine` (A) to `stormy_much_rain` (Z); attributes `letter`, `trend` |
| Air quality (EU) | `good`, `fair`, `moderate`, `poor`, `very_poor`, `extremely_poor` |
| Model status | `building`, `no_statistics`, `learning`, `ready` |

The **PM2.5 forecast** sensor shows the mean of the next 24 hours; its
`forecast` attribute has hourly PM1.0 / PM2.5 / PM10 values for 48 hours.
The **error** sensors show the mean absolute error of the 24-hour forecast
as it was shown to you (after self-correction); the temperature error
attribute `verified_forecasts` says how many forecasts were checked.

## Settings

| Setting | Where | What it does |
|---|---|---|
| Sensors | *Configure → Change sensors* | Temperature, humidity, pressure (required); daily mean temperature, PM1.0, PM2.5, PM10, wind speed, wind direction, precipitation (optional). Changing them reloads the integration |
| Altitude | *Configure → Settings*, or the *Altitude* number | Used to reduce station pressure to sea level |
| Pressure is already at sea level | *Configure → Settings* | Skip the reduction (for sensors that report sea-level pressure) |
| History depth | *Configure → Settings*, or the number | Days of long-term statistics the model learns from (7–3650, default 1095) |
| Self-correction | *Configure → Settings*, or the switch | Subtract the learned bias from the forecast |

Settings apply at once, without a reload: the model is rebuilt and the
forecast recomputed.

**Units.** Temperature can be °C, °F or K; pressure hPa, mbar, Pa, kPa,
mmHg, inHg or psi; wind speed any unit Home Assistant knows; wind direction
in degrees or as compass points (`N`, `NNE` … or `С`, `ССВ` …);
precipitation as an amount (mm, in, cm) or an intensity (mm/h, in/h).
PM sensors in µg/m³. The setup checks that each sensor reports a number in
a sensible unit.

**Precipitation sensors.** An accumulating total (`state_class: total` or
`total_increasing`) counts as rain when it grows by more than 0.1 mm in an
hour; an intensity counts as rain above 0.05 mm/h.

## The forecast engine

The engine lives in `custom_components/local_weather_station/engine/` and is
pure Python without Home Assistant imports — everything below can be read
in a few hundred lines.

### Where the data comes from

- **History**: hourly means from Home Assistant's long-term statistics for
  temperature, humidity, pressure, precipitation and PM, for the configured
  history depth. The model is rebuilt every **6 hours**, after a settings
  change, or with *Rebuild model*.
- **Now**: the live states of your sensors, converted to °C, hPa, m/s and
  mm. The coordinator updates every **10 minutes** and on every sensor
  change (debounced); the forecast itself is recomputed every **15
  minutes** and at the start of each hour.
- **Pressure tendency**: a least-squares slope over the last 3 hours (and
  12 hours) of pressure readings, kept in memory and pre-filled from the
  recorder at start-up, so the trend works right after a restart.

### Climatology

The "normal" weather for a given date and hour is a weighted mean over
**every year** of history: the same local hour (neighbouring hours count
half), and days within **±30 days** of that date with a Gaussian weight
(σ = 10 days). With a short history this naturally becomes "what the last
weeks looked like at this hour"; with years of data it is a true
climatology of your spot. Values are cached per day-of-year and hour.

### Analog ensemble

Weather tends to repeat itself. The engine searches the history for hours
that looked like now, within ±30 days of the season and ±1 hour of the time
of day, comparing:

| Feature | One unit of difference |
|---|---|
| Sea-level pressure | 8 hPa |
| Pressure change over 3 h | 1.5 hPa |
| Pressure change over 12 h | 4 hPa |
| Relative humidity | 12 % |
| Temperature | 4 °C |
| Day of the year | 20 days |

Up to **25 analogs** within a distance of 3 are taken, at least 12 hours
apart (so one weather event does not count many times), weighted by
`1 / (0.3 + distance)`. What followed each of them over the next **72
hours** — changes of temperature, humidity and pressure, and whether it
rained — becomes the analog forecast. Its weight is up to 0.7 (with 35+
analogs) for the first 12 hours and fades to zero by 72 hours.

### Persistence and decaying anomalies

Beyond what the analogs say, each quantity starts from "now" and relaxes
towards the climatology:

- **Temperature**: `climatology(t) + A_day·e^(−h/60) + (A_now − A_day)·e^(−h/6)`,
  where `A_now` is the current anomaly and `A_day` the anomaly of the day
  (from the daily mean temperature sensor if you have one, otherwise the
  mean anomaly of the last 24 hours). A cold spell keeps being cold for a
  few days; a single warm hour does not.
- **Humidity**: the anomaly decays with τ = 18 h.
- **Pressure**: the anomaly decays with τ = 36 h, and the current tendency
  is extrapolated with τ = 6 h (at most ±2 hPa per hour).
- **PM**: for 48 hours, the anomaly decays with τ = 12 h over the
  climatological daily cycle.

### The Zambretti barometer

The 1915 Negretti & Zambra dial, in the widely used digital form: sea-level
pressure in a 950–1050 hPa range split into 22 bands, a trend (rising or
falling by at least **1.6 hPa in 3 hours**), the season (summer April–
September, flipped in the southern hemisphere: rising pressure in summer
and falling pressure in winter shift the band by 7 %) and, with a wind
vane, the wind direction (a correction per compass point, mirrored in the
southern hemisphere). The result is one of 26 forecasts, from *settled
fine* to *stormy, much rain*, each with a typical chance of rain and sky.

### Chance of rain

For every hour:

```
p = wz · p_zambretti + (1 − wz) · (ww · p_analogs + (1 − ww) · p_climate)
```

- `wz` = 0.6 for the first 6 hours, fading to 0 by 24 hours;
- `ww` = up to 0.85, following the analog weight;
- `p_climate` = how often it rained at this date and hour in your history
  (0.2 if unknown).

"Rained" comes from the rain gauge if you have one. Without one, an hour
counts as wet when humidity is ≥ 97 %, or ≥ 93 % with pressure falling by
0.3 hPa or more over 3 hours — a proxy that also catches fog and drizzle,
which is why a rain gauge is the most valuable addition.

### Weather conditions

| Condition | When |
|---|---|
| snowy / snowy-rainy / rainy / pouring / lightning-rainy | chance of rain ≥ 50 %: snowy at ≤ 0.5 °C, sleet below 2.5 °C, pouring at ≥ 85 %, a thunderstorm when Zambretti says "stormy" (first 12 h, ≥ 10 °C) |
| fog | humidity ≥ 97 % and the dew point within 1 °C of the temperature |
| cloudy | chance ≥ 30 % or humidity ≥ 90 % |
| partlycloudy | chance ≥ 15 %, humidity ≥ 80 % or pressure below 1012 hPa |
| sunny / clear-night | otherwise, by the sun's position at that hour |

**Days** take the highest chance of rain of the day: ≥ 55 % gives a rain or
snow day (by the temperature of the wet hours); otherwise the daytime mean
decides between cloudy, partly cloudy and sunny. Today's high and low
include what the station already measured today.

**Now**: the barometer's chance of rain scaled by humidity, overridden by
the rain gauge when there is one.

### Self-correction

Every hour the engine stores its forecast for lead times of **1, 3, 6, 12,
24, 48, 72, 120 and 168 hours**, and when that hour comes it compares the
forecast with what the station measured. For each quantity (temperature,
humidity, pressure) and lead time it keeps:

- the **bias** — an exponential moving average of the error (α = 0.05,
  roughly the last 20 checks), applied only after **12** checks and scaled
  by `n / (n + 30)` so that a young station corrects gently;
- the **mean absolute error**, before and after correction.

Biases between the stored lead times are interpolated. Everything is saved
in `.storage/local_weather_station.<entry_id>` and survives restarts;
*Reset learning* starts over, and the *Self-correction* switch turns the
correction off without forgetting it.

### Forecast confidence

`confidence(h) = max(5, 95 · e^(−h / L))`, where `L` grows from 24 to 60
hours with the number of analogs found (up to 20) and the history depth (up
to 180 days). It is an honest "how much of this is more than climatology",
not a probability; compare it with the real error sensors.

## Pressure, humidity and air quality formulas

- **Sea-level pressure**: `P0 = P · (1 − 0.0065·h / (T + 0.0065·h + 273.15))^−5.257`
  (hypsometric formula with the standard lapse rate).
- **Dew point**: Magnus formula with the Alduchov–Eskridge coefficients
  (17.625, 243.04 °C).
- **Absolute humidity**: `216.7 · e / (T + 273.15)` g/m³, with `e` the
  vapour pressure in hPa.
- **Feels like**: Steadman's apparent temperature in the shade, as used by
  the Australian Bureau of Meteorology; without a wind sensor a light 1 m/s
  breeze is assumed.

**European AQI** — the worse of PM2.5 and PM10 decides:

| Level | PM2.5, µg/m³ | PM10, µg/m³ |
|---|---|---|
| good | ≤ 10 | ≤ 20 |
| fair | ≤ 20 | ≤ 40 |
| moderate | ≤ 25 | ≤ 50 |
| poor | ≤ 50 | ≤ 100 |
| very poor | ≤ 75 | ≤ 150 |
| extremely poor | > 75 | > 150 |

**US AQI** — the US EPA breakpoints (PM2.5 as revised in 2024; 0–50 up to
9.0 µg/m³), the higher of PM2.5 and PM10; the attribute
`dominant_pollutant` says which. Both indices are computed from the current
readings, not 24-hour averages.

## The weather card

`custom:local-weather-card` is one JavaScript file without dependencies or
a build step, registered on every dashboard when the integration loads.

| Option | Default | |
|---|---|---|
| `entity` | — | Any `weather` entity (required) |
| `name` | the entity's name | Title |
| `hourly_count` | 12 | Hours in the strip, 0–48 (0 hides it) |
| `daily_count` | 7 | Days in the list, 0–7 (0 hides it) |
| `animated` | `true` | The living sky |
| `show_details` | `true` | Detail tiles |
| `tap_action`, `hold_action`, `double_tap_action` | none | Standard [dashboard actions](https://www.home-assistant.io/dashboards/actions/): `more-info`, `navigate`, `url`, `perform-action`, `assist`… |
| `layout` | `card` | `panel`: full-bleed, no rounded corners, two columns from 880 px — the look of the Weather app; good in a *Panel* view |
| `details` | `false` | Every hour, day, tile and the big temperature become tappable and fire a bubbling `lws-detail` event `{kind, index}` — the app uses it to open its sheets |

**Type.** The card uses Home Assistant's own typography tokens —
`--ha-font-family-body` and the `--ha-font-size-*` / `--ha-font-weight-*`
scale — so a theme that changes the font or its size changes the card too.
No light (300) weights.

**What it reads.** Forecasts come through Home Assistant's
`weather/subscribe_forecast` subscription (hourly and daily), the current
state from the entity's attributes, day and night from `sun.sun`. The
barometer, pressure-trend, air-quality and confidence tiles appear when the
entity has those attributes — that is, with this integration. Texts follow
your Home Assistant language (English or Russian), numbers and units your
settings.

**Clouds and the chance of precipitation.** Each condition has a usual
chance of precipitation (sunny 0 %, partly cloudy 10 %, cloudy 25 %, rain
70 %, downpour 85 %, snow 60 %…). The highest chance over the next 3 hours
(from the hourly forecast; otherwise the entity's `precipitation_chance`
or today's daily value) moves the cloud count away from the condition's
own: ±6 clouds per 100 % of difference, 0–9 in the card, at least one when
the condition has clouds at all. Above 30 % the clouds also darken, up to
−32 % brightness at 90 %. Clouds already in the sky keep drifting when the
count changes: new ones fade in, surplus ones fade out. The badge shows
about one small cloud per two of the card's (up to 4), along its top and
bottom edges so the text stays readable.

**The sky.** Seven palettes (clear, partly cloudy, cloudy, rain, storm,
snow, fog), each with a day and a night variant. Clouds, fog banks and the
sun's glow are CSS layers the GPU moves; rain, snow and stars are drawn on
one canvas. About a third of the raindrops and snowflakes fly "closer":
they are bigger and brighter, aim at a random glass panel and hit its top
edge — a drop bursts into a few droplets and a small ring, a flake adds to
the panel's snow cap. Caps are up to 8 px deep, lumpy, slide off the
rounded corners, grow over a few minutes and melt in about a minute when
the snow stops (faster in rain). A card opened in the middle of a snowfall
already has some snow on it.

**Performance.** The canvas runs at no more than **30 fps** and at most
**1.5×** pixel density; particle counts scale with the card's size. The
animation pauses when the card is off screen (`IntersectionObserver`) or
the tab is hidden, honours `prefers-reduced-motion`, and `animated: false`
draws one still frame (with snow caps when it snows). In a headless Chrome
without a GPU the busiest scenes (downpour, snow) take about 10 % of one CPU
core; a clear sky with clouds almost nothing.

## The Weather app

A sidebar panel (`/local-weather`, element `local-weather-panel`)
registered with `panel_custom` when the integration loads, visible to all
users. It embeds the card with `layout: panel` and `details: true` and adds
a details sheet.

**Data.** The forecast comes from the weather entity
(`weather/subscribe_forecast`, hourly for 168 h and daily); the rest from
two WebSocket commands of the integration:

| Command | Returns |
|---|---|
| `local_weather_station/stations` | The loaded stations: `entry_id`, `title`, `weather_entity` |
| `local_weather_station/details` (`entry_id`) | `observed`: the last 48 hours from long-term statistics (hourly means of temperature, humidity, sea-level pressure, dew point, PM, plus a `now` row); `normals`: your station's climatological high, low and humidity for today and the next 7 days; `pm_forecast`; `learning`: mean absolute error per variable and lead time with sample counts; `model`, `barometer`, `air`, `sources` |

`details` reads at most 48 hours of statistics and reuses the model the
coordinator already built, so it stays light even on a HA Green. The app refreshes it every 5 minutes while it is open
and visible. Observed values are converted from metric to the units of the
weather entity in the browser (°F; inHg, mmHg, kPa…).

**The sheet.** A 7-day picker and metric chips; an SVG chart of the
selected day (0–24 h in Home Assistant's time zone): measured hours thinner
and dimmer, the forecast brighter, a dashed line at *now*, condition icons
every 3 hours; pointer and touch scrubbing. Summaries are generated from
the series: extremes and their time, the difference from the normal,
the window where the chance of precipitation is ≥ 50 %, the average
difference between "feels like" and the temperature, dew-point comfort
bands (< 10, 10–16, 16–20, ≥ 20 °C). *Forecast quality* shows the `learning`
table for 1 h, 6 h, 1, 3 and 7 days. The sheet is a dialog (`aria-modal`)
with a fixed header and a scrolling body, the same size for every metric.
On phones (up to 600 px wide, or touch screens up to 500 px high) it is a
bottom sheet whose top sits 12 px below the safe area
(`env(safe-area-inset-top)` / `--safe-area-inset-top`), so the close button
is never under the status bar. Pulling it down closes it — from the header
at any time, from the content when it is scrolled to the top; the first
8 px decide the direction, so sideways swipes on the days, the chips and
the chart are left alone. A pull of a quarter of the sheet (at most 140 px)
or a quick flick closes it, a shorter one springs back. It also closes on
*Esc* or a tap outside, and skips its animations under *Reduce motion*.

## The weather badge

`custom:local-weather-badge` lives in the same file as the card and is
registered with it.

| Option | Default | |
|---|---|---|
| `entity` | — | Any `weather` entity (required) |
| `info` | `high_low` | The detail after the temperature: `high_low` (today's high and low), `precipitation` (chance of rain — this integration's 12-hour value, otherwise the highest of the next 12 hourly forecasts), `condition`, `feels_like`, `none` |
| `show_name` | `false` | Show the name before the temperature |
| `name` | the entity's name | The name to show |
| `animated` | `true` | The tiny sky; off keeps the still scene without falling rain or snow |
| `tap_action` | `more-info` | Standard [dashboard actions](https://www.home-assistant.io/dashboards/actions/), like the card |
| `hold_action`, `double_tap_action` | none | |

It subscribes only to the forecast its `info` needs (daily for `high_low`,
hourly for `precipitation` without this integration). The sky is pure CSS —
a handful of elements per badge — and freezes when the badge is out of view
or *Reduce motion* is on. A tap (or Enter) opens the entity's more-info
dialog; the height and rounding follow Home Assistant's badge theme
variables.

**Interactions** work the same in the card and the badge. They recognise
the gesture themselves — a hold is 0.5 s, a double tap waits 0.25 s for the
second tap (only when a double-tap action is set, so single taps stay
instant), a movement of more than 10 px is a swipe, not a tap — and hand the
action to Home Assistant through its `hass-action` event, so navigation,
confirmations and every action type behave exactly as in built-in cards.
Enter and Space trigger the tap action from the keyboard.

**Why a restart after the first setup.** The card and badge are registered
when the integration loads. Set up during Home Assistant's start, they are
in every dashboard from the first page; set up while it is running,
dashboards that are already open — and the card and badge pickers — may not
see them until a full reload. So the integration raises a fixable *Repairs*
issue that restarts Home Assistant in one click; it disappears on the next
start.

## Performance

On the Home Assistant side:

- **Model rebuild** (every 6 h): one statistics query per sensor and a pass
  over the hourly history — about 25,000 hours for three years. Runs in the
  recorder's and Home Assistant's worker threads, not the event loop.
- **Forecast** (every 15 min): about 25 ms for 168 hours on a desktop CPU,
  in a worker thread.
- **Memory**: the hourly history (a few MB for three years) and up to 168
  stored forecasts for self-correction.

## Diagnostics

*Device page → ⋮ → Download diagnostics* gives the configuration, the model
state (history days, which variables have data, whether rain comes from a
gauge or the humidity proxy), the current values, the daily forecast with
the number of analogs, and every learned bias and error. Attach it to bug
reports.

For a detailed log:

```yaml
logger:
  logs:
    custom_components.local_weather_station: debug
```
