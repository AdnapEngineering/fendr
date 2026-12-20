import { useRef } from 'react';
import { FILTERS, type Chosen, type FilterName } from '../lib/filters';

/** Which cars to suggest: a dropdown for each thing that can rule a car out. */
export function Filters({
  names,
  chosen,
  onChange,
}: {
  names: FilterName[];
  chosen: Chosen;
  onChange: (chosen: Chosen) => void;
}) {
  const group = useRef<HTMLFieldSetElement>(null);
  return (
    <fieldset ref={group} className="mb-10">
      <legend className="text-xl font-extrabold">Filters</legend>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-5">
        {names.map(name => {
          const { label, any, options } = FILTERS[name];
          const value = chosen[name] ?? '';
          return (
            <label key={name} className="text-sm font-semibold">
              {label}
              <span className="relative mt-1 block">
                <select
                  value={value}
                  onChange={event => {
                    const { [name]: _, ...rest } = chosen;
                    const next = event.target.value;
                    onChange(next ? { ...rest, [name]: next } : rest);
                  }}
                  // 16px, because an iPhone zooms in on anything smaller.
                  className={`min-h-12 w-full cursor-pointer appearance-none rounded-lg border-2 border-white pt-0.5 pr-8 pl-3 text-base text-ellipsis ${
                    value ? 'bg-white text-asphalt' : 'bg-asphalt text-white'
                  }`}
                >
                  <option value="">{any}</option>
                  {options.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <svg
                  viewBox="0 0 12 8"
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1/2 right-3 w-3 -translate-y-1/2 ${value ? 'text-asphalt' : ''}`}
                >
                  <path
                    d="M1.500 1.500 6 6l4.500-4.500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </label>
          );
        })}
      </div>
      {names.some(name => chosen[name]) && (
        <button
          type="button"
          onClick={() => {
            onChange({});
            // This button goes away with the filters, and focus should not go with it.
            group.current?.querySelector('select')?.focus();
          }}
          className="mt-2 min-h-11 rounded font-semibold underline"
        >
          Clear filters
        </button>
      )}
    </fieldset>
  );
}
