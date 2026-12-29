import type { UnitSystem } from "../../types/types";

interface MeasurementProps {
  value: number | string | null;
  visualUnit: string;
  spokenUnit: string;
  label?: string;
}

// A short visual unit and a complete spoken description share the same value.
export function Measurement({
  value,
  visualUnit,
  spokenUnit,
  label = "",
}: MeasurementProps) {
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
}

interface TemperatureProps {
  value: number | string | null;
  system: UnitSystem;
  label?: string;
}

export function Temperature({ value, system, label }: TemperatureProps) {
  const degreeUnit = system === "metric" ? "Celsius" : "Fahrenheit";

  return (
    <Measurement
      value={value}
      visualUnit="°"
      spokenUnit={`degrees ${degreeUnit}`}
      label={label}
    />
  );
}
