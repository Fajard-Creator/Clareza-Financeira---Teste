# Clareza Financeira — preparação de lançamento (1.4.0 beta)

A versão gratuita de teste não equivale a certificação jurídica, auditoria externa ou conformidade integral com a LGPD.

## Implementado no produto
- Central de privacidade, termos, informações sobre armazenamento e cobranças, e contato beta.
- Sem cadastro obrigatório, conta bancária, pagamento, analytics ou pixels instalados pelo aplicativo.
- Registros locais, exportação protegida, exclusão seletiva com confirmação e opção de criptografia.
- Aviso antes do formulário externo; autorização opcional para iniciar voz; transparência sobre cotações e sua automação.
- Política CSP por meta tag, ausência de scripts externos, referência de origens de conexão delimitadas.
- Foco visível, atalho para conteúdo, identificação de diálogos e melhorias de navegação.
- Testes automatizados de funções e fluxos móveis.

## Bloqueadores antes de cobrar ou ampliar a beta
1. Definir responsável/controlador, identificação legal, contato oficial, endereço aplicável e canal capaz de atender direitos dos titulares. Rever identificação pública sem expor dados pessoais desnecessários.
2. Validar as políticas com profissional jurídico brasileiro. Definir inventário de tratamentos, bases legais, retenção e exclusão de feedbacks, terceiros, transferências internacionais e processo de resposta a incidentes.
3. Conferir permissões do Google Forms, coleta de e-mails, acesso às respostas, prazo de retenção e capacidade de tratar solicitações. Não publicar respostas nem exigir dados financeiros.
4. Confirmar direitos de uso da marca e dos ativos (incluindo ícone), licenças de software e termos de redistribuição/comercialização de preços dos provedores de mercado. Rever o limite dos recursos de teste.
5. Antes de habilitar cobranças: checkout real, preços/renovação explícitos, cancelamento acessível, reembolso e direito de arrependimento quando aplicável. Confirmar enquadramento fiscal e documentos de fornecedor. A beta não cobra.
6. Se adicionar servidor/login: autorização por usuário testada contra acesso cruzado, RLS se houver banco compatível, segredos no servidor, HTTPS, rate limiting, logs sem dados financeiros e backups com política de retenção. RLS não se aplica ao armazenamento local atual.
7. Se adicionar analytics ou cookies opcionais: avaliação de base legal, preferências granulares, bloqueio prévio quando dependente de consentimento e revogação fácil. Não adicionar trackers nesta beta.
8. Realizar auditoria de segurança e acessibilidade com tecnologia assistiva, teclado, contraste em todas as telas e navegador de aparelho real. CSP via meta não entrega todos os cabeçalhos de segurança; revisar infraestrutura antes de lançar.
9. Manter escopo de organização e informação financeira; não fazer promessas de retorno nem recomendações individualizadas de investimento sem revisar a regulação.
