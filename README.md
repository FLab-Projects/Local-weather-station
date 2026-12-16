<p align="center">
  <img src="custom_components/local_weather_station/brand/icon@2x.png" alt="Local Weather Station" width="120">
</p>

<h1 align="center">Local Weather Station</h1>

<p align="center">
  <b>Your own weather forecast — from your own weather station, fully local.</b><br>
  A 7-day forecast that learns your microclimate, and a weather card with a living sky.
</p>

<p align="center">
  <a href="https://github.com/FLab-Projects/Local-weather-station/releases"><img alt="Release" src="https://img.shields.io/github/v/release/FLab-Projects/Local-weather-station?style=flat-square"></a>
  <a href="https://hacs.xyz"><img alt="HACS custom repository" src="https://img.shields.io/badge/HACS-custom-41BDF5?style=flat-square"></a>
  <img alt="Home Assistant 2025.2+" src="https://img.shields.io/badge/Home%20Assistant-2025.2%2B-18BCF2?style=flat-square">
  <a href="https://github.com/FLab-Projects/Local-weather-station/actions/workflows/tests.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/FLab-Projects/Local-weather-station/tests.yml?style=flat-square&label=tests"></a>
  <a href="LICENSE.md"><img alt="License: BSD-3-Clause" src="https://img.shields.io/badge/license-BSD--3--Clause-blue?style=flat-square"></a>
</p>

<p align="center">
  English · <a href="README.ru.md">Русский</a> · <a href="docs/advanced.md">Advanced guide</a> · <a href="CHANGELOG.md">What's new</a>
</p>

Weather services forecast for a grid square a few kilometres wide. Your
station knows what happens on *your* balcony, roof or garden — and Home
Assistant has been quietly keeping its history in long-term statistics for
months. This integration turns that history into a forecast: it learns how
weather usually develops at your spot, looks for past situations like
today's, reads the barometer the way sailors did, and every hour checks its
own old forecasts against what really happened. No cloud, no API keys,
nothing leaves your network.

## ✨ What it can do

- 🌦️ **A forecast from your station alone** — hourly for 7 days (168 h) and
  daily, in a standard weather entity that every weather card understands.
- 🧠 **Learns your spot** — your own climatology and an analog search over
  your station's history, straight from Home Assistant's statistics; no
  extra database.
- 🎯 **Corrects itself** — every hour the station compares its old
  forecasts with what it measured and removes its own systematic error for
  each lead time.
- 🧭 **Reads the barometer** — the classic Zambretti forecast in plain
  words, a pressure trend and the chance of rain for the next 12 hours.
- 💨 **Air quality** — European and US air quality indices from your PM
  sensors, and a PM2.5 forecast for the day ahead.
- 🌡️ **Everything a station should show** — dew point, "feels like",
  absolute humidity, pressure reduced to sea level.
- 🎨 **A weather card with a living sky** — drifting clouds, rain that
  splashes on the panels, snow that piles up on them, rolling fog,
  lightning, stars at night. It loads by itself and works with any weather
  entity.
- 📱 **A Weather app in the sidebar** — the forecast on a full page; tap
  any hour, day or tile for a chart of the day, a summary in plain words,
  your station's normals and how accurate the forecast has really been.
- 💊 **A weather badge** for the top of a dashboard — a tiny living sky with
  the temperature and today's high and low, the chance of rain, the
  condition or "feels like".
- 🔌 **Any sensors, any units** — ESPHome, Zigbee, MQTT, template sensors;
  °C or °F, hPa, mmHg or inHg, mm or inches of rain — converted for you.
- 🩺 **Honest about itself** — sensors for forecast confidence and for the
  actual 24-hour error; a clear hint in *Repairs* if a sensor keeps no
  history.
- 🔒 **100 % local** — no cloud, no account, no internet needed.
- 🌍 **English and Russian**, following your Home Assistant language.

<p align="center">
  <img src="images/card-live-en.webp" alt="The weather card, animated: rain splashing on the panels and snow piling up on them" width="760">
</p>

## 🚀 Quick start

**You need**

- Home Assistant **2025.2** or newer, with `recorder` (on by default).
  Brand icons in the UI need 2026.3+.
- A weather station in Home Assistant with at least **temperature,
  humidity and pressure** sensors that have `state_class: measurement` —
  ESPHome's BME280, SHT3x, BMP280 and friends set it for you.

**Install**

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=FLab-Projects&repository=Local-weather-station&category=integration)

1. Open HACS, add this repository as a custom repository of type
   **Integration** — or use the button above.
2. Install **Local Weather Station** and restart Home Assistant.

<details>
<summary>Manual installation</summary>

Download `local_weather_station.zip` from the
[latest release](https://github.com/FLab-Projects/Local-weather-station/releases/latest),
unpack it into `config/custom_components/local_weather_station/` and restart
Home Assistant.

</details>

**Add your station**

[![Add the integration](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=local_weather_station)

1. *Settings → Devices & services → Add integration → Local Weather Station*.
2. **Name** the station and pick its **sensors**: temperature, humidity and
   pressure, plus anything optional you have — daily mean temperature, PM1.0
   / PM2.5 / PM10, wind speed and direction, a rain gauge.
3. **Settings**: the station's altitude (taken from Home Assistant by
   default), whether the pressure sensor already reports sea-level pressure
   (raw BME280/BMP280 sensors don't), and how many days of history to learn
   from.

That's it. The forecast appears at once and gets better as history
accumulates. **Restart Home Assistant once** after the first setup so open
dashboards load the **Local Weather Card** and the **weather badge** —
*Settings → Repairs* offers it as a one-click fix.

### What you get

A device with a **weather entity** (current conditions plus hourly and
daily forecasts), derived **sensors** (dew point, feels like, absolute
humidity, sea-level pressure, pressure change and trend, the barometer's
forecast, chance of rain, forecast confidence, air quality), **diagnostics**
(model status, history depth, the real forecast error) and **settings**
(altitude, history depth, self-correction, rebuild and reset buttons).
The full list is in the [advanced guide](docs/advanced.md#entities).

## 🎛️ Everyday use

### The Weather app

After setup, **Weather** appears in the sidebar — no dashboard to build.
It shows the forecast on a full-page living sky: the current weather, the
next 24 hours, 7 days and the detail tiles, in two columns on a wide
screen and in one on a phone. With several stations, switch between them
in the top-right corner.

<p align="center">
  <img src="images/app-en.webp" alt="The Weather app: a full-page sky with the forecast, the hourly strip, 7 days and detail tiles" width="900">
</p>

**Tap anything for details** — the big temperature, an hour, a day or a
tile. A sheet opens with:

- **a chart of the day** for any of the next 7 days: the hours your station
  has already measured and the forecast for the rest, with weather icons
  along the top; drag a finger or the mouse along it for exact values;
- **a summary in plain words** — when it will be warmest and coldest, how
  the day compares with **your station's own normal** for the date, when
  precipitation is likely, how humid it will feel;
- **what it means** — a short explanation of each value;
- metrics to switch between: temperature, precipitation, feels like,
  humidity, dew point, pressure with the barometer's forecast, air quality
  (with PM sensors) and wind (with a wind sensor);
- **Forecast quality** — the model's state, history depth, the number of
  similar past situations, and the **real mean error** of old forecasts
  after 1 hour, 6 hours, 1, 3 and 7 days.

<p align="center">
  <img src="images/app-detail-en.webp" alt="The details sheet: today's temperature chart with the measured hours and the forecast, the normal for the date and a summary" width="760">
  &nbsp;
  <img src="images/app-phone-en.webp" alt="On a phone: the chance of precipitation by hour for tomorrow" width="230">
</p>

On a phone the details slide up from the bottom, stop below the status
bar and keep the same height for every metric; close them with **×** or
pull them down. On a computer they open in the middle of the screen and
close with **×**, *Esc* or a click outside.

The app is available to every user (not only admins) and follows the
language and units of Home Assistant. Don't need
it? Hide it like any sidebar item: long-press the *Home Assistant* title
at the top of the sidebar.

### The weather card

The card comes with the integration and **loads by itself** — no dashboard
resource to add. Open a dashboard → *Add card* → **Local Weather Card**; it
has a visual editor. Or in YAML:

```yaml
type: custom:local-weather-card
entity: weather.local_weather_station
name: Home             # optional, the entity's name otherwise
hourly_count: 12       # 0 hides the hourly strip
daily_count: 7         # 0 hides the daily list
animated: true         # the living sky
show_details: true     # detail tiles
tap_action:            # optional: what a tap, hold or double tap does
  action: navigate
  navigation_path: /lovelace/weather
```

The sky follows the weather and the time of day: sun glow, drifting clouds,
rain and downpours, sleet, snow, rolling fog, lightning flashes, twinkling
stars. Raindrops burst against the top edges of the glass panels, and snow
slowly piles up on them in soft caps that melt once the snow stops. The
clouds also follow the chance of precipitation for the next hours: rain on
the way brings more of them, and greyer; a dry outlook thins them out —
in the card, the Weather app and the badge alike.

<p align="center">
  <img src="images/weather-gallery-en.webp" alt="The card in six kinds of weather: sunny, clear night, rain, thunderstorm, snow and fog" width="900">
</p>

Below the forecast, **detail tiles** show what the barometer says, feels
like, humidity with the dew point, pressure with its trend arrow, wind, air
quality and how confident the forecast is.

<p align="center">
  <img src="images/card-en.webp" alt="The full card with detail tiles, next to rain and snow" width="900">
</p>

It works with **any** `weather` entity; with this integration you also get
the barometer, pressure-trend, air-quality and confidence tiles.

**Light on your server.** Everything is drawn on the device showing the
dashboard — your Home Assistant (even a HA Green) only serves the file once.
The animation pauses when the card is out of view or the tab is hidden,
honours the system *Reduce motion* setting, and `animated: false` switches
it off for weak wall tablets. Details:
[the card in depth](docs/advanced.md#the-weather-card).

### The weather badge

A small capsule for the badge row at the top of a view: the same living sky
in miniature (sun glow, drifting clouds, rain, snow, fog, lightning, stars),
the weather icon and the temperature, plus one detail of your choice. A tap
opens the weather entity. *Edit dashboard → Add badge* → **Local Weather
Badge**, or in YAML:

```yaml
badges:
  - type: custom:local-weather-badge
    entity: weather.local_weather_station
    info: high_low     # precipitation, condition, feels_like or none
    show_name: false   # the station's name before the temperature
    animated: true
```

**Interactions.** The card and the badge have the same *Interactions*
section in their editors as Home Assistant's own cards: what a tap, a hold
and a double tap do — open the weather details, go to another view, open a
link, run an action or a script. For example, let the badge at the top of
every view open a page with the big card:

```yaml
type: custom:local-weather-badge
entity: weather.local_weather_station
tap_action:
  action: navigate
  navigation_path: /lovelace/weather
```

By default a tap on the badge opens the weather details, and the card does
nothing — so its hourly strip scrolls freely; a swipe never counts as a tap.

<p align="center">
  <img src="images/badges-en.webp" alt="Weather badges in light and dark themes: sunny, partly cloudy at night, rain, snow, thunderstorm, fog" width="808">
</p>

### Standard cards

The weather entity works with every weather card, and the sensors with any
entities card:

```yaml
type: vertical-stack
cards:
  - type: weather-forecast
    entity: weather.local_weather_station
    forecast_type: daily
  - type: entities
    entities:
      - sensor.local_weather_station_barometric_forecast
      - sensor.local_weather_station_pressure_trend
      - sensor.local_weather_station_precipitation_chance_12_h
      - sensor.local_weather_station_forecast_confidence_24_h
```

Entity IDs follow your station's name and your language — pick them in the
card editor.

### Automations

```yaml
# Storm warning: the pressure is falling fast
triggers:
  - trigger: state
    entity_id: sensor.local_weather_station_pressure_trend
    to: falling_fast
actions:
  - action: notify.mobile_app_your_phone
    data:
      message: "The pressure is dropping fast — a storm may be coming."
```

```yaml
# Rain is likely in the next hours: time to bring the washing in
triggers:
  - trigger: numeric_state
    entity_id: sensor.local_weather_station_precipitation_chance_12_h
    above: 70
actions:
  - action: notify.mobile_app_your_phone
    data:
      message: "Rain is likely in the next 12 hours."
```

```yaml
# Poor air: close the windows and switch the purifier on
triggers:
  - trigger: state
    entity_id: sensor.local_weather_station_air_quality_eu
    to: [poor, very_poor, extremely_poor]
actions:
  - action: fan.turn_on
    target:
      entity_id: fan.air_purifier
```

The weather entity's forecast is available to templates and scripts through
the standard `weather.get_forecasts` action.

## 🧠 How the forecast works

The forecast is built from layers, each responsible for its own range:

| Range | Method | What it gives |
|---|---|---|
| 0–12 h | **Zambretti barometer** (Negretti & Zambra, 1915) and pressure-tendency extrapolation | Rain and weather changes from falling or rising pressure |
| 0–72 h | **Analog ensemble**: the station's history is searched for moments that looked like now (pressure, its 3 h and 12 h change, humidity, temperature, season, time of day), and the integration looks at what happened next | Temperature, humidity, pressure, chance of rain |
| 0–7 days | **Decaying anomaly over your own climatology**: how much warmer or colder than normal it is now, and how that difference fades towards the norm for that date and hour | The day/night cycle and the background for later days |
| always | **Self-correction**: every hour the station checks its old forecasts against reality and removes the systematic error for each lead time | Removes the bias of a particular installation (a sunny balcony, an urban heat island) |

**Honest expectations.** The first 6–12 hours are genuinely useful,
especially for rain and changes in the weather. Days 1–3 are a guide that
improves with history — the analog search really shines after a year of
data. Days 4–7 are essentially your climatological norm adjusted for the
current anomaly: a single station cannot see the air masses arriving next
week. That is a limit of physics, not of the code — and the confidence and
error sensors show it openly.

All the formulas, constants and how each layer fits together:
[advanced guide](docs/advanced.md#the-forecast-engine).

## 📡 Getting the most from your station

1. **A rain gauge** is the most valuable addition. Without one, rain is
   estimated indirectly from humidity and falling pressure; with one, the
   station learns from real rain. Both intensity (mm/h, in/h) and
   accumulating totals work.
2. **A wind vane** noticeably sharpens the barometer forecast.
3. **A radiation shield** — a louvred sun shield keeps the temperature
   sensor honest on sunny days.
4. **Time.** After a month the model status turns `ready`; after a year it
   works at full strength.

A minimal ESPHome station that works out of the box:

```yaml
sensor:
  - platform: bme280_i2c
    address: 0x76
    temperature:
      name: "Temperature"
    pressure:
      name: "Pressure"
    humidity:
      name: "Humidity"
    update_interval: 60s
```

## 🔒 Privacy

- **Everything is local.** The forecast is computed on your Home Assistant
  from your own data. No cloud, no account, no telemetry, no internet.
- The card is served by your Home Assistant and drawn in your browser — it
  loads nothing from outside either.

## ❓ Troubleshooting

<details>
<summary><b>My sensors are not in the list</b></summary>

The setup shows sensors with a matching device class by default. MQTT and
template sensors often have none — switch off *Show only sensors with a
matching device class* on the first step (or choose *Change sensors (show
all sensors)* under *Configure* later).

</details>

<details>
<summary><b>A notice in Repairs: sensors without long-term statistics</b></summary>

Home Assistant keeps long-term statistics only for sensors with a
`state_class`. Add `state_class: measurement` in ESPHome, MQTT discovery, a
template sensor or via *customize*. Statistics start from the next full
hour, and the notice disappears with the next model rebuild (*Rebuild
model* speeds it up).

</details>

<details>
<summary><b>The pressure looks wrong / the barometer always says "rain"</b></summary>

Check the **altitude** (device page → configuration) and whether your
sensor reports station pressure or sea-level pressure. A raw BME280 at
150 m reads about 18 hPa lower than the sea-level value weather services
show; without the right altitude the barometer forecast is skewed.

</details>

<details>
<summary><b>The forecast looks flat or follows the last days too closely</b></summary>

That is normal for a young station: with little history the "climatology"
is simply what the last weeks looked like, and the analog search has few
situations to compare with. Look at *Model status* and *History depth* on
the device page; the forecast sharpens over the first months by itself.

</details>

<details>
<summary><b>The Weather app is not in the sidebar</b></summary>

It appears as soon as the integration is set up. If it doesn't, reload the
browser page; in the companion app, reset the frontend cache. Check that it
isn't hidden: long-press the *Home Assistant* title in the sidebar to see
hidden items.

</details>

<details>
<summary><b>The card or badge is not in the picker, or shows an old version</b></summary>

After the very first setup, restart Home Assistant once — *Settings →
Repairs* has a one-click fix. After an update, reload the browser page (in
the companion app, reset the frontend cache in the app's settings). The card
and badge are registered automatically when the integration loads.

</details>

When reporting a bug, attach the diagnostics (*device page → ⋮ → Download
diagnostics*).

## 🤝 Contributing

Want to translate the integration or the card, improve the forecast or
report an idea? Everything you need is in
[CONTRIBUTING.md](CONTRIBUTING.md). Bug reports and ideas are welcome in the
[issues](https://github.com/FLab-Projects/Local-weather-station/issues).

## 📄 License

BSD 3-Clause — see [LICENSE.md](LICENSE.md). You may use, modify and share
Local Weather Station freely, including in other projects, as long as you
keep the copyright notice and the license text; the author's name may not
be used to promote derived products without permission. The software is
provided as is, without warranty.

---

<p align="center">With ❤️ by f1x6r</p>
