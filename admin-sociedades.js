(() => {
    const $ = id => document.getElementById(id);
    let sociedades = [];
    let selecionada = null;
    let editandoDiretoria = false;
    let atividadeId = "";
    let ocupado = false;
    const formSociedade = $("form-sociedade");
    const formDiretoria = $("form-diretoria");
    const formAtividade = $("form-atividade");
    const mensagem = $("admin-soc-mensagem");

    function notificar(texto, erro = false) {
        mensagem.textContent = texto;
        mensagem.classList.toggle("is-error", erro);
        mensagem.classList.toggle("is-success", !erro && !!texto);
    }
    function formularioDados(form) { return Object.fromEntries(new FormData(form)); }
    async function api(body) {
        const resposta = await fetch("/api/admin/sociedades", {
            method: body ? "POST" : "GET", credentials:"same-origin", cache:"no-store",
            ...(body ? {headers: {"Content-Type":"application/json"}, body: JSON.stringify(body)} : {})
        });
        if (resposta.status === 401) {
            location.replace("index.html");
            throw new Error("Sessão expirada.");
        }
        const dados = await resposta.json();
        if (!resposta.ok) throw new Error(dados.erro || "Não foi possível concluir a operação.");
        return dados;
    }
    function limparDiretoria() {
        editandoDiretoria = false;
        formDiretoria.reset();
        $("diretoria-ano").readOnly = false;
        $("diretoria-ano").value = socHoje().slice(0,4);
        $("diretoria-form-titulo").textContent = "Cadastrar diretoria";
    }
    function limparAtividade() {
        atividadeId = "";
        formAtividade.reset();
        $("atividade-data").value = socHoje();
        $("atividade-form-titulo").textContent = "Cadastrar atividade";
    }
    function preencherPerfil() {
        $("admin-descricao").value = selecionada.descricao || "";
        $("admin-historia").value = selecionada.historia || "";
        $("ver-sociedade-publica").href = "sociedades.html?sociedade=" + encodeURIComponent(selecionada.slug);
    }
    function renderListas() {
        $("admin-diretorias").innerHTML = selecionada.diretorias.length ? selecionada.diretorias.map(d =>
            '<details class="soc-history"><summary>Mandato · ' + socEscape(d.ano) + '</summary>' + socDiretoria(d) +
            '<div class="soc-row-actions"><button type="button" class="soc-button soc-secondary" data-editar-diretoria="' + d.ano +
            '">Editar</button><button type="button" class="soc-button soc-danger" data-excluir-diretoria="' + d.ano + '">Excluir</button></div></details>'
        ).join("") : socVazio("Nenhuma diretoria cadastrada.");
        const filtro = $("filtro-atividades").value;
        const lista = selecionada.atividades.filter(a => filtro === "todas" || a.status === filtro).slice().reverse();
        $("admin-atividades").innerHTML = lista.length ? lista.map(a => socAtividade(a,
            '<div class="soc-row-actions"><button type="button" class="soc-button soc-secondary" data-editar-atividade="' +
            socEscape(a.id) + '">Editar</button><button type="button" class="soc-button soc-danger" data-excluir-atividade="' +
            socEscape(a.id) + '">Excluir</button></div>')).join("") : socVazio("Nenhuma atividade encontrada.");
    }
    function selecionar(slug) {
        selecionada = sociedades.find(s => s.slug === slug) || sociedades[0];
        if (!selecionada) return;
        $("admin-sociedade").value = selecionada.slug;
        preencherPerfil(); limparDiretoria(); limparAtividade(); renderListas(); notificar("");
    }
    async function carregar(inicial = false) {
        const dados = await api();
        sociedades = dados.sociedades || [];
        if (!sociedades.length) throw new Error("Nenhuma sociedade foi encontrada. Verifique a migração do banco de dados.");
        if (inicial) {
            $("admin-sociedade").innerHTML = sociedades.map(s =>
                '<option value="' + socEscape(s.slug) + '">' + socEscape(s.sigla + " — " + s.nome) + '</option>'
            ).join("");
            selecionar(new URLSearchParams(location.search).get("sociedade"));
        } else {
            selecionada = sociedades.find(s => s.slug === selecionada.slug) || sociedades[0];
            renderListas();
        }
    }
    async function operar(dados, mensagemSucesso, depois) {
        if (ocupado || !selecionada) return;
        ocupado = true; notificar("Salvando...");
        const toolbar = $("admin-sociedade");
        toolbar.disabled = true;
        const botoes = [...document.querySelectorAll("#painel-sociedades button")].filter(b => !b.disabled);
        botoes.forEach(b => b.disabled = true);
        try {
            await api({ sociedade: selecionada.slug, ...dados });
            // A operação já foi persistida; a consulta subsequente pode falhar independentemente.
            try { await carregar(); } catch (erro) {
                notificar("A alteração foi salva, mas não foi possível atualizar a lista. Recarregue a página.", true);
                return;
            }
            if (depois) depois();
            notificar(mensagemSucesso);
        } catch (erro) { notificar(erro.message, true); }
        finally {
            ocupado = false; toolbar.disabled = false; botoes.forEach(b => b.disabled = false);
        }
    }
    $("admin-sociedade").addEventListener("change", e => selecionar(e.target.value));
    $("nova-diretoria").addEventListener("click", limparDiretoria);
    $("nova-atividade").addEventListener("click", limparAtividade);
    $("filtro-atividades").addEventListener("change", () => selecionada && renderListas());
    formSociedade.addEventListener("submit", e => {
        e.preventDefault(); operar({acao:"salvarSociedade", ...formularioDados(formSociedade)}, "Informações atualizadas com sucesso.", preencherPerfil);
    });
    formDiretoria.addEventListener("submit", e => {
        e.preventDefault(); operar({acao:"salvarDiretoria", ...formularioDados(formDiretoria), editar:editandoDiretoria}, "Diretoria salva com sucesso.", limparDiretoria);
    });
    formAtividade.addEventListener("submit", e => {
        e.preventDefault(); operar({acao:"salvarAtividade", ...formularioDados(formAtividade), id:atividadeId}, "Atividade salva com sucesso.", limparAtividade);
    });
    $("admin-diretorias").addEventListener("click", e => {
        const editar = e.target.closest("[data-editar-diretoria]");
        const excluir = e.target.closest("[data-excluir-diretoria]");
        if (!selecionada || ocupado) return;
        if (editar) {
            const d = selecionada.diretorias.find(d => String(d.ano) === editar.dataset.editarDiretoria);
            if (!d) return;
            editandoDiretoria = true;
            $("diretoria-ano").value = d.ano;
            $("diretoria-ano").readOnly = true;
            for (const [chave] of SOC_CARGOS) formDiretoria.elements[chave].value = d[chave] || "";
            $("diretoria-form-titulo").textContent = "Editar diretoria de " + d.ano;
            formDiretoria.scrollIntoView({behavior:"smooth",block:"start"});
        }
        if (excluir && confirm("Excluir esta diretoria do histórico?")) {
            operar({acao:"excluirDiretoria",ano:excluir.dataset.excluirDiretoria},"Diretoria excluída.",limparDiretoria);
        }
    });
    $("admin-atividades").addEventListener("click", e => {
        const editar = e.target.closest("[data-editar-atividade]");
        const excluir = e.target.closest("[data-excluir-atividade]");
        if (!selecionada || ocupado) return;
        if (editar) {
            const a = selecionada.atividades.find(a => a.id === editar.dataset.editarAtividade);
            if (!a) return;
            atividadeId = a.id;
            for (const campo of ["titulo","data","horario","local","descricao","status"])
                formAtividade.elements[campo].value = a[campo] || "";
            $("atividade-form-titulo").textContent = "Editar atividade";
            formAtividade.scrollIntoView({behavior:"smooth",block:"start"});
        }
        if (excluir && confirm("Excluir esta atividade do calendário?"))
            operar({acao:"excluirAtividade",id:excluir.dataset.excluirAtividade},"Atividade excluída.",limparAtividade);
    });
    async function sair() {
        try {
            const r = await fetch("/api/admin/logout",{method:"POST",credentials:"same-origin"});
            if (!r.ok) throw new Error("Não foi possível encerrar a sessão.");
            location.replace("index.html");
        } catch (erro) { notificar(erro.message, true); }
    }
    $("botao-sair-admin").addEventListener("click", sair);
    document.querySelectorAll("[data-mobile-admin-logout]").forEach(b => b.addEventListener("click", sair));
    carregar(true).then(() => {
        $("admin-carregando").hidden = true;
        $("painel-sociedades").hidden = false;
    }).catch(erro => {
        $("admin-carregando").textContent = erro.message;
    });
})();
