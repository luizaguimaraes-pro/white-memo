# Memo — Centro de Memória white label

Plataforma de centro de memória para instituições: catalogação de acervo multimídia,
navegação pública por grupos e coleções, upload de mídia e busca tolerante a acento
e erro de digitação.

Uma instalação atende **um cliente**, com banco próprio. Trocar de cliente é trocar
um arquivo de configuração — não é fork, não é branch, não é reescrever CSS.

---

## A regra que sustenta o produto

> Nada específico de um cliente pode viver em `src/`.

Tudo que identifica a instituição vive em um destes três lugares:

| Onde | O quê |
|---|---|
| `config/clients/<cliente>.ts` | Marca, tipografia, navegação, seções da home, persona da IA, contato |
| Banco de dados | Taxonomia (grupos, coleções), acervo, pessoas, eventos, usuários |
| Tema compilado | Cores derivadas, forma, ritmo, escala tipográfica |

Consequência prática: não existe rota `/assembleias` nem `/personalidades` no código.
Existe `/g/[slug]`, e "Assembleias Gerais" é uma linha na tabela `Group`. É isso que
impede a taxonomia de um cliente de vazar para os seguintes.

O repositório não contém nenhuma instituição real. Os dois clientes registrados são
fictícios e existem só para demonstração — nomes usam "Exemplo" e domínios reservados.

---

## Como rodar

```bash
npm install
```

Configure o banco em `.env` (copie de `.env.example`):

```bash
DATABASE_URL="postgresql://usuario@localhost:5432/memoria?schema=public"
MEMORIA_CLIENT="fundacao-demo"
AUTH_SECRET="gere-uma-por-instalacao"
```

Gere a chave de sessão (mínimo 32 caracteres — a aplicação recusa iniciar com menos):

```bash
openssl rand -base64 32
```

Aplique as migrações, semeie o acervo de demonstração e suba:

```bash
npx prisma migrate deploy && npm run db:seed && npm run dev
```

Acesso de curadoria semeado: `admin@memo.local` / `memo-admin`.

---

## Demonstração do white label

O ponto de venda não é a lista de funcionalidades — é abrir a plataforma com outra
marca e **não reconhecer nenhum traço do cliente anterior**. Para demonstrar:

```bash
MEMORIA_CLIENT=arquivo-demo npm run db:seed
```

Troque `MEMORIA_CLIENT` no `.env` para `arquivo-demo` e reinicie. Mudam juntos: cor,
tipografia, raio de canto, densidade, estrutura do cabeçalho, taxonomia, vocabulário,
norma de catalogação (Dublin Core → ISAD(G)) e a arte de capa gerada.

Para implantar um cliente real, copie `config/clients/fundacao-demo.ts`, renomeie e
registre em `config/index.ts`. Não edite os arquivos de demonstração — eles são a
referência do que a configuração precisa cobrir.

---

## O motor de cor

O cliente informa **uma cor**. O sistema deriva a escala inteira em OKLCH e valida
contraste. Ninguém consegue publicar um foco invisível ou texto com 2:1.

```bash
npm run theme:check
```

```
── fundacao-demo · Centro de Memória Institucional
   marca #1D4ED8 · skin institucional-moderno
   ação: fundo #2150d1 · texto #ffffff
   ✅ contraste WCAG AA aprovado (claro e escuro)
```

Duas decisões que valem registro:

- **O passo da cor de ação é escolhido por contraste, não fixado em `brand-600`.**
  Uma marca escura (verde institucional `#0F5132`) clareada até o 600 não sustenta
  texto branco nem preto. O motor testa os dois sentidos e fica com o passo aprovado
  mais próximo da luminosidade original — a marca é preservada ao máximo dentro do
  que é legível.
- **No modo escuro a ação não é clareada por precaução.** Clarear "por via das
  dúvidas" transforma um vermelho institucional em rosa e descaracteriza o cliente.
  Só sobe na escala quando a cor perde separação do fundo escuro.

O tema é injetado como bloco `<style>` no `<head>`: um único build serve qualquer
cliente e a troca de marca não invalida o bundle JS.

### Claro ou escuro

`appearance` no arquivo do cliente decide, e o padrão é `light`:

| Valor | Comportamento |
|---|---|
| `light` (padrão) | Sempre claro, independente do sistema do visitante |
| `dark` | Sempre escuro |
| `system` | Segue `prefers-color-scheme` do visitante |

O padrão **não** é `system` de propósito. Uma instituição que aprovou identidade
clara não espera que metade dos visitantes veja o site escuro — e marca institucional
com cor escura saturada raramente sobrevive bem à inversão. Deixar a decisão com o
navegador parece moderno e vira problema na homologação.

Além do CSS, a escolha define `color-scheme` no documento (senão campos de formulário
e barra de rolagem continuam escuros sobre página clara) e a paleta da arte de capa
gerada — que é um SVG produzido no servidor e, portanto, teria as cores congeladas.
Em `system`, o SVG carrega as duas paletas e resolve sozinho por media query.

---

## A busca

Acervo histórico brasileiro impõe um problema específico: o visitante digita sem
acento e a descrição está acentuada. E o stemmer português só unifica plural e
singular quando recebe o texto **com** acento — o que é impossível reproduzir na
consulta, porque não há como devolver o acento ao que o usuário digitou.

A solução são três estratégias somadas (`src/lib/queries.ts`):

1. `to_tsvector('portuguese', …)` — stemming correto para quem digita com acento;
   é o único ramo que une "Resoluções" e "Resolução".
2. `to_tsvector('pt_unaccent', …)` — casamento para quem digita sem acento.
3. Trigrama por palavra (`word_similarity`) — recupera erro de digitação
   ("assembleai" → Assembleia) e o resíduo de plural/singular sem acento.

O limiar entra como `SET LOCAL` na mesma transação para o operador `<%` usar o
índice GIN em vez de varrer a tabela.

---

## Área de curadoria

`/entrar` → `/admin`. Credencial semeada: `admin@memo.local` / `memo-admin`
(troque em produção).

| Tela | O que faz |
|---|---|
| Visão geral | Contagens por situação, fila de revisão, últimas alterações |
| Itens do acervo | Lista com filtro por situação e título; criação e edição |
| Coleções | Conjuntos curados, destaque na home, ordem, vínculo com grupo |
| Grupos | Taxonomia de primeiro nível — é aqui que "Fundos" ou "Assembleias" nascem |
| Histórico | Quem alterou o quê e quando, com o estado anterior preservado |

### O item

| Campo | Observação |
|---|---|
| Título, Descrição | Um texto só — a descrição é o que aparece no cartão, na busca e na página |
| Situação | Rascunho → em revisão → aprovado → publicado |
| Coleções | **Várias por item.** A mesma foto serve à coleção do evento e à da pessoa |
| Tipo de mídia | Imagem, Documento, Livro, Vídeo, Áudio |
| Arquivos | Upload com arrastar-e-soltar; vídeo aceita também link do YouTube/Vimeo |
| Data | Precisão declarada: dia, mês, ano ou período |
| Localização | Estado e cidade, ambos opcionais — cidade sozinha não é aceita |
| Pessoas | Entidades reutilizáveis, digitadas separadas por vírgula |
| Evento | Entidade reutilizável |
| Direitos autorais | Titularidade, licença, crédito ou condição de uso — um campo só |

Três decisões que valem registro:

- **A data guarda a precisão, não só o valor.** Gravar "1950" como 01/01/1950 inventa
  exatidão que a fonte não tem, e o item passa a aparecer em busca por 1º de janeiro.
  Cada precisão tem seu próprio campo no formulário — pedir dia/mês/ano e deixar o
  curador apagar o que não sabe produz registros meio preenchidos.
- **O tipo é inferido do arquivo enviado.** Deixar o select mandar produz o erro
  clássico de catálogo: um PDF registrado como "Imagem" porque ninguém trocou o campo.
- **Link de vídeo só de host conhecido.** YouTube e Vimeo são convertidos para URL de
  incorporação; qualquer outro endereço é recusado, porque incorporar URL arbitrária
  num iframe entrega a página a conteúdo de terceiro.

O conjunto de campos é fixo. A ficha catalográfica dinâmica (Dublin Core / ISAD(G))
foi removida: era uma segunda superfície de descrição, o que significava dois lugares
para procurar a mesma informação. Pessoas, evento e localização entram no índice de
busca, então procurar por um nome encontra o item mesmo que ele não esteja no título.

**Sobre a autorização:** a verificação acontece em dois lugares. O layout de `/admin`
protege a navegação, e cada server action repete a checagem antes de gravar. Proteger
só a interface deixaria as mutações abertas para quem chamasse a action diretamente —
é o erro mais comum neste tipo de sistema. O papel também é relido do banco a cada
requisição, e não extraído do token: rebaixar ou desativar alguém precisa valer na
hora, não daqui a oito horas.

Publicar é separado de catalogar: `COLABORADOR` cria e envia para revisão, mas só
`ADMIN`, `CURADOR` e `REVISOR` movem um item para aprovado ou publicado.

---

## Estrutura

```
config/
  index.ts               Resolve o cliente ativo e compila o tema
  clients/               Um arquivo por cliente — a superfície contratual
src/
  lib/brand/
    contract.ts          Tipos da configuração de cliente
    oklch.ts             Escalas perceptuais, contraste WCAG, escolha de par acessível
    compile.ts           Configuração -> CSS Custom Properties (claro e escuro)
    skins.ts             Presets arquetípicos: estrutura, não só cor
  lib/queries.ts         Consultas do acervo e a busca
  lib/acervo.ts          Tipos de mídia, datação por precisão, estados, embed de vídeo
  lib/uploads.ts         Armazenamento de arquivos do acervo
  lib/auth.ts            Sessão, papéis, permissões e registro de auditoria
  components/            Consomem apenas tokens semânticos
  app/(publico)/         Acervo público: /g /c /item /busca
  app/admin/             Curadoria — layout, páginas e server actions
  app/entrar/            Login
prisma/                  Schema, migrações e seed por cliente
scripts/check-theme.ts   Auditoria de contraste — roda no CI
```

---

## Skins disponíveis

Cada skin altera estrutura de layout e hierarquia, não apenas cor — é isso que impede
a percepção de "mesmo site com a cor trocada".

| Skin | Público-alvo |
|---|---|
| `institucional-moderno` | Institutos, agências e centros de pesquisa com repertório contemporâneo |
| `arquivo-publico` | Arquivos estaduais e municipais, tribunais |
| `fundacao-memoria` | Fundações, sindicatos, institutos |
| `museu-contemporaneo` | Museus, centros culturais, galerias |
| `acervo-academico` | Universidades, bibliotecas, centros de pesquisa |
| `memoria-empresarial` | Museus corporativos, centenários |

`institucional-moderno` e `arquivo-publico` estão validados de ponta a ponta. Os outros
têm o preset definido, mas ainda não foram exercitados com conteúdo real.

A skin também escolhe a **estrutura do cabeçalho**, não só a cor: `band` mantém a
faixa institucional na cor do órgão, convenção que o comprador público espera;
`clean` usa uma linha só, mais leve para leitura prolongada. Trocar apenas a cor não
faria duas implantações parecerem produtos diferentes.

---

## O que ainda não existe

Estado honesto do que está implementado, para não haver surpresa em demonstração:

- **Processamento de mídia.** O upload funciona e grava em `public/uploads/`, mas não
  há OCR nem geração de miniatura — a imagem original é usada como capa. Itens sem
  digitalização recebem arte gerada na marca do cliente, que é o estado real de uma
  implantação recém-entregue.
- **Hospedagem serverless.** O armazenamento é em disco, o que serve VPS ou container
  com volume. Em Vercel ou Netlify o disco é efêmero: `src/lib/uploads.ts` é o único
  ponto a trocar por um adaptador de object storage.
- **Navegação por pessoa e evento.** As entidades existem e são reutilizadas, mas
  ainda não há página `/pessoa/[slug]` — a consulta "tudo sobre esta pessoa" é a mais
  pedida num centro de memória e é o próximo passo natural.
- **Gestão de usuários.** Não há tela de convite, troca de senha ou papéis; o usuário
  administrador vem do seed.
- **Assistente de IA.** A configuração por cliente existe (`ai.assistantName`,
  `scope`, `tone`); a busca semântica e o chat, não.
- **Importador de acervo legado.** É o maior atrito comercial real numa migração e
  precisa existir como produto: CSV com mapeamento visual de colunas, ingestão em
  massa, deduplicação e relatório de erro por linha.
- **Superfícies não-web.** E-mails transacionais, PDFs e OG images ainda não puxam o
  tema. Uma implantação só está branqueada quando todas carregam a marca do cliente.

---

## Comandos

```bash
npm run dev           # desenvolvimento
npm run build         # build de produção
npm run theme:check   # auditoria de contraste WCAG de todos os clientes
npm run db:seed       # semeia o acervo do cliente em MEMORIA_CLIENT
npm run db:studio     # inspeção do banco
```
