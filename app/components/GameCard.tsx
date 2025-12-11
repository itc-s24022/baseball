import { Game } from "@/types/schedule";
import Image from "next/image";

const teamLogos: Record<string, string> = {
    巨人: "/logos/giants.png",
    阪神: "/logos/hanshin.png",
    ヤクルト: "/logos/yakult.png",
    DeNA: "/logos/dena.png",
    広島: "/logos/carp.png",
    中日: "/logos/dragons.png",
    日本ハム: "/logos/fighters.png",
    西武: "/logos/lions.png",
    ロッテ: "/logos/marines.png",
    楽天: "/logos/eagles.png",
    オリックス: "/logos/buffaloes.png",
    ソフトバンク: "/logos/hawks.png",
};

export default function GameCard({ game }: { game: Game }) {
    const isFinished = game.status === "Finished";
    const homeWin = isFinished && game.home_score !== null && game.visitor_score !== null && game.home_score > game.visitor_score;
    const visitorWin = isFinished && game.home_score !== null && game.visitor_score !== null && game.visitor_score > game.home_score;

    return (
        <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-md p-4 rounded-xl shadow-lg mb-3 border border-white/30 hover:border-white/50 transition-all">
            {/* Score Section */}
            <div className="flex items-center justify-between mb-3">
                {/* Home team */}
                <div className={`flex items-center gap-3 flex-1 ${homeWin ? 'opacity-100' : isFinished ? 'opacity-60' : 'opacity-100'}`}>
                    <Image
                        src={teamLogos[game.home_team]}
                        alt={game.home_team}
                        width={32}
                        height={32}
                        className="rounded-full shadow-md"
                    />
                    <div className="flex flex-col">
                        <span className="font-bold text-lg text-white">{game.home_team}</span>
                        {homeWin && <span className="text-xs text-green-400 font-semibold">WIN</span>}
                    </div>
                    <div className={`ml-auto text-3xl font-bold ${homeWin ? 'text-green-400' : 'text-white'}`}>
                        {game.home_score ?? "-"}
                    </div>
                </div>

                {/* VS Divider */}
                <div className="px-4 text-gray-400 font-semibold text-sm">VS</div>

                {/* Visitor team */}
                <div className={`flex items-center gap-3 flex-1 flex-row-reverse ${visitorWin ? 'opacity-100' : isFinished ? 'opacity-60' : 'opacity-100'}`}>
                    <Image
                        src={teamLogos[game.visitor_team]}
                        alt={game.visitor_team}
                        width={32}
                        height={32}
                        className="rounded-full shadow-md"
                    />
                    <div className="flex flex-col items-end">
                        <span className="font-bold text-lg text-white">{game.visitor_team}</span>
                        {visitorWin && <span className="text-xs text-green-400 font-semibold">WIN</span>}
                    </div>
                    <div className={`mr-auto text-3xl font-bold ${visitorWin ? 'text-green-400' : 'text-white'}`}>
                        {game.visitor_score ?? "-"}
                    </div>
                </div>
            </div>

            {/* Game Info */}
            <div className="flex items-center justify-between text-sm border-t border-white/20 pt-3">
                <div className="flex items-center gap-3 text-gray-300">
                    <span className="flex items-center gap-1">
                        <span className="text-white">⏰</span>
                        {game.start_time}
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="text-white">🏟️</span>
                        {game.stadium}
                    </span>
                </div>
                <div>
                    {isFinished ? (
                        <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-semibold">
                            試合終了
                        </span>
                    ) : game.status === "Scheduled" ? (
                        <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs font-semibold">
                            試合予定
                        </span>
                    ) : (
                        <span className="px-3 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs font-semibold">
                            {game.status}
                        </span>
                    )}
                </div>
            </div>

            {/* Pitcher Info (if available) */}
            {isFinished && (game.pitchers.win || game.pitchers.loss) && (
                <div className="flex items-center gap-4 text-xs text-gray-400 mt-2 pt-2 border-t border-white/10">
                    {
                        game.pitchers.win && (
                        <span>勝: <span className="text-green-400 font-semibold">{game.pitchers.win}</span></span>
                    )}
                    {game.pitchers.loss && (
                        <span>敗: <span className="text-red-400 font-semibold">{game.pitchers.loss}</span></span>
                    )}
                    {game.pitchers.save && (
                        <span>S: <span className="text-blue-400 font-semibold">{game.pitchers.save}</span></span>
                    )}
                </div>
            )}
        </div>
    );
}