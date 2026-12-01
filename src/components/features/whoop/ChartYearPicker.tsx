interface ChartYearPickerProps<T extends string | number> {
    /** What the group of buttons chooses, for assistive technology. */
    label: string;
    options: ReadonlyArray<readonly [value: T, name: string | number]>;
    selected: T;
    onSelect: (value: T) => void;
}

/** A short row of buttons that picks the year a chart shows. */
export function ChartYearPicker<T extends string | number>({ label, options, selected, onSelect }: ChartYearPickerProps<T>) {
    return (
        <div className="fd-year-track" role="group" aria-label={label}>
            {options.map(([value, name]) => (
                <button key={value} type="button" className="fd-year-btn" aria-pressed={value === selected} onClick={() => onSelect(value)}>
                    {name}
                </button>
            ))}
        </div>
    );
}
