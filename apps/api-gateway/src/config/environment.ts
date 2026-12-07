export function validateEnvironment(environment: Record<string, unknown>): Record<string, unknown> {
  const rawPort = environment.GATEWAY_HTTP_PORT ?? '3000';
  const port = Number(rawPort);

  if (!/^\d+$/.test(String(rawPort)) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('GATEWAY_HTTP_PORT deve ser um inteiro entre 1 e 65535');
  }

  return { ...environment, GATEWAY_HTTP_PORT: port };
}
