"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Units from "./Units";
import { getCountryName, searchCities } from "../utils/getWeather";
import { calcTodayOrBefore } from "../utils/getNowHour";
import {
  weekForecast,
  hoursForecast,
  getLiteralDays,
  toCelsius,
  toKmh,
  toMm,
  getDate,
  normalize,
} from "../utils/utilsFunc";
import { getIcon } from "../utils/weatherIcons";
import {
  City,
  UnitSystem,
  UnitPreferences,
  TodayForecast,
  week,
  ForecastResponse,
} from "../types/types";
import { bricolage } from "../fonts";
function convertTemperature(value: number | string | null | undefined, system: UnitSystem) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "";
  return system === "metric" ? toCelsius(value) : Math.round(value);
}

const Home = () => {
  const [units, setUnits] = useState<UnitPreferences>({
    temperature: "metric",
    wind: "metric",
    precipitation: "metric",
  });
  const {
    temperature: temperatureSystem,
    wind: windSystem,
    precipitation: precipitationSystem,
  } = units;
  const [selectedDay, setSelectedDay] = useState("");
  const [firstDay, setFirstDay] = useState("");
  const [citySelectedIndex, setCitySelectedIndex] = useState<number>(-1);

  const searchWrapperRef = useRef<HTMLDivElement>(null);
  const errorHeadingRef = useRef<HTMLHeadingElement>(null);
  const retryingRef = useRef(false);
  const lastRequestRef = useRef<[string, number | null, number | null] | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState<string>("");
  const [location, setLocation] = useState<string>("Berlin, Germany");
  const [date, setDate] = useState<string>("");
  const [cities, setCities] = useState<City[]>([]);
  const [forecast, setForecast] = useState<ForecastResponse>({ tzoffset: 0 });
  const [loadingForecast, setLoadingForecast] = useState<boolean>(false);
  const [apiError, setApiError] = useState<boolean>(false);
  const [showForecast, setShowForecast] = useState<boolean>(false);
  const [searchStatus, setSearchStatus] = useState<"idle" | "loading" | "results" | "empty" | "error">("idle");
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const weatherRequestRef = useRef(0);
  const hourWeekD = useMemo(
    () => getLiteralDays(week.indexOf(firstDay)),
    [firstDay],
  );

  const dismissSuggestions = useCallback(() => {
    ++requestIdRef.current;
    abortRef.current?.abort();
    setCitySelectedIndex(-1);
    setSearchStatus((status) =>
      status === "loading" || status === "results" ? "idle" : status,
    );
  }, []);

  const handleSearch = async (value: string) => {
    setQuery(value);
    dismissSuggestions();
    setCities([]);
    // A previous forecast must not overwrite a new search or its announcements.
    ++weatherRequestRef.current;
    setLoadingForecast(false);
    setShowForecast(false);
    if (!value.trim()) {
      setSearchStatus("idle");
      return;
    }

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setSearchStatus("loading");

    try {
      const results = await searchCities(value, controller.signal);
      if (!results || requestId !== requestIdRef.current) return;
      setCities(results);
      setSearchStatus(results.length ? "results" : "empty");
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      console.error("Failed to search cities:", error);
      setSearchStatus("error");
    }
  };

  const fetchWeatherData = async (
    city: string,
    lon: number | null = null,
    lat: number | null = null,
  ) => {
    if (!city.trim()) return;
    dismissSuggestions();
    setCities([]);
    setSearchStatus("idle");
    setApiError(false);
    setLoadingForecast(true);
    setShowForecast(false);
    lastRequestRef.current = [city, lon, lat];
    const requestId = ++weatherRequestRef.current;

    try {
      let resolvedLon = lon;
      let resolvedLat = lat;

      if (resolvedLon == null || resolvedLat == null) {
        const results = await searchCities(city);
        if (requestId !== weatherRequestRef.current) return;
        const exactCity = results?.find(
          (item: City) => normalize(item.name) === normalize(city),
        );
        if (!exactCity) {
          setSearchStatus("empty");
          setLoadingForecast(false);
          return;
        }

        resolvedLon = exactCity.lon;
        resolvedLat = exactCity.lat;
        setLocation(`${exactCity.name}, ${getCountryName(exactCity.country)}`);
        lastRequestRef.current = [city, resolvedLon, resolvedLat];
      }

      setForecast({ tzoffset: 0 });
      setShowForecast(true);
      const response = await fetch(
        `/api/weather?lat=${resolvedLat}&lon=${resolvedLon}`,
      );
      if (requestId !== weatherRequestRef.current) return;
      if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);
      const data: ForecastResponse = await response.json();
      if (requestId !== weatherRequestRef.current) return;

      const { localHour, dayOffset } = calcTodayOrBefore(+data.tzoffset);
      const days = data.days?.slice(dayOffset + 1);
      if (!days?.length) throw new Error("No forecast data available");

      const dayName = new Date(days[0].datetime).toLocaleDateString(
        "en-US",
        { weekday: "long", timeZone: "UTC" },
      );
      setFirstDay(dayName);
      setSelectedDay(dayName);
      setDate(`${getDate(days[0].datetime)}  ${localHour}:00`);
      setForecast({ ...data, days });
      setQuery(city);
      setLoadingForecast(false);
    } catch (error) {
      if (requestId !== weatherRequestRef.current) return;
      console.error("Failed to fetch weather data:", error);
      setLoadingForecast(false);
      setApiError(true);
    }
  };

  const chooseCity = (city: City) => {
    setQuery(city.name);
    setLocation(`${city.name}, ${getCountryName(city.country)}`);
    void fetchWeatherData(city.name, city.lon, city.lat);
    inputRef.current?.focus();
  };

  const weekD = useMemo(() => {
    let icons: string[] = Array(7).fill("blank");
    let minTemps: (number | "")[] = Array(7).fill("");
    let maxTemps: (number | "")[] = Array(7).fill("");

    if (!forecast.days) {
      return weekForecast(icons, minTemps, maxTemps, 0);
    }

    icons = [];
    minTemps = [];
    maxTemps = [];

    const resDays = forecast.days.slice(0, 7);

    resDays.forEach((day) => {
      icons.push(day.conditions);

      maxTemps.push(convertTemperature(day.tempmax, temperatureSystem));
      minTemps.push(convertTemperature(day.tempmin, temperatureSystem));
    });

    return weekForecast(icons, minTemps, maxTemps, week.indexOf(firstDay));
  }, [forecast.days, temperatureSystem, firstDay]);

  const today: TodayForecast = useMemo(() => {
    const defaultToday: TodayForecast = {
      temp: "",
      feelslike: "",
      wind: "",
      humidity: "",
      precip: "",
      icon: "blank",
    };

    if (!forecast.currentConditions || !forecast.days?.length) {
      return defaultToday;
    }
    const current = forecast.days[0];
    const { windspeed, humidity, precip, conditions, hours } = current;

    const { localHour } = calcTodayOrBefore(+forecast.tzoffset);

    const temp = hours[localHour]?.temp;
    const feelslike = hours[localHour]?.feelslike;

    return {
      temp: convertTemperature(temp, temperatureSystem),
      feelslike: convertTemperature(feelslike, temperatureSystem),
      wind:
        windspeed === null || windspeed === ""
          ? "-"
          : windSystem === "metric"
            ? +toKmh(Number(windspeed))
            : +Number(windspeed).toFixed(0),
      humidity:
        humidity === null || humidity === ""
          ? "-"
          : +Number(humidity).toFixed(0),
      precip:
        precip === null || precip === ""
          ? "-"
          : precipitationSystem === "metric"
            ? +toMm(Number(precip))
            : +Number(precip).toFixed(3),
      icon: conditions ? getIcon(conditions) : "blank",
    };
  }, [forecast.currentConditions, forecast.days, forecast.tzoffset, temperatureSystem, windSystem, precipitationSystem]);

  const selectedForecast = forecast.days?.slice(0, 7).find(
    (day) => new Date(day.datetime).toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC",
    }) === selectedDay,
  );

  const hourForecast = useMemo(() => {
    let hicons: string[] = Array(24).fill("blank");
    let htemps: (number | string)[] = Array(24).fill("");

    if (!forecast.days) {
      return hoursForecast(hicons, htemps);
    }

    hicons = [];
    htemps = [];

    if (!selectedForecast) return [];

    selectedForecast.hours.forEach((hour) => {
      hicons.push(hour.conditions);

      htemps.push(convertTemperature(hour.temp, temperatureSystem));
    });

    return hoursForecast(hicons, htemps);
  }, [forecast.days, selectedForecast, temperatureSystem]);

  useEffect(() => {
    const handleOutside = (event: PointerEvent) => {
      if (!searchWrapperRef.current?.contains(event.target as Node)) {
        dismissSuggestions();
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [dismissSuggestions]);

  useEffect(() => {
    return () => {
      // These refs are request counters, not DOM refs. Invalidate the latest requests.
      requestIdRef.current += 1;
      weatherRequestRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (apiError) errorHeadingRef.current?.focus();
    else if (retryingRef.current) {
      retryingRef.current = false;
      inputRef.current?.focus();
    }
  }, [apiError]);

  const popupOpen = searchStatus === "results" && cities.length > 0;
  useEffect(() => {
    if (popupOpen && citySelectedIndex >= 0) {
      document.getElementById(`city-${citySelectedIndex}`)?.scrollIntoView?.({
        block: "nearest",
      });
    }
  }, [popupOpen, citySelectedIndex]);

  const searchMessage = {
    idle: "",
    loading: "Search in progress…",
    results: `${cities.length} ${cities.length === 1 ? "place" : "places"} found. Use the up and down arrow keys to choose a place.`,
    empty: "No search results found.",
    error: "City search failed. Please try again.",
  }[searchStatus];
  const degreeUnit = temperatureSystem === "metric" ? "Celsius" : "Fahrenheit";

  const measurement = (
    value: number | string | null,
    visualUnit: string,
    spokenUnit: string,
    label = "",
  ) => {
    const available = typeof value === "number" && Number.isFinite(value);
    return (
      <>
        <span aria-hidden="true">{available ? `${value}${visualUnit}` : "—"}</span>
        <span className="sr-only">
          {label ? `${label}: ` : ""}
          {available ? `${value} ${spokenUnit}` : "Not available"}
        </span>
      </>
    );
  };

  const temperature = (value: number | string | null, label = "") =>
    measurement(value, "°", `degrees ${degreeUnit}`, label);

  const details = [
    { title: "Feels Like", value: temperature(today.feelslike) },
    { title: "Humidity", value: measurement(today.humidity, " %", "percent") },
    {
      title: "Wind",
      value: measurement(today.wind,
        windSystem === "metric" ? " km/h" : " mph",
        windSystem === "metric" ? "kilometers per hour" : "miles per hour",
      ),
    },
    {
      title: "Precipitation",
      value: measurement(today.precip,
        precipitationSystem === "metric" ? " mm" : " in",
        precipitationSystem === "metric" ? "millimeters" : "inches",
      ),
    },
  ];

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
          {apiError ? "" : searchMessage}
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {!apiError && (loadingForecast
            ? "Loading weather forecast…"
            : showForecast
              ? `Weather forecast for ${location} is ready.`
              : "")}
        </div>
        {apiError ? (
          <>
            <h1 ref={errorHeadingRef} tabIndex={-1} aria-describedby="weather-error">Something went wrong.</h1>
            <p id="weather-error">We could not connect to the server. Please try again in a few moments.</p>
            <button
              onClick={() => {
                retryingRef.current = true;
                if (lastRequestRef.current) void fetchWeatherData(...lastRequestRef.current);
              }}
              type="button"
            >
              <img src="/assets/images/icon-retry.svg" alt="" />
              Retry
            </button>
          </>
        ) : (
          <>
            <section className="search-section" aria-labelledby="weather-title">
              <h1 id="weather-title" className={`main-title ${bricolage.className}`}>
                How’s the sky looking today?
              </h1>
              <form
                className="search-box"
                role="search"
                aria-label="Find local weather"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (popupOpen && citySelectedIndex >= 0) {
                    chooseCity(cities[citySelectedIndex]);
                  } else {
                    void fetchWeatherData(query.trim());
                  }
                }}
              >
                <div
                  className="input-wrapper"
                  ref={searchWrapperRef}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) dismissSuggestions();
                  }}
                >
                  <label htmlFor="city-search" className="sr-only">Search for a place</label>
                  <input
                    id="city-search"
                    placeholder="Search for a place.."
                    ref={inputRef}
                    type="text"
                    className="search-input"
                    value={query}
                    onChange={(event) => void handleSearch(event.target.value)}
                    autoComplete="off"
                    required
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={popupOpen}
                    aria-controls={popupOpen ? "city-listbox" : undefined}
                    aria-activedescendant={
                      popupOpen && citySelectedIndex >= 0 ? `city-${citySelectedIndex}` : undefined
                    }
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing) return;
                      if (event.key === "Escape" && (popupOpen || searchStatus === "loading")) {
                        event.preventDefault();
                        dismissSuggestions();
                        return;
                      }
                      if (!popupOpen) {
                        if (searchStatus === "idle" && cities.length &&
                            (event.key === "ArrowDown" || event.key === "ArrowUp")) {
                          event.preventDefault();
                          setSearchStatus("results");
                          setCitySelectedIndex(event.key === "ArrowDown" ? 0 : cities.length - 1);
                        }
                        return;
                      }
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setCitySelectedIndex((previous) => (previous + 1) % cities.length);
                      } else if (event.key === "ArrowUp") {
                        event.preventDefault();
                        setCitySelectedIndex((previous) => previous <= 0 ? cities.length - 1 : previous - 1);
                      }
                    }}
                  />
                  <img src="/assets/images/icon-search.svg" alt="" className="searchIcon" />
                  {searchStatus === "loading" && (
                    <div className="dropdown-city loading" aria-hidden="true">
                      <img src="/assets/images/icon-loading.svg" alt="" />
                      Search in progress…
                    </div>
                  )}
                  {(searchStatus === "empty" || searchStatus === "error") && (
                    <div className="notFound" aria-hidden="true"><p>{searchMessage}</p></div>
                  )}
                  {popupOpen && (
                    <div className="dropdown-city" role="listbox" id="city-listbox" aria-label="Suggested places" tabIndex={-1}>
                      {cities.map((city, index) => (
                        <div
                          id={`city-${index}`}
                          role="option"
                          aria-selected={citySelectedIndex === index}
                          key={`${city.lat}-${city.lon}-${index}`}
                          className={`dropdown-item-city ${citySelectedIndex === index ? "active" : ""}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => chooseCity(city)}
                        >
                          {city.name}{city.state ? ` - ${city.state}` : ""}, {getCountryName(city.country)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button className="search-button" type="submit">Search</button>
              </form>
            </section>
            {showForecast && (
              <div className="content-grid" aria-hidden={loadingForecast || undefined} inert={loadingForecast}>
                <div className="left-column">
                  <section className="current-weather" aria-label="Current weather">
                    <div className={`weather-main ${loadingForecast ? "loading" : ""}`}>
                      {loadingForecast ? (
                        <div className="center">
                          <img src="/assets/images/icon-loading.svg" alt="" style={{ height: "80px" }} />
                          <span>Loading...</span>
                        </div>
                      ) : (
                        <>
                          <div className="left-col">
                            <h2 className="city-name">{location}</h2>
                            <p className="date">{date}</p>
                          </div>
                          <p className="temperature">
                            <img src={`/assets/images/icon-${today.icon}.webp`} alt={forecast.days?.[0]?.conditions || ""} />
                            {temperature(today.temp, "Current temperature")}
                          </p>
                        </>
                      )}
                    </div>
                    <dl className="weather-details">
                      {details.map(({ title, value }) => (
                        <div key={title} className="detail-card">
                          <dt className="detail-title">{title}</dt>
                          <dd className="detail-value">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                  <section className="daily-forecast" aria-labelledby="daily-title">
                    <h2 className="section-title" id="daily-title">Daily forecast</h2>
                    <ul className="daily-cards" role="list">
                      {weekD.map(([day, icon, high, low], index) => (
                        <li key={day} className="daily-card">
                          <p className="day"><span aria-hidden="true">{day}</span><span className="sr-only">{hourWeekD[index]}</span></p>
                          <p className="weather-icon">
                            <img src={`/assets/images/icon-${icon}.webp`} alt={forecast.days?.[index]?.conditions || ""} style={{ height: "60px" }} />
                          </p>
                          <p className="day-temp">
                            <span>{temperature(high ?? "", "High")}</span>{" "}
                            <span>{temperature(low ?? "", "Low")}</span>
                          </p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
                <section className="hourly-forecast" aria-labelledby="hourly-title">
                  <div className="hourly-scroll" role="region" aria-label="Scrollable hourly forecast" tabIndex={loadingForecast ? undefined : 0}>
                    <div className="hourly-header section-title">
                      <h2 id="hourly-title">Hourly forecast</h2>
                      <div className="dropdown-container">
                        <label htmlFor="forecast-day" className="sr-only">Hourly forecast day</label>
                        <select
                          id="forecast-day"
                          className="dropdown-button day-select"
                          value={selectedDay}
                          onChange={(event) => setSelectedDay(event.target.value)}
                          disabled={loadingForecast}
                        >
                          {hourWeekD.slice(0, forecast.days?.length ?? 7).map((day) => (
                            <option key={day} value={day}>{day}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <ul className="hourly-list" role="list" aria-label={`Hourly forecast for ${selectedDay}`}>
                      {hourForecast.map(([icon, time, temp], index) => (
                        <li key={time} className="hour-item">
                          <div className="left">
                            <img
                              src={`/assets/images/icon-${icon}.webp`}
                              alt={selectedForecast?.hours[index]?.conditions || ""}
                            />
                            <span>{time}</span>
                          </div>
                          <p className="hour-temp">{temperature(temp ?? "")}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
};

export default Home;
