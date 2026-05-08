# Integración con n8n

Esta guía explica cómo modificar tu flujo actual de n8n para que escriba en la base de datos del dashboard.

## Cambios necesarios en el flujo

Tu flujo actual tiene 6 nodos:

```
WhatsApp Trigger → Extract Message Data → AI Assistant → Send WhatsApp Response
                                              ↑
                          Conversation Memory │ Gemini Model
```

Lo vamos a transformar en este flujo robusto:

```
WhatsApp Trigger
    ↓
Extract Message Data
    ↓
[IF] ¿Es texto?  ────── NO → Send "Solo texto por ahora"
    ↓ SÍ
[Postgres] Verificar duplicado por message_id ──── DUPLICADO → Stop
    ↓ NUEVO
[Postgres] Verificar si número está bloqueado ──── BLOQUEADO → Stop
    ↓ OK
[Postgres] Insertar mensaje entrante en `messages`
    ↓
[Postgres] Leer settings (system_prompt, business_hours)
    ↓
[Function] ¿Estamos en horario? ──── NO → Send "Fuera de horario"
    ↓ SÍ
[Postgres] Verificar si conversación está en human_takeover ──── SÍ → Stop
    ↓ NO
AI Assistant (Gemini) ───── ERROR → Send fallback_message
    ↓ OK
[Postgres] Insertar mensaje saliente en `messages` con métricas
    ↓
Send WhatsApp Response
```

## Configuración paso a paso

### 1. Agregar credencial PostgreSQL en n8n

Settings → Credentials → New → **PostgreSQL**

Usa los mismos valores que en `DATABASE_URL` del dashboard:
- Host, puerto, database, user, password

### 2. Insertar mensaje entrante

Después de **Extract Message Data**, agrega un nodo **Postgres → Execute Query**:

```sql
INSERT INTO conversations (phone_number)
  VALUES ('{{ $json.senderPhone }}')
  ON CONFLICT (phone_number) DO UPDATE SET last_message_at = NOW()
  RETURNING id;
```

Guarda el `id` retornado en una variable usando un nodo **Set** (será `conversation_id`).

Luego inserta el mensaje:

```sql
INSERT INTO messages (
  conversation_id, whatsapp_message_id, direction, sender_role, content
) VALUES (
  '{{ $node["Set Conversation"].json.conversation_id }}',
  '{{ $json.whatsappMessageId }}',
  'inbound',
  'user',
  '{{ $json.messageText.replace(/'/g, "''") }}'
);
```

### 3. Leer settings dinámicamente

```sql
SELECT key, value FROM settings WHERE key IN (
  'system_prompt', 'business_hours', 'fallback_message',
  'after_hours_message', 'gemini_model', 'context_window'
);
```

Procesa el resultado en un nodo **Function** para tenerlos como objeto:

```javascript
const settings = {};
for (const item of items) {
  settings[item.json.key] = item.json.value;
}
return [{ json: { settings } }];
```

### 4. Modificar el AI Assistant para usar el prompt dinámico

En el nodo **AI Assistant**, cambia el `systemMessage` por:

```
{{ $node["Get Settings"].json.settings.system_prompt }}
```

### 5. Cargar contexto desde la BD (en lugar de memoria en RAM)

Reemplaza el nodo **Conversation Memory** por una consulta SQL que obtenga los últimos N mensajes:

```sql
SELECT sender_role AS role, content
FROM messages
WHERE conversation_id = '{{ $node["Set Conversation"].json.conversation_id }}'
ORDER BY created_at DESC
LIMIT {{ $node["Get Settings"].json.settings.context_window }};
```

Pásalo como contexto al agente.

### 6. Insertar mensaje saliente con métricas

Después del AI Assistant, captura las métricas que devuelve LangChain:

```sql
INSERT INTO messages (
  conversation_id, direction, sender_role, content,
  tokens_in, tokens_out, latency_ms, cost_usd
) VALUES (
  '{{ $node["Set Conversation"].json.conversation_id }}',
  'outbound',
  'bot',
  '{{ $json.output.replace(/'/g, "''") }}',
  {{ $json.usage?.input_tokens ?? 0 }},
  {{ $json.usage?.output_tokens ?? 0 }},
  {{ $json.latencyMs ?? 0 }},
  {{ ($json.usage?.input_tokens ?? 0) * 0.000000075 + ($json.usage?.output_tokens ?? 0) * 0.0000003 }}
);
```

> Los precios son los de Gemini 2.5 Flash al momento de escribir esto. Verifica los valores actuales y ajústalos.

### 7. Manejo de errores

Para cada nodo crítico (Postgres, AI Assistant, WhatsApp Send):

1. Click derecho → Settings → **Continue On Fail: ON**
2. Conecta la salida de error a un nodo **Send WhatsApp Response** con el `fallback_message` leído de settings.
3. Configura un workflow de error global en Settings → Error Workflow para recibir notificaciones.

## Alternativa: usar el endpoint webhook del dashboard

Si prefieres no manejar SQL desde n8n, el dashboard expone `POST /api/webhook` que hace toda la lógica anterior por ti.

Ejemplo de llamada (nodo **HTTP Request** en n8n):

```
URL:    https://tu-dashboard.com/api/webhook
Method: POST
Headers:
  Authorization: Bearer {{ $env.N8N_WEBHOOK_TOKEN }}
  Content-Type:  application/json

Body (JSON):
{
  "phone_number":        "{{ $json.senderPhone }}",
  "whatsapp_message_id": "{{ $json.whatsappMessageId }}",
  "direction":           "inbound",
  "sender_role":         "user",
  "content":             "{{ $json.messageText }}"
}
```

Esta opción es más limpia, desacopla mejor las responsabilidades y queda más profesional para defensa.

## Verificación

Después de configurar todo:

1. Envía un mensaje de prueba al número de WhatsApp.
2. Refresca el dashboard → debería verse la conversación en `/dashboard/conversations`.
3. Revisa los KPIs en `/dashboard` → deberían incrementar.
4. Verifica los logs de n8n: ningún nodo en rojo.
