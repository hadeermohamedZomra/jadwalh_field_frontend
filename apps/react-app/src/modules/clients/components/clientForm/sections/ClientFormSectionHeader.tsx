import type { ReactNode } from "react";

interface ClientFormSectionHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  trailing?: ReactNode;
}

/**
 * Big client-form section header (Primary contact, Property addresses): title, description, divider.
 * Smaller blocks (Communication, Additional contacts) use a simple title row instead.
 * Optional trailing slot (e.g. add-address) aligns top-right.
 */
export function ClientFormSectionHeader({
  title,
  description,
  trailing,
}: ClientFormSectionHeaderProps) {
  return (
    <header className="rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)]">
      <div className="px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              {title}
            </h2>
            {description != null && description !== "" ? (
              <p className="text-[14px] font-normal leading-5 text-[#6B7280]">
                {description}
              </p>
            ) : null}
          </div>
          {trailing != null ? (
            <div className="shrink-0 self-start">{trailing}</div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
