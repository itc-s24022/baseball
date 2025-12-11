"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Image from 'next/image';
import ScraperControl from './components/ScraperControl';

// 型定義
interface TeamColors {
    primary: string;
    secondary: string;
    league: 'セ' | 'パ';
    logo: string;
}

interface Game {
    homeTeam: string;
    visitorTeam: string;
    homeScore: number | null;
    visitorScore: number | null;
    status: string;
    stadium: string;
    startTime: string;
    day: number;
    weekday: string;
}

interface DaySchedule {
    day: number;
    weekday: string;
    games: Game[];
}

interface TeamStats {
    team: string;
    wins: number;
    losses: number;
    draws: number;
    winRate: string;
}

// チーム短縮名から正式名への変換
const TEAM_SHORT_TO_FULL: { [key: string]: string } = {
    '巨': '巨人',
    '神': '阪神',
    'ヤ': 'ヤクルト',
    'デ': 'DeNA',
    '広': '広島',
    '中': '中日',
    '日': '日本ハム',
    '西': '西武',
    'ロ': 'ロッテ',
    '楽': '楽天',
    'オ': 'オリックス',
    'ソ': 'ソフトバンク',
};

// チームの色とロゴ
const TEAM_COLORS: Record<string, TeamColors> = {
    '巨人': { primary: '#FF6600', secondary: '#000000', league: 'セ', logo: '/logos/giants.png' },
    '阪神': { primary: '#FFE100', secondary: '#000000', league: 'セ', logo: '/logos/hanshin.png' },
    'ヤクルト': { primary: '#004097', secondary: '#FF0000', league: 'セ', logo: '/logos/yakult.png' },
    'DeNA': { primary: '#003A70', secondary: '#00BFFF', league: 'セ', logo: '/logos/dena.png' },
    '広島': { primary: '#DC143C', secondary: '#FFFFFF', league: 'セ', logo: '/logos/carp.png' },
    '中日': { primary: '#002D84', secondary: '#FFFFFF', league: 'セ', logo: '/logos/dragons.png' },
    '日本ハム': { primary: '#13294B', secondary: '#B0914B', league: 'パ', logo: '/logos/fighters.png' },
    '西武': { primary: '#003087', secondary: '#CF0A2C', league: 'パ', logo: '/logos/lions.png' },
    'ロッテ': { primary: '#000000', secondary: '#FFFFFF', league: 'パ', logo: '/logos/marines.png' },
    '楽天': { primary: '#A50034', secondary: '#000000', league: 'パ', logo: '/logos/eagles.png' },
    'オリックス': { primary: '#000080', secondary: '#FFD700', league: 'パ', logo: '/logos/buffaloes.png' },
    'ソフトバンク': { primary: '#FFD700', secondary: '#000000', league: 'パ', logo: '/logos/hawks.png' },
};

// スクレイピングデータを変換
function convertScrapedData(scrapedData: Array<{ month: number; date: number; games: Array<{ team: string; result: string }> }>, year: number, month: number): DaySchedule[] {
    return scrapedData.map(day => {
        const games: Game[] = day.games.map(game => {
            const [homeShort, visitorShort] = game.team.split(' vs ');
            const homeTeam = TEAM_SHORT_TO_FULL[homeShort] || homeShort;
            const visitorTeam = TEAM_SHORT_TO_FULL[visitorShort] || visitorShort;

            let homeScore: number | null = null;
            let visitorScore: number | null = null;
            let status = 'Scheduled';

            if (game.result === '中止/未定' || game.result === '未定') {
                status = 'Scheduled';
            } else if (game.result.includes('-')) {
                const [h, v] = game.result.split('-').map(s => s.trim());
                const hNum = parseInt(h);
                const vNum = parseInt(v);
                if (!isNaN(hNum) && !isNaN(vNum)) {
                    homeScore = hNum;
                    visitorScore = vNum;
                    status = 'Finished';
                }
            }

            return {
                homeTeam,
                visitorTeam,
                homeScore,
                visitorScore,
                status,
                stadium: '球場情報なし',
                startTime: '18:00',
                day: day.date,
                weekday: ['日', '月', '火', '水', '木', '金', '土'][new Date(year, month - 1, day.date).getDay()],
            };
        });

        return {
            day: day.date,
            weekday: ['日', '月', '火', '水', '木', '金', '土'][new Date(year, month - 1, day.date).getDay()],
            games,
        };
    });
}

export default function NPBSchedule() {
    const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
    const [viewMode, setViewMode] = useState<'grid' | 'list' | 'stats'>('list');
    const [searchKeyword, setSearchKeyword] = useState('');
    const [data, setData] = useState<DaySchedule[]>([]);
    const [year, setYear] = useState(2025);
    const [month, setMonth] = useState(6);
    const [loading, setLoading] = useState(false);
    const [autoScraping, setAutoScraping] = useState(false);

    // データ読み込み
    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                const filename = `npb_data_${year}_${String(month).padStart(2, '0')}.json`;
                const response = await fetch(`/data/${filename}`);

                if (response.ok) {
                    const scrapedData = await response.json();
                    const converted = convertScrapedData(scrapedData, year, month);
                    setData(converted);
                    console.log(`Loaded ${converted.length} days of data for ${year}/${month}`);
                } else {
                    console.log('No data file found, attempting to scrape...');
                    setAutoScraping(true);
                    const scrapeResponse = await fetch('/api/scrape', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ year, month }),
                    });

                    if (scrapeResponse.ok) {
                        const result = await scrapeResponse.json();
                        if (!result.cached && result.days > 0) {
                            setTimeout(() => {
                                window.location.reload();
                            }, 1000);
                        } else {
                            setData([]);
                            setAutoScraping(false);
                        }
                    } else {
                        setData([]);
                        setAutoScraping(false);
                    }
                }
            } catch (error) {
                console.error('Error loading data:', error);
                setData([]);
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [year, month]);

    const toggleTeam = (team: string) => {
        setSelectedTeams(prev =>
            prev.includes(team)
                ? prev.filter(t => t !== team)
                : [...prev, team]
        );
    };

    const goToPreviousMonth = () => {
        if (month === 1) {
            setYear(year - 1);
            setMonth(12);
        } else {
            setMonth(month - 1);
        }
    };

    const goToNextMonth = () => {
        if (month === 12) {
            setYear(year + 1);
            setMonth(1);
        } else {
            setMonth(month + 1);
        }
    };

    const goToCurrentMonth = () => {
        const now = new Date();
        setYear(now.getFullYear());
        setMonth(now.getMonth() + 1);
    };

    const filteredData = useMemo(() => {
        return data.map(day => ({
            ...day,
            games: day.games.filter(game => {
                const teamMatch = selectedTeams.length === 0 ||
                    selectedTeams.includes(game.homeTeam) ||
                    selectedTeams.includes(game.visitorTeam);
                const keywordMatch = searchKeyword === '' ||
                    game.homeTeam.includes(searchKeyword) ||
                    game.visitorTeam.includes(searchKeyword) ||
                    game.stadium.includes(searchKeyword);
                return teamMatch && keywordMatch;
            })
        })).filter(day => day.games.length > 0);
    }, [data, selectedTeams, searchKeyword]);

    const statsData = useMemo(() => {
        const teamStats: Record<string, { wins: number; losses: number; draws: number; games: number }> = {};
        Object.keys(TEAM_COLORS).forEach(team => {
            teamStats[team] = { wins: 0, losses: 0, draws: 0, games: 0 };
        });

        data.forEach(day => {
            day.games.forEach(game => {
                if (game.status === "Finished" && game.homeScore !== null && game.visitorScore !== null) {
                    teamStats[game.homeTeam].games++;
                    teamStats[game.visitorTeam].games++;

                    if (game.homeScore > game.visitorScore) {
                        teamStats[game.homeTeam].wins++;
                        teamStats[game.visitorTeam].losses++;
                    } else if (game.homeScore < game.visitorScore) {
                        teamStats[game.visitorTeam].wins++;
                        teamStats[game.homeTeam].losses++;
                    } else {
                        teamStats[game.homeTeam].draws++;
                        teamStats[game.visitorTeam].draws++;
                    }
                }
            });
        });

        return Object.entries(teamStats).map(([team, stats]) => ({
            team,
            wins: stats.wins,
            losses: stats.losses,
            draws: stats.draws,
            winRate: stats.games > 0 ? (stats.wins / stats.games).toFixed(3) : '0.000'
        })).sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate));
    }, [data]);

    const totalGames = data.reduce((sum, day) => sum + day.games.length, 0);
    const finishedGames = data.reduce((sum, day) =>
        sum + day.games.filter(g => g.status === 'Finished').length, 0
    );
    const upcomingGames = totalGames - finishedGames;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-2 sm:p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* ヘッダー */}
                <div className="text-center mb-4 sm:mb-8">
                    <h1 className="text-3xl sm:text-5xl font-bold text-white mb-2 flex items-center justify-center gap-2 sm:gap-3">
                        <span className="text-4xl sm:text-6xl">⚾</span>
                        <span className="bg-gradient-to-r from-yellow-400 via-red-500 to-pink-500 bg-clip-text text-transparent">
              NPB スケジュール
            </span>
                    </h1>
                    <p className="text-gray-300 text-sm sm:text-lg">{year}年{month}月 - 日本プロ野球</p>
                </div>

                {/* スクレイパーコントロール */}
                <ScraperControl />

                {/* 月ナビゲーション */}
                <div className="mb-4 sm:mb-6 bg-white/10 backdrop-blur-lg rounded-2xl p-4 border border-white/20">
                    <div className="flex items-center justify-between gap-4">
                        <button
                            onClick={goToPreviousMonth}
                            disabled={loading}
                            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            ← 前月
                        </button>

                        <div className="flex gap-3 items-center">
                            <select
                                value={year}
                                onChange={(e) => setYear(Number(e.target.value))}
                                disabled={loading}
                                className="px-4 py-3 bg-white/10 backdrop-blur-lg border-2 border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400 disabled:opacity-50"
                            >
                                {[2024, 2025, 2026].map(y => (
                                    <option key={y} value={y} className="bg-gray-800">{y}年</option>
                                ))}
                            </select>

                            <select
                                value={month}
                                onChange={(e) => setMonth(Number(e.target.value))}
                                disabled={loading}
                                className="px-4 py-3 bg-white/10 backdrop-blur-lg border-2 border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400 disabled:opacity-50"
                            >
                                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                    <option key={m} value={m} className="bg-gray-800">{m}月</option>
                                ))}
                            </select>

                            <button
                                onClick={goToCurrentMonth}
                                disabled={loading}
                                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-xl text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                今月
                            </button>
                        </div>

                        <button
                            onClick={goToNextMonth}
                            disabled={loading}
                            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            次月 →
                        </button>
                    </div>

                    {/* 統計情報 */}
                    {!loading && data.length > 0 && (
                        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                            <div className="bg-white/5 rounded-xl p-3">
                                <div className="text-gray-400 text-xs sm:text-sm">総試合数</div>
                                <div className="text-white text-xl sm:text-3xl font-bold">{totalGames}</div>
                            </div>
                            <div className="bg-green-500/20 rounded-xl p-3">
                                <div className="text-green-300 text-xs sm:text-sm">試合終了</div>
                                <div className="text-green-400 text-xl sm:text-3xl font-bold">{finishedGames}</div>
                            </div>
                            <div className="bg-blue-500/20 rounded-xl p-3">
                                <div className="text-blue-300 text-xs sm:text-sm">試合予定</div>
                                <div className="text-blue-400 text-xl sm:text-3xl font-bold">{upcomingGames}</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* 検索バー */}
                <div className="mb-4 sm:mb-6">
                    <input
                        type="text"
                        value={searchKeyword}
                        onChange={(e) => setSearchKeyword(e.target.value)}
                        placeholder="🔍 球団名・球場名で検索..."
                        className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-white/10 backdrop-blur-lg border-2 border-white/20 rounded-2xl text-white text-base sm:text-lg placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/50 transition-all"
                    />
                </div>

                {/* チームフィルターボタン */}
                <div className="mb-4 sm:mb-6 bg-white/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border border-white/20">
                    <h3 className="text-white font-bold mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
                        <span className="text-xl sm:text-2xl">🏆</span>
                        チームフィルター
                        {selectedTeams.length > 0 && (
                            <button
                                onClick={() => setSelectedTeams([])}
                                className="ml-auto text-xs sm:text-sm px-2 sm:px-3 py-1 bg-red-500/20 text-red-300 rounded-lg hover:bg-red-500/30 transition-all"
                            >
                                クリア ({selectedTeams.length}チーム選択中)
                            </button>
                        )}
                    </h3>

                    <div className="mb-3 sm:mb-4">
                        <h4 className="text-xs sm:text-sm text-blue-300 font-semibold mb-2">セントラル・リーグ</h4>
                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2">
                            {Object.entries(TEAM_COLORS).filter(([_, data]) => data.league === 'セ').map(([team, colors]) => (
                                <button
                                    key={team}
                                    onClick={() => toggleTeam(team)}
                                    className={`px-2 sm:px-4 py-2 rounded-xl font-bold transition-all transform hover:scale-105 text-xs sm:text-base ${
                                        selectedTeams.includes(team)
                                            ? 'ring-2 sm:ring-4 ring-white shadow-lg scale-105'
                                            : 'opacity-70 hover:opacity-100'
                                    }`}
                                    style={{
                                        backgroundColor: colors.primary,
                                        color: colors.secondary,
                                    }}
                                >
                                    {team}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-xs sm:text-sm text-yellow-300 font-semibold mb-2">パシフィック・リーグ</h4>
                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2">
                            {Object.entries(TEAM_COLORS).filter(([_, data]) => data.league === 'パ').map(([team, colors]) => (
                                <button
                                    key={team}
                                    onClick={() => toggleTeam(team)}
                                    className={`px-2 sm:px-4 py-2 rounded-xl font-bold transition-all transform hover:scale-105 text-xs sm:text-base ${
                                        selectedTeams.includes(team)
                                            ? 'ring-2 sm:ring-4 ring-white shadow-lg scale-105'
                                            : 'opacity-70 hover:opacity-100'
                                    }`}
                                    style={{
                                        backgroundColor: colors.primary,
                                        color: colors.secondary,
                                    }}
                                >
                                    {team}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ローディング表示 */}
                {loading && (
                    <div className="text-center py-12">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
                        <p className="text-white mt-4">
                            {autoScraping ? 'データを自動取得中...' : 'データ読み込み中...'}
                        </p>
                    </div>
                )}

                {/* データがない場合 */}
                {!loading && data.length === 0 && (
                    <div className="text-center py-12 bg-white/10 rounded-2xl">
                        <p className="text-white text-lg mb-4">この月のデータがまだありません</p>
                        <p className="text-gray-400 text-sm">上の「データ取得」ボタンでスクレイピングしてください</p>
                    </div>
                )}

                {/* ビューモード切り替え */}
                {!loading && data.length > 0 && (
                    <>
                        <div className="flex gap-2 sm:gap-3 mb-4 sm:mb-6 bg-white/10 backdrop-blur-lg rounded-2xl p-1 sm:p-2 border border-white/20">
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`flex-1 px-3 sm:px-6 py-2 sm:py-3 rounded-xl font-bold transition-all text-xs sm:text-base ${
                                    viewMode === 'grid'
                                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                                        : 'text-gray-300 hover:bg-white/10'
                                }`}
                            >
                                📅 カレンダー
                            </button>
                            <button
                                onClick={() => setViewMode('list')}
                                className={`flex-1 px-3 sm:px-6 py-2 sm:py-3 rounded-xl font-bold transition-all text-xs sm:text-base ${
                                    viewMode === 'list'
                                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                                        : 'text-gray-300 hover:bg-white/10'
                                }`}
                            >
                                📋 リスト
                            </button>
                            <button
                                onClick={() => setViewMode('stats')}
                                className={`flex-1 px-3 sm:px-6 py-2 sm:py-3 rounded-xl font-bold transition-all text-xs sm:text-base ${
                                    viewMode === 'stats'
                                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                                        : 'text-gray-300 hover:bg-white/10'
                                }`}
                            >
                                📊 統計
                            </button>
                        </div>

                        {/* コンテンツ */}
                        {viewMode === 'stats' ? (
                            <StatsView data={statsData} />
                        ) : viewMode === 'grid' ? (
                            <GridView data={filteredData} year={year} month={month} />
                        ) : (
                            <ListView data={filteredData} />
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

// グリッドビュー
function GridView({ data, year, month }: { data: DaySchedule[]; year: number; month: number }) {
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();

    const dayMap = new Map<number, DaySchedule>();
    data.forEach(d => dayMap.set(d.day, d));

    const cells = [];
    for (let i = 0; i < firstDay; i++) {
        cells.push(<div key={`empty-${i}`} className="min-h-24 sm:min-h-40 bg-white/5 rounded-xl" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dayData = dayMap.get(day);
        cells.push(<GridCell key={day} day={day} dayData={dayData} />);
    }

    return (
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-2 sm:p-6 border border-white/20">
            <div className="grid grid-cols-7 gap-1 sm:gap-3 mb-2 sm:mb-3">
                {["日", "月", "火", "水", "木", "金", "土"].map((d, i) => (
                    <div
                        key={d}
                        className={`text-center font-bold py-2 sm:py-3 text-sm sm:text-lg ${
                            i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-gray-300"
                        }`}
                    >
                        {d}
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-3">
                {cells}
            </div>
        </div>
    );
}

function GridCell({ day, dayData }: { day: number; dayData?: DaySchedule }) {
    const hasGames = dayData && dayData.games.length > 0;

    return (
        <div
            className={`min-h-24 sm:min-h-40 p-1 sm:p-3 rounded-xl border-2 transition-all ${
                hasGames
                    ? "bg-gradient-to-br from-white/20 to-white/10 border-white/30 hover:border-white/60 hover:shadow-xl cursor-pointer"
                    : "bg-white/5 border-white/10"
            }`}
        >
            <div className="flex flex-col h-full">
                <div className={`text-sm sm:text-lg font-bold mb-1 sm:mb-2 ${hasGames ? "text-white" : "text-gray-600"}`}>
                    {day}
                </div>

                {dayData && dayData.games.length > 0 && (
                    <div className="flex-1 space-y-1 overflow-y-auto">
                        {dayData.games.slice(0, 2).map((game, i) => {
                            const isFinished = game.status === "Finished";
                            const homeWin = isFinished && game.homeScore !== null && game.visitorScore !== null && game.homeScore > game.visitorScore;
                            const visitorWin = isFinished && game.homeScore !== null && game.visitorScore !== null && game.visitorScore > game.homeScore;

                            return (
                                <div
                                    key={i}
                                    className="text-[10px] sm:text-xs rounded-lg p-1 sm:p-2 transition-all"
                                    style={{
                                        backgroundColor: homeWin
                                            ? `${TEAM_COLORS[game.homeTeam]?.primary}40`
                                            : visitorWin
                                                ? `${TEAM_COLORS[game.visitorTeam]?.primary}40`
                                                : 'rgba(255,255,255,0.1)'
                                    }}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <div className="flex items-center gap-1 flex-1 min-w-0">
                                            <Image
                                                src={TEAM_COLORS[game.homeTeam]?.logo || ''}
                                                alt={game.homeTeam}
                                                width={16}
                                                height={16}
                                                className="hidden sm:block flex-shrink-0"
                                            />
                                            <span className={`font-bold truncate ${homeWin ? 'text-green-300' : 'text-gray-300'}`}>
                        {game.homeTeam}
                      </span>
                                        </div>
                                        <span className={`font-bold ${homeWin ? 'text-green-300' : 'text-white'} flex-shrink-0`}>
                      {game.homeScore !== null ? game.homeScore : '-'}
                    </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-1">
                                        <div className="flex items-center gap-1 flex-1 min-w-0">
                                            <Image
                                                src={TEAM_COLORS[game.visitorTeam]?.logo || ''}
                                                alt={game.visitorTeam}
                                                width={16}
                                                height={16}
                                                className="hidden sm:block flex-shrink-0"
                                            />
                                            <span className={`font-bold truncate ${visitorWin ? 'text-green-300' : 'text-gray-300'}`}>
                        {game.visitorTeam}
                      </span>
                                        </div>
                                        <span className={`font-bold ${visitorWin ? 'text-green-300' : 'text-white'} flex-shrink-0`}>
                      {game.visitorScore !== null ? game.visitorScore : '-'}
                    </span>
                                    </div>
                                </div>
                            );
                        })}
                        {dayData.games.length > 2 && (
                            <div className="text-center text-[10px] sm:text-xs text-blue-300">
                                +{dayData.games.length - 2}
                            </div>
                        )}
                    </div>
                )}

                {dayData && dayData.games.length > 0 && (
                    <div className="mt-1 sm:mt-2 text-[10px] sm:text-xs text-center bg-blue-500/30 text-blue-200 rounded-lg py-0.5 sm:py-1 font-semibold">
                        {dayData.games.length}試合
                    </div>
                )}
            </div>
        </div>
    );
}


// リストビュー
function ListView({ data }: { data: DaySchedule[] }) {
    return (
        <div className="space-y-4 sm:space-y-6">
            {data.map((day) => (
                <div key={day.day} className="bg-white/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border border-white/20">
                    <div className="flex items-center gap-2 sm:gap-4 mb-3 sm:mb-4 pb-3 sm:pb-4 border-b-2 border-white/20">
                        <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-3 sm:px-6 py-2 sm:py-3 rounded-xl shadow-lg">
                            <h2 className="text-lg sm:text-2xl font-bold text-white">
                                {day.day}日
                            </h2>
                        </div>
                        <div className="text-base sm:text-xl text-gray-300 font-semibold">
                            ({day.weekday})
                        </div>
                        <div className="ml-auto px-2 sm:px-4 py-1 sm:py-2 bg-blue-500/20 text-blue-300 rounded-lg font-semibold text-xs sm:text-base">
                            {day.games.length}試合
                        </div>
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                        {day.games.map((game, i) => {
                            const isFinished = game.status === "Finished";
                            const homeWin = isFinished && game.homeScore !== null && game.visitorScore !== null && game.homeScore > game.visitorScore;
                            const visitorWin = isFinished && game.homeScore !== null && game.visitorScore !== null && game.visitorScore > game.homeScore;
                            const isDraw = isFinished && game.homeScore === game.visitorScore;

                            return (
                                <div
                                    key={i}
                                    className="bg-gradient-to-r from-white/10 to-white/5 backdrop-blur-md p-3 sm:p-6 rounded-xl border-2 border-white/20 hover:border-white/40 transition-all hover:shadow-2xl"
                                >
                                    <div className="flex items-center justify-between mb-3 sm:mb-4 gap-2">
                                        {/* Home team */}
                                        <div className={`flex items-center gap-2 sm:gap-4 flex-1 ${homeWin ? 'opacity-100' : isFinished ? 'opacity-60' : 'opacity-100'}`}>
                                            {/* 💥 修正: logoが存在する場合のみImageをレンダリング */}
                                            {TEAM_COLORS[game.homeTeam]?.logo && (
                                                <Image
                                                    src={TEAM_COLORS[game.homeTeam].logo}
                                                    alt={game.homeTeam}
                                                    width={48}
                                                    height={48}
                                                    className="w-10 h-10 sm:w-12 md:w-16 sm:h-12 md:h-16 rounded-xl shadow-lg flex-shrink-0"
                                                />
                                            )}
                                            <div className="flex flex-col min-w-0">
                                                <span className="font-bold text-sm sm:text-xl text-white truncate">{game.homeTeam}</span>
                                                {homeWin && <span className="text-xs sm:text-sm text-green-400 font-semibold flex items-center gap-1">
                          🏆 WIN
                        </span>}
                                            </div>
                                            <div className={`ml-auto text-2xl sm:text-5xl font-bold flex-shrink-0 ${homeWin ? 'text-green-400' : 'text-white'}`}>
                                                {game.homeScore !== null ? game.homeScore : '-'}
                                            </div>
                                        </div>

                                        <div className="px-2 sm:px-6 text-gray-400 font-bold text-base sm:text-2xl flex-shrink-0">VS</div>

                                        {/* Visitor team */}
                                        <div className={`flex items-center gap-2 sm:gap-4 flex-1 flex-row-reverse ${visitorWin ? 'opacity-100' :
                                            isFinished ? 'opacity-60' : 'opacity-100'}`}>
                                            {/* 💥 修正: logoが存在する場合のみImageをレンダリング */}
                                            {TEAM_COLORS[game.visitorTeam]?.logo && (
                                                <Image
                                                    src={TEAM_COLORS[game.visitorTeam].logo}
                                                    alt={game.visitorTeam}
                                                    width={48}
                                                    height={48}
                                                    className="w-10 h-10 sm:w-12 md:w-16 sm:h-12 md:h-16 rounded-xl shadow-lg flex-shrink-0"
                                                />
                                            )}
                                            <div className="flex flex-col items-end min-w-0">
                                                <span className="font-bold text-sm sm:text-xl text-white truncate">{game.visitorTeam}</span>
                                                {visitorWin && <span className="text-xs sm:text-sm text-green-400 font-semibold flex items-center gap-1">
                                                    🏆 WIN
                                                </span>}
                                            </div>
                                            {/* 修正箇所1: classNameの記述修正 */}
                                            <div className={`mr-auto text-2xl sm:text-5xl font-bold flex-shrink-0 ${visitorWin ? 'text-green-400' : 'text-white'}`}>
                                                {game.visitorScore !== null ? game.visitorScore : '-'}
                                            </div>
                                        </div>
                                    </div>
                                    {/* 修正箇所2: 試合情報全体のコンテナの閉じ */}
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs sm:text-sm border-t border-white/20 pt-3 sm:pt-4 gap-2">
                                        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-gray-300">
                  <span className="flex items-center gap-1 sm:gap-2">
                    <span className="text-base sm:text-xl">⏰</span>
                    <span className="font-semibold">{game.startTime}</span>
                  </span>
                                            <span className="flex items-center gap-1 sm:gap-2">
                    <span className="text-base sm:text-xl">🏟️</span>
                    <span className="font-semibold">{game.stadium}</span>
                  </span>
                                        </div>
                                        <div>
                                            {isFinished ? (
                                                isDraw ? (
                                                    <span className="px-3 sm:px-4 py-1 sm:py-2 bg-yellow-500/20 text-yellow-300 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-2 whitespace-nowrap">
                        🤝 引き分け
                      </span>
                                                ) : (
                                                    <span className="px-3 sm:px-4 py-1 sm:py-2 bg-green-500/20 text-green-300 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-2 whitespace-nowrap">
                        ✅ 試合終了
                      </span>
                                                )
                                            ) : (
                                                <span className="px-3 sm:px-4 py-1 sm:py-2 bg-blue-500/20 text-blue-300 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1 sm:gap-2 whitespace-nowrap">
                      📅 試合予定
                    </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
}

// 統計ビュー
function StatsView({ data }: { data: TeamStats[] }) {
    // セ・リーグとパ・リーグに分ける
    const centralLeague = data.filter(team => TEAM_COLORS[team.team]?.league === 'セ');
    const pacificLeague = data.filter(team => TEAM_COLORS[team.team]?.league === 'パ');

    const centralChartData = centralLeague.map(d => ({
        name: d.team,
        勝利: d.wins,
        敗北: d.losses,
        引分: d.draws,
    }));

    const pacificChartData = pacificLeague.map(d => ({
        name: d.team,
        勝利: d.wins,
        敗北: d.losses,
        引分: d.draws,
    }));

    const COLORS = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* セントラル・リーグ順位表 */}
            <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border-2 border-blue-400/30">
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                    <span className="text-2xl sm:text-3xl">⚾</span>
                    セントラル・リーグ 順位表
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-base">
                        <thead>
                        <tr className="border-b-2 border-blue-400/30">
                            <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">順位</th>
                            <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">チーム</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">試合</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">勝</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">敗</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">分</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-blue-300 font-bold">勝率</th>
                        </tr>
                        </thead>
                        <tbody>
                        {centralLeague.map((team, idx) => (
                            <tr
                                key={team.team}
                                className="border-b border-white/10 hover:bg-white/10 transition-all"
                            >
                                <td className="py-2 sm:py-4 px-2 sm:px-4">
                    <span className={`text-lg sm:text-2xl font-bold ${
                        idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-orange-400' : 'text-gray-500'
                    }`}>
                      {idx + 1}
                    </span>
                                </td>
                                <td className="py-2 sm:py-4 px-2 sm:px-4">
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <Image
                                            src={TEAM_COLORS[team.team]?.logo || ''}
                                            alt={team.team}
                                            width={32}
                                            height={32}
                                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg"
                                        />
                                        <span className="font-bold text-white text-sm sm:text-lg">{team.team}</span>
                                    </div>
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-white font-semibold">
                                    {team.wins + team.losses + team.draws}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-green-400 font-bold text-sm sm:text-lg">
                                    {team.wins}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-red-400 font-bold text-sm sm:text-lg">
                                    {team.losses}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-yellow-400 font-bold text-sm sm:text-lg">
                                    {team.draws}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-blue-300 font-bold text-base sm:text-xl">
                                    {team.wins > 0 ? (team.wins / (team.wins + team.losses + team.draws)).toFixed(3) : '0.000'}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* パシフィック・リーグ順位表 */}
            <div className="bg-gradient-to-br from-yellow-500/20 to-orange-600/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border-2 border-yellow-400/30">
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                    <span className="text-2xl sm:text-3xl">⚾</span>
                    パシフィック・リーグ 順位表
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-base">
                        <thead>
                        <tr className="border-b-2 border-yellow-400/30">
                            <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">順位</th>
                            <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">チーム</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">試合</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">勝</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">敗</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">分</th>
                            <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-yellow-300 font-bold">勝率</th>
                        </tr>
                        </thead>
                        <tbody>
                        {pacificLeague.map((team, idx) => (
                            <tr
                                key={team.team}
                                className="border-b border-white/10 hover:bg-white/10 transition-all"
                            >
                                <td className="py-2 sm:py-4 px-2 sm:px-4">
                    <span className={`text-lg sm:text-2xl font-bold ${
                        idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : idx === 2 ? 'text-orange-400' : 'text-gray-500'
                    }`}>
                      {idx + 1}
                    </span>
                                </td>
                                <td className="py-2 sm:py-4 px-2 sm:px-4">
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <Image
                                            src={TEAM_COLORS[team.team]?.logo || ''}
                                            alt={team.team}
                                            width={32}
                                            height={32}
                                            className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg"
                                        />
                                        <span className="font-bold text-white text-sm sm:text-lg">{team.team}</span>
                                    </div>
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-white font-semibold">
                                    {team.wins + team.losses + team.draws}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-green-400 font-bold text-sm sm:text-lg">
                                    {team.wins}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-red-400 font-bold text-sm sm:text-lg">
                                    {team.losses}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-yellow-400 font-bold text-sm sm:text-lg">
                                    {team.draws}
                                </td>
                                <td className="text-center py-2 sm:py-4 px-2 sm:px-4 text-yellow-300 font-bold text-base sm:text-xl">
                                    {team.wins > 0 ? (team.wins / (team.wins + team.losses + team.draws)).toFixed(3) : '0.000'}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* グラフ - セ・リーグ */}
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border-2 border-blue-400/30">
                    <h3 className="text-base sm:text-xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl">📊</span>
                        セ・リーグ 勝敗グラフ
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={centralChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="name" stroke="#93c5fd" tick={{ fontSize: 12 }} />
                            <YAxis stroke="#93c5fd" tick={{ fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(0,0,0,0.8)',
                                    border: '1px solid rgba(147,197,253,0.5)',
                                    borderRadius: '8px',
                                    fontSize: '12px'
                                }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="勝利" fill="#4ade80" />
                            <Bar dataKey="敗北" fill="#f87171" />
                            <Bar dataKey="引分" fill="#fbbf24" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* グラフ - パ・リーグ */}
                <div className="bg-gradient-to-br from-yellow-500/20 to-orange-600/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border-2 border-yellow-400/30">
                    <h3 className="text-base sm:text-xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl">📊</span>
                        パ・リーグ 勝敗グラフ
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={pacificChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis dataKey="name" stroke="#fde047" tick={{ fontSize: 12 }} />
                            <YAxis stroke="#fde047" tick={{ fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(0,0,0,0.8)',
                                    border: '1px solid rgba(253,224,71,0.5)',
                                    borderRadius: '8px',
                                    fontSize: '12px'
                                }}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="勝利" fill="#4ade80" />
                            <Bar dataKey="敗北" fill="#f87171" />
                            <Bar dataKey="引分" fill="#fbbf24" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 円グラフ - 両リーグ比較 */}
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border-2 border-blue-400/30">
                    <h3 className="text-base sm:text-xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl">🥧</span>
                        セ・リーグ 勝利数分布
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie
                                data={centralLeague.map(d => ({ name: d.team, value: d.wins }))}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {centralLeague.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(0,0,0,0.8)',
                                    border: '1px solid rgba(147,197,253,0.5)',
                                    borderRadius: '8px',
                                    fontSize: '12px'
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-gradient-to-br from-yellow-500/20 to-orange-600/10 backdrop-blur-lg rounded-2xl p-3 sm:p-6 border-2 border-yellow-400/30">
                    <h3 className="text-base sm:text-xl font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl">🥧</span>
                        パ・リーグ 勝利数分布
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie
                                data={pacificLeague.map(d => ({ name: d.team, value: d.wins }))}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {pacificLeague.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(0,0,0,0.8)',
                                    border: '1px solid rgba(253,224,71,0.5)',
                                    borderRadius: '8px',
                                    fontSize: '12px'
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}