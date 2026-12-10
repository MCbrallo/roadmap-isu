"use client";

import React, { useState } from "react";
import { ExternalLink, ArrowUpRight } from "lucide-react";

export type EvidenceType = "direct_evidence" | "proxy" | "inferred" | "curated_note";
export type Tier = 1 | 2 | 3 | 4;

interface SourceInfo {
    title: string;
    publisher: string;
    year?: number | null;
    url?: string | null;
    quality_score?: number | null;
    geography_scope?: string | null;
    methodology_note?: string | null;
}

interface SourceBadgeProps {
    evidenceType: EvidenceType;
    source?: SourceInfo | null;
    compact?: boolean;
}

const evidenceLabels: Record<EvidenceType, { label: string; bg: string; text: string; border: string }> = {
    direct_evidence: { label: "Direct Evidence", bg: "#EFF6FF", text: "#1D4ED8", border: "#BFDBFE" },
    proxy: { label: "Proxy Indicator", bg: "#FFFBEB", text: "#92400E", border: "#FDE68A" },
    inferred: { label: "Rule-Based Inference", bg: "#F0FDF4", text: "#166534", border: "#BBF7D0" },
    curated_note: { label: "Curated Note", bg: "#FAF5FF", text: "#7E22CE", border: "#E9D5FF" },
};

const tierLabels: Record<number, string> = {
    1: "◆ Grade 1 — Official/Multilateral",
    2: "◇ Grade 2 — Survey/Research",
    3: "◈ Grade 3 — Research Summary",
    4: "○ Grade 4 — Curated Note",
};

function shortPublisher(source?: SourceInfo | null): string {
    const raw = (source?.publisher || source?.title || "Source").trim();
    let s = raw.replace(/\s+(Open Data|Database|Statistics|Indicators|Report)\b.*$/i, "").trim() || raw;
    if (s.length > 20) {
        const cut = s.slice(0, 20);
        s = (cut.slice(0, cut.lastIndexOf(" ")) || cut).trim() + "…";
    }
    return s;
}

export default function SourceBadge({ evidenceType, source, compact }: SourceBadgeProps) {
    const [open, setOpen] = useState(false);
    const style = evidenceLabels[evidenceType];
    const tier = source?.quality_score || 4;
    const yr = source?.year ? ` ’${String(source.year).slice(-2)}` : "";
    const attribution = `${shortPublisher(source)}${yr}`;

    return (
        <div style={{ position: "relative", display: "inline-block" }}>
            {compact ? (
                <button
                    onClick={() => setOpen(o => !o)}
                    aria-label={`Source: ${source?.publisher || "view detail"}`}
                    title={source?.title || style.label}
                    style={{ display: "inline-flex", alignItems: "center", padding: 0, border: "none", background: "transparent", cursor: "pointer", verticalAlign: "baseline", maxWidth: 168 }}
                >
                    <span
                        style={{ fontSize: 10.5, fontWeight: 500, color: "#7488A6", letterSpacing: "0.005em", whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 3, maxWidth: 168, transition: "color 140ms" }}
                        onMouseEnter={e => { e.currentTarget.style.color = "#0B1220"; }}
                        onMouseLeave={e => { e.currentTarget.style.color = "#7488A6"; }}
                    >
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{attribution}</span>
                        <ArrowUpRight size={9} strokeWidth={2.2} style={{ flexShrink: 0, opacity: 0.6, marginBottom: 1 }} />
                    </span>
                </button>
            ) : (
                <button
                    onClick={() => setOpen(o => !o)}
                    style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, border: `1px solid ${style.border}`, background: style.bg, color: style.text, letterSpacing: "0.06em", cursor: "pointer", textTransform: "uppercase" as const, whiteSpace: "nowrap" as const, lineHeight: 1.6 }}
                    title="Click for source details"
                >
                    {style.label}
                </button>
            )}

            {open && (
                <>
                    {/* Backdrop */}
                    <div
                        style={{ position: "fixed", inset: 0, zIndex: 998 }}
                        onClick={() => setOpen(false)}
                    />
                    {/* Popover */}
                    <div style={{
                        position: "absolute", zIndex: 999, top: "100%", right: 0, left: "auto",
                        marginTop: 4, minWidth: 240, maxWidth: 300, width: "max-content",
                        background: "#FFFFFF", border: "1px solid #E2E8F0",
                        borderRadius: 4, boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                        padding: "14px 16px",
                    }}>
                        {/* Evidence type banner */}
                        <div style={{
                            fontSize: 10, fontWeight: 700, letterSpacing: "0.1em",
                            textTransform: "uppercase" as const, color: style.text,
                            background: style.bg, border: `1px solid ${style.border}`,
                            padding: "3px 8px", borderRadius: 2, marginBottom: 10, display: "inline-block"
                        }}>
                            {style.label}
                        </div>

                        {source ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                <div>
                                    <span style={{ fontSize: 11, fontWeight: 700, color: "#64748B", display: "block", marginBottom: 2 }}>SOURCE</span>
                                    <span style={{ fontSize: 13, fontWeight: 600, color: "#0A192F", lineHeight: 1.4, display: "block" }}>{source.title}</span>
                                </div>
                                <div style={{ display: "flex", gap: 12 }}>
                                    <div>
                                        <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" as const }}>Publisher</span>
                                        <span style={{ fontSize: 12, color: "#334155", display: "block" }}>{source.publisher}</span>
                                    </div>
                                    {source.year && (
                                        <div>
                                            <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" as const }}>Year</span>
                                            <span style={{ fontSize: 12, color: "#334155", display: "block" }}>{source.year}</span>
                                        </div>
                                    )}
                                </div>
                                {tier && (
                                    <div style={{ fontSize: 11, color: "#64748B", background: "#F8FAFC", padding: "4px 8px", borderRadius: 2, border: "1px solid #E2E8F0" }}>
                                        {tierLabels[tier] || tierLabels[4]}
                                    </div>
                                )}
                                {source.geography_scope && (
                                    <div>
                                        <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" as const }}>Coverage</span>
                                        <span style={{ fontSize: 12, color: "#334155", display: "block" }}>{source.geography_scope}</span>
                                    </div>
                                )}
                                {source.methodology_note && (
                                    <div>
                                        <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase" as const }}>Methodology</span>
                                        <span style={{ fontSize: 12, color: "#334155", display: "block", lineHeight: 1.5 }}>{source.methodology_note}</span>
                                    </div>
                                )}
                                {source.url && (
                                    <a
                                        href={source.url} target="_blank" rel="noopener noreferrer"
                                        style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#2563EB", textDecoration: "none", marginTop: 2 }}
                                    >
                                        <ExternalLink size={11} /> View original source
                                    </a>
                                )}
                            </div>
                        ) : (
                            <p style={{ fontSize: 12, color: "#94A3B8", margin: 0 }}>No source metadata available for this indicator.</p>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
