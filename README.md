# Rent & Share — interface web

Este pacote cria a primeira interface web responsiva do Rent & Share e conecta ao projeto Supabase existente. Ele **não recria nem apaga** tabelas do banco.

## O que já está implementado
- Página pública institucional.
- Marketplace com busca e filtros para aluguel/intercâmbio.
- Cadastro e login por e-mail e senha via Supabase Auth.
- Painel do membro, perfil e criação de anúncio.
- Estrutura visual para comunidade e navegação.
- Layout adaptável para celular e desktop.

## 1. Configurar a conexão
1. Descompacte o projeto.
2. Renomeie `.env.example` para `.env`.
3. Preencha:
   - `VITE_SUPABASE_URL=https://zefkspyjhpdcsqtyobck.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY=` sua chave `sb_publishable_...` do Supabase (Project Settings → API Keys).
4. Nunca coloque `service_role` ou secret key no frontend.

## 2. Rodar localmente
Instale Node.js 20 ou superior. Na pasta do projeto, execute:

```bash
npm install
npm run dev
```

Abra o endereço local indicado pelo Vite.

## 3. Publicar na internet
Você pode publicar no Vercel ou Netlify conectando um repositório GitHub:
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`

Depois de publicar, adicione o domínio em Supabase → Authentication → URL Configuration (Site URL e Redirect URLs).

## 4. Importante antes de produção
- O projeto Supabase existente tem tabelas com RLS ativado. As permissões atuais podem bloquear algumas operações do frontend. Teste com contas de usuário reais e revise as políticas RLS antes de liberar.
- O painel de publicação cria registros em `resorts`, `ownerships`, `weeks` e `listings`. As políticas precisam permitir a operação ao usuário autenticado, respeitando a propriedade dos registros.
- Pagamentos, repasses, contratos, assinatura eletrônica e verificação documental não estão implementados. Não anuncie transações como concluídas sem integrar e testar esses fluxos.
- Os anúncios só aparecem no marketplace se estiverem com `status = 'active'` e as permissões de leitura permitirem.
- A interface usa imagens demonstrativas externas quando um anúncio não possui imagem. Substitua por imagens licenciadas ou carregadas no Supabase Storage.

## Dados da conexão
Project ref: `zefkspyjhpdcsqtyobck`
Supabase URL: `https://zefkspyjhpdcsqtyobck.supabase.co`
