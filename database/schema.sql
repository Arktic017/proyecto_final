-- ============================================================================
-- SIMEC Dashboard — Esquema de base de datos
-- PostgreSQL 14+
-- ============================================================================
-- Este script crea todas las tablas, índices, vistas y triggers necesarios
-- para el sistema integrado de chatbot SIMEC.
--
-- Ejecutar con: psql simec < schema.sql
-- ============================================================================

-- Extensiones requeridas
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";    -- búsqueda de texto

-- ============================================================================
-- TABLA: users
-- Usuarios del dashboard (administradores y agentes humanos)
-- ============================================================================
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'agent'
                    CHECK (role IN ('admin', 'agent', 'viewer')),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- TABLA: conversations
-- Cada conversación corresponde a un número de WhatsApp único.
-- ============================================================================
CREATE TABLE conversations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number        VARCHAR(20)  NOT NULL UNIQUE,
    contact_name        VARCHAR(150),
    status              VARCHAR(20)  NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'closed', 'blocked')),
    human_takeover      BOOLEAN      NOT NULL DEFAULT FALSE,
    assigned_user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    lead_score          INTEGER      NOT NULL DEFAULT 0
                        CHECK (lead_score BETWEEN 0 AND 100),
    tags                TEXT[]       NOT NULL DEFAULT '{}',
    first_message_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    last_message_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    closed_at           TIMESTAMPTZ,
    notes               TEXT
);

CREATE INDEX idx_conversations_phone        ON conversations(phone_number);
CREATE INDEX idx_conversations_status       ON conversations(status);
CREATE INDEX idx_conversations_last_msg     ON conversations(last_message_at DESC);
CREATE INDEX idx_conversations_lead_score   ON conversations(lead_score DESC);

-- ============================================================================
-- TABLA: messages
-- Cada mensaje individual (entrante o saliente).
-- ============================================================================
CREATE TABLE messages (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id     UUID         NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    whatsapp_message_id VARCHAR(100) UNIQUE,             -- para deduplicación
    direction           VARCHAR(10)  NOT NULL
                        CHECK (direction IN ('inbound', 'outbound')),
    sender_role         VARCHAR(20)  NOT NULL
                        CHECK (sender_role IN ('user', 'bot', 'agent', 'system')),
    content             TEXT         NOT NULL,
    intent              VARCHAR(50),                      -- clasificación opcional
    tokens_in           INTEGER      NOT NULL DEFAULT 0,
    tokens_out          INTEGER      NOT NULL DEFAULT 0,
    latency_ms          INTEGER      NOT NULL DEFAULT 0,  -- tiempo de respuesta del LLM
    cost_usd            NUMERIC(10,6) NOT NULL DEFAULT 0, -- costo estimado
    metadata            JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation  ON messages(conversation_id, created_at);
CREATE INDEX idx_messages_created_at    ON messages(created_at DESC);
CREATE INDEX idx_messages_intent        ON messages(intent) WHERE intent IS NOT NULL;
CREATE INDEX idx_messages_direction     ON messages(direction);
CREATE INDEX idx_messages_content_trgm  ON messages USING GIN (content gin_trgm_ops);

-- ============================================================================
-- TABLA: knowledge_base
-- Catálogo, FAQs y documentación que alimenta al bot (RAG futuro).
-- ============================================================================
CREATE TABLE knowledge_base (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           VARCHAR(255) NOT NULL,
    category        VARCHAR(50)  NOT NULL,    -- 'producto', 'faq', 'precio', etc.
    content         TEXT         NOT NULL,
    keywords        TEXT[]       NOT NULL DEFAULT '{}',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_kb_category    ON knowledge_base(category);
CREATE INDEX idx_kb_is_active   ON knowledge_base(is_active);
CREATE INDEX idx_kb_content     ON knowledge_base USING GIN (content gin_trgm_ops);

-- ============================================================================
-- TABLA: leads
-- Prospectos calificados extraídos de las conversaciones.
-- ============================================================================
CREATE TABLE leads (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id     UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    contact_name        VARCHAR(150),
    business_name       VARCHAR(200),
    phone_number        VARCHAR(20)  NOT NULL,
    email               VARCHAR(255),
    interest            VARCHAR(100),         -- 'cctv', 'redes', 'cableado', etc.
    estimated_value     NUMERIC(12,2),
    status              VARCHAR(20)  NOT NULL DEFAULT 'new'
                        CHECK (status IN ('new', 'contacted', 'quoted', 'won', 'lost')),
    source              VARCHAR(50)  NOT NULL DEFAULT 'whatsapp_bot',
    notes               TEXT,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leads_status       ON leads(status);
CREATE INDEX idx_leads_created_at   ON leads(created_at DESC);
CREATE INDEX idx_leads_conversation ON leads(conversation_id);

-- ============================================================================
-- TABLA: settings
-- Configuración del bot editable desde el dashboard.
-- ============================================================================
CREATE TABLE settings (
    key             VARCHAR(100) PRIMARY KEY,
    value           JSONB        NOT NULL,
    description     TEXT,
    updated_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- TABLA: audit_log
-- Bitácora de acciones administrativas (requerido para defensa de seguridad).
-- ============================================================================
CREATE TABLE audit_log (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(50)  NOT NULL,    -- 'login', 'update_setting', 'block_user', etc.
    entity_type     VARCHAR(50),              -- 'conversation', 'setting', 'user', etc.
    entity_id       VARCHAR(100),
    details         JSONB        NOT NULL DEFAULT '{}'::jsonb,
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_user         ON audit_log(user_id, created_at DESC);
CREATE INDEX idx_audit_created_at   ON audit_log(created_at DESC);
CREATE INDEX idx_audit_action       ON audit_log(action);

-- ============================================================================
-- TRIGGER: actualizar updated_at automáticamente
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_kb_updated_at
    BEFORE UPDATE ON knowledge_base
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_leads_updated_at
    BEFORE UPDATE ON leads
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================================================
-- TRIGGER: actualizar last_message_at en conversations al insertar mensaje
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE conversations
    SET last_message_at = NEW.created_at
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversation_last_message
    AFTER INSERT ON messages
    FOR EACH ROW EXECUTE FUNCTION trigger_update_conversation_last_message();

-- ============================================================================
-- VISTAS: agregaciones para el dashboard de métricas
-- ============================================================================

-- Resumen general del último periodo
CREATE OR REPLACE VIEW v_dashboard_kpis AS
SELECT
    (SELECT COUNT(*) FROM conversations WHERE last_message_at > NOW() - INTERVAL '7 days') AS active_conversations_7d,
    (SELECT COUNT(*) FROM messages WHERE created_at > NOW() - INTERVAL '24 hours') AS messages_24h,
    (SELECT COUNT(*) FROM messages WHERE created_at > NOW() - INTERVAL '7 days') AS messages_7d,
    (SELECT COALESCE(AVG(latency_ms), 0)::INTEGER FROM messages
        WHERE direction = 'outbound'
        AND sender_role = 'bot'
        AND created_at > NOW() - INTERVAL '7 days') AS avg_latency_ms_7d,
    (SELECT COALESCE(SUM(cost_usd), 0) FROM messages WHERE created_at > NOW() - INTERVAL '7 days') AS cost_usd_7d,
    (SELECT COALESCE(SUM(tokens_in + tokens_out), 0) FROM messages WHERE created_at > NOW() - INTERVAL '7 days') AS tokens_7d,
    (SELECT COUNT(*) FROM leads WHERE created_at > NOW() - INTERVAL '7 days') AS new_leads_7d,
    (SELECT COUNT(*) FROM conversations WHERE human_takeover = TRUE) AS in_human_takeover;

-- Mensajes por día (últimos 30 días) para gráfica
CREATE OR REPLACE VIEW v_messages_per_day AS
SELECT
    DATE(created_at) AS day,
    COUNT(*) FILTER (WHERE direction = 'inbound')  AS inbound_count,
    COUNT(*) FILTER (WHERE direction = 'outbound') AS outbound_count,
    COUNT(*) AS total
FROM messages
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY day;

-- Top intents (últimos 7 días)
CREATE OR REPLACE VIEW v_top_intents AS
SELECT
    intent,
    COUNT(*) AS occurrences
FROM messages
WHERE intent IS NOT NULL
    AND created_at > NOW() - INTERVAL '7 days'
GROUP BY intent
ORDER BY occurrences DESC
LIMIT 10;

-- Distribución por hora del día (mapa de calor)
CREATE OR REPLACE VIEW v_messages_by_hour AS
SELECT
    EXTRACT(DOW  FROM created_at)::INTEGER AS day_of_week,   -- 0=domingo
    EXTRACT(HOUR FROM created_at)::INTEGER AS hour_of_day,
    COUNT(*) AS message_count
FROM messages
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY day_of_week, hour_of_day
ORDER BY day_of_week, hour_of_day;
