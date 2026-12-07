import { validateEnvironment } from './environment';

describe('Gateway environment', () => {
  it('usa a porta 3000 por padrão', () => {
    expect(validateEnvironment({}).GATEWAY_HTTP_PORT).toBe(3000);
  });

  it('converte a porta configurada e preserva as demais variáveis', () => {
    expect(validateEnvironment({ GATEWAY_HTTP_PORT: '4000', NODE_ENV: 'test' })).toEqual({
      GATEWAY_HTTP_PORT: 4000,
      NODE_ENV: 'test',
    });
  });

  it.each(['', 'abc', '0', '-1', '65536', '3000.5', ' 3000 ', '3e3'])(
    'rejeita a porta inválida %j',
    (port) => {
      expect(() => validateEnvironment({ GATEWAY_HTTP_PORT: port })).toThrow('GATEWAY_HTTP_PORT');
    },
  );
});
