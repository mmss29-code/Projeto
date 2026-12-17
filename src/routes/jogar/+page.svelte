<script lang="ts">
	import '../../styles/jogar.css';
	import { onMount } from 'svelte';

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
	let battleMessageParam = 0;

	onMount(() => {
		const savedLanguage = localStorage.getItem('dark-island-language');
		if (savedLanguage === 'pt' || savedLanguage === 'en') language = savedLanguage;
	});

	function setLanguage(nextLanguage: 'pt' | 'en') {
		language = nextLanguage;
		localStorage.setItem('dark-island-language', nextLanguage);
	}

	const translations = {
		pt: {
			storyTitle: 'Sua história começa aqui',
			story1: 'Após uma forte tempestade, você desperta na praia de uma ilha, durante a noite, próximo aos destroços de um naufrágio. Desorientado, percebe que está sozinho e não consegue encontrar nenhum sinal da tripulação. Ao observar o ambiente, percebe que está em uma ilha cercada por uma vegetação densa. Ao som de animais noturnos, os movimentos entre as árvores e ruídos vindos da floresta criam uma sensação constante de perigo.',
			story2: 'Enquanto explora a praia, você encontra marcas de pegadas que seguem em direção à floresta e alguns vestígios de uma embarcação. Ao entrar na floresta, você descobre que ela está sob o controle de cinco mestres que dominam diferentes territórios. Cada mestre possui um objeto essencial para colocar a embarcação em funcionamento.',
			mission: 'Sua missão é:',
			missionItems: ['Explorar a ilha', 'Enfrentar os cinco mestres e sobreviver aos perigos', 'Recuperar os cinco objetos necessários para utilizar o barco', 'Chegar à embarcação e fugir da ilha'],
			next: 'Avançar', mapTitle: 'Mapa da Ilha Sombria', selectedPhase: 'Fase selecionada',
			difficulty: 'Dificuldade', start: 'Iniciar a jornada', home: 'Home', phase: 'Fase',
			phaseCompleted: 'Fase concluída!', advancing: 'Avançando para a fase', you: 'Você',
			attack: 'Atacar', heal: 'Curar', backMap: 'Voltar ao mapa', victory: 'Vitória',
			victoryText: 'Parabéns! Você venceu os inimigos, conseguiu os ítens e fugiu da ilha',
			loss: 'Derrota', lossText: 'Você perdeu! Mais sorte da próxima vez. O que quer fazer agora?',
			backHome: 'Voltar para a home', chooseAction: 'Escolha sua ação.',
			language: 'Idioma', portuguese: 'Português', english: 'English'
		},
		en: {
			storyTitle: 'Your story begins here',
			story1: 'After a powerful storm, you wake up on an island beach at night, near the wreckage of a shipwreck. Disoriented, you realize you are alone and cannot find any sign of the crew. Looking around, you see an island surrounded by dense vegetation. To the sound of nocturnal animals, movements among the trees and noises from the forest create a constant feeling of danger.',
			story2: 'While exploring the beach, you find footprints leading toward the forest and remains of a vessel. Entering the forest, you discover that it is controlled by five masters who dominate different territories. Each master possesses an essential object needed to get the boat working.',
			mission: 'Your mission:',
			missionItems: ['Explore the island', 'Face the five masters and survive the dangers', 'Recover the five objects needed to operate the boat', 'Reach the vessel and escape the island'],
			next: 'Continue', mapTitle: 'Map of the Dark Island', selectedPhase: 'Selected phase',
			difficulty: 'Difficulty', start: 'Start the journey', home: 'Home', phase: 'Phase',
			phaseCompleted: 'Phase completed!', advancing: 'Advancing to phase', you: 'You',
			attack: 'Attack', heal: 'Heal', backMap: 'Back to map', victory: 'Victory',
			victoryText: 'Congratulations! You defeated the enemies, obtained the items, and escaped the island',
			loss: 'Defeat', lossText: 'You lost! Better luck next time. What would you like to do now?',
			backHome: 'Back to home', chooseAction: 'Choose your action.',
			language: 'Language', portuguese: 'Portuguese', english: 'English'
		}
	};

	const phases = [
		{
			name: { pt: 'Costa Esquecida', en: 'Forgotten Coast' },
			difficulty: { pt: 'Fácil', en: 'Easy' },
			enemies: {
				pt: ['Rato das Sombras', 'Caranguejo Noturno', 'Morcego da Praia', 'Guarda Naufrágio'],
				en: ['Shadow Rat', 'Night Crab', 'Beach Bat', 'Shipwreck Guard']
			}
		},
		{
			name: { pt: 'Floresta Sussurrante', en: 'Whispering Forest' },
			difficulty: { pt: 'Média', en: 'Medium' },
			enemies: { pt: ['Lobo da Névoa', 'Aranha', 'Espírito Verde', 'Mestre das Raízes'], en: ['Mist Wolf', 'Spider', 'Green Spirit', 'Root Master'] }
		},
		{
			name: { pt: 'Caverna Azul', en: 'Blue Cave' },
			difficulty: { pt: 'Média', en: 'Medium' },
			enemies: { pt: ['Peixe Predador', 'Minerador Perdido', 'Golem de Cristal', 'Mestre da Água'], en: ['Predatory Fish', 'Lost Miner', 'Crystal Golem', 'Water Master'] }
		},
		{
			name: { pt: 'Templo Sombrio', en: 'Dark Temple' },
			difficulty: { pt: 'Difícil', en: 'Hard' },
			enemies: { pt: ['Sentinela', 'Cavaleiro Negro', 'Quimera', 'Mestre das Sombras'], en: ['Sentinel', 'Black Knight', 'Chimera', 'Shadow Master'] }
		}
	];

	$: t = translations[language];
	$: battleMessage = battleMessageKey === 'choose'
		? t.chooseAction
		: battleMessageKey === 'victory'
			? (language === 'pt' ? `Vitória! Próximo inimigo: ${phases[selectedPhase - 1].enemies.pt[enemyIndex]}.` : `Victory! Next enemy: ${phases[selectedPhase - 1].enemies.en[enemyIndex]}.`)
			: battleMessageKey === 'damaged'
				? (language === 'pt' ? `Você causou dano. O inimigo respondeu com ${battleMessageParam} pontos.` : `You dealt damage. The enemy responded with ${battleMessageParam} points.`)
				: battleMessageKey === 'healed'
					? (language === 'pt' ? `Você recuperou ${battleMessageParam} pontos de vida.` : `You recovered ${battleMessageParam} health points.`)
					: (language === 'pt' ? 'Sua vida já está cheia.' : 'Your health is already full.');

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

	function enemyMaxHp(phase: number) {
		return 55 + phase * 12 + enemyIndex * 5;
	}

	function setupBattle(phase: number) {
		selectedPhase = phase;
		enemyIndex = 0;
		playerHp = 100;
		enemyHp = enemyMaxHp(phase);
		battleMessageKey = 'choose';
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

	function attack() {
		if (phaseIntro || phaseTransition) return;
		const phase = selectedPhase;
		const damage = 16 + Math.floor(Math.random() * 13);
		enemyHp -= damage;
		if (enemyHp <= 0) {
			if (enemyIndex === 3) {
				completePhase();
				return;
			}
			enemyIndex += 1;
			enemyHp = enemyMaxHp(phase);
			playerHp = Math.min(100, playerHp + 8);
			battleMessageKey = 'victory';
			return;
		}
		enemyAttack();
	}

	function enemyAttack(preserveMessage = false) {
		const damage = 7 + selectedPhase * 3 + Math.floor(Math.random() * 8);
		playerHp -= damage;
		if (!preserveMessage) {
			battleMessageParam = damage;
			battleMessageKey = 'damaged';
		}
		if (playerHp <= 0) {
			playerHp = 0;
			resultType = 'loss';
			screen = 'result';
		}
	}

	function heal() {
		if (phaseIntro || phaseTransition) return;
		const healed = Math.min(22, 100 - playerHp);
		playerHp += healed;
		battleMessageParam = healed;
		battleMessageKey = healed ? 'healed' : 'full';
		enemyAttack(true);
	}

	function completePhase() {
		completedPhase = selectedPhase;
		if (selectedPhase === 4) {
			resultType = 'victory';
			screen = 'result';
			return;
		}
		unlockedPhase = Math.max(unlockedPhase, selectedPhase + 1);
		phaseTransition = true;
		setTimeout(() => {
			phaseTransition = false;
			selectedPhase += 1;
			setupBattle(selectedPhase);
			phaseIntro = true;
			setTimeout(() => (phaseIntro = false), 1700);
		}, 2200);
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

<main class="game-page" class:map-screen={screen === 'map'}>
	<div class="language-switcher" aria-label={t.language}>
		<span>{t.language}</span>
		<button class:active={language === 'pt'} on:click={() => setLanguage('pt')}>{t.portuguese}</button>
		<button class:active={language === 'en'} on:click={() => setLanguage('en')}>{t.english}</button>
	</div>
	{#if screen === 'story'}
		<section class="story-box">
			<h1>{t.storyTitle}</h1>
			<div class="story-text">
				<p>{t.story1}</p>
				<p>{t.story2}</p>
				<p><strong>{t.mission}</strong><br />{#each t.missionItems as item}• {item}<br />{/each}</p>
			</div>
			<button class="primary" on:click={() => screen = 'map'}>{t.next}</button>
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
				<p class="eyebrow">{t.selectedPhase}</p>
				<h2>{selectedPhase}. {phases[selectedPhase - 1].name[language]}</h2>
				<p>{t.difficulty}: <strong>{phases[selectedPhase - 1].difficulty[language]}</strong></p>
				<button class="primary" disabled={selectedPhase > unlockedPhase} on:click={startJourney}>{t.start}</button>
				<a class="home-link" href="/">{t.home}</a>
			</aside>
		</section>
	{:else if screen === 'battle'}
		<section class="battle">
			<header>
				<div><span>{t.phase} {selectedPhase}</span><strong>{phases[selectedPhase - 1].name[language]}</strong></div>
				<div class="difficulty">{phases[selectedPhase - 1].difficulty[language]}</div>
			</header>
			<div class="fighters">
				<div class="fighter">
					<div class="avatar player-avatar">?</div>
					<h2>{t.you}</h2>
					<div class="bar"><span style={`width:${playerHp}%`}></span></div>
					<p>{playerHp}/100 HP</p>
				</div>
				<div class="versus">VS</div>
				<div class="fighter">
					<div class="avatar enemy-avatar">{enemyIndex + 1}</div>
					<h2>{phases[selectedPhase - 1].enemies[language][enemyIndex]}</h2>
					<div class="bar enemy-bar"><span style={`width:${Math.max(0, enemyHp / enemyMaxHp(selectedPhase) * 100)}%`}></span></div>
					<p>{Math.max(0, enemyHp)} HP</p>
				</div>
			</div>
			<p class="battle-message">{battleMessage}</p>
			<div class="battle-actions">
				<button class="primary" on:click={attack}>{t.attack}</button>
				<button class="secondary" on:click={heal}>{t.heal}</button>
				<button class="secondary" on:click={() => screen = 'map'}>{t.backMap}</button>
			</div>

			{#if phaseIntro}
				<div class="phase-overlay"><div class="phase-icon">{selectedPhase}</div><h2>{t.phase} {selectedPhase}</h2><p>{phases[selectedPhase - 1].name[language]}</p></div>
			{/if}
			{#if phaseTransition}
				<div class="phase-overlay"><div class="phase-icon">{selectedPhase + 1}</div><h2>{t.phaseCompleted}</h2><p>{t.advancing} {selectedPhase + 1}</p></div>
			{/if}
		</section>
	{:else}
		<section class="result-box">
			{#if resultType === 'victory'}
				<h1>{t.victory}</h1>
				<p>{t.victoryText}</p>
			{:else}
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