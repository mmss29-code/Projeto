<script lang="ts">
	import { onMount } from 'svelte';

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
	<div class="language-switcher" role="group" aria-label={language === 'pt' ? 'Selecionar idioma' : 'Choose language'}>
		<button class:active={language === 'pt'} aria-pressed={language === 'pt'} on:click={() => setLanguage('pt')}>Português</button>
		<button class:active={language === 'en'} aria-pressed={language === 'en'} on:click={() => setLanguage('en')}>English</button>
	</div>
	<section class="home-content">
		<div class="home-actions">
			<a class="game-button" href="/jogar">{language === 'pt' ? 'Jogar' : 'Play'}</a>
			<a class="game-button" href="/sobre">{language === 'pt' ? 'Sobre' : 'More'}</a>
		</div>
	</section>
</main>

<style>
	.home { min-height:100vh; display:grid; place-items:center; position:relative; overflow:hidden; background-image:url('/images/home.jpeg'); background-size:cover; background-position:center; background-repeat:no-repeat; }
	.home-content { position:absolute; z-index:2; left:50%; bottom:clamp(2rem,12vh,7rem); width:min(440px,calc(100% - 2rem)); transform:translateX(-50%); text-align:center; }
	.home-actions { display:grid; grid-template-columns:1fr; justify-items:center; gap:1rem; }
	.game-button { width:min(220px,100%); }
	.game-button { box-sizing:border-box; display:grid; place-items:center; min-height:58px; padding:.9rem 1.2rem; border:1px solid rgba(255,255,255,.72); border-radius:6px; color:white; text-decoration:none; font-size:1.1rem; font-weight:700; background:transparent; box-shadow:0 4px 18px rgba(0,0,0,.35); transition:box-shadow .25s,transform .25s,background .25s; }
	.game-button:first-child { background:transparent; }
	.game-button:hover { box-shadow:0 0 22px 5px rgba(215,220,230,.75); transform:translateY(-2px); }
	@media (max-width:600px) { .home-content{bottom:clamp(1.5rem,9vh,4rem);} .home-actions{gap:.75rem;} .game-button{min-height:52px;padding:.8rem .65rem;font-size:1rem;} }
</style>