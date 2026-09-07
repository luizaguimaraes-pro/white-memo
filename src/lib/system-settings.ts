import 'server-only';
import { Prisma } from '@/generated/prisma';
import { prisma } from '@/lib/db';

/**
 * Configuração que a curadoria altera sem deploy.
 *
 * É o par do arquivo do cliente (`config/clients/`): o arquivo carrega a
 * decisão de implantação, versionada em git; esta tabela carrega o que a
 * instituição mexe no dia a dia. Quem lê decide a precedência — ver a home,
 * que usa o valor gravado quando existe e cai no arquivo quando não.
 *
 * Ausência é resposta válida, não erro: uma instalação recém-implantada não
 * tem nenhuma chave, e tudo tem de funcionar assim mesmo.
 */

export async function getSystemSetting<T>(key: string): Promise<T | null> {
  if (!prisma?.systemSetting?.findUnique) {
    return null;
  }
  const setting = await prisma.systemSetting.findUnique({ where: { key } });
  // O `unknown` no meio é obrigatório: o Prisma devolve `JsonValue`, e o
  // formato do conteúdo é contrato de quem grava, não do banco.
  return setting ? (setting.value as unknown as T) : null;
}

export async function setSystemSetting<T>(key: string, value: T): Promise<void> {
  const json = value as unknown as Prisma.InputJsonValue;
  await prisma.systemSetting.upsert({
    where: { key },
    update: { value: json },
    create: { key, value: json },
  });
}

/**
 * Apaga a chave — que é como se devolve o controle ao arquivo do cliente.
 *
 * Gravar `null` não serviria: `null` é um valor JSON legítimo e quem lê não
 * conseguiria distinguir "a curadoria limpou" de "nunca foi configurado".
 */
export async function clearSystemSetting(key: string): Promise<void> {
  await prisma.systemSetting.deleteMany({ where: { key } });
}
