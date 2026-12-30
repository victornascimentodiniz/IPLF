(() => {
    const $ = id => document.getElementById(id);
    let sociedades = [];
    let sociedade = null;
    const hoje = socHoje();
    let ano = Number(hoje.slice(0,4));
    let mes = Number(hoje.slice(5,7)) - 1;
    let diaSelecionado = "";
    const anoAtual = Number(hoje.slice(0,4));

    const logos = Object.freeze({
        ump: "img/sociedades/ump.png",
        saf: "img/sociedades/saf.png",
        uph: "img/sociedades/uph.png"
    });
    function logoMarkup(s) {
        const src = Object.hasOwn(logos, s.slug) ? logos[s.slug] : "";
        return '<span class="soc-logo-frame">' +
            (src ? '<img class="soc-logo" src="' + src + '" alt="" width="112" height="112" decoding="async">' : '') +
            '<span class="soc-logo-fallback"' + (src ? ' hidden' : '') + '>' + socEscape(s.sigla) + '</span></span>';
    }
    function configurarFallbacks(container) {
        container.querySelectorAll(".soc-logo").forEach(img => {
            const fallback = () => {
                img.hidden = true;
                img.nextElementSibling.hidden = false;
            };
            img.addEventListener("error", fallback, { once: true });
            if (img.complete && !img.naturalWidth) fallback();
        });
    }

    function renderizarSeletor() {
        $("sociedades-lista").innerHTML = sociedades.map(s =>
            '<button type="button" class="sociedade-card ' + (s.slug === sociedade?.slug ? "is-active" : "") +
            '" data-sociedade="' + socEscape(s.slug) + '" aria-pressed="' + (s.slug === sociedade?.slug) + '">' +
            logoMarkup(s) + '<span class="soc-card-text"><strong>' + socEscape(s.nome) +
            '</strong><small>Diretoria e atividades</small></span><span class="soc-arrow" aria-hidden="true">→</span></button>'
        ).join("");
        configurarFallbacks($("sociedades-lista"));
    }

    function selecionar(slug, atualizarUrl = true) {
        sociedade = sociedades.find(s => s.slug === slug) || sociedades[0];
        if (!sociedade) return;
        diaSelecionado = "";
        if (atualizarUrl) {
            const url = new URL(location.href);
            url.searchParams.set("sociedade", sociedade.slug);
            history.replaceState({}, "", url);
        }
        renderizarSeletor();
        $("sociedade-logo").innerHTML = logoMarkup(sociedade);
        configurarFallbacks($("sociedade-logo"));
        $("sociedade-sigla").textContent = sociedade.sigla;
        $("sociedade-nome").textContent = sociedade.nome;
        $("sociedade-descricao").textContent = sociedade.descricao || "Apresentação ainda não cadastrada.";
        $("sociedade-historia-bloco").hidden = !sociedade.historia;
        $("sociedade-historia").textContent = sociedade.historia || "";
        $("diretoria-ano-atual").textContent = String(anoAtual);
        const atual = sociedade.diretorias.find(d => Number(d.ano) === anoAtual);
        $("diretoria-atual").innerHTML = atual ? socDiretoria(atual) : socVazio("Diretoria deste ano ainda não cadastrada.");
        const outros = sociedade.diretorias.filter(d => Number(d.ano) !== anoAtual);
        $("diretorias-historico").innerHTML = outros.length ? outros.map(d =>
            '<details class="soc-history"><summary>' + (Number(d.ano) > anoAtual ? "Mandato previsto · " : "Mandato · ") +
            socEscape(d.ano) + '</summary>' + socDiretoria(d) + '</details>'
        ).join("") : socVazio("Nenhuma diretoria de outro ano cadastrada.");
        const proximas = sociedade.atividades.filter(a => a.data >= hoje && a.status === "programada");
        const anteriores = sociedade.atividades.filter(a => a.data < hoje || a.status !== "programada").slice().reverse();
        $("atividades-proximas").innerHTML = proximas.length ? proximas.map(a => socAtividade(a)).join("") : socVazio("Nenhuma atividade futura programada.");
        $("atividades-anteriores").innerHTML = anteriores.length ? anteriores.map(a => socAtividade(a)).join("") : socVazio("Nenhuma atividade anterior cadastrada.");
        $("detalhes-sociedade").hidden = false;
        renderCalendario();
    }

    function renderCalendario() {
        const { inicio, total } = socDiasMes(ano, mes);
        const prefixo = String(ano) + "-" + String(mes + 1).padStart(2, "0");
        const doMes = sociedade.atividades.filter(a => a.data.startsWith(prefixo + "-"));
        $("calendario-mes").textContent = socMes(ano, mes);
        let html = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"].map(d => '<span class="soc-weekday">' + d + '</span>').join("");
        for (let i=0; i<inicio; i++) html += '<span class="soc-calendar-blank"></span>';
        for (let dia=1; dia<=total; dia++) {
            const data = prefixo + "-" + String(dia).padStart(2, "0");
            const quantidade = doMes.filter(a => a.data === data).length;
            const classe = "soc-dia" + (data === hoje?" is-today":"") + (data === diaSelecionado?" is-selected":"") + (quantidade?" has-event":"");
            html += quantidade
                ? '<button type="button" data-dia="' + data + '" class="' + classe + '" aria-label="' + socData(data) + ', ' + quantidade + ' atividade(s)" aria-pressed="' + (diaSelecionado===data) + '">' + dia + '<span class="soc-event-dot" aria-hidden="true"></span></button>'
                : '<span class="' + classe + '" aria-label="' + socData(data) + '">' + dia + '</span>';
        }
        $("calendario-grid").innerHTML = html;
        const agenda = diaSelecionado ? doMes.filter(a => a.data === diaSelecionado) : doMes;
        $("agenda-titulo").textContent = diaSelecionado ? "Atividades de " + socData(diaSelecionado) : "Atividades do mês";
        $("limpar-dia").hidden = !diaSelecionado;
        $("agenda-lista").innerHTML = agenda.length ? agenda.map(a => socAtividade(a)).join("") : socVazio("Nenhuma atividade neste período.");
    }
    function navegarMes(delta) {
        const d = new Date(Date.UTC(ano, mes + delta, 1));
        ano = d.getUTCFullYear(); mes = d.getUTCMonth(); diaSelecionado = ""; renderCalendario();
    }
    document.addEventListener("DOMContentLoaded", async () => {
        $("sociedades-lista").addEventListener("click", e => {
            const btn = e.target.closest("[data-sociedade]");
            if (!btn) return;
            selecionar(btn.dataset.sociedade);
        });
        $("calendario-grid").addEventListener("click", e => {
            const btn = e.target.closest("[data-dia]");
            if (!btn) return;
            diaSelecionado = btn.dataset.dia === diaSelecionado ? "" : btn.dataset.dia;
            renderCalendario();
        });
        $("mes-anterior").addEventListener("click", () => navegarMes(-1));
        $("mes-proximo").addEventListener("click", () => navegarMes(1));
        $("limpar-dia").addEventListener("click", () => { diaSelecionado = ""; renderCalendario(); });
        $("calendario-hoje").addEventListener("click", () => {
            ano = anoAtual; mes = Number(hoje.slice(5,7)) - 1; diaSelecionado = ""; renderCalendario();
        });
        try {
            const resposta = await fetch("/api/sociedades", {cache:"no-store"});
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.erro || "Não foi possível carregar as sociedades.");
            sociedades = Array.isArray(dados.sociedades) ? dados.sociedades : [];
            if (!sociedades.length) { $("sociedades-mensagem").textContent = "Nenhuma sociedade cadastrada."; return; }
            $("sociedades-mensagem").hidden = true;
            selecionar(new URLSearchParams(location.search).get("sociedade"), false);
        } catch (erro) {
            $("sociedades-mensagem").textContent = erro.message || "Não foi possível carregar as sociedades.";
            $("sociedades-mensagem").classList.add("is-error");
        }
    });
})();
