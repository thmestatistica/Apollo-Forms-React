export const createDefaultMatrizRowConfig = () => ({ tipo: "texto", opcoes: [] });

const normalizeMatrizOptions = (options = []) => {
    if (!Array.isArray(options)) return [];
    return options.map((option, index) => {
        if (typeof option === "object" && option !== null) {
            const label = String(option.label ?? option.nome ?? option.valor ?? option.value ?? `Opção ${index + 1}`);
            return { valor: String(option.valor ?? option.value ?? `opcao_${index + 1}`), label };
        }
        return { valor: `opcao_${index + 1}`, label: String(option) };
    });
};

const normalizeMatrizConfigLinhas = (config, linhas) => {
    const source = Array.isArray(config)
        ? config
        : config && typeof config === "object"
            ? Object.keys(config).sort((a, b) => Number(a) - Number(b)).map((key) => config[key])
            : [];

    return Array.from({ length: linhas }, (_, index) => {
        const current = source[index] ?? createDefaultMatrizRowConfig();
        const tipo = typeof current?.tipo === "string" ? current.tipo : "texto";
        const needsOptions = tipo === "selecao_unica" || tipo === "selecao_multipla";
        return { tipo, opcoes: needsOptions ? normalizeMatrizOptions(current?.opcoes) : [] };
    });
};

export const normalizeMatrizMetadata = (meta = {}) => {
    const linhas = Math.max(1, Number.parseInt(meta?.linhas, 10) || 1);
    const colunas = Math.max(1, Number.parseInt(meta?.colunas, 10) || 1);
    const tituloLinhas = Array.isArray(meta?.titulo_linhas) ? [...meta.titulo_linhas] : [];
    const tituloColunas = Array.isArray(meta?.titulo_colunas) ? [...meta.titulo_colunas] : [];

    while (tituloLinhas.length < linhas) tituloLinhas.push(`Linha ${tituloLinhas.length + 1}`);
    while (tituloColunas.length < colunas) tituloColunas.push(`Coluna ${tituloColunas.length + 1}`);

    return {
        tipo: "matriz",
        linhas,
        colunas,
        titulo_linhas: tituloLinhas.slice(0, linhas),
        titulo_colunas: tituloColunas.slice(0, colunas),
        titulo_geral_linhas: String(meta?.titulo_geral_linhas ?? ""),
        titulo_geral_colunas: String(meta?.titulo_geral_colunas ?? ""),
        rodape: meta?.rodape === true,
        config_linhas: normalizeMatrizConfigLinhas(meta?.config_linhas, linhas),
    };
};