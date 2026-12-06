import { useId, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { COLOR_SWATCHES, colorKey, getColorHex } from "../productColors";

export default function ProductColors({ value = [], onChange }) {
  const hintId = useId();
  const [customColor, setCustomColor] = useState("#3975c6");
  const [extraColors, setExtraColors] = useState(() => value.filter((color) => !isPresetColor(color)));
  const options = [...new Map(
    [...Object.keys(COLOR_SWATCHES), ...extraColors, ...value].map((color) => [colorKey(color), color]),
  ).values()];

  function toggleColor(color, checked) {
    onChange(checked
      ? [...value, color]
      : value.filter((item) => colorKey(item) !== colorKey(color)));
  }

  function addCustomColor() {
    if (value.some((color) => getColorHex(color) === customColor)) return;
    setExtraColors((current) => [...current, customColor]);
    onChange([...value, customColor]);
  }

  function removeColor(color) {
    if (!isPresetColor(color)) {
      setExtraColors((current) => current.filter((item) => colorKey(item) !== colorKey(color)));
    }
    onChange(value.filter((item) => colorKey(item) !== colorKey(color)));
  }

  const customSelected = value.some((color) => getColorHex(color) === customColor);

  return (
    <fieldset className="admin-color-picker admin-field--wide" aria-describedby={hintId}>
      <legend className="admin-field__label">Colores</legend>
      <p id={hintId} className="admin-color-picker__hint">Selecciona un color para añadirlo o quitarlo. Los seleccionados muestran una papelera para quitarlo de este producto; los personalizados también se pueden borrar de la lista.</p>
      <div className="admin-color-picker__options">
        {options.map((color) => {
          const selected = value.some((item) => colorKey(item) === colorKey(color));
          const custom = !isPresetColor(color);
          const removable = selected || custom;
          return (
            <div className={`admin-color-option ${custom ? "is-custom" : ""} ${removable ? "is-removable" : ""}`} key={colorKey(color)}>
              <label>
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={(event) => toggleColor(color, event.target.checked)}
                />
                <span className="admin-color-option__content">
                  <span className="admin-color-option__swatch" style={{ backgroundColor: getColorHex(color) }} aria-hidden="true" />
                  <span className="admin-color-option__name">{color}</span>
                  <Check className="admin-color-option__check" aria-hidden="true" />
                </span>
              </label>
              {removable ? (
                <button
                  className="admin-color-option__remove"
                  type="button"
                  onClick={() => removeColor(color)}
                  aria-label={`Quitar ${color} de este producto`}
                  title={`Quitar ${color} de este producto`}
                >
                  <Trash2 aria-hidden="true" />
                  <span className="admin-sr-only">Quitar</span>
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      <details className="admin-color-picker__custom">
        <summary>Otro color</summary>
        <div className="admin-color-picker__custom-row">
          <label className="admin-color-picker__custom-label">
            <span>Color personalizado</span>
            <input type="color" value={customColor} onChange={(event) => setCustomColor(event.target.value)} />
          </label>
          <button className="admin-button admin-button--soft admin-button--small" type="button" onClick={addCustomColor} disabled={customSelected}>
            {customSelected ? "Color ya seleccionado" : "Añadir color"}
          </button>
        </div>
      </details>
      <p className="admin-color-picker__status" role="status">
        {value.length ? `${value.length} ${value.length === 1 ? "color seleccionado" : "colores seleccionados"}` : "Sin colores seleccionados. Elige uno o añade un color personalizado."}
      </p>
    </fieldset>
  );
}

function isPresetColor(color) {
  return Object.keys(COLOR_SWATCHES).some((preset) => colorKey(preset) === colorKey(color));
}
