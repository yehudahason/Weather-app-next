import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Units from "../app/components/Units";
import type { UnitPreferences, UnitSystem } from "../app/types/types";

const metric: UnitPreferences = {
  temperature: "metric",
  wind: "metric",
  precipitation: "metric",
};
const imperial: UnitPreferences = {
  temperature: "imperial",
  wind: "imperial",
  precipitation: "imperial",
};

const groups = [
  { key: "temperature", name: "Temperature", metric: "Celsius (°C)", imperial: "Fahrenheit (°F)" },
  { key: "wind", name: "Wind Speed", metric: "km/h", imperial: "mph" },
  { key: "precipitation", name: "Precipitation", metric: "Millimeters (mm)", imperial: "Inches (in)" },
] as const;

function renderUnits(initialUnits: UnitPreferences = metric) {
  const onChange = jest.fn();
  const user = userEvent.setup();

  function Harness() {
    const [units, setUnits] = useState(initialUnits);
    return (
      <>
        <button type="button">Before units</button>
        <Units
          units={units}
          setUnits={(next) => {
            onChange(next);
            setUnits(next);
          }}
        />
        <button type="button">After units</button>
      </>
    );
  }

  render(<Harness />);
  const trigger = screen.getByRole("button", { name: "Units" });
  return { user, trigger, onChange };
}

function expectSelection(preferences: UnitPreferences) {
  for (const group of groups) {
    const fieldset = screen.getByRole("group", { name: group.name });
    expect(within(fieldset).getAllByRole("radio")).toHaveLength(2);

    for (const system of ["metric", "imperial"] as const) {
      const radio = within(fieldset).getByRole("radio", { name: group[system] });
      const row = radio.closest("label");
      const selected = preferences[group.key] === system;

      expect(row).not.toBeNull();
      if (selected) {
        expect(radio).toBeChecked();
        expect(row).toHaveClass("active");
        // The checkmark is visual only; the native radio conveys selection.
        expect(row?.querySelector('img[src$="icon-checkmark.svg"]')).toHaveAttribute("alt", "");
      } else {
        expect(radio).not.toBeChecked();
        expect(row).not.toHaveClass("active");
        expect(row?.querySelector('img[src$="icon-checkmark.svg"]')).toBeNull();
      }
    }
  }
}

describe("Units dropdown", () => {
  test("starts closed, opens with its initial preferences, and toggles closed", async () => {
    const { user, trigger, onChange } = renderUnits();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(trigger.getAttribute("aria-controls")!);
    expect(panel).toHaveAttribute("hidden");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("hidden");
    expectSelection(metric);

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("hidden");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each(groups)("clicking $name changes only that preference in both directions", async (group) => {
    const { user, trigger, onChange } = renderUnits();
    await user.click(trigger);

    // Click the visible row rather than only the invisible native input.
    await user.click(screen.getByText(group.imperial, { selector: "label" }));
    const changed: UnitPreferences = { ...metric, [group.key]: "imperial" };
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(changed);
    expectSelection(changed);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    // Re-selecting the active unit must not change any preference.
    await user.click(screen.getByText(group.imperial, { selector: "label" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expectSelection(changed);

    await user.click(screen.getByText(group.metric, { selector: "label" }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(metric);
    expectSelection(metric);
  });

  const systems: UnitSystem[] = ["metric", "imperial"];
  const combinations = systems.flatMap((temperature) =>
    systems.flatMap((wind) =>
      systems.map((precipitation) => ({ temperature, wind, precipitation })),
    ),
  );

  test.each(combinations)(
    "bulk switch correctly handles temperature=$temperature, wind=$wind, precipitation=$precipitation",
    async (initial) => {
      const { user, trigger, onChange } = renderUnits(initial);
      await user.click(trigger);
      expectSelection(initial);

      const allImperial = Object.values(initial).every((unit) => unit === "imperial");
      const next = allImperial ? metric : imperial;
      await user.click(screen.getByRole("button", {
        name: allImperial ? "Switch to Metric" : "Switch to Imperial",
      }));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(next);
      expectSelection(next);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("button", {
        name: allImperial ? "Switch to Imperial" : "Switch to Metric",
      })).toBeInTheDocument();
    },
  );

  test("keeps mixed units when closing and reopening the dropdown", async () => {
    const { user, trigger } = renderUnits();
    await user.click(trigger);
    await user.click(screen.getByText("mph", { selector: "label" }));
    await user.click(screen.getByText("Inches (in)", { selector: "label" }));

    await user.click(screen.getByRole("button", { name: "After units" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expectSelection({ ...metric, wind: "imperial", precipitation: "imperial" });
  });

  test("supports keyboard selection in all three radio groups without affecting the others", async () => {
    const { user, trigger, onChange } = renderUnits();
    await user.tab();
    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard(" ");
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.tab();
    expect(screen.getByRole("button", { name: "Switch to Imperial" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("radio", { name: "Celsius (°C)" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Fahrenheit (°F)" })).toHaveFocus();
    expectSelection({ ...metric, temperature: "imperial" });

    await user.tab();
    expect(screen.getByRole("radio", { name: "km/h" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "mph" })).toHaveFocus();
    expectSelection({ ...metric, temperature: "imperial", wind: "imperial" });

    await user.tab();
    expect(screen.getByRole("radio", { name: "Millimeters (mm)" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Inches (in)" })).toHaveFocus();
    expectSelection(imperial);
    expect(onChange).toHaveBeenCalledTimes(3);

    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.tab();
    expect(screen.getByRole("button", { name: "After units" })).toHaveFocus();
  });

  test("Shift+Tab moves out naturally and collapses the dropdown", async () => {
    const { user, trigger, onChange } = renderUnits();
    await user.click(trigger);
    await user.tab();
    expect(screen.getByRole("button", { name: "Switch to Imperial" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(trigger).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Before units" })).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onChange).not.toHaveBeenCalled();
  });
});
