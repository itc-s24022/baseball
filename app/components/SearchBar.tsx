"use client";

interface Props {
    keyword: string;
    onChange: (v: string) => void;
}

export default function SearchBar({ keyword, onChange }: Props) {
    return (
        <input
            type="text"
            value={keyword}
            onChange={(e) => onChange(e.target.value)}
            placeholder="球団 / 球場 / 結果で検索"
            className="w-full p-2 border rounded mb-4"
        />
    );
}
