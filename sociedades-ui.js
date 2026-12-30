// Funções compartilhadas pelas telas de sociedades. Dados de usuários são sempre escapados.
const SOC_CARGOS = [
    ["presidente", "Presidente"], ["vice_presidente", "Vice-presidente"],
    ["secretario", "Secretário"], ["tesoureiro", "Tesoureiro"], ["conselheiro", "Conselheiro"]
];
function socEscape(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function socHoje() {
    const partes = new Intl.DateTimeFormat("en-CA", {
        timeZone:"America/Sao_Paulo", year:"numeric", month:"2-digit", day:"2-digit"
    }).formatToParts();
    const valores = Object.fromEntries(partes.map(p => [p.type, p.value]));
    return [valores.year, valores.month, valores.day].join("-");
}
function socData(valor) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor || "")) return "";
    return valor.split("-").reverse().join("/");
}
function socMes(ano, mes) {
    return new Intl.DateTimeFormat("pt-BR", {month:"long",year:"numeric",timeZone:"UTC"})
        .format(new Date(Date.UTC(ano, mes, 1)));
}
function socDiasMes(ano, mes) {
    const inicio = new Date(Date.UTC(ano, mes, 1)).getUTCDay();
    const total = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
    return { inicio, total };
}
function socEstado(atividade, hoje = socHoje()) {
    if (atividade.status === "cancelada") return "Cancelada";
    if (atividade.status === "realizada") return "Realizada";
    return atividade.data < hoje ? "Data passada" : "Programada";
}
function socDiretoria(diretoria) {
    return '<dl class="soc-roles">' + SOC_CARGOS.map(([chave, rotulo]) =>
        '<div><dt>' + rotulo + '</dt><dd>' + socEscape(diretoria[chave] || "Não informado") + '</dd></div>'
    ).join("") + '</dl>';
}
function socAtividade(atividade, acoes = "") {
    const data = socData(atividade.data);
    const hora = atividade.horario ? " · " + socEscape(atividade.horario) : "";
    const tag = socEstado(atividade);
    const classe = atividade.status === "cancelada" ? "cancelada" : atividade.status === "realizada" ? "realizada" : "programada";
    const local = atividade.local ? '<p class="soc-muted">' + socEscape(atividade.local) + '</p>' : "";
    const descricao = atividade.descricao ? '<p class="soc-atividade-desc">' + socEscape(atividade.descricao) + '</p>' : "";
    return '<article class="soc-atividade"><div class="soc-atividade-top"><div><span class="soc-kicker">' + data + hora +
        '</span><h4>' + socEscape(atividade.titulo) + '</h4></div><span class="soc-tag ' + classe + '">' + tag +
        '</span></div>' + local + descricao + acoes + '</article>';
}
function socVazio(texto) { return '<p class="soc-empty">' + socEscape(texto) + '</p>'; }
