
export const closedModel = {
    stages: [
        { duration: '30s', target: 5 },  // Ramp-up
        { duration: '1m', target: 10 },  // Aumento de carga
        { duration: '1m', target: 10 },  // Sustentação
        { duration: '30s', target: 0 },  // Ramp-down
    ],

    thresholds: {
        http_req_failed: ['rate<0.05'],
        http_req_duration: ['p(95)<1000'],
    },
};

export const openModel = {
    scenarios: {
        open_load: {
            executor: 'constant-arrival-rate',
            rate: 10,
            timeUnit: '1s',
            duration: '2m',
            preAllocatedVUs: 5,
        },
    },

    thresholds: {
        http_req_failed: ['rate<0.05'],
        http_req_duration: ['p(95)<1000'],
    },
};
