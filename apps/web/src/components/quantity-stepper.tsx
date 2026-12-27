'use client';

/** Control de cantidad con botones menos/más y campo numérico. */
export function QuantityStepper({
  value,
  label,
  disabled = false,
  plusDisabled = false,
  onDelta,
  onValue,
}: {
  value: number;
  label: string;
  disabled?: boolean;
  plusDisabled?: boolean;
  onDelta: (delta: number) => void;
  onValue: (quantity: number) => void;
}) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button
        type="button"
        aria-label="Quitar uno"
        disabled={disabled || value <= 0}
        onClick={() => {
          if (disabled || value <= 0) return;
          onDelta(-1);
        }}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label="Unidades"
        value={String(value)}
        disabled={disabled}
        onChange={(event) => {
          if (disabled) return;
          const digits = event.target.value.replace(/\D/g, '');
          onValue(digits ? Number(digits) : 0);
        }}
      />
      <button
        type="button"
        aria-label="Añadir uno"
        disabled={disabled || plusDisabled}
        onClick={() => {
          if (disabled || plusDisabled) return;
          onDelta(1);
        }}
      >
        +
      </button>
    </div>
  );
}
