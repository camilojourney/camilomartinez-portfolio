interface ChartYearPickerProps {
    years: number[];
    selectedYear: number;
    onSelect: (year: number) => void;
}

export function ChartYearPicker({ years, selectedYear, onSelect }: ChartYearPickerProps) {
    return (
        <div role="group" aria-label="Year" className="mx-auto mb-6 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-lg border border-line bg-surface p-1">
            {years.map(year => (
                <button key={year} type="button" aria-pressed={year === selectedYear}
                    onClick={() => onSelect(year)}
                    className="min-h-11 rounded-md px-4 text-sm font-medium tabular-nums text-muted hover:text-ink aria-pressed:bg-ink aria-pressed:text-page">
                    {year}
                </button>
            ))}
        </div>
    );
}
