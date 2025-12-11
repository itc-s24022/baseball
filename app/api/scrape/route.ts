import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import { promises as fs } from 'fs';
import path from 'path';

interface GameData {
    team: string;
    result: string;
}

interface DayData {
    month: number;
    date: number;
    games: GameData[];
}

interface ScrapedCache {
    [key: string]: number;
}

const CACHE_FILE = path.join(process.cwd(), 'public', 'data', 'scraped_cache.json');
let lastScrapeTime = 0;
const RATE_LIMIT_MS = 5000;

// チーム画像からチーム名への変換
const TEAM_IMG_MAP: { [key: string]: string } = {
    'ini_g_m.png': '巨',
    'ini_t_m.png': '神',
    'ini_s_m.png': 'ヤ',
    'ini_db_m.png': 'デ',
    'ini_c_m.png': '広',
    'ini_d_m.png': '中',
    'ini_f_m.png': '日',
    'ini_l_m.png': '西',
    'ini_m_m.png': 'ロ',
    'ini_e_m.png': '楽',
    'ini_b_m.png': 'オ',
    'ini_h_m.png': 'ソ',
};

async function loadCache(): Promise<ScrapedCache> {
    try {
        const data = await fs.readFile(CACHE_FILE, 'utf-8');
        return JSON.parse(data);
    } catch {
        return {};
    }
}

async function saveCache(cache: ScrapedCache): Promise<void> {
    const dir = path.dirname(CACHE_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2));
}

async function isAlreadyScraped(year: number, month: number): Promise<boolean> {
    const cache = await loadCache();
    const key = `${year}_${String(month).padStart(2, '0')}`;

    if (cache[key]) {
        const hoursSinceLastScrape = (Date.now() - cache[key]) / (1000 * 60 * 60);
        return hoursSinceLastScrape < 1;
    }

    return false;
}

async function markAsScraped(year: number, month: number): Promise<void> {
    const cache = await loadCache();
    const key = `${year}_${String(month).padStart(2, '0')}`;
    cache[key] = Date.now();
    await saveCache(cache);
}

function checkRateLimit(): boolean {
    const now = Date.now();
    if (now - lastScrapeTime < RATE_LIMIT_MS) {
        return false;
    }
    lastScrapeTime = now;
    return true;
}

function getTeamShortName(imgSrc: string): string {
    for (const [key, short] of Object.entries(TEAM_IMG_MAP)) {
        if (imgSrc.includes(key)) {
            return short;
        }
    }
    return '?';
}

async function scrapeNPB(year: number, month: number): Promise<DayData[]> {
    const url = `https://npb.jp/games/${year}/schedule_${String(month).padStart(2, '0')}.html`;

    console.log(`Scraping URL: ${url}`);

    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
        });

        // 💥 修正箇所
        if (response.status === 404) {
            console.warn(`NPB schedule page for ${year}/${month} returned 404. Assuming no games for this month.`);
            // 404の場合、空のデータセットを返して処理を続行
            return [];
        }
        // 修正ここまで

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
            }

        const html = await response.text();
        const $ = cheerio.load(html);

        const daysData: DayData[] = [];
        const dayMap = new Map<number, GameData[]>();

        // カレンダーのテーブルをパース
        $('#calendar tbody td').each((_, td) => {
            const $td = $(td);

            // 日付を取得
            const dateText = $td.find('.date').text().trim();
            if (!dateText || dateText === '&nbsp;') return;

            const date = parseInt(dateText);
            if (isNaN(date)) return;

            // その日の試合を取得
            const games: GameData[] = [];

            $td.find('.score_table table').each((_, gameTable) => {
                const $table = $(gameTable);

                // チーム1 (ホーム)
                const team1Img = $table.find('td.team1 img').attr('src') || '';
                const team1 = getTeamShortName(team1Img);

                // チーム2 (ビジター)
                const team2Img = $table.find('td.team2 img').attr('src') || '';
                const team2 = getTeamShortName(team2Img);

                // スコア
                const scores = $table.find('td.score');
                const score1 = $(scores[0]).text().trim();
                const score2 = $(scores[1]).text().trim();

                // 状態チェック（中止など）
                const state = $table.find('td.state').text().trim();

                let result: string;
                if (score1 && score2) {
                    result = `${score1} - ${score2}`;
                } else if (state.includes('中止')) {
                    result = '中止/未定';
                } else {
                    result = '未定';
                }

                games.push({
                    team: `${team1} vs ${team2}`,
                    result: result,
                });
            });

            if (games.length > 0) {
                if (!dayMap.has(date)) {
                    dayMap.set(date, []);
                }
                dayMap.get(date)?.push(...games);
            }
        });

        // Mapを配列に変換
        dayMap.forEach((games, date) => {
            daysData.push({
                month,
                date,
                games,
            });
        });

        // 日付順にソート
        daysData.sort((a, b) => a.date - b.date);

        console.log(`Scraped ${daysData.length} days with ${daysData.reduce((sum, d) => sum + d.games.length, 0)} total games`);

        return daysData;
    } catch (error) {
        console.error('Scraping error:', error);
        throw error;
    }
}

async function saveScrapedData(year: number, month: number, data: DayData[]): Promise<void> {
    const filename = `npb_data_${year}_${String(month).padStart(2, '0')}.json`;
    const filepath = path.join(process.cwd(), 'public', 'data', filename);
    const dir = path.dirname(filepath);

    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(filepath, JSON.stringify(data, null, 2));

    console.log(`Saved data to ${filename}`);
}

export async function POST(request: NextRequest) {
    try {
        const { year, month } = await request.json();

        if (!year || !month || month < 1 || month > 12) {
            return NextResponse.json(
                { error: 'Invalid year or month' },
                { status: 400 }
            );
        }

        const alreadyScraped = await isAlreadyScraped(year, month);
        if (alreadyScraped) {
            return NextResponse.json({
                message: 'Data already scraped within 1 hour',
                cached: true,
            });
        }

        if (!checkRateLimit()) {
            return NextResponse.json(
                { error: 'Rate limit exceeded. Please wait 5 seconds between requests.' },
                { status: 429 }
            );
        }

        const data = await scrapeNPB(year, month);

        if (data.length === 0) {
            return NextResponse.json(
                { error: 'No data found. The page might not have any games yet.' },
                { status: 404 }
            );
        }

        await saveScrapedData(year, month, data);
        await markAsScraped(year, month);

        return NextResponse.json({
            message: 'Data scraped successfully',
            days: data.length,
            totalGames: data.reduce((sum, day) => sum + day.games.length, 0),
            cached: false,
            data: data, // デバッグ用
        });

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('API error:', errorMessage);
        return NextResponse.json(
            { error: 'Failed to scrape data', details: errorMessage },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        const dataDir = path.join(process.cwd(), 'public', 'data');
        await fs.mkdir(dataDir, { recursive: true });
        const files = await fs.readdir(dataDir);
        const npbFiles = files.filter(f => f.startsWith('npb_data_') && f.endsWith('.json'));

        const available = npbFiles.map(f => {
            const match = f.match(/npb_data_(\d{4})_(\d{2})\.json/);
            if (match) {
                return { year: parseInt(match[1]), month: parseInt(match[2]) };
            }
            return null;
        }).filter((item): item is { year: number; month: number } => item !== null);

        return NextResponse.json({ available });
    } catch {
        return NextResponse.json({ available: [] });
    }
}