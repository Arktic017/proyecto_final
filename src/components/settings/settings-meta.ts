/**
 * Metadatos de cada setting conocido del bot.
 *
 * Define cómo se renderiza, valida y describe cada parámetro de configuración
 * en el dashboard. Los settings no listados aquí se muestran como JSON raw.
 */

export type SettingKind = "text" | "long_text" | "number" | "json" | "business_hours";

export interface SettingMeta {
  key:         string;
  label:       string;
  kind:        SettingKind;
  description: string;
  category:    "bot" | "horario" | "operacion" | "modelo";
  help?:       string;
}

export const SETTINGS_META: Record<string, SettingMeta> = {
  system_prompt: {
    key:         "system_prompt",
    label:       "Prompt del sistema",
    kind:        "long_text",
    description: "Instrucciones base que recibe Gemini en cada interacción.",
    category:    "bot",
    help:        "Sé claro y específico. Incluye el rol del asistente, los servicios que ofrece SIMEC, el tono esperado y qué hacer cuando no sabe la respuesta.",
  },
  after_hours_message: {
    key:         "after_hours_message",
    label:       "Mensaje fuera de horario",
    kind:        "long_text",
    description: "Se envía cuando llega un mensaje fuera del horario laboral.",
    category:    "horario",
  },
  fallback_message: {
    key:         "fallback_message",
    label:       "Mensaje de respaldo",
    kind:        "long_text",
    description: "Se envía cuando Gemini falla o el bot no puede responder.",
    category:    "operacion",
  },
  business_hours: {
    key:         "business_hours",
    label:       "Horario laboral",
    kind:        "business_hours",
    description: "Días y horas en que el bot responde automáticamente.",
    category:    "horario",
  },
  rate_limit_per_user: {
    key:         "rate_limit_per_user",
    label:       "Límite de mensajes por usuario",
    kind:        "json",
    description: "Máximo de mensajes que un mismo número puede enviar en una ventana de tiempo.",
    category:    "operacion",
    help:        'Formato: { "max_messages": 20, "window_minutes": 5 }',
  },
  gemini_model: {
    key:         "gemini_model",
    label:       "Modelo de Gemini",
    kind:        "text",
    description: "Identificador del modelo de Gemini en uso.",
    category:    "modelo",
    help:        "Ej: models/gemini-2.5-flash. Cambia solo si sabes lo que haces.",
  },
  context_window: {
    key:         "context_window",
    label:       "Ventana de contexto",
    kind:        "number",
    description: "Cantidad de mensajes previos enviados al LLM como contexto.",
    category:    "modelo",
    help:        "Más mensajes = mejor contexto pero más tokens consumidos. Recomendado: 10-20.",
  },
};

export const CATEGORY_LABELS: Record<SettingMeta["category"], string> = {
  bot:       "Comportamiento del bot",
  horario:   "Horarios y mensajes automáticos",
  operacion: "Operación",
  modelo:    "Modelo de IA",
};
