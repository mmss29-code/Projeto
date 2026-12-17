<svelte:head><title>Developers - Dark Island</title></svelte:head>

<main class="developers-page">
	<section class="developers-box">
		<h1>Developers</h1>
		<div class="names">
			{#each [
				'Anna Letícia Gonçalves do Nascimento',
				'Maria Pamela Bruno',
				'Matheus Chaves da Silva',
				'Miqueias Micael de Santana Santos',
				'Wanderson Cavalcante dos Santos'
			] as name}
				<div class="developer-name">{name}</div>
			{/each}
		</div>
		<a href="/">Voltar</a>
	</section>
</main>

<style>
	.developers-page { min-height:100vh; display:grid; place-items:center; padding:2rem; background:url('/images/dark-island-background.jpeg') center/cover no-repeat fixed; }
	.developers-box { width:min(720px,92vw); border:2px solid rgba(255,255,255,.9); border-radius:10px; background:rgba(8,7,22,.72); padding:2.2rem; text-align:center; box-shadow:0 0 35px rgba(95,77,170,.25); }
	h1 { color:white; margin:0 0 1.8rem; font-size:2.5rem; }
	.names { display:grid; gap:.75rem; }
	.developer-name { color:white; border:1px solid rgba(255,255,255,.55); padding:.85rem 1rem; background:rgba(255,255,255,.035); }
	a { display:inline-block; color:white; margin-top:1.8rem; text-decoration:none; border:1px solid white; padding:.55rem 1.3rem; }
</style>