import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import { carregar_info_form, carregar_perguntas_form } from '../../api/forms/forms_utils';
import { CONDITIONAL_CONSTANTS, normalizeConditionalMetadata } from '../../utils/form/conditionalQuestions.js';
import { normalizeMatrizMetadata } from '../../utils/form/matriz.js';
import { toISODate } from '../../utils/_geral/commonUtils.js';
import { listar_calculos_scores } from '../../api/calculos/calculos_utils.js';
import GerenciarCalculos from '../../components/form/GerenciarCalculos.jsx';

const normalizarOpcao = (o) =>
    o && typeof o === 'object'
        ? {
            valor: o.valor ?? o.value ?? o.id ?? String(o.label ?? 'opcao'),
            label: o.label ?? o.nome ?? String(o.valor ?? 'opcao'),
        }
        : { valor: o, label: String(o) };

const normalizarPergunta = (p, idx) => {
    const tipo = p?.tipo_resposta_esperada ?? 'TEXTO_LIVRE';
    let metadados = p?.metadados_pergunta ?? {};
    if (tipo === 'MATRIZ') metadados = normalizeMatrizMetadata(metadados);
    if (tipo === CONDITIONAL_CONSTANTS.CONDITIONAL_TYPE) {
        metadados = normalizeConditionalMetadata(metadados, p?.opcoes_resposta ?? []);
    }

    return {
        id: p?.pergunta_id ?? p?.id,
        chave_pergunta: p?.chave_pergunta ?? `tmp_${idx + 1}`,
        texto: p?.texto_pergunta ?? 'Pergunta',
        tipo,
        ordem: p?.ordem_pergunta ?? idx + 1,
        inativa: p?.inativa === true,
        obrigatoria: p?.obrigatoria === true,
        metadados_pergunta: metadados,
        opcoes: Array.isArray(p?.opcoes_resposta) ? p.opcoes_resposta.map(normalizarOpcao) : [],
    };
};

function Campo({ rotulo, valor }) {
    return (
        <div className="grid sm:grid-cols-[11rem_1fr] gap-1 sm:gap-6 py-4">
            <dt className="text-sm text-gray-500">{rotulo}</dt>
            <dd className="text-gray-800 leading-relaxed whitespace-pre-line wrap-break-word max-w-prose">
                {valor || <span className="text-gray-400">Não informado</span>}
            </dd>
        </div>
    );
}

function Esqueleto() {
    return (
        <div role="status" aria-label="Carregando formulário" className="animate-pulse flex flex-col gap-4">
            <div className="h-5 w-1/3 rounded bg-gray-200" />
            <div className="h-5 w-2/3 rounded bg-gray-200" />
            <div className="h-5 w-1/2 rounded bg-gray-200" />
        </div>
    );
}

function EditarCalculo() {
    const params = useParams();
    const id = params.id_form ?? params.id;
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState('');
    const [formulario, setFormulario] = useState(null);
    const [perguntas, setPerguntas] = useState([]);
    const [calculoAtual, setCalculoAtual] = useState([]);

    useEffect(() => {
        let ativo = true;
        const carregar = async () => {
            try {
                setLoading(true);
                setErro('');
                const [perguntasData, infoData, calculo] = await Promise.all([
                    carregar_perguntas_form(Number(id)),
                    carregar_info_form(Number(id)),
                    listar_calculos_scores(Number(id)),
                ]);
                if (!ativo) return;
                setPerguntas(Array.isArray(perguntasData) ? perguntasData.map(normalizarPergunta) : []);
                setFormulario(infoData);
                setCalculoAtual(calculo);
            } catch (err) {
                if (ativo) setErro(err?.message || String(err));
            } finally {
                if (ativo) setLoading(false);
            }
        };
        carregar();
        return () => { ativo = false; };
    }, [id]);

    const ativas = perguntas.filter((p) => !p.inativa).length;

    return (
        <div className='p-10'>
            <main className="w-full bg-white rounded-2xl shadow-xl overflow-hidden">
                <header className="bg-apollo-200/20 border-b border-apollo-200/20 px-5 py-6 md:px-10 md:py-8">
                    <div className="mx-auto flex flex-col-reverse md:flex-row md:items-start justify-between gap-4">
                        <div className="min-w-0">
                            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 text-balance wrap-break-word">
                                {formulario?.nome_formulario || (loading ? 'Carregando…' : 'Formulário sem nome')}
                            </h1>
                            <p className="mt-2 text-sm text-gray-600">
                                Cálculo do formulário {id}
                                {!loading && !erro && `, com ${ativas} ${ativas === 1 ? 'pergunta ativa' : 'perguntas ativas'}`}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate(`/forms-terapeuta/editar-formulario/${id}`)}
                            className="self-start shrink-0 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm cursor-pointer transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-apollo-200"
                        >
                            Voltar ao formulário
                        </button>
                    </div>
                </header>

                <section className="mx-auto px-5 py-6 md:px-10">
                    {loading && <Esqueleto />}
                    {!loading && erro && (
                        <Alert severity="error">Não foi possível carregar o formulário. {erro}</Alert>
                    )}
                    {!loading && !erro && (
                        <div>
                            <dl className="divide-y divide-gray-100">
                                <Campo rotulo="Descrição" valor={formulario?.descricao_formulario} />
                                <Campo rotulo="O que significa" valor={formulario?.o_que_significa} />
                                <Campo rotulo="Tipo do formulário" valor={formulario?.tipo_formulario} />
                                <Campo
                                    rotulo="Data de criação"
                                    valor={formulario?.data_criacao && toISODate(formulario.data_criacao)}
                                />
                                {console.log(formulario, perguntas, calculoAtual)}
                            </dl>
                            <GerenciarCalculos
                                key={id}
                                formularioId={Number(id)}
                                perguntas={perguntas}
                                calculosIniciais={calculoAtual}
                            />
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

export default EditarCalculo;