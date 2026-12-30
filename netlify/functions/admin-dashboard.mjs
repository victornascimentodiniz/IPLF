import { getDatabase } from "@netlify/database";
import { adminAutenticado, origemValida } from "../lib/admin-auth.mjs";
import { IndicadoresInvalidos, validarIndicadores, obterDashboard, salvarIndicadores } from "../lib/dashboard.mjs";

const db = getDatabase();
const resposta = (dados, status = 200) => Response.json(dados, {
    status, headers: { "Cache-Control": "no-store" }
});

export default async (req, context) => {
    try {
        if (!adminAutenticado(context)) return resposta({ erro: "Não autorizado." }, 401);
        if (req.method === "GET") return resposta(await obterDashboard(db));
        if (req.method !== "POST") return resposta({ erro: "Método não permitido." }, 405);
        if (!origemValida(req)) return resposta({ erro: "Origem não autorizada." }, 403);
        let body;
        try { body = await req.json(); }
        catch { return resposta({ erro: "Dados inválidos." }, 400); }
        await salvarIndicadores(db, validarIndicadores(body));
        return resposta({ sucesso: true });
    } catch (erro) {
        if (erro instanceof IndicadoresInvalidos) return resposta({ erro: erro.message }, 400);
        console.error("ERRO DASHBOARD:", erro);
        return resposta({ erro: "Não foi possível acessar os indicadores da igreja." }, 500);
    }
};

export const config = { path: "/api/admin/dashboard" };
