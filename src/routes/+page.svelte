<script lang="ts">
	// Estado da página inicial e persistência da preferência de idioma.
	import { onMount } from 'svelte';
	import './styles.css';

	let language: 'pt' | 'en' = 'pt';

	onMount(() => {
		const savedLanguage = localStorage.getItem('dark-island-language');
		if (savedLanguage === 'pt' || savedLanguage === 'en') language = savedLanguage;
	});

	function setLanguage(nextLanguage: 'pt' | 'en') {
		language = nextLanguage;
		localStorage.setItem('dark-island-language', nextLanguage);
	}
</script>

<svelte:head>
	<title>{language === 'pt' ? 'Ilha Sombria' : 'Dark Island'}</title>
</svelte:head>

<main class="home">
	<!-- Seletor de idioma e ações principais de navegação. -->
	<div
		class="language-switcher"
		role="group"
		aria-label={language === 'pt' ? 'Selecionar idioma' : 'Choose language'}
	>
		<button
			class:active={language === 'pt'}
			aria-pressed={language === 'pt'}
			on:click={() => setLanguage('pt')}>Português</button
		>
		<button
			class:active={language === 'en'}
			aria-pressed={language === 'en'}
			on:click={() => setLanguage('en')}>English</button
		>
	</div>
	<section class="home-content">
		<div class="home-actions">
			<a class="game-button" href="/jogar">{language === 'pt' ? 'Jogar' : 'Play'}</a>
			<a class="game-button" href="/sobre">{language === 'pt' ? 'Sobre' : 'More'}</a>
		</div>
	</section>
</main>
