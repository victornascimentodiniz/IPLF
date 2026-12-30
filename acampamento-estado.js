// Informações calculadas pelo servidor (horário de Brasília).
function rotuloSituacao(situacao) {
    return ({
        rascunho: "Rascunho",
        em_breve: "Em breve",
        inscricoes_abertas: "Inscrições abertas",
        inscricoes_encerradas: "Inscrições encerradas",
        em_andamento: "Em andamento",
        finalizado: "Evento finalizado",
        encerrado: "Encerrado manualmente"
    })[situacao] || "Evento";
}

function acoesAcampamento(acampamento) {
    const url = "acampamento.html?id=" + encodeURIComponent(acampamento.id);
    const acoes = [];
    if (acampamento.inscricoes_abertas)
        acoes.push('<a href="' + url + '&amp;aba=inscricao" class="modern-camp-register">INSCREVA-SE</a>');
    if (acampamento.doacoes_abertas)
        acoes.push('<a href="' + url + '&amp;aba=doacoes" class="modern-camp-donate">FAÇA UMA DOAÇÃO</a>');
    if (!acampamento.inscricoes_abertas || !acampamento.doacoes_abertas)
        acoes.push('<a href="' + url + '" class="modern-camp-register">VER DETALHES</a>');
    return acoes.join("");
}

function eventoArquivado(acampamento) {
    return ["finalizado", "encerrado"].includes(acampamento.situacao_publica);
}
