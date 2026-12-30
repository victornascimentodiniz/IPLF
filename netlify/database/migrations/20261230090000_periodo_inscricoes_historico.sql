-- Datas de inscrição independentes do calendário do evento.
-- Compatível com registros antigos: preserva os dados e usa a data de
-- cadastro como abertura histórica e a data final do evento como fechamento.
ALTER TABLE acampamentos
    ADD COLUMN data_inscricao_inicio DATE,
    ADD COLUMN data_inscricao_fim DATE;

UPDATE acampamentos
SET data_inscricao_inicio = LEAST(
        (criado_em AT TIME ZONE 'America/Sao_Paulo')::date,
        data_inicio
    ),
    data_inscricao_fim = data_fim;

ALTER TABLE acampamentos
    ADD CONSTRAINT chk_periodo_inscricoes CHECK (
        (data_inscricao_inicio IS NULL AND data_inscricao_fim IS NULL)
        OR (
            data_inscricao_inicio IS NOT NULL AND data_inscricao_fim IS NOT NULL
            AND data_inscricao_inicio <= data_inscricao_fim
            AND data_inscricao_inicio <= data_fim
            AND data_inscricao_fim <= data_fim
        )
    );

-- O estado é calculado a cada consulta; não requer tarefa agendada.
-- "aberto" significa publicado; "rascunho" permanece privado;
-- "encerrado" permite encerramento manual.
CREATE VIEW acampamentos_situacao AS
WITH calendario AS (
    SELECT a.*,
        (CURRENT_TIMESTAMP AT TIME ZONE 'America/Sao_Paulo')::date AS hoje,
        COALESCE(data_inscricao_inicio,
            LEAST((criado_em AT TIME ZONE 'America/Sao_Paulo')::date, data_inicio)
        ) AS abertura_inscricoes,
        COALESCE(data_inscricao_fim, data_fim) AS fechamento_inscricoes
    FROM acampamentos a
)
SELECT calendario.*,
    CASE
        WHEN status = 'rascunho' THEN 'rascunho'
        WHEN hoje > data_fim THEN 'finalizado'
        WHEN status = 'encerrado' THEN 'encerrado'
        WHEN hoje < abertura_inscricoes THEN 'em_breve'
        WHEN hoje >= data_inicio THEN 'em_andamento'
        WHEN hoje > fechamento_inscricoes THEN 'inscricoes_encerradas'
        ELSE 'inscricoes_abertas'
    END AS situacao_publica,
    (status = 'aberto' AND hoje BETWEEN abertura_inscricoes AND fechamento_inscricoes
        AND hoje <= data_fim) AS inscricoes_abertas,
    (status = 'aberto' AND hoje BETWEEN abertura_inscricoes AND data_fim) AS doacoes_abertas,
    (status = 'aberto' AND hoje BETWEEN abertura_inscricoes AND data_fim) AS exibir_home
FROM calendario;
