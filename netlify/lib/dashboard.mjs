import { dataValida } from "./datas-acampamento.mjs";

export const CAMPOS_MEMBROS = ["comungantes", "nao_comungantes", "membros_ump", "membros_saf", "membros_uph"];
export class IndicadoresInvalidos extends Error {}

export function hojeBrasilia() {
    const partes = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const get = tipo => partes.find(p => p.type === tipo).value;
    return get("year") + "-" + get("month") + "-" + get("day");
}

export function validarIndicadores(dados, hoje = hojeBrasilia()) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados))
        throw new IndicadoresInvalidos("Dados inválidos.");
    const out = {};
    for (const campo of CAMPOS_MEMBROS) {
        const raw = dados[campo];
        if (raw === undefined) throw new IndicadoresInvalidos("Envie todos os campos de membros.");
        if (raw === null || (typeof raw === "string" && raw.trim() === "")) { out[campo] = null; continue; }
        if (!(typeof raw === "number" || (typeof raw === "string" && /^\d+$/.test(raw.trim()))))
            throw new IndicadoresInvalidos("Informe apenas números inteiros não negativos.");
        const n = Number(raw);
        if (!Number.isInteger(n) || n < 0 || n > 1000000)
            throw new IndicadoresInvalidos("As quantidades devem estar entre 0 e 1.000.000.");
        out[campo] = n;
    }
    const preenchido = CAMPOS_MEMBROS.some(campo => out[campo] !== null);
    const data = dados.data_referencia;
    if (preenchido && (typeof data !== "string" || !dataValida(data) || data < "1900-01-01" || data > hoje))
        throw new IndicadoresInvalidos("Informe uma data de referência válida, até hoje.");
    out.data_referencia = preenchido ? data : null;
    return out;
}

export function totalMembros(indicadores) {
    return indicadores.comungantes == null || indicadores.nao_comungantes == null
        ? null : indicadores.comungantes + indicadores.nao_comungantes;
}

export async function obterDashboard(db) {
    const [indicadores, sociedades, agenda, acampamentos] = await Promise.all([
        db.sql`SELECT comungantes, nao_comungantes, membros_ump, membros_saf, membros_uph,
            data_referencia::text AS data_referencia FROM igreja_indicadores WHERE id = 1`,
        db.sql`SELECT s.slug, s.sigla, s.nome, d.presidente,
            (SELECT COUNT(*)::integer FROM sociedade_atividades a
                WHERE a.sociedade_slug = s.slug AND a.status = 'programada'
                AND a.data >= (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date) AS proximas,
            (SELECT COUNT(*)::integer FROM sociedade_atividades a
                WHERE a.sociedade_slug = s.slug AND a.status = 'realizada'
                AND EXTRACT(YEAR FROM a.data) = EXTRACT(YEAR FROM CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')) AS realizadas_ano
            FROM sociedades_internas s LEFT JOIN sociedade_diretorias d
                ON d.sociedade_slug = s.slug AND d.ano = EXTRACT(YEAR FROM CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')
            ORDER BY s.ordem, s.sigla`,
        db.sql`SELECT s.sigla, s.slug, a.titulo, a.data::text AS data, LEFT(a.horario::text, 5) AS horario, a.local
            FROM sociedade_atividades a JOIN sociedades_internas s ON s.slug = a.sociedade_slug
            WHERE a.status = 'programada' AND a.data >= (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date
            ORDER BY a.data, a.horario NULLS LAST, a.titulo LIMIT 6`,
        db.sql`SELECT
            (SELECT COUNT(*)::integer FROM acampamentos WHERE status <> 'rascunho') AS publicados,
            (SELECT COUNT(*)::integer FROM acampamentos_situacao WHERE exibir_home) AS em_destaque,
            (SELECT COUNT(*)::integer FROM inscricoes) AS inscricoes,
            (SELECT COUNT(*)::integer FROM doacoes) AS doacoes`
    ]);
    const membros = indicadores[0] || Object.fromEntries([...CAMPOS_MEMBROS, "data_referencia"].map(c => [c, null]));
    return {
        membros: { ...membros, total: totalMembros(membros) },
        sociedades: sociedades.map(s => ({...s, membros: membros["membros_" + s.slug] ?? null})),
        agenda,
        acampamentos: acampamentos[0]
    };
}

export async function salvarIndicadores(db, valores) {
    const { comungantes, nao_comungantes, membros_ump, membros_saf, membros_uph, data_referencia } = valores;
    await db.sql`INSERT INTO igreja_indicadores
        (id, comungantes, nao_comungantes, membros_ump, membros_saf, membros_uph, data_referencia)
        VALUES (1, ${comungantes}, ${nao_comungantes}, ${membros_ump}, ${membros_saf}, ${membros_uph}, ${data_referencia})
        ON CONFLICT (id) DO UPDATE SET
        comungantes = EXCLUDED.comungantes, nao_comungantes = EXCLUDED.nao_comungantes,
        membros_ump = EXCLUDED.membros_ump, membros_saf = EXCLUDED.membros_saf,
        membros_uph = EXCLUDED.membros_uph, data_referencia = EXCLUDED.data_referencia, atualizado_em = NOW()`;
}
