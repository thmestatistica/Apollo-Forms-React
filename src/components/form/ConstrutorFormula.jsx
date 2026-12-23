import React, { useRef, useState } from 'react';
import {
    CONDITIONAL_CONSTANTS,
    getEffectiveQuestionType,
    getQuestionReference,
} from '../../utils/form/conditionalQuestions.js';

const TIPOS = {
    NUMERO_INT: 'Inteiro',
    NUMERO_FLOAT: 'Decimal',
    SELECAO_UNICA: 'Seleção única',
    SELECAO_MULTIPLA: 'Seleção múltipla',
};

import { parse } from 'mathjs';
import Alert from '@mui/material/Alert';

// valor = o que vai para a expressão; rotulo = o que aparece na tela
const OPERADORES = [
    ['+'], ['-', '−'], ['*', '×'], ['/', '÷'], ['('], [')'], [','],
    ['min(', 'MIN('], ['max(', 'MAX('], ['sum(', 'SOMA('],
    ['prod(', 'MULT('], ['sub(', 'SUB('], ['div(', 'DIV('],
].map(([valor, rotulo = valor]) => ({ tipo: 'op', valor, rotulo }));

const chip = 'rounded-lg border px-3 py-1.5 text-sm cursor-grab active:cursor-grabbing select-none focus-visible:outline-2 focus-visible:outline-apollo-200';
const chipPergunta = `${chip} border-apollo-600/40 bg-apollo-600/10 text-gray-800 font-semibold`;
const chipOperador = `${chip} border-gray-300 bg-white text-gray-700 font-mono`;

const formulaInvalida = (expressao) => expressao.split('\n').some((linha) => {
    try {
        return parse(linha).filter((no) => no.isOperatorNode && no.implicit).length > 0;
    } catch {
        return true; // erro de sintaxe, como parêntese sem fechar
    }
});

/**
 * Divide o campo em blocos. Três ou mais perguntas seguidas (na ordem do formulário),
 * ligadas sempre por "+" ou sempre por ",", formam um grupo.
 */
function agrupar(lista, ordem) {
    const posicao = (t) => (t?.tipo === 'pergunta' ? ordem.indexOf(t.id) : -1);
    const blocos = [];
    for (let i = 0; i < lista.length; i++) {
        let fim = i;
        const sep = lista[i + 1]?.valor;
        if (posicao(lista[i]) >= 0 && ['+', '-', '*', '/', ','].includes(sep)) {
            while (lista[fim + 1]?.valor === sep && posicao(lista[fim + 2]) === posicao(lista[fim]) + 1) fim += 2;
        }
        if (fim - i >= 4) {
            blocos.push({ inicio: i, fim, sep });
            i = fim;
        } else {
            blocos.push({ inicio: i, fim: i });
        }
    }
    return blocos;
}

/** Lista as regras que fazem a pergunta aparecer. */
function condicoesDe(pergunta, perguntas) {
    const ref = String(getQuestionReference(pergunta, `tmp_${perguntas.indexOf(pergunta) + 1}`));
    return perguntas.flatMap((origem, i) =>
        origem.tipo !== CONDITIONAL_CONSTANTS.CONDITIONAL_TYPE
            ? []
            : Object.entries(origem.metadados_pergunta?.condicoes ?? {})
                .filter(([, refs]) => refs.map(String).includes(ref))
                .map(([opcao]) => `Pergunta #${i + 1} = “${opcao}”`)
    );
}

const RESULTADO = { tipo: 'resultado', valor: 'resultado', rotulo: 'Resultado anterior' };
const campoSelect = 'rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm max-w-full';
const regraCompleta = (r, campos) => r.id && r.opcao && campos[r.key].length > 0;

/** Uma linha por etapa: a fórmula principal e uma por regra, onde "r" é o resultado anterior. */
function montarExpressao(campos, regras) {
    const linhas = [campos.base.map((t) => t.valor).join(' ')];
    for (const r of regras) {
        if (!regraCompleta(r, campos)) continue;
        const entao = campos[r.key].map((t) => (t.tipo === 'resultado' ? 'r' : t.valor)).join(' ');
        linhas[0] ||= '0';
        linhas.push(`se(opcao(p${r.id}, ${JSON.stringify(r.opcao)}), ${entao}, r)`);
    }
    return linhas.join('\n');
}

/** Caminho inverso de montarExpressao. Retorna null se o texto não puder ser aberto no construtor. */
export function lerExpressao(texto = '') {
    let uid = 0;
    const lerItens = (trecho) => {
        const partes = trecho.match(/(?:min|max|sum|prod|sub|div)\(|p\d+|r|\d+(?:\.\d+)?|[-+*/(),]/g) ?? [];
        if (partes.join('') !== trecho.replace(/\s/g, '')) return null;
        return partes.map((parte) => {
            let item = OPERADORES.find((o) => o.valor === parte);
            if (parte === 'r') item = RESULTADO;
            else if (/^p\d+$/.test(parte)) item = { tipo: 'pergunta', valor: parte, id: Number(parte.slice(1)) };
            else if (!item) item = { tipo: 'numero', valor: parte };
            return { ...item, uid: ++uid };
        });
    };

    const [primeira, ...demais] = texto.split('\n');
    const campos = { base: lerItens(primeira) };
    const regras = [];
    for (const linha of demais) {
        const m = linha.match(/^se\(opcao\(p(\d+), ("(?:[^"\\]|\\.)*")\), (.*), r\)$/);
        if (!m) return null;
        const key = `regra${++uid}`;
        campos[key] = lerItens(m[3]);
        regras.push({ key, id: m[1], opcao: JSON.parse(m[2]) });
    }
    return Object.values(campos).includes(null) ? null : { campos, regras, ultimoUid: uid };
}

/**
 * @param {object[]} perguntas  Perguntas normalizadas do formulário
 * @param {(expressao: string) => void} [onChange]
 * @param {string} [expressaoInicial]  Cálculo já salvo
 */
export default function ConstrutorFormula({ perguntas, onChange, expressaoInicial }) {
    const [inicial] = useState(() => lerExpressao(expressaoInicial) ?? { campos: { base: [] }, regras: [], ultimoUid: 0 });
    const [{ campos, regras }, setFormula] = useState(inicial);
    const [ativo, setAtivo] = useState('base'); // campo que recebe os cliques
    const [abertos, setAbertos] = useState([]); // grupos expandidos, pelo uid do primeiro item
    const [popup, setPopup] = useState(null);
    const [numero, setNumero] = useState('');
    const [alvo, setAlvo] = useState(null); // onde o item arrastado vai cair
    const arrastado = useRef(null);
    const proximoUid = useRef(inicial.ultimoUid);

    const disponiveis = perguntas
        .map((p, i) => ({ ...p, numero: i + 1, tipoEfetivo: getEffectiveQuestionType(p), original: p }))
        .filter((p) => !p.inativa && TIPOS[p.tipoEfetivo]);

    const atualizar = (novosCampos, novasRegras = regras) => {
        setFormula({ campos: novosCampos, regras: novasRegras });
        onChange?.(montarExpressao(novosCampos, novasRegras));
    };

    const inserir = ({ origem, ...item }, destino = ativo, posicao = campos[destino].length) => {
        if (item.tipo === 'resultado' && destino === 'base') return;
        const novos = { ...campos };
        let indice = posicao;
        if (origem) {
            const antes = novos[origem].findIndex((t) => t.uid === item.uid);
            if (origem === destino && antes < posicao) indice -= 1;
            novos[origem] = novos[origem].filter((t) => t.uid !== item.uid);
        }
        const lista = [...novos[destino]];
        lista.splice(indice, 0, { ...item, uid: item.uid ?? ++proximoUid.current });
        atualizar({ ...novos, [destino]: lista });
    };

    const moverGrupo = ({ origem, grupo }, destino, posicao) => {
        const uids = new Set(grupo.map((t) => t.uid));
        const antes = origem === destino ? campos[destino].slice(0, posicao).filter((t) => uids.has(t.uid)).length : 0;
        const novos = { ...campos, [origem]: campos[origem].filter((t) => !uids.has(t.uid)) };
        const lista = [...novos[destino]];
        lista.splice(posicao - antes, 0, ...grupo);
        atualizar({ ...novos, [destino]: lista });
    };

    // No mesmo campo, o item assume o lugar do bloco sobre o qual foi solto.
    // Vindo de fora, entra antes ou depois conforme o lado.
    const posicaoSobre = (e, key, inicio, fim) => {
        const item = arrastado.current;
        if (item?.origem === key) {
            const uid = (item.grupo?.[0] ?? item).uid;
            return campos[key].findIndex((t) => t.uid === uid) < inicio ? fim + 1 : inicio;
        }
        const r = e.currentTarget.getBoundingClientRect();
        return e.clientX < r.left + r.width / 2 ? inicio : fim + 1;
    };

    const apontar = (e, key, posicao) => {
        e.preventDefault();
        e.stopPropagation();
        if (alvo?.key !== key || alvo.posicao !== posicao) setAlvo({ key, posicao });
    };

    const marca = (key, inicio, fim) => {
        if (alvo?.key !== key) return '';
        if (alvo.posicao === inicio) return 'border-l-4 border-l-apollo-600';
        return alvo.posicao === fim + 1 ? 'border-r-4 border-r-apollo-600' : '';
    };

    const soltar = (e, destino, posicao) => {
        e.preventDefault();
        e.stopPropagation();
        setAlvo(null);
        const item = arrastado.current;
        if (item?.grupo) moverGrupo(item, destino, posicao);
        else if (item) inserir(item, destino, posicao);
        arrastado.current = null;
    };

    const adicionarRegra = () => {
        const key = `regra${++proximoUid.current}`;
        atualizar({ ...campos, [key]: [] }, [...regras, { key, id: '', opcao: '' }]);
        setAtivo(key);
    };

    const mudarRegra = (key, mudanca) =>
        atualizar(campos, regras.map((r) => (r.key === key ? { ...r, ...mudanca } : r)));

    const removerRegra = (key) => {
        const { [key]: _, ...resto } = campos;
        atualizar(resto, regras.filter((r) => r.key !== key));
        setAtivo('base');
    };

    const arrastavel = (item) => ({
        draggable: true,
        onDragStart: (e) => {
            e.dataTransfer.setData('text/plain', item.valor ?? 'grupo'); // exigido pelo Firefox
            arrastado.current = item;
            setPopup(null);
        },
        onDragEnd: () => { arrastado.current = null; setAlvo(null); },
    });

    const comPopup = (pergunta) => {
        const abrir = (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const acima = r.bottom > window.innerHeight / 2;
            setPopup({
                pergunta,
                style: {
                    left: Math.max(8, Math.min(r.left, window.innerWidth - 328)),
                    ...(acima ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 }),
                },
            });
        };
        const fechar = () => setPopup(null);
        return { onMouseEnter: abrir, onFocus: abrir, onMouseLeave: fechar, onBlur: fechar };
    };

    const itemPergunta = (p) => ({ tipo: 'pergunta', valor: `p${p.id}`, id: p.id });
    const rotuloPergunta = (p) => `Pergunta #${p.numero} (${TIPOS[p.tipoEfetivo]})`;

    const adicionarNumero = () => {
        const n = Number(numero.replace(',', '.'));
        if (numero.trim() === '' || !Number.isFinite(n)) return;
        inserir({ tipo: 'numero', valor: String(n) });
        setNumero('');
    };

    const deSelecao = disponiveis.filter((p) => p.tipoEfetivo.startsWith('SELECAO'));

    const renderCampo = (key, rotulo) => (
        <div
            role="group"
            aria-label={rotulo}
            onClick={() => setAtivo(key)}
            onDragOver={(e) => apontar(e, key, campos[key].length)}
            onDrop={(e) => soltar(e, key, campos[key].length)}
            className={`min-h-20 flex flex-wrap content-start items-center gap-2 rounded-xl border-2 border-dashed p-4 ${ativo === key ? 'border-apollo-200/30 bg-apollo-200/5' : 'border-gray-300 bg-gray-50'}`}
        >
            {campos[key].length === 0 && <span className="text-sm text-gray-400">Solte os itens aqui</span>}
            {agrupar(campos[key], disponiveis.map((d) => d.id)).flatMap(({ inicio, fim, sep }) => {
                const grupo = campos[key].slice(inicio, fim + 1);
                const uid = grupo[0].uid;
                const aberto = abertos.includes(uid);
                const alternar = () => setAbertos(aberto ? abertos.filter((u) => u !== uid) : [...abertos, uid]);

                if (grupo.length > 1 && !aberto) {
                    const [primeira, ultima] = [grupo[0], grupo[grupo.length - 1]]
                        .map((t) => rotuloPergunta(disponiveis.find((d) => d.id === t.id)));
                    return (
                        <span key={`grupo${uid}`} className={`${chipPergunta} flex flex-wrap items-center gap-2 ${marca(key, inicio, fim)}`}
                            {...arrastavel({ origem: key, grupo })}
                            onDragOver={(e) => apontar(e, key, posicaoSobre(e, key, inicio, fim))}
                            onDrop={(e) => soltar(e, key, posicaoSobre(e, key, inicio, fim))}>
                            <button type="button" onClick={alternar} title="Mostrar todas as perguntas" className="cursor-pointer">
                                {primeira} {sep} … {sep} {ultima}
                            </button>
                            <button type="button" aria-label="Remover grupo" className="text-gray-400 hover:text-red-600 cursor-pointer"
                                onClick={() => atualizar({ ...campos, [key]: campos[key].filter((t) => !grupo.includes(t)) })}>
                                ×
                            </button>
                        </span>
                    );
                }

                const chips = grupo.map((item, n) => {
                    const i = inicio + n;
                    const p = item.tipo === 'pergunta' ? disponiveis.find((d) => d.id === item.id) : null;
                    return (
                        <span key={item.uid} className={`${p ? chipPergunta : chipOperador} flex items-center gap-2 ${marca(key, i, i)}`}
                            {...arrastavel({ ...item, origem: key })} {...(p ? comPopup(p) : {})}
                            onDragOver={(e) => apontar(e, key, posicaoSobre(e, key, i, i))}
                            onDrop={(e) => soltar(e, key, posicaoSobre(e, key, i, i))}>
                            {p ? rotuloPergunta(p) : item.rotulo ?? item.valor}
                            <button type="button" aria-label="Remover item" className="text-gray-400 hover:text-red-600 cursor-pointer"
                                onClick={() => {
                                    setPopup(null);
                                    atualizar({ ...campos, [key]: campos[key].filter((t) => t.uid !== item.uid) });
                                }}>
                                ×
                            </button>
                        </span>
                    );
                });

                return grupo.length > 1
                    ? [...chips, (
                        <button key={`recolher${uid}`} type="button" onClick={alternar}
                            className="text-sm text-gray-500 underline cursor-pointer">
                            Recolher
                        </button>
                    )]
                    : chips;
            })}
        </div>
    );

    const condicoes = popup ? condicoesDe(popup.pergunta.original, perguntas) : [];

    return (
        <div className="flex flex-col gap-5 pt-6 border-t border-gray-100">
            <div>
                <h2 className="text-lg font-bold text-gray-800">Fórmula do cálculo</h2>
                <p className="text-sm text-gray-500">Arraste os itens para o campo, ou clique para adicionar no final.</p>
            </div>

            <div className="flex flex-wrap gap-2">
                {disponiveis.map((p) => (
                    <button key={p.id} type="button" className={chipPergunta}
                        {...arrastavel(itemPergunta(p))} {...comPopup(p)}
                        onClick={() => inserir(itemPergunta(p))}>
                        {rotuloPergunta(p)}
                    </button>
                ))}
                {disponiveis.length === 0 && (
                    <p className="text-sm text-gray-500">Este formulário não tem perguntas numéricas ou de seleção ativas.</p>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {OPERADORES.map((op) => (
                    <button key={op.valor} type="button" className={chipOperador}
                        {...arrastavel(op)} onClick={() => inserir(op)}>
                        {op.rotulo}
                    </button>
                ))}
                <input inputMode="decimal" value={numero} placeholder="Número" aria-label="Número fixo"
                    onChange={(e) => setNumero(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && adicionarNumero()}
                    className="w-28 rounded-lg border border-gray-300 px-3 py-1.5 text-sm" />
                <button type="button" onClick={adicionarNumero} className="text-sm font-semibold text-gray-700 cursor-pointer">
                    Adicionar número
                </button>
            </div>

            <h3 className="font-semibold text-gray-800">Fórmula principal</h3>
            {renderCampo('base', 'Fórmula principal')}

            {regras.map((r, n) => {
                const escolhida = deSelecao.find((p) => String(p.id) === r.id);
                return (
                    <div key={r.key} className="flex flex-col gap-3 rounded-xl border border-gray-200 p-4">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                            <span className="font-semibold text-gray-800">Regra {n + 1}: se</span>
                            <select aria-label="Pergunta" className={campoSelect} value={r.id}
                                onChange={(e) => mudarRegra(r.key, { id: e.target.value, opcao: '' })}>
                                <option value="">Escolha a pergunta</option>
                                {deSelecao.map((p) => <option key={p.id} value={p.id}>#{p.numero} {p.texto}</option>)}
                            </select>
                            <span>{escolhida?.tipoEfetivo === 'SELECAO_MULTIPLA' ? 'incluir' : 'for'}</span>
                            <select aria-label="Opção" className={campoSelect} value={r.opcao} disabled={!escolhida}
                                onChange={(e) => mudarRegra(r.key, { opcao: e.target.value })}>
                                <option value="">Escolha a opção</option>
                                {escolhida?.opcoes.map((o) => <option key={o.valor} value={o.label}>{o.label}</option>)}
                            </select>
                            <span>o resultado passa a ser</span>
                            <button type="button" onClick={() => removerRegra(r.key)}
                                className="ml-auto text-red-600 cursor-pointer">
                                Remover regra
                            </button>
                        </div>
                        {renderCampo(r.key, `Regra ${n + 1}`)}
                        <button type="button" {...arrastavel(RESULTADO)} onClick={() => inserir(RESULTADO, r.key)}
                            className={`${chipOperador} self-start`}>
                            {RESULTADO.rotulo}
                        </button>
                        {!regraCompleta(r, campos) && (
                            <p className="text-sm text-amber-700">Regra incompleta: ainda não entra no cálculo.</p>
                        )}
                    </div>
                );
            })}

            {deSelecao.length > 0 && (
                <button type="button" onClick={adicionarRegra}
                    className="self-start rounded-lg bg-apollo-200 px-4 py-2 text-sm font-bold text-white cursor-pointer">
                    Adicionar regra condicional
                </button>
            )}

            <p className="text-sm text-gray-500 wrap-break-word whitespace-pre-line">
                Expressão: <code className="text-gray-800">{montarExpressao(campos, regras) || '—'}</code>
            </p>

            {formulaInvalida(montarExpressao(campos, regras)) && (
                <Alert severity="error">Fórmula inválida: verifique vírgulas, operadores e parênteses. A conta poderá ser salva porém <span className='font-bold'>NÃO SERÁ EXECUTADA</span> no envio de respostas.</Alert>
            )}

            {popup && (
                <div role="tooltip" style={popup.style}
                    className="fixed z-50 w-100 max-h-72 overflow-hidden pointer-events-none rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-xl">
                    <p className="font-bold text-gray-800">{popup.pergunta.texto}</p>
                    <p className="text-gray-600">ID: {popup.pergunta.id}</p>
                    <p className="text-gray-500">
                        {TIPOS[popup.pergunta.tipoEfetivo]}, {popup.pergunta.obrigatoria ? 'obrigatória' : 'opcional'}
                    </p>
                    {popup.pergunta.metadados_pergunta?.help && (
                        <p className="mt-2 text-gray-600">{popup.pergunta.metadados_pergunta.help}</p>
                    )}
                    {popup.pergunta.tipo === CONDITIONAL_CONSTANTS.CONDITIONED_TYPE && (
                        <p className="mt-2 text-amber-800">
                            Condicionada{condicoes.length ? `: aparece se ${condicoes.join(' ou ')}` : ''}
                        </p>
                    )}
                    {popup.pergunta.tipoEfetivo.startsWith('SELECAO') && (
                        <ul className="mt-2 list-disc pl-5 text-gray-700">
                            {popup.pergunta.opcoes.map((o) => <li key={o.valor}>{o.label}</li>)}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}