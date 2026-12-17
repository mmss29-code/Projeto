<script lang="ts">
	import '../../styles/jogar.css';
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
	type ShopItemId = 'healing' | 'damage' | 'health' | 'defense';
	type ShopEffect =
		| { type: 'healing'; amount: number }
		| { type: 'damage'; amount: number }
		| { type: 'maxHealth'; amount: number; restoreOnPurchase: boolean }
		| { type: 'defense'; amount: number };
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
			name: 'Brasa', power: 1.08, maxHp: 110, defense: 2, resistance: 5, critChance: 15, critMultiplier: 1.5,
			finisherName: 'Ruptura da Fênix', finisherEffect: 'fire', finisherSound: 'fire'
		},
		tempestade: {
			name: 'Tempestade', power: 1, maxHp: 105, defense: 3, resistance: 10, critChance: 18, critMultiplier: 1.55,
			finisherName: 'Tempestade Celeste', finisherEffect: 'electricity', finisherSound: 'electricity'
		},
		glacial: {
			name: 'Glacial', power: .98, maxHp: 115, defense: 4, resistance: 12, critChance: 12, critMultiplier: 1.7,
			finisherName: 'Prisão Boreal', finisherEffect: 'ice', finisherSound: 'ice'
		}
	};

	function createCharacterAttacks(id: CharacterId, names: [string, string, string, string], element: Exclude<ElementalEffect, 'physical'>): CombatAttack[] {
		return [
			{ id: `${id}-quick`, name: names[0], kind: 'common', damage: 14, speed: 5, range: 3, effect: 'physical', animation: 'slash', sound: 'slash' },
			{ id: `${id}-heavy`, name: names[1], kind: 'common', damage: 23, speed: 3, range: 2, effect: 'physical', animation: 'thrust', sound: 'impact' },
			{ id: `${id}-special`, name: names[2], kind: 'special', damage: 34, speed: 2, range: 4, effect: element, animation: 'burst', sound: element },
			{ id: `${id}-exclusive`, name: names[3], kind: 'exclusive', damage: 28, speed: 4, range: 4, effect: element, animation: 'spin', sound: element }
		];
	}

	const defaultAttackLibrary: Record<CharacterId, CombatAttack[]> = {
		brasa: createCharacterAttacks('brasa', ['Corte Relâmpago', 'Quebra-Maré', 'Explosão Ígnea', 'Dança da Fênix'], 'fire'),
		tempestade: createCharacterAttacks('tempestade', ['Corte do Trovão', 'Impacto Estático', 'Raio Celeste', 'Dança Elétrica'], 'electricity'),
		glacial: createCharacterAttacks('glacial', ['Corte Glacial', 'Estilhaço Polar', 'Nevasca Arcana', 'Dança Boreal'], 'ice')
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
			for (let index = 0; index < 6; index += 1) {
				const bossIndex = phase === 1 ? 4 : 5;
				profiles[`${phase}-${index}`] = {
					power: 1 + (phase - 1) * .08,
					defense: phase - 1 + (index === bossIndex ? 3 : 1),
					resistance: Math.min(35, (phase - 1) * 3 + (index === bossIndex ? 6 : 0)),
					critChance: 5 + phase * 2,
					critMultiplier: 1.4
				};
			}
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
	const HEALING_AMOUNT = 28;
	const shopItems: ShopItem[] = [
		{
			id: 'healing', category: 'healing',
			name: { pt: 'Poção de cura', en: 'Healing potion' },
			description: { pt: `Adiciona 1 cura ao inventário (recupera até ${HEALING_AMOUNT} de vida).`, en: `Adds 1 healing item (restores up to ${HEALING_AMOUNT} health).` },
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
			description: { pt: '+20 de vida máxima e recupera 20 de vida ao comprar. Até 3 níveis.', en: '+20 max health and restores 20 health on purchase. Up to 3 levels.' },
			icon: '♥', basePrice: 200, priceMultiplier: 1.6, maxLevel: 3, effect: { type: 'maxHealth', amount: 20, restoreOnPurchase: true }
		},
		{
			id: 'defense', category: 'defense',
			name: { pt: 'Armadura reforçada', en: 'Reinforced armor' },
			description: { pt: 'Reduz em 2 o dano recebido. Até 3 níveis.', en: 'Reduces incoming damage by 2. Up to 3 levels.' },
			icon: '⬟', basePrice: 175, priceMultiplier: 1.6, maxLevel: 3, effect: { type: 'defense', amount: 2 }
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
	let shopPurchasedLevels: Record<ShopItemId, number> = { healing: 0, damage: 0, health: 0, defense: 0 };
	let damageBonus = 0;
	let maxHealthBonus = 0;
	let defenseBonus = 0;
	let purchaseLock = false;
	let shopNotice = '';
	let shopNoticeTimer: ReturnType<typeof setTimeout> | null = null;
	let lastPurchasedItem: ShopItemId | null = null;
	let shopScoreAnimating = false;
	let feedbackMessage = '';
	let feedbackTimer: ReturnType<typeof setTimeout> | null = null;
	let specialEnergy = 0;
	const maxSpecialAttacksPerPhase = 2;
	let specialUsesRemaining = maxSpecialAttacksPerPhase;
	let exclusiveUsesRemaining = 1;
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
	let audioContext: AudioContext | null = null;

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
			boatTitle: 'Fase 5 — A Cabine',
			boatIntro: 'A cabine guarda o mecanismo que pode tirar você da ilha.',
			boatInstruction: 'Selecione cada relíquia e coloque-a no compartimento indicado.',
			boatSlotLabels: ['Bomba d’água', 'Leme', 'Bússola', 'Motor'],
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
			boatTitle: 'Phase 5 — The Cabin',
			boatIntro: 'The cabin holds the mechanism that can get you off the island.',
			boatInstruction: 'Select each relic and place it in the indicated compartment.',
			boatSlotLabels: ['Bilge pump', 'Rudder', 'Compass', 'Engine'],
			boatWrongSlot: 'That item does not belong in this compartment.',
			boatActivation: 'The mechanism awakens. The boat is ready!',
			escapeInProgress: 'The boat sails toward the horizon...',
			escapeTitle: 'You escaped the island!',
			language: 'Language', portuguese: 'Portuguese', english: 'English'
		}
	};

	const phases = [
		{
			name: { pt: 'Costa Esquecida', en: 'Forgotten Coast' },
			enemies: {
				pt: ['Rato das Sombras', 'Caranguejo Noturno', 'Morcego da Praia', 'Saqueador Naufragado', 'Guardião do Naufrágio'],
				en: ['Shadow Rat', 'Night Crab', 'Beach Bat', 'Shipwreck Raider', 'Wreck Guardian']
			},
			attacks: {
				pt: ['Mordida Sombria', 'Pinça Esmagadora', 'Mergulho Noturno', 'Gancho Enferrujado', 'Maré do Naufrágio'],
				en: ['Shadow Bite', 'Crushing Claw', 'Night Dive', 'Rusty Hook', 'Wreck Tide']
			},
			visuals: ['rat', 'crab', 'bat', 'raider', 'guardian'],
			attackPower: [0, 1, 1, 2, 5]
		},
		{
			name: { pt: 'Floresta Sussurrante', en: 'Whispering Forest' },
			enemies: {
				pt: ['Lobo da Névoa', 'Aranha Tecelã', 'Espírito Verde', 'Coruja Venenosa', 'Caçador de Cipós', 'Mestre das Raízes'],
				en: ['Mist Wolf', 'Weaver Spider', 'Green Spirit', 'Venom Owl', 'Vine Stalker', 'Root Master']
			},
			attacks: {
				pt: ['Uivo da Névoa', 'Teia Paralisante', 'Espinhos Vivos', 'Chuva Tóxica', 'Laço de Espinhos', 'Prisão de Raízes'],
				en: ['Mist Howl', 'Paralyzing Web', 'Living Thorns', 'Toxic Rain', 'Thorn Snare', 'Root Prison']
			},
			visuals: ['wolf', 'spider', 'spirit', 'owl', 'spirit', 'root-master'],
			attackPower: [1, 1, 2, 3, 3, 6]
		},
		{
			name: { pt: 'Caverna Azul', en: 'Blue Cave' },
			enemies: {
				pt: ['Peixe Predador', 'Minerador Perdido', 'Golem de Cristal', 'Sereia Abissal', 'Sentinela de Coral', 'Mestre da Água'],
				en: ['Predatory Fish', 'Lost Miner', 'Crystal Golem', 'Abyssal Siren', 'Coral Sentinel', 'Water Master']
			},
			attacks: {
				pt: ['Mordida Abissal', 'Picareta Sísmica', 'Estilhaço Cristalino', 'Canto das Profundezas', 'Lança de Coral', 'Maré Devastadora'],
				en: ['Abyssal Bite', 'Seismic Pickaxe', 'Crystal Shards', 'Deepwater Song', 'Coral Spear', 'Crushing Tide']
			},
			visuals: ['fish', 'miner', 'golem', 'siren', 'golem', 'water-master'],
			attackPower: [1, 2, 3, 4, 4, 7]
		},
		{
			name: { pt: 'Templo Sombrio', en: 'Dark Temple' },
			enemies: {
				pt: ['Sentinela', 'Cavaleiro Negro', 'Quimera', 'Cultista do Vazio', 'Espectro do Templo', 'Soberano das Sombras'],
				en: ['Sentinel', 'Black Knight', 'Chimera', 'Void Cultist', 'Temple Wraith', 'Shadow Sovereign']
			},
			attacks: {
				pt: ['Lança Espectral', 'Corte da Ruína', 'Sopro Quimérico', 'Ritual do Vazio', 'Toque do Vazio', 'Eclipse Final'],
				en: ['Spectral Lance', 'Ruin Slash', 'Chimera Breath', 'Void Ritual', 'Void Touch', 'Final Eclipse']
			},
			visuals: ['sentinel', 'knight', 'chimera', 'cultist', 'cultist', 'sovereign'],
			attackPower: [2, 3, 3, 4, 5, 8]
		}
	];

	const phaseRewards = [
		{
			name: { pt: 'Pérola da Maré', en: 'Tide Pearl' },
			description: { pt: 'Relíquia recuperada para avançar na jornada.', en: 'Relic recovered to continue the journey.' }
		},
		{
			name: { pt: 'Amuleto das Raízes', en: 'Root Amulet' },
			description: { pt: 'Relíquia recuperada para avançar na jornada.', en: 'Relic recovered to continue the journey.' }
		},
		{
			name: { pt: 'Cristal Abissal', en: 'Abyssal Crystal' },
			description: { pt: 'Relíquia recuperada para avançar na jornada.', en: 'Relic recovered to continue the journey.' }
		},
		{
			name: { pt: 'Coração da Ilha', en: 'Heart of the Island' },
			description: { pt: 'Relíquia lendária recuperada após derrotar o chefe final.', en: 'A legendary relic claimed after defeating the final boss.' }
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
	$: selectedAttacks = attackLibrary[playerCharacter];
	$: selectedCombos = comboLibrary[playerCharacter];
	$: playerProfile = heroProfiles[playerCharacter];
	$: enemyProfileKey = `${selectedPhase}-${enemyIndex}`;
	$: enemyProfile = enemyProfiles[enemyProfileKey];
	$: difficultyLevel = getDifficultyLevel(selectedPhase);
	$: difficultyName = t.difficultyNames[difficultyLevel - 1];
	$: playerMaxHp = getPlayerMaxHp(selectedPhase);
	$: playerHealthPercent = Math.max(0, playerHp / playerMaxHp * 100);
	$: selectedPhaseUnlocked = isPhaseUnlocked(
		selectedPhase, unlockedPhase, rewardedPhases, collectedRelics, relicEventCompleted, relicActivationComplete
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
		relics = collectedRelics,
		eventCompleted = relicEventCompleted,
		activationComplete = relicActivationComplete
	) {
		if (phase >= 1 && phase <= 4) return phase <= highestUnlocked;
		return phase === 5
			&& highestUnlocked >= 5
			&& completedPhases.has(4)
			&& relics.size === phaseRewards.length
			&& eventCompleted
			&& activationComplete;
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
				{ label: translationsForLanguage.phaseFiveRelicsRequirement, complete: relics.size === phaseRewards.length, kind: 'relic' },
				{ label: translationsForLanguage.phaseFiveAltarRequirement, complete: eventCompleted && activationComplete, kind: 'event' }
			];
		}
		return [];
	}

	function effectLabel(effect: ElementalEffect) {
		return t[effect];
	}

	function playCombatSound(sound: AttackSound) {
		if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return;
		audioContext ??= new window.AudioContext();
		if (audioContext.state === 'suspended') void audioContext.resume();
		const presets: Record<AttackSound, { start: number; end: number; type: OscillatorType }> = {
			slash: { start: 520, end: 180, type: 'sawtooth' },
			impact: { start: 150, end: 65, type: 'triangle' },
			fire: { start: 220, end: 90, type: 'sawtooth' },
			electricity: { start: 900, end: 180, type: 'square' },
			ice: { start: 720, end: 420, type: 'sine' },
			energy: { start: 310, end: 620, type: 'triangle' },
			magic: { start: 460, end: 250, type: 'sine' },
			critical: { start: 980, end: 260, type: 'square' }
		};
		const context = audioContext;
		const preset = presets[sound];
		const oscillator = context.createOscillator();
		const gain = context.createGain();
		const now = context.currentTime;
		oscillator.type = preset.type;
		oscillator.frequency.setValueAtTime(preset.start, now);
		oscillator.frequency.exponentialRampToValueAtTime(preset.end, now + .18);
		gain.gain.setValueAtTime(.0001, now);
		gain.gain.exponentialRampToValueAtTime(.16, now + .015);
		gain.gain.exponentialRampToValueAtTime(.0001, now + .2);
		oscillator.connect(gain);
		gain.connect(context.destination);
		oscillator.start(now);
		oscillator.stop(now + .21);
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
		return heroProfiles[playerCharacter].maxHp + Math.floor((level - 1) / 2) * 5 + maxHealthBonus;
	}

	function enemyMaxHp(phase: number, index = enemyIndex) {
		const bossIndex = phases[phase - 1].enemies.pt.length - 1;
		const baseHealth = 45 + phase * 8 + index * 3 + (index === bossIndex ? 25 + phase * 4 : 0);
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

	function rewardDefeatedEnemy() {
		const encounterKey = `${selectedPhase}-${enemyIndex}`;
		if (rewardedEncounters.has(encounterKey)) return { points: 0, messages: [] as string[] };

		const previousLevel = getDifficultyLevel(selectedPhase);
		const isBoss = enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1;
		const points = 25 + selectedPhase * 12 + enemyIndex * 14 + (isBoss ? 120 : 0);
		score += points;
		defeatedEnemyCount += 1;
		rewardedEncounters = new Set(rewardedEncounters).add(encounterKey);
		const messages = [t.pointsEarned(points)];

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
		exclusiveUsesRemaining = 1;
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
				journeyStarting = false;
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
		if (lastAttackCritical) playCombatSound('critical');
		playCombatSound(attackToUse.sound);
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
		const playerPower = profile.power * (1 + (level - 1) * .025);
		const enemyResistance = Math.min(55, targetProfile.resistance + (level - 1) * 1.5);
		const enemyDefense = targetProfile.defense + Math.floor((level - 1) / 2);
		const rawDamage = (attackToUse.damage + damageBonus) * playerPower * combo.multiplier * rangeMultiplier * criticalMultiplier;
		const damage = Math.max(1, Math.round(rawDamage * (1 - enemyResistance / 100) - enemyDefense));
		lastDamageDealt = damage;
		enemyHp -= damage;
		if (enemyHp <= 0) {
			enemyDefeatedFx = true;
			const reward = rewardDefeatedEnemy();
			if (enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1) {
				bossDefeatedFx = true;
				completePhase(reward.messages);
				return;
			}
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
		enemyAttack();
	}

	function enemyAttack(preserveMessage = false) {
		lastEnemyAttackIndex = enemyIndex;
		enemyAttackFx = true;
		playerHitFx = true;
		const enemyProfile = enemyProfiles[enemyProfileKey];
		const level = getDifficultyLevel(selectedPhase);
		const rawDamage = (3 + selectedPhase + Math.floor(Math.random() * 5) + phases[selectedPhase - 1].attackPower[enemyIndex])
			* enemyProfile.power * (1 + (level - 1) * .045);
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
		playCombatSound(critical ? 'critical' : (['impact', 'magic', 'ice', 'energy'] as AttackSound[])[selectedPhase - 1]);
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
		const healed = Math.min(HEALING_AMOUNT, playerMaxHp - playerHp);
		playerHp += healed;
		healAmount = healed;
		battleMessageKey = 'healed';
		enemyAttack(true);
	}

	function completePhase(messages: string[]) {
		const previousLevel = getDifficultyLevel(selectedPhase);
		completedPhase = selectedPhase;
		if (!rewardedPhases.has(selectedPhase)) {
			const phaseBonus = 150 + selectedPhase * 50;
			score += phaseBonus;
			completedPhaseCount += 1;
			rewardedPhases = new Set(rewardedPhases).add(selectedPhase);
			collectedRelics = new Set(collectedRelics).add(selectedPhase - 1);
			messages.push(t.phaseScore(phaseBonus));
		}
		const nextLevel = getDifficultyLevel(selectedPhase);
		if (nextLevel > previousLevel) {
			messages.push(t.difficultyIncreased(nextLevel, t.difficultyNames[nextLevel - 1]));
		}
		showFeedback(messages);
		finisherActive = true;
		playCombatSound(heroProfiles[playerCharacter].finisherSound);
		if (selectedPhase < 4) unlockedPhase = Math.max(unlockedPhase, selectedPhase + 1);
		setTimeout(() => {
			finisherActive = false;
			if (selectedPhase === 4) {
				if (!relicEventCompleted && !relicEventStarted && collectedRelics.size === phaseRewards.length) {
					relicEventStarted = true;
					screen = 'relics';
				} else {
					screen = 'store';
				}
			} else {
				screen = 'store';
			}
		}, 2000);
	}

	function continueFromRelicEvent() {
		if (screen !== 'relics' || !relicActivationComplete) return;
		screen = 'store';
		shopNotice = '';
	}

	function shopItemPrice(item: ShopItem, purchasedLevels = shopPurchasedLevels) {
		return Math.round(item.basePrice * item.priceMultiplier ** purchasedLevels[item.id]);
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
				const previousMaxHealth = getPlayerMaxHp(selectedPhase);
				maxHealthBonus += item.effect.amount;
				const nextMaxHealth = getPlayerMaxHp(selectedPhase);
				const restoredHealth = item.effect.restoreOnPurchase ? nextMaxHealth - previousMaxHealth : 0;
				playerHp = Math.min(nextMaxHealth, playerHp + restoredHealth);
				break;
			}
			case 'defense':
				defenseBonus += item.effect.amount;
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
		playCombatSound('magic');
		if (nextSlots.every((relic) => relic !== null)) {
			relicActivationStarted = true;
			altarMessage = t.relicActivation;
			playCombatSound('electricity');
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
		if (boatActivation || boatPuzzleCompleted || selectedBoatRelic === null || boatSlots[slotIndex] !== null) return;
		if (selectedBoatRelic !== slotIndex) {
			boatMessage = t.boatWrongSlot;
			return;
		}
		const nextSlots = [...boatSlots];
		nextSlots[slotIndex] = selectedBoatRelic;
		boatSlots = nextSlots;
		selectedBoatRelic = null;
		boatMessage = '';
		playCombatSound('impact');
		if (nextSlots.every((relic) => relic !== null)) {
			boatActivation = true;
			boatMessage = t.boatActivation;
			playCombatSound('electricity');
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
		shopPurchasedLevels = { healing: 0, damage: 0, health: 0, defense: 0 };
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
	class:phase-one-battle={screen === 'battle' && selectedPhase === 1}
	class:phase-two-battle={screen === 'battle' && selectedPhase === 2}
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
					<img src="/images/dark-island-map.jpeg" alt={t.mapImageAlt} />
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
						{@const phaseUnlocked = isPhaseUnlocked(phase, unlockedPhase, rewardedPhases, collectedRelics, relicEventCompleted, relicActivationComplete)}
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
							<span>{t.exclusiveUses}: {exclusiveUsesRemaining}/1</span>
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
						class:boss-enemy={enemyIndex === phases[selectedPhase - 1].enemies.pt.length - 1}
						class:boss-defeated={bossDefeatedFx}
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
					<h2>{playerProfile.finisherName}</h2>
					<p>{t.winner}: {playerProfile.name}</p>
					<span class="finisher-caption">{phases[selectedPhase - 1].name[language]}</span>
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
											<p>{item.description[language]}</p>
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
			<header class="event-heading">
				<p class="eyebrow">{t.phase} 5</p>
				<h1 id="boat-title">{t.boatTitle}</h1>
				<p>{t.boatIntro}</p>
			</header>
			<div class="cabin-illustration" aria-hidden="true">
				<svg viewBox="0 0 820 290">
					<defs>
						<linearGradient id="cabin-wood" x1="0" x2="0" y1="0" y2="1">
							<stop stop-color="#73543d" />
							<stop offset="1" stop-color="#261d24" />
						</linearGradient>
						<radialGradient id="cabin-window">
							<stop stop-color="#86ddf7" stop-opacity=".75" />
							<stop offset="1" stop-color="#273b5d" stop-opacity=".12" />
						</radialGradient>
					</defs>
					<path d="M0 55 410 0 820 55v235H0Z" fill="#151725" />
					<path d="M20 75 410 24 800 75v215H20Z" fill="url(#cabin-wood)" stroke="#bd9364" stroke-opacity=".42" stroke-width="8" />
					<path d="M70 87v197m110-212v212m460-212v212m110-197v197M20 151h780M20 222h780" fill="none" stroke="#bd9364" stroke-opacity=".24" stroke-width="5" />
					<path d="M320 58h180l-17 112H337Z" fill="#242b45" stroke="#bc9463" stroke-width="10" />
					<path d="M338 72h144l-10 82H348Z" fill="url(#cabin-window)" />
					<path d="M410 72v82m-72-40h144" stroke="#c59c6b" stroke-width="7" />
					<path d="M289 190h242v87H289z" fill="#44352e" stroke="#bd9364" stroke-width="6" />
					<path d="M305 205h210v58H305z" fill="#241f27" />
					<path d="M350 216h120v38H350z" fill="#101620" stroke="#c59c6b" stroke-width="3" />
				</svg>
			</div>
			<div class="boat-puzzle">
				<div class="boat-compartments">
					{#each t.boatSlotLabels as slotLabel, index}
						{@const installedRelic = boatSlots[index]}
						<button
							class="boat-compartment"
							class:filled={installedRelic !== null}
							class:charged={boatActivation}
							disabled={boatActivation || boatPuzzleCompleted || installedRelic !== null || selectedBoatRelic === null}
							on:click={() => placeBoatRelic(index)}
						>
							<span>{installedRelic !== null ? relicIcons[installedRelic] : '＋'}</span>
							<strong>{slotLabel}</strong>
							<small>{installedRelic !== null ? phaseRewards[installedRelic].name[language] : t.socketEmpty}</small>
						</button>
					{/each}
				</div>
				<div class="event-relic-inventory boat-relic-inventory">
					{#each phaseRewards as relic, index}
						<button
							class="event-relic-card"
							class:selected={selectedBoatRelic === index}
							class:slotted={boatSlots.includes(index)}
							disabled={!collectedRelics.has(index) || boatSlots.includes(index) || boatActivation || boatPuzzleCompleted}
							on:click={() => selectBoatRelic(index)}
						>
							<span aria-hidden="true">{relicIcons[index]}</span>
							<strong>{relic.name[language]}</strong>
							<small>{boatSlots.includes(index) ? t.relicPlaced : t.boatInstruction}</small>
						</button>
					{/each}
				</div>
			</div>
			<p class="event-feedback" role="status" aria-live="polite">
				{boatMessage || (boatActivation ? t.boatActivation : t.boatInstruction)}
			</p>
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
				<p class="boss-clear-label">{t.bossDefeated}</p>
				<h1>{t.escapeTitle}</h1>
				<p>{t.victoryText}</p>
				<div class="reward-notice">
					<span>{t.reward}</span>
					<strong>{phaseRewards[completedPhase - 1].name[language]}</strong>
					<p>{phaseRewards[completedPhase - 1].description[language]}</p>
				</div>
			{:else}
				<div class="result-burst" aria-hidden="true"></div>
				<h1>{t.loss}</h1>
				<p>{t.lossText}</p>
			{/if}
			<p class="result-score">{t.currentScore}: <strong>{score}</strong></p>
			<div class="result-actions">
				<button class="primary" on:click={returnToMap}>{t.backMap}</button>
				<a class="secondary" href="/">{t.backHome}</a>
			</div>
		</section>
	{/if}
</main>