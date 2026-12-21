# Diário de Leonida

Aplicativo pessoal em React, Vite, Leaflet e Supabase. Use Node 22.18 ou superior.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000. A demonstração grava apenas neste navegador. A conta privada usa e-mail e senha. Desative Confirm email em Authentication, Sign In / Providers, Email, no Supabase, para entrar sem confirmação por e-mail. Use Atualizar para buscar alterações de outro dispositivo. Alterações simultâneas usam uma revisão para evitar sobrescritas.

O save é informado manualmente. O capítulo é fictício. O mapa usa dados comunitários. Em Progresso é possível anexar a pasta do save. Ela fica só no navegador e o app lista apenas quantidade de arquivos e data de alteração. Não há leitura automática do conteúdo dos arquivos.

## Outro ambiente

A migração em supabase/migrations é exclusiva para um projeto vazio dedicado. O gatilho restringe a criação e troca de e-mail em todo o projeto. Adicione o endereço permitido em minúsculas a leonida.owner_email pelo SQL Editor antes do primeiro login. Em main.jsx substitua a URL e a chave publicável pelas do seu projeto. Nunca use uma chave secreta no navegador. Para publicar, nada além do endereço do site é necessário.

Execute npm test e npm run build para validar as regras e gerar dist.


## Mapa

Dados e cartografia de [Open GTA 6 Map](https://github.com/fbritoferreira/gta6/tree/c5c39b949773a9adee8bb496129a606ef9fb0255), © 2026 fbritoferreira e colaboradores, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Recorte de colecionáveis com identificadores derivados e traduções disponíveis. Execute node import-map.mjs para reconstruir a versão fixada. O mapa carrega online ao ser revelado. catalog.json contém spoilers.
