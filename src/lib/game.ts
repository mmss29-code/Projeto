// Tipos compartilhados: definem ataques, personagens, itens da loja e requisitos de fases.
export type AttackKind = 'common' | 'special' | 'exclusive';
export type ElementalEffect = 'physical' | 'fire' | 'electricity' | 'ice' | 'energy' | 'magic';
export type AttackAnimation = 'slash' | 'thrust' | 'burst' | 'spin' | 'beam';
export type AttackSound =
	| 'slash'
	| 'impact'
	| 'fire'
	| 'electricity'
	| 'ice'
	| 'energy'
	| 'magic'
	| 'critical';
export type ComboLevel = 'basic' | 'advanced';
export type CombatAttack = {
	id: string;
	name: string;
	kind: AttackKind;
	damage: number;
	speed: number;
	range: number;
	effect: ElementalEffect;
	animation: AttackAnimation;
	sound: AttackSound;
};
export type ComboDefinition = { id: string; name: string; level: ComboLevel; attackIds: string[] };
export type CombatStats = {
	power: number;
	defense: number;
	resistance: number;
	critChance: number;
	critMultiplier: number;
};
export type HeroProfile = CombatStats & {
	name: string;
	maxHp: number;
	finisherName: string;
	finisherEffect: Exclude<ElementalEffect, 'physical'>;
	finisherSound: AttackSound;
};
export type ShopCategory = 'healing' | 'damage' | 'health' | 'defense';
export type ShopItemId = 'healing' | 'damage' | 'health' | 'reinforcedArmor1' | 'reinforcedArmor2';
export type ShopEffect =
	| { type: 'healing'; amount: number }
	| { type: 'damage'; amount: number }
	| { type: 'maxHealth'; amount: number; restoreOnPurchase: boolean }
	| { type: 'armor'; damage: number; maxHealth: number; defense: number };
export type ShopItem = {
	id: ShopItemId;
	category: ShopCategory;
	name: Record<'pt' | 'en', string>;
	description: Record<'pt' | 'en', string>;
	icon: string;
	basePrice: number;
	priceMultiplier: number;
	maxLevel: number | null;
	effect: ShopEffect;
};
export type PhaseRequirement = {
	label: string;
	complete: boolean;
	kind: 'phase' | 'relic' | 'event';
};

export const characterIds = ['brasa', 'tempestade', 'glacial'] as const;
export type CharacterId = (typeof characterIds)[number];

// Quantidade de cura disponível por fase; fases fora da tabela usam o valor da última fase.
const HEALING_AMOUNTS = [0, 40, 50, 75, 85] as const;

export function healingAmountForPhase(phase: number): number {
	return HEALING_AMOUNTS[phase] ?? HEALING_AMOUNTS[4];
}

export function phaseDamageMultiplier(completedPhases: number): number {
	return 1 + completedPhases * 0.12;
}

// Retorna os nomes dos ataques na linguagem ativa.
export function localizedAttackNames(
	language: 'pt' | 'en'
): [string, string, string, string, string] {
	return language === 'pt'
		? ['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial']
		: ['Kick', 'Punch combo', 'Defend', 'Headbutt', 'Special strike'];
}
