(() => {
    "use strict";
    const $ = id => document.getElementById(id);
    const CAMPOS = ["comungantes","nao_comungantes","membros_ump","membros_saf","membros_uph"];
    const logos = Object.freeze({ump:"img/sociedades/ump.png",saf:"img/sociedades/saf.png",uph:"img/sociedades/uph.png"});
    const formatoNumero = new Intl.NumberFormat("pt-BR");
    const numero = n => n == null ? "—" : formatoNumero.format(n);
    const dataCivil = new Intl.DateTimeFormat("pt-BR", {timeZone:"UTC", day:"2-digit", month:"2-digit", year:"numeric"});
    const hoje = () => {
        const p = new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts();
        const obj = Object.fromEntries(p.map(v => [v.type,v.value]));
        return obj.year + "-" + obj.month + "-" + obj.day;
    };
    const dataFormatada = s => s ? dataCivil.format(new Date(s + "T12:00:00Z")) : "Não informada";
    const form = $("dash-form");
    const edicao = $("dash-edicao");
    let dadosAtuais = null;
    let ocupacao = false;

    function el(tag, classe, texto) {
        const node = document.createElement(tag);
        if (classe) node.className = classe;
        if (texto !== undefined) node.textContent = texto;
        return node;
    }
    function mensagem(texto, erro = false) {
        $("dash-mensagem").textContent = texto;
        $("dash-mensagem").classList.toggle("is-error", erro);
    }
    function mensagemForm(texto, erro = false) {
        const status = $("dash-form-mensagem");
        status.textContent = texto;
        status.classList.toggle("is-error", erro);
    }
    async function api(body) {
        const resposta = await fetch("/api/admin/dashboard", {
            method:body ? "POST" : "GET",
            credentials:"same-origin", cache:"no-store",
            ...(body ? { headers:{"Content-Type":"application/json"}, body:JSON.stringify(body) } : {})
        });
        if (resposta.status === 401) {
            location.replace("index.html");
            throw new Error("Sessão expirada.");
        }
        const dados = await resposta.json();
        if (!resposta.ok) throw new Error(dados.erro || "Não foi possível carregar os dados.");
        return dados;
    }
    function preencherForm() {
        const m = dadosAtuais.membros;
        for (const c of CAMPOS) form.elements.namedItem(c).value = m[c] ?? "";
        form.elements.namedItem("data_referencia").max = hoje();
        form.elements.namedItem("data_referencia").value = m.data_referencia || hoje();
    }
    function renderSociedades(sociedades) {
        const container = $("dash-sociedades");
        container.replaceChildren();
        if (!sociedades.length) {
            container.append(el("p","dash-empty","Nenhuma sociedade cadastrada."));
            return;
        }
        for (const s of sociedades) {
            const card = el("article","dash-soc-card");
            const head = el("div","dash-soc-top");
            if (Object.hasOwn(logos,s.slug)) {
                const img = el("img","dash-soc-logo");
                img.alt = ""; img.width = 64; img.height = 64;
                img.addEventListener("error",() => img.remove(),{once:true});
                img.src = logos[s.slug];
                head.append(img);
            }
            const nome = el("div");
            nome.append(el("h3","",s.sigla),el("p","",s.nome));
            head.append(nome);
            const presidente = el("p","dash-soc-president");
            presidente.append(el("strong","","Presidência: "),document.createTextNode(s.presidente || "Não informada neste ano"));
            const stats = el("dl","dash-soc-numbers");
            for (const [rotulo,valor] of [["Membros",s.membros],["Próximas",s.proximas],["Realizadas no ano",s.realizadas_ano]]) {
                const grupo = el("div");
                grupo.append(el("dt","",rotulo),el("dd","",numero(valor)));
                stats.append(grupo);
            }
            const link = el("a","dash-text-link","Gerenciar " + s.sigla + " →");
            link.href = "admin-sociedades.html?sociedade=" + encodeURIComponent(s.slug);
            card.append(head,presidente,stats,link);
            container.append(card);
        }
    }
    function renderAgenda(agenda) {
        const container = $("dash-agenda");
        container.replaceChildren();
        if (!agenda.length) {
            container.append(el("p","dash-empty","Nenhuma atividade futura programada."));
            return;
        }
        for (const a of agenda) {
            const item = el("article","dash-agenda-item");
            const blocoData = el("div","dash-agenda-date");
            const data = new Date(a.data+"T12:00:00Z");
            blocoData.append(
                el("strong","",a.data.slice(-2)),
                el("small","",new Intl.DateTimeFormat("pt-BR",{month:"short",timeZone:"UTC"}).format(data).replace(".",""))
            );
            const info = el("div","dash-agenda-info");
            const detalhes = [dataFormatada(a.data),a.horario,a.local].filter(Boolean).join(" · ");
            info.append(el("h3","",a.titulo),el("p","",detalhes));
            item.append(blocoData,info,el("span","dash-agenda-sigla",a.sigla));
            container.append(item);
        }
    }
    async function carregar() {
        const dados = await api();
        dadosAtuais = dados;
        const m = dados.membros;
        $("dash-total").textContent = numero(m.total);
        $("dash-comungantes").textContent = numero(m.comungantes);
        $("dash-nao-comungantes").textContent = numero(m.nao_comungantes);
        $("dash-comungantes-nota").textContent = m.comungantes == null ? "Não informado" : "Total informado pela administração";
        $("dash-nao-comungantes-nota").textContent = m.nao_comungantes == null ? "Não informado" : "Total informado pela administração";
        $("dash-referencia").textContent = m.data_referencia ? "Levantamento de " + dataFormatada(m.data_referencia) : "Totais ainda não informados";
        renderSociedades(dados.sociedades);
        renderAgenda(dados.agenda);
        $("dash-publicados").textContent = numero(dados.acampamentos.publicados);
        $("dash-em-destaque").textContent = numero(dados.acampamentos.em_destaque);
        $("dash-inscricoes").textContent = numero(dados.acampamentos.inscricoes);
        $("dash-doacoes").textContent = numero(dados.acampamentos.doacoes);
        preencherForm();
    }
    function abrirEdicao() {
        if (ocupacao || !dadosAtuais) return;
        edicao.open = true;
        edicao.scrollIntoView({block:"nearest",behavior:"smooth"});
        form.elements.namedItem("comungantes").focus({preventScroll:true});
    }
    $("dash-abrir-edicao").addEventListener("click",abrirEdicao);
    $("dash-cancelar").addEventListener("click",() => {
        if (ocupacao) return;
        preencherForm(); edicao.open = false; mensagem(""); mensagemForm("");
    });
    form.addEventListener("submit",async e => {
        e.preventDefault();
        if (ocupacao) return;
        const body = Object.fromEntries(new FormData(form));
        ocupacao = true;
        $("dash-salvar").disabled = true;
        $("dash-cancelar").disabled = true;
        mensagem("");
        mensagemForm("Salvando indicadores...");
        try {
            await api(body);
            try {
                await carregar();
                edicao.open = false;
                mensagemForm("");
                mensagem("Indicadores atualizados com sucesso.");
                $("dash-mensagem").scrollIntoView({block:"nearest",behavior:"smooth"});
            } catch {
                mensagemForm("Os indicadores foram salvos, mas não foi possível atualizar o dashboard. Recarregue a página.",true);
            }
        } catch (erro) {
            mensagemForm(erro.message || "Não foi possível salvar os dados.",true);
        } finally {
            ocupacao = false;
            $("dash-salvar").disabled = false;
            $("dash-cancelar").disabled = false;
        }
    });
    $("botao-sair-admin").addEventListener("click",async () => {
        try {
            const r = await fetch("/api/admin/logout",{method:"POST",credentials:"same-origin"});
            if (!r.ok) throw new Error("Não foi possível encerrar a sessão.");
            location.replace("index.html");
        } catch (erro) {
            if ($("dash-painel").hidden) $("dash-carregando").textContent = erro.message;
            else mensagem(erro.message,true);
        }
    });
    $("dash-data").textContent = new Intl.DateTimeFormat("pt-BR",{dateStyle:"full",timeZone:"America/Sao_Paulo"}).format(new Date());
    carregar().then(() => {
        $("dash-carregando").hidden = true;
        $("dash-painel").hidden = false;
    }).catch(erro => {
        $("dash-carregando").textContent = erro.message || "Erro ao carregar o dashboard. Recarregue a página.";
    });
})();
