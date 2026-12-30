-- Totais declarados pelo administrador; não pressupõe cadastro individual de membros.
-- NULL significa que a informação ainda não foi fornecida; zero é um total informado.
CREATE TABLE igreja_indicadores (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    comungantes INTEGER CHECK (comungantes BETWEEN 0 AND 1000000),
    nao_comungantes INTEGER CHECK (nao_comungantes BETWEEN 0 AND 1000000),
    membros_ump INTEGER CHECK (membros_ump BETWEEN 0 AND 1000000),
    membros_saf INTEGER CHECK (membros_saf BETWEEN 0 AND 1000000),
    membros_uph INTEGER CHECK (membros_uph BETWEEN 0 AND 1000000),
    data_referencia DATE,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_indicadores_data CHECK (
        data_referencia IS NOT NULL OR
        (comungantes IS NULL AND nao_comungantes IS NULL AND membros_ump IS NULL
            AND membros_saf IS NULL AND membros_uph IS NULL)
    )
);

INSERT INTO igreja_indicadores (id) VALUES (1);
