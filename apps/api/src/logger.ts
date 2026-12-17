export function logError(event: string, code: string): void {
  console.error(JSON.stringify({ level: 'error', event, code }))
}
