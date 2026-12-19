# Diário de Leonida

Acompanhamento pessoal de progresso do GTA 6, **sem spoilers**: você marca a última missão concluída e o site
mostra o que fazer antes de avançar (itens que podem sumir), com nomes futuros escondidos atrás de um botão
**Revelar**.

- **React + Vite + Leaflet + Supabase**
- Catálogo (missões, colecionáveis, mapa) é estático em [`src/data/catalog.json`](src/data/catalog.json).
  Por enquanto são **dados fictícios** (Missão A, Item 1…).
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
| **Mapa** | Fundo neutro (grade) até ligarmos o mapa real. Filtros, pins de missões só até a próxima, itens que somem na próxima missão com contorno branco, botão de marcar como coletado. |
| **Progresso** | Barras de missões/colecionáveis/atividades, atividade recente e a **pasta dos saves**. |

O botão **Sem spoilers** no topo liga/desliga tudo de uma vez. O que você revelou fica lembrado neste aparelho.

### Pasta dos saves (Chrome/Edge no PC)

Em **Progresso → Conectar pasta dos saves**, você escolhe a pasta. Enquanto a aba estiver aberta, o site lê
os 5 arquivos mais recentes a cada 10 s e procura o nome de uma missão do catálogo (`saveNames`) no **nome do
arquivo** ou no **conteúdo** (UTF‑8 e UTF‑16). Se achar uma missão diferente e o save for mais novo que o último
registro, atualiza a última missão concluída (marcado como "via save") e isso sincroniza com o celular.

O arquivo nunca sai do PC. Se o jogo gravar o nome comprimido/criptografado, o painel avisa
"Nome de missão não encontrado no arquivo" e o caminho é marcar manual (ou, depois, importar por print).

## Formato do catálogo

```jsonc
{
  "chapters": [{ "id": "cap-1", "title": "Capítulo 1", "missions": [
    { "id": "m-a", "title": "…", "detail": "…",
      "saveNames": ["nome exato que aparece no save"],
      "missablesChecked": true,   // false => "Não verificado"
      "x": 230, "y": 260 }        // posição no mapa (opcional)
  ]}],
  "items": [
    { "id": "i-03", "category": "colecionavel", "title": "…", "detail": "…", "x": 390, "y": 560,
      "disappearsAfter": "m-b",   // some quando essa missão é concluída
      "availableAfter": "m-c" }   // só aparece depois dessa missão
  ]
}
```

## Testes

```bash
npm test
```
