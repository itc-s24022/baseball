"use client";

interface Props {
    year: number;
    onChange: (v: number) => void;
}

export default function YearSelector({ year, onChange }: Props) {
    return (
        <select
            value={year}
            onChange={(e) => onChange(Number(e.target.value))}
            className="p-2 border rounded mb-4"
        >
            {[2024, 2025, 2026].map((y) => (
                <option key={y} value={y}>
                    {y} 年
                </option>
            ))}
        </select>
    );
}
