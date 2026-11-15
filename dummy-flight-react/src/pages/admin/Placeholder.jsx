import Icon from "@components/admin/Icon";

// Generic "coming soon" screen for admin modules not yet built.
export default function Placeholder({ title, icon = "dashboard", note }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="max-w-sm text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon name={icon} className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-xl font-extrabold text-ink">{title}</h2>
        <p className="mt-2 text-sm text-ink-muted">
          {note || "This module is next on the build list. Coming soon."}
        </p>
      </div>
    </div>
  );
}
