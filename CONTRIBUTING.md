# Contributing

> 📖 [Русская версия](CONTRIBUTING.ru.md)

Thanks for helping! You do not need to write code to make a difference:

| You can… | How |
|---|---|
| **Share how well it forecasts** | Open an issue with your station, how long it has run and the *error* sensors — real numbers from real stations help tune the engine |
| **Report a problem** | [Bug report](https://github.com/FLab-Projects/Local-weather-station/issues/new?template=bug_report.yml) with diagnostics |
| **Suggest an idea** | [Feature request](https://github.com/FLab-Projects/Local-weather-station/issues/new?template=feature_request.yml) |
| **Translate** | [Translations](#translations) — three files |
| **Fix or build something** | [Development](#development) |

- [Translations](#translations)
- [Development](#development)
- [Architecture](#architecture)
- [Releasing](#releasing)

## Translations

1. Copy `custom_components/local_weather_station/translations/en.json` to
   `<language>.json` (e.g. `de.json`) and translate the values. Keep
   `{placeholders}` and Markdown as they are.
2. The weather card: add a block for your language to `I18N`,
   `CONDITION_FALLBACK` and `ZAMBRETTI` in
   `custom_components/local_weather_station/frontend/local-weather-card.js`
   and pick it in the `_t` / `_lang` getters (missing languages fall back to
   English). The Weather app: add a block to `T` in `local-weather-panel.js`
   and extend its `_lang` getter.
3. Add a `README.<language>.md` if you like — link it from the language line
   at the top of the README.

## Development

```bash
python3.13 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
ruff check . && ruff format --check . && pytest
```

- Tests run against a **real Home Assistant** with the recorder, imported
  long-term statistics and simulated sensors — no station needed. They cover
  setup and options, the forecast, unit conversion, repairs, self-learning
  over simulated hours and serving the card.
- The forecast engine (`engine/`) has no Home Assistant imports: you can
  experiment with it in a plain Python shell or notebook — build a
  `History` from your own exported statistics and call `Forecaster.run`.
- The card is one plain JavaScript file — no build step. Edit it, reload the
  browser; `node --check` catches syntax errors.
- To try changes in a real Home Assistant, copy
  `custom_components/local_weather_station` into its
  `config/custom_components/` and restart.
- CI runs ruff, the tests, a syntax check of the card, hassfest and the
  HACS validation on every push.

## Architecture

```
custom_components/local_weather_station/
├── engine/             the forecast: pure Python, no HA imports
│   ├── meteo.py        dew point, sea-level pressure, feels like, trends
│   ├── zambretti.py    the Zambretti barometer
│   ├── aqi.py          European and US air quality indices
│   ├── history.py      hourly history, climatology, analog search
│   ├── forecaster.py   combines the layers into hourly and daily forecasts
│   └── learner.py      self-verification and bias correction
├── coordinator.py      reads sensors, rebuilds the model, schedules forecasts
├── config_flow.py      setup and options (sensors, settings)
├── weather.py          the weather entity
├── sensor.py, number.py, switch.py, button.py
├── diagnostics.py      the diagnostics download
├── websocket.py        the app's commands: stations, details
├── frontend.py         serves frontend/, loads the card, registers the sidebar app
├── frontend/
│   ├── local-weather-card.js    the weather card and badge
│   └── local-weather-panel.js   the Weather app with its details sheet
├── brand/              icons shown by Home Assistant 2026.3+
└── translations/       en, ru
```

How data flows: the **coordinator** reads the station's current values,
keeps the pressure tendency and, every 6 hours, builds a `History` from
long-term statistics in a worker thread. Every 15 minutes it runs the
`Forecaster` (also in a worker thread) with the learned biases, records the
forecast for later verification and hands a `LWSData` snapshot to the
entities. The **card** subscribes to the weather entity's forecasts over the
websocket like any weather card. The **app** embeds the card and asks the
integration for the last 48 hours, the normals and the learning table with
`local_weather_station/details`.

## Releasing

1. Update [CHANGELOG.md](CHANGELOG.md).
2. Publish a GitHub release (not just a tag) named `vX.Y.Z` — the
   [release workflow](.github/workflows/release.yml) stamps the version into
   the manifest, builds `local_weather_station.zip` and attaches it
   (`zip_release: true`, `filename` in [hacs.json](hacs.json)). Leave
   *pre-release* unticked so HACS offers it.
