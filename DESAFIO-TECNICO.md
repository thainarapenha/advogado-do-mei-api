# Processo seletivo · Desafio técnico

### Desenvolvedor Full Stack

Desenvolva uma aplicação web simples e completa com frontend, backend e fluxo de pagamento em ambiente de testes, demonstrando fundamentos de desenvolvimento e capacidade de entregar uma solução funcional.

## 1\. Objetivo

Avaliar sua capacidade de desenvolver uma solução Full Stack de ponta a ponta, incluindo construção de interfaces, criação de APIs, modelagem e persistência de dados, integração com serviços externos, segurança e organização do código.

Você terá liberdade para escolher a linguagem, os frameworks e o banco de dados. A solução deve conter frontend e backend próprios, integrados entre si, sem exigir arquitetura avançada.

## 2\. Proposta do desafio

Desenvolva uma pequena loja virtual ou plataforma de serviços com fluxo de checkout. A pessoa usuária deverá conseguir visualizar um produto ou serviço, informar os dados necessários, iniciar um pagamento e consultar o estado da transação.

Você poderá escolher o produto, a identidade visual e as regras de negócio. O projeto deve demonstrar um fluxo completo e coerente, não apenas telas estáticas ou endpoints isolados. Priorize poucas funcionalidades bem implementadas e fáceis de explicar.

## 3\. Integração de pagamentos

Integre uma das opções abaixo em ambiente de testes (Sandbox/Staging), seguindo a documentação oficial. Se não conseguir acesso às credenciais ou se o sandbox estiver indisponível, implemente uma simulação claramente identificada e documente a limitação no README:

-   Juntos Se Faz — [Documentação e ambiente de testes](https://www.juntosefaz.com.br/gateway).
-   Pagsmile — [Site e documentação](https://www.pagsmile.com/).

A integração deverá respeitar a arquitetura e os requisitos de segurança da gateway. Operações que exijam credenciais privadas devem ocorrer no backend; nunca exponha client secrets, tokens privados ou credenciais administrativas no navegador.

## 4\. Requisitos mínimos

### Frontend

-   Interface responsiva para dispositivos móveis e desktops.
-   Listagem ou apresentação do produto/serviço escolhido.
-   Fluxo de checkout com formulário e validação dos dados.
-   Integração com a API do próprio projeto.
-   Estados visuais de carregamento, pagamento iniciado, sucesso, cancelamento e falha, conforme os retornos disponíveis.
-   Mensagens de feedback claras e tratamento de erros.

### Backend

-   API HTTP/REST para consultar produtos ou serviços, criar pedidos e iniciar/consultar pagamentos.
-   Integração com a gateway escolhida, em Sandbox/Staging quando disponível.
-   Persistência de pedidos e transações em banco de dados.
-   Controle dos estados do pedido e do pagamento, evitando aprovações indevidas.
-   Validação dos dados recebidos, tratamento de erros e códigos HTTP adequados.
-   Credenciais privadas protegidas por variáveis de ambiente.
-   Tratamento seguro de callbacks ou webhooks, caso sejam utilizados.

### Qualidade e documentação

-   Separação clara de responsabilidades entre frontend, backend e camada de integração.
-   README com instruções para instalação, configuração e execução.
-   Arquivo `.env.example` sem segredos.
-   Documentação dos endpoints (Swagger/OpenAPI ou documentação equivalente).

## 5\. Liberdade tecnológica

A escolha de linguagem, frameworks, bibliotecas e banco de dados ficará a critério do candidato. Não será concedida preferência a uma tecnologia específica. Escolha ferramentas que conheça e consiga explicar. Não é necessário adotar arquitetura complexa.

## 6\. Diferenciais

Os itens abaixo são opcionais e não são necessários para concluir o desafio:

-   Autenticação e autorização de usuários.
-   Testes automatizados de frontend, API e integração.
-   Idempotência na criação de pagamentos e tratamento de webhooks.
-   Docker e Docker Compose.
-   Deploy demonstrável em ambiente de testes.
-   Logs estruturados, acessibilidade e boas práticas de segurança.
-   Paginação, filtros ou histórico de pedidos e transações.

## 7\. Critérios de avaliação

| Critério | Peso |
| --- | --- |
| Fluxo principal e integração frontend/backend | 25% |
| Integração de pagamentos ou simulação documentada | 15% |
| Interface, responsividade e experiência do usuário | 20% |
| Arquitetura, organização e qualidade do código | 15% |
| Segurança, validação e tratamento de erros | 10% |
| Persistência de dados | 5% |
| Git, README e facilidade de execução | 10% |
| **Total** | **100%** |

## 8\. Utilização de inteligência artificial

O uso de inteligência artificial é permitido como suporte ao desenvolvimento e não será considerado um fator negativo. Documente no README.md:

-   Ferramentas utilizadas e etapas em que foram empregadas.
-   Funcionalidades ou trechos desenvolvidos com auxílio de IA e a finalidade desse uso.
-   Como o código foi revisado, validado e testado.

Caso não utilize IA, informe isso na documentação. O candidato deverá compreender o código entregue e estar preparado para explicar suas decisões técnicas em uma eventual entrevista.

## 9\. Repositório, Git e commits

O histórico de desenvolvimento também será avaliado:

-   Realize commits ao longo do desenvolvimento, com alterações pequenas e coerentes.
-   Use mensagens claras e descritivas, preferencialmente no padrão Conventional Commits, como `feat: add checkout flow`, `feat: integrate payment gateway`, `fix: handle payment errors` e `docs: update setup instructions`.
-   Evite entregar todo o projeto em um único commit. Não existe quantidade mínima obrigatória.
-   Mantenha um arquivo `.gitignore` adequado e não publique senhas, tokens ou credenciais.

## 10\. Entrega

Disponibilize um repositório GitHub acessível à equipe avaliadora, com o código-fonte e um README.md contendo:

-   Nome, descrição e objetivo do projeto.
-   Tecnologias utilizadas e arquitetura adotada.
-   Instruções para instalação e execução do frontend e backend.
-   Instruções para configuração e execução do banco de dados.
-   Arquivo `.env.example` e explicação das variáveis de ambiente, sem segredos.
-   Gateway escolhida e descrição do fluxo de pagamento; se houver mock, identifique-o claramente e explique por que foi necessário.
-   Documentação da API e exemplos de requisição/resposta.
-   Instruções para executar os testes, caso existam.
-   Explicação sobre o uso de inteligência artificial.
-   Links do frontend e da API hospedados, caso existam.