import { useRef } from "react";
import { OTP_LENGTH, insertDigits } from "../../utils/authForm";

/** Six digit boxes that behave like one field: typing moves on, Backspace moves back, paste fills all boxes. */
function OtpInput({ value, onChange, disabled, invalid, describedBy }) {
  const boxes = useRef([]);
  const focus = (index) => boxes.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))]?.focus();

  const put = (index, text) => {
    const next = insertDigits(value, index, text);
    onChange(next.code);
    focus(next.focus);
  };

  const onKeyDown = (index) => (event) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      const at = value[index] ? index : index - 1;
      if (at >= 0) onChange(value.slice(0, at) + value.slice(at + 1));
      focus(at);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focus(index + 1);
    }
  };

  return (
    <fieldset className="au-otp" aria-describedby={describedBy}>
      <legend>Verification code</legend>
      <div className="au-otp__boxes">
        {Array.from({ length: OTP_LENGTH }, (_, index) => (
          <input
            key={index}
            ref={(node) => {
              boxes.current[index] = node;
            }}
            value={value[index] ?? ""}
            disabled={disabled}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            autoFocus={index === 0}
            aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
            aria-invalid={invalid || undefined}
            onFocus={(event) => event.target.select()}
            // Autofill can put the whole code in one box; a normal keystroke replaces that box.
            onChange={(event) => {
              const typed = event.target.value;
              put(index, value[index] && typed.length === 2 ? typed.replace(value[index], "") : typed);
            }}
            onPaste={(event) => {
              event.preventDefault();
              put(index, event.clipboardData.getData("text"));
            }}
            onKeyDown={onKeyDown(index)}
          />
        ))}
      </div>
    </fieldset>
  );
}

export default OtpInput;
