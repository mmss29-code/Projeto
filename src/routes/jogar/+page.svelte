<script lang="ts">
	import { onMount } from 'svelte';

	type AttackKind = 'common' | 'special' | 'exclusive';
	type ElementalEffect = 'physical' | 'fire' | 'electricity' | 'ice' | 'energy' | 'magic';
	type AttackAnimation = 'slash' | 'thrust' | 'burst' | 'spin' | 'beam';
	type AttackSound = 'slash' | 'impact' | 'fire' | 'electricity' | 'ice' | 'energy' | 'magic' | 'critical';
	type ComboLevel = 'basic' | 'advanced';
	type CombatAttack = {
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
	type ComboDefinition = { id: string; name: string; level: ComboLevel; attackIds: string[] };
	type CombatStats = { power: number; defense: number; resistance: number; critChance: number; critMultiplier: number };
	type HeroProfile = CombatStats & {
		name: string;
		maxHp: number;
		finisherName: string;
		finisherEffect: Exclude<ElementalEffect, 'physical'>;
		finisherSound: AttackSound;
	};
	type ShopCategory = 'healing' | 'damage' | 'health' | 'defense';
	type ShopItemId = 'healing' | 'damage' | 'health' | 'reinforcedArmor1' | 'reinforcedArmor2';
	type ShopEffect =
		| { type: 'healing'; amount: number }
		| { type: 'damage'; amount: number }
		| { type: 'maxHealth'; amount: number; restoreOnPurchase: boolean }
		| { type: 'armor'; damage: number; maxHealth: number; defense: number };
	type ShopItem = {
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
	type PhaseRequirement = {
		label: string;
		complete: boolean;
		kind: 'phase' | 'relic' | 'event';
	};
	const characterIds = ['brasa', 'tempestade', 'glacial'] as const;
	type CharacterId = (typeof characterIds)[number];
	const characterDefaults: Record<CharacterId, HeroProfile> = {
		brasa: {
				name: 'Você', power: 1.08, maxHp: 110, defense: 2, resistance: 5, critChance: 15, critMultiplier: 1.5,
				finisherName: 'Você venceu a fase', finisherEffect: 'fire', finisherSound: 'fire'
		},
		tempestade: {
			name: 'Tempestade', power: 1, maxHp: 105, defense: 3, resistance: 10, critChance: 18, critMultiplier: 1.55,
				finisherName: 'Você venceu a fase', finisherEffect: 'electricity', finisherSound: 'electricity'
		},
		glacial: {
			name: 'Glacial', power: .98, maxHp: 115, defense: 4, resistance: 12, critChance: 12, critMultiplier: 1.7,
				finisherName: 'Você venceu a fase', finisherEffect: 'ice', finisherSound: 'ice'
		}
	};

	function createCharacterAttacks(id: CharacterId, names: [string, string, string, string, string], element: Exclude<ElementalEffect, 'physical'>): CombatAttack[] {
		return [
			{ id: `${id}-quick`, name: names[0], kind: 'common', damage: 25, speed: 5, range: 3, effect: 'physical', animation: 'slash', sound: 'slash' },
			{ id: `${id}-heavy`, name: names[1], kind: 'common', damage: 50, speed: 3, range: 2, effect: 'physical', animation: 'thrust', sound: 'impact' },
			{ id: `${id}-defend`, name: names[2], kind: 'common', damage: 6, speed: 5, range: 1, effect: 'physical', animation: 'spin', sound: 'impact' },
			{ id: `${id}-headbutt`, name: names[3], kind: 'common', damage: 30, speed: 2, range: 2, effect: 'physical', animation: 'thrust', sound: 'impact' },
			{ id: `${id}-exclusive`, name: names[4], kind: 'exclusive', damage: 75, speed: 4, range: 5, effect: element, animation: 'beam', sound: element }
		];
	}

	const defaultAttackLibrary: Record<CharacterId, CombatAttack[]> = {
		brasa: createCharacterAttacks('brasa', ['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'], 'fire'),
		tempestade: createCharacterAttacks('tempestade', ['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'], 'electricity'),
		glacial: createCharacterAttacks('glacial', ['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'], 'ice')
	};

	function createDefaultCombos(id: CharacterId, attacks: CombatAttack[]): ComboDefinition[] {
		return [
			{ id: `${id}-combo-basic`, name: 'Sequência de Impacto', level: 'basic', attackIds: [attacks[0].id, attacks[1].id] },
			{ id: `${id}-combo-advanced`, name: 'Ritual Elemental', level: 'advanced', attackIds: [attacks[0].id, attacks[1].id, attacks[2].id] }
		];
	}

	const defaultComboLibrary: Record<CharacterId, ComboDefinition[]> = {
		brasa: createDefaultCombos('brasa', defaultAttackLibrary.brasa),
		tempestade: createDefaultCombos('tempestade', defaultAttackLibrary.tempestade),
		glacial: createDefaultCombos('glacial', defaultAttackLibrary.glacial)
	};

	function createDefaultEnemyProfiles(): Record<string, CombatStats> {
		const profiles: Record<string, CombatStats> = {};
		for (let phase = 1; phase <= 4; phase += 1) {
			profiles[`${phase}-0`] = {
				power: 1 + (phase - 1) * .18 + (phase === 4 ? .38 : 0),
				defense: phase * (phase === 4 ? 3 : 2),
				resistance: Math.min(50, 8 + (phase - 1) * 7 + (phase === 4 ? 12 : 0)),
				critChance: 5 + phase * 2 + (phase === 4 ? 8 : 0),
				critMultiplier: phase === 4 ? 1.65 : 1.45
			};
		}
		return profiles;
	}

	const defaultEnemyProfiles = createDefaultEnemyProfiles();
	const MAX_HEALING_ITEMS = 8;
	const MAX_DIFFICULTY_LEVEL = 6;
	const HEAL_DROP_BASE_CHANCE = .18;
	const HEAL_DROP_PHASE_BONUS = .025;
	const HEAL_DROP_ELITE_BONUS = .12;
	const HEAL_DROP_BOSS_BONUS = .24;
	const HEALING_AMOUNTS = [0, 40, 50, 75, 85];
	function healingAmountForPhase(phase: number) {
		return HEALING_AMOUNTS[phase] ?? HEALING_AMOUNTS[4];
	}
	const shopItems: ShopItem[] = [
		{
			id: 'healing', category: 'healing',
			name: { pt: 'Poção de cura', en: 'Healing potion' },
			description: { pt: `Adiciona 1 cura ao inventário (40/50/75/85 de vida conforme a fase).`, en: `Adds 1 healing item (40/50/75/85 health by phase).` },
			icon: '✚', basePrice: 50, priceMultiplier: 1, maxLevel: null, effect: { type: 'healing', amount: 1 }
		},
		{
			id: 'damage', category: 'damage',
			name: { pt: 'Lâmina aprimorada', en: 'Sharpened blade' },
			description: { pt: '+5 de dano por ataque. Até 3 níveis.', en: '+5 damage per attack. Up to 3 levels.' },
			icon: '⚔', basePrice: 150, priceMultiplier: 1.6, maxLevel: 3, effect: { type: 'damage', amount: 5 }
		},
		{
			id: 'health', category: 'health',
			name: { pt: 'Vitalidade', en: 'Vitality' },
			description: { pt: '+20 de vida máxima e restaura totalmente a vida ao comprar. Até 3 níveis.', en: '+20 max health and fully restores health on purchase. Up to 3 levels.' },
			icon: '♥', basePrice: 200, priceMultiplier: 1.6, maxLevel: 3, effect: { type: 'maxHealth', amount: 20, restoreOnPurchase: true }
		},
		{
			id: 'reinforcedArmor1', category: 'defense',
			name: { pt: 'Armadura reforçada - Nível 1', en: 'Reinforced armor - Level 1' },
			description: { pt: '+5 de força, +15 de vida máxima e -1 de dano recebido.', en: '+5 strength, +15 max health and -1 incoming damage.' },
			icon: '⬟', basePrice: 175, priceMultiplier: 1.6, maxLevel: 1, effect: { type: 'armor', damage: 5, maxHealth: 15, defense: 1 }
		},
		{
			id: 'reinforcedArmor2', category: 'defense',
			name: { pt: 'Armadura reforçada - Nível 2', en: 'Reinforced armor - Level 2' },
			description: { pt: '+12 de força, +35 de vida máxima e -3 de dano recebido.', en: '+12 strength, +35 max health and -3 incoming damage.' },
			icon: '⬟', basePrice: 300, priceMultiplier: 1.8, maxLevel: 1, effect: { type: 'armor', damage: 12, maxHealth: 35, defense: 3 }
		}
	];
	const shopCategories: ShopCategory[] = ['healing', 'damage', 'health', 'defense'];
	const relicIcons = ['◉', '♣', '◇', '♥'];

	let screen: 'story' | 'map' | 'battle' | 'store' | 'relics' | 'boat' | 'result' = 'story';
	let selectedPhase = 1;
	let unlockedPhase = 1;
	let completedPhase = 0;
	let phaseIntro = false;
	let journeyStarting = false;
	let resultType: 'victory' | 'loss' | null = null;
	let enemyIndex = 0;
	let playerHp = 100;
	let enemyHp = 80;
	let language: 'pt' | 'en' = 'pt';
	let battleMessageKey: 'choose' | 'victory' | 'damaged' | 'healed' = 'choose';
	let lastEnemyAttackIndex = 0;
	let enemyAttackDamage = 0;
	let healAmount = 0;
	let healingItems = 0;
	let score = 0;
	let defeatedEnemyCount = 0;
	let completedPhaseCount = 0;
	let rewardedEncounters = new Set<string>();
	let rewardedPhases = new Set<number>();
	let collectedRelics = new Set<number>();
	let altarSlots: (number | null)[] = [null, null, null, null];
	let selectedAltarRelic: number | null = null;
	let relicEventStarted = false;
	let relicActivationStarted = false;
	let relicActivationComplete = false;
	let relicEventCompleted = false;
	let phaseFiveJustUnlocked = false;
	let altarMessage = '';
	let boatSlots: (number | null)[] = [null, null, null, null];
	let selectedBoatRelic: number | null = null;
	let boatActivation = false;
	let boatPuzzleCompleted = false;
	let boatMessage = '';
	let shopPurchasedLevels: Record<ShopItemId, number> = { healing: 0, damage: 0, health: 0, reinforcedArmor1: 0, reinforcedArmor2: 0 };
	let damageBonus = 0;
	let maxHealthBonus = 0;
	let defenseBonus = 0;
	let purchaseLock = false;
	let shopNotice = '';
	let shopNoticeTimer: ReturnType<typeof setTimeout> | null = null;
	let lastPurchasedItem: ShopItemId | null = null;
	let shopScoreAnimating = false;
	let feedbackMessage = '';
	let pointsGainMessage = '';
	let feedbackTimer: ReturnType<typeof setTimeout> | null = null;
	let pointsGainTimer: ReturnType<typeof setTimeout> | null = null;
	let specialEnergy = 0;
	const maxSpecialAttacksPerPhase = 2;
	let specialUsesRemaining = maxSpecialAttacksPerPhase;
	let exclusiveUsesRemaining = 2;
	const playerCharacter: CharacterId = 'brasa';
	const heroProfiles: Record<CharacterId, HeroProfile> = characterDefaults;
	const enemyProfiles = defaultEnemyProfiles;
	const attackLibrary: Record<CharacterId, CombatAttack[]> = defaultAttackLibrary;
	const comboLibrary: Record<CharacterId, ComboDefinition[]> = defaultComboLibrary;
	let activeAttack: CombatAttack = defaultAttackLibrary.brasa[0];
	let comboSequence: string[] = [];
	let comboResetTimer: ReturnType<typeof setTimeout> | null = null;
	let comboName = '';
	let comboFx = false;
	let comboFollowupFx = false;
	let attackDurationMs = 560;
	let lastAttackCritical = false;
	let enemyCriticalFx = false;
	let lastDamageDealt = 0;
	let criticalFx = false;
	let finisherActive = false;
	let actionAnimating = false;
	let playerAttackFx = false;
	let enemyAttackFx = false;
	let playerHitFx = false;
	let enemyHitFx = false;
	let enemyDefeatedFx = false;
	let bossDefeatedFx = false;
	let playerDefeatedFx = false;

	onMount(() => {
		const savedLanguage = localStorage.getItem('dark-island-language');
		if (savedLanguage === 'pt' || savedLanguage === 'en') language = savedLanguage;
	});

	function setLanguage(nextLanguage: 'pt' | 'en') {
		if (nextLanguage === language) return;
		language = nextLanguage;
		localStorage.setItem('dark-island-language', nextLanguage);
		feedbackMessage = '';
		shopNotice = '';
		altarMessage = '';
		boatMessage = '';
		if (feedbackTimer) clearTimeout(feedbackTimer);
		if (shopNoticeTimer) clearTimeout(shopNoticeTimer);
		feedbackTimer = null;
		shopNoticeTimer = null;
	}

	const translations = {
		pt: {
			pageTitle: 'Ilha Sombria - Jogo',
			storyTitle: 'Sua história começa aqui',
			story1: 'Após uma forte tempestade, você desperta na praia de uma ilha, durante a noite, próximo aos destroços de um naufrágio. Desorientado, percebe que está sozinho e não consegue encontrar nenhum sinal da tripulação. Ao observar o ambiente, percebe que está em uma ilha cercada por uma vegetação densa. Ao som de animais noturnos, os movimentos entre as árvores e ruídos vindos da floresta criam uma sensação constante de perigo.',
			story2: 'Enquanto explora a praia, você encontra marcas de pegadas que seguem em direção à floresta e alguns vestígios de uma embarcação. Ao entrar na floresta, você descobre que a ilha está sob o controle de quatro mestres, cada um dominando um território e protegendo um artefato essencial para colocar a embarcação em funcionamento.',
			mission: 'Sua missão é:',
			missionItems: ['Explorar a ilha', 'Enfrentar os quatro mestres e sobreviver aos perigos', 'Recuperar os quatro artefatos necessários para utilizar o barco', 'Chegar à embarcação e fugir da ilha'],
			back: 'Voltar', next: 'Avançar', mapTitle: 'Mapa da Ilha Sombria', mapImageAlt: 'Ilha Sombria sob o céu noturno', selectedPhase: 'Fase selecionada',
			phaseLocked: 'Fase bloqueada', phaseUnlocked: 'Fase disponível', phaseRequirementTitle: 'Requisitos para desbloquear',
			phaseRequirement: (phase: number) => `Concluir a Fase ${phase}`,
			phaseCompletedStatus: 'Concluída', phasePendingStatus: 'Pendente',
			phaseLockExplanation: 'Conclua os requisitos acima para liberar esta fase.',
			phaseAvailableFromStart: 'Disponível desde o início da jornada.',
			phaseFiveRelicsRequirement: 'Recuperar as quatro relíquias',
			phaseFiveAltarRequirement: 'Encaixar as relíquias e ativar o altar',
			phaseUnlockedNotice: (phase: number, name: string) => `Nova fase desbloqueada! Fase ${phase} disponível: ${name}.`,
			difficulty: 'Dificuldade', start: 'Iniciar a jornada', home: 'Home', phase: 'Fase',
			phaseCompleted: 'Fase concluída!', advancing: 'Avançando para a fase', continuePhase: 'Continuar para a próxima fase', you: 'Você',
			attack: 'Atacar', quickAttack: 'Rápido', strongAttack: 'Forte', specialAttack: 'Especial',
			specialEnergy: 'Energia especial', specialUses: 'Usos', exclusiveUses: 'Usos exclusivos',
			common: 'Comum', special: 'Especial', exclusive: 'Exclusivo', damage: 'Dano', speed: 'Velocidade', range: 'Alcance',
			criticalHit: 'ACERTO CRÍTICO!', enemyCritical: 'CRÍTICO DO INIMIGO!', comboHit: 'COMBO!', finisherLabel: 'FINALIZAÇÃO', winner: 'Vencedor',
			physical: 'Físico', fire: 'Fogo', electricity: 'Eletricidade', ice: 'Gelo', energy: 'Energia', magic: 'Magia',
			slash: 'Corte', thrust: 'Estocada', burst: 'Explosão', spin: 'Giro', beam: 'Rajada',
			slashSound: 'Lâmina', impactSound: 'Impacto', criticalSound: 'Crítico',
			heal: 'Curar', backMap: 'Voltar ao mapa', victory: 'Vitória', score: 'Pontuação',
			difficultyNames: ['Muito fácil', 'Fácil', 'Normal', 'Difícil', 'Muito difícil', 'Extremo'],
			pointsEarned: (points: number) => `+${points} pontos!`,
			healingCollected: (count: number) => `Cura coletada! Quantidade disponível: ${count}.`,
			difficultyIncreased: (level: number, name: string) => `Dificuldade aumentada: Nível ${level} - ${name}.`,
			victoryText: 'Parabéns! Você venceu os inimigos, reuniu os quatro artefatos e fugiu da ilha.',
			loss: 'Derrota', lossText: 'Você perdeu! Mais sorte da próxima vez. O que quer fazer agora?',
			backHome: 'Voltar para a home', chooseAction: 'Escolha sua ação.',
			enemy: 'Inimigo', miniBoss: 'Mini-chefe', boss: 'Chefe final', encounter: 'Confronto',
			miniBossDefeated: 'Mini-chefe derrotado!', bossDefeated: 'Chefe final derrotado!', playerDefeated: 'Você foi derrotado!',
			reward: 'Recompensa', currentScore: 'Pontuação atual', currentDifficulty: 'Dificuldade atual',
			phaseScore: (points: number) => `Bônus de fase: +${points} pontos!`,
			phaseRewardDescription: 'Relíquia recuperada para avançar na jornada.',
			journeyBegins: 'A jornada começa agora',
			phasePresentation: 'Prepare-se para o próximo desafio',
			healUnavailable: 'Você não tem curas disponíveis.',
			shopTitle: 'Loja da Jornada',
			shopSubtitle: 'Prepare-se para o próximo desafio.',
			shopBalance: 'Pontos disponíveis',
			shopPhase: (phase: number, name: string) => `Fase ${phase} concluída · ${name}`,
			buy: 'Comprar',
			continueJourney: 'Continuar Jornada',
			insufficientFunds: 'Pontos insuficientes',
			inventoryFull: 'Inventário de curas cheio',
			maxUpgrades: 'Nível máximo adquirido',
			purchaseSuccess: (name: string) => `${name} adquirido!`,
			shopHealingCount: (purchased: number, available: number, max: number) => `Compradas na loja: ${purchased} · No inventário: ${available}/${max}`,
			shopUpgradeCount: (purchased: number, max: number) => `Níveis comprados: ${purchased}/${max}`,
			level: 'Nível',
			shopCategories: { healing: 'Cura', damage: 'Dano', health: 'Vida', defense: 'Defesa' },
			relicsTitle: 'As quatro relíquias',
			relicsIntro: 'As relíquias recuperadas despertam o antigo altar.',
			relicsInstruction: 'Selecione uma relíquia e encaixe-a no espaço correspondente.',
			relicPlaced: 'Relíquia encaixada',
			socketEmpty: 'Encaixe vazio',
			relicSlotLabels: ['Bacia das marés', 'Santuário das raízes', 'Câmara abissal', 'Altar do coração'],
			wrongRelicSocket: 'Esta relíquia pertence a outro encaixe.',
			relicActivation: 'As quatro relíquias foram reunidas!',
			relicsContinue: 'Levar as relíquias ao barco',
			boatTitle: 'Fase 5 — Embarcação de fuga',
			boatIntro: 'A cabine guarda o mecanismo que pode tirar você da ilha.',
			boatInstruction: 'Selecione cada relíquia e coloque-a no compartimento indicado.',
			boatSlotLabels: ['Bateria principal', 'Módulo de navegação', 'Ignição', 'Controle de propulsão'],
			boatWrongSlot: 'Esse item não corresponde a este compartimento.',
			boatActivation: 'O mecanismo desperta. O barco está pronto!',
			escapeInProgress: 'O barco parte rumo ao horizonte...',
			escapeTitle: 'Você conseguiu fugir da ilha!',
			language: 'Idioma', portuguese: 'Português', english: 'English'
		},
		en: {
			pageTitle: 'Dark Island - Game',
			storyTitle: 'Your story begins here',
			story1: 'After a powerful storm, you wake up on an island beach at night, near the wreckage of a shipwreck. Disoriented, you realize you are alone and cannot find any sign of the crew. Looking around, you see an island surrounded by dense vegetation. To the sound of nocturnal animals, movements among the trees and noises from the forest create a constant feeling of danger.',
			story2: 'While exploring the beach, you find footprints leading toward the forest and remains of a vessel. Entering the forest, you discover that the island is controlled by four masters, each ruling a territory and guarding an artifact needed to get the boat working.',
			mission: 'Your mission:',
			missionItems: ['Explore the island', 'Face the four masters and survive the dangers', 'Recover the four artifacts needed to operate the boat', 'Reach the vessel and escape the island'],
			back: 'Back', next: 'Continue', mapTitle: 'Map of the Dark Island', mapImageAlt: 'Dark Island beneath the night sky', selectedPhase: 'Selected phase',
			phaseLocked: 'Phase locked', phaseUnlocked: 'Phase available', phaseRequirementTitle: 'Unlock requirements',
			phaseRequirement: (phase: number) => `Complete Phase ${phase}`,
			phaseCompletedStatus: 'Completed', phasePendingStatus: 'Pending',
			phaseLockExplanation: 'Complete the requirements above to unlock this phase.',
			phaseAvailableFromStart: 'Available from the start of the journey.',
			phaseFiveRelicsRequirement: 'Recover all four relics',
			phaseFiveAltarRequirement: 'Place the relics and activate the altar',
			phaseUnlockedNotice: (phase: number, name: string) => `New phase unlocked! Phase ${phase} is available: ${name}.`,
			difficulty: 'Difficulty', start: 'Start the journey', home: 'Home', phase: 'Phase',
			phaseCompleted: 'Phase completed!', advancing: 'Advancing to phase', continuePhase: 'Continue to the next phase', you: 'You',
			attack: 'Attack', quickAttack: 'Quick', strongAttack: 'Heavy', specialAttack: 'Special',
			specialEnergy: 'Special energy', specialUses: 'Uses', exclusiveUses: 'Exclusive uses',
			common: 'Common', special: 'Special', exclusive: 'Exclusive', damage: 'Damage', speed: 'Speed', range: 'Range',
			criticalHit: 'CRITICAL HIT!', enemyCritical: 'ENEMY CRITICAL!', comboHit: 'COMBO!', finisherLabel: 'FINISHER', winner: 'Winner',
			physical: 'Physical', fire: 'Fire', electricity: 'Electricity', ice: 'Ice', energy: 'Energy', magic: 'Magic',
			slash: 'Slash', thrust: 'Thrust', burst: 'Burst', spin: 'Spin', beam: 'Blast',
			slashSound: 'Blade', impactSound: 'Impact', criticalSound: 'Critical',
			heal: 'Heal', backMap: 'Back to map', victory: 'Victory', score: 'Score',
			difficultyNames: ['Very easy', 'Easy', 'Normal', 'Hard', 'Very hard', 'Extreme'],
			pointsEarned: (points: number) => `+${points} points!`,
			healingCollected: (count: number) => `Healing item collected! Available: ${count}.`,
			difficultyIncreased: (level: number, name: string) => `Difficulty increased: Level ${level} - ${name}.`,
			victoryText: 'Congratulations! You defeated the enemies, recovered all four artifacts, and escaped the island.',
			loss: 'Defeat', lossText: 'You lost! Better luck next time. What would you like to do now?',
			backHome: 'Back to home', chooseAction: 'Choose your action.',
			enemy: 'Enemy', miniBoss: 'Mini-boss', boss: 'Final boss', encounter: 'Encounter',
			miniBossDefeated: 'Mini-boss defeated!', bossDefeated: 'Final boss defeated!', playerDefeated: 'You were defeated!',
			reward: 'Reward', currentScore: 'Current score', currentDifficulty: 'Current difficulty',
			phaseScore: (points: number) => `Phase bonus: +${points} points!`,
			phaseRewardDescription: 'Relic recovered to continue the journey.',
			journeyBegins: 'The journey begins now',
			phasePresentation: 'Prepare for the next challenge',
			healUnavailable: 'You have no healing items available.',
			shopTitle: 'Journey Shop',
			shopSubtitle: 'Prepare for the next challenge.',
			shopBalance: 'Available points',
			shopPhase: (phase: number, name: string) => `Phase ${phase} completed · ${name}`,
			buy: 'Buy',
			continueJourney: 'Continue Journey',
			insufficientFunds: 'Not enough points',
			inventoryFull: 'Healing inventory is full',
			maxUpgrades: 'Maximum level reached',
			purchaseSuccess: (name: string) => `${name} purchased!`,
			shopHealingCount: (purchased: number, available: number, max: number) => `Bought: ${purchased} · In inventory: ${available}/${max}`,
			shopUpgradeCount: (purchased: number, max: number) => `Upgrades bought: ${purchased}/${max}`,
			level: 'Level',
			shopCategories: { healing: 'Healing', damage: 'Damage', health: 'Health', defense: 'Defense' },
			relicsTitle: 'The Four Relics',
			relicsIntro: 'The recovered relics awaken the ancient altar.',
			relicsInstruction: 'Select a relic and place it in its matching socket.',
			relicPlaced: 'Relic placed',
			socketEmpty: 'Empty socket',
			relicSlotLabels: ['Tide Basin', 'Root Shrine', 'Abyssal Chamber', 'Heart Altar'],
			wrongRelicSocket: 'This relic belongs in a different socket.',
			relicActivation: 'The four relics have been reunited!',
			relicsContinue: 'Bring the relics aboard',
			boatTitle: 'Phase 5 — Escape Vessel',
			boatIntro: 'The cabin holds the mechanism that can get you off the island.',
			boatInstruction: 'Select each relic and place it in the indicated compartment.',
			boatSlotLabels: ['Main battery', 'Navigation module', 'Ignition', 'Propulsion control'],
			boatWrongSlot: 'That item does not belong in this compartment.',
			boatActivation: 'The mechanism awakens. The boat is ready!',
			escapeInProgress: 'The boat sails toward the horizon...',
			escapeTitle: 'You escaped the island!',
			language: 'Language', portuguese: 'Portuguese', english: 'English'
		}
	};

	const phases = [
		{
			name: { pt: 'Praia dos Naufrágios', en: 'Shipwreck Beach' },
			enemies: {
				pt: ['Mini-Chefe Guardião do Naufrágio'],
				en: ['Wreck Guardian Mini-Boss']
			},
			attacks: {
				pt: ['Maré do Naufrágio'],
				en: ['Wreck Tide']
			},
			visuals: ['guardian'],
			attackPower: [5]
		},
		{
			name: { pt: 'Pântano das Sombras', en: 'Shadow Swamp' },
			enemies: {
				pt: ['Mini-Chefe Mestre das Raízes'],
				en: ['Root Master Mini-Boss']
			},
			attacks: {
				pt: ['Prisão de Raízes'],
				en: ['Root Prison']
			},
			visuals: ['root-master'],
			attackPower: [7]
		},
		{
			name: { pt: 'Cavernas de Cristal', en: 'Crystal Caverns' },
			enemies: {
				pt: ['Mini-Chefe Mestre da Água'],
				en: ['Water Master Mini-Boss']
			},
			attacks: {
				pt: ['Maré Devastadora'],
				en: ['Crushing Tide']
			},
			visuals: ['water-master'],
			attackPower: [9]
		},
		{
			name: { pt: 'O Castelo Sombrio', en: 'The Dark Castle' },
			enemies: {
				pt: ['Boss Final Soberano das Sombras'],
				en: ['Shadow Sovereign Final Boss']
			},
			attacks: {
				pt: ['Eclipse Final'],
				en: ['Final Eclipse']
			},
			visuals: ['sovereign'],
			attackPower: [12]
		}
	];

	const phaseRewards = [
		{
			name: { pt: 'Bateria principal', en: 'Main battery' },
			description: { pt: 'Objeto do barco conquistado na Fase 1.', en: 'Boat component conquered in Phase 1.' }
		},
		{
			name: { pt: 'Módulo de navegação', en: 'Navigation module' },
			description: { pt: 'Objeto do barco conquistado na Fase 2.', en: 'Boat component conquered in Phase 2.' }
		},
		{
			name: { pt: 'Ignição', en: 'Ignition' },
			description: { pt: 'Objeto do barco conquistado na Fase 3.', en: 'Boat component conquered in Phase 3.' }
		},
		{
			name: { pt: 'Controle de propulsão do barco', en: 'Boat propulsion control' },
			description: { pt: 'Objeto do barco conquistado na Fase 4.', en: 'Boat component conquered in Phase 4.' }
		}
	];

	$: t = translations[language];
	$: activeCombatPhase = phases[Math.min(selectedPhase, phases.length) - 1];
	$: enemyVisual = activeCombatPhase.visuals[enemyIndex];
	$: enemyAttackName = activeCombatPhase.attacks[language][lastEnemyAttackIndex];
	$: battleMessage = battleMessageKey === 'choose'
		? t.chooseAction
		: battleMessageKey === 'victory'
			? (language === 'pt' ? `Vitória! Próximo inimigo: ${activeCombatPhase.enemies.pt[enemyIndex]}.` : `Victory! Next enemy: ${activeCombatPhase.enemies.en[enemyIndex]}.`)
			: battleMessageKey === 'damaged'
				? (language === 'pt' ? `${enemyAttackName}! O inimigo causou ${enemyAttackDamage} pontos de dano.` : `${enemyAttackName}! The enemy dealt ${enemyAttackDamage} damage.`)
				: (language === 'pt' ? `Você recuperou ${healAmount} pontos de vida. ${enemyAttackName} causou ${enemyAttackDamage} pontos de dano.` : `You recovered ${healAmount} health. ${enemyAttackName} dealt ${enemyAttackDamage} damage.`);
	$: selectedAttacks = attackLibrary[playerCharacter].map((attack, index) => ({
		...attack,
		name: language === 'pt'
			? ['Chutar', 'Golpe de socos', 'Defender', 'Cabeçada', 'Golpe especial'][index]
			: ['Kick', 'Punch combo', 'Defend', 'Headbutt', 'Special strike'][index]
	}));
	$: selectedCombos = comboLibrary[playerCharacter];
	$: playerProfile = heroProfiles[playerCharacter];
	$: enemyProfileKey = `${selectedPhase}-${enemyIndex}`;
	$: enemyProfile = enemyProfiles[enemyProfileKey];
	$: difficultyLevel = getDifficultyLevel(selectedPhase);
	$: difficultyName = t.difficultyNames[difficultyLevel - 1];
	$: playerMaxHp = getPlayerMaxHp(selectedPhase);
	$: playerHealthPercent = Math.max(0, playerHp / playerMaxHp * 100);
	$: selectedPhaseUnlocked = isPhaseUnlocked(
		selectedPhase, unlockedPhase, rewardedPhases, collectedRelics
	);
	$: selectedPhaseName = getPhaseName(selectedPhase, language, t);

	const mapMatrix = [
		['~','~','~','~','~','~','~','~','~','~','~'],
		['~','~','i','i','~','~','~','~','~','~','~'],
		['~','i','i','i','i','~','~','i','i','~','~'],
		['~','i','i','i','i','i','i','i','i','i','~'],
		['~','~','i','i','i','i','~','i','i','i','~'],
		['~','~','~','i','i','~','~','~','i','i','~'],
		['~','~','~','~','~','~','~','~','~','~','~']
	];
	const mapPointPositions = [
		{ left: '17.5%', top: '58.5%' },
		{ left: '63%', top: '77.5%' },
		{ left: '22.5%', top: '14%' },
		{ left: '86%', top: '7.5%' },
		{ left: '87%', top: '48%' }
	];

	function isPhaseUnlocked(
		phase: number,
		highestUnlocked = unlockedPhase,
		completedPhases = rewardedPhases,
		relics = collectedRelics
	) {
		if (phase >= 1 && phase <= 4) return phase <= highestUnlocked;
		return phase === 5
			&& completedPhases.has(4)
			&& relics.size === phaseRewards.length;
	}

	function isPhaseCompleted(phase: number, completedPhases = rewardedPhases, boatCompleted = boatPuzzleCompleted) {
		return phase === 5 ? boatCompleted : completedPhases.has(phase);
	}

	function getPhaseName(phase: number, currentLanguage = language, translationsForLanguage = t) {
		return phase === 5 ? translationsForLanguage.boatTitle : phases[phase - 1].name[currentLanguage];
	}

	function getPhaseRequirements(
		phase: number,
		completedPhases = rewardedPhases,
		relics = collectedRelics,
		eventCompleted = relicEventCompleted,
		activationComplete = relicActivationComplete,
		translationsForLanguage = t
	): PhaseRequirement[] {
		if (phase === 1) return [];
		if (phase <= 4) {
			return [{
				label: translationsForLanguage.phaseRequirement(phase - 1),
				complete: completedPhases.has(phase - 1),
				kind: 'phase'
			}];
		}
		if (phase === 5) {
			return [
				{ label: translationsForLanguage.phaseRequirement(4), complete: completedPhases.has(4), kind: 'phase' },
				{ label: translationsForLanguage.phaseFiveRelicsRequirement, complete: relics.size === phaseRewards.length, kind: 'relic' }
			];
		}
		return [];
	}

	function effectLabel(effect: ElementalEffect) {
		return t[effect];
	}

	function registerComboStep(attackId: string): { multiplier: number; name: string } {
		const nextSequence = [...comboSequence, attackId].slice(-3);
		const exactCombo = selectedCombos.find((combo) =>
			combo.attackIds.length === nextSequence.length && combo.attackIds.every((id, index) => id === nextSequence[index])
		);
		const canContinue = selectedCombos.some((combo) =>
			combo.attackIds.length > nextSequence.length && nextSequence.every((id, index) => combo.attackIds[index] === id)
		);
		if (exactCombo) {
			comboSequence = canContinue ? nextSequence : [];
			if (comboResetTimer) clearTimeout(comboResetTimer);
			comboResetTimer = comboSequence.length
				? setTimeout(() => {
					comboSequence = [];
					comboResetTimer = null;
				}, 1300)
				: null;
			comboName = exactCombo.name;
			comboFx = true;
			setTimeout(() => (comboFx = false), 850);
			return { multiplier: exactCombo.level === 'advanced' ? 1.45 : 1.25, name: exactCombo.name };
		}
		comboSequence = selectedCombos.some((combo) =>
			nextSequence.every((id, index) => combo.attackIds[index] === id)
		) ? nextSequence : selectedCombos.some((combo) => combo.attackIds[0] === attackId) ? [attackId] : [];
		if (comboResetTimer) clearTimeout(comboResetTimer);
		if (comboSequence.length) {
			comboResetTimer = setTimeout(() => {
				comboSequence = [];
				comboResetTimer = null;
			}, 1300);
		} else {
			comboResetTimer = null;
		}
		return { multiplier: 1, name: '' };
	}

	function getDifficultyLevel(phase: number) {
		const progress = defeatedEnemyCount + completedPhaseCount + Math.max(0, phase - 1);
		return Math.min(MAX_DIFFICULTY_LEVEL, 1 + Math.floor(progress / 5));
	}

	function getPlayerMaxHp(phase: number) {
		const level = getDifficultyLevel(phase);
		const phaseIncrease = 1 + (phase - 1) * .12;
		return Math.round(heroProfiles[playerCharacter].maxHp * phaseIncrease) + Math.floor((level - 1) / 2) * 5 + maxHealthBonus;
	}

	function enemyMaxHp(phase: number, index = enemyIndex) {
		const miniBossBase = [95, 125, 160][phase - 1] ?? 210;
		const bossBase = 230;
		const baseHealth = phase === 4 ? bossBase : miniBossBase;
		return Math.round(baseHealth * (1 + (getDifficultyLevel(phase) - 1) * .055));
	}

	function showFeedback(messages: string[]) {
		if (!messages.length) return;
		feedbackMessage = messages.join('\n');
		if (feedbackTimer) clearTimeout(feedbackTimer);
		feedbackTimer = setTimeout(() => {
			feedbackMessage = '';
			feedbackTimer = null;
		}, 3200);
	}

	function showPoints(points: number) {
		if (points <= 0) return;
		pointsGainMessage = t.pointsEarned(points);
		if (pointsGainTimer) clearTimeout(pointsGainTimer);
		pointsGainTimer = setTimeout(() => {
			pointsGainMessage = '';
			pointsGainTimer = null;
		}, 2400);
	}

	function rewardDefeatedEnemy() {
		const encounterKey = `${selectedPhase}-${enemyIndex}`;
		if (rewardedEncounters.has(encounterKey)) return { points: 0, messages: [] as string[] };

		const previousLevel = getDifficultyLevel(selectedPhase);
		const isBoss = selectedPhase === 4 && enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1;
		const points = 25 + selectedPhase * 12 + enemyIndex * 14 + (isBoss ? 120 : 0);
		score += points;
		defeatedEnemyCount += 1;
		rewardedEncounters = new Set(rewardedEncounters).add(encounterKey);
		const messages: string[] = [];

		const dropChance = Math.min(
			.72,
			HEAL_DROP_BASE_CHANCE + selectedPhase * HEAL_DROP_PHASE_BONUS
				+ (isBoss ? HEAL_DROP_BOSS_BONUS : enemyIndex >= 3 ? HEAL_DROP_ELITE_BONUS : 0)
		);
		if (healingItems < MAX_HEALING_ITEMS && Math.random() < dropChance) {
			healingItems += 1;
			messages.push(t.healingCollected(healingItems));
		}

		const nextLevel = getDifficultyLevel(selectedPhase);
		if (nextLevel > previousLevel) {
			messages.push(t.difficultyIncreased(nextLevel, t.difficultyNames[nextLevel - 1]));
		}
		return { points, messages };
	}

	function setupBattle(phase: number, resetHealth = true) {
		selectedPhase = phase;
		enemyIndex = 0;
		const maxHealth = getPlayerMaxHp(phase);
		playerHp = resetHealth ? maxHealth : Math.min(playerHp, maxHealth);
		enemyHp = enemyMaxHp(phase, 0);
		battleMessageKey = 'choose';
		enemyAttackDamage = 0;
		healAmount = 0;
		lastDamageDealt = 0;
		specialEnergy = 0;
		specialUsesRemaining = maxSpecialAttacksPerPhase;
		exclusiveUsesRemaining = 2;
		comboSequence = [];
		if (comboResetTimer) clearTimeout(comboResetTimer);
		comboResetTimer = null;
		comboFx = false;
		comboFollowupFx = false;
		criticalFx = false;
		lastAttackCritical = false;
		enemyCriticalFx = false;
		finisherActive = false;
		actionAnimating = false;
		playerAttackFx = false;
		enemyAttackFx = false;
		playerHitFx = false;
		enemyHitFx = false;
		enemyDefeatedFx = false;
		bossDefeatedFx = false;
		playerDefeatedFx = false;
	}

	function startJourney() {
		if (!isPhaseUnlocked(selectedPhase) || journeyStarting || (selectedPhase === 5 && boatPuzzleCompleted)) return;
		const phaseToStart = selectedPhase;
		journeyStarting = true;
		setTimeout(() => {
			if (phaseToStart === 5) {
				phaseFiveJustUnlocked = false;
				screen = 'boat';
				phaseIntro = true;
				setTimeout(() => {
					phaseIntro = false;
					journeyStarting = false;
				}, 5000);
				return;
			}
			setupBattle(phaseToStart);
			screen = 'battle';
			phaseIntro = true;
			setTimeout(() => {
				phaseIntro = false;
				journeyStarting = false;
			}, 1700);
		}, 420);
	}

	function selectPhase(phase: number) {
		if (!journeyStarting && phase >= 1 && phase <= mapPointPositions.length) selectedPhase = phase;
	}

	function canUseAttack(attack: CombatAttack) {
		if (attack.kind === 'special') return specialEnergy >= 3 && specialUsesRemaining > 0;
		if (attack.kind === 'exclusive') return exclusiveUsesRemaining > 0;
		return true;
	}

	function attack(attackToUse: CombatAttack) {
		if (phaseIntro || actionAnimating || enemyDefeatedFx || playerDefeatedFx || finisherActive) return;
		if (!canUseAttack(attackToUse)) return;
		comboFollowupFx = comboSequence.length > 0;
		const combo = registerComboStep(attackToUse.id);
		actionAnimating = true;
		playerAttackFx = true;
		activeAttack = attackToUse;
		attackDurationMs = Math.max(320, 900 - attackToUse.speed * 95);
		lastAttackCritical = Math.random() * 100 < heroProfiles[playerCharacter].critChance;
		criticalFx = lastAttackCritical;
		setTimeout(() => {
			actionAnimating = false;
			playerAttackFx = false;
			enemyAttackFx = false;
			playerHitFx = false;
			enemyHitFx = false;
			criticalFx = false;
			enemyCriticalFx = false;
			comboFollowupFx = false;
			lastDamageDealt = 0;
		}, attackDurationMs + 180);
		const phase = selectedPhase;
		const profile = heroProfiles[playerCharacter];
		const targetProfile = enemyProfiles[enemyProfileKey];
		const level = getDifficultyLevel(phase);
		if (attackToUse.kind === 'special') {
			specialEnergy -= 3;
			specialUsesRemaining -= 1;
		} else if (attackToUse.kind === 'exclusive') {
			exclusiveUsesRemaining -= 1;
		} else {
			specialEnergy = Math.min(3, specialEnergy + 1);
		}
		const targetRange = enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1 ? 3 : 2;
		const rangeMultiplier = attackToUse.range >= targetRange ? 1 : .65;
		const criticalMultiplier = lastAttackCritical ? profile.critMultiplier : 1;
		const playerPower = profile.power * (1 + (level - 1) * .025) * (1 + (phase - 1) * .1);
		const enemyResistance = Math.min(55, targetProfile.resistance + (level - 1) * 1.5);
		const enemyDefense = targetProfile.defense + Math.floor((level - 1) / 2);
		const phaseDamageIncrease = 1 + completedPhaseCount * .12;
		const rawDamage = (attackToUse.damage + damageBonus) * playerPower * combo.multiplier * rangeMultiplier * criticalMultiplier * phaseDamageIncrease;
		const damage = Math.max(1, Math.round(rawDamage * (1 - enemyResistance / 100) - enemyDefense));
		lastDamageDealt = damage;
		enemyHp -= damage;
		if (enemyHp <= 0) {
			enemyDefeatedFx = true;
			const reward = rewardDefeatedEnemy();
			if (enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1) {
				bossDefeatedFx = true;
				completePhase(reward.messages, reward.points);
				return;
			}
			showPoints(reward.points);
			showFeedback(reward.messages);
			setTimeout(() => {
				enemyIndex += 1;
				enemyHp = enemyMaxHp(phase, enemyIndex);
				battleMessageKey = 'victory';
				enemyDefeatedFx = false;
			}, Math.max(480, attackDurationMs));
			return;
		}
		enemyHitFx = true;
		enemyAttack(false, attackToUse.id.endsWith('-defend'));
	}

	function enemyAttack(preserveMessage = false, defending = false) {
		lastEnemyAttackIndex = enemyIndex;
		enemyAttackFx = true;
		playerHitFx = true;
		const enemyProfile = enemyProfiles[enemyProfileKey];
		const level = getDifficultyLevel(selectedPhase);
		const rawDamage = ((3 + selectedPhase + Math.floor(Math.random() * 5) + phases[selectedPhase - 1].attackPower[enemyIndex])
			* enemyProfile.power * (1 + (level - 1) * .045)) * (defending ? .25 : 1);
		const criticalChance = Math.min(35, enemyProfile.critChance + (level - 1) * 1.5);
		const critical = Math.random() * 100 < criticalChance;
		const playerDefense = heroProfiles[playerCharacter].defense + Math.floor((level - 1) / 2) + defenseBonus;
		const playerResistance = Math.min(45, heroProfiles[playerCharacter].resistance + (level - 1));
		const damage = Math.max(1, Math.round(
			rawDamage * (critical ? enemyProfile.critMultiplier : 1)
			* (1 - playerResistance / 100)
			- playerDefense
		));
		playerHp -= damage;
		enemyAttackDamage = damage;
		enemyCriticalFx = critical;
		if (!preserveMessage) {
			battleMessageKey = 'damaged';
		}
		if (playerHp <= 0) {
			playerHp = 0;
			resultType = 'loss';
			playerDefeatedFx = true;
			setTimeout(() => {
				if (playerDefeatedFx && screen === 'battle') screen = 'result';
			}, 720);
		}
	}

	function heal() {
		if (phaseIntro || actionAnimating || enemyDefeatedFx || playerDefeatedFx || finisherActive
			|| healingItems === 0 || playerHp >= playerMaxHp) return;
		healingItems -= 1;
		actionAnimating = true;
		setTimeout(() => {
			actionAnimating = false;
			enemyAttackFx = false;
			playerHitFx = false;
			enemyCriticalFx = false;
		}, 560);
		const healed = Math.min(healingAmountForPhase(selectedPhase), playerMaxHp - playerHp);
		playerHp += healed;
		healAmount = healed;
		battleMessageKey = 'healed';
		enemyAttack(true);
	}

	function completePhase(messages: string[], defeatedEnemyPoints = 0) {
		const previousLevel = getDifficultyLevel(selectedPhase);
		completedPhase = selectedPhase;
		let phaseBonus = 0;
		if (!rewardedPhases.has(selectedPhase)) {
			phaseBonus = 150 + selectedPhase * 50;
			score += phaseBonus;
			completedPhaseCount += 1;
			rewardedPhases = new Set(rewardedPhases).add(selectedPhase);
			collectedRelics = new Set(collectedRelics).add(selectedPhase - 1);
		}
		const nextLevel = getDifficultyLevel(selectedPhase);
		if (nextLevel > previousLevel) {
			messages.push(t.difficultyIncreased(nextLevel, t.difficultyNames[nextLevel - 1]));
		}
		showPoints(defeatedEnemyPoints + phaseBonus);
		showFeedback(messages);
		finisherActive = true;
		if (selectedPhase <= 4) unlockedPhase = Math.max(unlockedPhase, selectedPhase + 1);
		setTimeout(() => {
			finisherActive = false;
			if (selectedPhase === 4) {
				phaseFiveJustUnlocked = false;
				screen = 'boat';
				phaseIntro = true;
				setTimeout(() => {
					phaseIntro = false;
				}, 5000);
			} else {
				screen = 'store';
			}
		}, 3000);
	}

	function continueFromRelicEvent() {
		if (screen !== 'relics' || !relicActivationComplete) return;
		screen = 'store';
		shopNotice = '';
	}

	function shopItemPrice(item: ShopItem, purchasedLevels = shopPurchasedLevels) {
		return item.basePrice;
	}

	function canBuyShopItem(
		item: ShopItem,
		currentScore = score,
		isPurchaseLocked = purchaseLock,
		purchasedLevels = shopPurchasedLevels,
		inventoryCount = healingItems
	) {
		const atMaxLevel = item.maxLevel !== null && purchasedLevels[item.id] >= item.maxLevel;
		const inventoryFull = item.effect.type === 'healing' && inventoryCount >= MAX_HEALING_ITEMS;
		return !isPurchaseLocked && currentScore >= shopItemPrice(item, purchasedLevels) && !atMaxLevel && !inventoryFull;
	}

	function shopItemStatus(item: ShopItem, purchasedLevels = shopPurchasedLevels, inventoryCount = healingItems, maxHealingItems = MAX_HEALING_ITEMS, translationsForLanguage = t) {
		if (item.effect.type === 'healing') {
			return translationsForLanguage.shopHealingCount(purchasedLevels[item.id], inventoryCount, maxHealingItems);
		}
		return translationsForLanguage.shopUpgradeCount(purchasedLevels[item.id], item.maxLevel ?? 0);
	}

	function shopItemAvailability(
		item: ShopItem,
		currentScore = score,
		purchasedLevels = shopPurchasedLevels,
		inventoryCount = healingItems,
		maxHealingItems = MAX_HEALING_ITEMS,
		translationsForLanguage = t
	) {
		if (item.effect.type === 'healing' && inventoryCount >= maxHealingItems) return translationsForLanguage.inventoryFull;
		if (item.maxLevel !== null && purchasedLevels[item.id] >= item.maxLevel) return translationsForLanguage.maxUpgrades;
		if (currentScore < shopItemPrice(item, purchasedLevels)) return translationsForLanguage.insufficientFunds;
		return '';
	}

	function buyShopItem(item: ShopItem) {
		if (screen !== 'store' || !canBuyShopItem(item)) return;
		const price = shopItemPrice(item);
		purchaseLock = true;
		score -= price;
		shopPurchasedLevels = { ...shopPurchasedLevels, [item.id]: shopPurchasedLevels[item.id] + 1 };
		switch (item.effect.type) {
			case 'healing':
				healingItems = Math.min(MAX_HEALING_ITEMS, healingItems + item.effect.amount);
				break;
			case 'damage':
				damageBonus += item.effect.amount;
				break;
			case 'maxHealth': {
				maxHealthBonus += item.effect.amount;
				const nextMaxHealth = getPlayerMaxHp(selectedPhase);
				playerHp = item.effect.restoreOnPurchase ? nextMaxHealth : Math.min(nextMaxHealth, playerHp);
				break;
			}
			case 'armor':
				damageBonus += item.effect.damage;
				maxHealthBonus += item.effect.maxHealth;
				defenseBonus += item.effect.defense;
				playerHp = getPlayerMaxHp(selectedPhase);
				break;
		}
		lastPurchasedItem = item.id;
		shopScoreAnimating = true;
		shopNotice = t.purchaseSuccess(item.name[language]);
		if (shopNoticeTimer) clearTimeout(shopNoticeTimer);
		shopNoticeTimer = setTimeout(() => {
			shopNotice = '';
			shopNoticeTimer = null;
		}, 2400);
		setTimeout(() => {
			purchaseLock = false;
			lastPurchasedItem = null;
			shopScoreAnimating = false;
		}, 420);
	}

	function continueFromShop() {
		if (screen !== 'store' || purchaseLock) return;
		shopNotice = '';
		if (selectedPhase === 4) {
			if (!isPhaseUnlocked(5)) return;
			selectedPhase = 5;
			screen = 'map';
			return;
		}
		const previousLevel = getDifficultyLevel(selectedPhase);
		setupBattle(selectedPhase + 1, false);
		const nextLevel = getDifficultyLevel(selectedPhase);
		screen = 'battle';
		phaseIntro = true;
		setTimeout(() => {
			phaseIntro = false;
			if (nextLevel > previousLevel) {
				showFeedback([t.difficultyIncreased(nextLevel, t.difficultyNames[nextLevel - 1])]);
			}
		}, 1700);
	}

	function selectAltarRelic(relicIndex: number) {
		if (relicActivationStarted || altarSlots.includes(relicIndex) || !collectedRelics.has(relicIndex)) return;
		selectedAltarRelic = relicIndex;
		altarMessage = '';
	}

	function placeAltarRelic(slotIndex: number) {
		if (relicActivationStarted || selectedAltarRelic === null || altarSlots[slotIndex] !== null) return;
		if (selectedAltarRelic !== slotIndex) {
			altarMessage = t.wrongRelicSocket;
			return;
		}
		const nextSlots = [...altarSlots];
		nextSlots[slotIndex] = selectedAltarRelic;
		altarSlots = nextSlots;
		selectedAltarRelic = null;
		altarMessage = '';
		if (nextSlots.every((relic) => relic !== null)) {
			relicActivationStarted = true;
			altarMessage = t.relicActivation;
			setTimeout(() => {
				relicActivationComplete = true;
				relicEventCompleted = true;
				unlockedPhase = Math.max(unlockedPhase, 5);
				phaseFiveJustUnlocked = true;
			}, 2800);
		}
	}

	function selectBoatRelic(relicIndex: number) {
		if (boatActivation || boatPuzzleCompleted || boatSlots.includes(relicIndex) || !collectedRelics.has(relicIndex)) return;
		selectedBoatRelic = relicIndex;
		boatMessage = '';
	}

	function placeBoatRelic(slotIndex: number) {
		if (boatActivation || boatPuzzleCompleted || boatSlots[slotIndex] !== null || !collectedRelics.has(slotIndex)) return;
		const nextSlots = [...boatSlots];
		nextSlots[slotIndex] = slotIndex;
		boatSlots = nextSlots;
		selectedBoatRelic = null;
		boatMessage = '';
		if (nextSlots.every((relic) => relic !== null)) {
			boatActivation = true;
			boatMessage = t.boatActivation;
			setTimeout(() => {
				boatPuzzleCompleted = true;
				boatActivation = false;
				resultType = 'victory';
				screen = 'result';
			}, 3600);
		}
	}

	function returnToMap() {
		screen = 'map';
		resultType = null;
	}

	function restartToMap() {
		resetJourney();
		screen = 'map';
	}

	function resetJourney() {
		screen = 'story';
		selectedPhase = 1;
		unlockedPhase = 1;
		completedPhase = 0;
		resultType = null;
		score = 0;
		healingItems = 0;
		defeatedEnemyCount = 0;
		completedPhaseCount = 0;
		rewardedEncounters = new Set();
		rewardedPhases = new Set();
		collectedRelics = new Set();
		altarSlots = [null, null, null, null];
		selectedAltarRelic = null;
		relicEventStarted = false;
		relicActivationStarted = false;
		relicActivationComplete = false;
		relicEventCompleted = false;
		phaseFiveJustUnlocked = false;
		altarMessage = '';
		boatSlots = [null, null, null, null];
		selectedBoatRelic = null;
		boatActivation = false;
		boatPuzzleCompleted = false;
		boatMessage = '';
		shopPurchasedLevels = { healing: 0, damage: 0, health: 0, reinforcedArmor1: 0, reinforcedArmor2: 0 };
		damageBonus = 0;
		maxHealthBonus = 0;
		defenseBonus = 0;
		purchaseLock = false;
		shopNotice = '';
		lastPurchasedItem = null;
		shopScoreAnimating = false;
		if (shopNoticeTimer) clearTimeout(shopNoticeTimer);
		shopNoticeTimer = null;
		if (feedbackTimer) clearTimeout(feedbackTimer);
		feedbackTimer = null;
		feedbackMessage = '';
		journeyStarting = false;
	}
</script>

<svelte:head><title>{t.pageTitle}</title></svelte:head>

<main
	class="game-page"
	class:map-screen={screen === 'map'}
	class:combat-layout={screen === 'battle'}
	class:phase-five-screen={screen === 'boat'}
	class:phase-one-battle={screen === 'battle' && selectedPhase === 1}
	class:phase-two-battle={screen === 'battle' && selectedPhase === 2}
	class:phase-three-battle={screen === 'battle' && selectedPhase === 3}
	class:phase-four-battle={screen === 'battle' && selectedPhase === 4}
	style={screen === 'boat'
		? `background-image:url('${language === 'en' ? '/images/fase5ingles.jpeg' : '/images/fase5.jpeg'}');background-position:center;background-size:cover;background-repeat:no-repeat`
		: undefined}
>
	<div class="language-switcher" role="group" aria-label={t.language}>
		<span>{t.language}</span>
		<button class:active={language === 'pt'} aria-pressed={language === 'pt'} on:click={() => setLanguage('pt')}>{t.portuguese}</button>
		<button class:active={language === 'en'} aria-pressed={language === 'en'} on:click={() => setLanguage('en')}>{t.english}</button>
	</div>
	{#if screen === 'story'}
		<section class="story-box">
			<h1>{t.storyTitle}</h1>
			<div class="story-text">
				<p>{t.story1}</p>
				<p>{t.story2}</p>
				<p><strong>{t.mission}</strong><br />{#each t.missionItems as item}• {item}<br />{/each}</p>
			</div>
			<div class="story-actions">
				<a class="secondary" href="/">{t.back}</a>
				<button class="primary" on:click={() => screen = 'map'}>{t.next}</button>
			</div>
		</section>
	{:else if screen === 'map'}
		<section class="map-layout" class:journey-exiting={journeyStarting}>
			<div class="map-panel">
				<div class="island-map" aria-label={t.mapTitle}>
					<img src={language === 'pt' ? '/images/mapa.jpeg' : '/images/mapaingles.jpeg'} alt={t.mapImageAlt} />
					<div class="map-matrix" aria-hidden="true">
						<table>
							{#each mapMatrix as row}
								<tr>
									{#each row as cell}
										<td>{cell}</td>
									{/each}
								</tr>
							{/each}
						</table>
					</div>
					{#each mapPointPositions as position, index}
						{@const phase = index + 1}
						{@const phaseUnlocked = isPhaseUnlocked(phase, unlockedPhase, rewardedPhases, collectedRelics)}
						<button
							class="map-point"
							class:selected={selectedPhase === phase}
							class:locked={!phaseUnlocked}
							class:unlocked={phaseUnlocked}
							class:completed={isPhaseCompleted(phase, rewardedPhases, boatPuzzleCompleted)}
							class:newly-unlocked={phase === 5 && phaseFiveJustUnlocked}
							style={`left:${position.left}; top:${position.top};`}
							on:click={() => selectPhase(phase)}
							aria-pressed={selectedPhase === phase}
							aria-label={`${t.phase} ${phase}: ${getPhaseName(phase, language, t)}`}
							title={`${t.phase} ${phase}: ${getPhaseName(phase, language, t)}`}
						>
							<span>{phase}</span>
							{#if !phaseUnlocked}
								<svg class="map-point-lock" viewBox="0 0 16 18" aria-hidden="true">
									<rect x="2" y="7" width="12" height="9" rx="2" />
									<path d="M5 7V5a3 3 0 0 1 6 0v2" />
								</svg>
							{/if}
						</button>
					{/each}
				</div>
			</div>
			<aside class="journey-panel">
				<div class="journey-card">
					{#if phaseFiveJustUnlocked}
						<p class="phase-unlock-notice" role="status" aria-live="polite">{t.phaseUnlockedNotice(5, t.boatTitle)}</p>
					{/if}
					<p class="eyebrow">{t.selectedPhase}</p>
					<div class={`phase-preview phase-preview-${selectedPhase}`} class:preview-locked={!selectedPhaseUnlocked} role="img" aria-label={`${t.phase} ${selectedPhase}: ${selectedPhaseName}`}>
						<span>{t.phase} {selectedPhase}</span>
						{#if !selectedPhaseUnlocked}
							<svg class="phase-preview-lock" viewBox="0 0 32 36" aria-hidden="true">
								<rect x="3" y="15" width="26" height="19" rx="4" />
								<path d="M9 15V10a7 7 0 0 1 14 0v5" />
							</svg>
						{/if}
					</div>
					<div class="phase-heading">
						<span class="phase-number">{selectedPhase}</span>
						<h2>{selectedPhaseName}</h2>
					</div>
					<div
						class="phase-availability"
						class:available={selectedPhaseUnlocked}
						class:completed={isPhaseCompleted(selectedPhase, rewardedPhases, boatPuzzleCompleted)}
						role="status"
					>
						<span aria-hidden="true">{selectedPhaseUnlocked ? '✓' : '🔒'}</span>
						<strong>
							{selectedPhase === 5 && boatPuzzleCompleted
								? t.phaseCompleted
								: selectedPhaseUnlocked ? t.phaseUnlocked : t.phaseLocked}
						</strong>
					</div>
					{#if selectedPhase === 1}
						<p class="phase-requirement-summary">{t.phaseAvailableFromStart}</p>
					{:else}
						<section class="phase-requirements" aria-labelledby="phase-requirements-title">
							<h3 id="phase-requirements-title">{t.phaseRequirementTitle}</h3>
							<ul>
								{#each getPhaseRequirements(selectedPhase, rewardedPhases, collectedRelics, relicEventCompleted, relicActivationComplete, t) as requirement}
									<li class:requirement-complete={requirement.complete}>
										<span class={`requirement-icon requirement-${requirement.kind}`} aria-hidden="true">
											{requirement.complete ? '✓' : requirement.kind === 'phase' ? '🔒' : '◇'}
										</span>
										<span class="requirement-label">{requirement.label}</span>
										<strong>{requirement.complete ? t.phaseCompletedStatus : t.phasePendingStatus}</strong>
									</li>
								{/each}
							</ul>
						</section>
						{#if !selectedPhaseUnlocked}
							<p class="phase-lock-explanation">{t.phaseLockExplanation}</p>
						{/if}
					{/if}
					{#if selectedPhase < 5}
						<p class="difficulty-row">
							<span>{t.difficulty}</span>
							<strong class="difficulty-value">{t.level} {difficultyLevel} · {difficultyName}</strong>
						</p>
					{/if}
					<button
						class="primary start-journey"
						class:starting={journeyStarting}
						disabled={!selectedPhaseUnlocked || journeyStarting || (selectedPhase === 5 && boatPuzzleCompleted)}
						on:click={startJourney}
					>{t.start}</button>
					<a class="home-link" href="/"><span aria-hidden="true">←</span>{t.home}</a>
				</div>
			</aside>
		</section>
	{:else if screen === 'battle'}
		<section class="battle" class:finisher-active={finisherActive}>
			<button
				class="battle-back-map"
				disabled={actionAnimating || phaseIntro || enemyDefeatedFx || playerDefeatedFx || finisherActive}
				on:click={() => screen = 'map'}
			>{t.backMap}</button>
			<header>
				<div class="battle-header-meta">
					<div class="difficulty">{t.level} {difficultyLevel} · {difficultyName}</div>
					<div class="score-display"><span>{t.score}</span><strong>{score}</strong></div>
					<div class="healing-count">{t.heal}: {healingItems}/{MAX_HEALING_ITEMS}</div>
					<div class="encounter-progress">{t.encounter} {enemyIndex + 1}/{phases[selectedPhase - 1].enemies[language].length}</div>
				</div>
			</header>
			{#if feedbackMessage}
				<div class="game-feedback" role="status" aria-live="polite">{feedbackMessage}</div>
			{/if}
			{#if pointsGainMessage}
				<div class="points-notification" role="status" aria-live="polite">{pointsGainMessage}</div>
			{/if}
			<div class="fighters">
				<div
					class="fighter player-fighter"
					class:attacking={playerAttackFx}
					class:attack-animation-slash={playerAttackFx && activeAttack.animation === 'slash'}
					class:attack-animation-thrust={playerAttackFx && activeAttack.animation === 'thrust'}
					class:attack-animation-burst={playerAttackFx && activeAttack.animation === 'burst'}
					class:attack-animation-spin={playerAttackFx && activeAttack.animation === 'spin'}
					class:attack-animation-beam={playerAttackFx && activeAttack.animation === 'beam'}
					class:element-fire={playerAttackFx && activeAttack.effect === 'fire'}
					class:element-electricity={playerAttackFx && activeAttack.effect === 'electricity'}
					class:element-ice={playerAttackFx && activeAttack.effect === 'ice'}
					class:element-energy={playerAttackFx && activeAttack.effect === 'energy'}
					class:element-magic={playerAttackFx && activeAttack.effect === 'magic'}
					class:combo-followup={playerAttackFx && comboFollowupFx}
					class:critical-hit={criticalFx}
					class:enemy-critical={enemyCriticalFx}
					style={`--attack-duration:${attackDurationMs}ms`}
				>
					<div class={`character-stage player-avatar hero-${playerCharacter}`} class:hit={playerHitFx} class:defeated={playerDefeatedFx}>
						<svg class="character-art" viewBox="0 0 180 220" aria-hidden="true" focusable="false">
							<ellipse cx="90" cy="210" rx="43" ry="7" fill="rgba(0,0,0,.45)" />
							<path class="hero-cape" d="M70 76 48 93 38 181Q58 197 82 184L95 123 119 189Q142 191 151 177L127 94 108 75Z" fill="#26243e" stroke="#958bb9" stroke-width="3" />
							<path class="hero-legs" d="m75 151-5 41-15 9-1 7h34l8-47 10 43h34l-2-8-15-7-10-42Z" fill="#343047" stroke="#171624" stroke-width="3" />
							<path d="m55 198 30 1 4 9H54Zm56 0 28-2 7 11h-35Z" fill="#171521" stroke="#b48b58" stroke-width="2" />
							<path class="hero-torso" d="m67 83 23-10 26 10 9 66-34 12-37-13Z" fill="#765238" stroke="#d0a76e" stroke-width="3" />
							<path class="hero-armor" d="m73 92 17-11 20 10 8 51-27 9-27-10Z" fill="#38465a" stroke="#9eacc1" stroke-width="2" />
							<path class="hero-left-arm" d="m65 91-16 9-10 37 10 7 21-31Z" fill="#4a3b36" stroke="#c49b66" stroke-width="3" />
							<path class="hero-left-hand" d="m48 137-5 14 9 5 10-12Z" fill="#c69a68" stroke="#60452f" stroke-width="2" />
							<g class="hero-head">
								<path d="m62 78 7-28q21-20 43 0l8 29-17-8-14 8-14-7Z" fill="#29263e" stroke="#aaa0ca" stroke-width="3" />
								<path d="M73 57q17-13 34 0l-2 23q-15 14-29 0Z" fill="#c89570" stroke="#744d3e" stroke-width="2" />
								<path d="m73 62 12-5 2 4-11 4Zm18-1 12-4 2 4-12 5Z" fill="#1b1a29" />
								<path d="m65 50 7-20 20-10 22 11 8 22-18-9-13 6-14-5Z" fill="#201e34" stroke="#aaa0ca" stroke-width="3" />
							</g>
							<g class="hero-sword-arm" class:weapon-swing={playerAttackFx}>
								<path class="hero-right-arm" d="m121 92 13 9 8 27-9 10-17-25Z" fill="#4a3b36" stroke="#c49b66" stroke-width="3" />
								<path d="m128 121 12 10 7-5-5-13Z" fill="#c69a68" stroke="#60452f" stroke-width="2" />
								<path d="m117 119 34-48 7 5-27 53Z" fill="#d9e3ed" stroke="#66758c" stroke-width="3" />
								<path d="m147 70 9-13 5 17-10 8Z" fill="#f3e7c7" stroke="#876d4f" stroke-width="2" />
								<path d="m128 121-9-7m16-2-9-7" fill="none" stroke="#b58a54" stroke-width="4" stroke-linecap="round" />
							</g>
							<path d="m79 143 13 8 14-8" fill="none" stroke="#e4c384" stroke-width="3" />
							<path d="M88 128h8v8h-8z" fill="#e4c384" stroke="#6b513c" stroke-width="2" />
						</svg>
					</div>
					<div class="combatant-status">
						<h2>{playerProfile.name}</h2>
						<div class="bar"><span style={`width:${playerHealthPercent}%`}></span></div>
						<p>{playerHp}/{playerMaxHp} HP</p>
						<div class="special-energy">
							<span>{t.specialEnergy}: {specialEnergy}/3</span>
							<div class="energy-pips" role="img" aria-label={`${specialEnergy}/3 ${t.specialEnergy}`}>
								{#each [0, 1, 2] as charge}
									<span class:charged={specialEnergy > charge}></span>
								{/each}
							</div>
							<span>{t.specialUses}: {specialUsesRemaining}/{maxSpecialAttacksPerPhase}</span>
							<span>{t.exclusiveUses}: {exclusiveUsesRemaining}/2</span>
						</div>
					</div>
				</div>
				<div class="versus">VS</div>
				<div
					class="fighter enemy-fighter"
					class:enemy-attacking={enemyAttackFx}
					style={`--enemy-action-duration:${Math.max(280, 380 - (difficultyLevel - 1) * 20)}ms;--enemy-movement-duration:${Math.max(400, 540 - (difficultyLevel - 1) * 25)}ms`}
				>
					<div
						class={`character-stage enemy-avatar phase-${selectedPhase} visual-${enemyVisual}`}
						class:hit={enemyHitFx}
						class:defeated={enemyDefeatedFx}
						class:boss-enemy={selectedPhase === 4 && enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1}
						class:boss-defeated={selectedPhase === 4 && bossDefeatedFx}
					>
						<svg class="character-art" viewBox="0 0 180 220" aria-hidden="true" focusable="false">
							<ellipse cx="90" cy="210" rx="47" ry="8" fill="rgba(0,0,0,.5)" />
							<path class="enemy-aura" d="M90 13 101 34 124 22 123 47 151 47 137 67 160 81 137 95 153 116 127 119 134 147 111 135 91 158 76 135 49 150 55 121 28 116 46 95 23 78 49 65 39 40 66 48 74 23Z" opacity=".18" />
							{#if enemyVisual === 'rat'}
								<path class="enemy-feature" d="M62 145Q24 148 34 180Q42 198 61 184Q42 184 45 172Q47 161 67 162Z" />
							{:else if enemyVisual === 'crab'}
								<path class="enemy-feature" d="m51 98-22-20-10 8 15 23-19 18 10 8 24-16Zm78 0 22-20 10 8-15 23 19 18-10 8-24-16Z" />
							{:else if enemyVisual === 'bat'}
								<path class="enemy-feature" d="M65 91 15 55 31 99 10 118 48 126 60 151 77 126Zm50 0 50-36-16 44 21 19-38 8-12 25-17-25Z" />
							{:else if enemyVisual === 'raider'}
								<path class="enemy-claw" d="m132 92 25 10-7 12-10-4-7 22-10-4 8-25-10-4Z" />
							{:else if enemyVisual === 'guardian'}
								<path class="enemy-accent" d="M25 108 49 94l22 10-5 43-26 8-18-22Z" />
							{:else if enemyVisual === 'wolf'}
								<path class="enemy-feature" d="M57 154Q22 157 27 188Q38 199 58 180Q37 184 40 170Z" />
							{:else if enemyVisual === 'spider'}
								<path class="enemy-body" d="m51 90-35-23-4 8 31 30-34 2 3 10 39 1Zm77 0 35-23 4 8-31 30 34 2-3 10-39 1ZM52 121l-37 14 2 9 40-7Zm76 0 37 14-2 9-40-7Z" />
							{:else if enemyVisual === 'spirit'}
								<path class="enemy-feature" d="M44 76Q19 89 39 106Q11 127 40 139Q18 158 48 170L61 148 53 127 63 105Z" opacity=".75" />
							{:else if enemyVisual === 'owl'}
								<path class="enemy-feature" d="M64 83 21 75 37 108 23 132 59 137 75 116Zm52 0 43-8-16 33 14 24-36-5-16-21Z" />
							{:else if enemyVisual === 'root-master'}
								<path class="enemy-feature" d="M56 133Q23 121 31 98Q9 88 23 67Q35 88 48 87Q42 60 59 45Q56 74 75 82Z" />
							{:else if enemyVisual === 'fish'}
								<path class="enemy-feature" d="M64 145 28 160 45 175 22 190 64 185 80 165Zm53-48 21-26 8 29 22 13-27 4-17 20Z" />
							{:else if enemyVisual === 'miner'}
								<path class="enemy-claw" d="m139 55 8-5 24 61-8 4Zm-13-3 20 2-3 9-19-2Z" />
							{:else if enemyVisual === 'golem'}
								<path class="enemy-feature" d="m51 87-24-30 27 9 11-34 20 30Zm53-25 16-36 13 35 25-12-20 41Z" />
							{:else if enemyVisual === 'siren'}
								<path class="enemy-feature" d="M58 123Q26 135 35 164Q18 183 48 193Q71 178 65 154L83 139Zm56 0q32 12 23 41 17 19-13 29-23-15-17-39l-18-15Z" />
							{:else if enemyVisual === 'water-master'}
								<path class="enemy-feature" d="M34 157Q50 141 66 157T98 157T130 157T162 157L154 177Q138 162 122 177T90 177T58 177T26 177Z" />
							{:else if enemyVisual === 'sentinel'}
								<path class="enemy-accent" d="m20 96 29-13 23 17-5 54-28 10-21-26Z" />
							{:else if enemyVisual === 'knight'}
								<path class="enemy-claw" d="m140 100 8-5 24 49-9 5Zm-8-9 21 2-1 8-21-2Z" />
							{:else if enemyVisual === 'chimera'}
								<path class="enemy-feature" d="M65 86 13 60 30 96 11 117 45 123 62 146Zm50 0 52-26-17 36 19 21-34 6-17 23ZM110 164q34-4 39 21l-9 6q-8-14-31-12Z" />
							{:else if enemyVisual === 'cultist'}
								<path class="enemy-claw" d="M151 64h7v91h-7z" />
							{:else if enemyVisual === 'sovereign'}
								<path class="enemy-feature" d="M62 73 37 103 47 177 73 196 89 161 108 196 134 177 143 103 118 73 90 96Z" opacity=".75" />
							{/if}
							<path class="enemy-body" d="M65 70 47 82 32 148 52 157 64 126 57 190Q90 207 123 190L116 126 132 158 151 146 132 82 111 69Z" stroke="#171421" stroke-width="4" />
							<path class="enemy-accent" d="m68 83 22-12 22 12 11 57-31 16-34-16Z" stroke="#171421" stroke-width="3" />
							<path class="enemy-body" d="m55 90-18 17-10 31 12 11 21-27Zm70 0 18 18 9 29-12 10-20-27Z" stroke="#171421" stroke-width="4" />
							<path class="enemy-claw" d="m37 142-13 9 5 7 8-4 1 11 7 1 3-14Zm97 1 13 9-5 7-8-4-1 11-7 1-3-14Z" />
							<path class="enemy-body" d="m62 181-5 18 25 3 8-19Zm48 0 6 19 24-2-8-18Z" stroke="#171421" stroke-width="3" />
							<path class="enemy-head" d="m62 66 5-25 23-16 24 15 6 27-12 25-35-1Z" stroke="#171421" stroke-width="4" />
							{#if enemyVisual === 'rat'}
								<path class="enemy-head" d="m68 49-15-28 25 15 13-20 8 30Zm42-4 21-23-7 35-16 8Z" />
								<path class="enemy-claw" d="m73 77 10 4 8-3 9 3 9-5-7 13-13 4-13-5Z" />
							{:else if enemyVisual === 'crab'}
								<path class="enemy-feature" d="m71 42-7-21 13 8 13-15 13 15 14-7-8 22Zm-10 20-12-11 13-1Zm58 0 12-11-13-1Z" />
							{:else if enemyVisual === 'bat'}
								<path class="enemy-feature" d="m67 51-12-25 22 17 13-24 8 29 22-17-11 29Z" />
							{:else if enemyVisual === 'raider'}
								<path class="enemy-accent" d="m58 49 9-18 27-8 31 13-3 11-29-7-26 12Z" />
							{:else if enemyVisual === 'guardian'}
								<path class="enemy-claw" d="m64 48 8-23 18 14 17-16 9 27-17-5-12 9-15-7Z" />
							{:else if enemyVisual === 'wolf'}
								<path class="enemy-head" d="m68 50-20-27 27 13 15-21 8 29Zm42-3 22-24-8 35-16 8Z" />
								<path class="enemy-claw" d="m72 76 18 8 18-8-7 15-12 5-12-5Z" />
							{:else if enemyVisual === 'spider'}
								<path class="enemy-feature" d="m70 57 1-13 8 12Zm12-4 7-16 5 17Zm16 1 11-13 1 16Z" />
							{:else if enemyVisual === 'spirit'}
								<path class="enemy-feature" d="M90 17 97 34 114 28 104 44 119 54 100 53 91 70 84 53 65 56 80 43 70 28 87 34Z" />
							{:else if enemyVisual === 'owl'}
								<path class="enemy-feature" d="m65 49 4-24 17 14 5-23 13 24 19-13-5 27-24 10Z" />
								<path class="enemy-claw" d="m82 70 9 7 9-7-9 19Z" />
							{:else if enemyVisual === 'root-master'}
								<path class="enemy-feature" d="M64 54Q46 36 56 17Q72 31 80 36Q79 13 93 9Q101 29 99 39Q117 25 132 20Q130 44 113 56Z" />
							{:else if enemyVisual === 'fish'}
								<path class="enemy-feature" d="m65 46 10-27 15 21 16-19 8 29-23 9Z" />
								<path d="m64 68 8 5m-8 4 8 5" fill="none" stroke="#b5c5b8" stroke-width="3" />
							{:else if enemyVisual === 'miner'}
								<path class="enemy-claw" d="m58 49 5-20 26-9 29 9 7 22-18-7-14 8-16-6Z" />
								<path d="M83 31h15" stroke="#ffe78a" stroke-width="4" />
							{:else if enemyVisual === 'golem'}
								<path class="enemy-feature" d="m65 47 14-29 12 20 15-31 13 38-25 16Z" />
							{:else if enemyVisual === 'siren'}
								<path class="enemy-feature" d="M62 54Q57 26 74 12Q73 35 91 37Q106 24 120 13Q121 42 110 57L91 67Z" />
							{:else if enemyVisual === 'water-master'}
								<path class="enemy-feature" d="m63 50 8-30 19 22 18-23 11 33-27 13Z" />
								<path d="M76 69q15-9 30 0" fill="none" stroke="#b5c5b8" stroke-width="3" />
							{:else if enemyVisual === 'sentinel'}
								<path class="enemy-claw" d="m66 49 8-25 17 15 17-16 10 29-19-7-13 9Z" />
							{:else if enemyVisual === 'knight'}
								<path class="enemy-claw" d="m63 50 8-24 20 13 18-15 10 27-19-5-14 9Z" />
							{:else if enemyVisual === 'chimera'}
								<path class="enemy-feature" d="m65 49 7-26 17 19 13-27 15 30-23 11Z" />
								<path class="enemy-head" d="M56 70 47 61l-7 8 13 15Zm69 0 9-9 7 8-13 15Z" />
							{:else if enemyVisual === 'cultist'}
								<path class="enemy-body" d="m56 70 6-39 28-22 31 24 4 39-17-15-15-9-18 8Z" />
								<path class="enemy-feature" d="m88 23 4-10 4 10-4 10Z" />
							{:else if enemyVisual === 'sovereign'}
								<path class="enemy-feature" d="m62 49 3-27 15 17 11-27 12 27 17-17 1 29-29 12Z" />
							{/if}
							<path d="m70 65 17-8-2 10-15 5Zm26-8 18 8-3 8-15-6Z" fill="#ffe78a" />
							<path d="m82 91 9 5 9-6" fill="none" stroke="#211421" stroke-width="4" stroke-linecap="round" />
							<path d="m72 112 18 12 19-12-5 30-14 8-14-8Z" fill="rgba(12,10,24,.55)" />
						</svg>
					</div>
					{#if lastDamageDealt > 0}
						<div class="damage-number" class:critical={lastAttackCritical}>-{lastDamageDealt}</div>
					{/if}
					<div class="combatant-status">
						<p class="enemy-rank">{enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1 ? (selectedPhase === 4 ? t.boss : t.miniBoss) : t.enemy}</p>
						<h2>{phases[selectedPhase - 1].enemies[language][enemyIndex]}</h2>
						<div class="bar enemy-bar"><span style={`width:${Math.max(0, enemyHp / enemyMaxHp(selectedPhase) * 100)}%`}></span></div>
						<p>{Math.max(0, enemyHp)} HP</p>
					</div>
				</div>
			</div>
			{#if criticalFx || enemyCriticalFx}
				<div class="critical-banner" role="status" aria-live="polite">{criticalFx ? t.criticalHit : t.enemyCritical}</div>
			{/if}
			{#if comboFx}
				<div class="combo-banner" role="status" aria-live="polite"><strong>{t.comboHit}</strong> {comboName}</div>
			{/if}
			<p class="battle-message">{battleMessage}</p>
			<div class="battle-actions">
				{#each selectedAttacks as move (move.id)}
					<button
						class={`secondary attack-button attack-kind-${move.kind} attack-element-${move.effect}`}
						disabled={!canUseAttack(move) || actionAnimating || phaseIntro || enemyDefeatedFx || playerDefeatedFx || finisherActive}
						on:click={() => attack(move)}
						title={`${move.damage} ${t.damage} · ${t.speed} ${move.speed} · ${t.range} ${move.range} · ${effectLabel(move.effect)}`}
					>
						<span>{move.name}</span>
						<small>{move.damage} · {effectLabel(move.effect)}{move.kind === 'special' ? ` · ${specialUsesRemaining}` : move.kind === 'exclusive' ? ` · ${exclusiveUsesRemaining}` : ''}</small>
					</button>
				{/each}
				<button
					class="secondary attack-button heal-attack"
					disabled={healingItems === 0 || playerHp >= playerMaxHp || actionAnimating || phaseIntro || enemyDefeatedFx || playerDefeatedFx || finisherActive}
					on:click={heal}
				>{t.heal} ({healingItems})</button>
			</div>

			{#if finisherActive}
				<div class={`finisher-overlay finisher-${playerProfile.finisherEffect}`} role="status" aria-live="assertive">
					<div class="finisher-sigil" aria-hidden="true"></div>
					<div class="finisher-particles" aria-hidden="true">
						{#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as particle}
							<span style={`--particle-angle:${particle * 30}deg;--particle-delay:${particle * .06}s`}></span>
						{/each}
					</div>
					<p class="finisher-kicker">{t.finisherLabel}</p>
					<h2>{language === 'pt' ? 'Você venceu a fase' : 'You won the phase'}</h2>
					<span class="finisher-caption">{phases[selectedPhase - 1].name[language]}</span>
					<strong class="phase-reward-victory">
						{language === 'pt'
							? `Você venceu o inimigo e conquistou: ${phaseRewards[selectedPhase - 1].name.pt}`
							: `You defeated the enemy and conquered: ${phaseRewards[selectedPhase - 1].name.en}`}
					</strong>
				</div>
			{/if}
			{#if phaseIntro}
				<div class="phase-overlay phase-intro" role="status" aria-live="polite">
					<p class="phase-intro-kicker">{t.journeyBegins}</p>
					<div class="phase-icon">{selectedPhase}</div>
					<h2>{t.phase} {selectedPhase}</h2>
					<p class="phase-intro-name">{phases[selectedPhase - 1].name[language]}</p>
					<span class="phase-intro-caption">{t.phasePresentation}</span>
				</div>
			{/if}
			{#if playerDefeatedFx}
				<div class="defeat-overlay" role="status" aria-live="assertive">
					<h2>{t.playerDefeated}</h2>
					<p>{t.lossText}</p>
				</div>
			{/if}
		</section>
	{:else if screen === 'store'}
		<section class="journey-shop" aria-labelledby="shop-title">
			<header class="shop-header">
				<div>
					<p class="eyebrow">{t.shopPhase(selectedPhase, phases[selectedPhase - 1].name[language])}</p>
					<h1 id="shop-title">{t.shopTitle}</h1>
					<p>{t.shopSubtitle}</p>
				</div>
				<div class="shop-balance" class:shop-score-anim={shopScoreAnimating} aria-live="polite">
					<span>{t.shopBalance}</span>
					<strong>{score}</strong>
					<small>{t.score}</small>
				</div>
			</header>
			{#if shopNotice}
				<p class="shop-notice" role="status" aria-live="polite">{shopNotice}</p>
			{/if}
			<div class="shop-categories">
				{#each shopCategories as category}
					<section class="shop-category">
						<h2>{t.shopCategories[category]}</h2>
						<div class="shop-grid">
							{#each shopItems.filter((item) => item.category === category) as item (item.id)}
								{@const itemPrice = shopItemPrice(item, shopPurchasedLevels)}
								{@const availability = shopItemAvailability(item, score, shopPurchasedLevels, healingItems, MAX_HEALING_ITEMS, t)}
								<article class="shop-card" class:purchased={lastPurchasedItem === item.id}>
									<div class="shop-item-heading">
										<span class="shop-item-icon" aria-hidden="true">{item.icon}</span>
										<div>
											<h3>{item.name[language]}</h3>
										</div>
									</div>
									<div class="shop-item-details">
										<span>{shopItemStatus(item, shopPurchasedLevels, healingItems, MAX_HEALING_ITEMS, t)}</span>
										<strong>{itemPrice} {t.score}</strong>
									</div>
									{#if item.maxLevel !== null}
										<div
											class="shop-item-progress"
											role="progressbar"
											aria-label={shopItemStatus(item, shopPurchasedLevels, healingItems, MAX_HEALING_ITEMS, t)}
											aria-valuemin="0"
											aria-valuemax={item.maxLevel}
											aria-valuenow={shopPurchasedLevels[item.id]}
										>
											<span style={`width:${shopPurchasedLevels[item.id] / item.maxLevel * 100}%`}></span>
										</div>
									{/if}
									{#if availability}
										<p class="shop-item-unavailable" role="status">{availability}</p>
									{/if}
									<button class="primary shop-buy" disabled={!canBuyShopItem(item, score, purchaseLock, shopPurchasedLevels, healingItems)} on:click={() => buyShopItem(item)}>
										{t.buy} · {itemPrice}
									</button>
								</article>
							{/each}
						</div>
					</section>
				{/each}
			</div>
			<footer class="shop-footer">
				<p>{t.currentScore}: <strong>{score}</strong></p>
				<button class="primary continue-journey" disabled={purchaseLock} on:click={continueFromShop}>{t.continueJourney}</button>
			</footer>
		</section>
	{:else if screen === 'relics'}
		<section class="relic-event" class:altar-awakening={relicActivationStarted} aria-labelledby="relic-event-title">
			<header class="event-heading">
				<p class="eyebrow">{t.phase} 4</p>
				<h1 id="relic-event-title">{t.relicsTitle}</h1>
				<p>{t.relicsIntro}</p>
			</header>
			<div class="altar-stage">
				<svg class="altar-illustration" viewBox="0 0 760 340" role="img" aria-label={t.relicsTitle}>
					<defs>
						<linearGradient id="altar-stone" x1="0" x2="1" y1="0" y2="1">
							<stop stop-color="#65536d" />
							<stop offset="1" stop-color="#211e34" />
						</linearGradient>
						<radialGradient id="altar-glow">
							<stop stop-color="#83e8ff" stop-opacity=".85" />
							<stop offset="1" stop-color="#83e8ff" stop-opacity="0" />
						</radialGradient>
					</defs>
					<ellipse cx="380" cy="292" rx="300" ry="33" fill="#070a18" opacity=".7" />
					<ellipse class="altar-light-pool" cx="380" cy="270" rx="170" ry="60" fill="url(#altar-glow)" />
					<path d="M225 235 270 198h220l45 37-30 30H255Z" fill="url(#altar-stone)" stroke="#bca7ca" stroke-opacity=".5" stroke-width="4" />
					<path d="m270 198 30-45h160l30 45Z" fill="#7e6a87" stroke="#dac6df" stroke-opacity=".45" stroke-width="4" />
					<path d="M300 153 323 91h114l23 62Z" fill="url(#altar-stone)" stroke="#c7b1d0" stroke-opacity=".5" stroke-width="4" />
					<path d="m325 91 19-38h72l19 38Z" fill="#82708a" stroke="#dac6df" stroke-opacity=".45" stroke-width="4" />
					<path d="M380 65v143m-36-80 36 23 36-23" fill="none" stroke="#b8efff" stroke-opacity=".55" stroke-width="5" />
					<circle cx="380" cy="131" r="52" fill="url(#altar-glow)" opacity=".3" />
				</svg>
				<div class="altar-sockets">
					{#each phaseRewards as relic, index}
						{@const placedRelic = altarSlots[index]}
						<button
							class="relic-socket"
							class:filled={placedRelic !== null}
							class:charged={relicActivationStarted}
							style={`--socket-index:${index};`}
							aria-label={`${t.relicSlotLabels[index]}: ${placedRelic !== null ? relic.name[language] : t.socketEmpty}`}
							disabled={relicActivationStarted || placedRelic !== null || selectedAltarRelic === null}
							on:click={() => placeAltarRelic(index)}
						>
							<span>{placedRelic !== null ? relicIcons[placedRelic] : '◇'}</span>
							<strong>{t.relicSlotLabels[index]}</strong>
							<small>{placedRelic !== null ? relic.name[language] : t.socketEmpty}</small>
						</button>
					{/each}
				</div>
				{#if relicActivationStarted}
					<div class="altar-energy" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
				{/if}
			</div>
			<div class="event-relic-inventory">
				{#each phaseRewards as relic, index}
					<button
						class="event-relic-card"
						class:selected={selectedAltarRelic === index}
						class:slotted={altarSlots.includes(index)}
						disabled={!collectedRelics.has(index) || altarSlots.includes(index) || relicActivationStarted}
						on:click={() => selectAltarRelic(index)}
					>
						<span aria-hidden="true">{relicIcons[index]}</span>
						<strong>{relic.name[language]}</strong>
						<small>{altarSlots.includes(index) ? t.relicPlaced : t.relicsInstruction}</small>
					</button>
				{/each}
			</div>
			<p class="event-feedback" role="status" aria-live="polite">
				{altarMessage || (relicActivationStarted ? t.relicActivation : t.relicsInstruction)}
			</p>
			<button class="primary continue-journey" disabled={!relicActivationComplete} on:click={continueFromRelicEvent}>{t.relicsContinue}</button>
		</section>
	{:else if screen === 'boat'}
		<section class="boat-stage" class:boat-awakening={boatActivation} aria-labelledby="boat-title">
			{#if phaseIntro}
				<div class="phase-overlay phase-intro" role="status" aria-live="polite">
					<p class="phase-intro-kicker">{t.journeyBegins}</p>
					<div class="phase-icon">5</div>
					<h2>{t.phase} 5</h2>
					<span class="phase-intro-caption">{t.phasePresentation}</span>
				</div>
			{/if}
			<div class="boat-puzzle">
				<div class="boat-compartments">
					{#each t.boatSlotLabels as slotLabel, index}
						{@const installedRelic = boatSlots[index]}
						<button
							class="boat-compartment"
							class:filled={installedRelic !== null}
							class:charged={boatActivation}
							disabled={boatActivation || boatPuzzleCompleted || installedRelic !== null || !collectedRelics.has(index)}
							on:click={() => placeBoatRelic(index)}
						>
							<span>{installedRelic !== null ? '✓' : '+'}</span>
							<strong>{installedRelic !== null ? phaseRewards[index].name[language] : slotLabel}</strong>
						</button>
					{/each}
				</div>
				<div class="boat-relic-display" aria-label={language === 'pt' ? 'Relíquias do barco' : 'Boat relics'}>
					{#each phaseRewards as relic, index}
						<div class:installed={boatSlots[index] !== null}>
							<span>{relicIcons[index]}</span>
							<strong>{relic.name[language]}</strong>
						</div>
					{/each}
				</div>
			</div>
			{#if !phaseIntro}
				<p class="event-feedback" role="status" aria-live="polite">
					{boatMessage || (boatActivation ? t.boatActivation : t.boatInstruction)}
				</p>
			{/if}
			{#if boatActivation}
				<div class="escape-animation" role="status" aria-live="assertive">
					<svg viewBox="0 0 240 120" aria-hidden="true">
						<path d="M26 78h185l-26 28H55Z" fill="#9e6843" stroke="#f0c98e" stroke-width="5" />
						<path d="M117 22v55H73Zm9 7 50 46h-50Z" fill="#e8dcc0" stroke="#f0c98e" stroke-width="4" />
						<path d="M15 112q22-11 44 0t44 0 44 0 44 0 44 0" fill="none" stroke="#83d8ed" stroke-width="5" />
					</svg>
					<strong>{t.boatActivation}</strong>
					<p>{t.escapeInProgress}</p>
				</div>
			{/if}
		</section>
	{:else}
		<section class="result-box" class:boss-victory={resultType === 'victory'} class:player-defeat={resultType === 'loss'}>
			{#if resultType === 'victory'}
				<div class="result-burst" aria-hidden="true"></div>
				{#if boatPuzzleCompleted}
					<h1>{t.escapeTitle}</h1>
					<p>{language === 'pt'
						? 'Parabéns! Você venceu os inimigos, chegou ao barco e fugiu da ilha. O que quer fazer agora?'
						: 'Congratulations! You defeated the enemies, reached the boat and escaped the island. What would you like to do now?'}</p>
				{:else}
					<p class="boss-clear-label">{t.bossDefeated}</p>
					<h1>{t.escapeTitle}</h1>
					<p>{t.victoryText}</p>
					<div class="reward-notice">
						<span>{t.reward}</span>
						<strong>{phaseRewards[completedPhase - 1]?.name[language] ?? ''}</strong>
						<p>{phaseRewards[completedPhase - 1]?.description[language] ?? ''}</p>
					</div>
				{/if}
			{:else}
				<div class="result-burst" aria-hidden="true"></div>
				<h1>{t.loss}</h1>
				<p>{t.lossText}</p>
			{/if}
			<p class="result-score">{t.currentScore}: <strong>{score}</strong></p>
			<div class="result-actions">
				{#if boatPuzzleCompleted}
					<button class="primary" on:click={restartToMap}>{language === 'pt' ? 'Jogar novamente' : 'Play again'}</button>
					<a class="secondary" href="/">{language === 'pt' ? 'Voltar para a home' : 'Back to home'}</a>
				{:else}
					<button class="primary" on:click={returnToMap}>{t.backMap}</button>
					<a class="secondary" href="/">{t.backHome}</a>
				{/if}
			</div>
		</section>
	{/if}
</main>

<style>
.game-page { min-height:100vh; display:grid; place-items:center; padding:2.5rem 1.2rem; background:url('/images/background.jpeg') center/cover no-repeat fixed; }
.game-page.map-screen { background:none; }
.game-page.phase-one-battle { background:url('/images/fase1.png') center/cover no-repeat fixed; }
.game-page.combat-layout { height:100vh; min-height:100vh; padding:0; overflow:hidden; }
.game-page.phase-two-battle { background:url('/images/fase2.jpeg') center/cover no-repeat fixed; }
.game-page.phase-three-battle { background:url('/images/fase3.jpeg') center/cover no-repeat fixed; }
.game-page.phase-four-battle { background:url('/images/fase4.jpeg') center/cover no-repeat fixed; }
.game-page.phase-five-screen { background:url('/images/fase5.jpeg') center/cover no-repeat fixed; }
.phase-reward-victory { display:block; margin-top:1rem; color:#fff1b7; font-size:clamp(1.35rem,3vw,2.2rem); line-height:1.15; text-shadow:0 3px 14px rgba(0,0,0,.85),0 0 22px rgba(255,218,112,.5); }
.finisher-overlay h2 { font-size:clamp(2.2rem,5vw,4.2rem); }
.finisher-overlay .phase-reward-victory { font-size:clamp(1.5rem,3.5vw,2.6rem); }
.story-box,.result-box { width:min(860px,92vw); max-height:82vh; overflow:auto; border:2px solid rgba(255,255,255,.9); border-radius:12px; background:rgba(7,7,22,.58); padding:2.2rem 3rem; text-align:center; box-shadow:0 0 45px rgba(87,72,179,.25); backdrop-filter:blur(2px); }
.story-box h1,.result-box h1 { font-size:clamp(2.2rem,5vw,4.2rem); margin:.2rem 0 1.2rem; }
.story-text { text-align:left; line-height:1.65; color:#ededf7; }
.primary,.secondary { border:1px solid white; color:white; background:rgba(77,66,150,.72); padding:.7rem 1.4rem; border-radius:5px; cursor:pointer; text-decoration:none; display:inline-block; transition:.2s; }
.secondary { background:rgba(18,18,38,.75); }
.primary:hover,.secondary:hover { box-shadow:0 0 18px rgba(220,223,235,.8); transform:translateY(-2px); }
.primary:disabled { opacity:.35; cursor:not-allowed; box-shadow:none; transform:none; }
.story-actions { display:flex; justify-content:space-between; gap:.75rem; margin-top:1.25rem; }

.map-layout { width:98vw; height:calc(100vh - 5rem); display:grid; grid-template-columns:minmax(0,3.15fr) minmax(220px,.85fr); gap:1rem; align-items:stretch; will-change:opacity,transform,filter; }
.map-layout.journey-exiting { pointer-events:none; animation:journey-exit .42s ease-in both; }
.map-panel,.journey-panel { border:0; background:transparent; border-radius:0; }
.map-panel { min-width:0; padding:0; display:flex; flex-direction:column; }
.journey-panel { padding:1.5rem 1.1rem; }
.island-map { width:100%; height:100%; margin:auto; position:relative; overflow:hidden; border:0; border-radius:0; filter:none; }
.island-map img { width:100%; height:100%; object-fit:fill; }
.map-matrix { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); clip-path:inset(50%); white-space:nowrap; }
.map-point { position:absolute; transform:translate(-50%,-50%); width:43px; height:43px; display:grid; place-items:center; border-radius:50%; border:2px solid #fff; color:white; background:#5d41a5; font-weight:700; cursor:pointer; box-shadow:0 0 16px #927ad8,0 3px 8px #05050b; z-index:2; transition:transform .2s,box-shadow .2s,background .2s; }
.map-point:hover { transform:translate(-50%,-50%) scale(1.13); box-shadow:0 0 24px #c7b5ff,0 3px 8px #05050b; }
.map-point:focus-visible { outline:3px solid #ffe69a; outline-offset:3px; }
.map-point > span { line-height:1; }
.map-point.selected { transform:translate(-50%,-50%) scale(1.12); background:#b9b5ca; color:#151129; }
.map-point.locked { background:#181722; color:#aaa; border-color:#aaa; box-shadow:0 0 10px rgba(0,0,0,.7); }
.map-point.locked.selected { border-color:#f0dc9a; color:#fff; background:#302b41; }
.map-point.unlocked { border-color:#d5ffe6; box-shadow:0 0 16px rgba(96,255,177,.58),0 3px 8px #05050b; }
.map-point.newly-unlocked { animation:phase-unlocked-pulse 1.25s ease-in-out infinite; }
.map-point-lock { position:absolute; right:-5px; top:-5px; width:17px; height:18px; padding:2px; overflow:visible; fill:#ded9ed; stroke:#171421; stroke-width:1.6; }
.map-point.completed { background:#45a58b; }
.journey-panel { align-self:stretch; display:flex; flex-direction:column; justify-content:center; }
.journey-card { width:100%; max-width:360px; margin:auto; padding:clamp(1.2rem,2vw,1.8rem); border:1px solid rgba(226,224,255,.2); border-radius:16px; background:linear-gradient(150deg,rgba(31,29,67,.94),rgba(10,9,29,.92)); box-shadow:0 18px 48px rgba(0,0,0,.32),inset 0 1px rgba(255,255,255,.06); backdrop-filter:blur(12px); }
.journey-card .eyebrow { display:flex; align-items:center; gap:.65rem; margin:0 0 1.15rem; font-size:.68rem; letter-spacing:.16em; }
.journey-card .eyebrow::after { content:""; height:1px; flex:1; background:linear-gradient(90deg,rgba(170,164,211,.5),transparent); }
.phase-preview { position:relative; height:92px; display:flex; align-items:flex-end; padding:.55rem .7rem; margin:-.5rem 0 1rem; overflow:hidden; border:1px solid rgba(226,224,255,.25); border-radius:10px; background-color:#10172a; background-image:linear-gradient(0deg,rgba(4,6,16,.82),transparent 80%),url('/images/mapa.jpeg'); background-size:cover,250% auto; background-position:center,50% 50%; box-shadow:inset 0 0 24px rgba(0,0,0,.4); transition:filter .25s,border-color .25s; }
.phase-preview > span { position:relative; z-index:1; color:#fff; font-size:.7rem; font-weight:800; letter-spacing:.12em; text-transform:uppercase; text-shadow:0 1px 5px #000; }
.phase-preview-1 { background-position:center,7% 84%; }
.phase-preview-2 { background-position:center,60% 83%; }
.phase-preview-3 { background-position:center,24% 16%; }
.phase-preview-4 { background-position:center,88% 12%; }
.phase-preview-5 { background-position:center,93% 51%; }
.phase-preview.preview-locked { filter:grayscale(.72) brightness(.76); }
.phase-preview-lock { position:absolute; top:50%; left:50%; width:30px; height:34px; transform:translate(-50%,-50%); fill:rgba(20,19,33,.88); stroke:#eee5ca; stroke-width:2.5; filter:drop-shadow(0 3px 5px #000); }
.phase-unlock-notice { margin:0 0 .85rem; padding:.55rem .65rem; border:1px solid rgba(142,255,189,.5); border-radius:8px; color:#d5ffe6; background:rgba(43,117,77,.24); font-size:.75rem; font-weight:800; line-height:1.4; animation:unlock-notice-enter .35s ease-out both; }
.phase-heading { display:flex; align-items:center; gap:.85rem; margin-bottom:1.2rem; }
.phase-number { flex:0 0 48px; width:48px; height:48px; display:grid; place-items:center; border:1px solid rgba(220,213,255,.62); border-radius:50%; color:#fff; background:radial-gradient(circle at 35% 30%,#8273c5,#40356f); box-shadow:0 0 20px rgba(122,103,194,.35); font-family:Cinzel,serif; font-size:1.35rem; }
.phase-heading h2 { margin:0; font-size:clamp(1.25rem,1.8vw,1.65rem); line-height:1.2; }
.difficulty-row { display:flex; justify-content:space-between; align-items:center; gap:.75rem; margin:0; padding:.9rem 0; border-top:1px solid rgba(255,255,255,.12); border-bottom:1px solid rgba(255,255,255,.12); color:#c9c5df; font-size:.88rem; }
.difficulty-value { padding:.35rem .65rem; border:1px solid rgba(205,194,255,.28); border-radius:999px; color:#f3efff; background:rgba(113,99,184,.2); }
.phase-availability { display:flex; align-items:center; gap:.55rem; margin:.8rem 0; padding:.55rem .7rem; border:1px solid rgba(240,185,173,.34); border-radius:8px; color:#f3c4b8; background:rgba(123,48,54,.17); font-size:.76rem; }
.phase-availability.available { border-color:rgba(141,236,190,.34); color:#c8f5d9; background:rgba(47,111,83,.18); }
.phase-availability.completed { border-color:rgba(141,236,190,.58); background:rgba(47,111,83,.28); }
.phase-requirement-summary { margin:.6rem 0; color:#c8c3dc; font-size:.78rem; }
.phase-requirements { margin:.7rem 0; padding:.7rem; border:1px solid rgba(226,224,255,.14); border-radius:9px; background:rgba(255,255,255,.035); }
.phase-requirements h3 { margin:0 0 .55rem; color:#e4ddfa; font-size:.72rem; letter-spacing:.04em; }
.phase-requirements ul { display:grid; gap:.45rem; margin:0; padding:0; list-style:none; }
.phase-requirements li { display:grid; grid-template-columns:18px minmax(0,1fr) auto; align-items:center; gap:.4rem; color:#dfdbea; font-size:.69rem; line-height:1.3; }
.requirement-icon { width:17px; height:17px; display:grid; place-items:center; color:#f3cf96; font-size:.78rem; }
.requirement-icon.requirement-relic,.requirement-icon.requirement-event { color:#ceb5ff; }
.requirement-complete .requirement-icon { color:#8ce4ad; font-weight:900; }
.requirement-label { min-width:0; }
.phase-requirements li strong { color:#f0bcb2; font-size:.6rem; text-align:right; }
.phase-requirements li.requirement-complete strong { color:#a5e8bd; }
.phase-lock-explanation { margin:.65rem 0; color:#f1c0b9; font-size:.7rem; line-height:1.4; }
.eyebrow { text-transform:uppercase; letter-spacing:.18em; color:#aaa4d3; font-size:.75rem; }
.journey-panel .primary { width:100%; min-height:48px; margin:1.2rem 0 .65rem; font-weight:700; }
.start-journey { transform-origin:center; }
.start-journey.starting { animation:journey-button-press .42s ease-in both; }
.home-link { min-height:44px; display:flex; align-items:center; justify-content:center; gap:.5rem; border:1px solid rgba(226,224,255,.2); border-radius:5px; color:#e7e4f6; background:rgba(255,255,255,.04); text-decoration:none; transition:background .2s,border-color .2s; }
.home-link:hover { border-color:rgba(226,224,255,.5); background:rgba(255,255,255,.1); }

.battle { width:min(950px,94vw); border:1px solid rgba(255,255,255,.7); border-radius:12px; background:rgba(7,7,22,.82); padding:1.5rem; position:relative; overflow:hidden; }
.combat-layout .battle { width:min(1440px,100%); height:100vh; padding:1rem 1.5rem; border:0; background:transparent; box-shadow:none; overflow:visible; }
.combat-layout .battle header { position:relative; z-index:4; width:min(950px,100%); margin:8rem auto 0; padding:.75rem 1rem; border:1px solid rgba(255,255,255,.55); border-radius:12px; background:rgba(7,7,22,.68); box-shadow:0 8px 28px rgba(0,0,0,.25); backdrop-filter:blur(8px); }
.battle-back-map { position:fixed; top:max(.8rem,env(safe-area-inset-top)); left:max(.8rem,env(safe-area-inset-left)); z-index:20; min-height:42px; padding:.55rem .9rem; border:1px solid rgba(255,255,255,.7); border-radius:8px; color:#fff; background:rgba(13,12,32,.88); box-shadow:0 5px 18px rgba(0,0,0,.35); font-weight:700; cursor:pointer; backdrop-filter:blur(8px); transition:background .2s,transform .2s,opacity .2s; }
.battle-back-map:hover:not(:disabled) { transform:translateY(-2px); background:rgba(76,63,137,.94); }
.battle-back-map:disabled { opacity:.5; cursor:not-allowed; }
.combat-layout .fighters { position:absolute; inset:13rem 1.5rem 5.5rem; display:block; padding:0; pointer-events:none; }
.combat-layout .fighter { position:absolute; bottom:0; width:clamp(180px,22vw,280px); height:100%; pointer-events:auto; }
.combat-layout .player-fighter { left:5%; }
.combat-layout .enemy-fighter { right:5%; }
.combat-layout .character-stage { position:absolute; top:auto; bottom:0; left:50%; translate:-50% 0; width:auto; max-width:100%; height:clamp(250px,42vh,340px); aspect-ratio:180 / 220; margin:0; }
.combat-layout .combatant-status { position:absolute; top:0; left:0; right:0; z-index:3; padding:.7rem .85rem; border:1px solid rgba(255,255,255,.3); border-radius:12px; background:rgba(6,7,22,.75); box-shadow:0 8px 24px rgba(0,0,0,.25); backdrop-filter:blur(8px); }
.combat-layout .combatant-status h2 { margin:.15rem 0 .45rem; font-size:clamp(1rem,1.5vw,1.3rem); line-height:1.2; }
.combat-layout .combatant-status > p { margin:.35rem 0 0; font-size:.82rem; }
.combat-layout .enemy-rank { margin:0 0 .3rem; font-size:.64rem; }
.combat-layout .bar { width:100%; margin:.35rem auto; }
.combat-layout .versus { position:absolute; top:53%; left:50%; z-index:2; transform:translate(-50%,-50%); padding:.6rem .8rem; border:1px solid rgba(255,255,255,.28); border-radius:50%; background:rgba(6,7,22,.58); }
.combat-layout .battle-message { position:absolute; bottom:5.3rem; left:50%; z-index:4; width:min(650px,calc(100% - 2rem)); margin:0; padding:.55rem .9rem; transform:translateX(-50%); border:1px solid rgba(255,255,255,.2); border-radius:8px; background:rgba(6,7,22,.78); backdrop-filter:blur(8px); }
.combat-layout .battle-actions { position:absolute; bottom:.8rem; left:50%; z-index:4; width:min(850px,calc(100% - 2rem)); padding:.55rem; transform:translateX(-50%); border:1px solid rgba(255,255,255,.25); border-radius:12px; background:rgba(6,7,22,.82); box-shadow:0 8px 28px rgba(0,0,0,.3); backdrop-filter:blur(8px); }
.combat-layout .attack-button,.combat-layout .back-map-button { min-height:44px; padding:.55rem .8rem; font-size:.84rem; white-space:nowrap; }
.battle header { display:flex; justify-content:center; align-items:center; gap:1rem; border-bottom:1px solid rgba(255,255,255,.18); padding-bottom:1rem; }
.battle header span,.difficulty { color:#beb8df; }
.battle-header-meta { width:100%; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:.6rem .85rem; text-align:center; }
.score-display { display:grid; gap:.1rem; min-width:4rem; }
.score-display span { color:#beb8df; font-size:.62rem; }
.score-display strong { color:#f1dd9b; font-size:.92rem; }
.healing-count { padding:.35rem .55rem; border:1px solid rgba(168,231,199,.34); border-radius:999px; color:#b8f1d2; background:rgba(47,111,83,.2); font-size:.72rem; font-weight:700; white-space:nowrap; }
.encounter-progress { color:#e7e4f6; font-size:.8rem; font-weight:700; white-space:nowrap; }
.game-feedback { position:absolute; top:8.4rem; left:50%; z-index:12; width:min(440px,calc(100% - 2rem)); padding:.75rem 1rem; transform:translateX(-50%); border:1px solid rgba(241,221,155,.55); border-radius:10px; color:#fff5d5; background:rgba(24,18,42,.94); box-shadow:0 10px 32px rgba(0,0,0,.4),0 0 22px rgba(241,221,155,.16); text-align:center; font-size:.82rem; font-weight:700; line-height:1.45; white-space:pre-line; animation:feedback-pop .28s ease-out both; pointer-events:none; }
.points-notification { position:fixed; right:max(1rem,env(safe-area-inset-right)); bottom:max(1rem,env(safe-area-inset-bottom)); z-index:50; max-width:min(280px,calc(100vw - 2rem)); padding:.65rem .85rem; border:1px solid rgba(241,221,155,.7); border-radius:8px; color:#fff5d5; background:rgba(24,18,42,.96); box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 18px rgba(241,221,155,.18); text-align:right; font-size:.78rem; font-weight:800; white-space:nowrap; animation:feedback-pop .28s ease-out both; pointer-events:none; }
.fighters { display:grid; grid-template-columns:1fr auto 1fr; gap:1.5rem; align-items:center; text-align:center; padding:2rem 0 1rem; }
.character-stage { width:min(100%,170px); height:190px; position:relative; margin:auto; display:grid; place-items:center; }
.character-stage::after { content:""; position:absolute; inset:0; z-index:2; pointer-events:none; opacity:0; background:linear-gradient(135deg,transparent 43%,rgba(255,255,255,.95) 48%,rgba(190,163,255,.85) 51%,transparent 56%); }
.character-stage::before { content:""; position:absolute; inset:15%; z-index:1; border:2px solid rgba(170,231,255,.8); border-radius:50%; opacity:0; pointer-events:none; }
.character-art { width:100%; height:100%; overflow:visible; filter:drop-shadow(0 10px 12px rgba(0,0,0,.4)); }
.player-avatar { transform-origin:center bottom; animation:hero-idle 2.6s ease-in-out infinite; }
.hero-cape { transform-box:fill-box; transform-origin:50% 20%; animation:cape-sway 2.8s ease-in-out infinite; }
.hero-torso,.hero-armor { transform-box:fill-box; transform-origin:center 15%; animation:hero-breathe 2.6s ease-in-out infinite; }
.hero-head { transform-box:fill-box; transform-origin:center bottom; animation:hero-look 4s ease-in-out infinite; }
.hero-sword-arm { transform-box:fill-box; transform-origin:35% 62%; }
.hero-sword-arm.weapon-swing { animation:hero-sword-swing .54s cubic-bezier(.2,.8,.25,1); }
.enemy-avatar { transform-origin:center bottom; animation:enemy-idle 2.2s ease-in-out infinite; }
.enemy-avatar .enemy-head { transform-box:fill-box; transform-origin:center bottom; animation:enemy-look 3s ease-in-out infinite; }
.enemy-avatar .enemy-claw { transform-box:fill-box; transform-origin:50% 15%; animation:enemy-claw-idle 2s ease-in-out infinite; }
.enemy-avatar .enemy-feature { transform-box:fill-box; transform-origin:center bottom; animation:enemy-feature-sway 3s ease-in-out infinite; }
.enemy-avatar .enemy-aura { animation:aura-pulse 2.4s ease-in-out infinite; }
.fighter.enemy-attacking .enemy-claw { animation:enemy-claw-swipe var(--enemy-action-duration,.38s) ease-in-out; }
.fighter.enemy-attacking .enemy-head { animation:enemy-head-strike var(--enemy-action-duration,.38s) ease-in-out; }
.fighter.enemy-attacking .enemy-feature { animation:enemy-feature-rush var(--enemy-action-duration,.38s) ease-in-out; }
.enemy-body { fill:#34495c; }
.enemy-accent { fill:#567b88; }
.enemy-feature { fill:#83d6ce; }
.enemy-head { fill:#546d78; }
.enemy-claw { fill:#b5c5b8; }
.enemy-aura { fill:#83d6ce; }
.enemy-avatar.phase-2 .enemy-body { fill:#294b39; }
.enemy-avatar.phase-2 .enemy-accent { fill:#43744a; }
.enemy-avatar.phase-2 .enemy-feature { fill:#a3d779; }
.enemy-avatar.phase-2 .enemy-head { fill:#3e6042; }
.enemy-avatar.phase-2 .enemy-claw { fill:#c1e690; }
.enemy-avatar.phase-2 .enemy-aura { fill:#a3d779; }
.enemy-avatar.phase-3 .enemy-body { fill:#263e58; }
.enemy-avatar.phase-3 .enemy-accent { fill:#3d7397; }
.enemy-avatar.phase-3 .enemy-feature { fill:#70e4f1; }
.enemy-avatar.phase-3 .enemy-head { fill:#35617e; }
.enemy-avatar.phase-3 .enemy-claw { fill:#a5eaff; }
.enemy-avatar.phase-3 .enemy-aura { fill:#70e4f1; }
.enemy-avatar.phase-4 .enemy-body { fill:#322743; }
.enemy-avatar.phase-4 .enemy-accent { fill:#573b69; }
.enemy-avatar.phase-4 .enemy-feature { fill:#d679ff; }
.enemy-avatar.phase-4 .enemy-head { fill:#42304d; }
.enemy-avatar.phase-4 .enemy-claw { fill:#ec9dff; }
.enemy-avatar.phase-4 .enemy-aura { fill:#d679ff; }
.enemy-avatar.boss-enemy .character-art { transform:scale(1.08); filter:drop-shadow(0 0 16px rgba(204,157,255,.5)); }
.visual-spirit .character-art { opacity:.82; filter:drop-shadow(0 0 17px rgba(148,255,190,.7)); }
.visual-golem .enemy-body { stroke-width:6; }
.visual-siren .character-art,.visual-water-master .character-art { filter:drop-shadow(0 0 14px rgba(104,224,255,.55)); }
.visual-sovereign .enemy-aura { opacity:.48; }
.fighter.attacking { animation:player-lunge .54s cubic-bezier(.2,.8,.25,1); }
.fighter.attack-quick { animation:quick-lunge .4s ease-out; }
.fighter.attack-strong { animation:player-lunge .54s cubic-bezier(.2,.8,.25,1); }
.fighter.attack-special { animation:special-lunge .7s cubic-bezier(.2,.8,.25,1); }
.fighter.enemy-attacking { animation:enemy-lunge var(--enemy-movement-duration,.54s) cubic-bezier(.2,.8,.25,1); }
.fighter.attacking .player-avatar::after { animation:slash-flash .48s ease-out; }
.fighter.attack-quick .hero-sword-arm.weapon-swing { animation:quick-swing .4s ease-out; }
.fighter.attack-strong .hero-sword-arm.weapon-swing { animation:hero-sword-swing .54s cubic-bezier(.2,.8,.25,1); }
.fighter.attack-special .hero-sword-arm.weapon-swing { animation:special-swing .7s cubic-bezier(.2,.8,.25,1); }
:global(.fighter.attack-special .player-avatar::after) { background:linear-gradient(135deg,transparent 36%,rgba(255,255,255,.98) 46%,rgba(117,220,255,.9) 50%,rgba(190,163,255,.8) 54%,transparent 64%); }
:global(.fighter.attack-strong .player-avatar::after) { background:linear-gradient(135deg,transparent 38%,rgba(255,224,145,.98) 48%,rgba(255,149,77,.88) 52%,transparent 62%); }
:global(.fighter.attack-special .player-avatar::before) { animation:special-aura .7s ease-out; }
.enemy-avatar.hit { animation:enemy-impact .52s ease-out; }
.player-avatar.hit { animation:player-impact .52s ease-out; }
.enemy-avatar.defeated { animation:enemy-defeat .48s ease-in forwards; }
.enemy-avatar.boss-defeated { animation:boss-defeat .78s cubic-bezier(.2,.8,.25,1) forwards; }
.player-avatar.defeated { animation:hero-fall .72s ease-in forwards; }
.special-energy { display:grid; grid-template-columns:1fr auto; align-items:center; gap:.3rem .45rem; margin-top:.5rem; color:#d5c9ff; font-size:.68rem; font-weight:700; }
.special-energy > span:last-child { grid-column:1 / -1; color:#b8c5ed; }
.energy-pips { display:flex; gap:.25rem; }
.energy-pips span { width:18px; height:6px; border:1px solid rgba(210,199,255,.5); border-radius:999px; background:rgba(255,255,255,.08); }
.energy-pips span.charged { border-color:#a7eaff; background:#71d7f0; box-shadow:0 0 9px rgba(113,215,240,.7); }
.special-attack:not(:disabled) { border-color:rgba(167,234,255,.8); color:#ecfbff; background:linear-gradient(135deg,rgba(56,112,151,.9),rgba(92,70,153,.9)); }
.special-attack:disabled { opacity:.5; cursor:not-allowed; box-shadow:none; transform:none; }
.enemy-rank { margin:.65rem 0 -.55rem; color:#d5c9ff; font-size:.7rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; }
.versus { font-family:Cinzel,serif; color:#aaa2dc; font-size:1.5rem; }
.bar { height:12px; background:#242331; border-radius:10px; overflow:hidden; margin:.7rem auto; width:85%; }
.bar span { display:block; height:100%; background:#5fcb91; transition:.25s; }
.enemy-bar span { background:#cf4d67; }
.battle-message { text-align:center; min-height:1.5em; color:#ddd9f2; }
.battle-actions { display:flex; justify-content:center; gap:.7rem; flex-wrap:wrap; }
.attack-button { min-width:90px; display:grid; align-content:center; gap:.18rem; }
.attack-button > span { max-width:190px; overflow:hidden; text-overflow:ellipsis; }
.attack-button > small { opacity:.78; font-size:.62rem; }
.attack-kind-special { border-color:rgba(167,234,255,.8); color:#ecfbff; background:linear-gradient(135deg,rgba(56,112,151,.9),rgba(92,70,153,.9)); }
.attack-kind-exclusive { border-color:rgba(255,218,139,.8); color:#fff0c7; background:linear-gradient(135deg,rgba(147,92,42,.88),rgba(107,66,136,.92)); }
.critical-banner,.combo-banner { position:absolute; top:42%; left:50%; z-index:6; max-width:calc(100% - 2rem); padding:.65rem 1rem; border:1px solid rgba(255,255,255,.75); border-radius:999px; transform:translateX(-50%); color:#fff; background:rgba(101,27,38,.9); box-shadow:0 0 24px rgba(255,67,92,.6); text-align:center; font-size:clamp(.85rem,2vw,1.35rem); font-weight:900; letter-spacing:.08em; animation:critical-pop .5s ease-out both; pointer-events:none; }
.combo-banner { top:35%; border-color:rgba(255,222,140,.9); color:#fff1c4; background:rgba(71,43,123,.92); box-shadow:0 0 28px rgba(255,207,102,.6); animation:combo-pop .65s ease-out both; }
.damage-number { position:absolute; top:33%; left:50%; z-index:4; color:#fff; font-family:Cinzel,serif; font-size:clamp(1.8rem,4vw,3rem); font-weight:900; text-shadow:0 2px 3px #160c20,0 0 16px rgba(255,101,114,.9); animation:damage-rise .85s ease-out both; pointer-events:none; }
.damage-number.critical { color:#fff0ad; text-shadow:0 0 20px #ff8e31,0 0 32px #ff3f55; }
.fighter.critical-hit .player-avatar { filter:brightness(1.35) drop-shadow(0 0 18px rgba(255,208,92,.95)); }
.fighter.enemy-critical .player-avatar { filter:brightness(1.35) sepia(.6) drop-shadow(0 0 16px rgba(255,55,83,.85)); }
.fighter.attack-animation-slash { animation:quick-lunge var(--attack-duration) ease-out; }
.fighter.attack-animation-thrust { animation:player-lunge var(--attack-duration) cubic-bezier(.2,.8,.25,1); }
.fighter.attack-animation-burst { animation:special-lunge var(--attack-duration) cubic-bezier(.2,.8,.25,1); }
.fighter.attack-animation-spin { animation:spin-lunge var(--attack-duration) ease-in-out; }
.fighter.attack-animation-beam { animation:beam-lunge var(--attack-duration) ease-in-out; }
.fighter.combo-followup { animation:combo-transition var(--attack-duration) cubic-bezier(.2,.8,.25,1); }
.fighter.attacking .hero-sword-arm.weapon-swing { animation:hero-sword-swing var(--attack-duration) cubic-bezier(.2,.8,.25,1); }
.fighter.attacking .player-avatar::before { animation:element-aura var(--attack-duration) ease-out; }
.fighter.element-fire .player-avatar::before { border-color:#ff9b56; box-shadow:0 0 24px #ff5b24,inset 0 0 20px #ff9827; }
.fighter.element-electricity .player-avatar::before { border-color:#fff68a; box-shadow:0 0 24px #ffeb3d,inset 0 0 20px #3ed7ff; }
.fighter.element-ice .player-avatar::before { border-color:#a8f3ff; box-shadow:0 0 24px #49d9ff,inset 0 0 20px #e6ffff; }
.fighter.element-energy .player-avatar::before { border-color:#d8a4ff; box-shadow:0 0 26px #a764ff,inset 0 0 20px #ff81dc; }
.fighter.element-magic .player-avatar::before { border-color:#bdadff; box-shadow:0 0 28px #8657e8,inset 0 0 20px #e27cff; }
.fighter.element-fire .player-avatar::after { background:linear-gradient(135deg,transparent 35%,rgba(255,240,166,.98) 46%,rgba(255,91,36,.94) 52%,transparent 66%); }
.fighter.element-electricity .player-avatar::after { background:linear-gradient(135deg,transparent 38%,rgba(255,255,185,.98) 46%,rgba(70,219,255,.95) 52%,transparent 64%); }
.fighter.element-ice .player-avatar::after { background:linear-gradient(135deg,transparent 38%,rgba(255,255,255,.98) 46%,rgba(90,224,255,.94) 52%,transparent 64%); }
.fighter.element-energy .player-avatar::after { background:linear-gradient(135deg,transparent 36%,rgba(255,255,255,.98) 45%,rgba(226,110,255,.95) 52%,transparent 66%); }
.fighter.element-magic .player-avatar::after { background:linear-gradient(135deg,transparent 36%,rgba(255,255,255,.98) 45%,rgba(160,115,255,.95) 52%,transparent 66%); }
.fighter.combo-followup .player-avatar { filter:drop-shadow(0 0 15px rgba(255,216,126,.8)); }
.player-avatar.hero-brasa .character-art { filter:drop-shadow(0 0 14px rgba(255,105,46,.65)) sepia(.2) saturate(1.15); }
.player-avatar.hero-tempestade .character-art { filter:drop-shadow(0 0 14px rgba(93,220,255,.7)) hue-rotate(35deg) saturate(1.15); }
.player-avatar.hero-glacial .character-art { filter:drop-shadow(0 0 14px rgba(151,238,255,.7)) hue-rotate(170deg) saturate(.8); }
.finisher-overlay { position:absolute; inset:0; z-index:10; display:grid; align-content:center; justify-items:center; padding:2rem; overflow:hidden; color:#fff; text-align:center; background:rgba(8,7,22,.72); animation:finisher-reveal 2s ease both; }
.finisher-overlay::before { content:""; position:absolute; inset:-30%; opacity:.38; background:repeating-conic-gradient(from 0deg,transparent 0 10deg,rgba(255,255,255,.12) 11deg 12deg,transparent 13deg 24deg); animation:finisher-rays 18s linear infinite; }
.finisher-sigil { position:absolute; width:clamp(220px,40vw,480px); aspect-ratio:1; border:2px solid rgba(222,198,255,.55); border-radius:50%; box-shadow:0 0 55px rgba(175,106,255,.48),inset 0 0 55px rgba(175,106,255,.32); animation:finisher-slow 2s ease-in-out both; }
.finisher-particles { position:absolute; inset:0; overflow:hidden; pointer-events:none; }
.finisher-particles span { position:absolute; top:50%; left:50%; width:6px; height:6px; border-radius:50%; background:#fff0c1; box-shadow:0 0 12px currentColor; animation:finisher-particle 1.65s ease-out var(--particle-delay) infinite; }
.finisher-kicker,.finisher-overlay h2,.finisher-overlay p,.finisher-caption { position:relative; z-index:1; }
.finisher-kicker { margin:0 0 .6rem; color:#f1dd9b; font-size:.85rem; font-weight:900; letter-spacing:.28em; }
.finisher-overlay h2 { margin:.1rem 0; font-family:Cinzel,serif; font-size:clamp(2rem,6vw,4.5rem); text-shadow:0 0 26px rgba(218,173,255,.85); }
.finisher-overlay p { margin:.65rem 0; font-size:1.1rem; }
.finisher-caption { color:#c7c1df; font-size:.8rem; letter-spacing:.1em; text-transform:uppercase; }
.finisher-fire { background:rgba(8,7,22,.72); }
.finisher-fire .finisher-sigil { border-color:#ffc18c; box-shadow:0 0 70px rgba(255,84,25,.75),inset 0 0 55px rgba(255,139,47,.45); }
.finisher-fire .finisher-particles span { color:#ff7a36; }
.finisher-electricity { background:rgba(8,7,22,.72); }
.finisher-electricity .finisher-sigil { border-color:#fff59a; box-shadow:0 0 70px rgba(255,239,67,.7),inset 0 0 55px rgba(67,205,255,.45); }
.finisher-electricity .finisher-particles span { color:#fff95c; }
.finisher-ice { background:rgba(8,7,22,.72); }
.finisher-ice .finisher-sigil { border-color:#bdffff; box-shadow:0 0 70px rgba(78,225,255,.72),inset 0 0 55px rgba(175,250,255,.45); }
.finisher-ice .finisher-particles span { color:#71eaff; }
.finisher-energy { background:rgba(8,7,22,.72); }
.finisher-energy .finisher-particles span { color:#ec70ff; }
.finisher-magic { background:rgba(8,7,22,.72); }
.finisher-magic .finisher-particles span { color:#b188ff; }
.battle.finisher-active .fighter { animation-duration:2.4s !important; }
.battle.finisher-active .character-art { animation:finisher-slow 2s ease-in-out both; }
.phase-overlay { position:absolute; inset:0; z-index:5; background:rgba(3,3,12,.94); display:grid; place-content:center; justify-items:center; text-align:center; animation:fade .25s; }
.phase-intro { z-index:8; overflow:hidden; background:radial-gradient(ellipse at 50% 42%,rgba(60,47,114,.88),rgba(4,4,16,.97) 70%); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); animation:phase-intro-reveal 1.65s cubic-bezier(.2,.8,.2,1) both; }
.phase-intro-kicker,.phase-intro-caption { color:#d5c9ff; font-size:.72rem; font-weight:800; letter-spacing:.2em; text-transform:uppercase; }
.phase-intro-kicker { margin:0 0 .8rem; animation:phase-title-rise .55s .12s both; }
.phase-intro .phase-icon { animation:phase-icon-reveal .72s .1s cubic-bezier(.16,1,.3,1) both; }
.phase-intro h2 { margin:.8rem 0 0; animation:phase-title-rise .6s .28s both; }
.phase-intro-name { margin:.4rem 0 1rem; color:#fff; font-family:Cinzel,serif; font-size:clamp(1.3rem,4vw,2.1rem); text-shadow:0 0 24px rgba(185,166,255,.72); animation:phase-title-rise .65s .4s both; }
.phase-intro-caption { animation:phase-title-rise .65s .54s both; }
.phase-overlay.mini-boss-clear { background:radial-gradient(circle at center,rgba(80,53,127,.94),rgba(3,3,12,.96) 68%); }
.phase-overlay.mini-boss-clear::before { content:""; position:absolute; left:50%; top:34%; width:clamp(180px,32vw,360px); aspect-ratio:1; border:2px solid rgba(226,194,255,.78); border-radius:50%; box-shadow:0 0 42px rgba(188,119,255,.66),inset 0 0 35px rgba(188,119,255,.3); transform:translate(-50%,-50%) scale(.3); animation:boss-ring .85s ease-out forwards; pointer-events:none; }
.phase-icon { width:130px; height:130px; border:3px solid white; border-radius:50%; display:grid; place-items:center; font-size:5rem; font-family:Cinzel,serif; background:radial-gradient(circle,#6e55af,#19152d); box-shadow:0 0 40px #8d75dc; }
.phase-overlay h2 { font-size:2.2rem; margin:.8rem 0 0; }
.boss-clear-label { margin:.65rem 0 0; color:#f1dd9b; font-weight:800; letter-spacing:.08em; text-transform:uppercase; text-shadow:0 0 14px rgba(243,192,104,.55); }
.defeat-overlay { position:absolute; inset:0; z-index:7; display:grid; align-content:center; justify-items:center; padding:2rem; text-align:center; background:radial-gradient(circle at 50% 45%,rgba(111,19,40,.75),rgba(8,5,15,.92) 68%); animation:defeat-flash .72s ease-out both; }
.defeat-overlay h2 { margin:0; color:#ffd0d8; font-family:Cinzel,serif; font-size:clamp(2rem,6vw,4rem); text-shadow:0 0 24px rgba(255,53,91,.8); }
.defeat-overlay p { max-width:32rem; color:#f4dce1; }
.result-box { position:relative; isolation:isolate; }
.result-score { margin:1rem 0; color:#d5c9ff; font-size:1.05rem; }
.result-score strong { color:#f1dd9b; font-family:Cinzel,serif; font-size:1.35rem; }
.result-box::before { content:""; position:absolute; z-index:-1; inset:0; border-radius:inherit; pointer-events:none; }
.result-box.boss-victory::before { background:radial-gradient(circle at 50% 15%,rgba(255,214,124,.35),transparent 58%); animation:victory-glow 2.4s ease-in-out infinite; }
.result-box.player-defeat::before { background:radial-gradient(circle at 50% 15%,rgba(255,59,86,.32),transparent 58%); animation:defeat-flash 1.1s ease-out both; }
.result-box > * { position:relative; z-index:1; }
.result-burst { position:absolute !important; inset:0; z-index:0 !important; border-radius:inherit; background:radial-gradient(circle at 50% 20%,rgba(255,224,145,.22),transparent 58%); pointer-events:none; }
.player-defeat .result-burst { background:radial-gradient(circle at 50% 20%,rgba(255,53,91,.22),transparent 58%); }
.reward-notice { width:min(420px,82vw); display:grid; gap:.4rem; margin-top:1.1rem; padding:1rem 1.2rem; border:1px solid rgba(210,199,255,.3); border-radius:10px; background:rgba(81,71,140,.18); text-align:center; }
.reward-notice > span { color:#c9c5df; font-size:.68rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; }
.reward-notice > strong { color:#f1dd9b; font-family:Cinzel,serif; font-size:1.1rem; }
.reward-notice > p { margin:0; color:#e7e4f6; font-size:.85rem; line-height:1.5; }
.result-box .reward-notice { margin:1.4rem auto; }
.journey-shop,.relic-event,.boat-stage { width:min(1100px,96vw); max-height:92vh; overflow:auto; padding:clamp(1.1rem,3vw,2.2rem); border:1px solid rgba(226,224,255,.28); border-radius:20px; color:#f4f0ff; background:radial-gradient(ellipse at 50% 0,rgba(79,67,133,.48),transparent 55%),linear-gradient(145deg,rgba(15,14,37,.96),rgba(7,8,22,.96)); box-shadow:0 24px 80px rgba(0,0,0,.5),inset 0 1px rgba(255,255,255,.08); animation:journey-panel-enter .56s cubic-bezier(.2,.8,.2,1) both; }
.shop-header { display:flex; justify-content:space-between; align-items:center; gap:1.5rem; padding-bottom:1.15rem; border-bottom:1px solid rgba(255,255,255,.13); }
.shop-header .eyebrow { margin:0 0 .45rem; }
.shop-header h1,.event-heading h1 { margin:.1rem 0 .35rem; font-family:Cinzel,serif; font-size:clamp(1.8rem,4vw,3rem); }
.shop-header > div:first-child > p:last-child,.event-heading > p:last-child { margin:.3rem 0 0; color:#c8c3dc; }
.shop-balance { min-width:155px; display:grid; gap:.1rem; padding:.75rem 1rem; border:1px solid rgba(241,221,155,.4); border-radius:14px; color:#e8dfc7; background:rgba(78,61,31,.2); text-align:right; transition:transform .25s,box-shadow .25s; }
.shop-balance strong { color:#ffe69a; font-family:Cinzel,serif; font-size:1.8rem; }
.shop-balance small { color:#bdb5d3; font-size:.65rem; }
.shop-balance.shop-score-anim { transform:scale(1.04); box-shadow:0 0 24px rgba(255,221,120,.32); }
.shop-notice { margin:1rem 0 0; padding:.7rem 1rem; border:1px solid rgba(141,236,190,.4); border-radius:10px; color:#d5ffe6; background:rgba(49,122,82,.2); text-align:center; font-weight:700; animation:shop-notice-pop .28s ease-out both; }
.shop-categories { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; margin-top:1.2rem; }
.shop-category { min-width:0; padding:1rem; border:1px solid rgba(226,224,255,.13); border-radius:14px; background:rgba(255,255,255,.035); }
.shop-category h2 { margin:0 0 .75rem; color:#e1d9ff; font-family:Cinzel,serif; font-size:1rem; }
.shop-grid { display:grid; }
.shop-card { display:grid; gap:.85rem; min-width:0; padding:.9rem; border:1px solid rgba(226,224,255,.16); border-radius:12px; background:linear-gradient(145deg,rgba(58,52,98,.38),rgba(17,17,40,.72)); transition:border-color .2s,transform .2s,box-shadow .2s; }
.shop-card.purchased { border-color:rgba(139,255,196,.9); box-shadow:0 0 24px rgba(103,255,178,.28); animation:shop-purchase-pop .4s ease-out; }
.shop-item-heading { display:grid; grid-template-columns:42px minmax(0,1fr); align-items:start; gap:.7rem; }
.shop-item-icon { width:42px; height:42px; display:grid; place-items:center; border:1px solid rgba(233,219,255,.28); border-radius:12px; color:#ffe69a; background:rgba(145,115,207,.18); font-size:1.4rem; }
.shop-item-heading h3 { margin:.05rem 0 .25rem; font-size:1rem; }
.shop-item-heading p { margin:0; color:#c2bfd1; font-size:.78rem; line-height:1.45; }
.shop-item-details { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:.5rem; color:#c9c4dc; font-size:.75rem; }
.shop-item-details strong { color:#f5dc9a; white-space:nowrap; }
.shop-item-progress { height:6px; overflow:hidden; border:1px solid rgba(226,224,255,.2); border-radius:999px; background:rgba(0,0,0,.35); }
.shop-item-progress > span { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#7fdba0,#c7f7d8); transition:width .32s ease; }
.shop-item-unavailable { margin:0; color:#f3c4b8; font-size:.72rem; font-weight:700; }
.shop-buy { width:100%; min-height:40px; padding:.55rem .8rem; font-size:.82rem; font-weight:800; }
.shop-footer { position:sticky; bottom:calc(-1 * clamp(1.1rem,3vw,2.2rem)); display:flex; justify-content:space-between; align-items:center; gap:1rem; margin:1.2rem calc(-1 * clamp(1.1rem,3vw,2.2rem)) calc(-1 * clamp(1.1rem,3vw,2.2rem)); padding:1rem clamp(1.1rem,3vw,2.2rem); border-top:1px solid rgba(255,255,255,.14); background:rgba(10,10,27,.96); backdrop-filter:blur(10px); }
.shop-footer p { margin:0; color:#c9c4dc; }
.shop-footer p strong { color:#ffe69a; }
.continue-journey { min-width:min(280px,100%); font-weight:800; }
.event-heading { position:relative; z-index:1; text-align:center; }
.event-heading .eyebrow { margin:0; }
.event-heading > p:last-child { margin-bottom:1.2rem; }
.altar-stage { position:relative; width:min(800px,100%); height:clamp(290px,42vw,380px); margin:0 auto 1rem; overflow:hidden; border:1px solid rgba(189,211,255,.18); border-radius:18px; background:radial-gradient(ellipse at 50% 72%,rgba(73,119,164,.3),transparent 47%),linear-gradient(180deg,rgba(17,21,48,.65),rgba(5,8,24,.92)); isolation:isolate; }
.altar-stage::before { content:""; position:absolute; inset:0; z-index:-1; background:radial-gradient(circle at 50% 35%,rgba(192,148,255,.13),transparent 38%); }
.altar-illustration { position:absolute; inset:0; width:100%; height:100%; }
.altar-light-pool { opacity:.28; transition:opacity .6s; }
.altar-awakening .altar-light-pool { opacity:1; animation:altar-glow 1.4s ease-in-out infinite alternate; }
.altar-sockets { position:absolute; inset:0; }
.relic-socket { position:absolute; z-index:2; left:0; top:0; width:min(28%,190px); min-height:74px; display:grid; justify-items:center; align-content:center; gap:.14rem; padding:.45rem; border:1px solid rgba(195,207,255,.48); border-radius:12px; color:#e8e4f6; background:rgba(17,18,42,.88); box-shadow:0 8px 18px rgba(0,0,0,.32); text-align:center; transition:transform .25s,border-color .25s,background .25s,box-shadow .25s; }
.relic-socket:nth-child(1) { left:3%; top:53%; }
.relic-socket:nth-child(2) { right:3%; left:auto; top:53%; }
.relic-socket:nth-child(3) { left:3%; top:76%; }
.relic-socket:nth-child(4) { right:3%; left:auto; top:76%; }
.relic-socket:not(:disabled) { cursor:pointer; }
.relic-socket:not(:disabled):hover { transform:translateY(-3px); border-color:#c5a5ff; background:rgba(68,53,113,.94); }
.relic-socket > span { color:#b9dfff; font-size:1.2rem; }
.relic-socket strong { font-size:.72rem; }
.relic-socket small { color:#b8b2cf; font-size:.62rem; }
.relic-socket.filled { border-color:rgba(137,240,255,.8); color:#f2fbff; background:rgba(28,78,100,.88); box-shadow:0 0 20px rgba(105,219,255,.3); animation:socket-lock .42s ease-out; }
.relic-socket.charged { border-color:#fff0a7; box-shadow:0 0 28px rgba(255,220,112,.82); animation:socket-charge 1.1s ease-in-out infinite alternate; }
.altar-energy { position:absolute; inset:0; z-index:1; overflow:hidden; pointer-events:none; }
.altar-energy span { position:absolute; left:50%; top:53%; width:6px; height:6px; border-radius:50%; background:#dbfaff; box-shadow:0 0 14px 5px #84dbff; animation:altar-energy-rise 1.5s ease-in-out infinite; }
.altar-energy span:nth-child(2) { left:35%; animation-delay:.24s; }
.altar-energy span:nth-child(3) { left:65%; animation-delay:.48s; }
.altar-energy span:nth-child(4) { left:50%; animation-delay:.72s; }
.event-relic-inventory { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.65rem; }
.event-relic-card { min-width:0; min-height:104px; display:grid; align-content:center; justify-items:center; gap:.35rem; padding:.7rem; border:1px solid rgba(224,211,255,.25); border-radius:12px; color:#f4f0ff; background:linear-gradient(145deg,rgba(59,51,95,.7),rgba(16,17,39,.9)); text-align:center; transition:transform .2s,border-color .2s,box-shadow .2s,opacity .2s; }
.event-relic-card:not(:disabled) { cursor:pointer; }
.event-relic-card:not(:disabled):hover { transform:translateY(-3px); border-color:#c5a5ff; }
.event-relic-card > span { color:#f4d991; font-size:1.45rem; }
.event-relic-card strong { font-size:.82rem; }
.event-relic-card small { color:#bbb5d0; font-size:.67rem; line-height:1.35; }
.event-relic-card.selected { border-color:#f5dc99; box-shadow:0 0 20px rgba(255,220,112,.3); transform:translateY(-2px); }
.event-relic-card.slotted { opacity:.52; border-color:rgba(130,232,255,.48); }
.event-feedback { min-height:1.5em; margin:.9rem 0; color:#d7d0ec; text-align:center; font-weight:700; }
.relic-event > .continue-journey { display:block; margin:0 auto; }
.cabin-illustration { width:min(820px,100%); height:clamp(180px,30vw,260px); margin:0 auto 1rem; overflow:hidden; border:1px solid rgba(226,192,145,.24); border-radius:16px; background:radial-gradient(ellipse at 50% 70%,rgba(105,145,176,.3),transparent 35%),linear-gradient(180deg,#121a2a,#10101e); box-shadow:inset 0 0 60px rgba(0,0,0,.5); }
.cabin-illustration svg { width:100%; height:100%; }
.boat-puzzle { position:absolute; inset:0; }
.boat-compartments { position:absolute; inset:0; }
.boat-compartments .boat-compartment:nth-child(1) { left:12%; top:62%; }
.boat-compartments .boat-compartment:nth-child(2) { left:48%; top:32%; }
.boat-compartments .boat-compartment:nth-child(3) { left:60%; top:66%; }
.boat-compartments .boat-compartment:nth-child(4) { left:82%; top:49%; }
.boat-compartment { min-width:0; min-height:88px; display:grid; align-content:center; justify-items:center; gap:.2rem; padding:.5rem; border:1px solid rgba(223,185,131,.4); border-radius:12px; color:#f4e5cf; background:linear-gradient(145deg,rgba(83,60,45,.76),rgba(24,22,32,.92)); text-align:center; transition:transform .2s,border-color .2s,box-shadow .2s; }
.boat-compartments .boat-compartment { position:absolute; width:clamp(150px,18vw,220px); min-height:72px; transform:translate(-50%,-50%); background:rgba(18,18,34,.78); }
.boat-compartments .boat-compartment:not(:disabled):hover { transform:translate(-50%,-50%) translateY(-3px); }
.boat-compartment:not(:disabled) { cursor:pointer; }
.boat-compartment:not(:disabled):hover { transform:translateY(-3px); border-color:#f3cb8b; }
.boat-compartment > span { color:#f6d692; font-size:1.35rem; }
.boat-compartment strong { font-size:.75rem; }
.boat-compartment small { color:#cbb9a7; font-size:.64rem; }
.boat-compartment.filled { border-color:#91e4f7; background:linear-gradient(145deg,rgba(32,97,111,.8),rgba(18,30,44,.95)); box-shadow:0 0 18px rgba(87,221,242,.24); animation:socket-lock .42s ease-out; }
.boat-compartment.charged { animation:socket-charge 1s ease-in-out infinite alternate; }
.boat-relic-inventory { margin-top:.85rem; }
.boat-stage { position:relative; width:min(1400px,96vw); height:min(78vh,820px); min-height:520px; padding:0; border:0; background:transparent; box-shadow:none; overflow:hidden; }
.boat-stage .event-feedback { position:absolute; z-index:8; left:50%; top:3.8rem; bottom:auto; transform:translateX(-50%); width:max-content; max-width:90%; margin:0; padding:.55rem .85rem; border-radius:8px; background:rgba(8,8,20,.88); text-align:center; }
.boat-relic-display { position:absolute; z-index:4; left:50%; bottom:2.2rem; display:grid; grid-template-columns:repeat(4,minmax(100px,1fr)); gap:.45rem; width:min(760px,92%); transform:translateX(-50%); }
.boat-relic-display div { display:grid; grid-template-columns:auto 1fr; align-items:center; gap:.35rem; padding:.45rem .55rem; border:1px solid rgba(243,203,139,.55); border-radius:8px; color:#fff4db; background:rgba(12,12,28,.88); font-size:.68rem; }
.boat-relic-display div.installed { opacity:.45; }
.boat-relic-display span { color:#f6d692; font-size:1rem; }
.boat-stage.boat-awakening { overflow:hidden; }
.escape-animation { position:absolute; inset:0; z-index:5; display:grid; align-content:center; justify-items:center; gap:.6rem; padding:1rem; border-radius:inherit; background:radial-gradient(ellipse at 50% 55%,rgba(40,117,155,.9),rgba(7,10,27,.97) 72%); text-align:center; animation:escape-reveal .6s ease-out both; }
.escape-animation svg { width:min(240px,45vw); filter:drop-shadow(0 0 22px rgba(132,228,255,.7)); animation:ship-depart 3.2s ease-in-out both; }
.escape-animation strong { color:#fff1b7; font-family:Cinzel,serif; font-size:clamp(1.2rem,4vw,2rem); }
.escape-animation p { margin:0; color:#ccefff; }
.continue-phase { min-width:min(280px,82vw); margin-top:1rem; }
.result-actions { display:flex; justify-content:center; gap:.8rem; flex-wrap:wrap; }
@keyframes fade { from{opacity:0} to{opacity:1} }
@keyframes journey-panel-enter { from{opacity:0;transform:translateY(14px) scale(.985);filter:blur(6px)} to{opacity:1;transform:translateY(0) scale(1);filter:blur(0)} }
@keyframes phase-unlocked-pulse { 0%,100%{box-shadow:0 0 16px rgba(96,255,177,.58),0 3px 8px #05050b} 50%{box-shadow:0 0 30px rgba(255,230,154,.95),0 3px 8px #05050b} }
@keyframes unlock-notice-enter { from{opacity:0;transform:translateY(-5px)} to{opacity:1;transform:translateY(0)} }
@keyframes shop-notice-pop { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
@keyframes shop-purchase-pop { 0%{transform:scale(.97)} 55%{transform:scale(1.025)} 100%{transform:scale(1)} }
@keyframes socket-lock { 0%{transform:scale(.9);filter:brightness(1.8)} 100%{transform:scale(1);filter:brightness(1)} }
@keyframes socket-charge { to{filter:brightness(1.5);box-shadow:0 0 30px rgba(255,220,112,.9)} }
@keyframes altar-glow { to{opacity:.9;filter:brightness(1.7)} }
@keyframes altar-energy-rise { 0%{opacity:0;transform:translateY(36px) scale(.5)} 35%{opacity:1} 100%{opacity:0;transform:translateY(-110px) scale(1.3)} }
@keyframes escape-reveal { from{opacity:0} to{opacity:1} }
@keyframes ship-depart { 0%{transform:translateX(-22px) translateY(8px) scale(.88)} 42%{transform:translateX(0) translateY(-8px) scale(1)} 100%{transform:translateX(22px) translateY(-22px) scale(.92)} }
@keyframes journey-exit { to{opacity:0;transform:scale(.97);filter:blur(10px)} }
@keyframes journey-button-press { 0%{transform:scale(1)} 45%{transform:scale(.96);box-shadow:0 0 26px rgba(215,220,230,.75)} 100%{transform:scale(.98)} }
@keyframes phase-intro-reveal { 0%{opacity:0;filter:blur(16px);transform:scale(1.06)} 28%{opacity:1} 100%{opacity:1;filter:blur(0);transform:scale(1)} }
@keyframes phase-icon-reveal { 0%{opacity:0;transform:scale(.55) rotate(-24deg);filter:blur(8px)} 72%{opacity:1;transform:scale(1.08) rotate(3deg);filter:blur(0)} 100%{opacity:1;transform:scale(1) rotate(0)} }
@keyframes phase-title-rise { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
@keyframes feedback-pop { from{opacity:0;transform:translate(-50%,-10px) scale(.96)} to{opacity:1;transform:translate(-50%,0) scale(1)} }
@keyframes enemy-defeat { 0%{opacity:1;transform:translateY(0) scale(1)} 35%{filter:brightness(2)} 100%{opacity:0;filter:grayscale(1);transform:translateY(20px) scale(.72) rotate(12deg)} }
@keyframes boss-defeat { 0%{opacity:1;transform:scale(1);filter:brightness(1)} 24%{filter:brightness(2.8) saturate(1.6)} 62%{opacity:.9;transform:scale(1.12) rotate(-8deg);filter:brightness(1.8)} 100%{opacity:0;transform:scale(.3) rotate(25deg);filter:brightness(2) blur(4px)} }
@keyframes hero-fall { 0%{transform:rotate(0) translateY(0);filter:brightness(1)} 28%{transform:rotate(-8deg) translateY(-4px);filter:brightness(1.6) sepia(.5)} 100%{transform:rotate(68deg) translate(12px,12px);filter:grayscale(.8) brightness(.65)} }
@keyframes special-aura { 0%{opacity:0;transform:scale(.25)} 42%{opacity:.95;transform:scale(1.25)} 100%{opacity:0;transform:scale(1.6)} }
@keyframes boss-ring { 0%{opacity:0;transform:translate(-50%,-50%) scale(.3)} 35%{opacity:1} 100%{opacity:0;transform:translate(-50%,-50%) scale(1.12)} }
@keyframes defeat-flash { 0%{opacity:0} 18%{opacity:1} 38%{opacity:.65} 100%{opacity:1} }
@keyframes victory-glow { 0%,100%{opacity:.6} 50%{opacity:1} }
@keyframes element-aura { 0%{opacity:0;transform:scale(.3)} 45%{opacity:.9;transform:scale(1.2)} 100%{opacity:0;transform:scale(1.55)} }
@keyframes spin-lunge { 0%,100%{transform:translateX(0) rotate(0) scale(1)} 25%{transform:translateX(-10px) rotate(-12deg) scale(.96)} 65%{transform:translateX(34px) rotate(18deg) scale(1.08)} }
@keyframes beam-lunge { 0%,100%{transform:translateX(0) scale(1)} 20%{transform:translateX(-12px) scale(.94)} 55%{transform:translateX(22px) scale(1.02)} }
@keyframes combo-pop { 0%{opacity:0;transform:translate(-50%,18px) scale(.7)} 30%{opacity:1;transform:translate(-50%,0) scale(1.08)} 100%{opacity:1;transform:translate(-50%,0) scale(1)} }
@keyframes combo-transition { 0%{transform:translateX(-20px) scale(.94)} 35%{transform:translateX(8px) scale(1.08)} 100%{transform:translateX(0) scale(1)} }
@keyframes critical-pop { 0%{opacity:0;transform:translate(-50%,-20px) scale(.65)} 34%{opacity:1;transform:translate(-50%,0) scale(1.12)} 100%{opacity:1;transform:translate(-50%,0) scale(1)} }
@keyframes damage-rise { 0%{opacity:0;transform:translateY(12px) scale(.7)} 18%{opacity:1} 100%{opacity:0;transform:translateY(-42px) scale(1.15)} }
@keyframes finisher-reveal { 0%{opacity:0;filter:brightness(.5)} 16%{opacity:1;filter:brightness(1.6)} 100%{opacity:1;filter:brightness(1)} }
@keyframes finisher-rays { to{transform:rotate(360deg)} }
@keyframes finisher-slow { 0%{transform:scale(.78);opacity:.2} 40%{transform:scale(1.08);opacity:1} 100%{transform:scale(1);opacity:.92} }
@keyframes finisher-particle { 0%{opacity:0;transform:rotate(var(--particle-angle)) translateY(28px) scale(.5)} 24%{opacity:1} 100%{opacity:0;transform:rotate(var(--particle-angle)) translateY(-220px) scale(0)} }
@keyframes player-lunge { 0%,100%{transform:translateX(0) scale(1)} 18%{transform:translateX(-5px) scale(.98)} 48%{transform:translateX(38px) scale(1.04)} 76%{transform:translateX(28px) scale(1.02)} }
@keyframes enemy-lunge { 0%,100%{transform:translateX(0) scale(1)} 18%{transform:translateX(5px) scale(.98)} 48%{transform:translateX(-38px) scale(1.04)} 76%{transform:translateX(-28px) scale(1.02)} }
@keyframes slash-flash { 0%{opacity:0;transform:translate(-18px,16px) rotate(45deg) scale(.6)} 25%{opacity:.35} 52%{opacity:1;transform:translate(0,0) rotate(45deg) scale(1.25)} 100%{opacity:0;transform:translate(18px,-16px) rotate(45deg) scale(1.15)} }
@keyframes enemy-impact { 0%,100%{transform:translateX(0) rotate(0);filter:brightness(1)} 22%{transform:translateX(-12px) rotate(-4deg);filter:brightness(1.9)} 48%{transform:translateX(8px) rotate(3deg);filter:brightness(1.3)} 72%{transform:translateX(-3px) rotate(-1deg)} }
@keyframes player-impact { 0%,100%{transform:translateX(0) rotate(0);filter:brightness(1)} 22%{transform:translateX(11px) rotate(3deg);filter:brightness(1.8) sepia(.35)} 48%{transform:translateX(-7px) rotate(-2deg);filter:brightness(1.25)} 72%{transform:translateX(2px)} }
@keyframes hero-idle { 0%,100%{transform:translateY(0) rotate(0)} 25%{transform:translateY(-2px) rotate(1deg)} 50%{transform:translateY(-6px) rotate(-1.5deg)} 75%{transform:translateY(-2px) rotate(.5deg)} }
@keyframes hero-breathe { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(1.025)} }
@keyframes hero-look { 0%,100%{transform:rotate(0)} 38%{transform:rotate(-3deg)} 70%{transform:rotate(1.5deg)} }
@keyframes cape-sway { 0%,100%{transform:rotate(0)} 35%{transform:rotate(3deg)} 70%{transform:rotate(-2deg)} }
@keyframes hero-sword-swing { 0%{transform:rotate(0) translate(0,0)} 18%{transform:rotate(-38deg) translate(-4px,-3px)} 43%{transform:rotate(-105deg) translate(-8px,-6px)} 72%{transform:rotate(28deg) translate(3px,2px)} 100%{transform:rotate(0) translate(0,0)} }
@keyframes quick-lunge { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-3px)} 58%{transform:translateX(28px)} 82%{transform:translateX(19px)} }
@keyframes special-lunge { 0%,100%{transform:translateX(0) scale(1)} 18%{transform:translateX(-8px) scale(.96)} 54%{transform:translateX(48px) scale(1.09)} 78%{transform:translateX(28px) scale(1.03)} }
@keyframes quick-swing { 0%{transform:rotate(0)} 32%{transform:rotate(-62deg)} 72%{transform:rotate(30deg)} 100%{transform:rotate(0)} }
@keyframes special-swing { 0%{transform:rotate(0) scale(1)} 18%{transform:rotate(-30deg) scale(1.04)} 48%{transform:rotate(-135deg) scale(1.12)} 76%{transform:rotate(48deg) scale(1.05)} 100%{transform:rotate(0) scale(1)} }
@keyframes enemy-idle { 0%,100%{transform:translateY(0) scale(1) rotate(0)} 35%{transform:translateY(-2px) scale(1.01) rotate(-1deg)} 70%{transform:translateY(-5px) scale(1.025) rotate(1deg)} }
@keyframes enemy-look { 0%,100%{transform:rotate(0)} 40%{transform:rotate(2deg)} 72%{transform:rotate(-1deg)} }
@keyframes enemy-claw-idle { 0%,100%{transform:rotate(0)} 50%{transform:rotate(-3deg)} }
@keyframes enemy-feature-sway { 0%,100%{transform:rotate(0)} 50%{transform:rotate(2deg)} }
@keyframes aura-pulse { 0%,100%{opacity:.12} 50%{opacity:.32} }
@keyframes enemy-claw-swipe { 0%{transform:rotate(0)} 20%{transform:rotate(8deg)} 50%{transform:rotate(-32deg)} 78%{transform:rotate(12deg)} 100%{transform:rotate(0)} }
@keyframes enemy-head-strike { 0%,100%{transform:translateY(0)} 20%{transform:translateY(-3px)} 48%{transform:translateY(9px)} 75%{transform:translateY(-2px)} }
@keyframes enemy-feature-rush { 0%{transform:translateX(0) rotate(0)} 48%{transform:translateX(-8px) rotate(-4deg)} 100%{transform:translateX(0) rotate(0)} }

@media (max-width:760px) {
	.game-page { padding:1.2rem .6rem; }
	.story-box { padding:1.5rem; max-height:92vh; }
	.map-layout { width:96vw; height:auto; grid-template-columns:1fr; }
	.map-panel { height:62vh; }
	.island-map { height:100%; }
	.map-point { width:34px; height:34px; }
	.map-point-lock { right:-4px; top:-4px; width:15px; height:16px; }
	.journey-card { max-width:540px; }
	.phase-preview { height:105px; }
	.phase-requirements li { grid-template-columns:18px minmax(0,1fr) auto; }
	.journey-shop,.relic-event,.boat-stage { width:100%; max-height:94vh; padding:1rem; border-radius:15px; }
	.shop-header { align-items:flex-start; gap:.75rem; }
	.shop-balance { min-width:105px; padding:.6rem; }
	.shop-balance strong { font-size:1.45rem; }
	.shop-categories { grid-template-columns:1fr; gap:.65rem; }
	.shop-category { padding:.75rem; }
	.shop-footer { bottom:-1rem; margin:1rem -1rem -1rem; padding:.8rem 1rem; }
	.shop-footer p { font-size:.78rem; }
	.continue-journey { min-width:0; padding:.65rem .8rem; font-size:.78rem; }
	.altar-stage { height:340px; }
	.relic-socket { width:46%; min-height:64px; padding:.3rem; }
	.relic-socket:nth-child(1) { left:1%; top:53%; }
	.relic-socket:nth-child(2) { right:1%; left:auto; top:53%; }
	.relic-socket:nth-child(3) { left:1%; top:77%; }
	.relic-socket:nth-child(4) { right:1%; left:auto; top:77%; }
	.relic-socket strong { font-size:.65rem; }
	.relic-socket small { font-size:.57rem; }
	.event-relic-inventory,.boat-compartments { grid-template-columns:repeat(2,minmax(0,1fr)); }
	.event-relic-card { min-height:88px; padding:.55rem; }
	.cabin-illustration { height:190px; }
	.fighters { gap:.5rem; }
	.character-stage { width:min(100%,125px); height:145px; }
	.battle-header-meta { flex-direction:row; align-items:center; gap:.35rem .65rem; }
	.score-display { grid-template-columns:auto auto; align-items:center; gap:.25rem; }
	.score-display span { font-size:.58rem; }
	.healing-count,.encounter-progress { font-size:.65rem; }
	.game-feedback { top:9rem; width:calc(100% - 1rem); padding:.6rem .7rem; font-size:.72rem; }
	.game-page.combat-layout { height:auto; min-height:100vh; padding:.35rem; overflow:hidden; }
	.combat-layout .battle { width:100%; height:100vh; min-height:650px; padding:.5rem; }
	.combat-layout .battle header { margin-top:5.4rem; padding:.65rem .75rem; }
	.combat-layout .fighters { inset:9rem .25rem 5.5rem; }
	.combat-layout .fighter { width:43%; }
	.combat-layout .player-fighter { left:0; }
	.combat-layout .enemy-fighter { right:0; }
	.combat-layout .character-stage { height:clamp(220px,39vh,310px); }
	.combat-layout .combatant-status { padding:.55rem; }
	.combat-layout .combatant-status h2 { font-size:.95rem; }
	.combat-layout .combatant-status > p { font-size:.72rem; }
	.combat-layout .special-energy { font-size:.6rem; }
	.combat-layout .energy-pips span { width:13px; }
	.combat-layout .versus { top:53%; }
	.combat-layout .battle-message { bottom:7.6rem; width:calc(100% - 1rem); font-size:.78rem; }
	.combat-layout .battle-actions { bottom:.4rem; width:calc(100% - 1rem); gap:.3rem; padding:.4rem; }
	.combat-layout .attack-button { flex:1 1 18%; min-width:0; min-height:40px; padding:.45rem .25rem; font-size:.72rem; }
	.battle-back-map { top:max(.45rem,env(safe-area-inset-top)); left:max(.45rem,env(safe-area-inset-left)); min-height:38px; padding:.4rem .55rem; font-size:.72rem; }
	.critical-banner { top:38%; }
	.combo-banner { top:30%; }
}

@media (prefers-reduced-motion: reduce) {
	.fighter.attacking,
	.fighter.enemy-attacking,
	.fighter.attack-quick,
	.fighter.attack-strong,
	.fighter.attack-special,
	.fighter.attacking .player-avatar::after,
	:global(.fighter.attack-special .player-avatar::after),
	.fighter.attack-quick .hero-sword-arm.weapon-swing,
	.fighter.attack-strong .hero-sword-arm.weapon-swing,
	.fighter.attack-special .hero-sword-arm.weapon-swing,
	:global(.fighter.attack-special .player-avatar::before),
	.fighter.attack-animation-slash,
	.fighter.attack-animation-thrust,
	.fighter.attack-animation-burst,
	.fighter.attack-animation-spin,
	.fighter.attack-animation-beam,
	.fighter.attacking .player-avatar::before,
	.fighter.critical-hit .player-avatar,
	.critical-banner,
	.combo-banner,
	.damage-number,
	.finisher-overlay,
	.finisher-overlay::before,
	.finisher-sigil,
	.finisher-particles span,
	.battle.finisher-active .character-art,
	.phase-overlay.mini-boss-clear::before,
	.enemy-avatar.defeated,
	.enemy-avatar.boss-defeated,
	.player-avatar.defeated,
	.defeat-overlay,
	.result-box.boss-victory::before,
	.result-box.player-defeat::before,
	.hero-sword-arm.weapon-swing,
	.fighter.enemy-attacking .enemy-claw,
	.fighter.enemy-attacking .enemy-head,
	.fighter.enemy-attacking .enemy-feature,
	.character-stage.hit,
	.map-layout.journey-exiting,
	.start-journey.starting,
	.map-point.newly-unlocked,
	.phase-unlock-notice,
	.phase-intro,
	.phase-intro-kicker,
	.phase-intro .phase-icon,
	.phase-intro h2,
	.phase-intro-name,
	.phase-intro-caption,
	.game-feedback,
	.journey-panel-enter,
	.shop-notice,
	.shop-card.purchased,
	.relic-socket.filled,
	.relic-socket.charged,
	.boat-compartment.filled,
	.boat-compartment.charged,
	.altar-energy span,
	.escape-animation,
	.escape-animation svg,
	.journey-shop,
	.relic-event,
	.boat-stage,
	.shop-balance.shop-score-anim,
	.player-avatar,
	.hero-cape,
	.hero-torso,
	.hero-armor,
	.hero-head,
	.hero-sword-arm,
	.enemy-avatar,
	.enemy-avatar .enemy-head,
	.enemy-avatar .enemy-claw,
	.enemy-avatar .enemy-feature,
	.enemy-avatar .enemy-aura { animation:none; }
	.shop-balance.shop-score-anim,.event-relic-card.selected,.relic-socket:not(:disabled):hover,.boat-compartment:not(:disabled):hover { transform:none; }
	.map-point,.map-point:hover,.map-point.selected { transition:none; }
}
</style>
