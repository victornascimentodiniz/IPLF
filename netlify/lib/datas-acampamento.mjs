/** Valida datas civis YYYY-MM-DD sem conversão para fuso horário local. */
export function dataValida(valor) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith("0000")) return false;
    const data = new Date(valor + "T00:00:00Z");
    return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export function validarPeriodo(dataInicio, dataFim, inscricaoInicio, inscricaoFim) {
    if (![dataInicio, dataFim, inscricaoInicio, inscricaoFim].every(dataValida))
        return "Informe todas as datas do evento e das inscrições corretamente.";
    if (dataFim < dataInicio)
        return "A data final do evento não pode ser anterior à inicial.";
    if (inscricaoFim < inscricaoInicio)
        return "O encerramento das inscrições não pode ser anterior à abertura.";
    if (inscricaoInicio > dataFim || inscricaoFim > dataFim)
        return "O período de inscrições não pode terminar após o evento.";
    return null;
}
