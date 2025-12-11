"use client";

interface Props {
    month: number;
    onChange: (v: number) => void;
}

export default function MonthSelector({ month, onChange }: Props) {
    return (
        <select
            value={month}
            onChange={(e) => onChange(Number(e.target.value))}
            className="p-2 border rounded mb-4 ml-2"
        >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                    {m} 月
                </option>
            ))}
        </select>
    );
}
