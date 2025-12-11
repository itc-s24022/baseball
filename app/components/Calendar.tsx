"use client";

import { DaySchedule } from "@/types/schedule";
import DayCard from "./DayCard";

export default function Calendar({ data }: { data: DaySchedule[] }) {
    return (
        <div className="flex flex-col">
            {data.map((d) => (
                <DayCard key={d.date} day={d} />
            ))}
        </div>
    );
}
