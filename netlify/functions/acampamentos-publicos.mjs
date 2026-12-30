import {
    getDatabase
} from "@netlify/database";


const db =
    getDatabase();


// =====================================================
// LISTAR ACAMPAMENTOS PÚBLICOS
// =====================================================

export default async (req) => {

    // =================================================
    // ACEITAR SOMENTE GET
    // =================================================

    if (
        req.method !== "GET"
    ) {

        return Response.json(
            {
                erro:
                    "Método não permitido."
            },
            {
                status: 405
            }
        );

    }


    try {

        // =================================================
        // BUSCAR ACAMPAMENTOS ABERTOS
        // =================================================

        const somenteHome = new URL(req.url).searchParams.get("home") === "1";

        const acampamentos =
            await db.sql`

                SELECT

                    id,

                    nome,

                    descricao,

                    local,


                    data_inicio::text
                        AS data_inicio,


                    data_fim::text
                        AS data_fim,


                    abertura_inscricoes::text AS data_inscricao_inicio,


                    fechamento_inscricoes::text AS data_inscricao_fim,


                    situacao_publica,


                    inscricoes_abertas,


                    doacoes_abertas,


                    exibir_home,


                    valor_completo
                        ::double precision
                        AS valor_completo,


                    valor_diaria
                        ::double precision
                        AS valor_diaria,


                    valor_crianca
                        ::double precision
                        AS valor_crianca,


                    idade_max_crianca,


                    foto_key,


                    status


                FROM acampamentos_situacao


                WHERE status <> 'rascunho'
                    AND (NOT ${somenteHome}::boolean OR exibir_home)


                ORDER BY

                    CASE WHEN situacao_publica IN ('finalizado', 'encerrado') THEN 1 ELSE 0 END,
                    CASE WHEN situacao_publica IN ('finalizado', 'encerrado') THEN data_fim END DESC,
                    data_inicio ASC,

                    criado_em DESC

            `;


        // =================================================
        // RETORNAR RESULTADO
        // =================================================

        return Response.json(
            {

                sucesso:
                    true,

                acampamentos

            },
            {
                status: 200,
                headers: { "Cache-Control": "no-store" }
            }
        );


    } catch (erro) {

        console.error(
            "ERRO ACAMPAMENTOS PÚBLICOS:",
            erro
        );


        return Response.json(
            {

                erro:
                    "Não foi possível carregar os acampamentos."

            },
            {
                status: 500
            }
        );

    }

};


// =====================================================
// ROTA
// =====================================================

export const config = {

    path:
        "/api/acampamentos-publicos"

};