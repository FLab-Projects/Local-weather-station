# Changelog

## 0.6.4

- **Fixed**: the details sheet on phones could be scrolled sideways. The
  value bubble above the chart stuck out past the right edge when you
  slid to the end of the day; on narrow phones a long air-quality level
  (Russian «Удовлетворительное») and the forecast-quality table were also
  too wide. The bubble now stays inside the chart, long words and table
  headers wrap, and the sheet is locked to the width of the screen.
- **Fixed**: a few phone styles of the sheet were overridden by the desktop
  ones — the metric chips stuck out by 4 px and the larger close button
  never applied.
- On narrow phones the day picker shows today's weekday, highlighted,
  instead of a "Today" that collided with the next day; and opening the
  sheet no longer draws a focus ring around the close button.

## 0.6.3

- **The details sheet on phones** no longer slides under the status bar,
  where the close button couldn't be reached. It now stops just below the
  status bar (the phone's safe area), keeps the same height for every
  metric — the header with **×** stays put, only the content scrolls — and
  closes with **×** or by pulling it down: by the header at any time, by
  the content when it is scrolled to the top. Sideways swipes on the days,
  the metric chips and the chart don't close it. On a computer the sheet
  also keeps one size for every metric.

## 0.6.2

- **Clouds follow the chance of precipitation** for the next hours, in the
  card, the Weather app and the badge: rain on the way brings more and
  greyer clouds, a dry outlook thins them out. Clouds already in the sky
  keep drifting when their number changes — new ones fade in, extra ones
  fade out.
- **Real little clouds in the badge** instead of blurry patches, peeking in
  along its top and bottom edges so the text stays readable.
- **Fixed**: the details sheet in the Weather app flickered, as if it kept
  opening and closing. Home Assistant updates the app on every state change
  in the house, and the sheet was rebuilt — opening animation included —
  each time. Now it only refreshes its contents when the weather data it
  shows changes, and keeps your scroll position and the value under your
  finger.

## 0.6.1

- **Fixed**: the Weather app opened as an empty page. Current Home Assistant
  places custom panels in a container without a height, and the app took
  "100 % of nothing". It now sizes itself to the screen (minus the safe
  areas on phones). If the app ever fails to start, it says why instead of
  showing a blank page.
- **The hourly strip's scrollbar** no longer sits there all the time: a thin
  bar appears while you scroll (or move the mouse over the strip, so it can
  be dragged) and fades out after a second of inactivity. The strip also
  keeps its position when the card refreshes instead of jumping back to
  "Now".

## 0.6.0

- **The Weather app** in the sidebar: the whole forecast on a full-page
  living sky — two columns on a wide screen, one on a phone, and a station
  switcher if you have several. Tap the temperature, any hour, any day or
  any tile for details, in the spirit of a phone's weather app: a chart for
  any of the next 7 days (the hours already measured and the forecast,
  scrub with a finger or the mouse), a summary in plain words, how the day
  compares with your station's own normal, what each value means — for
  temperature, precipitation, feels like, humidity, dew point, pressure and
  the barometer, air quality and wind. *Forecast quality* shows the model
  and the real mean error of old forecasts after 1 h, 6 h, 1, 3 and 7 days.
  Closes with Esc, works for non-admin users, follows the language and
  units of Home Assistant. You can hide it from the sidebar like any
  other panel.
- **Larger, steadier type** in the card and the badge: Home Assistant's
  own font and type scale (`--ha-font-*`), no thin weights, and bigger text
  everywhere — your theme's font settings now apply to the card too.
- **Fixed**: the warning about the deprecated constant
  `CONCENTRATION_MICROGRAMS_PER_CUBIC_METER` (to be removed in Home
  Assistant 2027.8) — PM sensors use `UnitOfDensity` now, with a fallback
  for older versions.
- Card options for embedding: `layout: panel` and `details: true` (see the
  advanced guide).

## 0.5.0

- **Interactions** for the card and the badge — the same section as in Home
  Assistant's own card editors: tap, hold and double-tap actions (open the
  weather details, go to another view, open a link, run an action or a
  script, Assist). For example, a badge at the top of every view can open a
  page with the big card. Swipes never count as taps, so the hourly strip
  still scrolls; Enter and Space work from the keyboard. By default the
  badge opens the weather details and the card does nothing, as before.

## 0.4.0

- **Weather badge** `custom:local-weather-badge` for the badge row at the
  top of a dashboard: a tiny living sky (sun glow, clouds, rain, snow, fog,
  lightning, stars) with the weather icon, the temperature and one detail —
  today's high and low, chance of rain, condition or "feels like". A tap
  opens the weather entity; visual editor, light and dark themes, pauses
  when out of view and under *Reduce motion*.
- **One restart, suggested**: after the first setup, a fixable notice in
  *Repairs* restarts Home Assistant in one click so open dashboards load the
  card and badge; the success message of the setup says so too. It only
  appears when the integration was set up while Home Assistant was running.
- **Icon** in the same proportions as our other integrations: a transparent
  border around the tile and a lighter picture.

## 0.3.0

- **The sky touches the card**: about a third of the raindrops fly "closer"
  and burst against the top edges of the glass panels with a few droplets
  and a small ring; snowflakes settle on them in soft, lumpy caps that slide
  off the rounded corners, grow over a few minutes and melt when the snow
  stops. A card opened mid-snowfall already has some snow on it, and with
  animation off the caps are drawn still.
- **Fixed**: a raindrop reaching the bottom of the card could draw a long
  streak across it for one frame.
- **A brand icon** in `brand/` — shown by Home Assistant 2026.3+ and HACS,
  no separate brands repository needed.
- **BSD 3-Clause** license.
- **Documentation** in the style of our other projects: README with quick
  start and troubleshooting, an advanced guide with every constant of the
  engine, contributing guide, issue templates, animated previews — in
  English and Russian.
- **Releases** are built by a workflow that stamps the version and attaches
  `local_weather_station.zip`; the card's cache key follows the manifest
  version, so browsers pick up a new card after an update.
- Code checked with ruff.

## 0.2.0

- **Any sensors**: a setup step to show all sensors (for MQTT and template
  sensors without a device class), checks for numbers, units and
  duplicates, and an options menu to change sensors or settings later.
- **Any units**: °F, inHg, mmHg, inches of rain, compass-point wind
  directions; error and pressure-change sensors follow your unit system.
- **Repairs**: a clear notice when a sensor keeps no long-term statistics.
- Sensors of removed sources (e.g. PM) disappear by themselves.
- **The weather card** `custom:local-weather-card` — a living sky with
  drifting clouds, rain, snow, fog, lightning and stars; hourly and daily
  forecasts and detail tiles; loads by itself, works with any weather
  entity, with a visual editor.
- English README, Russian README, CI (hassfest, HACS, tests).

## 0.1.0

- First version: a fully local 7-day forecast from a single weather station
  — the Zambretti barometer, an analog ensemble over the station's history,
  decaying anomalies over its own climatology, and hourly self-correction.
- Weather entity with hourly and daily forecasts; derived sensors (dew
  point, feels like, absolute humidity, sea-level pressure, pressure trend,
  chance of rain, forecast confidence); air quality from PM sensors;
  diagnostics and configuration entities.
