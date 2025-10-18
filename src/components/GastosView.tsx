
type Gasto = {
  id?: number;
  descricao: string;
  valor: number;
  data: string;
};

// src/components/GastosView.tsx
import { useEffect, useMemo, useState } from "react";
import {
  getGastos,
  getGastosPorMes,
  createGasto,
  updateGasto,
  deleteGasto,
  getGastoTotalMes,
} from "../services/gastos";

type Mode = "list" | "form";

function toISO(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function GastosView() {
  const today = new Date();
  const [mes, setMes] = useState<number>(today.getMonth() + 1);
  const [ano, setAno] = useState<number>(today.getFullYear());
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("list");
  const [editing, setEditing] = useState<Gasto | null>(null);

  const [descricao, setDescricao] = useState<string>("");
  const [valor, setValor] = useState<string>("");
  const [data, setData] = useState<string>(toISO(today));

  const total = useMemo(
    () => gastos.reduce((acc, g) => acc + Number(g.valor || 0), 0),
    [gastos]
  );
  const [totalMesApi, setTotalMesApi] = useState<number | null>(null);

  // Função para buscar dados da API
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = (mes && ano)
        ? await getGastosPorMes(mes, ano)
        : await getGastos();
      setGastos(resp.data || []);
      if (mes && ano) {
        const t = await getGastoTotalMes(mes, ano);
        setTotalMesApi(Number(t.data));
      } else setTotalMesApi(null);
    } catch (e: any) {
      console.error(e);
      // Mensagem amigável
      if (e?.message?.toLowerCase().includes("network")) {
        setError("Não foi possível conectar ao servidor agora. Tente novamente mais tarde.");
      } else {
        setError("Ocorreu um problema ao carregar os gastos.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mes, ano]);

  const resetForm = () => {
    setDescricao("");
    setValor("");
    setData(toISO(new Date()));
    setEditing(null);
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const payload: Gasto = { descricao, valor: Number(valor), data };
    try {
      if (editing?.id) await updateGasto(editing.id, payload);
      else await createGasto(payload);
      resetForm();
      setMode("list");
      fetchData();
    } catch (e: any) {
      alert(e?.response?.data?.message || "Erro ao salvar gasto.");
    }
  };

  const onEdit = (g: Gasto) => {
    setEditing(g);
    setDescricao(g.descricao);
    setValor(String(g.valor));
    setData(g.data);
    setMode("form");
  };

  const onDelete = async (g: Gasto) => {
    if (!g.id) return;
    if (!window.confirm("Excluir este gasto?")) return;
    try {
      await deleteGasto(g.id);
      fetchData();
    } catch {
      alert("Erro ao excluir gasto.");
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
      <header style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <h2>Gastos</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={mes} onChange={(e) => setMes(Number(e.target.value))}>
            <option value={0}>Todos os meses</option>
            {[...Array(12)].map((_, i) => (
              <option key={i + 1} value={i + 1}>
                {String(i + 1).padStart(2, "0")}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={ano}
            onChange={(e) => setAno(Number(e.target.value))}
            style={{ width: 100 }}
          />
          <button onClick={() => setMode("form")}>Novo gasto</button>
        </div>
      </header>

      <section style={{ marginBottom: 12 }}>
        <strong>Total (tabela):</strong> R$ {total.toFixed(2)}{" "}
        {totalMesApi != null && (
          <span style={{ marginLeft: 8, opacity: 0.8 }}>
            | <strong>Total (API mês):</strong> R$ {Number(totalMesApi).toFixed(2)}
          </span>
        )}
      </section>

      {/* Mensagem amigável de erro */}
      {error && (
        <div
          style={{
            fontSize: 14,
            opacity: 0.9,
            marginBottom: 8,
            color: "#b33",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          {error}
          <button
            onClick={fetchData}
            style={{
              padding: "4px 8px",
              borderRadius: 6,
              border: "none",
              background: "#444",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {mode === "list" && (
        <>
          {loading && <p>Carregando...</p>}
          {!loading && gastos.length === 0 && <p>Nenhum gasto encontrado.</p>}
          {!loading && gastos.length > 0 && (
            <table width="100%" cellPadding={8} style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #ccc" }}>
                  <th align="left">Descrição</th>
                  <th align="right">Valor (R$)</th>
                  <th>Data</th>
                  <th align="center">Ações</th>
                </tr>
              </thead>
              <tbody>
                {gastos.map((g) => (
                  <tr key={g.id} style={{ borderBottom: "1px solid #eee" }}>
                    <td>{g.descricao}</td>
                    <td align="right">{Number(g.valor).toFixed(2)}</td>
                    <td>{g.data}</td>
                    <td align="center" style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                      <button onClick={() => onEdit(g)}>Editar</button>
                      <button onClick={() => onDelete(g)}>Excluir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {mode === "form" && (
        <form onSubmit={submit} style={{ display: "grid", gap: 12, maxWidth: 560 }}>
          <label>
            <div>Descrição</div>
            <input
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              required
              maxLength={120}
            />
          </label>
          <label>
            <div>Valor (R$)</div>
            <input
              type="number"
              step="0.01"
              min="0"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />
          </label>
          <label>
            <div>Data</div>
            <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit">{editing ? "Salvar alterações" : "Adicionar"}</button>
            <button type="button" onClick={() => { resetForm(); setMode("list"); }}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
