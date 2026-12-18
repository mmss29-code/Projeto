import type { ElementalEffect, PhaseRequirement } from '$lib/game';
import { phaseRewards, phases } from './page.data';

// Verifica desbloqueios: fases 1–4 dependem do maior nível alcançado; fase 5 exige chefe e relíquias.
export function isPhaseUnlocked(
	phase: number,
	highestUnlocked: number,
	completedPhases: Set<number>,
	relics: Set<number>
) {
	if (phase >= 1 && phase <= 4) return phase <= highestUnlocked;
	return phase === 5 && completedPhases.has(4) && relics.size === phaseRewards.length;
}

export function isPhaseCompleted(
	phase: number,
	completedPhases: Set<number>,
	boatCompleted: boolean
) {
	return phase === 5 ? boatCompleted : completedPhases.has(phase);
}

// Resolve o nome exibido da fase conforme idioma e trata a fase final como título do barco.
export function getPhaseName(
	phase: number,
	currentLanguage: 'pt' | 'en',
	translationsForLanguage: { boatTitle: string }
) {
	return phase === 5 ? translationsForLanguage.boatTitle : phases[phase - 1].name[currentLanguage];
}

export function getPhaseRequirements(
	phase: number,
	completedPhases: Set<number>,
	relics: Set<number>,
	translationsForLanguage: {
		phaseRequirement: (phase: number) => string;
		phaseFiveRelicsRequirement: string;
	}
): PhaseRequirement[] {
	// Monta os requisitos apresentados no mapa: fase anterior para 2–4 e fase/reliquias para 5.
	if (phase === 1) return [];
	if (phase <= 4) {
		return [
			{
				label: translationsForLanguage.phaseRequirement(phase - 1),
				complete: completedPhases.has(phase - 1),
				kind: 'phase'
			}
		];
	}
	if (phase === 5) {
		return [
			{
				label: translationsForLanguage.phaseRequirement(4),
				complete: completedPhases.has(4),
				kind: 'phase'
			},
			{
				label: translationsForLanguage.phaseFiveRelicsRequirement,
				complete: relics.size === phaseRewards.length,
				kind: 'relic'
			}
		];
	}
	return [];
}

export function effectLabel(
	effect: ElementalEffect,
	translationsForLanguage: Record<ElementalEffect, string>
) {
	return translationsForLanguage[effect];
}

export function getDifficultyLevel(
	phase: number,
	defeatedEnemyCount: number,
	completedPhaseCount: number,
	maxDifficultyLevel: number
) {
	// O progresso acumulado aumenta o nível a cada cinco pontos de avanço.
	const progress = defeatedEnemyCount + completedPhaseCount + Math.max(0, phase - 1);
	return Math.min(maxDifficultyLevel, 1 + Math.floor(progress / 5));
}

export function getPlayerMaxHp(
	phase: number,
	baseMaxHp: number,
	difficultyLevel: number,
	maxHealthBonus: number
) {
	// Vida máxima cresce por fase, por marcos de dificuldade e por melhorias compradas.
	const phaseIncrease = 1 + (phase - 1) * 0.12;
	return (
		Math.round(baseMaxHp * phaseIncrease) +
		Math.floor((difficultyLevel - 1) / 2) * 5 +
		maxHealthBonus
	);
}

export function enemyMaxHp(phase: number, difficultyLevel: number) {
	// Seleciona a base por fase e aplica o crescimento percentual da dificuldade.
	const miniBossBase = [95, 125, 160][phase - 1] ?? 210;
	const bossBase = 230;
	const baseHealth = phase === 4 ? bossBase : miniBossBase;
	return Math.round(baseHealth * (1 + (difficultyLevel - 1) * 0.055));
}
