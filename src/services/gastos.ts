// src/services/gastos.ts
import api from "./api";

export interface Gasto {
  id?: number;
  descricao: string;
  valor: number; // em reais
  data: string;  // formato YYYY-MM-DD
}

export const getGastos = () => api.get<Gasto[]>("/gastos");
export const getGastosPorMes = (mes?: number, ano?: number) =>
  api.get<Gasto[]>("/gastos/filtro", { params: { mes, ano } });

export const createGasto = (gasto: Gasto) => api.post("/gastos", gasto);
export const updateGasto = (id: number, gasto: Gasto) => api.put(`/gastos/${id}`, gasto);
export const deleteGasto = (id: number) => api.delete(`/gastos/${id}`);

export const getGastoTotalMes = (mes: number, ano: number) =>
  api.get<number>("/financas/gastoTotalMes", { params: { mes, ano } });

export const getGastoTotalAno = (ano: number) =>
  api.get<number>("/financas/gastoTotalAno", { params: { ano } });
