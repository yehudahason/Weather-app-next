import type { ForecastView } from "../../hooks/useForecastView";
import type { ForecastResponse, UnitPreferences } from "../../types/types";
import CurrentWeather from "./CurrentWeather";
import DailyForecast from "./DailyForecast";
import HourlyForecast from "./HourlyForecast";

interface ForecastGridProps {
  forecast: ForecastResponse;
  view: ForecastView;
  units: UnitPreferences;
  location: string;
  date: string;
  selectedDay: string;
  setSelectedDay: (day: string) => void;
  loadingForecast: boolean;
}

export default function ForecastGrid({
  forecast,
  view,
  units,
  location,
  date,
  selectedDay,
  setSelectedDay,
  loadingForecast,
}: ForecastGridProps) {
  return (
    <div className="content-grid" aria-hidden={loadingForecast || undefined} inert={loadingForecast}>
      <div className="left-column">
        <CurrentWeather
          today={view.current}
          units={units}
          location={location}
          date={date}
          conditions={forecast.days?.[0]?.conditions || ""}
          loadingForecast={loadingForecast}
        />
        <DailyForecast
          entries={view.daily}
          dayNames={view.dayNames}
          days={forecast.days}
          system={units.temperature}
        />
      </div>
      <HourlyForecast
        entries={view.hourly}
        dayOptions={view.dayNames.slice(0, forecast.days?.length ?? 7)}
        selectedDay={selectedDay}
        setSelectedDay={setSelectedDay}
        selectedForecast={view.selectedForecast}
        system={units.temperature}
        loadingForecast={loadingForecast}
      />
    </div>
  );
}
