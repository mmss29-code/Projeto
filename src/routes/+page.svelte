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
	<div class="language-switcher">
		<button class:active={language === 'pt'} on:click={() => setLanguage('pt')}>Português</button>
		<button class:active={language === 'en'} on:click={() => setLanguage('en')}>English</button>
	</div>
	<section class="home-content">
		<div class="home-actions">
			<a class="game-button" href="/jogar">{language === 'pt' ? 'Jogar' : 'Play'}</a>
			<a class="game-button" href="/sobre">{language === 'pt' ? 'Sobre' : 'More'}</a>
		</div>
	</section>
</main>

<style>
	.home { min-height:100vh; display:grid; place-items:center; position:relative; overflow:hidden; background-image:url('/images/dark-island-home.jpeg'); background-size:cover; background-position:center; background-repeat:no-repeat; }
	.home-content { position:absolute; z-index:2; left:50%; bottom:18%; transform:translateX(-50%); text-align:center; }
	.language-switcher { position:fixed; top:1rem; right:1rem; z-index:10; display:flex; gap:.35rem; padding:.35rem; border:1px solid rgba(255,255,255,.5); border-radius:8px; background:rgba(7,7,22,.9); }
	.language-switcher button { border:1px solid transparent; border-radius:5px; padding:.35rem .55rem; color:white; background:transparent; cursor:pointer; }
	.language-switcher button.active { border-color:white; background:#51478c; }
	.home-actions { display:flex; justify-content:center; gap:1.2rem; }
	.game-button { box-sizing:border-box; width:170px; padding:1rem 1.5rem; border:1px solid rgba(255,255,255,.65); border-radius:6px; color:white; text-decoration:none; font-size:1.15rem; font-weight:700; background:rgba(10,7,24,.55); transition:box-shadow .25s,transform .25s; }
	.game-button:hover { box-shadow:0 0 22px 5px rgba(215,220,230,.75); transform:translateY(-2px); }
	@media (max-width:600px) { .home-content{bottom:14%;} .home-actions{gap:.75rem;} .game-button{width:145px;padding:.85rem 1rem;font-size:1.05rem;} }
</style>