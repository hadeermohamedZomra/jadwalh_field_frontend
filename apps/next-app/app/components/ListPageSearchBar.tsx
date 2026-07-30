"use client";

import { memo, useCallback } from "react";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface ListPageSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

function ListPageSearchBarInner({
  value,
  onChange,
  onClear,
}: ListPageSearchBarProps) {
  const { t } = useTranslation();

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e.target.value);
    },
    [onChange],
  );

  return (
    <div className="flex h-[34px] w-[200px] items-center rounded-lg border border-gray-300 bg-white px-3 text-gray-400">
      <span className="h-[15px] w-[15px] shrink-0 me-1.5">
        <Search size={15} strokeWidth={2} />
      </span>
      <input
        placeholder={t("listPage.searchPlaceholder")}
        value={value}
        onChange={handleChange}
        className="h-full min-w-0 flex-1 border-none bg-transparent text-[13px] text-gray-700 outline-none placeholder:text-gray-400"
      />
      {value ? (
        <button
          type="button"
          onClick={onClear}
          className="ms-1 flex shrink-0 cursor-pointer items-center justify-center border-none bg-transparent p-0 text-gray-400 hover:text-gray-600"
        >
          <X size={15} strokeWidth={2} />
        </button>
      ) : null}
    </div>
  );
}

export const ListPageSearchBar = memo(ListPageSearchBarInner);
