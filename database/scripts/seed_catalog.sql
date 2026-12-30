-- Produtos digitais educativos do Advogado do MEI.
-- Execute este seed somente depois de database/schema.sql.

INSERT INTO products (
  id, title, slug, product_type, short_description, description,
  image_url, price, is_active, delivery_url
)
OVERRIDING SYSTEM VALUE
VALUES
  (1, 'Guia de Formalização do MEI', 'guia-de-formalizacao-do-mei', 'guide',
   'Orientações práticas para formalizar e organizar o seu MEI.',
   'Material educativo com um roteiro introdutório para a formalização e a regularização do Microempreendedor Individual.',
   'https://example.com/images/guia-formalizacao-mei.png', 29.90, TRUE,
   'https://example.com/downloads/guia-formalizacao-mei.pdf'),
  (2, 'Modelo de Contrato de Prestação de Serviços', 'modelo-contrato-prestacao-servicos', 'template',
   'Modelo editável para organizar contratações de prestação de serviços.',
   'Modelo educativo de contrato de prestação de serviços para adaptação à realidade de pequenos negócios.',
   'https://example.com/images/modelo-contrato-servicos.png', 24.90, TRUE,
   'https://example.com/downloads/modelo-contrato-servicos.docx'),
  (3, 'Checklist de Obrigações do MEI', 'checklist-obrigacoes-do-mei', 'checklist',
   'Checklist para acompanhar as principais obrigações do MEI.',
   'Lista educativa para auxiliar na organização periódica das obrigações e documentos do Microempreendedor Individual.',
   'https://example.com/images/checklist-obrigacoes-mei.png', 14.90, TRUE,
   'https://example.com/downloads/checklist-obrigacoes-mei.pdf'),
  (4, 'Kit Jurídico Essencial para Pequenos Negócios', 'kit-juridico-essencial-pequenos-negocios', 'bundle',
   'Conjunto de guias, modelos e checklists para a organização jurídica inicial.',
   'Pacote educativo com materiais introdutórios para apoiar a organização preventiva de pequenos negócios.',
   'https://example.com/images/kit-juridico-pequenos-negocios.png', 59.90, TRUE,
   'https://example.com/downloads/kit-juridico-pequenos-negocios.zip'),
  (5, 'Guia Básico de Proteção de Dados', 'guia-basico-protecao-de-dados', 'guide',
   'Introdução à privacidade e à proteção de dados para pequenos negócios.',
   'Material educativo com conceitos iniciais para ajudar o empreendedor a organizar práticas básicas de proteção de dados pessoais.',
   'https://example.com/images/guia-protecao-dados.png', 34.90, TRUE,
   'https://example.com/downloads/guia-protecao-dados.pdf');

INSERT INTO product_categories (product_id, category_id)
VALUES
  (1, 1), (1, 5),
  (2, 2), (2, 3),
  (3, 1), (3, 5),
  (4, 1), (4, 2), (4, 3), (4, 5),
  (5, 4), (5, 5);

SELECT setval(
  pg_get_serial_sequence('products', 'id'),
  (SELECT MAX(id) FROM products),
  TRUE
);
