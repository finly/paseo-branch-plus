O Branch+ faz os novos espaços de trabalho com worktree partirem do branch remoto, e não do branch que estiver em checkout no seu checkout principal. Por padrão, é `origin/main`. Quando você escolhe outro branch remoto no seletor de base de Novo espaço de trabalho, o Branch+ lembra dele para aquele projeto e o usa da próxima vez. Ele também adiciona uma tela de configurações para limpar branches locais que não servem mais.

## Configuração

- Requer Paseo 0.16.0 ou mais recente. Testado no 0.17.5 e no 0.18.2.
- Nenhuma configuração necessária. Depois de instalado, funciona em Novo espaço de trabalho para todos os projetos Git.
- Disponível em inglês, chinês (simplificado), japonês, coreano, espanhol, francês, português (Brasil), russo e árabe.

## Base dos novos espaços de trabalho

- **Padrão:** ao abrir Novo espaço de trabalho com isolamento por worktree, o Branch+ define como base o branch lembrado do projeto, ou `origin/main` quando não há nenhum.
- **Lembrar uma escolha:** escolher um branch remoto como `origin/dev` no seletor de base faz ele ser usado nesse espaço de trabalho e lembrado para o projeto. Escolher `origin/main` de novo apaga a escolha. Ela é salva assim que você a faz, mesmo que você não chegue a criar o espaço de trabalho.
- **A sua escolha vale:** se você mudar a base antes de o Branch+ aplicar a dele, a sua é mantida.
- **Ignorados:** isolamento local, bases de change request e projetos que não são repositórios Git.
- **Branch sumiu:** se o branch lembrado não existir mais no remoto, o Branch+ usa `origin/main` no lugar.

## Bases lembradas

Uma aba de configurações que lista cada projeto cuja base lembrada não é `origin/main`, com o branch lembrado. Redefina um projeto, os selecionados ou todos (com confirmação). Um projeto redefinido volta a partir de `origin/main`.

## Limpeza de branches

Uma aba de configurações que lista os branches locais de cada projeto Git, em um cartão recolhível por projeto, com **Expandir tudo** e **Recolher tudo**.

- **Branch remoto excluído:** branches cujo upstream não existe mais, marcados como **Mesclado em origin/main** ou **Não encontrado em origin/main (talvez mesclado com squash)**.
- **Somente local (nunca enviado):** branches que nunca tiveram upstream, marcados como mesclados em `origin/main` ou com o número de commits fora de `origin/main`.
- **Não pode ser excluído:** branches em checkout em algum worktree (incluindo o checkout principal) ou que ainda estão em um remoto. Aparecem esmaecidos, com o motivo, e não podem ser selecionados.
- Cada branch que pode ser excluído mostra o assunto e a data do último commit.
- Nada vem pré-selecionado. Selecione branches um a um, por projeto ou todos de uma vez.
- Antes de excluir, uma confirmação lista todos os branches selecionados. O Branch+ verifica cada branch de novo logo antes de excluí-lo, e o resultado mostra os que foram ignorados ou falharam.
- Só branches locais são excluídos (`git branch -D`). Branches remotos nunca são alterados.

## Command Center

Dois itens, **Bases lembradas** e **Limpeza de branches**, abrem a aba de configurações correspondente. Eles ficam na seção `branch-plus`, que o Paseo mostra quando há um host ativo, por exemplo dentro de um espaço de trabalho.

## Acesso a dados

- Lê os projetos do seu host do Paseo e executa o Git na pasta de cada projeto para listar branches remotos e locais. Só exclui um branch local depois que você confirma.
- As bases lembradas ficam salvas nas configurações do plugin no host do Paseo. Elas são por usuário e por host: compartilhadas pelos seus dispositivos conectados àquele host, mas não com outras pessoas nem com outros hosts.
- Não se conecta a nenhum serviço fora do Paseo e não faz fetch dos remotos por conta própria.

## Limitações

- **Os branches remotos só estão tão atualizados quanto o último fetch.** O Branch+ lê os branches de rastreamento remoto que já estão no repositório. O Paseo faz fetch com prune de `origin` em segundo plano, então um branch excluído no remoto ainda pode ser usado como base, ou ainda não aparecer como **Branch remoto excluído**, até o próximo fetch.
- **Só branches remotos são lembrados.** Escolher um branch apenas local faz ele ser usado nesse espaço de trabalho, e um aviso informa que ele não será lembrado.
- **Repositórios sem `origin/main`** mantêm a base padrão do Paseo, a menos que você tenha escolhido um branch remoto para o projeto. Na limpeza de branches, nenhum branch deles aparece como mesclado.
- **A detecção de merge** só reconhece branches mesclados com um merge commit ou por fast-forward. Branches mesclados com squash ou rebase aparecem como não encontrados em `origin/main`.
- **Espaços de trabalho arquivados:** excluir o branch de um espaço de trabalho arquivado do Paseo impede que esse espaço de trabalho seja restaurado. A confirmação lembra você disso.
