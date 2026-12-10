import { CountryMinimumProfile, ChannelSuitabilitySection, ChannelScore } from "./dossierTypes";

export function generateAlgorithmicChannelSuitability(profile: CountryMinimumProfile): ChannelSuitabilitySection {
    let shortVideo: ChannelScore = 'low';
    let broadcastTv: ChannelScore = 'low';
    let radio: ChannelScore = 'low';
    let socialMedia: ChannelScore = 'low';
    let printOffline: ChannelScore = 'low';
    let policyBriefing: ChannelScore = 'low';
    let communityLed: ChannelScore = 'low';
    let schoolUniversity: ChannelScore = 'low';

    const internetPct = profile.internet.users_pct || 0;
    const pressFreedom = profile.communication_environment?.press_freedom_score || 0;
    const mediaTrust = profile.trust?.media_trust || 'unknown';
    const stateTrust = profile.trust?.institutional_trust || 'unknown';
    const isUrban = profile.demographics?.urban_rural_split?.toLowerCase().includes('mostly urban') || (profile.population.urbanization_pct && profile.population.urbanization_pct > 60);

    const caveats: string[] = [];
    const basis: string[] = [];

    // Internet constraints
    if (internetPct > 80) {
        shortVideo = 'high';
        socialMedia = 'high';
        basis.push(`High internet penetration (${internetPct}%) supports digital-first channels.`);
    } else if (internetPct > 50) {
        shortVideo = 'medium';
        socialMedia = 'medium';
        basis.push(`Moderate internet penetration (${internetPct}%) suggests blended digital/traditional approach.`);
    } else {
        radio = 'high';
        printOffline = 'high';
        basis.push(`Low internet penetration (${internetPct}%) requires offline/broadcast prioritization.`);
        caveats.push("Digital campaigns will likely miss rural or marginalized demographics.");
    }

    // Media & Trust constraints
    if (pressFreedom < 50 || mediaTrust === 'low') {
        broadcastTv = 'low';
        printOffline = 'low';
        communityLed = 'high';
        basis.push("Low press freedom or media trust suggests reliance on community or proxy-led communication.");
        caveats.push("State-aligned broadcasts may suffer from low public credibility.");
    } else {
        broadcastTv = 'high';
        schoolUniversity = 'high';
    }

    if (stateTrust === 'high') {
        policyBriefing = 'high';
    } else {
        policyBriefing = 'medium';
        caveats.push("Direct government messaging might face skepticism.");
    }

    // Urban/Rural logic
    if (isUrban) {
        broadcastTv = broadcastTv === 'low' ? 'low' : 'high';
    } else if (internetPct <= 50) {
        radio = 'high';
        communityLed = 'high';
    }

    // Always fallback
    schoolUniversity = 'medium';
    if (communityLed === 'low') communityLed = 'medium';

    const scoring: Record<string, ChannelScore> = {
        short_video: shortVideo,
        broadcast_tv: broadcastTv,
        radio: radio,
        social_media: socialMedia,
        print_offline: printOffline,
        policy_briefing: policyBriefing,
        community_led: communityLed,
        school_university: schoolUniversity
    };

    // Calculate top channels
    const scoreMap = { 'high': 3, 'medium': 2, 'low': 1, 'not_applicable': 0 };
    const sorted = Object.entries(scoring).sort((a, b) => scoreMap[b[1] as ChannelScore] - scoreMap[a[1] as ChannelScore]);
    const topChannels = sorted.slice(0, 3).map(s => s[0]);

    return {
        short_video: shortVideo,
        broadcast_tv: broadcastTv,
        radio,
        social_media: socialMedia,
        print_offline: printOffline,
        policy_briefing: policyBriefing,
        community_led: communityLed,
        school_university: schoolUniversity,
        model_basis: "Algorithmically modeled from structural indicators (" + basis.join(' ') + ")",
        top_channels: topChannels,
        caveats,
        confidence: 'limited' // Because it's a proxy model, not direct survey
    };
}
