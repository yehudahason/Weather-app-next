# Weather Now

A responsive weather dashboard built with Next.js, React, and TypeScript. Search for a city anywhere in the world to see current weather conditions, daily forecasts, and hourly weather data. All weather data is provided by the [Visual Crossing Weather API](https://www.visualcrossing.com/).

This project is a solution to the [Frontend Mentor Weather app challenge](https://www.frontendmentor.io/challenges/weather-app-K1FhddVm49).

![Weather Now dashboard screenshot](./screenshot.png)

## Links

- [Live demo](https://weather-app-yehudahason.vercel.app/)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/weather-app-K1FhddVm49)
- [Source code](https://github.com/yehudahason/Weather-app-next)

## Features

- City search with autocomplete suggestions from a local city dataset.
- Current temperature, weather conditions, feels-like temperature, humidity, wind speed, and precipitation.
- Seven-day forecast with daily high and low temperatures.
- Hourly forecasts with a selectable day.
- Independent temperature (°C/°F), wind speed (km/h/mph), and precipitation (mm/in) settings.
- Metric/Imperial switch to change all measurement units at once.
- Loading, no-results, and API error states with retry functionality.
- Responsive layout, keyboard navigation, screen-reader support, and locally hosted fonts.

## Tech stack

- [Next.js 16](https://nextjs.org/) — App Router and server-side API routes
- [React 19](https://react.dev/) — interactive UI
- [TypeScript](https://www.typescriptlang.org/) — type-safe application code
- CSS — responsive layouts and component styling
- [Visual Crossing Weather API](https://www.visualcrossing.com/) — weather data
- [Jest](https://jestjs.io/), [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/), and [axe-core](https://github.com/dequelabs/axe-core) — automated tests and accessibility checks

## Getting started

### Prerequisites

- Node.js 22 or later recommended
- npm
- A [Visual Crossing](https://www.visualcrossing.com/) API key for live weather forecasts

### Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/yehudahason/Weather-app-next.git
cd Weather-app-next
npm ci
```

For a fresh installation, copy the environment template:

```bash
cp .env.example .env
```

Set your Visual Crossing API key in `.env`:

```dotenv
API_KEY=your_visual_crossing_api_key
```

Keep the key server-side and never commit your `.env` file.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

## API routes

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/cities?q=Berlin` | Returns matching cities from the local dataset |
| GET | `/api/weather?lat=52.52&lon=13.405` | Retrieves forecast data from Visual Crossing |

The weather request runs on the server to keep the API key out of the client-side bundle. Upstream forecast requests use a one-hour revalidation interval.

## Architecture

```text
app/
├── api/                 # Next.js API routes for cities and weather
├── components/
│   ├── Home.tsx         # Dashboard composition and unit state
│   ├── search/          # City search and suggestion UI
│   └── forecast/        # Current, daily, hourly, detail, and error views
├── hooks/
│   ├── useWeatherSearch.ts   # Search/request state, cancellation, retry, focus
│   └── useForecastView.ts    # Memoized forecast transformations
├── services/            # Browser requests to the internal API
├── styles/              # Global CSS split by responsibility
├── types/               # Shared city, forecast, and unit types
└── utils/               # Pure forecast, city, time, icon, and unit helpers
```

The dashboard coordinates state through its hooks and renders dedicated forecast and search components. The CSS entry point, `app/globals.css`, imports each stylesheet in the original cascade order. API routes keep the upstream weather provider separate from the browser client.

## Accessibility

- Skip link and semantic page landmarks for efficient navigation.
- Keyboard-accessible city suggestions: Up/Down to navigate, Enter to select or submit, and Escape to dismiss.
- Native radio groups for individual unit preferences, with Tab and arrow-key navigation.
- Native hourly day selector and keyboard-focusable scrolling region.
- Visible keyboard focus, forced-colors support, and reduced-motion styles.
- Live announcements for search results and weather loading, descriptive error messages, and focus restoration.
- Screen-reader descriptions for weather conditions, high/low temperatures, and full measurement units.

## Testing

Run the full test suite:

```bash
npm test -- --runInBand
```

Run the dedicated unit settings and measurement conversion tests:

```bash
npm test -- --runInBand units.test.tsx unit-conversions.test.ts
```

Run the other development checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

The automated suite covers:

| Test file | Coverage |
| --- | --- |
| `index.test.tsx` | Time-zone and local-hour calculations |
| `accessibility.test.tsx` | Search, forecast rendering, loading/error states, keyboard interactions, and axe-core audits |
| `accessibility-styles.test.ts` | CSS contrast, focus indicators, and unit-row clickability |
| `units.test.tsx` | Independent settings, all eight unit combinations, bulk switching, and focus management |
| `unit-conversions.test.ts` | Temperature, wind speed, and precipitation conversions |
| `forecast.test.ts` | Forecast transformations, local time, mixed units, and unavailable data |

The API responses are mocked in the interaction tests, so no live API key is needed to run the suite. Automated accessibility checks complement, but do not replace, manual browser and screen-reader testing.

## Author

Coded by [Yehuda Hason](https://github.com/yehudahason).

- [GitHub](https://github.com/yehudahason)
- [Frontend Mentor](https://www.frontendmentor.io/profile/yehudahason)
