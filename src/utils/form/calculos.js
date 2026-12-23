import { parse } from 'mathjs';

const funcoes = {
    se: (condicao, entao, senao) => (condicao ? entao : senao),
    opcao: (resposta, alvo) => Number([resposta].flat().includes(alvo)),
    sub: (...valores) => valores.reduce((a, b) => a - b),
    div: (...valores) => valores.reduce((a, b) => a / b),
};
const FUNCOES = new Set([...Object.keys(funcoes), 'min', 'max', 'sum', 'prod']);
const OPERADORES = new Set(['add', 'subtract', 'multiply', 'divide', 'unaryMinus', 'unaryPlus', 'equal']);

function permitido(no, caminho) {
    if (caminho === 'fn') return true;
    switch (no.type) {
        case 'ConstantNode':
        case 'ParenthesisNode': return true;
        case 'SymbolNode': return /^([pt]\d+|r)$/.test(no.name);
        case 'OperatorNode': return OPERADORES.has(no.fn) && !no.implicit;
        case 'FunctionNode': return no.fn.type === 'SymbolNode' && FUNCOES.has(no.fn.name);
        default: return false;
    }
}

export function calcularEscore(expressao, respostas) {
    if (expressao.length > 10000) throw new Error('Expressão longa demais.');

    return expressao.split('\n').reduce((anterior, original) => {
        // nas regras, opcao() compara o texto: opcao(p7, ...) passa a ler t7
        const linha = original.replace(/opcao\(\s*p(\d+)/g, 'opcao(t$1');
        const escopo = { ...respostas, ...funcoes, r: anterior };
        // pergunta sem resposta deixa a condição falsa
        for (const [, id] of linha.matchAll(/opcao\(t(\d+)/g)) escopo[`t${id}`] ??= '';

        const arvore = parse(linha);
        arvore.traverse((no, caminho) => {
            if (!permitido(no, caminho)) throw new Error(`Item não permitido: ${no.toString()}`);
        });

        const resultado = arvore.compile().evaluate(escopo);
        if (!Number.isFinite(resultado)) {
            throw new Error('Resultado inválido: verifique divisões por zero e respostas vazias.');
        }
        return resultado;
    }, 0);
}