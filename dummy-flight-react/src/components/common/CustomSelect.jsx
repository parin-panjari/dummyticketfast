import { useState, useRef, useEffect, useId } from "react";

/**
 * CustomSelect - An elegant, fully custom dropdown component.
 * Replaces native HTML <select> with custom styling, smooth animations,
 * checkmarks, outside-click detection, and keyboard accessibility.
 *
 * @param {Array<string | { value: string|number, label: string }>} options
 * @param {string|number} value
 * @param {function} onChange - (value, event) => void
 * @param {string} placeholder
 * @param {string} className - wrapper class
 * @param {string} buttonClassName - trigger button styling
 * @param {string} menuClassName - popover menu styling
 * @param {boolean} disabled
 * @param {string} name
 * @param {string} id
 */
export default function CustomSelect({
  options = [],
  value,
  onChange,
  placeholder = "Select...",
  className = "",
  buttonClassName = "",
  menuClassName = "",
  disabled = false,
  name,
  id,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const generatedId = useId();
  const selectId = id || generatedId;

  // Normalize options array into [{ value, label }]
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === "object" && opt !== null) {
      return {
        value: opt.value,
        label: opt.label !== undefined ? opt.label : String(opt.value),
      };
    }
    return { value: opt, label: String(opt) };
  });

  const selectedOption = normalizedOptions.find(
    (opt) => String(opt.value) === String(value)
  );

  const displayLabel = selectedOption ? selectedOption.label : placeholder;

  // Handle outside click & escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (optionValue) => {
    if (disabled) return;
    setIsOpen(false);
    if (typeof onChange === "function") {
      const syntheticEvent = {
        target: { name, value: optionValue },
        currentTarget: { name, value: optionValue },
        value: optionValue,
      };
      onChange(optionValue, syntheticEvent);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-block w-full ${isOpen ? "z-30" : "z-auto"} ${className}`}
    >
      {/* Hidden input for standard form submission if needed */}
      {name && (
        <input
          type="hidden"
          name={name}
          value={value ?? ""}
          id={selectId}
          disabled={disabled}
        />
      )}

      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`group relative flex h-11 w-full items-center justify-between rounded-lg border bg-white px-3.5 text-left text-sm font-medium transition cursor-pointer ${
          isOpen
            ? "border-blue-600 ring-2 ring-blue-500/15"
            : "border-slate-300 hover:border-slate-400"
        } ${
          disabled
            ? "cursor-not-allowed bg-slate-100 text-slate-400 opacity-60"
            : "text-slate-800"
        } ${buttonClassName}`}
      >
        <span
          className={`truncate pr-2 ${
            !selectedOption ? "text-slate-400 font-normal" : "text-slate-800"
          }`}
        >
          {displayLabel}
        </span>

        {/* Custom Chevron Indicator */}
        <span className="pointer-events-none shrink-0 text-slate-500 transition-transform duration-200">
          <svg
            className={`h-4 w-4 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-blue-600" : "group-hover:text-slate-700"
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </button>

      {/* Dropdown Popover Menu */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex={-1}
          className={`absolute left-0 top-full z-50 mt-1.5 max-h-60 min-w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg ring-1 ring-black/5 animate-in fade-in zoom-in-95 focus:outline-none ${menuClassName}`}
        >
          {normalizedOptions.length === 0 ? (
            <div className="px-3.5 py-2 text-xs text-slate-400">
              No options available
            </div>
          ) : (
            normalizedOptions.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <div
                  key={String(opt.value)}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`flex items-center justify-between px-3.5 py-2 text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && (
                    <svg
                      className="ml-2 h-4 w-4 shrink-0 text-blue-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
