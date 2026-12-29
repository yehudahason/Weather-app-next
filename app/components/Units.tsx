import { Fragment, useEffect, useRef, useState } from "react";
import { Settings } from "lucide-react";
import type { UnitPreferences } from "../types/types";

interface UnitsProps {
  units: UnitPreferences;
  setUnits: (units: UnitPreferences) => void;
}

const groups = [
  { key: "temperature", name: "Temperature", metric: "Celsius (°C)", imperial: "Fahrenheit (°F)" },
  { key: "wind", name: "Wind Speed", metric: "km/h", imperial: "mph" },
  { key: "precipitation", name: "Precipitation", metric: "Millimeters (mm)", imperial: "Inches (in)" },
] as const;

export default function Units({ units, setUnits }: UnitsProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const allImperial = Object.values(units).every((unit) => unit === "imperial");
  const nextSystem = allImperial ? "metric" : "imperial";

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  return (
    <div
      className="units"
      ref={rootRef}
      onBlur={(event) => {
        // A label click can briefly move focus away before its radio is focused.
        // Outside pointer presses are handled separately.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        className="units-btn"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        aria-controls="units-panel"
        type="button"
      >
        <Settings size={16} aria-hidden="true" />
        Units
        <span className="caret" aria-hidden="true">▾</span>
      </button>

      <div className="units-panel" id="units-panel" hidden={!open}>
        <button
          className="units-header"
          type="button"
          onClick={() => setUnits({
            temperature: nextSystem,
            wind: nextSystem,
            precipitation: nextSystem,
          })}
        >
          {allImperial ? "Switch to Metric" : "Switch to Imperial"}
        </button>
        <p id="unit-system-help" className="sr-only">
          Each measurement can be set independently. Use the switch button to change all three units.
        </p>
        {groups.map((group, index) => (
          <Fragment key={group.name}>
            {index > 0 && <div className="units-divider" aria-hidden="true" />}
            <fieldset className="units-section" aria-describedby="unit-system-help">
              <legend className="units-label">{group.name}</legend>
              {(["metric", "imperial"] as const).map((value) => (
                <label
                  key={value}
                  className={`units-option ${units[group.key] === value ? "active" : ""}`}
                >
                  <input
                    className="units-radio"
                    type="radio"
                    name={`units-${group.key}`}
                    value={value}
                    checked={units[group.key] === value}
                    onChange={() => setUnits({ ...units, [group.key]: value })}
                  />
                  {group[value]}
                  {units[group.key] === value && (
                    <img src="/assets/images/icon-checkmark.svg" alt="" />
                  )}
                </label>
              ))}
            </fieldset>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
