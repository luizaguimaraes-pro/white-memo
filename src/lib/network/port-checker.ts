import net from 'node:net';

export interface PortCheckResult {
  readonly port: number;
  readonly available: boolean;
  readonly isCurrentAppPort: boolean;
  readonly code?: string;
  readonly message: string;
}

export interface TcpProbeResult {
  readonly reachable: boolean;
  readonly latencyMs?: number;
  readonly code?: string;
  readonly message: string;
}

/**
 * Verifica se uma porta TCP local está livre para ligação ou se já está ocupada por outro processo.
 */
export async function checkPortAvailability(port: number): Promise<PortCheckResult> {
  if (isNaN(port) || port < 1 || port > 65535) {
    return {
      port,
      available: false,
      isCurrentAppPort: false,
      code: 'INVALID_PORT',
      message: 'O número de porta informado é inválido (deve estar entre 1 e 65535).',
    };
  }

  const currentAppPort = Number(process.env.PORT || 3000);
  const isCurrentAppPort = port === currentAppPort;

  return new Promise((resolve) => {
    const server = net.createServer();

    server.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        resolve({
          port,
          available: false,
          isCurrentAppPort,
          code: 'EADDRINUSE',
          message: isCurrentAppPort
            ? `A porta ${port} está em uso pelo processo ativo do próprio White Memo.`
            : `A porta ${port} já está ocupada por outro processo ou serviço no servidor.`,
        });
      } else if (err.code === 'EACCES') {
        resolve({
          port,
          available: false,
          isCurrentAppPort,
          code: 'EACCES',
          message: `Permissão negada para ligar à porta ${port} (portas privilegiadas abaixo de 1024 exigem permissão de root).`,
        });
      } else {
        resolve({
          port,
          available: false,
          isCurrentAppPort,
          code: err.code || 'UNKNOWN',
          message: `Erro ao testar a porta ${port}: ${err.message}`,
        });
      }
    });

    server.once('listening', () => {
      server.close(() => {
        resolve({
          port,
          available: true,
          isCurrentAppPort: false,
          message: `A porta ${port} está totalmente livre e disponível para uso.`,
        });
      });
    });

    server.listen(port, '0.0.0.0');
  });
}

/**
 * Realiza uma sonda rápida de conexão TCP a um host e porta remotos/locais
 * com medição de latência e detecção de recusa de conexão ou timeout.
 */
export async function probeTcpPort(
  host: string,
  port: number,
  timeoutMs = 3000
): Promise<TcpProbeResult> {
  const start = Date.now();

  return new Promise((resolve) => {
    let resolved = false;

    const socket = net.createConnection({ host, port });
    socket.setTimeout(timeoutMs);

    const finish = (result: TcpProbeResult) => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(result);
      }
    };

    socket.on('connect', () => {
      const latencyMs = Date.now() - start;
      finish({
        reachable: true,
        latencyMs,
        message: `Porta ${port} no host ${host} está aberta e respondeu em ${latencyMs}ms.`,
      });
    });

    socket.on('timeout', () => {
      finish({
        reachable: false,
        code: 'ETIMEDOUT',
        message: `Tempo limite esgotado (${timeoutMs}ms) ao conectar na porta ${port} em ${host}. Verifique regras de firewall (UFW/iptables) ou conectividade de rede.`,
      });
    });

    socket.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ECONNREFUSED') {
        finish({
          reachable: false,
          code: 'ECONNREFUSED',
          message: `A porta ${port} em ${host} recusou a conexão (ECONNREFUSED). O serviço não está em execução ou a porta configurada está incorreta.`,
        });
      } else if (err.code === 'ENOTFOUND') {
        finish({
          reachable: false,
          code: 'ENOTFOUND',
          message: `Host '${host}' não pôde ser resolvido pelo servidor DNS.`,
        });
      } else {
        finish({
          reachable: false,
          code: err.code || 'ERROR',
          message: `Falha ao alcançar ${host}:${port} - ${err.message}`,
        });
      }
    });
  });
}
