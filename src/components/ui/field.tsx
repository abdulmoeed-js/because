import clsx from "clsx";
import { forwardRef } from "react";

/** Borderless field that sits inside a Card: small muted label, strong value. */
export const Field = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { label: string }>(
  function Field({ label, className, id, ...props }, ref) {
    const fieldId = id ?? `f-${label.toLowerCase().replace(/\W+/g, "-")}`;
    return (
      <label htmlFor={fieldId} className="flex flex-col gap-1 text-[15px] text-ink-600">
        {label}
        <input
          ref={ref}
          id={fieldId}
          dir="auto"
          className={clsx(
            "w-full bg-transparent text-[17px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-400 focus:outline-none",
            className,
          )}
          {...props}
        />
      </label>
    );
  },
);
