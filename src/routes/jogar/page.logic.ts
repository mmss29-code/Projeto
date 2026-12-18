import type {
	CharacterId,
	CombatAttack,
	CombatStats,
	ComboDefinition,
	ElementalEffect,
	HeroProfile,
	ShopCategory,
	ShopItem
} from '$lib/game';

// Perfis base dos personagens: atributos usados por combate, vida máxima e finalizadores.
export const characterDefaults: Record<CharacterId, HeroProfile> = {
	brasa: {
		name: 'Você',
		power: 1.08,
		maxHp: 110,
		defense: 2,
		resistance: 5,
		critChance: 15,
		critMultiplier: 1.5,
		finisherName: 'Você venceu a fase',
		finisherEffect: 'fire',
		finisherSound: 'fire'
	},
	tempestade: {
		name: 'Tempestade',
		power: 1,
		maxHp: 105,
		defense: 3,
		resistance: 10,
		critChance: 18,
		critMultiplier: 1.55,
		finisherName: 'Você venceu a fase',
		finisherEffect: 'electricity',
		finisherSound: 'electricity'
	},
	glacial: {
		name: 'Glacial',
		power: 0.98,
		maxHp: 115,
		defense: 4,
		resistance: 12,
		critChance: 12,
		critMultiplier: 1.7,
		finisherName: 'Você venceu a fase',
		finisherEffect: 'ice',
		finisherSound: 'ice'
	}
};

function createCharacterAttacks(
	id: CharacterId,
	names: [string, string, string, string, string],
	element: Exclude<ElementalEffect, 'physical'>
): CombatAttack[] {
	// Cada personagem recebe o mesmo conjunto estrutural, variando nomes e elemento exclusivo.
	return [
		{
			id: `${id}-quick`,
			name: names[0],
			kind: 'common',
			damage: 25,
			speed: 5,
			range: 3,
			effect: 'physical',
			animation: 'slash',
			sound: 'slash'
		},
		{
			id: `${id}-heavy`,
			name: names[1],
			kind: 'common',
			damage: 50,
			speed: 3,
			range: 2,
			effect: 'physical',
			animation: 'thrust',
			sound: 'impact'
		},
		{
			id: `${id}-defend`,
			name: names[2],
			kind: 'common',
			damage: 6,
			speed: 5,
			range: 1,
			effect: 'physical',
			animation: 'spin',
			sound: 'impact'
		},
		{
			id: `${id}-headbutt`,
			name: names[3],
			kind: 'common',
			damage: 30,
			speed: 2,
			range: 2,
			effect: 'physical',
			animation: 'thrust',
			sound: 'impact'
		},
		{
			id: `${id}-exclusive`,
			name: names[4],
			kind: 'exclusive',
			damage: 75,
			speed: 4,
			range: 5,
			effect: element,
			animation: 'beam',
			sound: element
		}
	];
}

export const defaultAttackLibrary: Record<CharacterId, CombatAttack[]> = {
	brasa: createCharacterAttacks(
		'brasa',
		['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'],
		'fire'
	),
	tempestade: createCharacterAttacks(
		'tempestade',
		['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'],
		'electricity'
	),
	glacial: createCharacterAttacks(
		'glacial',
		['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'],
		'ice'
	)
};

function createDefaultEnemyProfiles(): Record<string, CombatStats> {
	// Gera progressivamente atributos dos encontros de cada fase.
	const profiles: Record<string, CombatStats> = {};
	for (let phase = 1; phase <= 4; phase += 1) {
		profiles[`${phase}-0`] = {
			power: 1 + (phase - 1) * 0.18 + (phase === 4 ? 0.38 : 0),
			defense: phase * (phase === 4 ? 3 : 2),
			resistance: Math.min(50, 8 + (phase - 1) * 7 + (phase === 4 ? 12 : 0)),
			critChance: 5 + phase * 2 + (phase === 4 ? 8 : 0),
			critMultiplier: phase === 4 ? 1.65 : 1.45
		};
	}
	return profiles;
}

function createDefaultCombos(id: CharacterId, attacks: CombatAttack[]): ComboDefinition[] {
	// Combinações básicas e avançadas são formadas pelos primeiros ataques da biblioteca.
	return [
		{
			id: `${id}-combo-basic`,
			name: 'Sequência de Impacto',
			level: 'basic',
			attackIds: [attacks[0].id, attacks[1].id]
		},
		{
			id: `${id}-combo-advanced`,
			name: 'Ritual Elemental',
			level: 'advanced',
			attackIds: [attacks[0].id, attacks[1].id, attacks[2].id]
		}
	];
}

export const defaultComboLibrary: Record<CharacterId, ComboDefinition[]> = {
	brasa: createDefaultCombos('brasa', defaultAttackLibrary.brasa),
	tempestade: createDefaultCombos('tempestade', defaultAttackLibrary.tempestade),
	glacial: createDefaultCombos('glacial', defaultAttackLibrary.glacial)
};

export const defaultEnemyProfiles = createDefaultEnemyProfiles();

// Limites e chances globais: controlam inventário, dificuldade e drops de cura.
export const MAX_HEALING_ITEMS = 8;
export const MAX_DIFFICULTY_LEVEL = 6;
export const HEAL_DROP_BASE_CHANCE = 0.18;
export const HEAL_DROP_PHASE_BONUS = 0.025;
export const HEAL_DROP_ELITE_BONUS = 0.12;
export const HEAL_DROP_BOSS_BONUS = 0.24;
export const shopCategories: ShopCategory[] = ['healing', 'damage', 'health', 'defense'];
export const relicIcons = ['◉', '♣', '◇', '♥'];

// Catálogo da loja: cada item define preço, nível máximo e efeito aplicado na compra.
export const shopItems: ShopItem[] = [
	{
		id: 'healing',
		category: 'healing',
		name: { pt: 'Poção de cura', en: 'Healing potion' },
		description: {
			pt: 'Adiciona 1 cura ao inventário (40/50/75/85 de vida conforme a fase).',
			en: 'Adds 1 healing item (40/50/75/85 health by phase).'
		},
		icon: '✚',
		basePrice: 50,
		priceMultiplier: 1,
		maxLevel: null,
		effect: { type: 'healing', amount: 1 }
	},
	{
		id: 'damage',
		category: 'damage',
		name: { pt: 'Lâmina aprimorada', en: 'Sharpened blade' },
		description: {
			pt: '+5 de dano por ataque. Até 3 níveis.',
			en: '+5 damage per attack. Up to 3 levels.'
		},
		icon: '⚔',
		basePrice: 150,
		priceMultiplier: 1.6,
		maxLevel: 3,
		effect: { type: 'damage', amount: 5 }
	},
	{
		id: 'health',
		category: 'health',
		name: { pt: 'Vitalidade', en: 'Vitality' },
		description: {
			pt: '+20 de vida máxima e restaura totalmente a vida ao comprar. Até 3 níveis.',
			en: '+20 max health and fully restores health on purchase. Up to 3 levels.'
		},
		icon: '♥',
		basePrice: 200,
		priceMultiplier: 1.6,
		maxLevel: 3,
		effect: { type: 'maxHealth', amount: 20, restoreOnPurchase: true }
	},
	{
		id: 'reinforcedArmor1',
		category: 'defense',
		name: { pt: 'Armadura reforçada - Nível 1', en: 'Reinforced armor - Level 1' },
		description: {
			pt: '+5 de força, +15 de vida máxima e -1 de dano recebido.',
			en: '+5 strength, +15 max health and -1 incoming damage.'
		},
		icon: '⬟',
		basePrice: 175,
		priceMultiplier: 1.6,
		maxLevel: 1,
		effect: { type: 'armor', damage: 5, maxHealth: 15, defense: 1 }
	},
	{
		id: 'reinforcedArmor2',
		category: 'defense',
		name: { pt: 'Armadura reforçada - Nível 2', en: 'Reinforced armor - Level 2' },
		description: {
			pt: '+12 de força, +35 de vida máxima e -3 de dano recebido.',
			en: '+12 strength, +35 max health and -3 incoming damage.'
		},
		icon: '⬟',
		basePrice: 300,
		priceMultiplier: 1.8,
		maxLevel: 1,
		effect: { type: 'armor', damage: 12, maxHealth: 35, defense: 3 }
	}
];
