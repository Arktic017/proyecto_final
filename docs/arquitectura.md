# Arquitectura del Sistema

Este documento describe la arquitectura técnica del sistema integrado **SIMEC Bot + Dashboard**, pensado como referencia para el documento recepcional.

## 1. Vista de componentes

El sistema se compone de **tres aplicaciones independientes** que comparten una base de datos PostgreSQL.

```
┌──────────────────────────────────────────────────────────────────┐
│                         Capa de presentación                     │
│   ┌────────────────┐                    ┌────────────────────┐   │
│   │  WhatsApp app  │                    │  Dashboard web     │   │
│   │  (cliente)     │                    │  (Next.js)         │   │
│   └────────┬───────┘                    └─────────┬──────────┘   │
└────────────┼──────────────────────────────────────┼──────────────┘
             │ HTTPS                                │ HTTPS
             ▼                                      ▼
┌──────────────────────────────┐         ┌────────────────────────┐
│  WhatsApp Cloud API (Meta)   │         │  Next.js API Routes    │
│  webhook + envío de mensajes │         │  (auth + REST)         │
└─────────────┬────────────────┘         └────────────┬───────────┘
              │                                       │
              ▼                                       │
┌──────────────────────────────┐                      │
│  n8n Workflow                │                      │
│  - WhatsApp Trigger          │                      │
│  - Validación / dedup        │                      │
│  - Filtros (tipo, horario)   │                      │
│  - LangChain Agent + Gemini  │                      │
│  - Postgres Insert (mensajes)│                      │
│  - WhatsApp Send             │                      │
└─────────────┬────────────────┘                      │
              │                                       │
              ▼                                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                    Capa de persistencia                          │
│   ┌──────────────────────────────────────────────────────────┐   │
│   │  PostgreSQL 15                                           │   │
│   │  conversations · messages · leads · settings ·           │   │
│   │  knowledge_base · users · audit_log                      │   │
│   └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

## 2. Flujo de datos: mensaje entrante

1. El usuario envía un mensaje por WhatsApp.
2. Meta envía el webhook al endpoint configurado en n8n.
3. **n8n — Extract Message Data** normaliza el payload.
4. **n8n — Filtros**:
   - Verifica que sea texto (rechaza audio/imagen/sticker en MVP).
   - Verifica que el `message.id` no exista en BD (dedup).
   - Verifica que el número no esté bloqueado.
   - Verifica horario laboral (responde mensaje fuera de horario si aplica).
5. **n8n — Insert mensaje entrante** en tabla `messages` (también crea la conversación si es nueva).
6. **n8n — Lee `settings`** desde la BD (system_prompt actualizado, etc.).
7. **n8n — LangChain Agent + Gemini** procesa el mensaje con contexto (últimos N mensajes leídos de la BD).
8. **n8n — Insert mensaje saliente** con tokens, latencia y costo medidos.
9. **n8n — WhatsApp Send** envía la respuesta al usuario.

## 3. Flujo de datos: dashboard

1. El usuario administrador inicia sesión en `/login`.
2. NextAuth valida credenciales contra la tabla `users` y emite un JWT en cookie httpOnly.
3. Las rutas bajo `/dashboard/*` están protegidas por el layout que verifica la sesión en el servidor.
4. Cada página ejecuta consultas SQL directamente contra PostgreSQL desde Server Components.
5. Las acciones de escritura (cambiar prompt, bloquear número, etc.) se hacen vía Server Actions o API Routes y registran en `audit_log`.

## 4. Decisiones de diseño

### 4.1 ¿Por qué BD compartida y no API REST entre n8n y dashboard?

| Opción | Pros | Contras |
|--------|------|---------|
| BD compartida (elegida) | Latencia mínima, una sola fuente de verdad, simple de razonar | Acoplamiento al esquema |
| API REST | Desacople total, API auditable | Latencia extra, más código, más puntos de fallo |

Para un MVP académico con un solo equipo desarrollando ambas piezas, la BD compartida es suficiente y permite enfocar el esfuerzo en la lógica de negocio.

### 4.2 ¿Por qué Next.js App Router y no SPA + backend separado?

- Mismo stack para frontend y API (un solo despliegue).
- Server Components reducen el JS enviado al cliente.
- Streaming y suspensión nativos para dashboards.
- Menor superficie de mantenimiento para un proyecto de un solo desarrollador.

### 4.3 ¿Por qué `pg` directo y no Prisma/Drizzle?

- Las consultas para métricas son agregaciones complejas que se expresan mejor en SQL puro (vistas).
- Evita una capa de abstracción adicional que el sinodal podría cuestionar como "¿lo necesitabas?".
- Permite usar features avanzadas de PostgreSQL (CTEs, window functions, JSONB) sin pelearse con un ORM.

### 4.4 Seguridad

- Contraseñas: bcrypt con cost 10 (mínimo).
- Sesiones: JWT con expiración de 8 horas.
- Webhook n8n → dashboard: token compartido vía header `Authorization`.
- Audit log: toda acción administrativa queda registrada con IP y user-agent.
- HTTPS obligatorio en producción.

## 5. Requisitos no funcionales

| Requisito | Meta | Cómo se mide |
|-----------|------|--------------|
| Latencia respuesta del bot | < 5 s en p95 | Campo `latency_ms` en `messages` |
| Disponibilidad | > 99% mensual | Monitoreo externo (UptimeRobot) |
| Concurrencia | 50 conversaciones simultáneas | Pool de conexiones PostgreSQL |
| Tiempo de carga del dashboard | < 1.5 s en p95 | Vercel Analytics |
| Auditabilidad | 100% de acciones admin | Registro automático en `audit_log` |

## 6. Limitaciones conocidas (a discutir en conclusiones)

- El bot solo procesa texto; multimedia queda fuera del alcance del MVP.
- No hay traducción multi-idioma (solo español).
- La detección de intenciones es por keywords; un clasificador entrenado quedaría como trabajo futuro.
- La extracción automática de leads usa reglas simples; un modelo NER sería más robusto.

## 7. Trabajo futuro

- Implementar **RAG con pgvector** para que el bot consulte la base de conocimiento de SIMEC en cada respuesta.
- Agregar **clasificador de intenciones** entrenado con datos reales de SIMEC.
- Soporte multimedia: transcripción de audios con Whisper, análisis de imágenes con Gemini Vision.
- Integración con un CRM externo (HubSpot, Zoho).
- Bot proactivo: re-engagement de leads que no respondieron en X días.
