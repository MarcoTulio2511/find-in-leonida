# Diário de Leonida

Acompanhamento pessoal de progresso do GTA 6, **sem spoilers**: você marca a última missão concluída e o site
mostra o que fazer antes de avançar (itens que podem sumir), com nomes futuros escondidos atrás de um botão
**Revelar**.

- **React + Vite + Leaflet + Supabase**
- **Mapa, colecionáveis e atividades reais** vêm do [Open GTA 6 Map](https://github.com/fbritoferreira/gta6)
  (CC BY 4.0): ~7.700 locais em 45 categorias, com textos em pt-BR, em
  [`public/data/leonida.json`](public/data/leonida.json). Os tiles e as fotos são carregados direto do site deles.
- As **missões ainda são fictícias** (Missão A…) em [`src/data/missions.json`](src/data/missions.json).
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
  { "id": "m-a", "title": "…", "detail": "…",
    "saveNames": ["nome exato que aparece no save"],
    "missablesChecked": true }   // false => "Não verificado"
]}]}

// src/data/missables.json — liga locais do mapa às missões
{ "items": {
  "<id do local>": { "disappearsAfter": "m-b" },   // some quando essa missão é concluída
  "<id do local>": { "availableAfter": "m-c" }     // só aparece depois dessa missão
}}
```

O Open GTA 6 Map não diz o que é perdível nem em que missão algo libera, então por enquanto `missables.json` está
vazio e toda missão mostra **Não verificado**.

## Testes

```bash
npm test
```
