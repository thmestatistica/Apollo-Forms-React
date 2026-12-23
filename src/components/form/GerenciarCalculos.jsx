import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import { parse } from 'mathjs';
import ConstrutorFormula, { lerExpressao } from './ConstrutorFormula.jsx';
import { atualizar_calculo_score, criar_calculo_score } from '../../api/calculos/calculos_utils.js';
import { FaExclamationTriangle } from "react-icons/fa";

const CAMPOS = ['nome', 'expressao', 'ativa'];
const extrair = (c) => ({ nome: c.nome.trim(), expressao: c.expressao, ativa: c.ativa });

/** Somente os campos que mudaram desde o último salvamento (todos, se o cálculo for novo). */
function mudancas(c) {
    const atual = extrair(c);
    return Object.fromEntries(CAMPOS.filter((k) => atual[k] !== c.salvo?.[k]).map((k) => [k, atual[k]]));
}

function problema(c) {
    if (!c.nome.trim()) return 'dê um nome ao cálculo';
    if (!c.expressao.trim()) return 'a fórmula está vazia';
    try {
        c.expressao.split('\n').forEach((linha) => parse(linha));
    } catch {
        return 'a fórmula está incompleta ou tem um operador fora do lugar';
    }
    return null;
}

export default function GerenciarCalculos({ formularioId, perguntas, calculosIniciais }) {
    const [calculos, setCalculos] = useState(() =>
        calculosIniciais.map((c) => ({ ...c, chave: `id${c.id}`, salvo: extrair(c) }))
    );
    const [selecionado, setSelecionado] = useState(() => calculos[0]?.chave);
    const [salvando, setSalvando] = useState(false);
    const [aviso, setAviso] = useState(null);

    const pendentes = calculos.filter((c) => Object.keys(mudancas(c)).length > 0);

    const mudar = (chave, mudanca) => {
        setAviso(null);
        setCalculos((lista) => lista.map((c) => (c.chave === chave ? { ...c, ...mudanca } : c)));
    };

    const novo = () => {
        const chave = `novo${Date.now()}`;
        setCalculos((lista) => [...lista, { chave, nome: '', expressao: '', ativa: true, salvo: null }]);
        setSelecionado(chave);
    };

    const descartar = (chave) => {
        const resto = calculos.filter((c) => c.chave !== chave);
        setCalculos(resto);
        setSelecionado(resto[0]?.chave);
    };

    const salvar = async () => {
        const invalido = pendentes.find(problema);
        if (invalido) {
            setSelecionado(invalido.chave);
            setAviso({ tipo: 'error', texto: `${invalido.nome || 'Cálculo sem nome'}: ${problema(invalido)}.` });
            return;
        }

        setSalvando(true);
        setAviso(null);
        const falhas = [];
        for (const c of pendentes) {
            const enviado = extrair(c);
            const res = c.id
                ? await atualizar_calculo_score(c.id, mudancas(c))
                : await criar_calculo_score({ formulario_id: formularioId, ...enviado });

            if (!res.ok) {
                falhas.push(enviado.nome);
                continue;
            }
            // guarda o id para que o próximo salvamento atualize em vez de criar de novo
            setCalculos((lista) => lista.map((item) =>
                item.chave === c.chave ? { ...item, id: item.id ?? res.data.id, salvo: enviado } : item
            ));
        }
        setSalvando(false);
        setAviso(falhas.length
            ? { tipo: 'error', texto: `Não foi possível salvar: ${falhas.join(', ')}. Tente novamente.` }
            : { tipo: 'success', texto: 'Cálculos salvos.' });
    };

    return (
        <div className="flex flex-col gap-4 pt-6 border-t border-gray-100">
            <div className="flex flex-wrap gap-2">
                {calculos.map((c) => (
                    <button key={c.chave} type="button" onClick={() => setSelecionado(c.chave)}
                        className={`rounded-lg border px-3 py-1.5 text-sm cursor-pointer ${c.chave === selecionado ? 'border-apollo-200 bg-apollo-200/10 font-bold' : 'border-gray-300'} ${c.ativa ? '' : 'opacity-50'}`}>
                        {c.nome || 'Sem nome'}{Object.keys(mudancas(c)).length > 0 && ' (não salvo)'}
                    </button>
                ))}
                <button type="button" onClick={novo} className="text-sm font-semibold text-gray-700 cursor-pointer">
                    + Novo cálculo
                </button>
            </div>

            {calculos.map((c) => (
                <div key={c.chave} hidden={c.chave !== selecionado} className="flex flex-col gap-4">
                    <span className='text-slate-400 text-sm flex gap-2 items-center'><FaExclamationTriangle />Tenha cuidado ao alterar o nome de uma escala ja cadastrada, esse campo define algumas regras no Apollo Results (Caso algo seja alterado, por favor, avise a equipe de TI da THM)</span>
                    <div className="flex flex-wrap items-center gap-4">
                        <input value={c.nome} placeholder="Nome da escala" aria-label="Nome da escala"
                            onChange={(e) => mudar(c.chave, { nome: e.target.value })}
                            className="grow max-w-md rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={c.ativa}
                                onChange={(e) => mudar(c.chave, { ativa: e.target.checked })} />
                            Ativo
                        </label>
                        {!c.id && (
                            <button type="button" onClick={() => descartar(c.chave)} disabled={salvando}
                                className="text-sm text-red-600 cursor-pointer disabled:opacity-40">
                                Descartar
                            </button>
                        )}
                    </div>

                    {c.salvo && !lerExpressao(c.salvo.expressao) ? (
                        <Alert severity="warning">
                            Esta fórmula não pode ser aberta no construtor: <code>{c.expressao}</code>
                        </Alert>
                    ) : (
                        <ConstrutorFormula perguntas={perguntas} expressaoInicial={c.expressao}
                            onChange={(expressao) => mudar(c.chave, { expressao })} />
                    )}
                </div>
            ))}

            {aviso && <Alert severity={aviso.tipo}>{aviso.texto}</Alert>}

            <button type="button" onClick={salvar} disabled={salvando || pendentes.length === 0}
                className="self-end rounded-lg bg-apollo-200 px-6 py-2 font-bold text-white cursor-pointer disabled:opacity-50">
                {salvando ? 'Salvando…' : 'Salvar cálculos'}
            </button>
        </div>
    );
}