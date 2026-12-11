import { useMemo } from "react";
import { Country, State, City } from "country-state-city";

export default function LocationSelect({ country, state, city, onChange }) {
  const countries = useMemo(() => Country.getAllCountries(), []);

  const selectedCountry = useMemo(
    () => countries.find((c) => c.name === country || c.isoCode === country) || null,
    [countries, country]
  );

  const states = useMemo(
    () => (selectedCountry ? State.getStatesOfCountry(selectedCountry.isoCode) : []),
    [selectedCountry]
  );

  const selectedState = useMemo(
    () => states.find((s) => s.name === state || s.isoCode === state) || null,
    [states, state]
  );

  const cities = useMemo(() => {
    if (!selectedCountry) return [];
    if (selectedState) {
      return City.getCitiesOfState(selectedCountry.isoCode, selectedState.isoCode);
    }
    return City.getCitiesOfCountry(selectedCountry.isoCode) || [];
  }, [selectedCountry, selectedState]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
      <div>
        <label className="cm-label" htmlFor="loc-country">
          Country
        </label>
        <select
          id="loc-country"
          className="cm-input"
          value={selectedCountry?.isoCode || ""}
          onChange={(e) => {
            const c = countries.find((x) => x.isoCode === e.target.value);
            onChange({ country: c ? c.name : "", state: "", city: "" });
          }}
        >
          <option value="">Select country</option>
          {countries.map((c) => (
            <option key={c.isoCode} value={c.isoCode}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="cm-label" htmlFor="loc-state">
          State / Region
        </label>
        <select
          id="loc-state"
          className="cm-input"
          disabled={!selectedCountry || states.length === 0}
          value={selectedState?.isoCode || ""}
          onChange={(e) => {
            const s = states.find((x) => x.isoCode === e.target.value);
            onChange({
              country: selectedCountry ? selectedCountry.name : "",
              state: s ? s.name : "",
              city: "",
            });
          }}
        >
          <option value="">{states.length ? "Select state" : "No states"}</option>
          {states.map((s) => (
            <option key={s.isoCode} value={s.isoCode}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="cm-label" htmlFor="loc-city">
          City
        </label>
        <select
          id="loc-city"
          className="cm-input"
          disabled={!selectedCountry || cities.length === 0}
          value={city || ""}
          onChange={(e) =>
            onChange({
              country: selectedCountry ? selectedCountry.name : "",
              state: selectedState ? selectedState.name : "",
              city: e.target.value,
            })
          }
        >
          <option value="">{cities.length ? "Select city" : "No cities"}</option>
          {cities.map((ct) => (
            <option key={`${ct.name}-${ct.latitude}-${ct.longitude}`} value={ct.name}>
              {ct.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
