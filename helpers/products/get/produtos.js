import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export function listarProdutos(params = '') {
    return http.get(`${baseUrl}/products${params}`);
}
