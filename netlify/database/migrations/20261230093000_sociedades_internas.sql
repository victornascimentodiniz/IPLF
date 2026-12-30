-- Sociedades internas do IPLF. Não altera as tabelas de acampamentos.
CREATE TABLE sociedades_internas (
    slug VARCHAR(30) PRIMARY KEY,
    sigla VARCHAR(10) NOT NULL UNIQUE,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    historia TEXT NOT NULL DEFAULT '',
    ordem INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sociedade_diretorias (
    sociedade_slug VARCHAR(30) NOT NULL REFERENCES sociedades_internas(slug) ON DELETE RESTRICT,
    ano INTEGER NOT NULL CHECK (ano BETWEEN 1900 AND 2200),
    presidente VARCHAR(150),
    vice_presidente VARCHAR(150),
    secretario VARCHAR(150),
    tesoureiro VARCHAR(150),
    conselheiro VARCHAR(150),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (sociedade_slug, ano)
);

CREATE TABLE sociedade_atividades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sociedade_slug VARCHAR(30) NOT NULL REFERENCES sociedades_internas(slug) ON DELETE RESTRICT,
    titulo VARCHAR(150) NOT NULL,
    data DATE NOT NULL,
    horario TIME,
    local VARCHAR(200),
    descricao TEXT NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'programada'
        CHECK (status IN ('programada', 'realizada', 'cancelada')),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sociedade_atividades_data ON sociedade_atividades(sociedade_slug, data, horario);

INSERT INTO sociedades_internas (slug, sigla, nome, descricao, ordem)
VALUES
    ('ump', 'UMP', 'União de Mocidade Presbiteriana', 'Conheça a diretoria e as atividades da mocidade.', 1),
    ('saf', 'SAF', 'Sociedade Auxiliadora Feminina', 'Conheça a diretoria e as atividades das mulheres.', 2),
    ('uph', 'UPH', 'União Presbiteriana de Homens', 'Conheça a diretoria e as atividades dos homens.', 3)
ON CONFLICT (slug) DO NOTHING;
