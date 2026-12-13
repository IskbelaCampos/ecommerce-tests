
import exec from 'k6/execution';
import { sleep, check } from 'k6';
import { SharedArray } from 'k6/data';
import { gerarUsuario } from '../data/user.factory.js';
import { cadastrarUsuario } from '../helpers/auth/post/register.js';
import { realizarLogin } from '../helpers/auth/post/login.js';
import { cadastrarProduto } from '../helpers/products/post/criarProduto.js';
import { listarProdutos } from '../helpers/products/get/produtos.js';
import { pesquisarProdutos } from '../helpers/search/products.js';
import { listarPedidos } from '../helpers/orders/get/orders.js'
import { Rate } from 'k6/metrics';


// --------------------------------------------------
// DADOS
// --------------------------------------------------

const produtos = new SharedArray('produtos', function () {
    return JSON.parse(open('../data/products.json'));
});

const orders503Rate = new Rate('orders_503_rate');

// --------------------------------------------------
// CENÁRIOS DE EXECUÇÃO
// --------------------------------------------------

const scenariosConfig = {

  // Cadastro de utilizador e produto
cadastro_2vus: {
    executor: 'constant-vus',
    vus: 2,
    duration: '10s',
    exec: 'testCadastro',
},

    // GET /products - carga inicial
    products_2vus: {
        executor: 'constant-vus',
        vus: 2,
        duration: '10s',
        exec: 'testProducts',
    },

    // GET /products - 35 RPS
    products_35rps: {
        executor: 'constant-arrival-rate',
        rate: 35,
        timeUnit: '1s',
        duration: '30s',
        preAllocatedVUs: 10,
        maxVUs: 20,
        exec: 'testProducts',
    },

    // GET /products - 65 RPS
    products_65rps: {
        executor: 'constant-arrival-rate',
        rate: 65,
        timeUnit: '1s',
        duration: '30s',
        preAllocatedVUs: 60,
        maxVUs: 80,
        exec: 'testProducts',
    },

// GET /products - rampup_rampdown
    products_rampup_rampdown: {
    executor: 'ramping-vus',
    startVUs: 0,
    stages: [
        { duration: '10s', target: 5 },
        { duration: '20s', target: 10 },
        { duration: '10s', target: 0 },
    ],
    exec: 'testProducts',
},

    // GET /search/products - 35 RPS
    search_35rps: {
        executor: 'constant-arrival-rate',
        rate: 35,
        timeUnit: '1s',
        duration: '30s',
        preAllocatedVUs: 10,
        maxVUs: 20,
        exec: 'testSearchProducts',
    },

    // GET /search/products - 65 RPS
    search_65rps: {
        executor: 'constant-arrival-rate',
        rate: 65,
        timeUnit: '1s',
        duration: '30s',
        preAllocatedVUs: 140,
        maxVUs: 160,
        exec: 'testSearchProducts',
    },

// GET /orders/orders - 5 RPS
orders_5rps: {
    executor: 'constant-arrival-rate',
    rate: 5,
    timeUnit: '1s',
    duration: '10s',
    preAllocatedVUs: 2,
    maxVUs: 5,
    exec: 'testOrders',
},

// GET /orders/orders - 35 RPS
orders_35rps: {
    executor: 'constant-arrival-rate',
    rate: 35,
    timeUnit: '1s',
    duration: '30s',
    preAllocatedVUs: 10,
    maxVUs: 20,
    exec: 'testOrders',
},

// GET /orders/orders - 65 RPS
orders_65rps: {
    executor: 'constant-arrival-rate',
    rate: 65,
    timeUnit: '1s',
    duration: '30s',
    preAllocatedVUs: 60,
    maxVUs: 80,
    exec: 'testOrders',
},

// GET /orders/orders - 100 RPS
orders_100rps: {
    executor: 'constant-arrival-rate',
    rate: 100,
    timeUnit: '1s',
    duration: '30s',
    preAllocatedVUs: 100,
    maxVUs: 130,
    exec: 'testOrders',
},

// GET /orders/orders - 110 RPS
orders_110rps: {
    executor: 'constant-arrival-rate',
    rate: 110,
    timeUnit: '1s',
    duration: '30s',
    preAllocatedVUs: 120,
    maxVUs: 150,
    exec: 'testOrders',
},
};

// --------------------------------------------------
// EXECUÇÃO GLOBAL SEQUENCIAL
// --------------------------------------------------

const suiteOrder = [
    'cadastro_2vus',
    'products_2vus',
    'products_35rps',
    'products_65rps',
    'products_rampup_rampdown',
    'search_35rps',
    'search_65rps',
    'orders_5rps',
    'orders_35rps',
    'orders_65rps',
    'orders_100rps',
    'orders_110rps',
];

const scenarioDurations = {
    cadastro_2vus: 10,
    products_2vus: 10,
    products_35rps: 30,
    products_65rps: 30,
    products_rampup_rampdown: 40,
    search_35rps: 30,
    search_65rps: 30,
    orders_5rps: 10,
    orders_35rps: 30,
    orders_65rps: 30,
    orders_100rps: 30,
    orders_110rps: 30,
};

const suiteScenarios = {};

let startTime = 0;

for (const scenarioName of suiteOrder) {
    suiteScenarios[scenarioName] = {
        ...scenariosConfig[scenarioName],
        startTime: `${startTime}s`,
        gracefulStop: '5s',
    };

    startTime += scenarioDurations[scenarioName] + 5;
}

// --------------------------------------------------
// SELEÇÃO DO CENÁRIO
// --------------------------------------------------

const selectedScenario = __ENV.TEST_SCENARIO;

if (selectedScenario && !scenariosConfig[selectedScenario]) {
    throw new Error(`Cenário não encontrado: ${selectedScenario}`);
}

// --------------------------------------------------
// CONFIGURAÇÕES DO K6
// --------------------------------------------------

const runAll = __ENV.TEST_SUITE === 'all';

export const options = runAll
    ? {
        scenarios: suiteScenarios,
        thresholds: {
            checks: ['rate>0.99'],

            // Os 503 de /orders são intencionais.
            orders_503_rate: ['rate<0.90'],

            // Verifica falhas HTTP nos cenários sem 503 esperado.
            'http_req_failed{scenario:cadastro_2vus}': ['rate<0.01'],
            'http_req_failed{scenario:products_2vus}': ['rate<0.01'],
            'http_req_failed{scenario:products_35rps}': ['rate<0.01'],
            'http_req_failed{scenario:products_65rps}': ['rate<0.01'],
            'http_req_failed{scenario:products_rampup_rampdown}': ['rate<0.01'],
            'http_req_failed{scenario:search_35rps}': ['rate<0.01'],
            'http_req_failed{scenario:search_65rps}': ['rate<0.01'],
        },
    }
    : selectedScenario
        ? {
            scenarios: {
                [selectedScenario]: scenariosConfig[selectedScenario],
            },
            thresholds: selectedScenario.startsWith('orders_')
                ? {
                    checks: ['rate>0.99'],
                    http_req_duration: ['avg<400'],
                    orders_503_rate: ['rate<0.90'],
                }
                : {
                    http_req_failed: ['rate<0.01'],
                    http_req_duration: ['avg<400'],
                    checks: ['rate>0.99'],
                },
        }
        : {
            vus: 2,
            duration: '5s',
            thresholds: {
                http_req_failed: ['rate<0.01'],
                http_req_duration: ['avg<400'],
                checks: ['rate>0.99'],
            },
        };


// --------------------------------------------------
// SETUP - LOGIN
// --------------------------------------------------

export function setup() {
    if (!selectedScenario || selectedScenario.startsWith('orders_')) {
    let resLogin = realizarLogin("admin@ecommerce.local", "123456");
    return resLogin.json('token');
    }
}


// --------------------------------------------------
// TESTE GERAL - CADASTRO DE UTILIZADOR E PRODUTO
// --------------------------------------------------

export function testCadastro(data) {

    // Cadastrar utilizador
    const usuario = gerarUsuario();
    const resCadastroUsuario = cadastrarUsuario(usuario);

    check(resCadastroUsuario, {
        "status is 201": (res) => res.status === 201
    });

    sleep(1);

    // Cadastrar produto
    const indice = exec.scenario.iterationInTest % produtos.length;
    const produto = produtos[indice];

    const resCadastrarProduto = cadastrarProduto(produto, data);

    check(resCadastrarProduto, {
        'Produto cadastrado com sucesso': (res) => res.status === 201
    });
}
export default testCadastro;

// --------------------------------------------------
// GET /products
// --------------------------------------------------

export function testProducts() {
    const res = listarProdutos();

    check(res, {
        'GET /products - status 200': (r) => r.status === 200,
    });
}


// --------------------------------------------------
// GET /search/products
// --------------------------------------------------

export function testSearchProducts() {
    const res = pesquisarProdutos();

    check(res, {
        'GET /search/products - status 200': (r) => r.status === 200,
    });
}


// --------------------------------------------------
// GET orders
// --------------------------------------------------
export function testOrders(data) {
    const res = listarPedidos(data);

    orders503Rate.add(res.status === 503);

    check(res, {
        'GET /orders - status esperado (200 ou 503)': (r) =>
            r.status === 200 || r.status === 503,
    });
}