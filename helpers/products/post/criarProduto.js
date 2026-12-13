import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

export function cadastrarProduto(produto, token) {
    return http.post(`${baseUrl}/products`,
        JSON.stringify(produto),
        {
            headers: {

                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            }
        }
    )
}