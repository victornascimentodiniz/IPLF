import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { validarSlug, validarAno, validarDiretoria, validarAtividade, validarId, listarSociedades, DadosInvalidos } from "../netlify/lib/sociedades.mjs";

test("somente as três sociedades definidas podem ser gerenciadas", () => {
  for (const slug of ["ump", "saf", "uph"]) assert.equal(validarSlug(slug), slug);
  assert.throws(() => validarSlug("upa"), DadosInvalidos);
});

test("diretoria por ano admite os cinco cargos e rejeita cadastro totalmente vazio", () => {
  assert.equal(validarAno("2027"), 2027);
  assert.throws(() => validarAno(2201), DadosInvalidos);
  assert.throws(() => validarAno(null), DadosInvalidos);
  const d = validarDiretoria({ano:2027,presidente:"   Pessoa de teste   ",vice_presidente:"Vice",secretario:"Secretário",tesoureiro:"Tesoureiro",conselheiro:"Conselheiro"});
  assert.equal(d.presidente,"Pessoa de teste");
  assert.equal(d.conselheiro,"Conselheiro");
  assert.throws(() => validarDiretoria({ano:2027}), DadosInvalidos);
});

test("atividade valida data real, horário, descrição e situação", () => {
  const dados = {titulo:"Atividade",data:"2027-01-15",horario:"19:30",status:"programada"};
  assert.equal(validarAtividade(dados).horario, "19:30");
  assert.equal(validarAtividade({...dados,horario:""}).horario, null);
  assert.throws(() => validarAtividade({...dados,data:"2027-02-29"}), DadosInvalidos);
  assert.throws(() => validarAtividade({...dados,horario:"25:00"}), DadosInvalidos);
  assert.throws(() => validarAtividade({...dados,status:"outro"}), DadosInvalidos);
  assert.throws(() => validarId("x"), DadosInvalidos);
});

test("a consulta separa diretorias e atividades por sociedade", async () => {
  const fixtures = [[{slug:"ump"},{slug:"saf"}],[{sociedade_slug:"ump",ano:2026}],[{sociedade_slug:"saf",titulo:"Atividade"}]];
  let indice = 0;
  const resultado = await listarSociedades({sql:async () => fixtures[indice++]});
  assert.equal(resultado[0].diretorias.length,1);
  assert.equal(resultado[0].atividades.length,0);
  assert.equal(resultado[1].diretorias.length,0);
  assert.equal(resultado[1].atividades.length,1);
});

const browser = vm.createContext({});
vm.runInContext(readFileSync(new URL("../sociedades-ui.js",import.meta.url),"utf8"),browser);
test("calendário calcula primeiro dia e ano bissexto", () => {
  const fevereiro = browser.socDiasMes(2028,1);
  assert.equal(fevereiro.total,29);
  assert.equal(fevereiro.inicio,2);
  assert.equal(browser.socDiasMes(2027,1).total,28);
});

test("interface escapa texto e não executa HTML fornecido pelo administrador", () => {
  assert.equal(browser.socEscape("<script>"),"&lt;script&gt;");
  const item = browser.socAtividade({titulo:"<img src=x onerror=alert(1)>",data:"2027-02-01",status:"programada"});
  assert.doesNotMatch(item,/<img/);
  assert.match(item,/&lt;img/);
});
test("atividade passada não é marcada automaticamente como realizada", () => {
  assert.equal(browser.socEstado({data:"2026-01-01",status:"programada"},"2026-12-30"),"Data passada");
  assert.equal(browser.socEstado({data:"2027-01-01",status:"cancelada"},"2026-12-30"),"Cancelada");
});
