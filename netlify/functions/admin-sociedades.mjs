import { getDatabase } from "@netlify/database";
import { adminAutenticado, origemValida } from "../lib/admin-auth.mjs";
import { DadosInvalidos, listarSociedades, texto, validarSlug, validarAno, validarId, validarDiretoria, validarAtividade } from "../lib/sociedades.mjs";

const db = getDatabase();
const resposta = (dados, status = 200) => Response.json(dados, { status, headers: { "Cache-Control": "no-store" } });

export default async (req, context) => {
    try {
        if (!adminAutenticado(context)) return resposta({ erro: "Não autorizado." }, 401);
        if (req.method === "GET") return resposta({ sociedades: await listarSociedades(db) });
        if (req.method !== "POST") return resposta({ erro: "Método não permitido." }, 405);
        if (!origemValida(req)) return resposta({ erro: "Origem não autorizada." }, 403);
        let body;
        try { body = await req.json(); }
        catch { return resposta({ erro: "Dados inválidos." }, 400); }
        if (!body || typeof body !== "object" || Array.isArray(body)) return resposta({ erro: "Dados inválidos." }, 400);
        const slug = validarSlug(body.sociedade);
        const { acao } = body;

        if (acao === "salvarSociedade") {
            const descricao = texto(body.descricao, 3000, "Apresentação");
            const historia = texto(body.historia, 10000, "História");
            const resultado = await db.sql`UPDATE sociedades_internas SET descricao = ${descricao}, historia = ${historia}, atualizado_em = NOW()
                WHERE slug = ${slug} RETURNING slug`;
            if (!resultado.length) return resposta({ erro: "Sociedade não encontrada." }, 404);
            return resposta({ sucesso: true });
        }

        if (acao === "salvarDiretoria") {
            const d = validarDiretoria(body);
            if (body.editar === true) {
                const resultado = await db.sql`UPDATE sociedade_diretorias
                    SET presidente = ${d.presidente}, vice_presidente = ${d.vice_presidente},
                        secretario = ${d.secretario}, tesoureiro = ${d.tesoureiro}, conselheiro = ${d.conselheiro},
                        atualizado_em = NOW()
                    WHERE sociedade_slug = ${slug} AND ano = ${d.ano} RETURNING ano`;
                if (!resultado.length) return resposta({ erro: "Diretoria não encontrada." }, 404);
                return resposta({ sucesso: true });
            }
            const resultado = await db.sql`INSERT INTO sociedade_diretorias
                (sociedade_slug, ano, presidente, vice_presidente, secretario, tesoureiro, conselheiro)
                VALUES (${slug}, ${d.ano}, ${d.presidente}, ${d.vice_presidente}, ${d.secretario}, ${d.tesoureiro}, ${d.conselheiro})
                ON CONFLICT (sociedade_slug, ano) DO NOTHING RETURNING ano`;
            if (!resultado.length) return resposta({ erro: "Já existe uma diretoria desse ano. Use a opção Editar." }, 409);
            return resposta({ sucesso: true }, 201);
        }

        if (acao === "excluirDiretoria") {
            const ano = validarAno(body.ano);
            const resultado = await db.sql`DELETE FROM sociedade_diretorias WHERE sociedade_slug = ${slug} AND ano = ${ano} RETURNING ano`;
            if (!resultado.length) return resposta({ erro: "Diretoria não encontrada." }, 404);
            return resposta({ sucesso: true });
        }

        if (acao === "salvarAtividade") {
            const a = validarAtividade(body);
            if (body.id) {
                const id = validarId(body.id);
                const resultado = await db.sql`UPDATE sociedade_atividades SET titulo = ${a.titulo}, data = ${a.data},
                    horario = ${a.horario}, local = ${a.local}, descricao = ${a.descricao},
                    status = ${a.status}, atualizado_em = NOW()
                    WHERE id = ${id} AND sociedade_slug = ${slug} RETURNING id`;
                if (!resultado.length) return resposta({ erro: "Atividade não encontrada." }, 404);
                return resposta({ sucesso: true });
            }
            await db.sql`INSERT INTO sociedade_atividades (sociedade_slug, titulo, data, horario, local, descricao, status)
                VALUES (${slug}, ${a.titulo}, ${a.data}, ${a.horario}, ${a.local}, ${a.descricao}, ${a.status})`;
            return resposta({ sucesso: true }, 201);
        }

        if (acao === "excluirAtividade") {
            const id = validarId(body.id);
            const resultado = await db.sql`DELETE FROM sociedade_atividades WHERE id = ${id} AND sociedade_slug = ${slug} RETURNING id`;
            if (!resultado.length) return resposta({ erro: "Atividade não encontrada." }, 404);
            return resposta({ sucesso: true });
        }

        return resposta({ erro: "Ação inválida." }, 400);
    } catch (erro) {
        if (erro instanceof DadosInvalidos) return resposta({ erro: erro.message }, 400);
        console.error("ERRO ADMIN SOCIEDADES:", erro);
        return resposta({ erro: "Não foi possível concluir a operação." }, 500);
    }
};

export const config = { path: "/api/admin/sociedades" };
