import { DaySchedule } from "@/types/schedule";
import GameCard from "./GameCard";

export default function DayCard({ day }: { day: DaySchedule }) {
    return (
        <div className="mb-6">
            <h2 className="text-xl font-bold mb-2 text-white">
                {day.month}/{day.day}（{day.weekday}）
            </h2>

            {day.games.map((g, i) => (
                <GameCard key={i} game={g} />
            ))}
        </div>
    );
}
