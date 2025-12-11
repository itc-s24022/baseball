// components/GridCalendar.tsx
"use client";

import { DaySchedule } from "@/types/schedule";

interface GridCalendarProps {
    data: DaySchedule[];
    year: number;
    month: number;
}

export default function GridCalendar({ data, year, month }: GridCalendarProps) {
    // 月の最初の日と最後の日を取得
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay(); // 0=日曜, 6=土曜

    // カレンダーグリッド用の配列を作成
    const calendarDays: (DaySchedule | null)[] = [];

    // 月初の空白セルを追加
    for (let i = 0; i < startDayOfWeek; i++) {
        calendarDays.push(null);
    }

    // 各日のデータを追加
    for (let day = 1; day <= daysInMonth; day++) {
        // data配列からdayプロパティが一致するものを探す
        const dayData = data.find(d => d.day === day);
        calendarDays.push(dayData || null);
    }

    return (
        <div className="bg-white/5 backdrop-blur border-2 border-white/20 rounded-2xl p-6">
            {/* 曜日ヘッダー */}
            <div className="grid grid-cols-7 gap-2 mb-4">
                {["日", "月", "火", "水", "木", "金", "土"].map((day, i) => (
                    <div
                        key={day}
                        className={`text-center font-bold py-2 ${
                            i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-gray-300"
                        }`}
                    >
                        {day}
                    </div>
                ))}
            </div>

            {/* カレンダーグリッド */}
            <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((dayData, index) => {
                    const dayOfWeek = index % 7;
                    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                    return (
                        <div
                            key={index}
                            className={`min-h-32 p-3 rounded-lg border transition-all ${
                                dayData
                                    ? "bg-white/10 border-white/30 hover:bg-white/20 cursor-pointer"
                                    : "bg-transparent border-white/5"
                            }`}
                        >
                            {dayData ? (
                                <>
                                    {/* 日付表示 */}
                                    <div className={`text-sm font-bold mb-2 ${
                                        dayOfWeek === 0 ? "text-red-400" :
                                            dayOfWeek === 6 ? "text-blue-400" :
                                                "text-white"
                                    }`}>
                                        <div className="flex items-center justify-between">
                                            <span>{dayData.day}</span>
                                            <span className="text-xs text-gray-400">
                                                {dayData.weekday}
                                            </span>
                                        </div>
                                    </div>

                                    {/* 試合情報 */}
                                    {dayData.games && dayData.games.length > 0 ? (
                                        <div className="space-y-1">
                                            {dayData.games.slice(0, 2).map((game, i) => (
                                                <div
                                                    key={i}
                                                    className="bg-gradient-to-r from-blue-500/30 to-purple-500/30 text-white px-2 py-1.5 rounded text-xs"
                                                >
                                                    <div className="font-semibold truncate">
                                                        {game.home_team} vs {game.visitor_team}
                                                    </div>
                                                    {game.status === "終了" &&
                                                        game.home_score !== null &&
                                                        game.visitor_score !== null && (
                                                            <div className="text-xs text-gray-200 mt-0.5">
                                                                {game.home_score} - {game.visitor_score}
                                                            </div>
                                                        )}
                                                    {game.status === "予定" && (
                                                        <div className="text-xs text-gray-300 mt-0.5">
                                                            {game.start_time}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                            {dayData.games.length > 2 && (
                                                <div className="text-xs text-gray-400 text-center py-1">
                                                    +{dayData.games.length - 2}試合
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-xs text-gray-500 text-center py-2">
                                            試合なし
                                        </div>
                                    )}
                                </>
                            ) : (
                                // 空白セル（前月または次月の日付）
                                <div className="h-full" />
                            )}
                        </div>
                    );
                })}
            </div>

            {/* 凡例 */}
            <div className="mt-6 pt-4 border-t border-white/20">
                <div className="flex gap-4 text-xs text-gray-400 justify-center">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-gradient-to-r from-blue-500/30 to-purple-500/30 rounded"></div>
                        <span>試合あり</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-white/10 rounded"></div>
                        <span>試合なし</span>
                    </div>
                </div>
            </div>
        </div>
    );
}