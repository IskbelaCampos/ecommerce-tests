import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000'

export function cadastrarUsuario(usuario) {
    return http.post(`${baseUrl}/auth/register`,
        JSON.stringify(usuario),
        {
            headers: {

                'Content-Type': 'application/json'
            }
        }
    )
}