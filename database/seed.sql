-- ============================================================================
-- SIMEC Dashboard — Datos iniciales (seed)
-- ============================================================================
-- Ejecutar después de schema.sql:
--   psql simec < seed.sql
-- ============================================================================

-- ⚠️ El usuario administrador se crea con:
--    npm run create-admin
--
-- Esto evita guardar hashes de contraseñas en archivos versionados.

-- Configuración inicial del bot (editable desde el dashboard)
INSERT INTO settings (key, value, description) VALUES
(
    'system_prompt',
    '"SIMEC – Soluciones tecnológicas en Tuxpan, Veracruz.\n\nEres un asistente de ventas y soporte. Responde de forma breve, cordial y profesional. Si no sabes algo, indica que un asesor se pondrá en contacto al 7821822154.\n\nServicios: CCTV, control de acceso, sistemas contra incendios, cómputo, cableado estructurado, redes, internet, enlaces punto a punto."'::jsonb,
    'Prompt del sistema enviado a Gemini en cada interacción'
),
(
    'business_hours',
    '{"timezone": "America/Mexico_City", "monday": {"open": "09:00", "close": "18:00"}, "tuesday": {"open": "09:00", "close": "18:00"}, "wednesday": {"open": "09:00", "close": "18:00"}, "thursday": {"open": "09:00", "close": "18:00"}, "friday": {"open": "09:00", "close": "18:00"}, "saturday": {"open": "09:00", "close": "14:00"}, "sunday": null}'::jsonb,
    'Horario laboral para mensajes automáticos fuera de horario'
),
(
    'after_hours_message',
    '"Gracias por escribir a SIMEC. Nuestro horario es lunes a viernes 9-18 hrs y sábados 9-14 hrs. Te respondemos en cuanto abramos. Si es urgente, llama al 7821822154."'::jsonb,
    'Mensaje enviado fuera de horario laboral'
),
(
    'fallback_message',
    '"Disculpa, estoy teniendo problemas técnicos en este momento. Un asesor te contactará pronto. También puedes llamar al 7821822154."'::jsonb,
    'Mensaje cuando el LLM falla'
),
(
    'rate_limit_per_user',
    '{"max_messages": 20, "window_minutes": 5}'::jsonb,
    'Límite de mensajes por usuario para prevenir spam'
),
(
    'gemini_model',
    '"models/gemini-2.5-flash"'::jsonb,
    'Modelo de Gemini en uso'
),
(
    'context_window',
    '15'::jsonb,
    'Cantidad de mensajes previos enviados como contexto al LLM'
);

-- Categorías iniciales de la base de conocimiento (vacías, llenar desde UI)
-- Solo a modo de ejemplo:
INSERT INTO knowledge_base (title, category, content, keywords) VALUES
(
    'Servicios principales de SIMEC',
    'producto',
    'SIMEC ofrece: CCTV (cámaras de videovigilancia), control de acceso personal y vehicular, sistemas contra incendios, venta y mantenimiento de equipo de cómputo e impresión, cableado estructurado, redes, internet, enlaces punto a punto, asesoría y consultoría tecnológica.',
    ARRAY['servicios', 'productos', 'que hacen', 'que ofrecen']
),
(
    'Datos de contacto',
    'general',
    'Teléfono: 782 182 2154. Ubicación: Tuxpan, Veracruz. Horario: lunes a viernes 9:00-18:00, sábados 9:00-14:00.',
    ARRAY['contacto', 'telefono', 'ubicacion', 'horario', 'donde']
);
