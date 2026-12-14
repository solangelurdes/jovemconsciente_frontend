# Correções preparadas para testar no Linux

Estas alterações são uma primeira correção/diagnóstico com base nos ZIPs recebidos. Não substituem o teste no computador Linux.

## Alterações

1. `app/layout.tsx`: removida a importação de `Fraunces` e `Inter` por `next/font/google`. O Next.js tentava obter fontes externas durante a compilação. Em ambientes Linux com rede/DNS/certificados problemáticos, isto pode atrasar ou bloquear a compilação.
2. `app/globals.css`: definidos tipos de letra locais de sistema (`Inter` se instalado, Segoe UI/Arial e Georgia como alternativas). A aparência dos títulos pode variar ligeiramente face à fonte Fraunces.
3. `package.json`: removida a propriedade `type` que estava incorretamente dentro de `scripts`. Não foi adicionado `"type":"module"` à raiz porque `tailwind.config.js` usa CommonJS.
4. `package.json`: `npm run dev` e `npm start` passam a usar a porta 3001 explicitamente. O backend deste projeto usa a porta 3000 e o CORS já permite `http://localhost:3001`.
5. `app/(auth)/register/page.tsx`: corrigidos os caminhos `/Login` para `/login`. Linux distingue maiúsculas e minúsculas nos caminhos.
6. Dashboards admin e paciente: duas chamadas independentes à API passam a ser feitas em paralelo com `Promise.all`, reduzindo o tempo total de espera.
7. `.env.example`: exemplo de URL da API. Copiar para `.env.local` apenas se a configuração local for mesmo backend em `http://localhost:3000`.

## Como testar

1. Fazer cópia de segurança da pasta atual.
2. Extrair este ZIP para uma pasta nova; não misturar com a pasta antiga.
3. Confirmar/criar `.env.local` com `NEXT_PUBLIC_API_URL=http://localhost:3000` (ajustar se o backend usar outra porta).
4. Instalar dependências: `npm ci`.
5. Iniciar backend na porta 3000 e frontend com `npm run dev` (porta 3001).
6. Abrir `http://localhost:3001`.

Se existir um `postcss.config.js` antigo na pasta local, mas também `postcss.config.mjs`, não manter os dois. O ZIP recebido contém apenas `postcss.config.mjs`; o aviso que mencionava `.js` pode vir de uma cópia local diferente.

Não foram incluídos `.env`, `node_modules`, `.next` nem `.git`.
