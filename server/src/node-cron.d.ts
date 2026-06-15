declare module 'node-cron' {
  interface ScheduledTask { stop(): void; start(): void; }
  export function schedule(expression: string, func: () => void, options?: Record<string, unknown>): ScheduledTask;
  export function validate(expression: string): boolean;
  const _default: { schedule: typeof schedule; validate: typeof validate };
  export default _default;
}
