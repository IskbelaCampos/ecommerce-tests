# Testes de Performance --- API eCommerce

Projeto de testes de performance desenvolvido com **K6 e JavaScript**
para avaliar o comportamento de uma API eCommerce perante diferentes
níveis e modelos de carga.

O objetivo é medir a latência, observar a taxa de respostas de erro e
identificar os pontos em que os endpoints começam a apresentar
degradação. Os testes incluem cenários de carga reduzida, carga aberta
por RPS e variação progressiva de utilizadores virtuais.

## API utilizada como sistema sob teste

Os testes deste projeto são realizados sobre a **API de eCommerce** disponibilizada no repositório:

[https://github.com/tiagotaq/ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api)

Esta API é o sistema sob teste (SUT): os cenários K6 enviam pedidos aos seus endpoints para avaliar o comportamento perante diferentes níveis de carga, nomeadamente a latência e as respostas HTTP de erro.

O projeto deste repositório contém os scripts e os dados utilizados para executar os testes de performance; a API acima corresponde à aplicação que recebe esses pedidos.

## 1. Tecnologias utilizadas

-   [K6](https://grafana.com/docs/k6/latest/) --- execução dos testes de
    performance.
-   JavaScript --- implementação dos cenários e helpers.
-   VS Code --- ambiente de desenvolvimento.
-   API eCommerce --- API utilizada como sistema sob teste.

## 2. Estrutura do projeto

A implementação está organizada por responsabilidade: os cenários e a
sua configuração ficam centralizados no ficheiro de testes; os pedidos
HTTP estão distribuídos por helpers; os dados de teste ficam em `data`.

``` text
ecommerce_tests/
├── data/
│   ├── products.json
│   └── user.factory.js
├── helpers/
│   ├── auth/
│   │   └── post/
│   │       ├── login.js
│   │       └── register.js
│   ├── orders/
│   │   └── get/
│   │       └── orders.js
│   ├── products/
│   │   ├── get/
│   │   │   └── produtos.js
│   │   └── post/
│   │       └── criarProduto.js
│   └── search/
│       └── products.js
└── tests/
    └── test.js
```

> Os nomes acima correspondem aos caminhos utilizados pela versão atual
> do `tests/test.js`. A organização pode ser expandida, mas os cenários
> permanecem concentrados nesse ficheiro.

### Responsabilidade dos principais ficheiros

  -----------------------------------------------------------------------------
  Ficheiro                                  Responsabilidade
  ----------------------------------------- -----------------------------------
  `tests/test.js`                           Configura cenários, executa as
                                            funções de teste, define checks,
                                            thresholds, setup e a métrica
                                            personalizada.

  `data/products.json`                      Contém a massa externa de produtos
                                            utilizada nos testes.

  `data/user.factory.js`                    Gera dados únicos para o cadastro
                                            de utilizadores.

  `helpers/auth/post/login.js`              Implementa o pedido de login
                                            através de `realizarLogin()`.

  `helpers/auth/post/register.js`           Implementa o cadastro através de
                                            `cadastrarUsuario()`.

  `helpers/products/get/produtos.js`        Disponibiliza as operações GET de
                                            produtos, incluindo
                                            `listarProdutos()`.

  `helpers/products/post/criarProduto.js`   Implementa o cadastro de produtos
                                            através de `cadastrarProduto()`.

  `helpers/search/products.js`              Implementa a pesquisa de produtos
                                            através de `pesquisarProdutos()`.

  `helpers/orders/get/orders.js`            Implementa a consulta de encomendas
                                            através de `listarPedidos(token)`.
  -----------------------------------------------------------------------------

## 3. Onde cada conceito de performance foi aplicado

Esta secção relaciona os conceitos solicitados no trabalho com a sua
implementação no código.

### 3.1. Ramp-up e Ramp-down (`stages`)

**Onde está:** `tests/test.js`, cenário `products_rampup_rampdown`.

**Como foi aplicado:** foi utilizado o executor `ramping-vus`, com a
seguinte sequência:

-   Início com 0 VUs.
-   Após 10 segundos, aumento para 5 VUs.
-   Nos 20 segundos seguintes, aumento para 10 VUs.
-   Nos últimos 10 segundos, redução para 0 VUs.

**Objetivo:** observar o comportamento do endpoint `GET /products`
enquanto a concorrência aumenta e diminui progressivamente, em vez de
manter sempre o mesmo número de utilizadores virtuais.

### 3.2. Think Time (`sleep`)

**Onde está:** `tests/test.js`, na função `testCadastro()`.

**Como foi aplicado:** é utilizado `sleep(1)` no fluxo de cadastro,
entre operações de criação do utilizador e do produto.

**Objetivo:** introduzir uma pausa entre ações, simulando o intervalo de
tempo que pode existir entre operações realizadas por um utilizador. O
think time também influencia a taxa de pedidos gerada por um cenário
baseado em VUs.

### 3.3. Checks

**Onde está:** `tests/test.js`, nas funções de execução dos testes,
através de `check()`.

**Como foi aplicado:** os checks validam as condições esperadas das
respostas dos endpoints. Nos cenários de Orders, as respostas `200` e
`503` são tratadas de acordo com o comportamento previsto para esse
endpoint.

**Objetivo:** validar o resultado funcional de cada pedido. Um check
aprovado não significa necessariamente que o SLO de latência foi
cumprido: são critérios diferentes.

### 3.4. Thresholds

**Onde está:** `tests/test.js`, na configuração de `options`, tanto para
a execução de um cenário selecionado como para a execução da suite
completa.

**Critérios utilizados:**

-   `checks`: taxa superior a `0.99` (mais de 99%).
-   `http_req_failed`: taxa inferior a `0.01` (menos de 1%) nos cenários
    em que este critério é aplicado.
-   `http_req_duration`: média inferior a `400 ms` nos cenários
    individuais em que este limite está definido.
-   `orders_503_rate`: taxa inferior a `0.90` (menos de 90%) nos
    cenários de Orders.

**Objetivo:** definir critérios automáticos para avaliar os resultados.
Um threshold pode falhar mesmo quando os checks passam --- por exemplo,
quando a resposta é funcionalmente válida, mas demora mais do que o
limite de latência.

Na execução conjunta, os thresholds são configurados de acordo com a
suite. Os resultados de Orders têm um tratamento próprio devido aos
`503` intencionais. Por isso, a taxa global de `http_req_failed` deve
ser interpretada considerando a composição dos cenários executados.

### 3.5. Geração dinâmica de dados únicos

**Onde está:** `data/user.factory.js`, na função `gerarUsuario()`.

**Como foi aplicado:** a função combina `Date.now()` com um valor
aleatório para criar valores únicos para `name` e `email`. A
palavra-passe é definida pela factory.

O objeto gerado é utilizado no fluxo de cadastro através de
`cadastrarUsuario(usuario)`.

**Objetivo:** evitar reutilizar sempre os mesmos dados e reduzir
conflitos de cadastro durante as execuções dos testes.

### 3.6. Reaproveitamento de dados de outra request

**Onde está:** - `helpers/auth/post/login.js` --- função
`realizarLogin()`. - `tests/test.js` --- função `setup()` e execução do
cenário de Orders. - `helpers/orders/get/orders.js` --- função
`listarPedidos(token)`.

**Como foi aplicado:** o `setup()` realiza o login com as credenciais de
administrador e obtém o token JWT da resposta. Esse token é
disponibilizado aos cenários que precisam de autenticação e passado ao
helper `listarPedidos(token)`.

**Objetivo:** demonstrar o encadeamento entre requests: o resultado de
uma operação (login) é reutilizado numa operação seguinte (consulta de
encomendas), sem colocar o token diretamente no código do helper.

### 3.7. Variáveis de ambiente

**Onde está:** nos helpers e em `tests/test.js`, através de `__ENV`.

**Variáveis utilizadas:**

  -----------------------------------------------------------------------
  Variável                            Finalidade
  ----------------------------------- -----------------------------------
  `BASE_URL`                          Define o endereço base da API.
                                      Quando não é fornecida, os helpers
                                      utilizam `http://localhost:3000`.

  `TEST_SCENARIO`                     Seleciona o cenário individual a
                                      executar.

  `TEST_SUITE`                        Permite selecionar a execução da
                                      suite completa através do valor
                                      `all`.
  -----------------------------------------------------------------------

**Objetivo:** permitir alterar o endereço da API e selecionar o tipo de
execução sem modificar o código-fonte.

### 3.8. SharedArray e Data Driven Testing

**Onde está:** `tests/test.js`, através de `SharedArray` importado de
`k6/data`, com os dados de `data/products.json`.

**Como foi aplicado:** o ficheiro JSON é carregado uma vez e
disponibilizado aos VUs através de `SharedArray`. A seleção do produto
utiliza o índice da iteração do cenário
(`exec.scenario.iterationInTest`) módulo a quantidade de produtos
disponíveis.

**Objetivo:** separar os dados do código de teste e executar operações
com diferentes produtos, evitando manter toda a massa de dados
diretamente no cenário.

### 3.9. `setup()`

**Onde está:** `tests/test.js`, na função exportada `setup()`.

**Como foi aplicado:** antes da execução dos cenários que necessitam de
autenticação --- e na execução da suite completa --- é realizado o login
e obtido o token JWT. O valor retornado pelo `setup()` é disponibilizado
às funções de teste como dados de configuração da execução.

**Objetivo:** preparar previamente os dados necessários aos testes,
evitando repetir o login em cada iteração de Orders.

### 3.10. Métricas personalizadas

**Onde está:** `tests/test.js`, na definição da métrica
`orders_503_rate`, utilizando `Rate` de `k6/metrics`.

**Como foi aplicado:** a métrica contabiliza a proporção de respostas
HTTP `503` no endpoint `GET /orders`.

**Objetivo:** medir especificamente os erros simulados pelo perfil de
performance de Orders. Esta métrica complementa `http_req_failed`,
permitindo analisar separadamente a taxa de `503` deste endpoint.

### 3.11. Modelo fechado --- carga baseada em VUs

**Onde está:** `tests/test.js`, nos cenários que utilizam `constant-vus`
e `ramping-vus`.

**Como foi aplicado:** - `products_2vus`: 2 VUs constantes durante 10
segundos. - `cadastro_2vus`: 2 VUs constantes durante 10 segundos. -
`products_rampup_rampdown`: número de VUs variável através de stages.

**Objetivo:** avaliar o comportamento da API com um número definido de
utilizadores virtuais. Neste modelo, a taxa de pedidos resulta do tempo
de resposta e das pausas executadas pelo fluxo.

### 3.12. Modelo aberto --- taxa de chegada (RPS)

**Onde está:** `tests/test.js`, nos cenários que utilizam o executor
`constant-arrival-rate`.

**Como foi aplicado:** foram definidos cenários com taxas de chegada
fixas para os endpoints Products, Search e Orders.

**Objetivo:** controlar a taxa pretendida de chegada de iterações,
permitindo observar a resposta da API perante diferentes volumes de
pedidos por segundo.

## 4. Cenários implementados

Os cenários estão definidos em `scenariosConfig`, no ficheiro
`tests/test.js`.

  -------------------------------------------------------------------------------------------------
  Cenário                      Endpoint / fluxo         Executor                  Configuração
                                                                                  principal
  ---------------------------- ------------------------ ------------------------- -----------------
  `cadastro_2vus`              Cadastro de utilizador e `constant-vus`            2 VUs, 10 s
                               produto                                            

  `products_2vus`              `GET /products`          `constant-vus`            2 VUs, 10 s

  `products_35rps`             `GET /products`          `constant-arrival-rate`   35 RPS, 30 s

  `products_65rps`             `GET /products`          `constant-arrival-rate`   65 RPS, 30 s

  `products_rampup_rampdown`   `GET /products`          `ramping-vus`             0 → 5 → 10 → 0
                                                                                  VUs

  `search_35rps`               `GET /search/products`   `constant-arrival-rate`   35 RPS, 30 s

  `search_65rps`               `GET /search/products`   `constant-arrival-rate`   65 RPS, 30 s

  `orders_5rps`                `GET /orders`            `constant-arrival-rate`   5 RPS, 10 s

  `orders_35rps`               `GET /orders`            `constant-arrival-rate`   35 RPS, 30 s

  `orders_65rps`               `GET /orders`            `constant-arrival-rate`   65 RPS, 30 s

  `orders_100rps`              `GET /orders`            `constant-arrival-rate`   100 RPS, 30 s

  `orders_110rps`              `GET /orders`            `constant-arrival-rate`   110 RPS, 30 s
  -------------------------------------------------------------------------------------------------

Todos os cenários fazem parte da suite configurada para execução
conjunta. Os cenários de cadastro também são testes de performance; a
carga reduzida serve para validar esse fluxo dentro do projeto.

## 5. Endpoints avaliados e comportamento de performance esperado

Os perfis abaixo correspondem ao comportamento configurado na API
utilizada como sistema sob teste.

### `GET /products` --- latência gradual

  Carga global aproximada     Latência configurada
  ------------------------- ----------------------
  Até 30 RPS                                 50 ms
  31--60 RPS                                200 ms
  61--100 RPS                               800 ms
  Acima de 100 RPS                        2.500 ms

### `GET /search/products` --- latência abrupta

  Carga global aproximada     Latência configurada
  ------------------------- ----------------------
  Até 60 RPS                                 50 ms
  Acima de 60 RPS                         2.000 ms

### `GET /orders` --- erros graduais

  Carga global aproximada     Probabilidade configurada de HTTP 503
  ------------------------- ---------------------------------------
  Até 30 RPS                                                     0%
  31--60 RPS                                                    15%
  61--100 RPS                                                   30%
  Acima de 100 RPS                                              80%

As respostas `503` de Orders fazem parte do perfil intencional de
degradação da API. O teste mede essas respostas através de
`orders_503_rate`; não devem ser confundidas com falhas inesperadas do
script K6.

## 6. Como executar os testes

Executar os comandos a partir da raiz do projeto.

### Executar um cenário individual

Exemplo para Products com 2 VUs:

``` bash
k6 run -e TEST_SCENARIO=products_2vus tests/test.js
```

Exemplo para Orders com 35 RPS:

``` bash
k6 run -e TEST_SCENARIO=orders_35rps tests/test.js
```

### Executar a suite completa

``` bash
k6 inspect -e TEST_SUITE=all tests/test.js
```

O comando acima permite inspecionar a configuração da suite. Para
executar todos os cenários sequencialmente:

``` bash
mkdir -p reports

K6_WEB_DASHBOARD=true \
K6_WEB_DASHBOARD_EXPORT=reports/relatorio_performance.html \
k6 run -e TEST_SUITE=all tests/test.js
```

O relatório HTML é exportado para `reports/relatorio_performance.html`.

### Definir outro endereço para a API

``` bash
k6 run -e BASE_URL=http://localhost:3000 -e TEST_SCENARIO=products_2vus tests/test.js
```

Substituir o valor de `BASE_URL` pelo endereço pretendido, quando
necessário.

## 7. Cuidados na interpretação dos resultados

-   **Checks e thresholds medem coisas diferentes.** Um check pode
    passar porque a resposta tem o status esperado, enquanto o threshold
    de latência falha porque a resposta demorou demasiado.
-   **Os `503` de Orders são intencionais.** O endpoint foi configurado
    para devolver erros em determinadas faixas de carga. A métrica
    `orders_503_rate` permite acompanhar esse comportamento.
-   **A execução conjunta agrega métricas.** Os valores globais de
    `http_req_failed` e `http_req_duration` incluem vários cenários.
    Para comparar um endpoint e um nível de carga específicos, devem ser
    consultados também os resultados individuais.
-   **RPS pretendido e RPS efetivo podem diferir.** O executor
    `constant-arrival-rate` define a taxa de chegada pretendida, mas a
    taxa efetivamente alcançada depende da capacidade de execução e dos
    VUs disponíveis.

## 8. Resultado do trabalho

A implementação demonstra a utilização dos principais conceitos de
testes de performance solicitados: modelos fechado e aberto,
ramp-up/ramp-down, think time, checks, thresholds, dados dinâmicos,
reaproveitamento de token, variáveis de ambiente, `SharedArray`,
`setup()` e métricas personalizadas.

Os testes identificaram degradação de latência em `GET /products` e
`GET /search/products`, e respostas `503` intencionais em `GET /orders`
sob carga. Os resultados detalhados e as respetivas capturas estão
documentados no relatório de evidências do projeto.
