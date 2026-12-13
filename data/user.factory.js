import exec from 'k6/execution';

export function gerarUsuario() {
    const id = `${exec.vu.idInTest}_${exec.vu.idInInstance}_${Date.now()}`;

    return {
        name: `usuario_${id}`,
        email: `usuario_${id}@teste.com`,
        password: 'Teste@12345'
    };
}
