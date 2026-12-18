// Dicionários de textos usados pela interface nas versões portuguesa e inglesa.
export const translations = {
	pt: {
		pageTitle: 'Ilha Sombria - Jogo',
		storyTitle: 'Sua história começa aqui',
		story1:
			'Após uma forte tempestade, você desperta na praia de uma ilha, durante a noite, próximo aos destroços de um naufrágio. Desorientado, percebe que está sozinho e não consegue encontrar nenhum sinal da tripulação. Ao observar o ambiente, percebe que está em uma ilha cercada por uma vegetação densa. Ao som de animais noturnos, os movimentos entre as árvores e ruídos vindos da floresta criam uma sensação constante de perigo.',
		story2:
			'Enquanto explora a praia, você encontra marcas de pegadas que seguem em direção à floresta e alguns vestígios de uma embarcação. Ao entrar na floresta, você descobre que a ilha está sob o controle de quatro mestres, cada um dominando um território e protegendo um artefato essencial para colocar a embarcação em funcionamento.',
		mission: 'Sua missão é:',
		missionItems: [
			'Explorar a ilha',
			'Enfrentar os quatro mestres e sobreviver aos perigos',
			'Recuperar os quatro artefatos necessários para utilizar o barco',
			'Chegar à embarcação e fugir da ilha'
		],
		back: 'Voltar',
		next: 'Avançar',
		mapTitle: 'Mapa da Ilha Sombria',
		mapImageAlt: 'Ilha Sombria sob o céu noturno',
		selectedPhase: 'Fase selecionada',
		phaseLocked: 'Fase bloqueada',
		phaseUnlocked: 'Fase disponível',
		phaseRequirementTitle: 'Requisitos para desbloquear',
		phaseRequirement: (phase: number) => `Concluir a Fase ${phase}`,
		phaseCompletedStatus: 'Concluída',
		phasePendingStatus: 'Pendente',
		phaseLockExplanation: 'Conclua os requisitos acima para liberar esta fase.',
		phaseAvailableFromStart: 'Disponível desde o início da jornada.',
		phaseFiveRelicsRequirement: 'Recuperar as quatro relíquias',
		phaseFiveAltarRequirement: 'Encaixar as relíquias e ativar o altar',
		phaseUnlockedNotice: (phase: number, name: string) =>
			`Nova fase desbloqueada! Fase ${phase} disponível: ${name}.`,
		difficulty: 'Dificuldade',
		start: 'Iniciar a jornada',
		home: 'Home',
		phase: 'Fase',
		phaseCompleted: 'Fase concluída!',
		advancing: 'Avançando para a fase',
		continuePhase: 'Continuar para a próxima fase',
		you: 'Você',
		attack: 'Atacar',
		quickAttack: 'Rápido',
		strongAttack: 'Forte',
		specialAttack: 'Especial',
		specialEnergy: 'Energia especial',
		specialUses: 'Usos',
		exclusiveUses: 'Usos exclusivos',
		common: 'Comum',
		special: 'Especial',
		exclusive: 'Exclusivo',
		damage: 'Dano',
		speed: 'Velocidade',
		range: 'Alcance',
		criticalHit: 'ACERTO CRÍTICO!',
		enemyCritical: 'CRÍTICO DO INIMIGO!',
		comboHit: 'COMBO!',
		finisherLabel: 'FINALIZAÇÃO',
		winner: 'Vencedor',
		physical: 'Físico',
		fire: 'Fogo',
		electricity: 'Eletricidade',
		ice: 'Gelo',
		energy: 'Energia',
		magic: 'Magia',
		slash: 'Corte',
		thrust: 'Estocada',
		burst: 'Explosão',
		spin: 'Giro',
		beam: 'Rajada',
		slashSound: 'Lâmina',
		impactSound: 'Impacto',
		criticalSound: 'Crítico',
		heal: 'Curar',
		backMap: 'Voltar ao mapa',
		victory: 'Vitória',
		score: 'Pontuação',
		difficultyNames: ['Muito fácil', 'Fácil', 'Normal', 'Difícil', 'Muito difícil', 'Extremo'],
		pointsEarned: (points: number) => `+${points} pontos!`,
		healingCollected: (count: number) => `Cura coletada! Quantidade disponível: ${count}.`,
		difficultyIncreased: (level: number, name: string) =>
			`Dificuldade aumentada: Nível ${level} - ${name}.`,
		victoryText: 'Parabéns! Você venceu os inimigos, reuniu os quatro artefatos e fugiu da ilha.',
		loss: 'Derrota',
		lossText: 'Você perdeu! Mais sorte da próxima vez. O que quer fazer agora?',
		backHome: 'Voltar para a home',
		chooseAction: 'Escolha sua ação.',
		enemy: 'Inimigo',
		miniBoss: 'Mini-chefe',
		boss: 'Chefe final',
		encounter: 'Confronto',
		miniBossDefeated: 'Mini-chefe derrotado!',
		bossDefeated: 'Chefe final derrotado!',
		playerDefeated: 'Você foi derrotado!',
		reward: 'Recompensa',
		currentScore: 'Pontuação atual',
		currentDifficulty: 'Dificuldade atual',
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
		shopHealingCount: (purchased: number, available: number, max: number) =>
			`Compradas na loja: ${purchased} · No inventário: ${available}/${max}`,
		shopUpgradeCount: (purchased: number, max: number) => `Níveis comprados: ${purchased}/${max}`,
		level: 'Nível',
		shopCategories: { healing: 'Cura', damage: 'Dano', health: 'Vida', defense: 'Defesa' },
		relicsTitle: 'As quatro relíquias',
		relicsIntro: 'As relíquias recuperadas despertam o antigo altar.',
		relicsInstruction: 'Selecione uma relíquia e encaixe-a no espaço correspondente.',
		relicPlaced: 'Relíquia encaixada',
		socketEmpty: 'Encaixe vazio',
		relicSlotLabels: [
			'Bacia das marés',
			'Santuário das raízes',
			'Câmara abissal',
			'Altar do coração'
		],
		wrongRelicSocket: 'Esta relíquia pertence a outro encaixe.',
		relicActivation: 'As quatro relíquias foram reunidas!',
		relicsContinue: 'Levar as relíquias ao barco',
		boatTitle: 'Fase 5 — Embarcação de fuga',
		boatIntro: 'A cabine guarda o mecanismo que pode tirar você da ilha.',
		boatInstruction: 'Selecione cada relíquia e coloque-a no compartimento indicado.',
		boatSlotLabels: [
			'Bateria principal',
			'Módulo de navegação',
			'Ignição',
			'Controle de propulsão'
		],
		boatWrongSlot: 'Esse item não corresponde a este compartimento.',
		boatActivation: 'O mecanismo desperta. O barco está pronto!',
		escapeInProgress: 'O barco parte rumo ao horizonte...',
		escapeTitle: 'Você conseguiu fugir da ilha!',
		language: 'Idioma',
		portuguese: 'Português',
		english: 'English'
	},
	en: {
		pageTitle: 'Dark Island - Game',
		storyTitle: 'Your story begins here',
		story1:
			'After a powerful storm, you wake up on an island beach at night, near the wreckage of a shipwreck. Disoriented, you realize you are alone and cannot find any sign of the crew. Looking around, you see an island surrounded by dense vegetation. To the sound of nocturnal animals, movements among the trees and noises from the forest create a constant feeling of danger.',
		story2:
			'While exploring the beach, you find footprints leading toward the forest and remains of a vessel. Entering the forest, you discover that the island is controlled by four masters, each ruling a territory and guarding an artifact needed to get the boat working.',
		mission: 'Your mission:',
		missionItems: [
			'Explore the island',
			'Face the four masters and survive the dangers',
			'Recover the four artifacts needed to operate the boat',
			'Reach the vessel and escape the island'
		],
		back: 'Back',
		next: 'Continue',
		mapTitle: 'Map of the Dark Island',
		mapImageAlt: 'Dark Island beneath the night sky',
		selectedPhase: 'Selected phase',
		phaseLocked: 'Phase locked',
		phaseUnlocked: 'Phase available',
		phaseRequirementTitle: 'Unlock requirements',
		phaseRequirement: (phase: number) => `Complete Phase ${phase}`,
		phaseCompletedStatus: 'Completed',
		phasePendingStatus: 'Pending',
		phaseLockExplanation: 'Complete the requirements above to unlock this phase.',
		phaseAvailableFromStart: 'Available from the start of the journey.',
		phaseFiveRelicsRequirement: 'Recover all four relics',
		phaseFiveAltarRequirement: 'Place the relics and activate the altar',
		phaseUnlockedNotice: (phase: number, name: string) =>
			`New phase unlocked! Phase ${phase} is available: ${name}.`,
		difficulty: 'Difficulty',
		start: 'Start the journey',
		home: 'Home',
		phase: 'Phase',
		phaseCompleted: 'Phase completed!',
		advancing: 'Advancing to phase',
		continuePhase: 'Continue to the next phase',
		you: 'You',
		attack: 'Attack',
		quickAttack: 'Quick',
		strongAttack: 'Heavy',
		specialAttack: 'Special',
		specialEnergy: 'Special energy',
		specialUses: 'Uses',
		exclusiveUses: 'Exclusive uses',
		common: 'Common',
		special: 'Special',
		exclusive: 'Exclusive',
		damage: 'Damage',
		speed: 'Speed',
		range: 'Range',
		criticalHit: 'CRITICAL HIT!',
		enemyCritical: 'ENEMY CRITICAL!',
		comboHit: 'COMBO!',
		finisherLabel: 'FINISHER',
		winner: 'Winner',
		physical: 'Physical',
		fire: 'Fire',
		electricity: 'Electricity',
		ice: 'Ice',
		energy: 'Energy',
		magic: 'Magic',
		slash: 'Slash',
		thrust: 'Thrust',
		burst: 'Burst',
		spin: 'Spin',
		beam: 'Blast',
		slashSound: 'Blade',
		impactSound: 'Impact',
		criticalSound: 'Critical',
		heal: 'Heal',
		backMap: 'Back to map',
		victory: 'Victory',
		score: 'Score',
		difficultyNames: ['Very easy', 'Easy', 'Normal', 'Hard', 'Very hard', 'Extreme'],
		pointsEarned: (points: number) => `+${points} points!`,
		healingCollected: (count: number) => `Healing item collected! Available: ${count}.`,
		difficultyIncreased: (level: number, name: string) =>
			`Difficulty increased: Level ${level} - ${name}.`,
		victoryText:
			'Congratulations! You defeated the enemies, recovered all four artifacts, and escaped the island.',
		loss: 'Defeat',
		lossText: 'You lost! Better luck next time. What would you like to do now?',
		backHome: 'Back to home',
		chooseAction: 'Choose your action.',
		enemy: 'Enemy',
		miniBoss: 'Mini-boss',
		boss: 'Final boss',
		encounter: 'Encounter',
		miniBossDefeated: 'Mini-boss defeated!',
		bossDefeated: 'Final boss defeated!',
		playerDefeated: 'You were defeated!',
		reward: 'Reward',
		currentScore: 'Current score',
		currentDifficulty: 'Current difficulty',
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
		shopHealingCount: (purchased: number, available: number, max: number) =>
			`Bought: ${purchased} · In inventory: ${available}/${max}`,
		shopUpgradeCount: (purchased: number, max: number) => `Upgrades bought: ${purchased}/${max}`,
		level: 'Level',
		shopCategories: {
			healing: 'Healing',
			damage: 'Damage',
			health: 'Health',
			defense: 'Defense'
		},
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
		language: 'Language',
		portuguese: 'Portuguese',
		english: 'English'
	}
};

// Estrutura visual e encontros de cada fase.
export const phases = [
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

export const phaseRewards = [
	{
		name: { pt: 'Bateria principal', en: 'Main battery' },
		description: {
			pt: 'Objeto do barco conquistado na Fase 1.',
			en: 'Boat component conquered in Phase 1.'
		}
	},
	{
		name: { pt: 'Módulo de navegação', en: 'Navigation module' },
		description: {
			pt: 'Objeto do barco conquistado na Fase 2.',
			en: 'Boat component conquered in Phase 2.'
		}
	},
	{
		name: { pt: 'Ignição', en: 'Ignition' },
		description: {
			pt: 'Objeto do barco conquistado na Fase 3.',
			en: 'Boat component conquered in Phase 3.'
		}
	},
	{
		name: { pt: 'Controle de propulsão do barco', en: 'Boat propulsion control' },
		description: {
			pt: 'Objeto do barco conquistado na Fase 4.',
			en: 'Boat component conquered in Phase 4.'
		}
	}
];

// Substitui os marcadores do modelo HTML e escapa valores antes de inserir o fragmento.
export function renderStoryTemplate(
	template: string,
	story: {
		storyTitle: string;
		story1: string;
		story2: string;
		mission: string;
		missionItems: string[];
	}
) {
	const escapeHtml = (value: string) =>
		value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

	return template
		.replaceAll('{{storyTitle}}', escapeHtml(story.storyTitle))
		.replaceAll('{{story1}}', escapeHtml(story.story1))
		.replaceAll('{{story2}}', escapeHtml(story.story2))
		.replaceAll('{{mission}}', escapeHtml(story.mission))
		.replaceAll(
			'{{missionItems}}',
			story.missionItems.map((item) => `• ${escapeHtml(item)}<br />`).join('')
		);
}
