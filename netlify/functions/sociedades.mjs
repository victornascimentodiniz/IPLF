import { getDatabase } from "@netlify/database";
import { listarSociedades } from "../lib/sociedades.mjs";

const db = getDatabase();

export default async (req) => {
    if (req.method !== "GET") return Response.json({ erro: "Método não permitido." }, { status: 405 });
    try {
        const sociedades = await listarSociedades(db);
        return Response.json({ sociedades }, { headers: { "Cache-Control": "no-store" } });
    } catch (erro) {
        console.error("ERRO SOCIEDADES:", erro);
        return Response.json({ erro: "Não foi possível carregar as sociedades internas." }, { status: 500 });
    }
};

export const config = { path: "/api/sociedades" };
