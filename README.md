# Diário de Leonida

Acompanhamento pessoal de progresso do GTA 6, **sem spoilers**: você marca a última missão concluída e o site
mostra o que fazer antes de avançar (itens que podem sumir), com nomes futuros escondidos atrás de um botão
**Revelar**.

- **React + Vite + Leaflet + Supabase**
- **Mapa, colecionáveis e atividades reais** vêm do [Open GTA 6 Map](https://github.com/fbritoferreira/gta6)
  (CC BY 4.0): ~7.700 locais em 45 categorias, com textos em pt-BR, em
  [`public/data/leonida.json`](public/data/leonida.json). Os tiles e as fotos são carregados direto do site deles.
- **93 missões reais em 5 capítulos** em [`src/data/missions.json`](src/data/missions.json), com quem joga, escolhas,
  desbloqueios e pontos sem volta; e **42 perdíveis** em [`src/data/missables.json`](src/data/missables.json), cada
  um ligado à missão em que some e, quando existe, ao ponto no mapa. Fonte: [VI Field Guide](https://vifieldguide.com/walkthrough/)
  ([perdíveis](https://vifieldguide.com/guides/missables/)), conferido em 19/12/2026 e resumido em pt-BR.
- O banco guarda só o que você marcou: última missão, itens coletados e o histórico.

## Rodando

```bash
npm install
cp .env.example .env.local   # e preencha VITE_SUPABASE_ANON_KEY
npm run dev
```

Sem `.env.local` o app abre em **modo local** (progresso só no `localStorage`), útil pra testar.

## Configurando o Supabase (uma vez)

1. **SQL Editor** → rode [`supabase/migrations/0001_progresso.sql`](supabase/migrations/0001_progresso.sql).
   Cria `story_progress`, `collected_items` e `activity_log`, todas com RLS: cada usuário só lê/escreve as
   próprias linhas.
2. **Authentication → Users → Add user**: crie o seu usuário com o seu e-mail.
3. **Authentication → Sign In / Providers**: desligue *Allow new users to sign up*. O login usa
   `shouldCreateUser: false`, então só quem já existe recebe link.
4. **Authentication → URL Configuration**: coloque a URL do site (e `http://localhost:5173` pra dev) em
   *Site URL* / *Redirect URLs*, senão o link mágico não volta pro app.
5. **Project Settings → API**: copie a *anon public key* para `VITE_SUPABASE_ANON_KEY`.

## Como funciona

| Tela | O que faz |
| --- | --- |
| **Missões** | Lista por capítulo. Concluídas aparecem com nome; a próxima e as futuras ficam ocultas até você tocar em Revelar. Mostra o aviso "Antes de começar" e, se a lista de perdíveis não foi conferida, **Não verificado** (nunca "pode seguir tranquilo"). |
| **Mapa** | Mapa real de Leonida (noite/dia). Filtros por grupo e categoria com contagem encontrados/total, pins em canvas (aguenta todos ligados). No popup, nome e dica/foto ficam atrás de **Revelar**; botão **Marcar como encontrado**. Itens que somem na próxima missão ganham contorno branco. |
| **Progresso** | Missões, **Checklist 100%** (só as categorias que contam para os 100% do jogo), barras por grupo, tabela por categoria, atividade recente e a **pasta dos saves**. |

O botão **Sem spoilers** no topo liga/desliga tudo de uma vez. O que você revelou fica lembrado neste aparelho.

### Pasta dos saves (Chrome/Edge no PC)

Em **Progresso → Conectar pasta dos saves**, você escolhe a pasta. Enquanto a aba estiver aberta, o site lê
os 5 arquivos mais recentes a cada 10 s e procura o nome de uma missão do catálogo (`saveNames`) no **nome do
arquivo** ou no **conteúdo** (UTF‑8 e UTF‑16). Se achar uma missão diferente e o save for mais novo que o último
registro, atualiza a última missão concluída (marcado como "via save") e isso sincroniza com o celular.

O arquivo nunca sai do PC. Se o jogo gravar o nome comprimido/criptografado, o painel avisa
"Nome de missão não encontrado no arquivo" e o caminho é marcar manual (ou, depois, importar por print).

## Dados do mapa

Atualize quando o Open GTA 6 Map ganhar locais novos:

```bash
npm run import:map                     # baixa de https://gta6.fbritoferreira.com
npm run import:map -- ../gta6/public   # ou de um clone local
```

O script ([`scripts/import-open-gta6.mjs`](scripts/import-open-gta6.mjs)) só lê JSON, fica com as categorias que
têm pin (tira lojas, comida, transporte…) e troca os textos pela tradução pt-BR do próprio projeto. Os ids dos
locais são os do Open GTA 6 Map, então o que você marcou continua valendo depois de reimportar.

**Créditos:** mapa e dados de [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (fbritoferreira e
colaboradores), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adaptados (recorte e textos em
pt-BR). O crédito também aparece no canto do mapa. Grand Theft Auto, a arte do mapa do jogo e as capturas de tela
são da Rockstar Games / Take-Two.

## Missões e itens perdíveis

```jsonc
// src/data/missions.json
{ "chapters": [{ "id": "cap-1", "title": "Capítulo 1", "missions": [
  { "id": "slug-da-missao", "no": 13, "title": "Nome em inglês", "who": "Jason",
    "saveNames": ["Nome em inglês", "Nome em pt-BR como aparece no save"],
    "missablesChecked": true,            // false => "Não verificado"
    "choice": true,                      // missão com escolha
    "unlocks": ["…"],                    // o que ela desbloqueia
    "notes": [{ "type": "noReturn" | "beforeStart" | "carry", "text": "…" }] }
]}]}

// src/data/missables.json
{ "entries": [
  { "id": "…", "lostAt": "slug-da-missao",   // some ao jogar essa missão
    "during": true,                          // só durante a própria missão
    "temporary": true,                       // bloqueado por um tempo, não perdido
    "category": "Revista", "title": "…", "detail": "…",
    "altCopy": true,                         // existe outra cópia no mapa
    "mapIds": ["magazine-040"] }             // pontos do Open GTA 6 Map
]}
```

- **Missões:** o aviso "Antes de começar" mostra o que resolver antes e o que pegar durante a missão. O card
  "Antes de fechar o Capítulo N" junta tudo que ainda some até o fim do capítulo atual.
- **Mapa:** pontos ligados a um perdível ganham "Pode sumir com o avanço da história" e viram indisponíveis
  depois da missão.
- Um perdível fica resolvido ao marcar "Feito" ou ao encontrar no mapa todos os pontos ligados a ele.
- **Nomes do save:** o jogo grava o nome em pt-BR. Só "Pacote do Donnie" está mapeado por enquanto; ao ver outro
  nome no save, acrescente em `saveNames` da missão.
- Segundo o guia, nada que conta para os 100% se perde: o que some são extras (cópias de revistas nas casas,
  armas únicas, trabalhos opcionais, dinheiro).

## Testes

```bash
npm test
```
