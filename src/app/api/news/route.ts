import { NextResponse } from 'next/server';
import { iso3Registry } from '@/lib/countryRegistry';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const iso3 = searchParams.get('iso3');

    if (!iso3) {
        return NextResponse.json({ error: 'Missing iso3' }, { status: 400 });
    }

    const countryName = iso3Registry[iso3]?.name || iso3;
    const query = encodeURIComponent(`"${countryName}" AND (Space OR Science OR Technology OR Geopolitics)`);
    const url = `https://news.google.com/rss/search?q=${query}&hl=en-US&gl=US&ceid=US:en`;

    try {
        const res = await fetch(url, { next: { revalidate: 3600 } });
        if (!res.ok) throw new Error('Fetch failed');
        const xml = await res.text();

        const items: any[] = [];
        // Regex to extract items
        const itemRegex = /<item>[\s\S]*?<\/item>/g;
        const titleRegex = /<title><!\[CDATA\[(.*?)\]\]><\/title>|<title>(.*?)<\/title>/;
        const linkRegex = /<link>(.*?)<\/link>/;
        const pubDateRegex = /<pubDate>(.*?)<\/pubDate>/;
        const sourceRegex = /<source url=".*?">(.*?)<\/source>/;

        let match;
        while ((match = itemRegex.exec(xml)) !== null && items.length < 5) {
            const itemXml = match[0];
            const titleMatch = titleRegex.exec(itemXml);
            const linkMatch = linkRegex.exec(itemXml);
            const pubDateMatch = pubDateRegex.exec(itemXml);
            const sourceMatch = sourceRegex.exec(itemXml);

            if (titleMatch && linkMatch) {
                const title = titleMatch[1] || titleMatch[2] || '';
                const titleClean = title.split(' - ')[0]; // often google news appends source at the end of title
                const link = linkMatch[1];
                const pubDateStr = pubDateMatch ? pubDateMatch[1] : '';
                const source = sourceMatch ? sourceMatch[1] : 'News';
                
                let timeAgo = pubDateStr;
                if (pubDateStr) {
                    const diffMs = Date.now() - new Date(pubDateStr).getTime();
                    const hours = Math.floor(diffMs / (1000 * 60 * 60));
                    const days = Math.floor(hours / 24);
                    if (hours < 1) timeAgo = 'Just now';
                    else if (hours < 24) timeAgo = `${hours}h ago`;
                    else timeAgo = `${days}d ago`;
                }

                items.push({
                    headline: titleClean,
                    url: link,
                    timeAgo,
                    source,
                    impact: 'Medium', // No sentiment scoring here, default to Medium
                });
            }
        }

        return NextResponse.json({ signals: items });

    } catch (e) {
        console.error('News fetch error', e);
        return NextResponse.json({ signals: [] });
    }
}
