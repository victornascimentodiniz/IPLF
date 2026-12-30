import { dataValida } from "./datas-acampamento.mjs";

export const CARGOS = ["presidente", "vice_presidente", "secretario", "tesoureiro", "conselheiro"];
export const ESTADOS_ATIVIDADE = ["programada", "realizada", "cancelada"];
const SLUGS = ["ump", "saf", "uph"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class DadosInvalidos extends Error {}
export function texto(valor, max, campo, obrigatorio = false) {
    if (valor !== null && valor !== undefined && typeof valor !== "string")
        throw new DadosInvalidos(campo + " inválido.");
    const result = (valor || "").trim();
    if ((obrigatorio && !result) || result.length > max)
        throw new DadosInvalidos(campo + ": informe um texto" + (obrigatorio ? " obrigatório" : "") + " de até " + max + " caracteres.");
    return result;
}
export function validarSlug(slug) {
    if (!SLUGS.includes(slug)) throw new DadosInvalidos("Sociedade inválida.");
    return slug;
}
export function validarAno(valor) {
    if (valor === null || valor === "" || typeof valor === "boolean")
        throw new DadosInvalidos("Informe um ano de 1900 a 2200.");
    const ano = Number(valor);
    if (!Number.isInteger(ano) || ano < 1900 || ano > 2200)
        throw new DadosInvalidos("Informe um ano de 1900 a 2200.");
    return ano;
}
export function validarId(valor) {
    if (typeof valor !== "string" || !UUID.test(valor)) throw new DadosInvalidos("Atividade inválida.");
    return valor;
}
export function validarDiretoria(dados) {
    const ano = validarAno(dados.ano);
    const nomes = Object.fromEntries(CARGOS.map(c => [c, texto(dados[c], 150, "Nome de " + c) || null]));
    if (!CARGOS.some(c => nomes[c]))
        throw new DadosInvalidos("Informe pelo menos um integrante da diretoria.");
    return { ano, ...nomes };
}
export function validarAtividade(dados) {
    const titulo = texto(dados.titulo, 150, "Título", true);
    const data = texto(dados.data, 10, "Data", true);
    if (!dataValida(data)) throw new DadosInvalidos("Informe uma data válida.");
    const horario = texto(dados.horario, 5, "Horário");
    if (horario && !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(horario))
        throw new DadosInvalidos("Informe um horário válido.");
    const local = texto(dados.local, 200, "Local");
    const descricao = texto(dados.descricao, 3000, "Descrição");
    const status = texto(dados.status, 20, "Situação", true);
    if (!ESTADOS_ATIVIDADE.includes(status)) throw new DadosInvalidos("Situação inválida.");
    return { titulo, data, horario: horario || null, local: local || null, descricao, status };
}

/** Dados destinados à consulta pública; não inclui credenciais, telefone ou informações privadas. */
export async function listarSociedades(db) {
    const [sociedades, diretorias, atividades] = await Promise.all([
        db.sql`SELECT slug, sigla, nome, descricao, historia FROM sociedades_internas ORDER BY ordem, sigla`,
        db.sql`SELECT sociedade_slug, ano, presidente, vice_presidente, secretario, tesoureiro, conselheiro
            FROM sociedade_diretorias ORDER BY ano DESC`,
        db.sql`SELECT id, sociedade_slug, titulo, data::text AS data,
            LEFT(horario::text, 5) AS horario, local, descricao, status
            FROM sociedade_atividades ORDER BY data, horario NULLS LAST, titulo`
    ]);
    return sociedades.map(sociedade => ({
        ...sociedade,
        diretorias: diretorias.filter(d => d.sociedade_slug === sociedade.slug),
        atividades: atividades.filter(a => a.sociedade_slug === sociedade.slug)
    }));
}
