import { useState, useRef, useEffect, useCallback } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import type { City, ForecastResponse } from "../types/types";
import { getCountryName, normalize } from "../utils/cities";
import { searchCities, requestForecast } from "../services/weatherClient";
import { calcTodayOrBefore } from "../utils/getNowHour";
import { getDate } from "../utils/forecast";

export function useWeatherSearch() {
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
      const response = await requestForecast(resolvedLat, resolvedLon);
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

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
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
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (popupOpen && citySelectedIndex >= 0) {
      chooseCity(cities[citySelectedIndex]);
    } else {
      void fetchWeatherData(query.trim());
    }
  };

  const retryForecast = () => {
    retryingRef.current = true;
    if (lastRequestRef.current) void fetchWeatherData(...lastRequestRef.current);
  };

  return {
    search: {
      query,
      cities,
      citySelectedIndex,
      searchStatus,
      popupOpen,
      searchMessage,
      searchWrapperRef,
      inputRef,
      handleSearch,
      dismissSuggestions,
      handleSearchKeyDown,
      handleSubmit,
      chooseCity,
    },
    weather: {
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
    },
  };
}

export type CitySearchController = ReturnType<typeof useWeatherSearch>["search"];
