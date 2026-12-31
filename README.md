# Advogado do MEI | API

API desenvolvida para o back-end da aplicação **Advogado do MEI**, uma plataforma digital voltada a microempreendedores individuais (MEIs), que permite explorar e adquirir materiais digitais, consultar produtos, gerenciar o carrinho, realizar pedidos e iniciar solicitações de pagamento via PIX.

O projeto foi desenvolvido como parte de um teste técnico para uma vaga de Desenvolvedor Full Stack. A API conta com autenticação de usuários via JWT, gerenciamento de clientes, catálogo de produtos digitais, controle de pedidos e integração com pagamentos, incluindo simulação de transações quando não há confirmação de pagamento real.

**Repositório Front-End:** [Advogado do MEI](https://github.com/thainarapenha/advogado-do-mei)

<div align="center">Node.js | JavaScript | Express | PostgreSQL | Supabase | JWT | bcrypt | REST API</div>

## O que tem feito

### Autenticação
- [x] Cadastro de clientes
- [x] Login com e-mail e senha
- [x] Hash de senha com bcrypt
- [x] Autenticação via JWT
- [x] Middleware de autenticação
- [x] Restringir operações aos clientes autenticados
- [x] Validar e-mails sem diferenciar letras maiúsculas e minúsculas
- [x] Consultar dados do cliente autenticado

### Produtos digitais
- [x] Lista produtos digitais
- [x] Consulta detalhes de um produto por ID
- [x] Filtra produtos por categoria

### Pedidos
- [x] Cria pedidos vinculados ao cliente autenticado
- [x] Calcula o valor total da compra
- [x] Registra os itens do pedido
- [x] Armazena snapshots dos produtos nos itens do pedido
- [x] Valida os produtos informados e impede duplicidade no mesmo pedido
- [x] Consulta detalhes de um pedido
- [x] Consulta pedidos do cliente autenticado
- [x] Restringe a consulta de pedidos ao respectivo cliente

### Pagamentos
- [x] Inicia solicitações de pagamento via PIX
- [x] Associa pagamentos aos respectivos pedidos
- [x] Persiste as transações de pagamento
- [x] Controla o status das solicitações de pagamento
- [x] Implementa idempotência na criação de pagamentos
- [x] Trata respostas da integração com o gateway
- [x] Identifica pagamentos simulados, sem indicar aprovação real

### Infraestrutura e Segurança
- [x] Organiza o projeto em camadas
- [x] Separa controllers, services e repositories
- [x] Configura autenticação JWT
- [x] Configura conexão com PostgreSQL
- [x] Configura variáveis de ambiente
- [x] Configura CORS para origens autorizadas
- [x] Implementa tratamento padronizado de erros
- [x] Protege rotas por meio de middleware de autenticação
- [x] Configura variáveis de ambiente para integração com serviços externos

## Endpoints

### Saúde da API

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| GET | `/health` | Verifica a disponibilidade da API |
| GET | `/ready` | Verifica se a API está pronta e conectada ao banco de dados |

### Produtos

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| GET | `/products` | Lista os produtos digitais disponíveis |
| GET | `/products/:id` | Consulta os detalhes de um produto |

### Categorias

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| GET | `/categories` | Lista as categorias disponíveis |

### Clientes e autenticação

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| POST | `/customers/register` | Cadastra um novo cliente |
| POST | `/customers/login` | Autentica o cliente e retorna um token JWT |
| GET | `/customers/me` | Consulta os dados do cliente autenticado |
| PATCH | `/customers/me` | Atualiza os dados do cliente autenticado |

### Pedidos

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| POST | `/orders` | Cria um pedido para o cliente autenticado |
| GET | `/orders` | Lista os pedidos do cliente autenticado |
| GET | `/orders/:id` | Consulta os detalhes de um pedido |

### Pagamentos

| Método | Rota | Descrição |
| :---: | :--- | :--- |
| POST | `/payments/pix` | Inicia uma solicitação de pagamento PIX para um pedido |

As rotas de clientes que exigem autenticação e todas as rotas de pedidos protegidas utilizam JWT.

O token deve ser enviado no header:

```http
Authorization: Bearer SEU_TOKEN
```

As rotas públicas de catálogo e cadastro/login não exigem autenticação.

## JSON

### POST /customers/register

```json
{
  "name": "Seu Nome",
  "email": "seu_email@teste.com",
  "password": "sua_senha"
}
```

### POST /customers/login

```json
{
  "email": "seu_email@teste.com",
  "password": "sua_senha"
}
```

### POST /orders

O pedido deve ser enviado com os produtos desejados, sem quantidade. Cada produto representa uma unidade e pode aparecer apenas uma vez no mesmo pedido. O cliente é identificado pelo token JWT, não por um ID informado pelo frontend.

O pedido é criado com status `pending`. O preço é calculado pela API a partir dos produtos ativos.

```json
{
  "items": [
    {
      "product_id": 1
    },
    {
      "product_id": 2
    }
  ]
}
```

### POST /payments/pix

Inicia uma solicitação de pagamento PIX vinculada a um pedido existente. O pedido deve pertencer ao cliente autenticado.

```json
{
  "order_id": 1
}
```

Resposta de pagamento PIX

Quando a integração estiver em modo de simulação, a resposta identifica explicitamente essa condição. O código retornado não representa um pagamento real.

```json
{
  "id": 1,
  "order_id": 1,
  "status": "pending",
  "simulated": true,
  "pix_code": "SIMULATED_PIX_NOT_PAYABLE"
}
```



##  Instalando e Executando

Clonando o repositório:

```bash
git clone https://github.com/thainarapenha/advogado-do-mei-api.git
```

Entrar na pasta do projeto:

```bash
cd advogado-do-mei-api
```

Instalando todos os pacotes:

```bash
npm install
```

Rodando o projeto:

```
npm run dev
```

### Configurando as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto, utilizando o `.env.example` como referência.

Variáveis necessárias:

```env
DATABASE_URI=postgresql://user:password@host:port/database
JUNTOS_SE_FAZ_TOKEN=seu_token_aqui
JUNTOS_SE_FAZ_BASE_URL=sua_url_aqui
JWT_SECRET=seu_segredo_aqui
JWT_EXPIRES_IN=1d
PORT=3000
CORS_ORIGIN=http://localhost:5173
```

Não compartilhe ou versione o arquivo `.env`.

### Configurando o banco de dados

O projeto utiliza PostgreSQL.

Os arquivos SQL estão organizados em:

-   `database/schema.sql`: estrutura das tabelas, relacionamentos, índices e categorias iniciais.
-   `database/scripts/seed_catalog.sql`: insere os dados iniciais do catálogo de produtos digitais.
    

Em uma instalação nova, execute os arquivos nesta ordem:

1.  `schema.sql`
2.  `seed_catalog.sql`

**Atenção:** o arquivo `seed_catalog.sql` contém os registros iniciais do catálogo e não deve ser executado novamente em um banco que já possua esses produtos cadastrados.

### Executando localmente

```bash
npm run dev
```

Para iniciar em modo de produção:

```bash
npm start
```

## Utilização de Inteligência Artificial

Foi utilizado o **Codex** como ferramenta de apoio para acelerar o desenvolvimento, executando tarefas a partir de issues previamente definidas.

A arquitetura, as regras de negócio e os requisitos técnicos foram definidos previamente de forma manual. Após cada execução, foi realizada validação manual para verificar a conformidade das implementações com os requisitos estabelecidos anteriormente.

O código também passou por revisões ao final de cada entrega e uma revisão geral após a conclusão do projeto.

## Documentação de apoio

[Descrição do desafio técnico](./DESAFIO-TECNICO.md)

## Contato
Site: [thainarapenha.com](https://www.thainarapenha.com/)
LinkedIn: [Thainara Penha](https://www.linkedin.com/in/thainarapenha/)
