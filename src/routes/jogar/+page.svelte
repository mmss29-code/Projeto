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
	type AttackDraft = Omit<CombatAttack, 'id'>;
	type ComboDraft = { name: string; level: ComboLevel; attackOne: string; attackTwo: string; attackThree: string };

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
			for (let index = 0; index < 5; index += 1) {
				profiles[`${phase}-${index}`] = {
					power: 1 + (phase - 1) * .08,
					defense: phase - 1 + (index === 4 ? 3 : 1),
					resistance: Math.min(35, (phase - 1) * 3 + (index === 4 ? 6 : 0)),
					critChance: 5 + phase * 2,
					critMultiplier: 1.4
				};
			}
		}
		return profiles;
	}

	const defaultEnemyProfiles = createDefaultEnemyProfiles();
	const customizationStorageKey = 'dark-island-combat-customization';
	const elementalEffects: ElementalEffect[] = ['physical', 'fire', 'electricity', 'ice', 'energy', 'magic'];
	const finisherEffects: Exclude<ElementalEffect, 'physical'>[] = ['fire', 'electricity', 'ice', 'energy', 'magic'];
	const attackSounds: AttackSound[] = ['slash', 'impact', 'fire', 'electricity', 'ice', 'energy', 'magic', 'critical'];
	const attackAnimations: AttackAnimation[] = ['slash', 'thrust', 'burst', 'spin', 'beam'];
	const blankAttackDraft: AttackDraft = {
		name: '', kind: 'common', damage: 18, speed: 3, range: 3, effect: 'physical', animation: 'slash', sound: 'slash'
	};
	const blankComboDraft: ComboDraft = { name: '', level: 'basic', attackOne: '', attackTwo: '', attackThree: '' };

	let screen: 'story' | 'map' | 'battle' | 'result' = 'story';
	let selectedPhase = 1;
	let unlockedPhase = 1;
	let completedPhase = 0;
	let phaseIntro = false;
	let phaseTransition = false;
	let resultType: 'victory' | 'loss' | null = null;
	let enemyIndex = 0;
	let playerHp = 100;
	let enemyHp = 80;
	let language: 'pt' | 'en' = 'pt';
	let battleMessageKey: 'choose' | 'victory' | 'damaged' | 'healed' | 'full' = 'choose';
	let lastEnemyAttackIndex = 0;
	let enemyAttackDamage = 0;
	let healAmount = 0;
	let specialEnergy = 0;
	const maxSpecialAttacksPerPhase = 2;
	let specialUsesRemaining = maxSpecialAttacksPerPhase;
	let exclusiveUsesRemaining = 1;
	let playerCharacter: CharacterId = 'brasa';
	let heroProfiles: Record<CharacterId, HeroProfile> = { ...characterDefaults };
	let enemyProfiles = { ...defaultEnemyProfiles };
	let attackLibrary: Record<CharacterId, CombatAttack[]> = { ...defaultAttackLibrary };
	let comboLibrary: Record<CharacterId, ComboDefinition[]> = { ...defaultComboLibrary };
	let attackDraft: AttackDraft = { ...blankAttackDraft };
	let comboDraft: ComboDraft = { ...blankComboDraft };
	let editingAttackId: string | null = null;
	let editingComboId: string | null = null;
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
	let hasActedThisPhase = false;
	let customizationNotice = '';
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
		loadCombatCustomization();
		startNewCombo();
	});

	function setLanguage(nextLanguage: 'pt' | 'en') {
		language = nextLanguage;
		localStorage.setItem('dark-island-language', nextLanguage);
	}

	const translations = {
		pt: {
			storyTitle: 'Sua história começa aqui',
			story1: 'Após uma forte tempestade, você desperta na praia de uma ilha, durante a noite, próximo aos destroços de um naufrágio. Desorientado, percebe que está sozinho e não consegue encontrar nenhum sinal da tripulação. Ao observar o ambiente, percebe que está em uma ilha cercada por uma vegetação densa. Ao som de animais noturnos, os movimentos entre as árvores e ruídos vindos da floresta criam uma sensação constante de perigo.',
			story2: 'Enquanto explora a praia, você encontra marcas de pegadas que seguem em direção à floresta e alguns vestígios de uma embarcação. Ao entrar na floresta, você descobre que a ilha está sob o controle de quatro mestres, cada um dominando um território e protegendo um artefato essencial para colocar a embarcação em funcionamento.',
			mission: 'Sua missão é:',
			missionItems: ['Explorar a ilha', 'Enfrentar os quatro mestres e sobreviver aos perigos', 'Recuperar os quatro artefatos necessários para utilizar o barco', 'Chegar à embarcação e fugir da ilha'],
			back: 'Voltar', next: 'Avançar', mapTitle: 'Mapa da Ilha Sombria', selectedPhase: 'Fase selecionada',
			difficulty: 'Dificuldade', start: 'Iniciar a jornada', home: 'Home', phase: 'Fase',
			phaseCompleted: 'Fase concluída!', advancing: 'Avançando para a fase', continuePhase: 'Continuar para a próxima fase', you: 'Você',
			attack: 'Atacar', quickAttack: 'Rápido', strongAttack: 'Forte', specialAttack: 'Especial',
			specialEnergy: 'Energia especial', specialUses: 'Usos',
			maxHealth: 'Vida máxima',
			exclusiveUses: 'Exclusivo', combatCustomization: 'Personalização de combate', customizationHint: 'Configure seu personagem, ataques, combos e finalização. As alterações ficam salvas neste dispositivo.',
			character: 'Personagem', attackLibrary: 'Ataques disponíveis', newAttack: 'Novo ataque', edit: 'Editar', delete: 'Excluir', save: 'Salvar', cancel: 'Cancelar',
			name: 'Nome', type: 'Tipo', common: 'Comum', special: 'Especial', exclusive: 'Exclusivo', damage: 'Dano', speed: 'Velocidade', range: 'Alcance',
			effect: 'Efeito visual', animation: 'Animação', sound: 'Efeito sonoro', comboEditor: 'Combos', newCombo: 'Novo combo', comboName: 'Nome do combo',
			comboLevel: 'Nível do combo', basic: 'Simples', advanced: 'Avançado', sequence: 'Sequência de ataques', attributes: 'Atributos de combate',
			power: 'Poder', defense: 'Defesa', resistance: 'Resistência (%)', critChance: 'Chance crítica (%)', critMultiplier: 'Multiplicador crítico',
			finisherSettings: 'Finalização cinematográfica', finisherName: 'Nome da finalização', finisherEffect: 'Efeito da finalização',
			finisherSound: 'Som da finalização',
			criticalHit: 'ACERTO CRÍTICO!', enemyCritical: 'CRÍTICO DO INIMIGO!', comboHit: 'COMBO!', finisherLabel: 'FINALIZAÇÃO', winner: 'Vencedor',
			noAttacks: 'Crie um ataque para habilitar o combate.', noCombos: 'Nenhum combo cadastrado para este personagem.', customizationSaved: 'Configurações salvas.',
			physical: 'Físico', fire: 'Fogo', electricity: 'Eletricidade', ice: 'Gelo', energy: 'Energia', magic: 'Magia',
			slash: 'Corte', thrust: 'Estocada', burst: 'Explosão', spin: 'Giro', beam: 'Rajada',
			slashSound: 'Lâmina', impactSound: 'Impacto', criticalSound: 'Crítico',
			heal: 'Curar', backMap: 'Voltar ao mapa', victory: 'Vitória',
			victoryText: 'Parabéns! Você venceu os inimigos, reuniu os quatro artefatos e fugiu da ilha.',
			loss: 'Derrota', lossText: 'Você perdeu! Mais sorte da próxima vez. O que quer fazer agora?',
			backHome: 'Voltar para a home', chooseAction: 'Escolha sua ação.',
			enemy: 'Inimigo', miniBoss: 'Mini-chefe', boss: 'Chefe final', encounter: 'Confronto',
			miniBossDefeated: 'Mini-chefe derrotado!', bossDefeated: 'Chefe final derrotado!', playerDefeated: 'Você foi derrotado!',
			reward: 'Recompensa', full: 'Sua vida já está cheia.',
			language: 'Idioma', portuguese: 'Português', english: 'English'
		},
		en: {
			storyTitle: 'Your story begins here',
			story1: 'After a powerful storm, you wake up on an island beach at night, near the wreckage of a shipwreck. Disoriented, you realize you are alone and cannot find any sign of the crew. Looking around, you see an island surrounded by dense vegetation. To the sound of nocturnal animals, movements among the trees and noises from the forest create a constant feeling of danger.',
			story2: 'While exploring the beach, you find footprints leading toward the forest and remains of a vessel. Entering the forest, you discover that the island is controlled by four masters, each ruling a territory and guarding an artifact needed to get the boat working.',
			mission: 'Your mission:',
			missionItems: ['Explore the island', 'Face the four masters and survive the dangers', 'Recover the four artifacts needed to operate the boat', 'Reach the vessel and escape the island'],
			back: 'Back', next: 'Continue', mapTitle: 'Map of the Dark Island', selectedPhase: 'Selected phase',
			difficulty: 'Difficulty', start: 'Start the journey', home: 'Home', phase: 'Phase',
			phaseCompleted: 'Phase completed!', advancing: 'Advancing to phase', continuePhase: 'Continue to the next phase', you: 'You',
			attack: 'Attack', quickAttack: 'Quick', strongAttack: 'Heavy', specialAttack: 'Special',
			specialEnergy: 'Special energy', specialUses: 'Uses',
			maxHealth: 'Maximum health',
			exclusiveUses: 'Exclusive', combatCustomization: 'Combat customization', customizationHint: 'Configure your fighter, attacks, combos, and finisher. Changes are saved on this device.',
			character: 'Character', attackLibrary: 'Available attacks', newAttack: 'New attack', edit: 'Edit', delete: 'Delete', save: 'Save', cancel: 'Cancel',
			name: 'Name', type: 'Type', common: 'Common', special: 'Special', exclusive: 'Exclusive', damage: 'Damage', speed: 'Speed', range: 'Range',
			effect: 'Visual effect', animation: 'Animation', sound: 'Sound effect', comboEditor: 'Combos', newCombo: 'New combo', comboName: 'Combo name',
			comboLevel: 'Combo level', basic: 'Simple', advanced: 'Advanced', sequence: 'Attack sequence', attributes: 'Combat attributes',
			power: 'Power', defense: 'Defense', resistance: 'Resistance (%)', critChance: 'Critical chance (%)', critMultiplier: 'Critical multiplier',
			finisherSettings: 'Cinematic finisher', finisherName: 'Finisher name', finisherEffect: 'Finisher effect',
			finisherSound: 'Finisher sound',
			criticalHit: 'CRITICAL HIT!', enemyCritical: 'ENEMY CRITICAL!', comboHit: 'COMBO!', finisherLabel: 'FINISHER', winner: 'Winner',
			noAttacks: 'Create an attack to enable combat.', noCombos: 'No combos are registered for this character.', customizationSaved: 'Settings saved.',
			physical: 'Physical', fire: 'Fire', electricity: 'Electricity', ice: 'Ice', energy: 'Energy', magic: 'Magic',
			slash: 'Slash', thrust: 'Thrust', burst: 'Burst', spin: 'Spin', beam: 'Blast',
			slashSound: 'Blade', impactSound: 'Impact', criticalSound: 'Critical',
			heal: 'Heal', backMap: 'Back to map', victory: 'Victory',
			victoryText: 'Congratulations! You defeated the enemies, recovered all four artifacts, and escaped the island.',
			loss: 'Defeat', lossText: 'You lost! Better luck next time. What would you like to do now?',
			backHome: 'Back to home', chooseAction: 'Choose your action.',
			enemy: 'Enemy', miniBoss: 'Mini-boss', boss: 'Final boss', encounter: 'Encounter',
			miniBossDefeated: 'Mini-boss defeated!', bossDefeated: 'Final boss defeated!', playerDefeated: 'You were defeated!',
			reward: 'Reward', full: 'Your health is already full.',
			language: 'Language', portuguese: 'Portuguese', english: 'English'
		}
	};

	const phases = [
		{
			name: { pt: 'Costa Esquecida', en: 'Forgotten Coast' },
			difficulty: { pt: 'Fácil', en: 'Easy' },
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
			difficulty: { pt: 'Média', en: 'Medium' },
			enemies: {
				pt: ['Lobo da Névoa', 'Aranha Tecelã', 'Espírito Verde', 'Coruja Venenosa', 'Mestre das Raízes'],
				en: ['Mist Wolf', 'Weaver Spider', 'Green Spirit', 'Venom Owl', 'Root Master']
			},
			attacks: {
				pt: ['Uivo da Névoa', 'Teia Paralisante', 'Espinhos Vivos', 'Chuva Tóxica', 'Prisão de Raízes'],
				en: ['Mist Howl', 'Paralyzing Web', 'Living Thorns', 'Toxic Rain', 'Root Prison']
			},
			visuals: ['wolf', 'spider', 'spirit', 'owl', 'root-master'],
			attackPower: [1, 1, 2, 3, 6]
		},
		{
			name: { pt: 'Caverna Azul', en: 'Blue Cave' },
			difficulty: { pt: 'Média', en: 'Medium' },
			enemies: {
				pt: ['Peixe Predador', 'Minerador Perdido', 'Golem de Cristal', 'Sereia Abissal', 'Mestre da Água'],
				en: ['Predatory Fish', 'Lost Miner', 'Crystal Golem', 'Abyssal Siren', 'Water Master']
			},
			attacks: {
				pt: ['Mordida Abissal', 'Picareta Sísmica', 'Estilhaço Cristalino', 'Canto das Profundezas', 'Maré Devastadora'],
				en: ['Abyssal Bite', 'Seismic Pickaxe', 'Crystal Shards', 'Deepwater Song', 'Crushing Tide']
			},
			visuals: ['fish', 'miner', 'golem', 'siren', 'water-master'],
			attackPower: [1, 2, 3, 4, 7]
		},
		{
			name: { pt: 'Templo Sombrio', en: 'Dark Temple' },
			difficulty: { pt: 'Difícil', en: 'Hard' },
			enemies: {
				pt: ['Sentinela', 'Cavaleiro Negro', 'Quimera', 'Cultista do Vazio', 'Soberano das Sombras'],
				en: ['Sentinel', 'Black Knight', 'Chimera', 'Void Cultist', 'Shadow Sovereign']
			},
			attacks: {
				pt: ['Lança Espectral', 'Corte da Ruína', 'Sopro Quimérico', 'Ritual do Vazio', 'Eclipse Final'],
				en: ['Spectral Lance', 'Ruin Slash', 'Chimera Breath', 'Void Ritual', 'Final Eclipse']
			},
			visuals: ['sentinel', 'knight', 'chimera', 'cultist', 'sovereign'],
			attackPower: [2, 3, 3, 4, 8]
		}
	];

	const phaseRewards = [
		{
			name: { pt: 'Pérola da Maré', en: 'Tide Pearl' },
			description: { pt: 'Recupera até 35 pontos de vida ao avançar.', en: 'Restores up to 35 health when you advance.' },
			heal: 35
		},
		{
			name: { pt: 'Amuleto das Raízes', en: 'Root Amulet' },
			description: { pt: 'Recupera até 40 pontos de vida ao avançar.', en: 'Restores up to 40 health when you advance.' },
			heal: 40
		},
		{
			name: { pt: 'Cristal Abissal', en: 'Abyssal Crystal' },
			description: { pt: 'Recupera até 45 pontos de vida ao avançar.', en: 'Restores up to 45 health when you advance.' },
			heal: 45
		},
		{
			name: { pt: 'Coração da Ilha', en: 'Heart of the Island' },
			description: { pt: 'Relíquia lendária recuperada após derrotar o chefe final.', en: 'A legendary relic claimed after defeating the final boss.' },
			heal: 0
		}
	];

	$: t = translations[language];
	$: enemyVisual = phases[selectedPhase - 1].visuals[enemyIndex];
	$: enemyAttackName = phases[selectedPhase - 1].attacks[language][lastEnemyAttackIndex];
	$: battleMessage = battleMessageKey === 'choose'
		? t.chooseAction
		: battleMessageKey === 'victory'
			? (language === 'pt' ? `Vitória! Próximo inimigo: ${phases[selectedPhase - 1].enemies.pt[enemyIndex]}.` : `Victory! Next enemy: ${phases[selectedPhase - 1].enemies.en[enemyIndex]}.`)
			: battleMessageKey === 'damaged'
				? (language === 'pt' ? `${enemyAttackName}! O inimigo causou ${enemyAttackDamage} pontos de dano.` : `${enemyAttackName}! The enemy dealt ${enemyAttackDamage} damage.`)
				: battleMessageKey === 'healed'
					? (language === 'pt' ? `Você recuperou ${healAmount} pontos de vida. ${enemyAttackName} causou ${enemyAttackDamage} pontos de dano.` : `You recovered ${healAmount} health. ${enemyAttackName} dealt ${enemyAttackDamage} damage.`)
					: (language === 'pt' ? `${t.full} ${enemyAttackName} causou ${enemyAttackDamage} pontos de dano.` : `${t.full} ${enemyAttackName} dealt ${enemyAttackDamage} damage.`);
	$: selectedAttacks = attackLibrary[playerCharacter];
	$: selectedCombos = comboLibrary[playerCharacter];
	$: playerProfile = heroProfiles[playerCharacter];
	$: enemyProfileKey = `${selectedPhase}-${enemyIndex}`;
	$: enemyProfile = enemyProfiles[enemyProfileKey];
	$: playerHealthPercent = Math.max(0, playerHp / playerProfile.maxHp * 100);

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
		{ left: '86%', top: '7.5%' }
	];

	function isRecord(value: unknown): value is Record<string, unknown> {
		return typeof value === 'object' && value !== null;
	}

	function isFiniteNumber(value: unknown): value is number {
		return typeof value === 'number' && Number.isFinite(value);
	}

	function isCharacterId(value: unknown): value is CharacterId {
		return typeof value === 'string' && characterIds.some((id) => id === value);
	}

	function isElementalEffect(value: unknown): value is ElementalEffect {
		return typeof value === 'string' && elementalEffects.some((effect) => effect === value);
	}

	function isAttackSound(value: unknown): value is AttackSound {
		return typeof value === 'string' && attackSounds.some((sound) => sound === value);
	}

	function isCombatAttack(value: unknown): value is CombatAttack {
		return isRecord(value)
			&& typeof value.id === 'string'
			&& typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 32
			&& (value.kind === 'common' || value.kind === 'special' || value.kind === 'exclusive')
			&& isFiniteNumber(value.damage) && value.damage >= 1 && value.damage <= 100
			&& isFiniteNumber(value.speed) && value.speed >= 1 && value.speed <= 5
			&& isFiniteNumber(value.range) && value.range >= 1 && value.range <= 5
			&& isElementalEffect(value.effect)
			&& typeof value.animation === 'string'
			&& attackAnimations.some((animation) => animation === value.animation)
			&& isAttackSound(value.sound);
	}

	function isComboDefinition(value: unknown): value is ComboDefinition {
		return isRecord(value)
			&& typeof value.id === 'string'
			&& typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 32
			&& (value.level === 'basic' || value.level === 'advanced')
			&& Array.isArray(value.attackIds)
			&& value.attackIds.length === (value.level === 'basic' ? 2 : 3)
			&& value.attackIds.every((id) => typeof id === 'string');
	}

	function hasValidCombatStats(value: Record<string, unknown>) {
		return isFiniteNumber(value.power) && value.power >= .5 && value.power <= 2
			&& isFiniteNumber(value.defense) && value.defense >= 0 && value.defense <= 30
			&& isFiniteNumber(value.resistance) && value.resistance >= 0 && value.resistance <= 80
			&& isFiniteNumber(value.critChance) && value.critChance >= 0 && value.critChance <= 50
			&& isFiniteNumber(value.critMultiplier) && value.critMultiplier >= 1 && value.critMultiplier <= 3;
	}

	function isCombatStats(value: unknown): value is CombatStats {
		return isRecord(value) && hasValidCombatStats(value);
	}

	function isHeroProfile(value: unknown): value is HeroProfile {
		return isRecord(value)
			&& hasValidCombatStats(value)
			&& typeof value.name === 'string'
			&& isFiniteNumber(value.maxHp) && value.maxHp >= 50 && value.maxHp <= 180
			&& typeof value.finisherName === 'string' && value.finisherName.trim().length > 0 && value.finisherName.length <= 40
			&& isElementalEffect(value.finisherEffect)
			&& value.finisherEffect !== 'physical'
			&& isAttackSound(value.finisherSound);
	}

	function loadCombatCustomization() {
		const saved = localStorage.getItem(customizationStorageKey);
		if (!saved) return;

		let parsed: unknown;
		try {
			parsed = JSON.parse(saved);
		} catch (error) {
			console.error('Unable to read saved combat customization.', error);
			customizationNotice = language === 'pt' ? 'Não foi possível carregar as configurações salvas.' : 'Saved settings could not be loaded.';
			return;
		}
		if (!isRecord(parsed)) {
			console.error('Saved combat customization has an invalid format.');
			return;
		}

		if (isCharacterId(parsed.playerCharacter)) playerCharacter = parsed.playerCharacter;
		if (isRecord(parsed.heroProfiles)) {
			const profiles = { ...characterDefaults };
			for (const id of characterIds) {
				if (isHeroProfile(parsed.heroProfiles[id])) profiles[id] = parsed.heroProfiles[id];
			}
			heroProfiles = profiles;
		}
		if (isRecord(parsed.attackLibrary)) {
			const attacks = { ...defaultAttackLibrary };
			for (const id of characterIds) {
				const value = parsed.attackLibrary[id];
				if (Array.isArray(value) && value.every(isCombatAttack)) attacks[id] = value;
			}
			attackLibrary = attacks;
		}
		if (isRecord(parsed.comboLibrary)) {
			const combos = { ...defaultComboLibrary };
			for (const id of characterIds) {
				const value = parsed.comboLibrary[id];
				if (Array.isArray(value) && value.every(isComboDefinition)) combos[id] = value;
			}
			comboLibrary = combos;
		}
		if (isRecord(parsed.enemyProfiles)) {
			const profiles = { ...defaultEnemyProfiles };
			for (const key of Object.keys(profiles)) {
				if (isCombatStats(parsed.enemyProfiles[key])) profiles[key] = parsed.enemyProfiles[key];
			}
			enemyProfiles = profiles;
		}
	}

	function saveCombatCustomization() {
		try {
			const profiles = { ...heroProfiles };
			for (const id of characterIds) {
				const profile = profiles[id];
				profiles[id] = {
					...profile,
					power: clampNumber(profile.power, .5, 2, characterDefaults[id].power),
					maxHp: clampNumber(profile.maxHp, 50, 180, characterDefaults[id].maxHp),
					defense: clampNumber(profile.defense, 0, 30, characterDefaults[id].defense),
					resistance: clampNumber(profile.resistance, 0, 80, characterDefaults[id].resistance),
					critChance: clampNumber(profile.critChance, 0, 50, characterDefaults[id].critChance),
					critMultiplier: clampNumber(profile.critMultiplier, 1, 3, characterDefaults[id].critMultiplier),
					finisherName: profile.finisherName.trim().slice(0, 40) || characterDefaults[id].finisherName
				};
			}
			heroProfiles = profiles;
			const enemies = { ...enemyProfiles };
			for (const key of Object.keys(enemies)) {
				const fallback = defaultEnemyProfiles[key];
				enemies[key] = {
					...enemies[key],
					power: clampNumber(enemies[key].power, .5, 2, fallback.power),
					defense: clampNumber(enemies[key].defense, 0, 30, fallback.defense),
					resistance: clampNumber(enemies[key].resistance, 0, 80, fallback.resistance),
					critChance: clampNumber(enemies[key].critChance, 0, 50, fallback.critChance),
					critMultiplier: clampNumber(enemies[key].critMultiplier, 1, 3, fallback.critMultiplier)
				};
			}
			enemyProfiles = enemies;
			playerHp = Math.min(playerHp, heroProfiles[playerCharacter].maxHp);
			localStorage.setItem(customizationStorageKey, JSON.stringify({
				playerCharacter, heroProfiles, enemyProfiles, attackLibrary, comboLibrary
			}));
			customizationNotice = t.customizationSaved;
		} catch (error) {
			console.error('Unable to save combat customization.', error);
			customizationNotice = language === 'pt' ? 'Não foi possível salvar as configurações.' : 'Settings could not be saved.';
		}
	}

	function clampNumber(value: number, min: number, max: number, fallback: number) {
		return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
	}

	function effectLabel(effect: ElementalEffect) {
		return t[effect];
	}

	function animationLabel(animation: AttackAnimation) {
		return t[animation];
	}

	function soundLabel(sound: AttackSound) {
		if (sound === 'slash') return t.slashSound;
		if (sound === 'impact') return t.impactSound;
		if (sound === 'critical') return t.criticalSound;
		return t[sound];
	}

	function comboAttackNames(combo: ComboDefinition) {
		return combo.attackIds.map((id) => selectedAttacks.find((attack) => attack.id === id)?.name ?? id).join(' → ');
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

	function selectPlayerCharacter(event: Event) {
		if (hasActedThisPhase || !(event.currentTarget instanceof HTMLSelectElement) || !isCharacterId(event.currentTarget.value)) return;
		playerCharacter = event.currentTarget.value;
		playerHp = Math.min(playerHp, heroProfiles[playerCharacter].maxHp);
		comboSequence = [];
		const firstAttack = attackLibrary[playerCharacter][0];
		comboDraft = {
			...blankComboDraft,
			attackOne: firstAttack?.id ?? '',
			attackTwo: attackLibrary[playerCharacter][1]?.id ?? firstAttack?.id ?? '',
			attackThree: attackLibrary[playerCharacter][2]?.id ?? firstAttack?.id ?? ''
		};
		saveCombatCustomization();
	}

	function startNewAttack() {
		editingAttackId = null;
		attackDraft = { ...blankAttackDraft };
	}

	function editAttack(attack: CombatAttack) {
		editingAttackId = attack.id;
		const { id: _id, ...draft } = attack;
		attackDraft = { ...draft };
	}

	function saveAttack() {
		const name = attackDraft.name.trim();
		if (!name) return;
		const nextAttack: CombatAttack = {
			...attackDraft,
			id: editingAttackId ?? `${playerCharacter}-custom-${Date.now()}`,
			name,
			damage: Math.min(100, Math.max(1, attackDraft.damage)),
			speed: Math.min(5, Math.max(1, attackDraft.speed)),
			range: Math.min(5, Math.max(1, attackDraft.range))
		};
		const attacks = attackLibrary[playerCharacter];
		attackLibrary = {
			...attackLibrary,
			[playerCharacter]: editingAttackId
				? attacks.map((attack) => attack.id === editingAttackId ? nextAttack : attack)
				: [...attacks, nextAttack]
		};
		editingAttackId = null;
		attackDraft = { ...blankAttackDraft };
		saveCombatCustomization();
	}

	function deleteAttack(id: string) {
		attackLibrary = { ...attackLibrary, [playerCharacter]: attackLibrary[playerCharacter].filter((attack) => attack.id !== id) };
		comboLibrary = {
			...comboLibrary,
			[playerCharacter]: comboLibrary[playerCharacter].filter((combo) => !combo.attackIds.includes(id))
		};
		if (editingAttackId === id) startNewAttack();
		saveCombatCustomization();
	}

	function startNewCombo() {
		editingComboId = null;
		const attacks = attackLibrary[playerCharacter];
		comboDraft = {
			name: '', level: 'basic', attackOne: attacks[0]?.id ?? '',
			attackTwo: attacks[1]?.id ?? attacks[0]?.id ?? '',
			attackThree: attacks[2]?.id ?? attacks[0]?.id ?? ''
		};
	}

	function editCombo(combo: ComboDefinition) {
		editingComboId = combo.id;
		comboDraft = {
			name: combo.name,
			level: combo.level,
			attackOne: combo.attackIds[0] ?? '',
			attackTwo: combo.attackIds[1] ?? '',
			attackThree: combo.attackIds[2] ?? ''
		};
	}

	function saveCombo() {
		const attacks = [comboDraft.attackOne, comboDraft.attackTwo, ...(comboDraft.level === 'advanced' ? [comboDraft.attackThree] : [])];
		if (!comboDraft.name.trim() || attacks.some((id) => !attackLibrary[playerCharacter].some((attack) => attack.id === id))) return;
		const nextCombo: ComboDefinition = {
			id: editingComboId ?? `${playerCharacter}-combo-${Date.now()}`,
			name: comboDraft.name.trim(),
			level: comboDraft.level,
			attackIds: attacks
		};
		const combos = comboLibrary[playerCharacter];
		comboLibrary = {
			...comboLibrary,
			[playerCharacter]: editingComboId
				? combos.map((combo) => combo.id === editingComboId ? nextCombo : combo)
				: [...combos, nextCombo]
		};
		editingComboId = null;
		startNewCombo();
		saveCombatCustomization();
	}

	function deleteCombo(id: string) {
		comboLibrary = { ...comboLibrary, [playerCharacter]: comboLibrary[playerCharacter].filter((combo) => combo.id !== id) };
		if (editingComboId === id) startNewCombo();
		saveCombatCustomization();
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

	function enemyMaxHp(phase: number) {
		return 45 + phase * 8 + enemyIndex * 3 + (enemyIndex === 4 ? 25 + phase * 4 : 0);
	}

	function setupBattle(phase: number, resetHealth = true) {
		selectedPhase = phase;
		enemyIndex = 0;
		playerHp = resetHealth ? heroProfiles[playerCharacter].maxHp : Math.min(playerHp, heroProfiles[playerCharacter].maxHp);
		enemyHp = enemyMaxHp(phase);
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
		hasActedThisPhase = false;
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
		if (selectedPhase > unlockedPhase) return;
		setupBattle(selectedPhase);
		screen = 'battle';
		phaseIntro = true;
		setTimeout(() => (phaseIntro = false), 1700);
	}

	function selectPhase(phase: number) {
		if (phase <= unlockedPhase) selectedPhase = phase;
	}

	function canUseAttack(attack: CombatAttack) {
		if (attack.kind === 'special') return specialEnergy >= 3 && specialUsesRemaining > 0;
		if (attack.kind === 'exclusive') return exclusiveUsesRemaining > 0;
		return true;
	}

	function attack(attackToUse: CombatAttack) {
		if (phaseIntro || phaseTransition || actionAnimating || enemyDefeatedFx || playerDefeatedFx || finisherActive) return;
		if (!canUseAttack(attackToUse)) return;
		hasActedThisPhase = true;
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
		if (attackToUse.kind === 'special') {
			specialEnergy -= 3;
			specialUsesRemaining -= 1;
		} else if (attackToUse.kind === 'exclusive') {
			exclusiveUsesRemaining -= 1;
		} else {
			specialEnergy = Math.min(3, specialEnergy + 1);
		}
		const targetRange = enemyIndex === 4 ? 3 : 2;
		const rangeMultiplier = attackToUse.range >= targetRange ? 1 : .65;
		const criticalMultiplier = lastAttackCritical ? profile.critMultiplier : 1;
		const rawDamage = attackToUse.damage * profile.power * combo.multiplier * rangeMultiplier * criticalMultiplier;
		const damage = Math.max(1, Math.round(rawDamage * (1 - targetProfile.resistance / 100) - targetProfile.defense));
		lastDamageDealt = damage;
		enemyHp -= damage;
		if (enemyHp <= 0) {
			enemyDefeatedFx = true;
			if (enemyIndex === 4) {
				bossDefeatedFx = true;
				completePhase();
				return;
			}
			setTimeout(() => {
				enemyIndex += 1;
				enemyHp = enemyMaxHp(phase);
				playerHp = Math.min(heroProfiles[playerCharacter].maxHp, playerHp + 8);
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
		const rawDamage = (3 + selectedPhase + Math.floor(Math.random() * 5) + phases[selectedPhase - 1].attackPower[enemyIndex]) * enemyProfile.power;
		const critical = Math.random() * 100 < enemyProfile.critChance;
		const damage = Math.max(1, Math.round(
			rawDamage * (critical ? enemyProfile.critMultiplier : 1)
			* (1 - heroProfiles[playerCharacter].resistance / 100)
			- heroProfiles[playerCharacter].defense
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
		if (phaseIntro || phaseTransition || actionAnimating || enemyDefeatedFx || playerDefeatedFx || finisherActive) return;
		hasActedThisPhase = true;
		actionAnimating = true;
		setTimeout(() => {
			actionAnimating = false;
			enemyAttackFx = false;
			playerHitFx = false;
			enemyCriticalFx = false;
		}, 560);
		const healed = Math.min(22, heroProfiles[playerCharacter].maxHp - playerHp);
		playerHp += healed;
		healAmount = healed;
		battleMessageKey = healed ? 'healed' : 'full';
		enemyAttack(true);
	}

	function completePhase() {
		completedPhase = selectedPhase;
		playerHp = Math.min(heroProfiles[playerCharacter].maxHp, playerHp + phaseRewards[selectedPhase - 1].heal);
		finisherActive = true;
		playCombatSound(heroProfiles[playerCharacter].finisherSound);
		if (selectedPhase < 4) unlockedPhase = Math.max(unlockedPhase, selectedPhase + 1);
		setTimeout(() => {
			finisherActive = false;
			if (selectedPhase === 4) {
				resultType = 'victory';
				screen = 'result';
			} else {
				phaseTransition = true;
			}
		}, 2000);
	}

	function continueToNextPhase() {
		if (!phaseTransition || selectedPhase >= 4) return;
		phaseTransition = false;
		selectedPhase += 1;
		setupBattle(selectedPhase, false);
		phaseIntro = true;
		setTimeout(() => (phaseIntro = false), 1700);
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
	}
</script>

<svelte:head><title>Dark Island - Jogo</title></svelte:head>

<main class="game-page" class:map-screen={screen === 'map'} class:phase-one-battle={screen === 'battle' && selectedPhase === 1}>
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
		<section class="map-layout">
			<div class="map-panel">
				<div class="island-map" aria-label="Mapa da ilha">
					<img src="/images/dark-island-map.jpeg" alt="Ilha Sombria sob o céu noturno" />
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
						<button
							class="map-point"
							class:selected={selectedPhase === phase}
							class:locked={phase > unlockedPhase}
							class:completed={phase <= completedPhase}
							style={`left:${position.left}; top:${position.top};`}
							on:click={() => selectPhase(phase)}
							title={`Fase ${phase}`}
						>{phase}</button>
					{/each}
				</div>
			</div>
			<aside class="journey-panel">
				<div class="journey-card">
					<p class="eyebrow">{t.selectedPhase}</p>
					<div class="phase-heading">
						<span class="phase-number">{selectedPhase}</span>
						<h2>{phases[selectedPhase - 1].name[language]}</h2>
					</div>
					<p class="difficulty-row">
						<span>{t.difficulty}</span>
						<strong class="difficulty-value">{phases[selectedPhase - 1].difficulty[language]}</strong>
					</p>
					<button class="primary" disabled={selectedPhase > unlockedPhase} on:click={startJourney}>{t.start}</button>
					<a class="home-link" href="/"><span aria-hidden="true">←</span>{t.home}</a>
				</div>
			</aside>
		</section>
	{:else if screen === 'battle'}
		<section class="battle" class:finisher-active={finisherActive} class:combat-overlay-active={phaseIntro || phaseTransition || enemyDefeatedFx || playerDefeatedFx || finisherActive}>
			<button
				class="battle-back-map"
				disabled={actionAnimating || phaseIntro || phaseTransition || enemyDefeatedFx || playerDefeatedFx || finisherActive}
				on:click={() => screen = 'map'}
			>{t.backMap}</button>
			<header>
				<div><span>{t.phase} {selectedPhase}</span><strong>{phases[selectedPhase - 1].name[language]}</strong></div>
				<div class="battle-header-meta">
					<div class="difficulty">{phases[selectedPhase - 1].difficulty[language]}</div>
					<div class="encounter-progress">{t.encounter} {enemyIndex + 1}/5</div>
				</div>
			</header>
			<details class="combat-customizer">
				<summary>{t.combatCustomization}</summary>
				<div class="combat-customizer-panel">
					<p class="customization-hint">{t.customizationHint}</p>
					<p class="customization-notice" aria-live="polite">{customizationNotice}</p>
					<div class="combat-customizer-grid">
						<section class="customizer-section">
							<h3>{t.character} &amp; {t.attributes}</h3>
							<label class="customizer-field">
								<span>{t.character}</span>
								<select bind:value={playerCharacter} on:change={selectPlayerCharacter} disabled={hasActedThisPhase || actionAnimating || finisherActive}>
									{#each characterIds as characterId}
										<option value={characterId}>{heroProfiles[characterId].name}</option>
									{/each}
								</select>
							</label>
							<div class="customizer-fields">
								<label class="customizer-field"><span>{t.power}</span><input type="number" min="0.5" max="2" step="0.05" bind:value={heroProfiles[playerCharacter].power} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.maxHealth}</span><input type="number" min="50" max="180" step="5" bind:value={heroProfiles[playerCharacter].maxHp} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.defense}</span><input type="number" min="0" max="30" step="1" bind:value={heroProfiles[playerCharacter].defense} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.resistance}</span><input type="number" min="0" max="80" step="1" bind:value={heroProfiles[playerCharacter].resistance} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.critChance}</span><input type="number" min="0" max="50" step="1" bind:value={heroProfiles[playerCharacter].critChance} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.critMultiplier}</span><input type="number" min="1" max="3" step="0.1" bind:value={heroProfiles[playerCharacter].critMultiplier} on:change={saveCombatCustomization} /></label>
							</div>
							<h4>{t.enemy}: {phases[selectedPhase - 1].enemies[language][enemyIndex]}</h4>
							<div class="customizer-fields">
								<label class="customizer-field"><span>{t.power}</span><input type="number" min="0.5" max="2" step="0.05" bind:value={enemyProfiles[enemyProfileKey].power} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.defense}</span><input type="number" min="0" max="30" step="1" bind:value={enemyProfiles[enemyProfileKey].defense} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.resistance}</span><input type="number" min="0" max="80" step="1" bind:value={enemyProfiles[enemyProfileKey].resistance} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.critChance}</span><input type="number" min="0" max="50" step="1" bind:value={enemyProfiles[enemyProfileKey].critChance} on:change={saveCombatCustomization} /></label>
								<label class="customizer-field"><span>{t.critMultiplier}</span><input type="number" min="1" max="3" step="0.1" bind:value={enemyProfiles[enemyProfileKey].critMultiplier} on:change={saveCombatCustomization} /></label>
							</div>
							<h4>{t.finisherSettings}</h4>
							<label class="customizer-field"><span>{t.finisherName}</span><input maxlength="40" bind:value={heroProfiles[playerCharacter].finisherName} on:change={saveCombatCustomization} /></label>
							<div class="customizer-fields">
								<label class="customizer-field">
									<span>{t.finisherEffect}</span>
									<select bind:value={heroProfiles[playerCharacter].finisherEffect} on:change={saveCombatCustomization}>
										{#each finisherEffects as effect}<option value={effect}>{effectLabel(effect)}</option>{/each}
									</select>
								</label>
								<label class="customizer-field">
									<span>{t.finisherSound}</span>
									<select bind:value={heroProfiles[playerCharacter].finisherSound} on:change={saveCombatCustomization}>
										{#each attackSounds as sound}<option value={sound}>{soundLabel(sound)}</option>{/each}
									</select>
								</label>
							</div>
						</section>

						<section class="customizer-section">
							<h3>{t.attackLibrary}</h3>
							<div class="customizer-list">
								{#each selectedAttacks as move (move.id)}
									<div class="customizer-list-item">
										<div>
											<strong>{move.name}</strong>
											<small>{t[move.kind]} · {move.damage} {t.damage} · {t.speed} {move.speed} · {t.range} {move.range} · {effectLabel(move.effect)}</small>
											<small>{animationLabel(move.animation)} · {soundLabel(move.sound)}</small>
										</div>
										<div class="item-actions">
											<button type="button" class="secondary compact-button" on:click={() => editAttack(move)}>{t.edit}</button>
											<button type="button" class="secondary compact-button danger-button" on:click={() => deleteAttack(move.id)}>{t.delete}</button>
										</div>
									</div>
								{:else}
									<p>{t.noAttacks}</p>
								{/each}
							</div>
							<button type="button" class="secondary editor-new-button" on:click={startNewAttack}>{t.newAttack}</button>
							<form class="customizer-form" on:submit|preventDefault={saveAttack}>
								<label class="customizer-field"><span>{t.name}</span><input bind:value={attackDraft.name} maxlength="32" required /></label>
								<div class="customizer-fields">
									<label class="customizer-field"><span>{t.type}</span><select bind:value={attackDraft.kind}><option value="common">{t.common}</option><option value="special">{t.special}</option><option value="exclusive">{t.exclusive}</option></select></label>
									<label class="customizer-field"><span>{t.damage}</span><input type="number" min="1" max="100" bind:value={attackDraft.damage} required /></label>
									<label class="customizer-field"><span>{t.speed}</span><input type="number" min="1" max="5" bind:value={attackDraft.speed} required /></label>
									<label class="customizer-field"><span>{t.range}</span><input type="number" min="1" max="5" bind:value={attackDraft.range} required /></label>
									<label class="customizer-field"><span>{t.effect}</span><select bind:value={attackDraft.effect}>{#each elementalEffects as effect}<option value={effect}>{effectLabel(effect)}</option>{/each}</select></label>
									<label class="customizer-field"><span>{t.animation}</span><select bind:value={attackDraft.animation}>{#each attackAnimations as animation}<option value={animation}>{animationLabel(animation)}</option>{/each}</select></label>
									<label class="customizer-field"><span>{t.sound}</span><select bind:value={attackDraft.sound}>{#each attackSounds as sound}<option value={sound}>{soundLabel(sound)}</option>{/each}</select></label>
								</div>
								<div class="editor-actions">
									<button type="submit" class="primary">{t.save}</button>
									<button type="button" class="secondary" on:click={startNewAttack}>{t.cancel}</button>
								</div>
							</form>
						</section>

						<section class="customizer-section">
							<h3>{t.comboEditor}</h3>
							<div class="customizer-list">
								{#each selectedCombos as combo (combo.id)}
									<div class="customizer-list-item">
										<div>
											<strong>{combo.name}</strong>
											<small>{t[combo.level]} · {comboAttackNames(combo)}</small>
										</div>
										<div class="item-actions">
											<button type="button" class="secondary compact-button" on:click={() => editCombo(combo)}>{t.edit}</button>
											<button type="button" class="secondary compact-button danger-button" on:click={() => deleteCombo(combo.id)}>{t.delete}</button>
										</div>
									</div>
								{:else}
									<p>{t.noCombos}</p>
								{/each}
							</div>
							<button type="button" class="secondary editor-new-button" on:click={startNewCombo}>{t.newCombo}</button>
							<form class="customizer-form" on:submit|preventDefault={saveCombo}>
								<label class="customizer-field"><span>{t.comboName}</span><input bind:value={comboDraft.name} maxlength="32" required /></label>
								<label class="customizer-field">
									<span>{t.comboLevel}</span>
									<select bind:value={comboDraft.level}><option value="basic">{t.basic}</option><option value="advanced">{t.advanced}</option></select>
								</label>
								<div class="customizer-fields">
									<label class="customizer-field"><span>{t.sequence} 1</span><select bind:value={comboDraft.attackOne}>{#each selectedAttacks as move}<option value={move.id}>{move.name}</option>{/each}</select></label>
									<label class="customizer-field"><span>{t.sequence} 2</span><select bind:value={comboDraft.attackTwo}>{#each selectedAttacks as move}<option value={move.id}>{move.name}</option>{/each}</select></label>
									{#if comboDraft.level === 'advanced'}
										<label class="customizer-field"><span>{t.sequence} 3</span><select bind:value={comboDraft.attackThree}>{#each selectedAttacks as move}<option value={move.id}>{move.name}</option>{/each}</select></label>
									{/if}
								</div>
								<div class="editor-actions">
									<button type="submit" class="primary" disabled={selectedAttacks.length === 0}>{t.save}</button>
									<button type="button" class="secondary" on:click={startNewCombo}>{t.cancel}</button>
								</div>
							</form>
						</section>
					</div>
				</div>
			</details>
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
						<p>{playerHp}/{playerProfile.maxHp} HP</p>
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
				<div class="fighter enemy-fighter" class:enemy-attacking={enemyAttackFx}>
					<div
						class={`character-stage enemy-avatar phase-${selectedPhase} visual-${enemyVisual}`}
						class:hit={enemyHitFx}
						class:defeated={enemyDefeatedFx}
						class:boss-enemy={enemyIndex === 4}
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
						<p class="enemy-rank">{enemyIndex === 4 ? (selectedPhase === 4 ? t.boss : t.miniBoss) : t.enemy}</p>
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
						disabled={!canUseAttack(move) || actionAnimating || phaseIntro || phaseTransition || enemyDefeatedFx || playerDefeatedFx || finisherActive}
						on:click={() => attack(move)}
						title={`${move.damage} ${t.damage} · ${t.speed} ${move.speed} · ${t.range} ${move.range} · ${effectLabel(move.effect)}`}
					>
						<span>{move.name}</span>
						<small>{move.damage} · {effectLabel(move.effect)}{move.kind === 'special' ? ` · ${specialUsesRemaining}` : move.kind === 'exclusive' ? ` · ${exclusiveUsesRemaining}` : ''}</small>
					</button>
				{/each}
				{#if selectedAttacks.length === 0}<span class="no-attacks-message">{t.noAttacks}</span>{/if}
				<button class="secondary attack-button heal-attack" disabled={actionAnimating || phaseIntro || phaseTransition || enemyDefeatedFx || playerDefeatedFx || finisherActive} on:click={heal}>{t.heal}</button>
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
				<div class="phase-overlay"><div class="phase-icon">{selectedPhase}</div><h2>{t.phase} {selectedPhase}</h2><p>{phases[selectedPhase - 1].name[language]}</p></div>
			{/if}
			{#if phaseTransition}
				<div class="phase-overlay mini-boss-clear">
					<div class="phase-icon">{selectedPhase + 1}</div>
					<h2>{t.phaseCompleted}</h2>
					<p>{t.advancing} {selectedPhase + 1}</p>
					<p class="boss-clear-label">{t.miniBossDefeated}</p>
					<div class="reward-notice">
						<span>{t.reward}</span>
						<strong>{phaseRewards[completedPhase - 1].name[language]}</strong>
						<p>{phaseRewards[completedPhase - 1].description[language]}</p>
					</div>
					<button class="primary continue-phase" on:click={continueToNextPhase}>{t.continuePhase}</button>
				</div>
			{/if}
			{#if playerDefeatedFx}
				<div class="defeat-overlay" role="status" aria-live="assertive">
					<h2>{t.playerDefeated}</h2>
					<p>{t.lossText}</p>
				</div>
			{/if}
		</section>
	{:else}
		<section class="result-box" class:boss-victory={resultType === 'victory'} class:player-defeat={resultType === 'loss'}>
			{#if resultType === 'victory'}
				<div class="result-burst" aria-hidden="true"></div>
				<p class="boss-clear-label">{t.bossDefeated}</p>
				<h1>{t.victory}</h1>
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
			<div class="result-actions">
				<button class="primary" on:click={returnToMap}>{t.backMap}</button>
				<a class="secondary" href="/">{t.backHome}</a>
			</div>
		</section>
	{/if}
</main>