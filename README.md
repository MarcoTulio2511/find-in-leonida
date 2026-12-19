# Diário de Leonida

Aplicativo pessoal em React, Vite, Leaflet e Supabase. Use Node 22.18 ou superior.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000. A demonstração grava apenas neste navegador. A conta privada usa o link por e-mail. Abra o link no computador com o servidor ativo. Use Atualizar para buscar alterações de outro dispositivo. Alterações simultâneas usam uma revisão para evitar sobrescritas.

O save é informado manualmente. O capítulo e o mapa ilustrativo são fictícios e independentes do percentual do jogo. Não há leitura automática dos arquivos.

## Outro ambiente

A migração em supabase/migrations é exclusiva para um projeto vazio dedicado. O gatilho restringe a criação e troca de e-mail em todo o projeto. Adicione o endereço permitido em minúsculas a leonida.owner_email pelo SQL Editor antes do primeiro login. Em main.jsx substitua a URL e a chave publicável pelas do seu projeto. Nunca use uma chave secreta no navegador. Para publicar, configure Site URL e os redirecionamentos autorizados no Supabase Auth.

Execute npm test e npm run build para validar as regras e gerar dist.
