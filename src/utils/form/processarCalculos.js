import { listar_calculos_scores } from '../../api/calculos/calculos_utils.js';
import { calcularEscore } from './calculos.js';

/** Mesma convenção das escalas atuais: "4 - Independente" vale 4. */
const paraNumero = (valor) => {
    const achado = String(valor).replace(',', '.').match(/^\s*-?\d+(\.\d+)?|\d+(\.\d+)?/);
    return achado ? Number(achado[0]) : NaN;
};

export function montarVariaveis(respostasPorId) {
    const variaveis = {};
    for (const [id, resposta] of Object.entries(respostasPorId)) {
        const lista = [resposta].flat().filter((v) => v !== '' && v != null && typeof v !== 'object');
        if (!lista.length) continue;

        variaveis[`t${id}`] = lista.map(String);
        const numeros = lista.map(paraNumero);
        // seleção múltipla: soma os pontos das opções marcadas
        if (numeros.every(Number.isFinite)) variaveis[`p${id}`] = numeros.reduce((a, b) => a + b, 0);
    }
    return variaveis;
}

/** Executa os cálculos ativos do formulário. Cada um vira um escore com o nome do cálculo. */
export async function processarCalculos(formularioId, respostasPorId) {
    const calculos = await listar_calculos_scores(formularioId, true);
    const variaveis = montarVariaveis(respostasPorId);
    const escores = [];
    const falhas = [];

    for (const { nome, expressao } of calculos) {
        try {
            escores.push({
                resultado: calcularEscore(expressao, variaveis),
                descricao: nome,
                nome_curto: nome,
                doi: 'Sem referência',
                calculo: expressao,
                calculo_processado: '',
                interpretacao: '',
            });
        } catch (err) {
            console.error(`Erro no cálculo "${nome}":`, err);
            falhas.push(nome);
        }
    }

    return { temCalculos: calculos.length > 0, escores, falhas };
}