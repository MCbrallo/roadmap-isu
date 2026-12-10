import type { StrategyInputs, ActorType, StrategicObjective, AmbitionLevel, RiskTolerance, LocalizationDepth } from './strategyComposer';
import { resolveCountryDossier } from './dossierResolver';

export function translateScenarioToStrategy(iso3: string, formData: any): StrategyInputs {
    // 1. Determine Actor Type based on desired publics
    let actorType: ActorType = 'space_agency'; // Default
    if (formData.desired_publics) {
        if (formData.desired_publics.includes('policymakers')) {
            actorType = 'government';
        } else if (formData.desired_publics.includes('expert class')) {
            actorType = 'academia';
        } else if (formData.desired_publics.includes('youth') || formData.desired_publics.includes('low-trust communities')) {
            actorType = 'ngo';
        } else if (formData.desired_publics.includes('media')) {
            actorType = 'space_agency';
        }
    }

    // 2. Determine Objective based on message intent
    let objectives: StrategicObjective[] = ['awareness']; // Default
    if (formData.message_intent === 'trust-building') {
        objectives = ['public_trust'];
    } else if (formData.message_intent === 'investment justification') {
        objectives = ['policy_support'];
    } else if (formData.message_intent === 'participation') {
        objectives = ['coalition_building'];
    }

    // 3. Determine Risk Tolerance based on sensitivity level
    let riskTolerance: RiskTolerance = 'balanced';
    if (formData.sensitivity_level === 'contested' || formData.sensitivity_level === 'high sensitivity') {
        riskTolerance = 'conservative';
    } else if (formData.sensitivity_level === 'crisis') {
        riskTolerance = 'bold';
    }
    
    // Explicit override for crisis intent
    if (formData.message_intent === 'crisis communication') {
        objectives = ['awareness'];
        riskTolerance = 'bold';
    }

    // 4. Determine Ambition Level based on number of desired publics
    let ambition: AmbitionLevel = 'standard';
    const numPublics = formData.desired_publics ? formData.desired_publics.length : 0;
    if (numPublics >= 4) {
        ambition = 'transformational';
    } else if (numPublics <= 1) {
        ambition = 'light';
    }

    // 5. Localization depth — derived from the country's real language diversity, not a constant.
    let localization: LocalizationDepth = 'medium';
    try {
        const dossier = resolveCountryDossier(iso3);
        const complexity = dossier?.languages?.delivery_complexity;
        const officialCount = dossier?.languages?.official?.length || 0;
        if (complexity === 'very_high' || complexity === 'high' || officialCount >= 3) localization = 'high';
        else if (complexity === 'low' && officialCount <= 1) localization = 'low';
    } catch { /* keep default */ }

    // 6. Notes / Constraints — only include fields that were actually provided.
    let notes = `Preset: ${formData.preset || 'Custom'}.`;
    if (formData.mission_type) notes += ` Mission: ${formData.mission_type}.`;
    if (formData.desired_publics?.length) notes += ` Targets: ${formData.desired_publics.join(', ')}.`;
    if (formData.channel_constraints?.length) notes += ` Forced Channels: ${formData.channel_constraints.join(', ')}.`;

    return {
        iso3,
        actorType,
        objectives,
        ambition,
        riskTolerance,
        localization,
        notes
    };
}
