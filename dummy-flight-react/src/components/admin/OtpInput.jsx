import { useRef } from "react";

/**
 * Segmented OTP input: `length` single-digit boxes with auto-advance,
 * backspace-to-previous, arrow navigation and paste support.
 *
 * Controlled: `value` is the compact string (e.g. "0394"), `onChange(next)`.
 */
export default function OtpInput({ value = "", onChange, length = 6, disabled, autoFocus }) {
  const refs = useRef([]);

  const focusAt = (i) => refs.current[Math.max(0, Math.min(i, length - 1))]?.focus();

  const handleChange = (i, e) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (!digits) return;
    const arr = value.split("");
    let pos = i;
    for (const ch of digits) {
      if (pos < length) {
        arr[pos] = ch;
        pos += 1;
      }
    }
    onChange(arr.join("").slice(0, length));
    focusAt(pos);
  };

  const handleKeyDown = (i, e) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = value.split("");
      if (arr[i]) {
        arr[i] = "";
        onChange(arr.join(""));
      } else if (i > 0) {
        arr[i - 1] = "";
        onChange(arr.join(""));
        focusAt(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const digits = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, length);
    if (digits) {
      onChange(digits);
      focusAt(digits.length);
    }
  };

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {Array.from({ length }).map((_, i) => (
        <input
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className="h-14 w-full rounded-xl border border-slate-200 bg-slate-50 text-center text-2xl font-bold text-ink transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100 disabled:opacity-50"
        />
      ))}
    </div>
  );
}
