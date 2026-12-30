import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validarIndicadores, totalMembros, obterDashboard, salvarIndicadores } from "../netlify/lib/dashboard.mjs";

const hoje = "2026-12-30";
const vazio = {comungantes:"",nao_comungantes:"",membros_ump:"",membros_saf:"",membros_uph:"",data_referencia:""};
test("não confunde quantidades não informadas com zero", () => {
    const m = validarIndicadores(vazio,hoje);
    assert.equal(m.comungantes,null);
    assert.equal(m.data_referencia,null);
    assert.equal(totalMembros(m),null);
    const z = validarIndicadores({...vazio,comungantes:"0",nao_comungantes:"0",data_referencia:hoje},hoje);
    assert.equal(totalMembros(z),0);
});
test("total da igreja não soma os membros das sociedades novamente", () => {
    const m = validarIndicadores({...vazio,comungantes:"90",nao_comungantes:"20",membros_ump:"30",membros_saf:"40",membros_uph:"32",data_referencia:hoje},hoje);
    assert.equal(totalMembros(m),110);
    assert.equal(m.membros_ump,30);
    assert.equal(totalMembros({...m,nao_comungantes:null}),null);
});
test("rejeita negativos, decimais, booleanos, arrays e números inválidos", () => {
    for (const n of [-1,1.5,true,[],{}, "1e2","01.5",1000001,Infinity]) {
        assert.throws(() => validarIndicadores({...vazio,comungantes:n,data_referencia:hoje},hoje));
    }
});
test("requer todos os campos e data de referência válida, sem aceitar datas futuras", () => {
    assert.throws(() => validarIndicadores({comungantes:10,data_referencia:hoje},hoje));
    for (const d of ["",null,"2026-02-30","2026-12-31","1899-12-31"]) {
        assert.throws(() => validarIndicadores({...vazio,membros_saf:5,data_referencia:d},hoje));
    }
});
test("dashboard agrega sociedades sem inventar quantitativos e mantém dados do acampamento", async () => {
    const result = [
        [{comungantes:40,nao_comungantes:20,membros_ump:7,membros_saf:null,membros_uph:0,data_referencia:hoje}],
        [{slug:"ump",proximas:2,realizadas_ano:4},{slug:"saf",proximas:1,realizadas_ano:3},{slug:"uph",proximas:0,realizadas_ano:0}],
        [{titulo:"Reunião",slug:"ump"}],
        [{publicados:2,em_destaque:1,inscricoes:8,doacoes:2}]
    ];
    const queries = [];
    const db = {sql: async (strings) => {queries.push(strings.join(" ")); return result[queries.length-1];}};
    const d = await obterDashboard(db);
    assert.equal(d.membros.total,60);
    assert.deepEqual(d.sociedades.map(s=>s.membros),[7,null,0]);
    assert.equal(d.agenda.length,1);
    assert.equal(d.acampamentos.doacoes,2);
    assert.match(queries[1],/America\/Sao_Paulo/);
    assert.match(queries[2],/status = 'programada'/);
});
test("salva indicadores em uma única instrução parametrizada", async () => {
    let consulta;
    let parametros;
    const db = {sql:async (strings,...values)=>{consulta=strings.join("?");parametros=values;}};
    const dados = validarIndicadores({...vazio,comungantes:"42",data_referencia:hoje},hoje);
    await salvarIndicadores(db,dados);
    assert.match(consulta,/ON CONFLICT \(id\) DO UPDATE/);
    assert.deepEqual(parametros,[42,null,null,null,null,hoje]);
});
test("admin.html é dashboard e mantém atalhos para as outras áreas", () => {
    const painel = readFileSync(new URL("../admin.html",import.meta.url),"utf8");
    const camps = readFileSync(new URL("../admin-acampamentos.html",import.meta.url),"utf8");
    const sociedades = readFileSync(new URL("../admin-sociedades.html",import.meta.url),"utf8");
    assert.match(painel,/id="dash-painel"[^>]*hidden/);
    assert.match(painel,/admin-dashboard\.js/);
    assert.match(painel,/href="admin-acampamentos\.html"/);
    assert.match(camps,/id="form-acampamento"/);
    assert.match(camps,/src="admin\.js"/);
    assert.match(camps,/href="admin\.html"[^>]*>Dashboard/);
    assert.match(sociedades,/href="admin\.html"[^>]*>Dashboard/);
});
