BEGIN;

-- ---------------------------------------------------------
-- Função compartilhada para atualização de updated_at
-- ---------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------
-- Categorias
-- ---------------------------------------------------------

CREATE TABLE categories (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------
-- Produtos digitais
-- ---------------------------------------------------------

CREATE TABLE products (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  product_type VARCHAR(30) NOT NULL,
  short_description VARCHAR(300),
  description TEXT,
  image_url TEXT,
  price NUMERIC(10, 2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  file_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT products_product_type_check
    CHECK (
      product_type IN (
        'guide',
        'template',
        'checklist',
        'bundle',
        'spreadsheet'
      )
    ),

  CONSTRAINT products_price_check
    CHECK (price >= 0)
);

-- ---------------------------------------------------------
-- Composição de kits de produtos
-- ---------------------------------------------------------

CREATE TABLE product_bundle_items (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bundle_product_id INTEGER NOT NULL
    REFERENCES products (id) ON DELETE CASCADE,
  component_product_id INTEGER NOT NULL
    REFERENCES products (id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT product_bundle_items_unique
    UNIQUE (bundle_product_id, component_product_id),

  CONSTRAINT product_bundle_items_no_self_reference
    CHECK (bundle_product_id <> component_product_id)
);

-- ---------------------------------------------------------
-- Relação N:N entre produtos e categorias
-- ---------------------------------------------------------

CREATE TABLE product_categories (
  product_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT product_categories_pk
    PRIMARY KEY (product_id, category_id),

  CONSTRAINT product_categories_product_fk
    FOREIGN KEY (product_id)
    REFERENCES products (id)
    ON DELETE CASCADE,

  CONSTRAINT product_categories_category_fk
    FOREIGN KEY (category_id)
    REFERENCES categories (id)
    ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------

CREATE TABLE customers (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Evita e-mails duplicados desconsiderando maiúsculas/minúsculas.
CREATE UNIQUE INDEX customers_email_unique
  ON customers (LOWER(email));

-- ---------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------

CREATE TABLE orders (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  total_amount NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT orders_customer_fk
    FOREIGN KEY (customer_id)
    REFERENCES customers (id)
    ON DELETE RESTRICT,

  CONSTRAINT orders_status_check
    CHECK (status IN ('pending', 'paid', 'cancelled', 'failed', 'refunded')),

  CONSTRAINT orders_total_amount_check
    CHECK (total_amount >= 0)
);

-- ---------------------------------------------------------
-- Itens do pedido
-- Os campos de título, preço e link são snapshots do produto
-- no momento da compra.
-- ---------------------------------------------------------

CREATE TABLE order_items (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product_id INTEGER,
  product_title VARCHAR(200) NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  subtotal NUMERIC(10, 2) NOT NULL,
  file_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT order_items_order_fk
    FOREIGN KEY (order_id)
    REFERENCES orders (id)
    ON DELETE CASCADE,

  CONSTRAINT order_items_product_fk
    FOREIGN KEY (product_id)
    REFERENCES products (id)
    ON DELETE SET NULL,

  CONSTRAINT order_items_unit_price_check
    CHECK (unit_price >= 0),

  CONSTRAINT order_items_subtotal_check
    CHECK (subtotal >= 0)
);

-- ---------------------------------------------------------
-- Pagamentos
-- Um pedido pode ter registros de pagamento distintos.
-- As tentativas de comunicação com o gateway ficam em
-- payment_attempts.
-- ---------------------------------------------------------

CREATE TABLE payments (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id INTEGER NOT NULL,
  provider VARCHAR(50) NOT NULL,
  payment_method VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  amount NUMERIC(10, 2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'BRL',
  checkout_url TEXT,
  pix_code TEXT,
  expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT payments_order_fk
    FOREIGN KEY (order_id)
    REFERENCES orders (id)
    ON DELETE RESTRICT,

  CONSTRAINT payments_status_check
    CHECK (
      status IN (
        'pending',
        'processing',
        'approved',
        'rejected',
        'cancelled',
        'refunded',
        'expired'
      )
    ),

  CONSTRAINT payments_amount_check
    CHECK (amount >= 0)
);

-- ---------------------------------------------------------
-- Tentativas de pagamento
-- provider_payment_id é a referência da tentativa no gateway.
-- provider é armazenado aqui para identificar corretamente
-- referências emitidas por provedores diferentes.
-- ---------------------------------------------------------

CREATE TABLE payment_attempts (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payment_id INTEGER NOT NULL,
  provider VARCHAR(50) NOT NULL,
  attempt_number INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  provider_payment_id VARCHAR(255),
  provider_request_id VARCHAR(255),
  error_code VARCHAR(100),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT payment_attempts_payment_fk
    FOREIGN KEY (payment_id)
    REFERENCES payments (id)
    ON DELETE CASCADE,

  CONSTRAINT payment_attempts_number_check
    CHECK (attempt_number > 0),

  CONSTRAINT payment_attempts_status_check
    CHECK (status IN ('pending', 'succeeded', 'failed')),

  CONSTRAINT payment_attempts_payment_number_unique
    UNIQUE (payment_id, attempt_number)
);

-- Impede que a mesma referência de pagamento do mesmo provedor
-- seja associada a mais de uma tentativa.
CREATE UNIQUE INDEX payment_attempts_provider_reference_unique
  ON payment_attempts (provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

-- ---------------------------------------------------------
-- Eventos de webhook
-- Guarda eventos recebidos para permitir idempotência,
-- rastreabilidade e reprocessamento controlado.
-- ---------------------------------------------------------

CREATE TABLE payment_webhook_events (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  provider VARCHAR(50) NOT NULL,
  provider_event_id VARCHAR(255) NOT NULL,
  payment_id INTEGER,
  event_type VARCHAR(150) NOT NULL,
  payload JSONB NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'received',
  processed_at TIMESTAMPTZ,
  processing_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT payment_webhook_events_payment_fk
    FOREIGN KEY (payment_id)
    REFERENCES payments (id)
    ON DELETE SET NULL,

  CONSTRAINT payment_webhook_events_status_check
    CHECK (status IN ('received', 'processed', 'failed')),

  CONSTRAINT payment_webhook_events_provider_event_unique
    UNIQUE (provider, provider_event_id)
);

-- ---------------------------------------------------------
-- Índices para consultas frequentes
-- ---------------------------------------------------------

CREATE INDEX products_active_type_idx
  ON products (is_active, product_type);

CREATE INDEX product_bundle_items_component_idx
  ON product_bundle_items (component_product_id);

CREATE INDEX product_categories_category_idx
  ON product_categories (category_id);

CREATE INDEX orders_customer_created_idx
  ON orders (customer_id, created_at DESC);

CREATE INDEX orders_status_idx
  ON orders (status);

CREATE INDEX order_items_order_idx
  ON order_items (order_id);

CREATE INDEX order_items_product_idx
  ON order_items (product_id);

-- Impede mais de um pagamento ativo para o mesmo pedido.
CREATE UNIQUE INDEX payments_one_active_per_order_unique
  ON payments (order_id)
  WHERE status IN ('pending', 'processing');

CREATE INDEX payments_order_idx
  ON payments (order_id);

CREATE INDEX payments_status_idx
  ON payments (status);

CREATE INDEX payment_attempts_payment_idx
  ON payment_attempts (payment_id);

CREATE INDEX payment_webhook_events_payment_created_idx
  ON payment_webhook_events (payment_id, created_at DESC);

-- ---------------------------------------------------------
-- Triggers de updated_at
-- ---------------------------------------------------------

CREATE TRIGGER categories_set_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER products_set_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER customers_set_updated_at
BEFORE UPDATE ON customers
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER orders_set_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER payments_set_updated_at
BEFORE UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER payment_attempts_set_updated_at
BEFORE UPDATE ON payment_attempts
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------
-- Categorias iniciais
-- ---------------------------------------------------------

INSERT INTO categories (name, slug, description)
VALUES
  (
    'Formalização de Negócios',
    'formalizacao-de-negocios',
    'Conteúdos educativos sobre abertura, formalização e regularização de negócios.'
  ),
  (
    'Contratos',
    'contratos',
    'Guias e modelos educativos relacionados a contratos comerciais.'
  ),
  (
    'Direito do Consumidor',
    'direito-do-consumidor',
    'Conteúdos sobre relações de consumo e responsabilidades do empreendedor.'
  ),
  (
    'Proteção de Dados',
    'protecao-de-dados',
    'Materiais introdutórios sobre privacidade e proteção de dados pessoais.'
  ),
  (
    'Gestão Jurídica',
    'gestao-juridica',
    'Conteúdos para organização preventiva e gestão jurídica de pequenos negócios.'
  );

COMMIT;
