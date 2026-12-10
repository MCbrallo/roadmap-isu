'use client';

/**
 * Renders a country flag using flagcdn.com.
 * Fully rectangular — no border radius.
 * code = ISO 3166-1 alpha-2, e.g. "US", "ZW".
 * Flags are 4:3 ratio. width default 20px → height 15px.
 */
export default function FlagImg({
    code,
    width = 20,
    className,
    style,
}: {
    code: string;
    width?: number;
    className?: string;
    style?: React.CSSProperties;
}) {
    if (!code || code.length !== 2) return null;
    const lower = code.toLowerCase();
    const h = Math.round(width * 0.75); // 4:3 ratio
    return (
        <img
            src={`https://flagcdn.com/${width}x${h}/${lower}.png`}
            srcSet={`https://flagcdn.com/${width * 2}x${h * 2}/${lower}.png 2x`}
            alt={code}
            width={width}
            height={h}
            className={className}
            style={{ display: 'inline-block', objectFit: 'cover', flexShrink: 0, ...style }}
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
    );
}
