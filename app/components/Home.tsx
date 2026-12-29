"use client";

import { useState } from "react";
import type { UnitPreferences } from "../types/types";
import { useWeatherSearch } from "../hooks/useWeatherSearch";
import { useForecastView } from "../hooks/useForecastView";
import Units from "./Units";
import CitySearch from "./search/CitySearch";
import ForecastGrid from "./forecast/ForecastGrid";
import WeatherError from "./forecast/WeatherError";

export default function Home() {
  const [units, setUnits] = useState<UnitPreferences>({
    temperature: "metric",
    wind: "metric",
    precipitation: "metric",
  });
  const { search, weather } = useWeatherSearch();
  const {
    forecast,
    location,
    date,
    firstDay,
    selectedDay,
    setSelectedDay,
    loadingForecast,
    apiError,
    showForecast,
    errorHeadingRef,
    retryForecast,
  } = weather;
  const view = useForecastView(forecast, firstDay, selectedDay, units);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="header">
        <div className="header-container">
          <img className="logo" src="/assets/images/logo.svg" alt="Weather Now" />
          <Units units={units} setUnits={setUnits} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className={apiError ? "error" : "main"}>
        <div className="sr-only" role="status" aria-atomic="true">
          {apiError ? "" : search.searchMessage}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {!apiError && (loadingForecast
            ? "Loading weather forecast…"
            : showForecast
              ? `Weather forecast for ${location} is ready.`
              : "")}
        </div>
        {apiError ? (
          <WeatherError headingRef={errorHeadingRef} onRetry={retryForecast} />
        ) : (
          <>
            <CitySearch search={search} />
            {showForecast && (
              <ForecastGrid
                forecast={forecast}
                view={view}
                units={units}
                location={location}
                date={date}
                selectedDay={selectedDay}
                setSelectedDay={setSelectedDay}
                loadingForecast={loadingForecast}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}
