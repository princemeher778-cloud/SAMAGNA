import { Search, X } from "lucide-react";

interface SearchInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

export function SearchInput({
  id = "search-input",
  value,
  onChange,
  placeholder = "Search...",
  label = "Search",
}: SearchInputProps) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-600"
        aria-hidden="true"
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-[44px] w-full rounded-md border border-warm-border bg-white pl-9 pr-9 text-sm text-forest-950 placeholder:text-earth-600 focus:border-canopy-800 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-earth-600 hover:bg-ivory-50 hover:text-forest-950"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
