// Resolver for the Reuters Institute Digital News Report 2025 media-consumption dataset
// (CC BY 4.0, measured — not modelled). Which social/messaging platforms a country's public
// actually uses FOR NEWS. Absent market -> null (honest gap; the DNR covers 48 markets).

import media from '@/lib/database/media_consumption.json';

const DB = media as Record<string, any>;

const DISPLAY: Record<string, string> = {
    whatsapp: 'WhatsApp', facebook: 'Facebook', messenger: 'Messenger', youtube: 'YouTube',
    instagram: 'Instagram', tiktok: 'TikTok', x: 'X', twitter: 'Twitter', telegram: 'Telegram',
    snapchat: 'Snapchat', linkedin: 'LinkedIn', threads: 'Threads', wechat: 'WeChat',
    line: 'LINE', viber: 'Viber', reddit: 'Reddit', bluesky: 'Bluesky', pinterest: 'Pinterest',
    kakaotalk: 'KakaoTalk', truth_social: 'Truth Social', mastodon: 'Mastodon',
};

export interface PlatformShare { key: string; name: string; pct: number }
export interface MediaConsumption {
    iso3: string;
    year: number | null;
    forNews: PlatformShare[];   // sorted desc by % who use it for news
}

export function getMediaConsumption(iso3?: string): MediaConsumption | null {
    if (!iso3) return null;
    const r = DB[iso3];
    if (!r || !r.platforms_for_news) return null;
    const forNews: PlatformShare[] = Object.entries(r.platforms_for_news as Record<string, number>)
        .map(([key, pct]) => ({ key, name: DISPLAY[key] || key, pct }))
        .sort((a, b) => b.pct - a.pct);
    if (forNews.length === 0) return null;
    return { iso3, year: r.year ?? null, forNews };
}

export function mediaConsumptionSource(m: MediaConsumption) {
    return {
        title: 'Social & messaging platforms used for news',
        publisher: 'Reuters Institute Digital News Report',
        year: m.year,
        url: 'https://www.digitalnewsreport.org/',
        quality_score: 2,
    };
}
