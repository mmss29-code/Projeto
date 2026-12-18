<svelte:head><title>Developers - Dark Island</title></svelte:head>

<main class="developers-page">
	<section class="developers-box">
		<h1>Developers</h1>
		<div class="names">
			{#each ['Anna Letícia Gonçalves do Nascimento', 'Maria Pamela Bruno', 'Matheus Chaves da Silva', 'Miqueias Micael de Santana Santos', 'Wanderson Cavalcante dos Santos'] as name}
				<div class="developer-name">{name}</div>
			{/each}
		</div>
		<a href="/">Voltar</a>
	</section>
</main>
