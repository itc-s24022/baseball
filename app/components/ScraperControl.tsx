"use client";

import { useState } from 'react';

// NOTE: UIを非表示にするため、return部分を空（null）にしました。
// ロジック自体は残していますが、ボタンがレンダリングされないため、
// 外部からの呼び出しがない限り、スクレイピングは実行されません。

export default function ScraperControl() {
    const [year, setYear] = useState(2025);
    const [month, setMonth] = useState(6);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleScrape = async () => {
        setLoading(true);
        setMessage('取得中...');

        try {
            const response = await fetch('/api/scrape', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ year, month }),
            });

            const data = await response.json();

            if (response.ok) {
                if (data.cached) {
                    setMessage('✅ データは既に取得済みです（1時間以内）');
                } else {
                    setMessage(`✅ スクレイピング完了: ${data.days}日分、${data.totalGames}試合のデータを取得しました`);
                    // ページをリロードしてデータを反映
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                }
            } else {
                setMessage(`❌ エラー: ${data.error}${data.details ? ` (${data.details})` : ''}`);
            }
        } catch (error) {
            setMessage(`❌ スクレイピングに失敗しました: ${error}`);
        } finally {
            setLoading(false);
        }
    };

    const handleScrapeMultiple = async () => {
        setLoading(true);
        setMessage('複数月を取得中...');

        const months = [5, 6, 7, 8, 9, 10];
        let successCount = 0;
        let errorCount = 0;

        for (const m of months) {
            try {
                setMessage(`${m}月のデータを取得中...`);
                const response = await fetch('/api/scrape', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ year, month: m }),
                });

                if (response.ok) {
                    successCount++;
                } else {
                    errorCount++;
                }

                // 5秒待機（レート制限対策）
                await new Promise(resolve => setTimeout(resolve, 5000));
            } catch {
                errorCount++;
            }
        }

        setMessage(`✅ 完了: ${successCount}月成功、${errorCount}月エラー`);
        setLoading(false);

        setTimeout(() => {
            window.location.reload();
        }, 2000);
    };

    // UIを消去するため、nullを返します
    return null;
}