
import axiosInstanceForms from "../forms/axiosInstanceForms";

export const criar_calculo_score = async (payload) => {
  try {
    const { data } = await axiosInstanceForms.post("/calculo/", payload);
    return { ok: true, data };
  } catch (err) {
    console.error("Erro ao criar cálculo:", {
      message: err?.message,
      status: err?.response?.status,
      data: err?.response?.data,
    });
    return { ok: false, error: err };
  }
};

export const carregar_calculo_score = async (calculoId) => {
  if (!calculoId) return null;

  try {
    const { data } = await axiosInstanceForms.get(`/calculo/${calculoId}`);
    return data ?? null;
  } catch (err) {
    console.error("Erro ao carregar cálculo:", {
      message: err?.message,
      status: err?.response?.status,
      data: err?.response?.data,
    });
    return null;
  }
};

export const listar_calculos_scores = async (formularioId, apenasAtivos) => {
  if (!formularioId) return [];

  try {
    const params = {};

    if (apenasAtivos !== undefined && apenasAtivos !== null) {
      params.apenas_ativos = apenasAtivos;
    }

    const { data } = await axiosInstanceForms.get(
      `/calculo/formulario/${formularioId}`,
      { params }
    );

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.calculos)) return data.calculos;

    return [];
  } catch (err) {
    console.error("Erro ao listar cálculos:", {
      message: err?.message,
      status: err?.response?.status,
      data: err?.response?.data,
    });
    throw err;
  }
};

export const atualizar_calculo_score = async (calculoId, payload) => {
  if (!calculoId) {
    return { ok: false, error: new Error("calculoId inválido") };
  }

  try {
    const { data } = await axiosInstanceForms.put(
      `/calculo/${calculoId}`,
      payload
    );

    return { ok: true, data };
  } catch (err) {
    console.error("Erro ao atualizar cálculo:", {
      message: err?.message,
      status: err?.response?.status,
      data: err?.response?.data,
    });
    return { ok: false, error: err };
  }
};

export const deletar_calculo_score = async (calculoId) => {
  if (!calculoId) {
    return { ok: false, error: new Error("calculoId inválido") };
  }

  try {
    await axiosInstanceForms.delete(`/calculo/${calculoId}`);
    return { ok: true };
  } catch (err) {
    console.error("Erro ao deletar cálculo:", {
      message: err?.message,
      status: err?.response?.status,
      data: err?.response?.data,
    });
    return { ok: false, error: err };
  }
};
