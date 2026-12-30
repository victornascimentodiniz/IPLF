import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { dataValida, validarPeriodo } from "../netlify/lib/datas-acampamento.mjs";

test("validação de datas civis, inclusive dias inexistentes", () => {
    assert.equal(dataValida("2028-02-29"), true);
    for (const data of ["2027-02-29", "2026-02-30", "2026-13-01", "", "0000-01-01"])
        assert.equal(dataValida(data), false);
});

test("período de inscrições pode anteceder o evento e terminar no último dia", () => {
    assert.equal(validarPeriodo("2027-02-10", "2027-02-13", "2027-01-01", "2027-02-13"), null);
});

test("datas inconsistentes são recusadas", () => {
    assert.ok(validarPeriodo("2027-02-10", "2027-02-09", "2027-01-01", "2027-02-09"));
    assert.ok(validarPeriodo("2027-02-10", "2027-02-13", "2027-02-01", "2027-01-01"));
    assert.ok(validarPeriodo("2027-02-10", "2027-02-13", "2027-02-01", "2027-02-14"));
});

const browser = vm.createContext({});
vm.runInContext(readFileSync(new URL("../acampamento-estado.js", import.meta.url), "utf8"), browser);

test("evento finalizado ou encerrado manualmente só permite consultar detalhes", () => {
    for (const situacao_publica of ["finalizado", "encerrado"]) {
        const evento = { id: "abc", situacao_publica, inscricoes_abertas: false, doacoes_abertas: false };
        assert.equal(browser.eventoArquivado(evento), true);
        assert.match(browser.acoesAcampamento(evento), /VER DETALHES/);
        assert.doesNotMatch(browser.acoesAcampamento(evento), /INSCREVA-SE|FAÇA UMA DOAÇÃO/);
    }
});
test("inscrições e doações são controladas independentemente", () => {
    const evento = { id: "abc", situacao_publica: "em_andamento", inscricoes_abertas: false, doacoes_abertas: true };
    assert.match(browser.acoesAcampamento(evento), /FAÇA UMA DOAÇÃO/);
    assert.doesNotMatch(browser.acoesAcampamento(evento), /INSCREVA-SE/);
    assert.equal(browser.eventoArquivado(evento), false);
});
