-- ============================================================================
-- SIMEC Dashboard — Datos de ejemplo para desarrollo
-- ============================================================================
-- Genera conversaciones y mensajes ficticios de los últimos 30 días
-- para que el dashboard tenga algo que mostrar mientras pruebas.
--
-- ⚠️ NO EJECUTAR EN PRODUCCIÓN
--
-- Ejecutar con: psql simec < database/sample-data.sql
-- ============================================================================

-- Conversaciones de ejemplo
INSERT INTO conversations (phone_number, contact_name, status, lead_score, last_message_at, first_message_at)
VALUES
  ('5217821234567', 'Juan Pérez',          'active', 75, NOW() - INTERVAL '2 hours',  NOW() - INTERVAL '3 days'),
  ('5217829876543', 'María García',        'active', 90, NOW() - INTERVAL '1 day',    NOW() - INTERVAL '5 days'),
  ('5215512345678', 'Tienda La Esperanza', 'active', 45, NOW() - INTERVAL '4 hours',  NOW() - INTERVAL '1 day'),
  ('5217825554433', 'Carlos Mendoza',      'closed', 20, NOW() - INTERVAL '10 days',  NOW() - INTERVAL '15 days'),
  ('5217827778899', 'Ana López',           'active', 60, NOW() - INTERVAL '6 hours',  NOW() - INTERVAL '2 days')
ON CONFLICT (phone_number) DO NOTHING;

-- Generar mensajes ficticios para los últimos 30 días
DO $$
DECLARE
    conv RECORD;
    day_offset INTEGER;
    msg_count  INTEGER;
    i          INTEGER;
    msg_time   TIMESTAMPTZ;
BEGIN
    FOR conv IN SELECT id FROM conversations LIMIT 5 LOOP
        FOR day_offset IN 0..29 LOOP
            -- Entre 0 y 8 mensajes por conversación por día
            msg_count := floor(random() * 8)::INTEGER;
            FOR i IN 1..msg_count LOOP
                msg_time := NOW()
                            - (day_offset || ' days')::INTERVAL
                            - (floor(random() * 24) || ' hours')::INTERVAL;

                -- Mensaje del usuario
                INSERT INTO messages (
                    conversation_id, direction, sender_role, content,
                    intent, latency_ms, created_at
                ) VALUES (
                    conv.id, 'inbound', 'user',
                    (ARRAY[
                        'Hola, me interesa información sobre cámaras de seguridad',
                        '¿Cuánto cuesta una instalación de CCTV?',
                        'Necesito cableado para mi oficina',
                        'Quisiera cotizar control de acceso',
                        '¿Tienen sistemas contra incendios?',
                        'Mi computadora no enciende, ¿pueden ayudarme?',
                        'Buenos días',
                        'Gracias por la información'
                    ])[floor(random() * 8 + 1)],
                    (ARRAY['cotizacion', 'soporte', 'informacion', 'saludo'])[floor(random() * 4 + 1)],
                    0,
                    msg_time
                );

                -- Respuesta del bot (segundos después)
                INSERT INTO messages (
                    conversation_id, direction, sender_role, content,
                    tokens_in, tokens_out, latency_ms, cost_usd, created_at
                ) VALUES (
                    conv.id, 'outbound', 'bot',
                    'Con gusto te apoyo. ¿Me puedes compartir más detalles sobre tu necesidad para poder cotizarte adecuadamente?',
                    floor(random() * 200 + 100)::INTEGER,
                    floor(random() * 150 + 50)::INTEGER,
                    floor(random() * 3000 + 800)::INTEGER,
                    random() * 0.001,
                    msg_time + INTERVAL '3 seconds'
                );
            END LOOP;
        END LOOP;
    END LOOP;
END $$;

-- Algunos leads de ejemplo
INSERT INTO leads (conversation_id, contact_name, business_name, phone_number, interest, estimated_value, status)
SELECT
    id,
    contact_name,
    'Negocio ' || substring(phone_number, 6, 4),
    phone_number,
    (ARRAY['cctv', 'redes', 'cableado', 'sistemas_incendios'])[floor(random() * 4 + 1)],
    (random() * 50000 + 5000)::NUMERIC(12,2),
    (ARRAY['new', 'contacted', 'quoted'])[floor(random() * 3 + 1)]
FROM conversations
WHERE lead_score > 40
LIMIT 3;
