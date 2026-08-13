type LogLevel = "INFO" | "WARN" | "ERROR";

export function structuredLog(input: {
  level: LogLevel;
  event: string;
  requestId?: string | null;
  actorId?: string | null;
  targetId?: string | null;
  outcome?: string;
  durationMs?: number;
  errorCode?: string;
  metadata?: Record<string, string | number | boolean | null>;
}) {
  const record = JSON.stringify({
    timestamp: new Date().toISOString(),
    service: "popmovie",
    ...input,
  });
  if (input.level === "ERROR") console.error(record);
  else if (input.level === "WARN") console.warn(record);
  else console.info(record);
}
