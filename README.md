# Local Weather Station

<img src="custom_components/local_weather_station/brand/icon.png" alt="" width="96" align="right">

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories)
[![Validate](https://github.com/FLab-Projects/Local-weather-station/actions/workflows/validate.yml/badge.svg)](https://github.com/FLab-Projects/Local-weather-station/actions/workflows/validate.yml)
[![Tests](https://github.com/FLab-Projects/Local-weather-station/actions/workflows/tests.yml/badge.svg)](https://github.com/FLab-Projects/Local-weather-station/actions/workflows/tests.yml)

[![License: BSD-3-Clause](https://img.shields.io/badge/license-BSD--3--Clause-blue.svg)](LICENSE.md)

**English** · [Русский](README.ru.md)

A Home Assistant weather integration that builds a 7-day forecast **entirely locally**, from nothing but your own weather station. No cloud, no API keys, no internet.

The forecast is approximate, but it is *yours*: it learns the microclimate of your exact spot and corrects itself from its own mistakes every hour. It ships with an animated weather card with drifting clouds, rain, snow, fog and lightning.

![Local Weather Card](docs/card-preview-en.jpg)

## How it works

The forecast is built from several layers, each responsible for its own time range:

| Range | Method | What it gives |
|---|---|---|
| 0–12 h | **Zambretti barometer** (Negretti & Zambra, 1915) and pressure-tendency extrapolation | Rain and weather changes from falling or rising pressure |
| 0–72 h | **Analog ensemble**: the station's history is searched for moments that looked like now (pressure, its 3 h and 12 h change, humidity, temperature, season, time of day), and the integration looks at what happened next | Temperature, humidity, pressure, chance of precipitation |
| 0–7 days | **Decaying anomaly over your own climatology**: how much warmer or colder than normal it is now, and how that difference fades towards the norm for that date and hour | Day/night cycle and the background for later days |
| always | **Self-correction**: every hour the station checks its old forecasts against reality and removes the systematic error for each lead time | Removes the bias of a specific installation (sunny balcony, urban heat island) |

History comes from Home Assistant's **long-term statistics** (recorder), so no extra database is needed.

### Honest expectations

- **First 6–12 hours**: a genuinely useful forecast, especially for rain and changes in the weather.
- **1–3 days**: a guide. Quality grows with history; the analog method really shines after a year of data.
- **4–7 days**: essentially the climatological norm, adjusted for the current anomaly. A single station cannot see the air masses arriving next week. That is a limit of physics, not of the code.

The integration tells you how far to trust it: there are sensors for forecast confidence and for the actual 24-hour error.

## Requirements

- Home Assistant **2025.2** or newer with `recorder` enabled (it is by default).
- Temperature, humidity and pressure sensors **with `state_class: measurement`**, otherwise Home Assistant keeps no long-term statistics for them. ESPHome sets it for `bme280`, `sht3x` and similar platforms. If it is missing, the integration raises a notice in *Settings → Repairs* explaining how to fix it.
- Everything else is optional: daily mean temperature, PM1.0 / PM2.5 / PM10, wind speed and direction, a rain gauge.

Any sensors work: ESPHome, Zigbee, MQTT, template sensors, other integrations. Units are converted automatically (°F, inHg, mmHg, Pa, inches of rain, mph…).

## Installation

**HACS (recommended):** HACS → ⋮ → *Custom repositories* → add `https://github.com/FLab-Projects/Local-weather-station` as *Integration* → install **Local Weather Station** → restart Home Assistant.

**Manual:** copy `custom_components/local_weather_station` into your `config/custom_components/` and restart Home Assistant.

Then go to *Settings → Devices & services → Add integration → Local Weather Station*.

## Setup

1. **Name** your station. Leave *Show only sensors with a matching device class* on, unless your sensors have no device class (common for MQTT or template sensors) and don't show up in the lists.
2. **Sensors.** Pick temperature, humidity and pressure, plus anything optional you have.
3. **Settings:**
   - *Altitude*: used to reduce pressure to sea level, which the barometric forecast relies on. Defaults to the elevation in your HA settings.
   - *Pressure already reduced to sea level*: off for raw sensors like BME280/BMP280; they report station pressure.
   - *History depth*: 3 years by default. More history means better climatology and analogs.

You can add several stations. To change sensors or settings later, open *Configure* on the integration. It shows a menu with *Change sensors*, *Change sensors (show all sensors)* and *Settings*.

## Entities

**Weather**
- `weather.<station>`: current conditions, plus an hourly forecast (168 h) and a daily forecast (7 days). Works with every weather card.

**Sensors**
- Dew point, feels like, absolute humidity
- Sea-level pressure, 3-hour pressure change, pressure trend
- Barometric forecast (Zambretti), translated text; the dial letter is in the attributes
- Chance of precipitation (12 h), forecast confidence (24 h)
- With PM sensors: European air quality level, US AQI, PM2.5 forecast for 24 h (hourly values up to 48 h in the `forecast` attribute)

**Diagnostics**
- Model status (`no_statistics` → `learning` → `ready`), history depth
- Actual mean 24-hour forecast error for temperature, humidity and pressure

**Configuration**
- Altitude and history depth (numbers)
- Self-correction (switch)
- Rebuild model and reset learning (buttons)

## Local Weather Card

The card is bundled with the integration and **loads automatically**, so you don't need to add a dashboard resource. Open a dashboard → *Add card* → search for **Local Weather Card**. It has a visual editor.

Raindrops burst against the top edges of the glass panels, and snow slowly piles up on them in soft caps that melt away once the snow stops.

It works with **any** `weather` entity. With this integration you also get the barometer, pressure-trend, air-quality and confidence tiles.

```yaml
type: custom:local-weather-card
entity: weather.local_weather_station
name: Home             # optional, defaults to the entity name
hourly_count: 12       # 0 hides the hourly strip
daily_count: 7         # 0 hides the daily list
animated: true         # living sky
show_details: true     # detail tiles
```

**Performance.** Everything is drawn on the device showing the dashboard. Your Home Assistant server (even a HA Green) only serves the file once and pushes normal state updates. Clouds, fog and the sun glow are GPU-composited CSS. Rain, snow and stars use a canvas capped at 30 fps and a 1.5× pixel ratio. The animation pauses when the card scrolls out of view or the tab is hidden, honours the system *Reduce motion* setting, and can be switched off with `animated: false` for weak wall tablets.

## What improves the forecast most

1. **A rain gauge.** Without one, rain is estimated indirectly from humidity and pressure. With one, the station learns from real rain. Both intensity (mm/h, in/h) and accumulating totals work.
2. **A wind vane.** Wind direction noticeably sharpens the Zambretti forecast.
3. **A radiation shield.** A louvred sun shield for the temperature sensor.
4. **Time.** After a month the model switches to `ready`; after a year it works at full strength.

## Development

The forecast engine lives in `custom_components/local_weather_station/engine/` and does not depend on Home Assistant: it is pure Python with no external libraries. The card is a single dependency-free JavaScript file in `frontend/`.

```bash
pip install -r requirements_test.txt
pytest
```

Translations live in `custom_components/local_weather_station/translations/` (English and Russian). Pull requests with new languages are welcome.

## License

[BSD 3-Clause](LICENSE.md). You may use, modify and share Local Weather Station freely, including in other projects, as long as you keep the copyright notice and the license text. You may not use the author's name to promote derived products without permission. The software is provided as is, without warranty.

---

With ❤️ by f1x6r
