
/**
 * Client
**/

import * as runtime from './runtime/client.js';
import $Types = runtime.Types // general types
import $Public = runtime.Types.Public
import $Utils = runtime.Types.Utils
import $Extensions = runtime.Types.Extensions
import $Result = runtime.Types.Result

export type PrismaPromise<T> = $Public.PrismaPromise<T>


/**
 * Model Group
 * Agrupamento de primeiro nível da navegação. O rótulo é do cliente, não do
 * modelo: num arquivo público vira "Fundos"; num museu, "Exposições". Ver
 * `VocabularyConfig` em `src/lib/brand/contract.ts`.
 * 
 * A hierarquia é fixa em três níveis: Grupo → Coleção → Item. Houve uma
 * coluna `parentId` para grupo dentro de grupo, removida em 11/08/2026 sem
 * nunca ter sido usada por tela nenhuma — árvore de profundidade livre
 * obriga trilha, listagem e consulta a virarem recursivas, e o produto não
 * tem cliente que peça isso. Voltar atrás é decisão de roadmap, não de
 * schema.
 */
export type Group = $Result.DefaultSelection<Prisma.$GroupPayload>
/**
 * Model Collection
 * Conjunto curado de itens. É a unidade que o visitante navega.
 */
export type Collection = $Result.DefaultSelection<Prisma.$CollectionPayload>
/**
 * Model CollectionOnPerson
 * Personalidades a que a coleção se refere. É lista, e não campo único, porque
 * um acervo de correspondência pertence às duas pontas da troca.
 */
export type CollectionOnPerson = $Result.DefaultSelection<Prisma.$CollectionOnPersonPayload>
/**
 * Model Item
 * Item de acervo. O núcleo é fixo — é o que sustenta busca e exportação.
 * Tudo que descreve o item vive aqui — não há extensão dinâmica de metadados.
 */
export type Item = $Result.DefaultSelection<Prisma.$ItemPayload>
/**
 * Model CollectionOnItem
 * Vínculo item ↔ coleção. Um item pode pertencer a várias coleções: a mesma
 * fotografia serve à coleção de um evento e à galeria de uma pessoa, e
 * duplicar o registro para isso destrói a contagem do acervo.
 */
export type CollectionOnItem = $Result.DefaultSelection<Prisma.$CollectionOnItemPayload>
/**
 * Model Person
 * Pessoa relacionada a itens do acervo. É entidade, não texto livre: sem
 * isso não existe "ver tudo sobre esta pessoa", que é a consulta mais pedida
 * num centro de memória.
 */
export type Person = $Result.DefaultSelection<Prisma.$PersonPayload>
/**
 * Model PersonAlbumImage
 * Imagem que compõe o álbum pessoal curado de uma personalidade.
 */
export type PersonAlbumImage = $Result.DefaultSelection<Prisma.$PersonAlbumImagePayload>
/**
 * Model PersonOnItem
 * 
 */
export type PersonOnItem = $Result.DefaultSelection<Prisma.$PersonOnItemPayload>
/**
 * Model Event
 * Evento a que itens se referem.
 */
export type Event = $Result.DefaultSelection<Prisma.$EventPayload>
/**
 * Model MediaFile
 * Arquivo binário associado a um item. Um item pode ter várias mídias
 * (frente e verso, páginas, versões em resoluções diferentes).
 */
export type MediaFile = $Result.DefaultSelection<Prisma.$MediaFilePayload>
/**
 * Model Tag
 * 
 */
export type Tag = $Result.DefaultSelection<Prisma.$TagPayload>
/**
 * Model TagOnItem
 * 
 */
export type TagOnItem = $Result.DefaultSelection<Prisma.$TagOnItemPayload>
/**
 * Model User
 * 
 */
export type User = $Result.DefaultSelection<Prisma.$UserPayload>
/**
 * Model AuditLog
 * Auditoria imutável. Em instituição de memória isto é requisito contratual:
 * quem alterou qual metadado, quando, e qual era o valor anterior.
 */
export type AuditLog = $Result.DefaultSelection<Prisma.$AuditLogPayload>
/**
 * Model SystemSetting
 * Armazena configurações dinâmicas do sistema (ex: seções da home).
 */
export type SystemSetting = $Result.DefaultSelection<Prisma.$SystemSettingPayload>

/**
 * Enums
 */
export namespace $Enums {
  export const MediaType: {
  IMAGEM: 'IMAGEM',
  DOCUMENTO: 'DOCUMENTO',
  LIVRO: 'LIVRO',
  VIDEO: 'VIDEO',
  AUDIO: 'AUDIO'
};

export type MediaType = (typeof MediaType)[keyof typeof MediaType]


export const DatePrecision: {
  DIA: 'DIA',
  MES: 'MES',
  ANO: 'ANO',
  PERIODO: 'PERIODO'
};

export type DatePrecision = (typeof DatePrecision)[keyof typeof DatePrecision]


export const CollectionKind: {
  PADRAO: 'PADRAO',
  PERSONALIDADE: 'PERSONALIDADE'
};

export type CollectionKind = (typeof CollectionKind)[keyof typeof CollectionKind]


export const PublishStatus: {
  RASCUNHO: 'RASCUNHO',
  EM_REVISAO: 'EM_REVISAO',
  APROVADO: 'APROVADO',
  PUBLICADO: 'PUBLICADO',
  ARQUIVADO: 'ARQUIVADO'
};

export type PublishStatus = (typeof PublishStatus)[keyof typeof PublishStatus]


export const Role: {
  ADMIN: 'ADMIN',
  CURADOR: 'CURADOR',
  REVISOR: 'REVISOR',
  COLABORADOR: 'COLABORADOR',
  CONSULTA: 'CONSULTA'
};

export type Role = (typeof Role)[keyof typeof Role]

}

export type MediaType = $Enums.MediaType

export const MediaType: typeof $Enums.MediaType

export type DatePrecision = $Enums.DatePrecision

export const DatePrecision: typeof $Enums.DatePrecision

export type CollectionKind = $Enums.CollectionKind

export const CollectionKind: typeof $Enums.CollectionKind

export type PublishStatus = $Enums.PublishStatus

export const PublishStatus: typeof $Enums.PublishStatus

export type Role = $Enums.Role

export const Role: typeof $Enums.Role

/**
 * ##  Prisma Client ʲˢ
 *
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient({
 *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
 * })
 * // Fetch zero or more Groups
 * const groups = await prisma.group.findMany()
 * ```
 *
 *
 * Read more in our [docs](https://pris.ly/d/client).
 */
export class PrismaClient<
  ClientOptions extends Prisma.PrismaClientOptions = Prisma.PrismaClientOptions,
  const U = 'log' extends keyof ClientOptions ? ClientOptions['log'] extends Array<Prisma.LogLevel | Prisma.LogDefinition> ? Prisma.GetEvents<ClientOptions['log']> : never : never,
  ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs
> {
  [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['other'] }

    /**
   * ##  Prisma Client ʲˢ
   *
   * Type-safe database client for TypeScript & Node.js
   * @example
   * ```
   * const prisma = new PrismaClient({
   *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
   * })
   * // Fetch zero or more Groups
   * const groups = await prisma.group.findMany()
   * ```
   *
   *
   * Read more in our [docs](https://pris.ly/d/client).
   */

  constructor(optionsArg ?: Prisma.PrismaClientConstructorArgs<ClientOptions>);
  $on<V extends U>(eventType: V, callback: (event: V extends 'query' ? Prisma.QueryEvent : Prisma.LogEvent) => void): PrismaClient;

  /**
   * Connect with the database
   */
  $connect(): $Utils.JsPromise<void>;

  /**
   * Disconnect from the database
   */
  $disconnect(): $Utils.JsPromise<void>;

/**
   * Executes a prepared raw query and returns the number of affected rows.
   * @example
   * ```
   * const result = await prisma.$executeRaw`UPDATE User SET cool = ${true} WHERE email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $executeRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Executes a raw query and returns the number of affected rows.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$executeRawUnsafe('UPDATE User SET cool = $1 WHERE email = $2 ;', true, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $executeRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<number>;

  /**
   * Performs a prepared raw query and returns the `SELECT` data.
   * @example
   * ```
   * const result = await prisma.$queryRaw`SELECT * FROM User WHERE id = ${1} OR email = ${'user@email.com'};`
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $queryRaw<T = unknown>(query: TemplateStringsArray | Prisma.Sql, ...values: any[]): Prisma.PrismaPromise<T>;

  /**
   * Performs a raw query and returns the `SELECT` data.
   * Susceptible to SQL injections, see documentation.
   * @example
   * ```
   * const result = await prisma.$queryRawUnsafe('SELECT * FROM User WHERE id = $1 OR email = $2;', 1, 'user@email.com')
   * ```
   *
   * Read more in our [docs](https://pris.ly/d/raw-queries).
   */
  $queryRawUnsafe<T = unknown>(query: string, ...values: any[]): Prisma.PrismaPromise<T>;


  /**
   * Allows the running of a sequence of read/write operations that are guaranteed to either succeed or fail as a whole.
   * @example
   * ```
   * const [george, bob, alice] = await prisma.$transaction([
   *   prisma.user.create({ data: { name: 'George' } }),
   *   prisma.user.create({ data: { name: 'Bob' } }),
   *   prisma.user.create({ data: { name: 'Alice' } }),
   * ])
   * ```
   * 
   * Read more in our [docs](https://www.prisma.io/docs/orm/prisma-client/queries/transactions).
   */
  $transaction<P extends Prisma.PrismaPromise<any>[]>(arg: [...P], options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<runtime.Types.Utils.UnwrapTuple<P>>

  $transaction<R>(fn: (prisma: Omit<PrismaClient, runtime.ITXClientDenyList>) => $Utils.JsPromise<R>, options?: { maxWait?: number, timeout?: number, isolationLevel?: Prisma.TransactionIsolationLevel }): $Utils.JsPromise<R>

  $extends: $Extensions.ExtendsHook<"extends", Prisma.TypeMapCb<ClientOptions>, ExtArgs, $Utils.Call<Prisma.TypeMapCb<ClientOptions>, {
    extArgs: ExtArgs
  }>>

      /**
   * `prisma.group`: Exposes CRUD operations for the **Group** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Groups
    * const groups = await prisma.group.findMany()
    * ```
    */
  get group(): Prisma.GroupDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.collection`: Exposes CRUD operations for the **Collection** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Collections
    * const collections = await prisma.collection.findMany()
    * ```
    */
  get collection(): Prisma.CollectionDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.collectionOnPerson`: Exposes CRUD operations for the **CollectionOnPerson** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more CollectionOnPeople
    * const collectionOnPeople = await prisma.collectionOnPerson.findMany()
    * ```
    */
  get collectionOnPerson(): Prisma.CollectionOnPersonDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.item`: Exposes CRUD operations for the **Item** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Items
    * const items = await prisma.item.findMany()
    * ```
    */
  get item(): Prisma.ItemDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.collectionOnItem`: Exposes CRUD operations for the **CollectionOnItem** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more CollectionOnItems
    * const collectionOnItems = await prisma.collectionOnItem.findMany()
    * ```
    */
  get collectionOnItem(): Prisma.CollectionOnItemDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.person`: Exposes CRUD operations for the **Person** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more People
    * const people = await prisma.person.findMany()
    * ```
    */
  get person(): Prisma.PersonDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.personAlbumImage`: Exposes CRUD operations for the **PersonAlbumImage** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PersonAlbumImages
    * const personAlbumImages = await prisma.personAlbumImage.findMany()
    * ```
    */
  get personAlbumImage(): Prisma.PersonAlbumImageDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.personOnItem`: Exposes CRUD operations for the **PersonOnItem** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more PersonOnItems
    * const personOnItems = await prisma.personOnItem.findMany()
    * ```
    */
  get personOnItem(): Prisma.PersonOnItemDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.event`: Exposes CRUD operations for the **Event** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Events
    * const events = await prisma.event.findMany()
    * ```
    */
  get event(): Prisma.EventDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.mediaFile`: Exposes CRUD operations for the **MediaFile** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more MediaFiles
    * const mediaFiles = await prisma.mediaFile.findMany()
    * ```
    */
  get mediaFile(): Prisma.MediaFileDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.tag`: Exposes CRUD operations for the **Tag** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Tags
    * const tags = await prisma.tag.findMany()
    * ```
    */
  get tag(): Prisma.TagDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.tagOnItem`: Exposes CRUD operations for the **TagOnItem** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more TagOnItems
    * const tagOnItems = await prisma.tagOnItem.findMany()
    * ```
    */
  get tagOnItem(): Prisma.TagOnItemDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.user`: Exposes CRUD operations for the **User** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Users
    * const users = await prisma.user.findMany()
    * ```
    */
  get user(): Prisma.UserDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.auditLog`: Exposes CRUD operations for the **AuditLog** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more AuditLogs
    * const auditLogs = await prisma.auditLog.findMany()
    * ```
    */
  get auditLog(): Prisma.AuditLogDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.systemSetting`: Exposes CRUD operations for the **SystemSetting** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more SystemSettings
    * const systemSettings = await prisma.systemSetting.findMany()
    * ```
    */
  get systemSetting(): Prisma.SystemSettingDelegate<ExtArgs, ClientOptions>;
}

export namespace Prisma {
  export import DMMF = runtime.DMMF

  export type PrismaPromise<T> = $Public.PrismaPromise<T>

  /**
   * Validator
   */
  export import validator = runtime.Public.validator

  /**
   * Prisma Errors
   */
  export import PrismaClientKnownRequestError = runtime.PrismaClientKnownRequestError
  export import PrismaClientUnknownRequestError = runtime.PrismaClientUnknownRequestError
  export import PrismaClientRustPanicError = runtime.PrismaClientRustPanicError
  export import PrismaClientInitializationError = runtime.PrismaClientInitializationError
  export import PrismaClientValidationError = runtime.PrismaClientValidationError

  /**
   * Re-export of sql-template-tag
   */
  export import sql = runtime.sqltag
  export import empty = runtime.empty
  export import join = runtime.join
  export import raw = runtime.raw
  export import Sql = runtime.Sql



  /**
   * Decimal.js
   */
  export import Decimal = runtime.Decimal

  export type DecimalJsLike = runtime.DecimalJsLike

  /**
  * Extensions
  */
  export import Extension = $Extensions.UserArgs
  export import getExtensionContext = runtime.Extensions.getExtensionContext
  export import Args = $Public.Args
  export import Payload = $Public.Payload
  export import Result = $Public.Result
  export import Exact = $Public.Exact

  /**
   * Prisma Client JS version: 7.9.1
   * Query Engine version: e922089b7d7502aff4249d5da3420f6fa55fc6ad
   */
  export type PrismaVersion = {
    client: string
    engine: string
  }

  export const prismaVersion: PrismaVersion

  /**
   * Utility Types
   */


  export import Bytes = runtime.Bytes
  export import JsonObject = runtime.JsonObject
  export import JsonArray = runtime.JsonArray
  export import JsonValue = runtime.JsonValue
  export import InputJsonObject = runtime.InputJsonObject
  export import InputJsonArray = runtime.InputJsonArray
  export import InputJsonValue = runtime.InputJsonValue

  /**
   * Types of the values used to represent different kinds of `null` values when working with JSON fields.
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  namespace NullTypes {
    /**
    * Type of `Prisma.DbNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.DbNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class DbNull {
      private DbNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.JsonNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.JsonNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class JsonNull {
      private JsonNull: never
      private constructor()
    }

    /**
    * Type of `Prisma.AnyNull`.
    *
    * You cannot use other instances of this class. Please use the `Prisma.AnyNull` value.
    *
    * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
    */
    class AnyNull {
      private AnyNull: never
      private constructor()
    }
  }

  /**
   * Helper for filtering JSON entries that have `null` on the database (empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const DbNull: NullTypes.DbNull

  /**
   * Helper for filtering JSON entries that have JSON `null` values (not empty on the db)
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const JsonNull: NullTypes.JsonNull

  /**
   * Helper for filtering JSON entries that are `Prisma.DbNull` or `Prisma.JsonNull`
   *
   * @see https://www.prisma.io/docs/concepts/components/prisma-client/working-with-fields/working-with-json-fields#filtering-on-a-json-field
   */
  export const AnyNull: NullTypes.AnyNull

  type SelectAndInclude = {
    select: any
    include: any
  }

  type SelectAndOmit = {
    select: any
    omit: any
  }

  /**
   * Get the type of the value, that the Promise holds.
   */
  export type PromiseType<T extends PromiseLike<any>> = T extends PromiseLike<infer U> ? U : T;

  /**
   * Get the return type of a function which returns a Promise.
   */
  export type PromiseReturnType<T extends (...args: any) => $Utils.JsPromise<any>> = PromiseType<ReturnType<T>>

  /**
   * From T, pick a set of properties whose keys are in the union K
   */
  type Prisma__Pick<T, K extends keyof T> = {
      [P in K]: T[P];
  };


  export type Enumerable<T> = T | Array<T>;

  export type RequiredKeys<T> = {
    [K in keyof T]-?: {} extends Prisma__Pick<T, K> ? never : K
  }[keyof T]

  export type TruthyKeys<T> = keyof {
    [K in keyof T as T[K] extends false | undefined | null ? never : K]: K
  }

  export type TrueKeys<T> = TruthyKeys<Prisma__Pick<T, RequiredKeys<T>>>

  /**
   * Subset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection
   */
  export type Subset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never;
  };

  /**
   * Resolved type of the argument passed to the `PrismaClient` constructor.
   *
   * When called without a narrower options type (the common case), this resolves
   * to `PrismaClientOptions` directly, which produces a clear TypeScript error
   * message (`not assignable to parameter of type 'PrismaClientOptions'`) when
   * the argument is missing or incomplete. When the user supplies a narrower
   * options type (e.g. via a literal), it falls back to `Subset` to keep
   * filtering out unknown properties.
   */
  export type PrismaClientConstructorArgs<Options extends PrismaClientOptions> =
    [PrismaClientOptions] extends [Options] ? PrismaClientOptions : Subset<Options, PrismaClientOptions>;

  /**
   * SelectSubset
   * @desc From `T` pick properties that exist in `U`. Simple version of Intersection.
   * Additionally, it validates, if both select and include are present. If the case, it errors.
   */
  export type SelectSubset<T, U> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    (T extends SelectAndInclude
      ? 'Please either choose `select` or `include`.'
      : T extends SelectAndOmit
        ? 'Please either choose `select` or `omit`.'
        : {})

  /**
   * Subset + Intersection
   * @desc From `T` pick properties that exist in `U` and intersect `K`
   */
  export type SubsetIntersection<T, U, K> = {
    [key in keyof T]: key extends keyof U ? T[key] : never
  } &
    K

  type Without<T, U> = { [P in Exclude<keyof T, keyof U>]?: never };

  /**
   * XOR is needed to have a real mutually exclusive union type
   * https://stackoverflow.com/questions/42123407/does-typescript-support-mutually-exclusive-types
   */
  type XOR<T, U> =
    T extends object ?
    U extends object ?
      ((Without<T, U> & U) | (Without<U, T> & T)) & object
    : U : T


  /**
   * Is T a Record?
   */
  type IsObject<T extends any> = T extends Array<any>
  ? False
  : T extends Date
  ? False
  : T extends Uint8Array
  ? False
  : T extends BigInt
  ? False
  : T extends object
  ? True
  : False


  /**
   * If it's T[], return T
   */
  export type UnEnumerate<T extends unknown> = T extends Array<infer U> ? U : T

  /**
   * From ts-toolbelt
   */

  type __Either<O extends object, K extends Key> = Omit<O, K> &
    {
      // Merge all but K
      [P in K]: Prisma__Pick<O, P & keyof O> // With K possibilities
    }[K]

  type EitherStrict<O extends object, K extends Key> = Strict<__Either<O, K>>

  type EitherLoose<O extends object, K extends Key> = ComputeRaw<__Either<O, K>>

  type _Either<
    O extends object,
    K extends Key,
    strict extends Boolean
  > = {
    1: EitherStrict<O, K>
    0: EitherLoose<O, K>
  }[strict]

  type Either<
    O extends object,
    K extends Key,
    strict extends Boolean = 1
  > = O extends unknown ? _Either<O, K, strict> : never

  export type Union = any

  type PatchUndefined<O extends object, O1 extends object> = {
    [K in keyof O]: O[K] extends undefined ? At<O1, K> : O[K]
  } & {}

  /** Helper Types for "Merge" **/
  export type IntersectOf<U extends Union> = (
    U extends unknown ? (k: U) => void : never
  ) extends (k: infer I) => void
    ? I
    : never

  export type Overwrite<O extends object, O1 extends object> = {
      [K in keyof O]: K extends keyof O1 ? O1[K] : O[K];
  } & {};

  type _Merge<U extends object> = IntersectOf<Overwrite<U, {
      [K in keyof U]-?: At<U, K>;
  }>>;

  type Key = string | number | symbol;
  type AtBasic<O extends object, K extends Key> = K extends keyof O ? O[K] : never;
  type AtStrict<O extends object, K extends Key> = O[K & keyof O];
  type AtLoose<O extends object, K extends Key> = O extends unknown ? AtStrict<O, K> : never;
  export type At<O extends object, K extends Key, strict extends Boolean = 1> = {
      1: AtStrict<O, K>;
      0: AtLoose<O, K>;
  }[strict];

  export type ComputeRaw<A extends any> = A extends Function ? A : {
    [K in keyof A]: A[K];
  } & {};

  export type OptionalFlat<O> = {
    [K in keyof O]?: O[K];
  } & {};

  type _Record<K extends keyof any, T> = {
    [P in K]: T;
  };

  // cause typescript not to expand types and preserve names
  type NoExpand<T> = T extends unknown ? T : never;

  // this type assumes the passed object is entirely optional
  type AtLeast<O extends object, K extends string> = NoExpand<
    O extends unknown
    ? | (K extends keyof O ? { [P in K]: O[P] } & O : O)
      | {[P in keyof O as P extends K ? P : never]-?: O[P]} & O
    : never>;

  type _Strict<U, _U = U> = U extends unknown ? U & OptionalFlat<_Record<Exclude<Keys<_U>, keyof U>, never>> : never;

  export type Strict<U extends object> = ComputeRaw<_Strict<U>>;
  /** End Helper Types for "Merge" **/

  export type Merge<U extends object> = ComputeRaw<_Merge<Strict<U>>>;

  /**
  A [[Boolean]]
  */
  export type Boolean = True | False

  // /**
  // 1
  // */
  export type True = 1

  /**
  0
  */
  export type False = 0

  export type Not<B extends Boolean> = {
    0: 1
    1: 0
  }[B]

  export type Extends<A1 extends any, A2 extends any> = [A1] extends [never]
    ? 0 // anything `never` is false
    : A1 extends A2
    ? 1
    : 0

  export type Has<U extends Union, U1 extends Union> = Not<
    Extends<Exclude<U1, U>, U1>
  >

  export type Or<B1 extends Boolean, B2 extends Boolean> = {
    0: {
      0: 0
      1: 1
    }
    1: {
      0: 1
      1: 1
    }
  }[B1][B2]

  export type Keys<U extends Union> = U extends unknown ? keyof U : never

  type Cast<A, B> = A extends B ? A : B;

  export const type: unique symbol;



  /**
   * Used by group by
   */

  export type GetScalarType<T, O> = O extends object ? {
    [P in keyof T]: P extends keyof O
      ? O[P]
      : never
  } : never

  type FieldPaths<
    T,
    U = Omit<T, '_avg' | '_sum' | '_count' | '_min' | '_max'>
  > = IsObject<T> extends True ? U : T

  type GetHavingFields<T> = {
    [K in keyof T]: Or<
      Or<Extends<'OR', K>, Extends<'AND', K>>,
      Extends<'NOT', K>
    > extends True
      ? // infer is only needed to not hit TS limit
        // based on the brilliant idea of Pierre-Antoine Mills
        // https://github.com/microsoft/TypeScript/issues/30188#issuecomment-478938437
        T[K] extends infer TK
        ? GetHavingFields<UnEnumerate<TK> extends object ? Merge<UnEnumerate<TK>> : never>
        : never
      : {} extends FieldPaths<T[K]>
      ? never
      : K
  }[keyof T]

  /**
   * Convert tuple to union
   */
  type _TupleToUnion<T> = T extends (infer E)[] ? E : never
  type TupleToUnion<K extends readonly any[]> = _TupleToUnion<K>
  type MaybeTupleToUnion<T> = T extends any[] ? TupleToUnion<T> : T

  /**
   * Like `Pick`, but additionally can also accept an array of keys
   */
  type PickEnumerable<T, K extends Enumerable<keyof T> | keyof T> = Prisma__Pick<T, MaybeTupleToUnion<K>>

  /**
   * Exclude all keys with underscores
   */
  type ExcludeUnderscoreKeys<T extends string> = T extends `_${string}` ? never : T


  export type FieldRef<Model, FieldType> = runtime.FieldRef<Model, FieldType>

  type FieldRefInputType<Model, FieldType> = Model extends never ? never : FieldRef<Model, FieldType>


  export const ModelName: {
    Group: 'Group',
    Collection: 'Collection',
    CollectionOnPerson: 'CollectionOnPerson',
    Item: 'Item',
    CollectionOnItem: 'CollectionOnItem',
    Person: 'Person',
    PersonAlbumImage: 'PersonAlbumImage',
    PersonOnItem: 'PersonOnItem',
    Event: 'Event',
    MediaFile: 'MediaFile',
    Tag: 'Tag',
    TagOnItem: 'TagOnItem',
    User: 'User',
    AuditLog: 'AuditLog',
    SystemSetting: 'SystemSetting'
  };

  export type ModelName = (typeof ModelName)[keyof typeof ModelName]



  interface TypeMapCb<ClientOptions = {}> extends $Utils.Fn<{extArgs: $Extensions.InternalArgs }, $Utils.Record<string, any>> {
    returns: Prisma.TypeMap<this['params']['extArgs'], ClientOptions extends { omit: infer OmitOptions } ? OmitOptions : {}>
  }

  export type TypeMap<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> = {
    globalOmitOptions: {
      omit: GlobalOmitOptions
    }
    meta: {
      modelProps: "group" | "collection" | "collectionOnPerson" | "item" | "collectionOnItem" | "person" | "personAlbumImage" | "personOnItem" | "event" | "mediaFile" | "tag" | "tagOnItem" | "user" | "auditLog" | "systemSetting"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      Group: {
        payload: Prisma.$GroupPayload<ExtArgs>
        fields: Prisma.GroupFieldRefs
        operations: {
          findUnique: {
            args: Prisma.GroupFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.GroupFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>
          }
          findFirst: {
            args: Prisma.GroupFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.GroupFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>
          }
          findMany: {
            args: Prisma.GroupFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>[]
          }
          create: {
            args: Prisma.GroupCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>
          }
          createMany: {
            args: Prisma.GroupCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.GroupCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>[]
          }
          delete: {
            args: Prisma.GroupDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>
          }
          update: {
            args: Prisma.GroupUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>
          }
          deleteMany: {
            args: Prisma.GroupDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.GroupUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.GroupUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>[]
          }
          upsert: {
            args: Prisma.GroupUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$GroupPayload>
          }
          aggregate: {
            args: Prisma.GroupAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateGroup>
          }
          groupBy: {
            args: Prisma.GroupGroupByArgs<ExtArgs>
            result: $Utils.Optional<GroupGroupByOutputType>[]
          }
          count: {
            args: Prisma.GroupCountArgs<ExtArgs>
            result: $Utils.Optional<GroupCountAggregateOutputType> | number
          }
        }
      }
      Collection: {
        payload: Prisma.$CollectionPayload<ExtArgs>
        fields: Prisma.CollectionFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CollectionFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CollectionFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>
          }
          findFirst: {
            args: Prisma.CollectionFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CollectionFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>
          }
          findMany: {
            args: Prisma.CollectionFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>[]
          }
          create: {
            args: Prisma.CollectionCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>
          }
          createMany: {
            args: Prisma.CollectionCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CollectionCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>[]
          }
          delete: {
            args: Prisma.CollectionDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>
          }
          update: {
            args: Prisma.CollectionUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>
          }
          deleteMany: {
            args: Prisma.CollectionDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CollectionUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CollectionUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>[]
          }
          upsert: {
            args: Prisma.CollectionUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionPayload>
          }
          aggregate: {
            args: Prisma.CollectionAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCollection>
          }
          groupBy: {
            args: Prisma.CollectionGroupByArgs<ExtArgs>
            result: $Utils.Optional<CollectionGroupByOutputType>[]
          }
          count: {
            args: Prisma.CollectionCountArgs<ExtArgs>
            result: $Utils.Optional<CollectionCountAggregateOutputType> | number
          }
        }
      }
      CollectionOnPerson: {
        payload: Prisma.$CollectionOnPersonPayload<ExtArgs>
        fields: Prisma.CollectionOnPersonFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CollectionOnPersonFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CollectionOnPersonFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>
          }
          findFirst: {
            args: Prisma.CollectionOnPersonFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CollectionOnPersonFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>
          }
          findMany: {
            args: Prisma.CollectionOnPersonFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>[]
          }
          create: {
            args: Prisma.CollectionOnPersonCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>
          }
          createMany: {
            args: Prisma.CollectionOnPersonCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CollectionOnPersonCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>[]
          }
          delete: {
            args: Prisma.CollectionOnPersonDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>
          }
          update: {
            args: Prisma.CollectionOnPersonUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>
          }
          deleteMany: {
            args: Prisma.CollectionOnPersonDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CollectionOnPersonUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CollectionOnPersonUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>[]
          }
          upsert: {
            args: Prisma.CollectionOnPersonUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnPersonPayload>
          }
          aggregate: {
            args: Prisma.CollectionOnPersonAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCollectionOnPerson>
          }
          groupBy: {
            args: Prisma.CollectionOnPersonGroupByArgs<ExtArgs>
            result: $Utils.Optional<CollectionOnPersonGroupByOutputType>[]
          }
          count: {
            args: Prisma.CollectionOnPersonCountArgs<ExtArgs>
            result: $Utils.Optional<CollectionOnPersonCountAggregateOutputType> | number
          }
        }
      }
      Item: {
        payload: Prisma.$ItemPayload<ExtArgs>
        fields: Prisma.ItemFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ItemFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ItemFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>
          }
          findFirst: {
            args: Prisma.ItemFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ItemFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>
          }
          findMany: {
            args: Prisma.ItemFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>[]
          }
          create: {
            args: Prisma.ItemCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>
          }
          createMany: {
            args: Prisma.ItemCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ItemCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>[]
          }
          delete: {
            args: Prisma.ItemDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>
          }
          update: {
            args: Prisma.ItemUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>
          }
          deleteMany: {
            args: Prisma.ItemDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ItemUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ItemUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>[]
          }
          upsert: {
            args: Prisma.ItemUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ItemPayload>
          }
          aggregate: {
            args: Prisma.ItemAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateItem>
          }
          groupBy: {
            args: Prisma.ItemGroupByArgs<ExtArgs>
            result: $Utils.Optional<ItemGroupByOutputType>[]
          }
          count: {
            args: Prisma.ItemCountArgs<ExtArgs>
            result: $Utils.Optional<ItemCountAggregateOutputType> | number
          }
        }
      }
      CollectionOnItem: {
        payload: Prisma.$CollectionOnItemPayload<ExtArgs>
        fields: Prisma.CollectionOnItemFieldRefs
        operations: {
          findUnique: {
            args: Prisma.CollectionOnItemFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.CollectionOnItemFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>
          }
          findFirst: {
            args: Prisma.CollectionOnItemFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.CollectionOnItemFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>
          }
          findMany: {
            args: Prisma.CollectionOnItemFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>[]
          }
          create: {
            args: Prisma.CollectionOnItemCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>
          }
          createMany: {
            args: Prisma.CollectionOnItemCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.CollectionOnItemCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>[]
          }
          delete: {
            args: Prisma.CollectionOnItemDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>
          }
          update: {
            args: Prisma.CollectionOnItemUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>
          }
          deleteMany: {
            args: Prisma.CollectionOnItemDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.CollectionOnItemUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.CollectionOnItemUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>[]
          }
          upsert: {
            args: Prisma.CollectionOnItemUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$CollectionOnItemPayload>
          }
          aggregate: {
            args: Prisma.CollectionOnItemAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateCollectionOnItem>
          }
          groupBy: {
            args: Prisma.CollectionOnItemGroupByArgs<ExtArgs>
            result: $Utils.Optional<CollectionOnItemGroupByOutputType>[]
          }
          count: {
            args: Prisma.CollectionOnItemCountArgs<ExtArgs>
            result: $Utils.Optional<CollectionOnItemCountAggregateOutputType> | number
          }
        }
      }
      Person: {
        payload: Prisma.$PersonPayload<ExtArgs>
        fields: Prisma.PersonFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PersonFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PersonFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>
          }
          findFirst: {
            args: Prisma.PersonFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PersonFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>
          }
          findMany: {
            args: Prisma.PersonFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>[]
          }
          create: {
            args: Prisma.PersonCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>
          }
          createMany: {
            args: Prisma.PersonCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PersonCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>[]
          }
          delete: {
            args: Prisma.PersonDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>
          }
          update: {
            args: Prisma.PersonUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>
          }
          deleteMany: {
            args: Prisma.PersonDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PersonUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PersonUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>[]
          }
          upsert: {
            args: Prisma.PersonUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonPayload>
          }
          aggregate: {
            args: Prisma.PersonAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePerson>
          }
          groupBy: {
            args: Prisma.PersonGroupByArgs<ExtArgs>
            result: $Utils.Optional<PersonGroupByOutputType>[]
          }
          count: {
            args: Prisma.PersonCountArgs<ExtArgs>
            result: $Utils.Optional<PersonCountAggregateOutputType> | number
          }
        }
      }
      PersonAlbumImage: {
        payload: Prisma.$PersonAlbumImagePayload<ExtArgs>
        fields: Prisma.PersonAlbumImageFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PersonAlbumImageFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PersonAlbumImageFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>
          }
          findFirst: {
            args: Prisma.PersonAlbumImageFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PersonAlbumImageFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>
          }
          findMany: {
            args: Prisma.PersonAlbumImageFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>[]
          }
          create: {
            args: Prisma.PersonAlbumImageCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>
          }
          createMany: {
            args: Prisma.PersonAlbumImageCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PersonAlbumImageCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>[]
          }
          delete: {
            args: Prisma.PersonAlbumImageDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>
          }
          update: {
            args: Prisma.PersonAlbumImageUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>
          }
          deleteMany: {
            args: Prisma.PersonAlbumImageDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PersonAlbumImageUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PersonAlbumImageUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>[]
          }
          upsert: {
            args: Prisma.PersonAlbumImageUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonAlbumImagePayload>
          }
          aggregate: {
            args: Prisma.PersonAlbumImageAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePersonAlbumImage>
          }
          groupBy: {
            args: Prisma.PersonAlbumImageGroupByArgs<ExtArgs>
            result: $Utils.Optional<PersonAlbumImageGroupByOutputType>[]
          }
          count: {
            args: Prisma.PersonAlbumImageCountArgs<ExtArgs>
            result: $Utils.Optional<PersonAlbumImageCountAggregateOutputType> | number
          }
        }
      }
      PersonOnItem: {
        payload: Prisma.$PersonOnItemPayload<ExtArgs>
        fields: Prisma.PersonOnItemFieldRefs
        operations: {
          findUnique: {
            args: Prisma.PersonOnItemFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.PersonOnItemFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>
          }
          findFirst: {
            args: Prisma.PersonOnItemFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.PersonOnItemFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>
          }
          findMany: {
            args: Prisma.PersonOnItemFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>[]
          }
          create: {
            args: Prisma.PersonOnItemCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>
          }
          createMany: {
            args: Prisma.PersonOnItemCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.PersonOnItemCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>[]
          }
          delete: {
            args: Prisma.PersonOnItemDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>
          }
          update: {
            args: Prisma.PersonOnItemUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>
          }
          deleteMany: {
            args: Prisma.PersonOnItemDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.PersonOnItemUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.PersonOnItemUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>[]
          }
          upsert: {
            args: Prisma.PersonOnItemUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$PersonOnItemPayload>
          }
          aggregate: {
            args: Prisma.PersonOnItemAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregatePersonOnItem>
          }
          groupBy: {
            args: Prisma.PersonOnItemGroupByArgs<ExtArgs>
            result: $Utils.Optional<PersonOnItemGroupByOutputType>[]
          }
          count: {
            args: Prisma.PersonOnItemCountArgs<ExtArgs>
            result: $Utils.Optional<PersonOnItemCountAggregateOutputType> | number
          }
        }
      }
      Event: {
        payload: Prisma.$EventPayload<ExtArgs>
        fields: Prisma.EventFieldRefs
        operations: {
          findUnique: {
            args: Prisma.EventFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.EventFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>
          }
          findFirst: {
            args: Prisma.EventFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.EventFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>
          }
          findMany: {
            args: Prisma.EventFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>[]
          }
          create: {
            args: Prisma.EventCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>
          }
          createMany: {
            args: Prisma.EventCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.EventCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>[]
          }
          delete: {
            args: Prisma.EventDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>
          }
          update: {
            args: Prisma.EventUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>
          }
          deleteMany: {
            args: Prisma.EventDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.EventUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.EventUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>[]
          }
          upsert: {
            args: Prisma.EventUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$EventPayload>
          }
          aggregate: {
            args: Prisma.EventAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateEvent>
          }
          groupBy: {
            args: Prisma.EventGroupByArgs<ExtArgs>
            result: $Utils.Optional<EventGroupByOutputType>[]
          }
          count: {
            args: Prisma.EventCountArgs<ExtArgs>
            result: $Utils.Optional<EventCountAggregateOutputType> | number
          }
        }
      }
      MediaFile: {
        payload: Prisma.$MediaFilePayload<ExtArgs>
        fields: Prisma.MediaFileFieldRefs
        operations: {
          findUnique: {
            args: Prisma.MediaFileFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.MediaFileFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>
          }
          findFirst: {
            args: Prisma.MediaFileFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.MediaFileFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>
          }
          findMany: {
            args: Prisma.MediaFileFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>[]
          }
          create: {
            args: Prisma.MediaFileCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>
          }
          createMany: {
            args: Prisma.MediaFileCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.MediaFileCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>[]
          }
          delete: {
            args: Prisma.MediaFileDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>
          }
          update: {
            args: Prisma.MediaFileUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>
          }
          deleteMany: {
            args: Prisma.MediaFileDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.MediaFileUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.MediaFileUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>[]
          }
          upsert: {
            args: Prisma.MediaFileUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$MediaFilePayload>
          }
          aggregate: {
            args: Prisma.MediaFileAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateMediaFile>
          }
          groupBy: {
            args: Prisma.MediaFileGroupByArgs<ExtArgs>
            result: $Utils.Optional<MediaFileGroupByOutputType>[]
          }
          count: {
            args: Prisma.MediaFileCountArgs<ExtArgs>
            result: $Utils.Optional<MediaFileCountAggregateOutputType> | number
          }
        }
      }
      Tag: {
        payload: Prisma.$TagPayload<ExtArgs>
        fields: Prisma.TagFieldRefs
        operations: {
          findUnique: {
            args: Prisma.TagFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.TagFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>
          }
          findFirst: {
            args: Prisma.TagFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.TagFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>
          }
          findMany: {
            args: Prisma.TagFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>[]
          }
          create: {
            args: Prisma.TagCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>
          }
          createMany: {
            args: Prisma.TagCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.TagCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>[]
          }
          delete: {
            args: Prisma.TagDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>
          }
          update: {
            args: Prisma.TagUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>
          }
          deleteMany: {
            args: Prisma.TagDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.TagUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.TagUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>[]
          }
          upsert: {
            args: Prisma.TagUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagPayload>
          }
          aggregate: {
            args: Prisma.TagAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateTag>
          }
          groupBy: {
            args: Prisma.TagGroupByArgs<ExtArgs>
            result: $Utils.Optional<TagGroupByOutputType>[]
          }
          count: {
            args: Prisma.TagCountArgs<ExtArgs>
            result: $Utils.Optional<TagCountAggregateOutputType> | number
          }
        }
      }
      TagOnItem: {
        payload: Prisma.$TagOnItemPayload<ExtArgs>
        fields: Prisma.TagOnItemFieldRefs
        operations: {
          findUnique: {
            args: Prisma.TagOnItemFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.TagOnItemFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>
          }
          findFirst: {
            args: Prisma.TagOnItemFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.TagOnItemFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>
          }
          findMany: {
            args: Prisma.TagOnItemFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>[]
          }
          create: {
            args: Prisma.TagOnItemCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>
          }
          createMany: {
            args: Prisma.TagOnItemCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.TagOnItemCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>[]
          }
          delete: {
            args: Prisma.TagOnItemDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>
          }
          update: {
            args: Prisma.TagOnItemUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>
          }
          deleteMany: {
            args: Prisma.TagOnItemDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.TagOnItemUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.TagOnItemUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>[]
          }
          upsert: {
            args: Prisma.TagOnItemUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TagOnItemPayload>
          }
          aggregate: {
            args: Prisma.TagOnItemAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateTagOnItem>
          }
          groupBy: {
            args: Prisma.TagOnItemGroupByArgs<ExtArgs>
            result: $Utils.Optional<TagOnItemGroupByOutputType>[]
          }
          count: {
            args: Prisma.TagOnItemCountArgs<ExtArgs>
            result: $Utils.Optional<TagOnItemCountAggregateOutputType> | number
          }
        }
      }
      User: {
        payload: Prisma.$UserPayload<ExtArgs>
        fields: Prisma.UserFieldRefs
        operations: {
          findUnique: {
            args: Prisma.UserFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.UserFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findFirst: {
            args: Prisma.UserFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.UserFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          findMany: {
            args: Prisma.UserFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          create: {
            args: Prisma.UserCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          createMany: {
            args: Prisma.UserCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.UserCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          delete: {
            args: Prisma.UserDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          update: {
            args: Prisma.UserUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          deleteMany: {
            args: Prisma.UserDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.UserUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.UserUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>[]
          }
          upsert: {
            args: Prisma.UserUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$UserPayload>
          }
          aggregate: {
            args: Prisma.UserAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateUser>
          }
          groupBy: {
            args: Prisma.UserGroupByArgs<ExtArgs>
            result: $Utils.Optional<UserGroupByOutputType>[]
          }
          count: {
            args: Prisma.UserCountArgs<ExtArgs>
            result: $Utils.Optional<UserCountAggregateOutputType> | number
          }
        }
      }
      AuditLog: {
        payload: Prisma.$AuditLogPayload<ExtArgs>
        fields: Prisma.AuditLogFieldRefs
        operations: {
          findUnique: {
            args: Prisma.AuditLogFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.AuditLogFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          findFirst: {
            args: Prisma.AuditLogFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.AuditLogFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          findMany: {
            args: Prisma.AuditLogFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>[]
          }
          create: {
            args: Prisma.AuditLogCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          createMany: {
            args: Prisma.AuditLogCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.AuditLogCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>[]
          }
          delete: {
            args: Prisma.AuditLogDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          update: {
            args: Prisma.AuditLogUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          deleteMany: {
            args: Prisma.AuditLogDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.AuditLogUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.AuditLogUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>[]
          }
          upsert: {
            args: Prisma.AuditLogUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$AuditLogPayload>
          }
          aggregate: {
            args: Prisma.AuditLogAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateAuditLog>
          }
          groupBy: {
            args: Prisma.AuditLogGroupByArgs<ExtArgs>
            result: $Utils.Optional<AuditLogGroupByOutputType>[]
          }
          count: {
            args: Prisma.AuditLogCountArgs<ExtArgs>
            result: $Utils.Optional<AuditLogCountAggregateOutputType> | number
          }
        }
      }
      SystemSetting: {
        payload: Prisma.$SystemSettingPayload<ExtArgs>
        fields: Prisma.SystemSettingFieldRefs
        operations: {
          findUnique: {
            args: Prisma.SystemSettingFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.SystemSettingFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>
          }
          findFirst: {
            args: Prisma.SystemSettingFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.SystemSettingFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>
          }
          findMany: {
            args: Prisma.SystemSettingFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>[]
          }
          create: {
            args: Prisma.SystemSettingCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>
          }
          createMany: {
            args: Prisma.SystemSettingCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.SystemSettingCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>[]
          }
          delete: {
            args: Prisma.SystemSettingDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>
          }
          update: {
            args: Prisma.SystemSettingUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>
          }
          deleteMany: {
            args: Prisma.SystemSettingDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.SystemSettingUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.SystemSettingUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>[]
          }
          upsert: {
            args: Prisma.SystemSettingUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$SystemSettingPayload>
          }
          aggregate: {
            args: Prisma.SystemSettingAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateSystemSetting>
          }
          groupBy: {
            args: Prisma.SystemSettingGroupByArgs<ExtArgs>
            result: $Utils.Optional<SystemSettingGroupByOutputType>[]
          }
          count: {
            args: Prisma.SystemSettingCountArgs<ExtArgs>
            result: $Utils.Optional<SystemSettingCountAggregateOutputType> | number
          }
        }
      }
    }
  } & {
    other: {
      payload: any
      operations: {
        $executeRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $executeRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
        $queryRaw: {
          args: [query: TemplateStringsArray | Prisma.Sql, ...values: any[]],
          result: any
        }
        $queryRawUnsafe: {
          args: [query: string, ...values: any[]],
          result: any
        }
      }
    }
  }
  export const defineExtension: $Extensions.ExtendsHook<"define", Prisma.TypeMapCb, $Extensions.DefaultArgs>
  export type DefaultPrismaClient = PrismaClient
  export type ErrorFormat = 'pretty' | 'colorless' | 'minimal'
  export interface PrismaClientOptions {
    /**
     * @default "colorless"
     */
    errorFormat?: ErrorFormat
    /**
     * @example
     * ```
     * // Shorthand for `emit: 'stdout'`
     * log: ['query', 'info', 'warn', 'error']
     * 
     * // Emit as events only
     * log: [
     *   { emit: 'event', level: 'query' },
     *   { emit: 'event', level: 'info' },
     *   { emit: 'event', level: 'warn' }
     *   { emit: 'event', level: 'error' }
     * ]
     * 
     * / Emit as events and log to stdout
     * og: [
     *  { emit: 'stdout', level: 'query' },
     *  { emit: 'stdout', level: 'info' },
     *  { emit: 'stdout', level: 'warn' }
     *  { emit: 'stdout', level: 'error' }
     * 
     * ```
     * Read more in our [docs](https://pris.ly/d/logging).
     */
    log?: (LogLevel | LogDefinition)[]
    /**
     * The default values for transactionOptions
     * maxWait ?= 2000
     * timeout ?= 5000
     */
    transactionOptions?: {
      maxWait?: number
      timeout?: number
      isolationLevel?: Prisma.TransactionIsolationLevel
    }
    /**
     * A driver adapter that PrismaClient uses to connect to your database, such as the ones provided by `@prisma/adapter-pg`, `@prisma/adapter-libsql`, `@prisma/adapter-planetscale`, etc.
     * 
     * A driver adapter is **required** unless you connect to your database through Prisma Accelerate (in which case use `accelerateUrl` instead).
     * 
     * Learn more: https://pris.ly/d/driver-adapters
     * 
     * @example
     * ```ts
     * import { PrismaPg } from '@prisma/adapter-pg'
     * import { PrismaClient } from './generated/prisma/client'
     * 
     * const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
     * const prisma = new PrismaClient({ adapter })
     * ```
     */
    adapter?: runtime.SqlDriverAdapterFactory
    /**
     * The Prisma Accelerate connection URL. Use this option to connect to your database through Prisma Accelerate instead of using a driver adapter to connect directly.
     * 
     * Learn more: https://pris.ly/d/accelerate
     */
    accelerateUrl?: string
    /**
     * Global configuration for omitting model fields by default.
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   omit: {
     *     user: {
     *       password: true
     *     }
     *   }
     * })
     * ```
     */
    omit?: Prisma.GlobalOmitConfig
    /**
     * SQL commenter plugins that add metadata to SQL queries as comments.
     * Comments follow the sqlcommenter format: https://google.github.io/sqlcommenter/
     * 
     * @example
     * ```
     * const prisma = new PrismaClient({
     *   adapter,
     *   comments: [
     *     traceContext(),
     *     queryInsights(),
     *   ],
     * })
     * ```
     */
    comments?: runtime.SqlCommenterPlugin[]
  }
  export type GlobalOmitConfig = {
    group?: GroupOmit
    collection?: CollectionOmit
    collectionOnPerson?: CollectionOnPersonOmit
    item?: ItemOmit
    collectionOnItem?: CollectionOnItemOmit
    person?: PersonOmit
    personAlbumImage?: PersonAlbumImageOmit
    personOnItem?: PersonOnItemOmit
    event?: EventOmit
    mediaFile?: MediaFileOmit
    tag?: TagOmit
    tagOnItem?: TagOnItemOmit
    user?: UserOmit
    auditLog?: AuditLogOmit
    systemSetting?: SystemSettingOmit
  }

  /* Types for Logging */
  export type LogLevel = 'info' | 'query' | 'warn' | 'error'
  export type LogDefinition = {
    level: LogLevel
    emit: 'stdout' | 'event'
  }

  export type CheckIsLogLevel<T> = T extends LogLevel ? T : never;

  export type GetLogType<T> = CheckIsLogLevel<
    T extends LogDefinition ? T['level'] : T
  >;

  export type GetEvents<T extends any[]> = T extends Array<LogLevel | LogDefinition>
    ? GetLogType<T[number]>
    : never;

  export type QueryEvent = {
    timestamp: Date
    query: string
    params: string
    duration: number
    target: string
  }

  export type LogEvent = {
    timestamp: Date
    message: string
    target: string
  }
  /* End Types for Logging */


  export type PrismaAction =
    | 'findUnique'
    | 'findUniqueOrThrow'
    | 'findMany'
    | 'findFirst'
    | 'findFirstOrThrow'
    | 'create'
    | 'createMany'
    | 'createManyAndReturn'
    | 'update'
    | 'updateMany'
    | 'updateManyAndReturn'
    | 'upsert'
    | 'delete'
    | 'deleteMany'
    | 'executeRaw'
    | 'queryRaw'
    | 'aggregate'
    | 'count'
    | 'runCommandRaw'
    | 'findRaw'
    | 'groupBy'

  // tested in getLogLevel.test.ts
  export function getLogLevel(log: Array<LogLevel | LogDefinition>): LogLevel | undefined;

  /**
   * `PrismaClient` proxy available in interactive transactions.
   */
  export type TransactionClient = Omit<Prisma.DefaultPrismaClient, runtime.ITXClientDenyList>

  export type Datasource = {
    url?: string
  }

  /**
   * Count Types
   */


  /**
   * Count Type GroupCountOutputType
   */

  export type GroupCountOutputType = {
    collections: number
  }

  export type GroupCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    collections?: boolean | GroupCountOutputTypeCountCollectionsArgs
  }

  // Custom InputTypes
  /**
   * GroupCountOutputType without action
   */
  export type GroupCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the GroupCountOutputType
     */
    select?: GroupCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * GroupCountOutputType without action
   */
  export type GroupCountOutputTypeCountCollectionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionWhereInput
  }


  /**
   * Count Type CollectionCountOutputType
   */

  export type CollectionCountOutputType = {
    items: number
    people: number
  }

  export type CollectionCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | CollectionCountOutputTypeCountItemsArgs
    people?: boolean | CollectionCountOutputTypeCountPeopleArgs
  }

  // Custom InputTypes
  /**
   * CollectionCountOutputType without action
   */
  export type CollectionCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionCountOutputType
     */
    select?: CollectionCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * CollectionCountOutputType without action
   */
  export type CollectionCountOutputTypeCountItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionOnItemWhereInput
  }

  /**
   * CollectionCountOutputType without action
   */
  export type CollectionCountOutputTypeCountPeopleArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionOnPersonWhereInput
  }


  /**
   * Count Type ItemCountOutputType
   */

  export type ItemCountOutputType = {
    collections: number
    people: number
    files: number
    tags: number
  }

  export type ItemCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    collections?: boolean | ItemCountOutputTypeCountCollectionsArgs
    people?: boolean | ItemCountOutputTypeCountPeopleArgs
    files?: boolean | ItemCountOutputTypeCountFilesArgs
    tags?: boolean | ItemCountOutputTypeCountTagsArgs
  }

  // Custom InputTypes
  /**
   * ItemCountOutputType without action
   */
  export type ItemCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ItemCountOutputType
     */
    select?: ItemCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * ItemCountOutputType without action
   */
  export type ItemCountOutputTypeCountCollectionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionOnItemWhereInput
  }

  /**
   * ItemCountOutputType without action
   */
  export type ItemCountOutputTypeCountPeopleArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PersonOnItemWhereInput
  }

  /**
   * ItemCountOutputType without action
   */
  export type ItemCountOutputTypeCountFilesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MediaFileWhereInput
  }

  /**
   * ItemCountOutputType without action
   */
  export type ItemCountOutputTypeCountTagsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TagOnItemWhereInput
  }


  /**
   * Count Type PersonCountOutputType
   */

  export type PersonCountOutputType = {
    items: number
    albumImages: number
    collections: number
  }

  export type PersonCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | PersonCountOutputTypeCountItemsArgs
    albumImages?: boolean | PersonCountOutputTypeCountAlbumImagesArgs
    collections?: boolean | PersonCountOutputTypeCountCollectionsArgs
  }

  // Custom InputTypes
  /**
   * PersonCountOutputType without action
   */
  export type PersonCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonCountOutputType
     */
    select?: PersonCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * PersonCountOutputType without action
   */
  export type PersonCountOutputTypeCountItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PersonOnItemWhereInput
  }

  /**
   * PersonCountOutputType without action
   */
  export type PersonCountOutputTypeCountAlbumImagesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PersonAlbumImageWhereInput
  }

  /**
   * PersonCountOutputType without action
   */
  export type PersonCountOutputTypeCountCollectionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionOnPersonWhereInput
  }


  /**
   * Count Type EventCountOutputType
   */

  export type EventCountOutputType = {
    items: number
  }

  export type EventCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | EventCountOutputTypeCountItemsArgs
  }

  // Custom InputTypes
  /**
   * EventCountOutputType without action
   */
  export type EventCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the EventCountOutputType
     */
    select?: EventCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * EventCountOutputType without action
   */
  export type EventCountOutputTypeCountItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ItemWhereInput
  }


  /**
   * Count Type TagCountOutputType
   */

  export type TagCountOutputType = {
    items: number
  }

  export type TagCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | TagCountOutputTypeCountItemsArgs
  }

  // Custom InputTypes
  /**
   * TagCountOutputType without action
   */
  export type TagCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagCountOutputType
     */
    select?: TagCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * TagCountOutputType without action
   */
  export type TagCountOutputTypeCountItemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TagOnItemWhereInput
  }


  /**
   * Count Type UserCountOutputType
   */

  export type UserCountOutputType = {
    auditLogs: number
  }

  export type UserCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    auditLogs?: boolean | UserCountOutputTypeCountAuditLogsArgs
  }

  // Custom InputTypes
  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the UserCountOutputType
     */
    select?: UserCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * UserCountOutputType without action
   */
  export type UserCountOutputTypeCountAuditLogsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AuditLogWhereInput
  }


  /**
   * Models
   */

  /**
   * Model Group
   */

  export type AggregateGroup = {
    _count: GroupCountAggregateOutputType | null
    _avg: GroupAvgAggregateOutputType | null
    _sum: GroupSumAggregateOutputType | null
    _min: GroupMinAggregateOutputType | null
    _max: GroupMaxAggregateOutputType | null
  }

  export type GroupAvgAggregateOutputType = {
    position: number | null
  }

  export type GroupSumAggregateOutputType = {
    position: number | null
  }

  export type GroupMinAggregateOutputType = {
    id: string | null
    slug: string | null
    name: string | null
    description: string | null
    coverUrl: string | null
    eyebrow: string | null
    position: number | null
    featured: boolean | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type GroupMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    name: string | null
    description: string | null
    coverUrl: string | null
    eyebrow: string | null
    position: number | null
    featured: boolean | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type GroupCountAggregateOutputType = {
    id: number
    slug: number
    name: number
    description: number
    coverUrl: number
    eyebrow: number
    position: number
    featured: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type GroupAvgAggregateInputType = {
    position?: true
  }

  export type GroupSumAggregateInputType = {
    position?: true
  }

  export type GroupMinAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    description?: true
    coverUrl?: true
    eyebrow?: true
    position?: true
    featured?: true
    createdAt?: true
    updatedAt?: true
  }

  export type GroupMaxAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    description?: true
    coverUrl?: true
    eyebrow?: true
    position?: true
    featured?: true
    createdAt?: true
    updatedAt?: true
  }

  export type GroupCountAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    description?: true
    coverUrl?: true
    eyebrow?: true
    position?: true
    featured?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type GroupAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Group to aggregate.
     */
    where?: GroupWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Groups to fetch.
     */
    orderBy?: GroupOrderByWithRelationInput | GroupOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: GroupWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Groups from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Groups.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Groups
    **/
    _count?: true | GroupCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: GroupAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: GroupSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: GroupMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: GroupMaxAggregateInputType
  }

  export type GetGroupAggregateType<T extends GroupAggregateArgs> = {
        [P in keyof T & keyof AggregateGroup]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateGroup[P]>
      : GetScalarType<T[P], AggregateGroup[P]>
  }




  export type GroupGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: GroupWhereInput
    orderBy?: GroupOrderByWithAggregationInput | GroupOrderByWithAggregationInput[]
    by: GroupScalarFieldEnum[] | GroupScalarFieldEnum
    having?: GroupScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: GroupCountAggregateInputType | true
    _avg?: GroupAvgAggregateInputType
    _sum?: GroupSumAggregateInputType
    _min?: GroupMinAggregateInputType
    _max?: GroupMaxAggregateInputType
  }

  export type GroupGroupByOutputType = {
    id: string
    slug: string
    name: string
    description: string | null
    coverUrl: string | null
    eyebrow: string | null
    position: number
    featured: boolean
    createdAt: Date
    updatedAt: Date
    _count: GroupCountAggregateOutputType | null
    _avg: GroupAvgAggregateOutputType | null
    _sum: GroupSumAggregateOutputType | null
    _min: GroupMinAggregateOutputType | null
    _max: GroupMaxAggregateOutputType | null
  }

  type GetGroupGroupByPayload<T extends GroupGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<GroupGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof GroupGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], GroupGroupByOutputType[P]>
            : GetScalarType<T[P], GroupGroupByOutputType[P]>
        }
      >
    >


  export type GroupSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    collections?: boolean | Group$collectionsArgs<ExtArgs>
    _count?: boolean | GroupCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["group"]>

  export type GroupSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["group"]>

  export type GroupSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["group"]>

  export type GroupSelectScalar = {
    id?: boolean
    slug?: boolean
    name?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type GroupOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "name" | "description" | "coverUrl" | "eyebrow" | "position" | "featured" | "createdAt" | "updatedAt", ExtArgs["result"]["group"]>
  export type GroupInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    collections?: boolean | Group$collectionsArgs<ExtArgs>
    _count?: boolean | GroupCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type GroupIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type GroupIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $GroupPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Group"
    objects: {
      collections: Prisma.$CollectionPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      name: string
      description: string | null
      coverUrl: string | null
      /**
       * Rótulo curto exibido nos cartões (ex.: "LEGISLATURA", "FUNDO").
       */
      eyebrow: string | null
      position: number
      featured: boolean
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["group"]>
    composites: {}
  }

  type GroupGetPayload<S extends boolean | null | undefined | GroupDefaultArgs> = $Result.GetResult<Prisma.$GroupPayload, S>

  type GroupCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<GroupFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: GroupCountAggregateInputType | true
    }

  export interface GroupDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Group'], meta: { name: 'Group' } }
    /**
     * Find zero or one Group that matches the filter.
     * @param {GroupFindUniqueArgs} args - Arguments to find a Group
     * @example
     * // Get one Group
     * const group = await prisma.group.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends GroupFindUniqueArgs>(args: SelectSubset<T, GroupFindUniqueArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Group that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {GroupFindUniqueOrThrowArgs} args - Arguments to find a Group
     * @example
     * // Get one Group
     * const group = await prisma.group.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends GroupFindUniqueOrThrowArgs>(args: SelectSubset<T, GroupFindUniqueOrThrowArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Group that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupFindFirstArgs} args - Arguments to find a Group
     * @example
     * // Get one Group
     * const group = await prisma.group.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends GroupFindFirstArgs>(args?: SelectSubset<T, GroupFindFirstArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Group that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupFindFirstOrThrowArgs} args - Arguments to find a Group
     * @example
     * // Get one Group
     * const group = await prisma.group.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends GroupFindFirstOrThrowArgs>(args?: SelectSubset<T, GroupFindFirstOrThrowArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Groups that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Groups
     * const groups = await prisma.group.findMany()
     * 
     * // Get first 10 Groups
     * const groups = await prisma.group.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const groupWithIdOnly = await prisma.group.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends GroupFindManyArgs>(args?: SelectSubset<T, GroupFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Group.
     * @param {GroupCreateArgs} args - Arguments to create a Group.
     * @example
     * // Create one Group
     * const Group = await prisma.group.create({
     *   data: {
     *     // ... data to create a Group
     *   }
     * })
     * 
     */
    create<T extends GroupCreateArgs>(args: SelectSubset<T, GroupCreateArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Groups.
     * @param {GroupCreateManyArgs} args - Arguments to create many Groups.
     * @example
     * // Create many Groups
     * const group = await prisma.group.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends GroupCreateManyArgs>(args?: SelectSubset<T, GroupCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Groups and returns the data saved in the database.
     * @param {GroupCreateManyAndReturnArgs} args - Arguments to create many Groups.
     * @example
     * // Create many Groups
     * const group = await prisma.group.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Groups and only return the `id`
     * const groupWithIdOnly = await prisma.group.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends GroupCreateManyAndReturnArgs>(args?: SelectSubset<T, GroupCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Group.
     * @param {GroupDeleteArgs} args - Arguments to delete one Group.
     * @example
     * // Delete one Group
     * const Group = await prisma.group.delete({
     *   where: {
     *     // ... filter to delete one Group
     *   }
     * })
     * 
     */
    delete<T extends GroupDeleteArgs>(args: SelectSubset<T, GroupDeleteArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Group.
     * @param {GroupUpdateArgs} args - Arguments to update one Group.
     * @example
     * // Update one Group
     * const group = await prisma.group.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends GroupUpdateArgs>(args: SelectSubset<T, GroupUpdateArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Groups.
     * @param {GroupDeleteManyArgs} args - Arguments to filter Groups to delete.
     * @example
     * // Delete a few Groups
     * const { count } = await prisma.group.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends GroupDeleteManyArgs>(args?: SelectSubset<T, GroupDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Groups.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Groups
     * const group = await prisma.group.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends GroupUpdateManyArgs>(args: SelectSubset<T, GroupUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Groups and returns the data updated in the database.
     * @param {GroupUpdateManyAndReturnArgs} args - Arguments to update many Groups.
     * @example
     * // Update many Groups
     * const group = await prisma.group.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Groups and only return the `id`
     * const groupWithIdOnly = await prisma.group.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends GroupUpdateManyAndReturnArgs>(args: SelectSubset<T, GroupUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Group.
     * @param {GroupUpsertArgs} args - Arguments to update or create a Group.
     * @example
     * // Update or create a Group
     * const group = await prisma.group.upsert({
     *   create: {
     *     // ... data to create a Group
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Group we want to update
     *   }
     * })
     */
    upsert<T extends GroupUpsertArgs>(args: SelectSubset<T, GroupUpsertArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Groups.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupCountArgs} args - Arguments to filter Groups to count.
     * @example
     * // Count the number of Groups
     * const count = await prisma.group.count({
     *   where: {
     *     // ... the filter for the Groups we want to count
     *   }
     * })
    **/
    count<T extends GroupCountArgs>(
      args?: Subset<T, GroupCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], GroupCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Group.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends GroupAggregateArgs>(args: Subset<T, GroupAggregateArgs>): Prisma.PrismaPromise<GetGroupAggregateType<T>>

    /**
     * Group by Group.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {GroupGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends GroupGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: GroupGroupByArgs['orderBy'] }
        : { orderBy?: GroupGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, GroupGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetGroupGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Group model
   */
  readonly fields: GroupFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Group.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__GroupClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    collections<T extends Group$collectionsArgs<ExtArgs> = {}>(args?: Subset<T, Group$collectionsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Group model
   */
  interface GroupFieldRefs {
    readonly id: FieldRef<"Group", 'String'>
    readonly slug: FieldRef<"Group", 'String'>
    readonly name: FieldRef<"Group", 'String'>
    readonly description: FieldRef<"Group", 'String'>
    readonly coverUrl: FieldRef<"Group", 'String'>
    readonly eyebrow: FieldRef<"Group", 'String'>
    readonly position: FieldRef<"Group", 'Int'>
    readonly featured: FieldRef<"Group", 'Boolean'>
    readonly createdAt: FieldRef<"Group", 'DateTime'>
    readonly updatedAt: FieldRef<"Group", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Group findUnique
   */
  export type GroupFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * Filter, which Group to fetch.
     */
    where: GroupWhereUniqueInput
  }

  /**
   * Group findUniqueOrThrow
   */
  export type GroupFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * Filter, which Group to fetch.
     */
    where: GroupWhereUniqueInput
  }

  /**
   * Group findFirst
   */
  export type GroupFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * Filter, which Group to fetch.
     */
    where?: GroupWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Groups to fetch.
     */
    orderBy?: GroupOrderByWithRelationInput | GroupOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Groups.
     */
    cursor?: GroupWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Groups from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Groups.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Groups.
     */
    distinct?: GroupScalarFieldEnum | GroupScalarFieldEnum[]
  }

  /**
   * Group findFirstOrThrow
   */
  export type GroupFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * Filter, which Group to fetch.
     */
    where?: GroupWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Groups to fetch.
     */
    orderBy?: GroupOrderByWithRelationInput | GroupOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Groups.
     */
    cursor?: GroupWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Groups from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Groups.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Groups.
     */
    distinct?: GroupScalarFieldEnum | GroupScalarFieldEnum[]
  }

  /**
   * Group findMany
   */
  export type GroupFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * Filter, which Groups to fetch.
     */
    where?: GroupWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Groups to fetch.
     */
    orderBy?: GroupOrderByWithRelationInput | GroupOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Groups.
     */
    cursor?: GroupWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Groups from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Groups.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Groups.
     */
    distinct?: GroupScalarFieldEnum | GroupScalarFieldEnum[]
  }

  /**
   * Group create
   */
  export type GroupCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * The data needed to create a Group.
     */
    data: XOR<GroupCreateInput, GroupUncheckedCreateInput>
  }

  /**
   * Group createMany
   */
  export type GroupCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Groups.
     */
    data: GroupCreateManyInput | GroupCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Group createManyAndReturn
   */
  export type GroupCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * The data used to create many Groups.
     */
    data: GroupCreateManyInput | GroupCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Group update
   */
  export type GroupUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * The data needed to update a Group.
     */
    data: XOR<GroupUpdateInput, GroupUncheckedUpdateInput>
    /**
     * Choose, which Group to update.
     */
    where: GroupWhereUniqueInput
  }

  /**
   * Group updateMany
   */
  export type GroupUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Groups.
     */
    data: XOR<GroupUpdateManyMutationInput, GroupUncheckedUpdateManyInput>
    /**
     * Filter which Groups to update
     */
    where?: GroupWhereInput
    /**
     * Limit how many Groups to update.
     */
    limit?: number
  }

  /**
   * Group updateManyAndReturn
   */
  export type GroupUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * The data used to update Groups.
     */
    data: XOR<GroupUpdateManyMutationInput, GroupUncheckedUpdateManyInput>
    /**
     * Filter which Groups to update
     */
    where?: GroupWhereInput
    /**
     * Limit how many Groups to update.
     */
    limit?: number
  }

  /**
   * Group upsert
   */
  export type GroupUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * The filter to search for the Group to update in case it exists.
     */
    where: GroupWhereUniqueInput
    /**
     * In case the Group found by the `where` argument doesn't exist, create a new Group with this data.
     */
    create: XOR<GroupCreateInput, GroupUncheckedCreateInput>
    /**
     * In case the Group was found with the provided `where` argument, update it with this data.
     */
    update: XOR<GroupUpdateInput, GroupUncheckedUpdateInput>
  }

  /**
   * Group delete
   */
  export type GroupDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    /**
     * Filter which Group to delete.
     */
    where: GroupWhereUniqueInput
  }

  /**
   * Group deleteMany
   */
  export type GroupDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Groups to delete
     */
    where?: GroupWhereInput
    /**
     * Limit how many Groups to delete.
     */
    limit?: number
  }

  /**
   * Group.collections
   */
  export type Group$collectionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    where?: CollectionWhereInput
    orderBy?: CollectionOrderByWithRelationInput | CollectionOrderByWithRelationInput[]
    cursor?: CollectionWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CollectionScalarFieldEnum | CollectionScalarFieldEnum[]
  }

  /**
   * Group without action
   */
  export type GroupDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
  }


  /**
   * Model Collection
   */

  export type AggregateCollection = {
    _count: CollectionCountAggregateOutputType | null
    _avg: CollectionAvgAggregateOutputType | null
    _sum: CollectionSumAggregateOutputType | null
    _min: CollectionMinAggregateOutputType | null
    _max: CollectionMaxAggregateOutputType | null
  }

  export type CollectionAvgAggregateOutputType = {
    position: number | null
  }

  export type CollectionSumAggregateOutputType = {
    position: number | null
  }

  export type CollectionMinAggregateOutputType = {
    id: string | null
    slug: string | null
    title: string | null
    description: string | null
    coverUrl: string | null
    eyebrow: string | null
    position: number | null
    featured: boolean | null
    referenceDate: Date | null
    kind: $Enums.CollectionKind | null
    status: $Enums.PublishStatus | null
    publishedAt: Date | null
    groupId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CollectionMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    title: string | null
    description: string | null
    coverUrl: string | null
    eyebrow: string | null
    position: number | null
    featured: boolean | null
    referenceDate: Date | null
    kind: $Enums.CollectionKind | null
    status: $Enums.PublishStatus | null
    publishedAt: Date | null
    groupId: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type CollectionCountAggregateOutputType = {
    id: number
    slug: number
    title: number
    description: number
    coverUrl: number
    eyebrow: number
    position: number
    featured: number
    referenceDate: number
    kind: number
    status: number
    publishedAt: number
    groupId: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type CollectionAvgAggregateInputType = {
    position?: true
  }

  export type CollectionSumAggregateInputType = {
    position?: true
  }

  export type CollectionMinAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    description?: true
    coverUrl?: true
    eyebrow?: true
    position?: true
    featured?: true
    referenceDate?: true
    kind?: true
    status?: true
    publishedAt?: true
    groupId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CollectionMaxAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    description?: true
    coverUrl?: true
    eyebrow?: true
    position?: true
    featured?: true
    referenceDate?: true
    kind?: true
    status?: true
    publishedAt?: true
    groupId?: true
    createdAt?: true
    updatedAt?: true
  }

  export type CollectionCountAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    description?: true
    coverUrl?: true
    eyebrow?: true
    position?: true
    featured?: true
    referenceDate?: true
    kind?: true
    status?: true
    publishedAt?: true
    groupId?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type CollectionAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Collection to aggregate.
     */
    where?: CollectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Collections to fetch.
     */
    orderBy?: CollectionOrderByWithRelationInput | CollectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CollectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Collections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Collections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Collections
    **/
    _count?: true | CollectionCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: CollectionAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: CollectionSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CollectionMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CollectionMaxAggregateInputType
  }

  export type GetCollectionAggregateType<T extends CollectionAggregateArgs> = {
        [P in keyof T & keyof AggregateCollection]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCollection[P]>
      : GetScalarType<T[P], AggregateCollection[P]>
  }




  export type CollectionGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionWhereInput
    orderBy?: CollectionOrderByWithAggregationInput | CollectionOrderByWithAggregationInput[]
    by: CollectionScalarFieldEnum[] | CollectionScalarFieldEnum
    having?: CollectionScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CollectionCountAggregateInputType | true
    _avg?: CollectionAvgAggregateInputType
    _sum?: CollectionSumAggregateInputType
    _min?: CollectionMinAggregateInputType
    _max?: CollectionMaxAggregateInputType
  }

  export type CollectionGroupByOutputType = {
    id: string
    slug: string
    title: string
    description: string | null
    coverUrl: string | null
    eyebrow: string | null
    position: number
    featured: boolean
    referenceDate: Date | null
    kind: $Enums.CollectionKind
    status: $Enums.PublishStatus
    publishedAt: Date | null
    groupId: string | null
    createdAt: Date
    updatedAt: Date
    _count: CollectionCountAggregateOutputType | null
    _avg: CollectionAvgAggregateOutputType | null
    _sum: CollectionSumAggregateOutputType | null
    _min: CollectionMinAggregateOutputType | null
    _max: CollectionMaxAggregateOutputType | null
  }

  type GetCollectionGroupByPayload<T extends CollectionGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CollectionGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CollectionGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CollectionGroupByOutputType[P]>
            : GetScalarType<T[P], CollectionGroupByOutputType[P]>
        }
      >
    >


  export type CollectionSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    referenceDate?: boolean
    kind?: boolean
    status?: boolean
    publishedAt?: boolean
    groupId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    group?: boolean | Collection$groupArgs<ExtArgs>
    items?: boolean | Collection$itemsArgs<ExtArgs>
    people?: boolean | Collection$peopleArgs<ExtArgs>
    _count?: boolean | CollectionCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collection"]>

  export type CollectionSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    referenceDate?: boolean
    kind?: boolean
    status?: boolean
    publishedAt?: boolean
    groupId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    group?: boolean | Collection$groupArgs<ExtArgs>
  }, ExtArgs["result"]["collection"]>

  export type CollectionSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    referenceDate?: boolean
    kind?: boolean
    status?: boolean
    publishedAt?: boolean
    groupId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    group?: boolean | Collection$groupArgs<ExtArgs>
  }, ExtArgs["result"]["collection"]>

  export type CollectionSelectScalar = {
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    coverUrl?: boolean
    eyebrow?: boolean
    position?: boolean
    featured?: boolean
    referenceDate?: boolean
    kind?: boolean
    status?: boolean
    publishedAt?: boolean
    groupId?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type CollectionOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "title" | "description" | "coverUrl" | "eyebrow" | "position" | "featured" | "referenceDate" | "kind" | "status" | "publishedAt" | "groupId" | "createdAt" | "updatedAt", ExtArgs["result"]["collection"]>
  export type CollectionInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    group?: boolean | Collection$groupArgs<ExtArgs>
    items?: boolean | Collection$itemsArgs<ExtArgs>
    people?: boolean | Collection$peopleArgs<ExtArgs>
    _count?: boolean | CollectionCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type CollectionIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    group?: boolean | Collection$groupArgs<ExtArgs>
  }
  export type CollectionIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    group?: boolean | Collection$groupArgs<ExtArgs>
  }

  export type $CollectionPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Collection"
    objects: {
      group: Prisma.$GroupPayload<ExtArgs> | null
      items: Prisma.$CollectionOnItemPayload<ExtArgs>[]
      people: Prisma.$CollectionOnPersonPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      title: string
      /**
       * Mesmo princípio do Item: um texto só, usado no cartão e na página.
       */
      description: string | null
      coverUrl: string | null
      eyebrow: string | null
      position: number
      featured: boolean
      /**
       * Data de referência do conjunto — usada nas visões de linha do tempo.
       */
      referenceDate: Date | null
      /**
       * Natureza da coleção. `PERSONALIDADE` reúne o acervo de uma pessoa e fica
       * fora das listagens gerais — o visitante chega a ela pelo verbete, não por
       * uma vitrine com trinta coleções de nomes próprios.
       */
      kind: $Enums.CollectionKind
      status: $Enums.PublishStatus
      publishedAt: Date | null
      groupId: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["collection"]>
    composites: {}
  }

  type CollectionGetPayload<S extends boolean | null | undefined | CollectionDefaultArgs> = $Result.GetResult<Prisma.$CollectionPayload, S>

  type CollectionCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CollectionFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CollectionCountAggregateInputType | true
    }

  export interface CollectionDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Collection'], meta: { name: 'Collection' } }
    /**
     * Find zero or one Collection that matches the filter.
     * @param {CollectionFindUniqueArgs} args - Arguments to find a Collection
     * @example
     * // Get one Collection
     * const collection = await prisma.collection.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CollectionFindUniqueArgs>(args: SelectSubset<T, CollectionFindUniqueArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Collection that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CollectionFindUniqueOrThrowArgs} args - Arguments to find a Collection
     * @example
     * // Get one Collection
     * const collection = await prisma.collection.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CollectionFindUniqueOrThrowArgs>(args: SelectSubset<T, CollectionFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Collection that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionFindFirstArgs} args - Arguments to find a Collection
     * @example
     * // Get one Collection
     * const collection = await prisma.collection.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CollectionFindFirstArgs>(args?: SelectSubset<T, CollectionFindFirstArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Collection that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionFindFirstOrThrowArgs} args - Arguments to find a Collection
     * @example
     * // Get one Collection
     * const collection = await prisma.collection.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CollectionFindFirstOrThrowArgs>(args?: SelectSubset<T, CollectionFindFirstOrThrowArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Collections that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Collections
     * const collections = await prisma.collection.findMany()
     * 
     * // Get first 10 Collections
     * const collections = await prisma.collection.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const collectionWithIdOnly = await prisma.collection.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends CollectionFindManyArgs>(args?: SelectSubset<T, CollectionFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Collection.
     * @param {CollectionCreateArgs} args - Arguments to create a Collection.
     * @example
     * // Create one Collection
     * const Collection = await prisma.collection.create({
     *   data: {
     *     // ... data to create a Collection
     *   }
     * })
     * 
     */
    create<T extends CollectionCreateArgs>(args: SelectSubset<T, CollectionCreateArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Collections.
     * @param {CollectionCreateManyArgs} args - Arguments to create many Collections.
     * @example
     * // Create many Collections
     * const collection = await prisma.collection.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CollectionCreateManyArgs>(args?: SelectSubset<T, CollectionCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Collections and returns the data saved in the database.
     * @param {CollectionCreateManyAndReturnArgs} args - Arguments to create many Collections.
     * @example
     * // Create many Collections
     * const collection = await prisma.collection.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Collections and only return the `id`
     * const collectionWithIdOnly = await prisma.collection.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CollectionCreateManyAndReturnArgs>(args?: SelectSubset<T, CollectionCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Collection.
     * @param {CollectionDeleteArgs} args - Arguments to delete one Collection.
     * @example
     * // Delete one Collection
     * const Collection = await prisma.collection.delete({
     *   where: {
     *     // ... filter to delete one Collection
     *   }
     * })
     * 
     */
    delete<T extends CollectionDeleteArgs>(args: SelectSubset<T, CollectionDeleteArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Collection.
     * @param {CollectionUpdateArgs} args - Arguments to update one Collection.
     * @example
     * // Update one Collection
     * const collection = await prisma.collection.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CollectionUpdateArgs>(args: SelectSubset<T, CollectionUpdateArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Collections.
     * @param {CollectionDeleteManyArgs} args - Arguments to filter Collections to delete.
     * @example
     * // Delete a few Collections
     * const { count } = await prisma.collection.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CollectionDeleteManyArgs>(args?: SelectSubset<T, CollectionDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Collections.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Collections
     * const collection = await prisma.collection.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CollectionUpdateManyArgs>(args: SelectSubset<T, CollectionUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Collections and returns the data updated in the database.
     * @param {CollectionUpdateManyAndReturnArgs} args - Arguments to update many Collections.
     * @example
     * // Update many Collections
     * const collection = await prisma.collection.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Collections and only return the `id`
     * const collectionWithIdOnly = await prisma.collection.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CollectionUpdateManyAndReturnArgs>(args: SelectSubset<T, CollectionUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Collection.
     * @param {CollectionUpsertArgs} args - Arguments to update or create a Collection.
     * @example
     * // Update or create a Collection
     * const collection = await prisma.collection.upsert({
     *   create: {
     *     // ... data to create a Collection
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Collection we want to update
     *   }
     * })
     */
    upsert<T extends CollectionUpsertArgs>(args: SelectSubset<T, CollectionUpsertArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Collections.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionCountArgs} args - Arguments to filter Collections to count.
     * @example
     * // Count the number of Collections
     * const count = await prisma.collection.count({
     *   where: {
     *     // ... the filter for the Collections we want to count
     *   }
     * })
    **/
    count<T extends CollectionCountArgs>(
      args?: Subset<T, CollectionCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CollectionCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Collection.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CollectionAggregateArgs>(args: Subset<T, CollectionAggregateArgs>): Prisma.PrismaPromise<GetCollectionAggregateType<T>>

    /**
     * Group by Collection.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CollectionGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CollectionGroupByArgs['orderBy'] }
        : { orderBy?: CollectionGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CollectionGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCollectionGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Collection model
   */
  readonly fields: CollectionFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Collection.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CollectionClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    group<T extends Collection$groupArgs<ExtArgs> = {}>(args?: Subset<T, Collection$groupArgs<ExtArgs>>): Prisma__GroupClient<$Result.GetResult<Prisma.$GroupPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    items<T extends Collection$itemsArgs<ExtArgs> = {}>(args?: Subset<T, Collection$itemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    people<T extends Collection$peopleArgs<ExtArgs> = {}>(args?: Subset<T, Collection$peopleArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Collection model
   */
  interface CollectionFieldRefs {
    readonly id: FieldRef<"Collection", 'String'>
    readonly slug: FieldRef<"Collection", 'String'>
    readonly title: FieldRef<"Collection", 'String'>
    readonly description: FieldRef<"Collection", 'String'>
    readonly coverUrl: FieldRef<"Collection", 'String'>
    readonly eyebrow: FieldRef<"Collection", 'String'>
    readonly position: FieldRef<"Collection", 'Int'>
    readonly featured: FieldRef<"Collection", 'Boolean'>
    readonly referenceDate: FieldRef<"Collection", 'DateTime'>
    readonly kind: FieldRef<"Collection", 'CollectionKind'>
    readonly status: FieldRef<"Collection", 'PublishStatus'>
    readonly publishedAt: FieldRef<"Collection", 'DateTime'>
    readonly groupId: FieldRef<"Collection", 'String'>
    readonly createdAt: FieldRef<"Collection", 'DateTime'>
    readonly updatedAt: FieldRef<"Collection", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Collection findUnique
   */
  export type CollectionFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * Filter, which Collection to fetch.
     */
    where: CollectionWhereUniqueInput
  }

  /**
   * Collection findUniqueOrThrow
   */
  export type CollectionFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * Filter, which Collection to fetch.
     */
    where: CollectionWhereUniqueInput
  }

  /**
   * Collection findFirst
   */
  export type CollectionFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * Filter, which Collection to fetch.
     */
    where?: CollectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Collections to fetch.
     */
    orderBy?: CollectionOrderByWithRelationInput | CollectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Collections.
     */
    cursor?: CollectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Collections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Collections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Collections.
     */
    distinct?: CollectionScalarFieldEnum | CollectionScalarFieldEnum[]
  }

  /**
   * Collection findFirstOrThrow
   */
  export type CollectionFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * Filter, which Collection to fetch.
     */
    where?: CollectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Collections to fetch.
     */
    orderBy?: CollectionOrderByWithRelationInput | CollectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Collections.
     */
    cursor?: CollectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Collections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Collections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Collections.
     */
    distinct?: CollectionScalarFieldEnum | CollectionScalarFieldEnum[]
  }

  /**
   * Collection findMany
   */
  export type CollectionFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * Filter, which Collections to fetch.
     */
    where?: CollectionWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Collections to fetch.
     */
    orderBy?: CollectionOrderByWithRelationInput | CollectionOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Collections.
     */
    cursor?: CollectionWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Collections from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Collections.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Collections.
     */
    distinct?: CollectionScalarFieldEnum | CollectionScalarFieldEnum[]
  }

  /**
   * Collection create
   */
  export type CollectionCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * The data needed to create a Collection.
     */
    data: XOR<CollectionCreateInput, CollectionUncheckedCreateInput>
  }

  /**
   * Collection createMany
   */
  export type CollectionCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Collections.
     */
    data: CollectionCreateManyInput | CollectionCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Collection createManyAndReturn
   */
  export type CollectionCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * The data used to create many Collections.
     */
    data: CollectionCreateManyInput | CollectionCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Collection update
   */
  export type CollectionUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * The data needed to update a Collection.
     */
    data: XOR<CollectionUpdateInput, CollectionUncheckedUpdateInput>
    /**
     * Choose, which Collection to update.
     */
    where: CollectionWhereUniqueInput
  }

  /**
   * Collection updateMany
   */
  export type CollectionUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Collections.
     */
    data: XOR<CollectionUpdateManyMutationInput, CollectionUncheckedUpdateManyInput>
    /**
     * Filter which Collections to update
     */
    where?: CollectionWhereInput
    /**
     * Limit how many Collections to update.
     */
    limit?: number
  }

  /**
   * Collection updateManyAndReturn
   */
  export type CollectionUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * The data used to update Collections.
     */
    data: XOR<CollectionUpdateManyMutationInput, CollectionUncheckedUpdateManyInput>
    /**
     * Filter which Collections to update
     */
    where?: CollectionWhereInput
    /**
     * Limit how many Collections to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Collection upsert
   */
  export type CollectionUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * The filter to search for the Collection to update in case it exists.
     */
    where: CollectionWhereUniqueInput
    /**
     * In case the Collection found by the `where` argument doesn't exist, create a new Collection with this data.
     */
    create: XOR<CollectionCreateInput, CollectionUncheckedCreateInput>
    /**
     * In case the Collection was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CollectionUpdateInput, CollectionUncheckedUpdateInput>
  }

  /**
   * Collection delete
   */
  export type CollectionDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
    /**
     * Filter which Collection to delete.
     */
    where: CollectionWhereUniqueInput
  }

  /**
   * Collection deleteMany
   */
  export type CollectionDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Collections to delete
     */
    where?: CollectionWhereInput
    /**
     * Limit how many Collections to delete.
     */
    limit?: number
  }

  /**
   * Collection.group
   */
  export type Collection$groupArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Group
     */
    select?: GroupSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Group
     */
    omit?: GroupOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: GroupInclude<ExtArgs> | null
    where?: GroupWhereInput
  }

  /**
   * Collection.items
   */
  export type Collection$itemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    where?: CollectionOnItemWhereInput
    orderBy?: CollectionOnItemOrderByWithRelationInput | CollectionOnItemOrderByWithRelationInput[]
    cursor?: CollectionOnItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CollectionOnItemScalarFieldEnum | CollectionOnItemScalarFieldEnum[]
  }

  /**
   * Collection.people
   */
  export type Collection$peopleArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    where?: CollectionOnPersonWhereInput
    orderBy?: CollectionOnPersonOrderByWithRelationInput | CollectionOnPersonOrderByWithRelationInput[]
    cursor?: CollectionOnPersonWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CollectionOnPersonScalarFieldEnum | CollectionOnPersonScalarFieldEnum[]
  }

  /**
   * Collection without action
   */
  export type CollectionDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Collection
     */
    select?: CollectionSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Collection
     */
    omit?: CollectionOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionInclude<ExtArgs> | null
  }


  /**
   * Model CollectionOnPerson
   */

  export type AggregateCollectionOnPerson = {
    _count: CollectionOnPersonCountAggregateOutputType | null
    _min: CollectionOnPersonMinAggregateOutputType | null
    _max: CollectionOnPersonMaxAggregateOutputType | null
  }

  export type CollectionOnPersonMinAggregateOutputType = {
    collectionId: string | null
    personId: string | null
  }

  export type CollectionOnPersonMaxAggregateOutputType = {
    collectionId: string | null
    personId: string | null
  }

  export type CollectionOnPersonCountAggregateOutputType = {
    collectionId: number
    personId: number
    _all: number
  }


  export type CollectionOnPersonMinAggregateInputType = {
    collectionId?: true
    personId?: true
  }

  export type CollectionOnPersonMaxAggregateInputType = {
    collectionId?: true
    personId?: true
  }

  export type CollectionOnPersonCountAggregateInputType = {
    collectionId?: true
    personId?: true
    _all?: true
  }

  export type CollectionOnPersonAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CollectionOnPerson to aggregate.
     */
    where?: CollectionOnPersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnPeople to fetch.
     */
    orderBy?: CollectionOnPersonOrderByWithRelationInput | CollectionOnPersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CollectionOnPersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnPeople from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnPeople.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned CollectionOnPeople
    **/
    _count?: true | CollectionOnPersonCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CollectionOnPersonMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CollectionOnPersonMaxAggregateInputType
  }

  export type GetCollectionOnPersonAggregateType<T extends CollectionOnPersonAggregateArgs> = {
        [P in keyof T & keyof AggregateCollectionOnPerson]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCollectionOnPerson[P]>
      : GetScalarType<T[P], AggregateCollectionOnPerson[P]>
  }




  export type CollectionOnPersonGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionOnPersonWhereInput
    orderBy?: CollectionOnPersonOrderByWithAggregationInput | CollectionOnPersonOrderByWithAggregationInput[]
    by: CollectionOnPersonScalarFieldEnum[] | CollectionOnPersonScalarFieldEnum
    having?: CollectionOnPersonScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CollectionOnPersonCountAggregateInputType | true
    _min?: CollectionOnPersonMinAggregateInputType
    _max?: CollectionOnPersonMaxAggregateInputType
  }

  export type CollectionOnPersonGroupByOutputType = {
    collectionId: string
    personId: string
    _count: CollectionOnPersonCountAggregateOutputType | null
    _min: CollectionOnPersonMinAggregateOutputType | null
    _max: CollectionOnPersonMaxAggregateOutputType | null
  }

  type GetCollectionOnPersonGroupByPayload<T extends CollectionOnPersonGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CollectionOnPersonGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CollectionOnPersonGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CollectionOnPersonGroupByOutputType[P]>
            : GetScalarType<T[P], CollectionOnPersonGroupByOutputType[P]>
        }
      >
    >


  export type CollectionOnPersonSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    collectionId?: boolean
    personId?: boolean
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collectionOnPerson"]>

  export type CollectionOnPersonSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    collectionId?: boolean
    personId?: boolean
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collectionOnPerson"]>

  export type CollectionOnPersonSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    collectionId?: boolean
    personId?: boolean
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collectionOnPerson"]>

  export type CollectionOnPersonSelectScalar = {
    collectionId?: boolean
    personId?: boolean
  }

  export type CollectionOnPersonOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"collectionId" | "personId", ExtArgs["result"]["collectionOnPerson"]>
  export type CollectionOnPersonInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }
  export type CollectionOnPersonIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }
  export type CollectionOnPersonIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }

  export type $CollectionOnPersonPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "CollectionOnPerson"
    objects: {
      collection: Prisma.$CollectionPayload<ExtArgs>
      person: Prisma.$PersonPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      collectionId: string
      personId: string
    }, ExtArgs["result"]["collectionOnPerson"]>
    composites: {}
  }

  type CollectionOnPersonGetPayload<S extends boolean | null | undefined | CollectionOnPersonDefaultArgs> = $Result.GetResult<Prisma.$CollectionOnPersonPayload, S>

  type CollectionOnPersonCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CollectionOnPersonFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CollectionOnPersonCountAggregateInputType | true
    }

  export interface CollectionOnPersonDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['CollectionOnPerson'], meta: { name: 'CollectionOnPerson' } }
    /**
     * Find zero or one CollectionOnPerson that matches the filter.
     * @param {CollectionOnPersonFindUniqueArgs} args - Arguments to find a CollectionOnPerson
     * @example
     * // Get one CollectionOnPerson
     * const collectionOnPerson = await prisma.collectionOnPerson.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CollectionOnPersonFindUniqueArgs>(args: SelectSubset<T, CollectionOnPersonFindUniqueArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one CollectionOnPerson that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CollectionOnPersonFindUniqueOrThrowArgs} args - Arguments to find a CollectionOnPerson
     * @example
     * // Get one CollectionOnPerson
     * const collectionOnPerson = await prisma.collectionOnPerson.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CollectionOnPersonFindUniqueOrThrowArgs>(args: SelectSubset<T, CollectionOnPersonFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CollectionOnPerson that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonFindFirstArgs} args - Arguments to find a CollectionOnPerson
     * @example
     * // Get one CollectionOnPerson
     * const collectionOnPerson = await prisma.collectionOnPerson.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CollectionOnPersonFindFirstArgs>(args?: SelectSubset<T, CollectionOnPersonFindFirstArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CollectionOnPerson that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonFindFirstOrThrowArgs} args - Arguments to find a CollectionOnPerson
     * @example
     * // Get one CollectionOnPerson
     * const collectionOnPerson = await prisma.collectionOnPerson.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CollectionOnPersonFindFirstOrThrowArgs>(args?: SelectSubset<T, CollectionOnPersonFindFirstOrThrowArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more CollectionOnPeople that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all CollectionOnPeople
     * const collectionOnPeople = await prisma.collectionOnPerson.findMany()
     * 
     * // Get first 10 CollectionOnPeople
     * const collectionOnPeople = await prisma.collectionOnPerson.findMany({ take: 10 })
     * 
     * // Only select the `collectionId`
     * const collectionOnPersonWithCollectionIdOnly = await prisma.collectionOnPerson.findMany({ select: { collectionId: true } })
     * 
     */
    findMany<T extends CollectionOnPersonFindManyArgs>(args?: SelectSubset<T, CollectionOnPersonFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a CollectionOnPerson.
     * @param {CollectionOnPersonCreateArgs} args - Arguments to create a CollectionOnPerson.
     * @example
     * // Create one CollectionOnPerson
     * const CollectionOnPerson = await prisma.collectionOnPerson.create({
     *   data: {
     *     // ... data to create a CollectionOnPerson
     *   }
     * })
     * 
     */
    create<T extends CollectionOnPersonCreateArgs>(args: SelectSubset<T, CollectionOnPersonCreateArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many CollectionOnPeople.
     * @param {CollectionOnPersonCreateManyArgs} args - Arguments to create many CollectionOnPeople.
     * @example
     * // Create many CollectionOnPeople
     * const collectionOnPerson = await prisma.collectionOnPerson.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CollectionOnPersonCreateManyArgs>(args?: SelectSubset<T, CollectionOnPersonCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many CollectionOnPeople and returns the data saved in the database.
     * @param {CollectionOnPersonCreateManyAndReturnArgs} args - Arguments to create many CollectionOnPeople.
     * @example
     * // Create many CollectionOnPeople
     * const collectionOnPerson = await prisma.collectionOnPerson.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many CollectionOnPeople and only return the `collectionId`
     * const collectionOnPersonWithCollectionIdOnly = await prisma.collectionOnPerson.createManyAndReturn({
     *   select: { collectionId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CollectionOnPersonCreateManyAndReturnArgs>(args?: SelectSubset<T, CollectionOnPersonCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a CollectionOnPerson.
     * @param {CollectionOnPersonDeleteArgs} args - Arguments to delete one CollectionOnPerson.
     * @example
     * // Delete one CollectionOnPerson
     * const CollectionOnPerson = await prisma.collectionOnPerson.delete({
     *   where: {
     *     // ... filter to delete one CollectionOnPerson
     *   }
     * })
     * 
     */
    delete<T extends CollectionOnPersonDeleteArgs>(args: SelectSubset<T, CollectionOnPersonDeleteArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one CollectionOnPerson.
     * @param {CollectionOnPersonUpdateArgs} args - Arguments to update one CollectionOnPerson.
     * @example
     * // Update one CollectionOnPerson
     * const collectionOnPerson = await prisma.collectionOnPerson.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CollectionOnPersonUpdateArgs>(args: SelectSubset<T, CollectionOnPersonUpdateArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more CollectionOnPeople.
     * @param {CollectionOnPersonDeleteManyArgs} args - Arguments to filter CollectionOnPeople to delete.
     * @example
     * // Delete a few CollectionOnPeople
     * const { count } = await prisma.collectionOnPerson.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CollectionOnPersonDeleteManyArgs>(args?: SelectSubset<T, CollectionOnPersonDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CollectionOnPeople.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many CollectionOnPeople
     * const collectionOnPerson = await prisma.collectionOnPerson.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CollectionOnPersonUpdateManyArgs>(args: SelectSubset<T, CollectionOnPersonUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CollectionOnPeople and returns the data updated in the database.
     * @param {CollectionOnPersonUpdateManyAndReturnArgs} args - Arguments to update many CollectionOnPeople.
     * @example
     * // Update many CollectionOnPeople
     * const collectionOnPerson = await prisma.collectionOnPerson.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more CollectionOnPeople and only return the `collectionId`
     * const collectionOnPersonWithCollectionIdOnly = await prisma.collectionOnPerson.updateManyAndReturn({
     *   select: { collectionId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CollectionOnPersonUpdateManyAndReturnArgs>(args: SelectSubset<T, CollectionOnPersonUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one CollectionOnPerson.
     * @param {CollectionOnPersonUpsertArgs} args - Arguments to update or create a CollectionOnPerson.
     * @example
     * // Update or create a CollectionOnPerson
     * const collectionOnPerson = await prisma.collectionOnPerson.upsert({
     *   create: {
     *     // ... data to create a CollectionOnPerson
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the CollectionOnPerson we want to update
     *   }
     * })
     */
    upsert<T extends CollectionOnPersonUpsertArgs>(args: SelectSubset<T, CollectionOnPersonUpsertArgs<ExtArgs>>): Prisma__CollectionOnPersonClient<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of CollectionOnPeople.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonCountArgs} args - Arguments to filter CollectionOnPeople to count.
     * @example
     * // Count the number of CollectionOnPeople
     * const count = await prisma.collectionOnPerson.count({
     *   where: {
     *     // ... the filter for the CollectionOnPeople we want to count
     *   }
     * })
    **/
    count<T extends CollectionOnPersonCountArgs>(
      args?: Subset<T, CollectionOnPersonCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CollectionOnPersonCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a CollectionOnPerson.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CollectionOnPersonAggregateArgs>(args: Subset<T, CollectionOnPersonAggregateArgs>): Prisma.PrismaPromise<GetCollectionOnPersonAggregateType<T>>

    /**
     * Group by CollectionOnPerson.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnPersonGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CollectionOnPersonGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CollectionOnPersonGroupByArgs['orderBy'] }
        : { orderBy?: CollectionOnPersonGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CollectionOnPersonGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCollectionOnPersonGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the CollectionOnPerson model
   */
  readonly fields: CollectionOnPersonFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for CollectionOnPerson.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CollectionOnPersonClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    collection<T extends CollectionDefaultArgs<ExtArgs> = {}>(args?: Subset<T, CollectionDefaultArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    person<T extends PersonDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PersonDefaultArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the CollectionOnPerson model
   */
  interface CollectionOnPersonFieldRefs {
    readonly collectionId: FieldRef<"CollectionOnPerson", 'String'>
    readonly personId: FieldRef<"CollectionOnPerson", 'String'>
  }
    

  // Custom InputTypes
  /**
   * CollectionOnPerson findUnique
   */
  export type CollectionOnPersonFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnPerson to fetch.
     */
    where: CollectionOnPersonWhereUniqueInput
  }

  /**
   * CollectionOnPerson findUniqueOrThrow
   */
  export type CollectionOnPersonFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnPerson to fetch.
     */
    where: CollectionOnPersonWhereUniqueInput
  }

  /**
   * CollectionOnPerson findFirst
   */
  export type CollectionOnPersonFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnPerson to fetch.
     */
    where?: CollectionOnPersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnPeople to fetch.
     */
    orderBy?: CollectionOnPersonOrderByWithRelationInput | CollectionOnPersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CollectionOnPeople.
     */
    cursor?: CollectionOnPersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnPeople from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnPeople.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CollectionOnPeople.
     */
    distinct?: CollectionOnPersonScalarFieldEnum | CollectionOnPersonScalarFieldEnum[]
  }

  /**
   * CollectionOnPerson findFirstOrThrow
   */
  export type CollectionOnPersonFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnPerson to fetch.
     */
    where?: CollectionOnPersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnPeople to fetch.
     */
    orderBy?: CollectionOnPersonOrderByWithRelationInput | CollectionOnPersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CollectionOnPeople.
     */
    cursor?: CollectionOnPersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnPeople from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnPeople.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CollectionOnPeople.
     */
    distinct?: CollectionOnPersonScalarFieldEnum | CollectionOnPersonScalarFieldEnum[]
  }

  /**
   * CollectionOnPerson findMany
   */
  export type CollectionOnPersonFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnPeople to fetch.
     */
    where?: CollectionOnPersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnPeople to fetch.
     */
    orderBy?: CollectionOnPersonOrderByWithRelationInput | CollectionOnPersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing CollectionOnPeople.
     */
    cursor?: CollectionOnPersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnPeople from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnPeople.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CollectionOnPeople.
     */
    distinct?: CollectionOnPersonScalarFieldEnum | CollectionOnPersonScalarFieldEnum[]
  }

  /**
   * CollectionOnPerson create
   */
  export type CollectionOnPersonCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * The data needed to create a CollectionOnPerson.
     */
    data: XOR<CollectionOnPersonCreateInput, CollectionOnPersonUncheckedCreateInput>
  }

  /**
   * CollectionOnPerson createMany
   */
  export type CollectionOnPersonCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many CollectionOnPeople.
     */
    data: CollectionOnPersonCreateManyInput | CollectionOnPersonCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CollectionOnPerson createManyAndReturn
   */
  export type CollectionOnPersonCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * The data used to create many CollectionOnPeople.
     */
    data: CollectionOnPersonCreateManyInput | CollectionOnPersonCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * CollectionOnPerson update
   */
  export type CollectionOnPersonUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * The data needed to update a CollectionOnPerson.
     */
    data: XOR<CollectionOnPersonUpdateInput, CollectionOnPersonUncheckedUpdateInput>
    /**
     * Choose, which CollectionOnPerson to update.
     */
    where: CollectionOnPersonWhereUniqueInput
  }

  /**
   * CollectionOnPerson updateMany
   */
  export type CollectionOnPersonUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update CollectionOnPeople.
     */
    data: XOR<CollectionOnPersonUpdateManyMutationInput, CollectionOnPersonUncheckedUpdateManyInput>
    /**
     * Filter which CollectionOnPeople to update
     */
    where?: CollectionOnPersonWhereInput
    /**
     * Limit how many CollectionOnPeople to update.
     */
    limit?: number
  }

  /**
   * CollectionOnPerson updateManyAndReturn
   */
  export type CollectionOnPersonUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * The data used to update CollectionOnPeople.
     */
    data: XOR<CollectionOnPersonUpdateManyMutationInput, CollectionOnPersonUncheckedUpdateManyInput>
    /**
     * Filter which CollectionOnPeople to update
     */
    where?: CollectionOnPersonWhereInput
    /**
     * Limit how many CollectionOnPeople to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * CollectionOnPerson upsert
   */
  export type CollectionOnPersonUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * The filter to search for the CollectionOnPerson to update in case it exists.
     */
    where: CollectionOnPersonWhereUniqueInput
    /**
     * In case the CollectionOnPerson found by the `where` argument doesn't exist, create a new CollectionOnPerson with this data.
     */
    create: XOR<CollectionOnPersonCreateInput, CollectionOnPersonUncheckedCreateInput>
    /**
     * In case the CollectionOnPerson was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CollectionOnPersonUpdateInput, CollectionOnPersonUncheckedUpdateInput>
  }

  /**
   * CollectionOnPerson delete
   */
  export type CollectionOnPersonDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    /**
     * Filter which CollectionOnPerson to delete.
     */
    where: CollectionOnPersonWhereUniqueInput
  }

  /**
   * CollectionOnPerson deleteMany
   */
  export type CollectionOnPersonDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CollectionOnPeople to delete
     */
    where?: CollectionOnPersonWhereInput
    /**
     * Limit how many CollectionOnPeople to delete.
     */
    limit?: number
  }

  /**
   * CollectionOnPerson without action
   */
  export type CollectionOnPersonDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
  }


  /**
   * Model Item
   */

  export type AggregateItem = {
    _count: ItemCountAggregateOutputType | null
    _avg: ItemAvgAggregateOutputType | null
    _sum: ItemSumAggregateOutputType | null
    _min: ItemMinAggregateOutputType | null
    _max: ItemMaxAggregateOutputType | null
  }

  export type ItemAvgAggregateOutputType = {
    viewCount: number | null
  }

  export type ItemSumAggregateOutputType = {
    viewCount: number | null
  }

  export type ItemMinAggregateOutputType = {
    id: string | null
    slug: string | null
    title: string | null
    description: string | null
    type: $Enums.MediaType | null
    embedUrl: string | null
    datePrecision: $Enums.DatePrecision | null
    dateStart: Date | null
    dateEnd: Date | null
    rights: string | null
    locationState: string | null
    locationCity: string | null
    status: $Enums.PublishStatus | null
    publishedAt: Date | null
    eventId: string | null
    peopleText: string | null
    searchText: string | null
    viewCount: number | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ItemMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    title: string | null
    description: string | null
    type: $Enums.MediaType | null
    embedUrl: string | null
    datePrecision: $Enums.DatePrecision | null
    dateStart: Date | null
    dateEnd: Date | null
    rights: string | null
    locationState: string | null
    locationCity: string | null
    status: $Enums.PublishStatus | null
    publishedAt: Date | null
    eventId: string | null
    peopleText: string | null
    searchText: string | null
    viewCount: number | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ItemCountAggregateOutputType = {
    id: number
    slug: number
    title: number
    description: number
    type: number
    embedUrl: number
    datePrecision: number
    dateStart: number
    dateEnd: number
    rights: number
    locationState: number
    locationCity: number
    status: number
    publishedAt: number
    eventId: number
    peopleText: number
    searchText: number
    viewCount: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type ItemAvgAggregateInputType = {
    viewCount?: true
  }

  export type ItemSumAggregateInputType = {
    viewCount?: true
  }

  export type ItemMinAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    description?: true
    type?: true
    embedUrl?: true
    datePrecision?: true
    dateStart?: true
    dateEnd?: true
    rights?: true
    locationState?: true
    locationCity?: true
    status?: true
    publishedAt?: true
    eventId?: true
    peopleText?: true
    searchText?: true
    viewCount?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ItemMaxAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    description?: true
    type?: true
    embedUrl?: true
    datePrecision?: true
    dateStart?: true
    dateEnd?: true
    rights?: true
    locationState?: true
    locationCity?: true
    status?: true
    publishedAt?: true
    eventId?: true
    peopleText?: true
    searchText?: true
    viewCount?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ItemCountAggregateInputType = {
    id?: true
    slug?: true
    title?: true
    description?: true
    type?: true
    embedUrl?: true
    datePrecision?: true
    dateStart?: true
    dateEnd?: true
    rights?: true
    locationState?: true
    locationCity?: true
    status?: true
    publishedAt?: true
    eventId?: true
    peopleText?: true
    searchText?: true
    viewCount?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type ItemAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Item to aggregate.
     */
    where?: ItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Items to fetch.
     */
    orderBy?: ItemOrderByWithRelationInput | ItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Items from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Items.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Items
    **/
    _count?: true | ItemCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: ItemAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: ItemSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ItemMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ItemMaxAggregateInputType
  }

  export type GetItemAggregateType<T extends ItemAggregateArgs> = {
        [P in keyof T & keyof AggregateItem]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateItem[P]>
      : GetScalarType<T[P], AggregateItem[P]>
  }




  export type ItemGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ItemWhereInput
    orderBy?: ItemOrderByWithAggregationInput | ItemOrderByWithAggregationInput[]
    by: ItemScalarFieldEnum[] | ItemScalarFieldEnum
    having?: ItemScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ItemCountAggregateInputType | true
    _avg?: ItemAvgAggregateInputType
    _sum?: ItemSumAggregateInputType
    _min?: ItemMinAggregateInputType
    _max?: ItemMaxAggregateInputType
  }

  export type ItemGroupByOutputType = {
    id: string
    slug: string
    title: string
    description: string | null
    type: $Enums.MediaType
    embedUrl: string | null
    datePrecision: $Enums.DatePrecision | null
    dateStart: Date | null
    dateEnd: Date | null
    rights: string | null
    locationState: string | null
    locationCity: string | null
    status: $Enums.PublishStatus
    publishedAt: Date | null
    eventId: string | null
    peopleText: string | null
    searchText: string | null
    viewCount: number
    createdAt: Date
    updatedAt: Date
    _count: ItemCountAggregateOutputType | null
    _avg: ItemAvgAggregateOutputType | null
    _sum: ItemSumAggregateOutputType | null
    _min: ItemMinAggregateOutputType | null
    _max: ItemMaxAggregateOutputType | null
  }

  type GetItemGroupByPayload<T extends ItemGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ItemGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ItemGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ItemGroupByOutputType[P]>
            : GetScalarType<T[P], ItemGroupByOutputType[P]>
        }
      >
    >


  export type ItemSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    type?: boolean
    embedUrl?: boolean
    datePrecision?: boolean
    dateStart?: boolean
    dateEnd?: boolean
    rights?: boolean
    locationState?: boolean
    locationCity?: boolean
    status?: boolean
    publishedAt?: boolean
    eventId?: boolean
    peopleText?: boolean
    searchText?: boolean
    viewCount?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    event?: boolean | Item$eventArgs<ExtArgs>
    collections?: boolean | Item$collectionsArgs<ExtArgs>
    people?: boolean | Item$peopleArgs<ExtArgs>
    files?: boolean | Item$filesArgs<ExtArgs>
    tags?: boolean | Item$tagsArgs<ExtArgs>
    _count?: boolean | ItemCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["item"]>

  export type ItemSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    type?: boolean
    embedUrl?: boolean
    datePrecision?: boolean
    dateStart?: boolean
    dateEnd?: boolean
    rights?: boolean
    locationState?: boolean
    locationCity?: boolean
    status?: boolean
    publishedAt?: boolean
    eventId?: boolean
    peopleText?: boolean
    searchText?: boolean
    viewCount?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    event?: boolean | Item$eventArgs<ExtArgs>
  }, ExtArgs["result"]["item"]>

  export type ItemSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    type?: boolean
    embedUrl?: boolean
    datePrecision?: boolean
    dateStart?: boolean
    dateEnd?: boolean
    rights?: boolean
    locationState?: boolean
    locationCity?: boolean
    status?: boolean
    publishedAt?: boolean
    eventId?: boolean
    peopleText?: boolean
    searchText?: boolean
    viewCount?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    event?: boolean | Item$eventArgs<ExtArgs>
  }, ExtArgs["result"]["item"]>

  export type ItemSelectScalar = {
    id?: boolean
    slug?: boolean
    title?: boolean
    description?: boolean
    type?: boolean
    embedUrl?: boolean
    datePrecision?: boolean
    dateStart?: boolean
    dateEnd?: boolean
    rights?: boolean
    locationState?: boolean
    locationCity?: boolean
    status?: boolean
    publishedAt?: boolean
    eventId?: boolean
    peopleText?: boolean
    searchText?: boolean
    viewCount?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type ItemOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "title" | "description" | "type" | "embedUrl" | "datePrecision" | "dateStart" | "dateEnd" | "rights" | "locationState" | "locationCity" | "status" | "publishedAt" | "eventId" | "peopleText" | "searchText" | "viewCount" | "createdAt" | "updatedAt", ExtArgs["result"]["item"]>
  export type ItemInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    event?: boolean | Item$eventArgs<ExtArgs>
    collections?: boolean | Item$collectionsArgs<ExtArgs>
    people?: boolean | Item$peopleArgs<ExtArgs>
    files?: boolean | Item$filesArgs<ExtArgs>
    tags?: boolean | Item$tagsArgs<ExtArgs>
    _count?: boolean | ItemCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type ItemIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    event?: boolean | Item$eventArgs<ExtArgs>
  }
  export type ItemIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    event?: boolean | Item$eventArgs<ExtArgs>
  }

  export type $ItemPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Item"
    objects: {
      event: Prisma.$EventPayload<ExtArgs> | null
      collections: Prisma.$CollectionOnItemPayload<ExtArgs>[]
      people: Prisma.$PersonOnItemPayload<ExtArgs>[]
      files: Prisma.$MediaFilePayload<ExtArgs>[]
      tags: Prisma.$TagOnItemPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      title: string
      /**
       * Texto único do item. Alimenta cartões, resultados de busca e a página do
       * item — não existe um "resumo" separado: dois campos para a mesma coisa
       * significam que um deles fica desatualizado.
       */
      description: string | null
      type: $Enums.MediaType
      /**
       * Vídeo hospedado fora (YouTube, Vimeo). Alternativa ao upload: acervo
       * audiovisual pesado costuma já estar publicado em plataforma própria.
       */
      embedUrl: string | null
      /**
       * Como a data é conhecida. Acervo histórico raramente tem data exata, e
       * registrar "1950" como 01/01/1950 inventa uma precisão que não existe.
       */
      datePrecision: $Enums.DatePrecision | null
      /**
       * Início do intervalo — ou a própria data, quando a precisão é DIA.
       */
      dateStart: Date | null
      /**
       * Fim do intervalo. Só é preenchido quando a precisão é PERIODO.
       */
      dateEnd: Date | null
      /**
       * Direitos autorais, titularidade e condições de uso. Absorve o que antes
       * era um campo separado de crédito: na prática o curador escrevia a mesma
       * informação nos dois, e um deles ficava desatualizado.
       */
      rights: string | null
      /**
       * Localização referida pelo item. A cidade é opcional: muitos documentos
       * só permitem afirmar o estado.
       */
      locationState: string | null
      locationCity: string | null
      status: $Enums.PublishStatus
      publishedAt: Date | null
      /**
       * Evento a que o item se refere (congresso, assembleia, exposição).
       */
      eventId: string | null
      peopleText: string | null
      /**
       * Texto consolidado — pessoas, evento e localização — que faz a busca
       * encontrar o item por um nome que não está no título nem na descrição.
       */
      searchText: string | null
      viewCount: number
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["item"]>
    composites: {}
  }

  type ItemGetPayload<S extends boolean | null | undefined | ItemDefaultArgs> = $Result.GetResult<Prisma.$ItemPayload, S>

  type ItemCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ItemCountAggregateInputType | true
    }

  export interface ItemDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Item'], meta: { name: 'Item' } }
    /**
     * Find zero or one Item that matches the filter.
     * @param {ItemFindUniqueArgs} args - Arguments to find a Item
     * @example
     * // Get one Item
     * const item = await prisma.item.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ItemFindUniqueArgs>(args: SelectSubset<T, ItemFindUniqueArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Item that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ItemFindUniqueOrThrowArgs} args - Arguments to find a Item
     * @example
     * // Get one Item
     * const item = await prisma.item.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ItemFindUniqueOrThrowArgs>(args: SelectSubset<T, ItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Item that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemFindFirstArgs} args - Arguments to find a Item
     * @example
     * // Get one Item
     * const item = await prisma.item.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ItemFindFirstArgs>(args?: SelectSubset<T, ItemFindFirstArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Item that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemFindFirstOrThrowArgs} args - Arguments to find a Item
     * @example
     * // Get one Item
     * const item = await prisma.item.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ItemFindFirstOrThrowArgs>(args?: SelectSubset<T, ItemFindFirstOrThrowArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Items that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Items
     * const items = await prisma.item.findMany()
     * 
     * // Get first 10 Items
     * const items = await prisma.item.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const itemWithIdOnly = await prisma.item.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ItemFindManyArgs>(args?: SelectSubset<T, ItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Item.
     * @param {ItemCreateArgs} args - Arguments to create a Item.
     * @example
     * // Create one Item
     * const Item = await prisma.item.create({
     *   data: {
     *     // ... data to create a Item
     *   }
     * })
     * 
     */
    create<T extends ItemCreateArgs>(args: SelectSubset<T, ItemCreateArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Items.
     * @param {ItemCreateManyArgs} args - Arguments to create many Items.
     * @example
     * // Create many Items
     * const item = await prisma.item.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ItemCreateManyArgs>(args?: SelectSubset<T, ItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Items and returns the data saved in the database.
     * @param {ItemCreateManyAndReturnArgs} args - Arguments to create many Items.
     * @example
     * // Create many Items
     * const item = await prisma.item.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Items and only return the `id`
     * const itemWithIdOnly = await prisma.item.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ItemCreateManyAndReturnArgs>(args?: SelectSubset<T, ItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Item.
     * @param {ItemDeleteArgs} args - Arguments to delete one Item.
     * @example
     * // Delete one Item
     * const Item = await prisma.item.delete({
     *   where: {
     *     // ... filter to delete one Item
     *   }
     * })
     * 
     */
    delete<T extends ItemDeleteArgs>(args: SelectSubset<T, ItemDeleteArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Item.
     * @param {ItemUpdateArgs} args - Arguments to update one Item.
     * @example
     * // Update one Item
     * const item = await prisma.item.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ItemUpdateArgs>(args: SelectSubset<T, ItemUpdateArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Items.
     * @param {ItemDeleteManyArgs} args - Arguments to filter Items to delete.
     * @example
     * // Delete a few Items
     * const { count } = await prisma.item.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ItemDeleteManyArgs>(args?: SelectSubset<T, ItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Items.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Items
     * const item = await prisma.item.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ItemUpdateManyArgs>(args: SelectSubset<T, ItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Items and returns the data updated in the database.
     * @param {ItemUpdateManyAndReturnArgs} args - Arguments to update many Items.
     * @example
     * // Update many Items
     * const item = await prisma.item.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Items and only return the `id`
     * const itemWithIdOnly = await prisma.item.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends ItemUpdateManyAndReturnArgs>(args: SelectSubset<T, ItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Item.
     * @param {ItemUpsertArgs} args - Arguments to update or create a Item.
     * @example
     * // Update or create a Item
     * const item = await prisma.item.upsert({
     *   create: {
     *     // ... data to create a Item
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Item we want to update
     *   }
     * })
     */
    upsert<T extends ItemUpsertArgs>(args: SelectSubset<T, ItemUpsertArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Items.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemCountArgs} args - Arguments to filter Items to count.
     * @example
     * // Count the number of Items
     * const count = await prisma.item.count({
     *   where: {
     *     // ... the filter for the Items we want to count
     *   }
     * })
    **/
    count<T extends ItemCountArgs>(
      args?: Subset<T, ItemCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ItemCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Item.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends ItemAggregateArgs>(args: Subset<T, ItemAggregateArgs>): Prisma.PrismaPromise<GetItemAggregateType<T>>

    /**
     * Group by Item.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ItemGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends ItemGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ItemGroupByArgs['orderBy'] }
        : { orderBy?: ItemGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, ItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Item model
   */
  readonly fields: ItemFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Item.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ItemClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    event<T extends Item$eventArgs<ExtArgs> = {}>(args?: Subset<T, Item$eventArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    collections<T extends Item$collectionsArgs<ExtArgs> = {}>(args?: Subset<T, Item$collectionsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    people<T extends Item$peopleArgs<ExtArgs> = {}>(args?: Subset<T, Item$peopleArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    files<T extends Item$filesArgs<ExtArgs> = {}>(args?: Subset<T, Item$filesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    tags<T extends Item$tagsArgs<ExtArgs> = {}>(args?: Subset<T, Item$tagsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Item model
   */
  interface ItemFieldRefs {
    readonly id: FieldRef<"Item", 'String'>
    readonly slug: FieldRef<"Item", 'String'>
    readonly title: FieldRef<"Item", 'String'>
    readonly description: FieldRef<"Item", 'String'>
    readonly type: FieldRef<"Item", 'MediaType'>
    readonly embedUrl: FieldRef<"Item", 'String'>
    readonly datePrecision: FieldRef<"Item", 'DatePrecision'>
    readonly dateStart: FieldRef<"Item", 'DateTime'>
    readonly dateEnd: FieldRef<"Item", 'DateTime'>
    readonly rights: FieldRef<"Item", 'String'>
    readonly locationState: FieldRef<"Item", 'String'>
    readonly locationCity: FieldRef<"Item", 'String'>
    readonly status: FieldRef<"Item", 'PublishStatus'>
    readonly publishedAt: FieldRef<"Item", 'DateTime'>
    readonly eventId: FieldRef<"Item", 'String'>
    readonly peopleText: FieldRef<"Item", 'String'>
    readonly searchText: FieldRef<"Item", 'String'>
    readonly viewCount: FieldRef<"Item", 'Int'>
    readonly createdAt: FieldRef<"Item", 'DateTime'>
    readonly updatedAt: FieldRef<"Item", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Item findUnique
   */
  export type ItemFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * Filter, which Item to fetch.
     */
    where: ItemWhereUniqueInput
  }

  /**
   * Item findUniqueOrThrow
   */
  export type ItemFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * Filter, which Item to fetch.
     */
    where: ItemWhereUniqueInput
  }

  /**
   * Item findFirst
   */
  export type ItemFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * Filter, which Item to fetch.
     */
    where?: ItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Items to fetch.
     */
    orderBy?: ItemOrderByWithRelationInput | ItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Items.
     */
    cursor?: ItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Items from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Items.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Items.
     */
    distinct?: ItemScalarFieldEnum | ItemScalarFieldEnum[]
  }

  /**
   * Item findFirstOrThrow
   */
  export type ItemFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * Filter, which Item to fetch.
     */
    where?: ItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Items to fetch.
     */
    orderBy?: ItemOrderByWithRelationInput | ItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Items.
     */
    cursor?: ItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Items from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Items.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Items.
     */
    distinct?: ItemScalarFieldEnum | ItemScalarFieldEnum[]
  }

  /**
   * Item findMany
   */
  export type ItemFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * Filter, which Items to fetch.
     */
    where?: ItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Items to fetch.
     */
    orderBy?: ItemOrderByWithRelationInput | ItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Items.
     */
    cursor?: ItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Items from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Items.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Items.
     */
    distinct?: ItemScalarFieldEnum | ItemScalarFieldEnum[]
  }

  /**
   * Item create
   */
  export type ItemCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * The data needed to create a Item.
     */
    data: XOR<ItemCreateInput, ItemUncheckedCreateInput>
  }

  /**
   * Item createMany
   */
  export type ItemCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Items.
     */
    data: ItemCreateManyInput | ItemCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Item createManyAndReturn
   */
  export type ItemCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * The data used to create many Items.
     */
    data: ItemCreateManyInput | ItemCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Item update
   */
  export type ItemUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * The data needed to update a Item.
     */
    data: XOR<ItemUpdateInput, ItemUncheckedUpdateInput>
    /**
     * Choose, which Item to update.
     */
    where: ItemWhereUniqueInput
  }

  /**
   * Item updateMany
   */
  export type ItemUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Items.
     */
    data: XOR<ItemUpdateManyMutationInput, ItemUncheckedUpdateManyInput>
    /**
     * Filter which Items to update
     */
    where?: ItemWhereInput
    /**
     * Limit how many Items to update.
     */
    limit?: number
  }

  /**
   * Item updateManyAndReturn
   */
  export type ItemUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * The data used to update Items.
     */
    data: XOR<ItemUpdateManyMutationInput, ItemUncheckedUpdateManyInput>
    /**
     * Filter which Items to update
     */
    where?: ItemWhereInput
    /**
     * Limit how many Items to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Item upsert
   */
  export type ItemUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * The filter to search for the Item to update in case it exists.
     */
    where: ItemWhereUniqueInput
    /**
     * In case the Item found by the `where` argument doesn't exist, create a new Item with this data.
     */
    create: XOR<ItemCreateInput, ItemUncheckedCreateInput>
    /**
     * In case the Item was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ItemUpdateInput, ItemUncheckedUpdateInput>
  }

  /**
   * Item delete
   */
  export type ItemDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    /**
     * Filter which Item to delete.
     */
    where: ItemWhereUniqueInput
  }

  /**
   * Item deleteMany
   */
  export type ItemDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Items to delete
     */
    where?: ItemWhereInput
    /**
     * Limit how many Items to delete.
     */
    limit?: number
  }

  /**
   * Item.event
   */
  export type Item$eventArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    where?: EventWhereInput
  }

  /**
   * Item.collections
   */
  export type Item$collectionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    where?: CollectionOnItemWhereInput
    orderBy?: CollectionOnItemOrderByWithRelationInput | CollectionOnItemOrderByWithRelationInput[]
    cursor?: CollectionOnItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CollectionOnItemScalarFieldEnum | CollectionOnItemScalarFieldEnum[]
  }

  /**
   * Item.people
   */
  export type Item$peopleArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    where?: PersonOnItemWhereInput
    orderBy?: PersonOnItemOrderByWithRelationInput | PersonOnItemOrderByWithRelationInput[]
    cursor?: PersonOnItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PersonOnItemScalarFieldEnum | PersonOnItemScalarFieldEnum[]
  }

  /**
   * Item.files
   */
  export type Item$filesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    where?: MediaFileWhereInput
    orderBy?: MediaFileOrderByWithRelationInput | MediaFileOrderByWithRelationInput[]
    cursor?: MediaFileWhereUniqueInput
    take?: number
    skip?: number
    distinct?: MediaFileScalarFieldEnum | MediaFileScalarFieldEnum[]
  }

  /**
   * Item.tags
   */
  export type Item$tagsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    where?: TagOnItemWhereInput
    orderBy?: TagOnItemOrderByWithRelationInput | TagOnItemOrderByWithRelationInput[]
    cursor?: TagOnItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: TagOnItemScalarFieldEnum | TagOnItemScalarFieldEnum[]
  }

  /**
   * Item without action
   */
  export type ItemDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
  }


  /**
   * Model CollectionOnItem
   */

  export type AggregateCollectionOnItem = {
    _count: CollectionOnItemCountAggregateOutputType | null
    _avg: CollectionOnItemAvgAggregateOutputType | null
    _sum: CollectionOnItemSumAggregateOutputType | null
    _min: CollectionOnItemMinAggregateOutputType | null
    _max: CollectionOnItemMaxAggregateOutputType | null
  }

  export type CollectionOnItemAvgAggregateOutputType = {
    position: number | null
  }

  export type CollectionOnItemSumAggregateOutputType = {
    position: number | null
  }

  export type CollectionOnItemMinAggregateOutputType = {
    itemId: string | null
    collectionId: string | null
    position: number | null
  }

  export type CollectionOnItemMaxAggregateOutputType = {
    itemId: string | null
    collectionId: string | null
    position: number | null
  }

  export type CollectionOnItemCountAggregateOutputType = {
    itemId: number
    collectionId: number
    position: number
    _all: number
  }


  export type CollectionOnItemAvgAggregateInputType = {
    position?: true
  }

  export type CollectionOnItemSumAggregateInputType = {
    position?: true
  }

  export type CollectionOnItemMinAggregateInputType = {
    itemId?: true
    collectionId?: true
    position?: true
  }

  export type CollectionOnItemMaxAggregateInputType = {
    itemId?: true
    collectionId?: true
    position?: true
  }

  export type CollectionOnItemCountAggregateInputType = {
    itemId?: true
    collectionId?: true
    position?: true
    _all?: true
  }

  export type CollectionOnItemAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CollectionOnItem to aggregate.
     */
    where?: CollectionOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnItems to fetch.
     */
    orderBy?: CollectionOnItemOrderByWithRelationInput | CollectionOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: CollectionOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned CollectionOnItems
    **/
    _count?: true | CollectionOnItemCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: CollectionOnItemAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: CollectionOnItemSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: CollectionOnItemMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: CollectionOnItemMaxAggregateInputType
  }

  export type GetCollectionOnItemAggregateType<T extends CollectionOnItemAggregateArgs> = {
        [P in keyof T & keyof AggregateCollectionOnItem]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateCollectionOnItem[P]>
      : GetScalarType<T[P], AggregateCollectionOnItem[P]>
  }




  export type CollectionOnItemGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: CollectionOnItemWhereInput
    orderBy?: CollectionOnItemOrderByWithAggregationInput | CollectionOnItemOrderByWithAggregationInput[]
    by: CollectionOnItemScalarFieldEnum[] | CollectionOnItemScalarFieldEnum
    having?: CollectionOnItemScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: CollectionOnItemCountAggregateInputType | true
    _avg?: CollectionOnItemAvgAggregateInputType
    _sum?: CollectionOnItemSumAggregateInputType
    _min?: CollectionOnItemMinAggregateInputType
    _max?: CollectionOnItemMaxAggregateInputType
  }

  export type CollectionOnItemGroupByOutputType = {
    itemId: string
    collectionId: string
    position: number
    _count: CollectionOnItemCountAggregateOutputType | null
    _avg: CollectionOnItemAvgAggregateOutputType | null
    _sum: CollectionOnItemSumAggregateOutputType | null
    _min: CollectionOnItemMinAggregateOutputType | null
    _max: CollectionOnItemMaxAggregateOutputType | null
  }

  type GetCollectionOnItemGroupByPayload<T extends CollectionOnItemGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<CollectionOnItemGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof CollectionOnItemGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], CollectionOnItemGroupByOutputType[P]>
            : GetScalarType<T[P], CollectionOnItemGroupByOutputType[P]>
        }
      >
    >


  export type CollectionOnItemSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    collectionId?: boolean
    position?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collectionOnItem"]>

  export type CollectionOnItemSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    collectionId?: boolean
    position?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collectionOnItem"]>

  export type CollectionOnItemSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    collectionId?: boolean
    position?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["collectionOnItem"]>

  export type CollectionOnItemSelectScalar = {
    itemId?: boolean
    collectionId?: boolean
    position?: boolean
  }

  export type CollectionOnItemOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"itemId" | "collectionId" | "position", ExtArgs["result"]["collectionOnItem"]>
  export type CollectionOnItemInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
  }
  export type CollectionOnItemIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
  }
  export type CollectionOnItemIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    collection?: boolean | CollectionDefaultArgs<ExtArgs>
  }

  export type $CollectionOnItemPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "CollectionOnItem"
    objects: {
      item: Prisma.$ItemPayload<ExtArgs>
      collection: Prisma.$CollectionPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      itemId: string
      collectionId: string
      /**
       * Ordem do item dentro daquela coleção.
       */
      position: number
    }, ExtArgs["result"]["collectionOnItem"]>
    composites: {}
  }

  type CollectionOnItemGetPayload<S extends boolean | null | undefined | CollectionOnItemDefaultArgs> = $Result.GetResult<Prisma.$CollectionOnItemPayload, S>

  type CollectionOnItemCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<CollectionOnItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: CollectionOnItemCountAggregateInputType | true
    }

  export interface CollectionOnItemDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['CollectionOnItem'], meta: { name: 'CollectionOnItem' } }
    /**
     * Find zero or one CollectionOnItem that matches the filter.
     * @param {CollectionOnItemFindUniqueArgs} args - Arguments to find a CollectionOnItem
     * @example
     * // Get one CollectionOnItem
     * const collectionOnItem = await prisma.collectionOnItem.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends CollectionOnItemFindUniqueArgs>(args: SelectSubset<T, CollectionOnItemFindUniqueArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one CollectionOnItem that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {CollectionOnItemFindUniqueOrThrowArgs} args - Arguments to find a CollectionOnItem
     * @example
     * // Get one CollectionOnItem
     * const collectionOnItem = await prisma.collectionOnItem.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends CollectionOnItemFindUniqueOrThrowArgs>(args: SelectSubset<T, CollectionOnItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CollectionOnItem that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemFindFirstArgs} args - Arguments to find a CollectionOnItem
     * @example
     * // Get one CollectionOnItem
     * const collectionOnItem = await prisma.collectionOnItem.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends CollectionOnItemFindFirstArgs>(args?: SelectSubset<T, CollectionOnItemFindFirstArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first CollectionOnItem that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemFindFirstOrThrowArgs} args - Arguments to find a CollectionOnItem
     * @example
     * // Get one CollectionOnItem
     * const collectionOnItem = await prisma.collectionOnItem.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends CollectionOnItemFindFirstOrThrowArgs>(args?: SelectSubset<T, CollectionOnItemFindFirstOrThrowArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more CollectionOnItems that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all CollectionOnItems
     * const collectionOnItems = await prisma.collectionOnItem.findMany()
     * 
     * // Get first 10 CollectionOnItems
     * const collectionOnItems = await prisma.collectionOnItem.findMany({ take: 10 })
     * 
     * // Only select the `itemId`
     * const collectionOnItemWithItemIdOnly = await prisma.collectionOnItem.findMany({ select: { itemId: true } })
     * 
     */
    findMany<T extends CollectionOnItemFindManyArgs>(args?: SelectSubset<T, CollectionOnItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a CollectionOnItem.
     * @param {CollectionOnItemCreateArgs} args - Arguments to create a CollectionOnItem.
     * @example
     * // Create one CollectionOnItem
     * const CollectionOnItem = await prisma.collectionOnItem.create({
     *   data: {
     *     // ... data to create a CollectionOnItem
     *   }
     * })
     * 
     */
    create<T extends CollectionOnItemCreateArgs>(args: SelectSubset<T, CollectionOnItemCreateArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many CollectionOnItems.
     * @param {CollectionOnItemCreateManyArgs} args - Arguments to create many CollectionOnItems.
     * @example
     * // Create many CollectionOnItems
     * const collectionOnItem = await prisma.collectionOnItem.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends CollectionOnItemCreateManyArgs>(args?: SelectSubset<T, CollectionOnItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many CollectionOnItems and returns the data saved in the database.
     * @param {CollectionOnItemCreateManyAndReturnArgs} args - Arguments to create many CollectionOnItems.
     * @example
     * // Create many CollectionOnItems
     * const collectionOnItem = await prisma.collectionOnItem.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many CollectionOnItems and only return the `itemId`
     * const collectionOnItemWithItemIdOnly = await prisma.collectionOnItem.createManyAndReturn({
     *   select: { itemId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends CollectionOnItemCreateManyAndReturnArgs>(args?: SelectSubset<T, CollectionOnItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a CollectionOnItem.
     * @param {CollectionOnItemDeleteArgs} args - Arguments to delete one CollectionOnItem.
     * @example
     * // Delete one CollectionOnItem
     * const CollectionOnItem = await prisma.collectionOnItem.delete({
     *   where: {
     *     // ... filter to delete one CollectionOnItem
     *   }
     * })
     * 
     */
    delete<T extends CollectionOnItemDeleteArgs>(args: SelectSubset<T, CollectionOnItemDeleteArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one CollectionOnItem.
     * @param {CollectionOnItemUpdateArgs} args - Arguments to update one CollectionOnItem.
     * @example
     * // Update one CollectionOnItem
     * const collectionOnItem = await prisma.collectionOnItem.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends CollectionOnItemUpdateArgs>(args: SelectSubset<T, CollectionOnItemUpdateArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more CollectionOnItems.
     * @param {CollectionOnItemDeleteManyArgs} args - Arguments to filter CollectionOnItems to delete.
     * @example
     * // Delete a few CollectionOnItems
     * const { count } = await prisma.collectionOnItem.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends CollectionOnItemDeleteManyArgs>(args?: SelectSubset<T, CollectionOnItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CollectionOnItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many CollectionOnItems
     * const collectionOnItem = await prisma.collectionOnItem.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends CollectionOnItemUpdateManyArgs>(args: SelectSubset<T, CollectionOnItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more CollectionOnItems and returns the data updated in the database.
     * @param {CollectionOnItemUpdateManyAndReturnArgs} args - Arguments to update many CollectionOnItems.
     * @example
     * // Update many CollectionOnItems
     * const collectionOnItem = await prisma.collectionOnItem.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more CollectionOnItems and only return the `itemId`
     * const collectionOnItemWithItemIdOnly = await prisma.collectionOnItem.updateManyAndReturn({
     *   select: { itemId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends CollectionOnItemUpdateManyAndReturnArgs>(args: SelectSubset<T, CollectionOnItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one CollectionOnItem.
     * @param {CollectionOnItemUpsertArgs} args - Arguments to update or create a CollectionOnItem.
     * @example
     * // Update or create a CollectionOnItem
     * const collectionOnItem = await prisma.collectionOnItem.upsert({
     *   create: {
     *     // ... data to create a CollectionOnItem
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the CollectionOnItem we want to update
     *   }
     * })
     */
    upsert<T extends CollectionOnItemUpsertArgs>(args: SelectSubset<T, CollectionOnItemUpsertArgs<ExtArgs>>): Prisma__CollectionOnItemClient<$Result.GetResult<Prisma.$CollectionOnItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of CollectionOnItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemCountArgs} args - Arguments to filter CollectionOnItems to count.
     * @example
     * // Count the number of CollectionOnItems
     * const count = await prisma.collectionOnItem.count({
     *   where: {
     *     // ... the filter for the CollectionOnItems we want to count
     *   }
     * })
    **/
    count<T extends CollectionOnItemCountArgs>(
      args?: Subset<T, CollectionOnItemCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], CollectionOnItemCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a CollectionOnItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends CollectionOnItemAggregateArgs>(args: Subset<T, CollectionOnItemAggregateArgs>): Prisma.PrismaPromise<GetCollectionOnItemAggregateType<T>>

    /**
     * Group by CollectionOnItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {CollectionOnItemGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends CollectionOnItemGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: CollectionOnItemGroupByArgs['orderBy'] }
        : { orderBy?: CollectionOnItemGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, CollectionOnItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetCollectionOnItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the CollectionOnItem model
   */
  readonly fields: CollectionOnItemFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for CollectionOnItem.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__CollectionOnItemClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    item<T extends ItemDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ItemDefaultArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    collection<T extends CollectionDefaultArgs<ExtArgs> = {}>(args?: Subset<T, CollectionDefaultArgs<ExtArgs>>): Prisma__CollectionClient<$Result.GetResult<Prisma.$CollectionPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the CollectionOnItem model
   */
  interface CollectionOnItemFieldRefs {
    readonly itemId: FieldRef<"CollectionOnItem", 'String'>
    readonly collectionId: FieldRef<"CollectionOnItem", 'String'>
    readonly position: FieldRef<"CollectionOnItem", 'Int'>
  }
    

  // Custom InputTypes
  /**
   * CollectionOnItem findUnique
   */
  export type CollectionOnItemFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnItem to fetch.
     */
    where: CollectionOnItemWhereUniqueInput
  }

  /**
   * CollectionOnItem findUniqueOrThrow
   */
  export type CollectionOnItemFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnItem to fetch.
     */
    where: CollectionOnItemWhereUniqueInput
  }

  /**
   * CollectionOnItem findFirst
   */
  export type CollectionOnItemFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnItem to fetch.
     */
    where?: CollectionOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnItems to fetch.
     */
    orderBy?: CollectionOnItemOrderByWithRelationInput | CollectionOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CollectionOnItems.
     */
    cursor?: CollectionOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CollectionOnItems.
     */
    distinct?: CollectionOnItemScalarFieldEnum | CollectionOnItemScalarFieldEnum[]
  }

  /**
   * CollectionOnItem findFirstOrThrow
   */
  export type CollectionOnItemFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnItem to fetch.
     */
    where?: CollectionOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnItems to fetch.
     */
    orderBy?: CollectionOnItemOrderByWithRelationInput | CollectionOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for CollectionOnItems.
     */
    cursor?: CollectionOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CollectionOnItems.
     */
    distinct?: CollectionOnItemScalarFieldEnum | CollectionOnItemScalarFieldEnum[]
  }

  /**
   * CollectionOnItem findMany
   */
  export type CollectionOnItemFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * Filter, which CollectionOnItems to fetch.
     */
    where?: CollectionOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of CollectionOnItems to fetch.
     */
    orderBy?: CollectionOnItemOrderByWithRelationInput | CollectionOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing CollectionOnItems.
     */
    cursor?: CollectionOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` CollectionOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` CollectionOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of CollectionOnItems.
     */
    distinct?: CollectionOnItemScalarFieldEnum | CollectionOnItemScalarFieldEnum[]
  }

  /**
   * CollectionOnItem create
   */
  export type CollectionOnItemCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * The data needed to create a CollectionOnItem.
     */
    data: XOR<CollectionOnItemCreateInput, CollectionOnItemUncheckedCreateInput>
  }

  /**
   * CollectionOnItem createMany
   */
  export type CollectionOnItemCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many CollectionOnItems.
     */
    data: CollectionOnItemCreateManyInput | CollectionOnItemCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * CollectionOnItem createManyAndReturn
   */
  export type CollectionOnItemCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * The data used to create many CollectionOnItems.
     */
    data: CollectionOnItemCreateManyInput | CollectionOnItemCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * CollectionOnItem update
   */
  export type CollectionOnItemUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * The data needed to update a CollectionOnItem.
     */
    data: XOR<CollectionOnItemUpdateInput, CollectionOnItemUncheckedUpdateInput>
    /**
     * Choose, which CollectionOnItem to update.
     */
    where: CollectionOnItemWhereUniqueInput
  }

  /**
   * CollectionOnItem updateMany
   */
  export type CollectionOnItemUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update CollectionOnItems.
     */
    data: XOR<CollectionOnItemUpdateManyMutationInput, CollectionOnItemUncheckedUpdateManyInput>
    /**
     * Filter which CollectionOnItems to update
     */
    where?: CollectionOnItemWhereInput
    /**
     * Limit how many CollectionOnItems to update.
     */
    limit?: number
  }

  /**
   * CollectionOnItem updateManyAndReturn
   */
  export type CollectionOnItemUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * The data used to update CollectionOnItems.
     */
    data: XOR<CollectionOnItemUpdateManyMutationInput, CollectionOnItemUncheckedUpdateManyInput>
    /**
     * Filter which CollectionOnItems to update
     */
    where?: CollectionOnItemWhereInput
    /**
     * Limit how many CollectionOnItems to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * CollectionOnItem upsert
   */
  export type CollectionOnItemUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * The filter to search for the CollectionOnItem to update in case it exists.
     */
    where: CollectionOnItemWhereUniqueInput
    /**
     * In case the CollectionOnItem found by the `where` argument doesn't exist, create a new CollectionOnItem with this data.
     */
    create: XOR<CollectionOnItemCreateInput, CollectionOnItemUncheckedCreateInput>
    /**
     * In case the CollectionOnItem was found with the provided `where` argument, update it with this data.
     */
    update: XOR<CollectionOnItemUpdateInput, CollectionOnItemUncheckedUpdateInput>
  }

  /**
   * CollectionOnItem delete
   */
  export type CollectionOnItemDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
    /**
     * Filter which CollectionOnItem to delete.
     */
    where: CollectionOnItemWhereUniqueInput
  }

  /**
   * CollectionOnItem deleteMany
   */
  export type CollectionOnItemDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which CollectionOnItems to delete
     */
    where?: CollectionOnItemWhereInput
    /**
     * Limit how many CollectionOnItems to delete.
     */
    limit?: number
  }

  /**
   * CollectionOnItem without action
   */
  export type CollectionOnItemDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnItem
     */
    select?: CollectionOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnItem
     */
    omit?: CollectionOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnItemInclude<ExtArgs> | null
  }


  /**
   * Model Person
   */

  export type AggregatePerson = {
    _count: PersonCountAggregateOutputType | null
    _min: PersonMinAggregateOutputType | null
    _max: PersonMaxAggregateOutputType | null
  }

  export type PersonMinAggregateOutputType = {
    id: string | null
    slug: string | null
    name: string | null
    biography: string | null
    coverUrl: string | null
    role: string | null
    birthDate: Date | null
    deathDate: Date | null
    status: $Enums.PublishStatus | null
    featured: boolean | null
    showCollections: boolean | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PersonMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    name: string | null
    biography: string | null
    coverUrl: string | null
    role: string | null
    birthDate: Date | null
    deathDate: Date | null
    status: $Enums.PublishStatus | null
    featured: boolean | null
    showCollections: boolean | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type PersonCountAggregateOutputType = {
    id: number
    slug: number
    name: number
    biography: number
    coverUrl: number
    role: number
    birthDate: number
    deathDate: number
    status: number
    featured: number
    showCollections: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type PersonMinAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    biography?: true
    coverUrl?: true
    role?: true
    birthDate?: true
    deathDate?: true
    status?: true
    featured?: true
    showCollections?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PersonMaxAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    biography?: true
    coverUrl?: true
    role?: true
    birthDate?: true
    deathDate?: true
    status?: true
    featured?: true
    showCollections?: true
    createdAt?: true
    updatedAt?: true
  }

  export type PersonCountAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    biography?: true
    coverUrl?: true
    role?: true
    birthDate?: true
    deathDate?: true
    status?: true
    featured?: true
    showCollections?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type PersonAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Person to aggregate.
     */
    where?: PersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of People to fetch.
     */
    orderBy?: PersonOrderByWithRelationInput | PersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` People from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` People.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned People
    **/
    _count?: true | PersonCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PersonMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PersonMaxAggregateInputType
  }

  export type GetPersonAggregateType<T extends PersonAggregateArgs> = {
        [P in keyof T & keyof AggregatePerson]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePerson[P]>
      : GetScalarType<T[P], AggregatePerson[P]>
  }




  export type PersonGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PersonWhereInput
    orderBy?: PersonOrderByWithAggregationInput | PersonOrderByWithAggregationInput[]
    by: PersonScalarFieldEnum[] | PersonScalarFieldEnum
    having?: PersonScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PersonCountAggregateInputType | true
    _min?: PersonMinAggregateInputType
    _max?: PersonMaxAggregateInputType
  }

  export type PersonGroupByOutputType = {
    id: string
    slug: string
    name: string
    biography: string | null
    coverUrl: string | null
    role: string | null
    birthDate: Date | null
    deathDate: Date | null
    status: $Enums.PublishStatus
    featured: boolean
    showCollections: boolean
    createdAt: Date
    updatedAt: Date
    _count: PersonCountAggregateOutputType | null
    _min: PersonMinAggregateOutputType | null
    _max: PersonMaxAggregateOutputType | null
  }

  type GetPersonGroupByPayload<T extends PersonGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PersonGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PersonGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PersonGroupByOutputType[P]>
            : GetScalarType<T[P], PersonGroupByOutputType[P]>
        }
      >
    >


  export type PersonSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    biography?: boolean
    coverUrl?: boolean
    role?: boolean
    birthDate?: boolean
    deathDate?: boolean
    status?: boolean
    featured?: boolean
    showCollections?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    items?: boolean | Person$itemsArgs<ExtArgs>
    albumImages?: boolean | Person$albumImagesArgs<ExtArgs>
    collections?: boolean | Person$collectionsArgs<ExtArgs>
    _count?: boolean | PersonCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["person"]>

  export type PersonSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    biography?: boolean
    coverUrl?: boolean
    role?: boolean
    birthDate?: boolean
    deathDate?: boolean
    status?: boolean
    featured?: boolean
    showCollections?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["person"]>

  export type PersonSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    biography?: boolean
    coverUrl?: boolean
    role?: boolean
    birthDate?: boolean
    deathDate?: boolean
    status?: boolean
    featured?: boolean
    showCollections?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["person"]>

  export type PersonSelectScalar = {
    id?: boolean
    slug?: boolean
    name?: boolean
    biography?: boolean
    coverUrl?: boolean
    role?: boolean
    birthDate?: boolean
    deathDate?: boolean
    status?: boolean
    featured?: boolean
    showCollections?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type PersonOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "name" | "biography" | "coverUrl" | "role" | "birthDate" | "deathDate" | "status" | "featured" | "showCollections" | "createdAt" | "updatedAt", ExtArgs["result"]["person"]>
  export type PersonInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | Person$itemsArgs<ExtArgs>
    albumImages?: boolean | Person$albumImagesArgs<ExtArgs>
    collections?: boolean | Person$collectionsArgs<ExtArgs>
    _count?: boolean | PersonCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type PersonIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type PersonIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $PersonPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Person"
    objects: {
      items: Prisma.$PersonOnItemPayload<ExtArgs>[]
      albumImages: Prisma.$PersonAlbumImagePayload<ExtArgs>[]
      collections: Prisma.$CollectionOnPersonPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      name: string
      biography: string | null
      coverUrl: string | null
      role: string | null
      birthDate: Date | null
      deathDate: Date | null
      status: $Enums.PublishStatus
      featured: boolean
      showCollections: boolean
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["person"]>
    composites: {}
  }

  type PersonGetPayload<S extends boolean | null | undefined | PersonDefaultArgs> = $Result.GetResult<Prisma.$PersonPayload, S>

  type PersonCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PersonFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PersonCountAggregateInputType | true
    }

  export interface PersonDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Person'], meta: { name: 'Person' } }
    /**
     * Find zero or one Person that matches the filter.
     * @param {PersonFindUniqueArgs} args - Arguments to find a Person
     * @example
     * // Get one Person
     * const person = await prisma.person.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PersonFindUniqueArgs>(args: SelectSubset<T, PersonFindUniqueArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Person that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PersonFindUniqueOrThrowArgs} args - Arguments to find a Person
     * @example
     * // Get one Person
     * const person = await prisma.person.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PersonFindUniqueOrThrowArgs>(args: SelectSubset<T, PersonFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Person that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonFindFirstArgs} args - Arguments to find a Person
     * @example
     * // Get one Person
     * const person = await prisma.person.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PersonFindFirstArgs>(args?: SelectSubset<T, PersonFindFirstArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Person that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonFindFirstOrThrowArgs} args - Arguments to find a Person
     * @example
     * // Get one Person
     * const person = await prisma.person.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PersonFindFirstOrThrowArgs>(args?: SelectSubset<T, PersonFindFirstOrThrowArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more People that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all People
     * const people = await prisma.person.findMany()
     * 
     * // Get first 10 People
     * const people = await prisma.person.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const personWithIdOnly = await prisma.person.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PersonFindManyArgs>(args?: SelectSubset<T, PersonFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Person.
     * @param {PersonCreateArgs} args - Arguments to create a Person.
     * @example
     * // Create one Person
     * const Person = await prisma.person.create({
     *   data: {
     *     // ... data to create a Person
     *   }
     * })
     * 
     */
    create<T extends PersonCreateArgs>(args: SelectSubset<T, PersonCreateArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many People.
     * @param {PersonCreateManyArgs} args - Arguments to create many People.
     * @example
     * // Create many People
     * const person = await prisma.person.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PersonCreateManyArgs>(args?: SelectSubset<T, PersonCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many People and returns the data saved in the database.
     * @param {PersonCreateManyAndReturnArgs} args - Arguments to create many People.
     * @example
     * // Create many People
     * const person = await prisma.person.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many People and only return the `id`
     * const personWithIdOnly = await prisma.person.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PersonCreateManyAndReturnArgs>(args?: SelectSubset<T, PersonCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Person.
     * @param {PersonDeleteArgs} args - Arguments to delete one Person.
     * @example
     * // Delete one Person
     * const Person = await prisma.person.delete({
     *   where: {
     *     // ... filter to delete one Person
     *   }
     * })
     * 
     */
    delete<T extends PersonDeleteArgs>(args: SelectSubset<T, PersonDeleteArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Person.
     * @param {PersonUpdateArgs} args - Arguments to update one Person.
     * @example
     * // Update one Person
     * const person = await prisma.person.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PersonUpdateArgs>(args: SelectSubset<T, PersonUpdateArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more People.
     * @param {PersonDeleteManyArgs} args - Arguments to filter People to delete.
     * @example
     * // Delete a few People
     * const { count } = await prisma.person.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PersonDeleteManyArgs>(args?: SelectSubset<T, PersonDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more People.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many People
     * const person = await prisma.person.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PersonUpdateManyArgs>(args: SelectSubset<T, PersonUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more People and returns the data updated in the database.
     * @param {PersonUpdateManyAndReturnArgs} args - Arguments to update many People.
     * @example
     * // Update many People
     * const person = await prisma.person.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more People and only return the `id`
     * const personWithIdOnly = await prisma.person.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PersonUpdateManyAndReturnArgs>(args: SelectSubset<T, PersonUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Person.
     * @param {PersonUpsertArgs} args - Arguments to update or create a Person.
     * @example
     * // Update or create a Person
     * const person = await prisma.person.upsert({
     *   create: {
     *     // ... data to create a Person
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Person we want to update
     *   }
     * })
     */
    upsert<T extends PersonUpsertArgs>(args: SelectSubset<T, PersonUpsertArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of People.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonCountArgs} args - Arguments to filter People to count.
     * @example
     * // Count the number of People
     * const count = await prisma.person.count({
     *   where: {
     *     // ... the filter for the People we want to count
     *   }
     * })
    **/
    count<T extends PersonCountArgs>(
      args?: Subset<T, PersonCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PersonCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Person.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PersonAggregateArgs>(args: Subset<T, PersonAggregateArgs>): Prisma.PrismaPromise<GetPersonAggregateType<T>>

    /**
     * Group by Person.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PersonGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PersonGroupByArgs['orderBy'] }
        : { orderBy?: PersonGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PersonGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPersonGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Person model
   */
  readonly fields: PersonFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Person.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PersonClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    items<T extends Person$itemsArgs<ExtArgs> = {}>(args?: Subset<T, Person$itemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    albumImages<T extends Person$albumImagesArgs<ExtArgs> = {}>(args?: Subset<T, Person$albumImagesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    collections<T extends Person$collectionsArgs<ExtArgs> = {}>(args?: Subset<T, Person$collectionsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$CollectionOnPersonPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Person model
   */
  interface PersonFieldRefs {
    readonly id: FieldRef<"Person", 'String'>
    readonly slug: FieldRef<"Person", 'String'>
    readonly name: FieldRef<"Person", 'String'>
    readonly biography: FieldRef<"Person", 'String'>
    readonly coverUrl: FieldRef<"Person", 'String'>
    readonly role: FieldRef<"Person", 'String'>
    readonly birthDate: FieldRef<"Person", 'DateTime'>
    readonly deathDate: FieldRef<"Person", 'DateTime'>
    readonly status: FieldRef<"Person", 'PublishStatus'>
    readonly featured: FieldRef<"Person", 'Boolean'>
    readonly showCollections: FieldRef<"Person", 'Boolean'>
    readonly createdAt: FieldRef<"Person", 'DateTime'>
    readonly updatedAt: FieldRef<"Person", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Person findUnique
   */
  export type PersonFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * Filter, which Person to fetch.
     */
    where: PersonWhereUniqueInput
  }

  /**
   * Person findUniqueOrThrow
   */
  export type PersonFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * Filter, which Person to fetch.
     */
    where: PersonWhereUniqueInput
  }

  /**
   * Person findFirst
   */
  export type PersonFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * Filter, which Person to fetch.
     */
    where?: PersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of People to fetch.
     */
    orderBy?: PersonOrderByWithRelationInput | PersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for People.
     */
    cursor?: PersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` People from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` People.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of People.
     */
    distinct?: PersonScalarFieldEnum | PersonScalarFieldEnum[]
  }

  /**
   * Person findFirstOrThrow
   */
  export type PersonFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * Filter, which Person to fetch.
     */
    where?: PersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of People to fetch.
     */
    orderBy?: PersonOrderByWithRelationInput | PersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for People.
     */
    cursor?: PersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` People from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` People.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of People.
     */
    distinct?: PersonScalarFieldEnum | PersonScalarFieldEnum[]
  }

  /**
   * Person findMany
   */
  export type PersonFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * Filter, which People to fetch.
     */
    where?: PersonWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of People to fetch.
     */
    orderBy?: PersonOrderByWithRelationInput | PersonOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing People.
     */
    cursor?: PersonWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` People from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` People.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of People.
     */
    distinct?: PersonScalarFieldEnum | PersonScalarFieldEnum[]
  }

  /**
   * Person create
   */
  export type PersonCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * The data needed to create a Person.
     */
    data: XOR<PersonCreateInput, PersonUncheckedCreateInput>
  }

  /**
   * Person createMany
   */
  export type PersonCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many People.
     */
    data: PersonCreateManyInput | PersonCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Person createManyAndReturn
   */
  export type PersonCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * The data used to create many People.
     */
    data: PersonCreateManyInput | PersonCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Person update
   */
  export type PersonUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * The data needed to update a Person.
     */
    data: XOR<PersonUpdateInput, PersonUncheckedUpdateInput>
    /**
     * Choose, which Person to update.
     */
    where: PersonWhereUniqueInput
  }

  /**
   * Person updateMany
   */
  export type PersonUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update People.
     */
    data: XOR<PersonUpdateManyMutationInput, PersonUncheckedUpdateManyInput>
    /**
     * Filter which People to update
     */
    where?: PersonWhereInput
    /**
     * Limit how many People to update.
     */
    limit?: number
  }

  /**
   * Person updateManyAndReturn
   */
  export type PersonUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * The data used to update People.
     */
    data: XOR<PersonUpdateManyMutationInput, PersonUncheckedUpdateManyInput>
    /**
     * Filter which People to update
     */
    where?: PersonWhereInput
    /**
     * Limit how many People to update.
     */
    limit?: number
  }

  /**
   * Person upsert
   */
  export type PersonUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * The filter to search for the Person to update in case it exists.
     */
    where: PersonWhereUniqueInput
    /**
     * In case the Person found by the `where` argument doesn't exist, create a new Person with this data.
     */
    create: XOR<PersonCreateInput, PersonUncheckedCreateInput>
    /**
     * In case the Person was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PersonUpdateInput, PersonUncheckedUpdateInput>
  }

  /**
   * Person delete
   */
  export type PersonDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
    /**
     * Filter which Person to delete.
     */
    where: PersonWhereUniqueInput
  }

  /**
   * Person deleteMany
   */
  export type PersonDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which People to delete
     */
    where?: PersonWhereInput
    /**
     * Limit how many People to delete.
     */
    limit?: number
  }

  /**
   * Person.items
   */
  export type Person$itemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    where?: PersonOnItemWhereInput
    orderBy?: PersonOnItemOrderByWithRelationInput | PersonOnItemOrderByWithRelationInput[]
    cursor?: PersonOnItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PersonOnItemScalarFieldEnum | PersonOnItemScalarFieldEnum[]
  }

  /**
   * Person.albumImages
   */
  export type Person$albumImagesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    where?: PersonAlbumImageWhereInput
    orderBy?: PersonAlbumImageOrderByWithRelationInput | PersonAlbumImageOrderByWithRelationInput[]
    cursor?: PersonAlbumImageWhereUniqueInput
    take?: number
    skip?: number
    distinct?: PersonAlbumImageScalarFieldEnum | PersonAlbumImageScalarFieldEnum[]
  }

  /**
   * Person.collections
   */
  export type Person$collectionsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the CollectionOnPerson
     */
    select?: CollectionOnPersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the CollectionOnPerson
     */
    omit?: CollectionOnPersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: CollectionOnPersonInclude<ExtArgs> | null
    where?: CollectionOnPersonWhereInput
    orderBy?: CollectionOnPersonOrderByWithRelationInput | CollectionOnPersonOrderByWithRelationInput[]
    cursor?: CollectionOnPersonWhereUniqueInput
    take?: number
    skip?: number
    distinct?: CollectionOnPersonScalarFieldEnum | CollectionOnPersonScalarFieldEnum[]
  }

  /**
   * Person without action
   */
  export type PersonDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Person
     */
    select?: PersonSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Person
     */
    omit?: PersonOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonInclude<ExtArgs> | null
  }


  /**
   * Model PersonAlbumImage
   */

  export type AggregatePersonAlbumImage = {
    _count: PersonAlbumImageCountAggregateOutputType | null
    _avg: PersonAlbumImageAvgAggregateOutputType | null
    _sum: PersonAlbumImageSumAggregateOutputType | null
    _min: PersonAlbumImageMinAggregateOutputType | null
    _max: PersonAlbumImageMaxAggregateOutputType | null
  }

  export type PersonAlbumImageAvgAggregateOutputType = {
    sizeBytes: number | null
    position: number | null
  }

  export type PersonAlbumImageSumAggregateOutputType = {
    sizeBytes: number | null
    position: number | null
  }

  export type PersonAlbumImageMinAggregateOutputType = {
    id: string | null
    personId: string | null
    url: string | null
    fileName: string | null
    originalName: string | null
    mimeType: string | null
    sizeBytes: number | null
    checksum: string | null
    caption: string | null
    position: number | null
    createdAt: Date | null
  }

  export type PersonAlbumImageMaxAggregateOutputType = {
    id: string | null
    personId: string | null
    url: string | null
    fileName: string | null
    originalName: string | null
    mimeType: string | null
    sizeBytes: number | null
    checksum: string | null
    caption: string | null
    position: number | null
    createdAt: Date | null
  }

  export type PersonAlbumImageCountAggregateOutputType = {
    id: number
    personId: number
    url: number
    fileName: number
    originalName: number
    mimeType: number
    sizeBytes: number
    checksum: number
    caption: number
    position: number
    createdAt: number
    _all: number
  }


  export type PersonAlbumImageAvgAggregateInputType = {
    sizeBytes?: true
    position?: true
  }

  export type PersonAlbumImageSumAggregateInputType = {
    sizeBytes?: true
    position?: true
  }

  export type PersonAlbumImageMinAggregateInputType = {
    id?: true
    personId?: true
    url?: true
    fileName?: true
    originalName?: true
    mimeType?: true
    sizeBytes?: true
    checksum?: true
    caption?: true
    position?: true
    createdAt?: true
  }

  export type PersonAlbumImageMaxAggregateInputType = {
    id?: true
    personId?: true
    url?: true
    fileName?: true
    originalName?: true
    mimeType?: true
    sizeBytes?: true
    checksum?: true
    caption?: true
    position?: true
    createdAt?: true
  }

  export type PersonAlbumImageCountAggregateInputType = {
    id?: true
    personId?: true
    url?: true
    fileName?: true
    originalName?: true
    mimeType?: true
    sizeBytes?: true
    checksum?: true
    caption?: true
    position?: true
    createdAt?: true
    _all?: true
  }

  export type PersonAlbumImageAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PersonAlbumImage to aggregate.
     */
    where?: PersonAlbumImageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonAlbumImages to fetch.
     */
    orderBy?: PersonAlbumImageOrderByWithRelationInput | PersonAlbumImageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PersonAlbumImageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonAlbumImages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonAlbumImages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PersonAlbumImages
    **/
    _count?: true | PersonAlbumImageCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: PersonAlbumImageAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: PersonAlbumImageSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PersonAlbumImageMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PersonAlbumImageMaxAggregateInputType
  }

  export type GetPersonAlbumImageAggregateType<T extends PersonAlbumImageAggregateArgs> = {
        [P in keyof T & keyof AggregatePersonAlbumImage]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePersonAlbumImage[P]>
      : GetScalarType<T[P], AggregatePersonAlbumImage[P]>
  }




  export type PersonAlbumImageGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PersonAlbumImageWhereInput
    orderBy?: PersonAlbumImageOrderByWithAggregationInput | PersonAlbumImageOrderByWithAggregationInput[]
    by: PersonAlbumImageScalarFieldEnum[] | PersonAlbumImageScalarFieldEnum
    having?: PersonAlbumImageScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PersonAlbumImageCountAggregateInputType | true
    _avg?: PersonAlbumImageAvgAggregateInputType
    _sum?: PersonAlbumImageSumAggregateInputType
    _min?: PersonAlbumImageMinAggregateInputType
    _max?: PersonAlbumImageMaxAggregateInputType
  }

  export type PersonAlbumImageGroupByOutputType = {
    id: string
    personId: string
    url: string
    fileName: string | null
    originalName: string | null
    mimeType: string | null
    sizeBytes: number | null
    checksum: string | null
    caption: string | null
    position: number
    createdAt: Date
    _count: PersonAlbumImageCountAggregateOutputType | null
    _avg: PersonAlbumImageAvgAggregateOutputType | null
    _sum: PersonAlbumImageSumAggregateOutputType | null
    _min: PersonAlbumImageMinAggregateOutputType | null
    _max: PersonAlbumImageMaxAggregateOutputType | null
  }

  type GetPersonAlbumImageGroupByPayload<T extends PersonAlbumImageGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PersonAlbumImageGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PersonAlbumImageGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PersonAlbumImageGroupByOutputType[P]>
            : GetScalarType<T[P], PersonAlbumImageGroupByOutputType[P]>
        }
      >
    >


  export type PersonAlbumImageSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    personId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    caption?: boolean
    position?: boolean
    createdAt?: boolean
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["personAlbumImage"]>

  export type PersonAlbumImageSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    personId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    caption?: boolean
    position?: boolean
    createdAt?: boolean
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["personAlbumImage"]>

  export type PersonAlbumImageSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    personId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    caption?: boolean
    position?: boolean
    createdAt?: boolean
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["personAlbumImage"]>

  export type PersonAlbumImageSelectScalar = {
    id?: boolean
    personId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    caption?: boolean
    position?: boolean
    createdAt?: boolean
  }

  export type PersonAlbumImageOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "personId" | "url" | "fileName" | "originalName" | "mimeType" | "sizeBytes" | "checksum" | "caption" | "position" | "createdAt", ExtArgs["result"]["personAlbumImage"]>
  export type PersonAlbumImageInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }
  export type PersonAlbumImageIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }
  export type PersonAlbumImageIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }

  export type $PersonAlbumImagePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PersonAlbumImage"
    objects: {
      person: Prisma.$PersonPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      personId: string
      url: string
      fileName: string | null
      originalName: string | null
      mimeType: string | null
      sizeBytes: number | null
      checksum: string | null
      caption: string | null
      position: number
      createdAt: Date
    }, ExtArgs["result"]["personAlbumImage"]>
    composites: {}
  }

  type PersonAlbumImageGetPayload<S extends boolean | null | undefined | PersonAlbumImageDefaultArgs> = $Result.GetResult<Prisma.$PersonAlbumImagePayload, S>

  type PersonAlbumImageCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PersonAlbumImageFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PersonAlbumImageCountAggregateInputType | true
    }

  export interface PersonAlbumImageDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PersonAlbumImage'], meta: { name: 'PersonAlbumImage' } }
    /**
     * Find zero or one PersonAlbumImage that matches the filter.
     * @param {PersonAlbumImageFindUniqueArgs} args - Arguments to find a PersonAlbumImage
     * @example
     * // Get one PersonAlbumImage
     * const personAlbumImage = await prisma.personAlbumImage.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PersonAlbumImageFindUniqueArgs>(args: SelectSubset<T, PersonAlbumImageFindUniqueArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PersonAlbumImage that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PersonAlbumImageFindUniqueOrThrowArgs} args - Arguments to find a PersonAlbumImage
     * @example
     * // Get one PersonAlbumImage
     * const personAlbumImage = await prisma.personAlbumImage.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PersonAlbumImageFindUniqueOrThrowArgs>(args: SelectSubset<T, PersonAlbumImageFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PersonAlbumImage that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageFindFirstArgs} args - Arguments to find a PersonAlbumImage
     * @example
     * // Get one PersonAlbumImage
     * const personAlbumImage = await prisma.personAlbumImage.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PersonAlbumImageFindFirstArgs>(args?: SelectSubset<T, PersonAlbumImageFindFirstArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PersonAlbumImage that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageFindFirstOrThrowArgs} args - Arguments to find a PersonAlbumImage
     * @example
     * // Get one PersonAlbumImage
     * const personAlbumImage = await prisma.personAlbumImage.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PersonAlbumImageFindFirstOrThrowArgs>(args?: SelectSubset<T, PersonAlbumImageFindFirstOrThrowArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PersonAlbumImages that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PersonAlbumImages
     * const personAlbumImages = await prisma.personAlbumImage.findMany()
     * 
     * // Get first 10 PersonAlbumImages
     * const personAlbumImages = await prisma.personAlbumImage.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const personAlbumImageWithIdOnly = await prisma.personAlbumImage.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends PersonAlbumImageFindManyArgs>(args?: SelectSubset<T, PersonAlbumImageFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PersonAlbumImage.
     * @param {PersonAlbumImageCreateArgs} args - Arguments to create a PersonAlbumImage.
     * @example
     * // Create one PersonAlbumImage
     * const PersonAlbumImage = await prisma.personAlbumImage.create({
     *   data: {
     *     // ... data to create a PersonAlbumImage
     *   }
     * })
     * 
     */
    create<T extends PersonAlbumImageCreateArgs>(args: SelectSubset<T, PersonAlbumImageCreateArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PersonAlbumImages.
     * @param {PersonAlbumImageCreateManyArgs} args - Arguments to create many PersonAlbumImages.
     * @example
     * // Create many PersonAlbumImages
     * const personAlbumImage = await prisma.personAlbumImage.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PersonAlbumImageCreateManyArgs>(args?: SelectSubset<T, PersonAlbumImageCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PersonAlbumImages and returns the data saved in the database.
     * @param {PersonAlbumImageCreateManyAndReturnArgs} args - Arguments to create many PersonAlbumImages.
     * @example
     * // Create many PersonAlbumImages
     * const personAlbumImage = await prisma.personAlbumImage.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PersonAlbumImages and only return the `id`
     * const personAlbumImageWithIdOnly = await prisma.personAlbumImage.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PersonAlbumImageCreateManyAndReturnArgs>(args?: SelectSubset<T, PersonAlbumImageCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PersonAlbumImage.
     * @param {PersonAlbumImageDeleteArgs} args - Arguments to delete one PersonAlbumImage.
     * @example
     * // Delete one PersonAlbumImage
     * const PersonAlbumImage = await prisma.personAlbumImage.delete({
     *   where: {
     *     // ... filter to delete one PersonAlbumImage
     *   }
     * })
     * 
     */
    delete<T extends PersonAlbumImageDeleteArgs>(args: SelectSubset<T, PersonAlbumImageDeleteArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PersonAlbumImage.
     * @param {PersonAlbumImageUpdateArgs} args - Arguments to update one PersonAlbumImage.
     * @example
     * // Update one PersonAlbumImage
     * const personAlbumImage = await prisma.personAlbumImage.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PersonAlbumImageUpdateArgs>(args: SelectSubset<T, PersonAlbumImageUpdateArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PersonAlbumImages.
     * @param {PersonAlbumImageDeleteManyArgs} args - Arguments to filter PersonAlbumImages to delete.
     * @example
     * // Delete a few PersonAlbumImages
     * const { count } = await prisma.personAlbumImage.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PersonAlbumImageDeleteManyArgs>(args?: SelectSubset<T, PersonAlbumImageDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PersonAlbumImages.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PersonAlbumImages
     * const personAlbumImage = await prisma.personAlbumImage.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PersonAlbumImageUpdateManyArgs>(args: SelectSubset<T, PersonAlbumImageUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PersonAlbumImages and returns the data updated in the database.
     * @param {PersonAlbumImageUpdateManyAndReturnArgs} args - Arguments to update many PersonAlbumImages.
     * @example
     * // Update many PersonAlbumImages
     * const personAlbumImage = await prisma.personAlbumImage.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PersonAlbumImages and only return the `id`
     * const personAlbumImageWithIdOnly = await prisma.personAlbumImage.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PersonAlbumImageUpdateManyAndReturnArgs>(args: SelectSubset<T, PersonAlbumImageUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PersonAlbumImage.
     * @param {PersonAlbumImageUpsertArgs} args - Arguments to update or create a PersonAlbumImage.
     * @example
     * // Update or create a PersonAlbumImage
     * const personAlbumImage = await prisma.personAlbumImage.upsert({
     *   create: {
     *     // ... data to create a PersonAlbumImage
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PersonAlbumImage we want to update
     *   }
     * })
     */
    upsert<T extends PersonAlbumImageUpsertArgs>(args: SelectSubset<T, PersonAlbumImageUpsertArgs<ExtArgs>>): Prisma__PersonAlbumImageClient<$Result.GetResult<Prisma.$PersonAlbumImagePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PersonAlbumImages.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageCountArgs} args - Arguments to filter PersonAlbumImages to count.
     * @example
     * // Count the number of PersonAlbumImages
     * const count = await prisma.personAlbumImage.count({
     *   where: {
     *     // ... the filter for the PersonAlbumImages we want to count
     *   }
     * })
    **/
    count<T extends PersonAlbumImageCountArgs>(
      args?: Subset<T, PersonAlbumImageCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PersonAlbumImageCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PersonAlbumImage.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PersonAlbumImageAggregateArgs>(args: Subset<T, PersonAlbumImageAggregateArgs>): Prisma.PrismaPromise<GetPersonAlbumImageAggregateType<T>>

    /**
     * Group by PersonAlbumImage.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonAlbumImageGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PersonAlbumImageGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PersonAlbumImageGroupByArgs['orderBy'] }
        : { orderBy?: PersonAlbumImageGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PersonAlbumImageGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPersonAlbumImageGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PersonAlbumImage model
   */
  readonly fields: PersonAlbumImageFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PersonAlbumImage.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PersonAlbumImageClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    person<T extends PersonDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PersonDefaultArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PersonAlbumImage model
   */
  interface PersonAlbumImageFieldRefs {
    readonly id: FieldRef<"PersonAlbumImage", 'String'>
    readonly personId: FieldRef<"PersonAlbumImage", 'String'>
    readonly url: FieldRef<"PersonAlbumImage", 'String'>
    readonly fileName: FieldRef<"PersonAlbumImage", 'String'>
    readonly originalName: FieldRef<"PersonAlbumImage", 'String'>
    readonly mimeType: FieldRef<"PersonAlbumImage", 'String'>
    readonly sizeBytes: FieldRef<"PersonAlbumImage", 'Int'>
    readonly checksum: FieldRef<"PersonAlbumImage", 'String'>
    readonly caption: FieldRef<"PersonAlbumImage", 'String'>
    readonly position: FieldRef<"PersonAlbumImage", 'Int'>
    readonly createdAt: FieldRef<"PersonAlbumImage", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * PersonAlbumImage findUnique
   */
  export type PersonAlbumImageFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * Filter, which PersonAlbumImage to fetch.
     */
    where: PersonAlbumImageWhereUniqueInput
  }

  /**
   * PersonAlbumImage findUniqueOrThrow
   */
  export type PersonAlbumImageFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * Filter, which PersonAlbumImage to fetch.
     */
    where: PersonAlbumImageWhereUniqueInput
  }

  /**
   * PersonAlbumImage findFirst
   */
  export type PersonAlbumImageFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * Filter, which PersonAlbumImage to fetch.
     */
    where?: PersonAlbumImageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonAlbumImages to fetch.
     */
    orderBy?: PersonAlbumImageOrderByWithRelationInput | PersonAlbumImageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PersonAlbumImages.
     */
    cursor?: PersonAlbumImageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonAlbumImages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonAlbumImages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PersonAlbumImages.
     */
    distinct?: PersonAlbumImageScalarFieldEnum | PersonAlbumImageScalarFieldEnum[]
  }

  /**
   * PersonAlbumImage findFirstOrThrow
   */
  export type PersonAlbumImageFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * Filter, which PersonAlbumImage to fetch.
     */
    where?: PersonAlbumImageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonAlbumImages to fetch.
     */
    orderBy?: PersonAlbumImageOrderByWithRelationInput | PersonAlbumImageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PersonAlbumImages.
     */
    cursor?: PersonAlbumImageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonAlbumImages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonAlbumImages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PersonAlbumImages.
     */
    distinct?: PersonAlbumImageScalarFieldEnum | PersonAlbumImageScalarFieldEnum[]
  }

  /**
   * PersonAlbumImage findMany
   */
  export type PersonAlbumImageFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * Filter, which PersonAlbumImages to fetch.
     */
    where?: PersonAlbumImageWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonAlbumImages to fetch.
     */
    orderBy?: PersonAlbumImageOrderByWithRelationInput | PersonAlbumImageOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PersonAlbumImages.
     */
    cursor?: PersonAlbumImageWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonAlbumImages from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonAlbumImages.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PersonAlbumImages.
     */
    distinct?: PersonAlbumImageScalarFieldEnum | PersonAlbumImageScalarFieldEnum[]
  }

  /**
   * PersonAlbumImage create
   */
  export type PersonAlbumImageCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * The data needed to create a PersonAlbumImage.
     */
    data: XOR<PersonAlbumImageCreateInput, PersonAlbumImageUncheckedCreateInput>
  }

  /**
   * PersonAlbumImage createMany
   */
  export type PersonAlbumImageCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PersonAlbumImages.
     */
    data: PersonAlbumImageCreateManyInput | PersonAlbumImageCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PersonAlbumImage createManyAndReturn
   */
  export type PersonAlbumImageCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * The data used to create many PersonAlbumImages.
     */
    data: PersonAlbumImageCreateManyInput | PersonAlbumImageCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PersonAlbumImage update
   */
  export type PersonAlbumImageUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * The data needed to update a PersonAlbumImage.
     */
    data: XOR<PersonAlbumImageUpdateInput, PersonAlbumImageUncheckedUpdateInput>
    /**
     * Choose, which PersonAlbumImage to update.
     */
    where: PersonAlbumImageWhereUniqueInput
  }

  /**
   * PersonAlbumImage updateMany
   */
  export type PersonAlbumImageUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PersonAlbumImages.
     */
    data: XOR<PersonAlbumImageUpdateManyMutationInput, PersonAlbumImageUncheckedUpdateManyInput>
    /**
     * Filter which PersonAlbumImages to update
     */
    where?: PersonAlbumImageWhereInput
    /**
     * Limit how many PersonAlbumImages to update.
     */
    limit?: number
  }

  /**
   * PersonAlbumImage updateManyAndReturn
   */
  export type PersonAlbumImageUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * The data used to update PersonAlbumImages.
     */
    data: XOR<PersonAlbumImageUpdateManyMutationInput, PersonAlbumImageUncheckedUpdateManyInput>
    /**
     * Filter which PersonAlbumImages to update
     */
    where?: PersonAlbumImageWhereInput
    /**
     * Limit how many PersonAlbumImages to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PersonAlbumImage upsert
   */
  export type PersonAlbumImageUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * The filter to search for the PersonAlbumImage to update in case it exists.
     */
    where: PersonAlbumImageWhereUniqueInput
    /**
     * In case the PersonAlbumImage found by the `where` argument doesn't exist, create a new PersonAlbumImage with this data.
     */
    create: XOR<PersonAlbumImageCreateInput, PersonAlbumImageUncheckedCreateInput>
    /**
     * In case the PersonAlbumImage was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PersonAlbumImageUpdateInput, PersonAlbumImageUncheckedUpdateInput>
  }

  /**
   * PersonAlbumImage delete
   */
  export type PersonAlbumImageDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
    /**
     * Filter which PersonAlbumImage to delete.
     */
    where: PersonAlbumImageWhereUniqueInput
  }

  /**
   * PersonAlbumImage deleteMany
   */
  export type PersonAlbumImageDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PersonAlbumImages to delete
     */
    where?: PersonAlbumImageWhereInput
    /**
     * Limit how many PersonAlbumImages to delete.
     */
    limit?: number
  }

  /**
   * PersonAlbumImage without action
   */
  export type PersonAlbumImageDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonAlbumImage
     */
    select?: PersonAlbumImageSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonAlbumImage
     */
    omit?: PersonAlbumImageOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonAlbumImageInclude<ExtArgs> | null
  }


  /**
   * Model PersonOnItem
   */

  export type AggregatePersonOnItem = {
    _count: PersonOnItemCountAggregateOutputType | null
    _min: PersonOnItemMinAggregateOutputType | null
    _max: PersonOnItemMaxAggregateOutputType | null
  }

  export type PersonOnItemMinAggregateOutputType = {
    itemId: string | null
    personId: string | null
  }

  export type PersonOnItemMaxAggregateOutputType = {
    itemId: string | null
    personId: string | null
  }

  export type PersonOnItemCountAggregateOutputType = {
    itemId: number
    personId: number
    _all: number
  }


  export type PersonOnItemMinAggregateInputType = {
    itemId?: true
    personId?: true
  }

  export type PersonOnItemMaxAggregateInputType = {
    itemId?: true
    personId?: true
  }

  export type PersonOnItemCountAggregateInputType = {
    itemId?: true
    personId?: true
    _all?: true
  }

  export type PersonOnItemAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PersonOnItem to aggregate.
     */
    where?: PersonOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonOnItems to fetch.
     */
    orderBy?: PersonOnItemOrderByWithRelationInput | PersonOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: PersonOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned PersonOnItems
    **/
    _count?: true | PersonOnItemCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: PersonOnItemMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: PersonOnItemMaxAggregateInputType
  }

  export type GetPersonOnItemAggregateType<T extends PersonOnItemAggregateArgs> = {
        [P in keyof T & keyof AggregatePersonOnItem]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregatePersonOnItem[P]>
      : GetScalarType<T[P], AggregatePersonOnItem[P]>
  }




  export type PersonOnItemGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: PersonOnItemWhereInput
    orderBy?: PersonOnItemOrderByWithAggregationInput | PersonOnItemOrderByWithAggregationInput[]
    by: PersonOnItemScalarFieldEnum[] | PersonOnItemScalarFieldEnum
    having?: PersonOnItemScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: PersonOnItemCountAggregateInputType | true
    _min?: PersonOnItemMinAggregateInputType
    _max?: PersonOnItemMaxAggregateInputType
  }

  export type PersonOnItemGroupByOutputType = {
    itemId: string
    personId: string
    _count: PersonOnItemCountAggregateOutputType | null
    _min: PersonOnItemMinAggregateOutputType | null
    _max: PersonOnItemMaxAggregateOutputType | null
  }

  type GetPersonOnItemGroupByPayload<T extends PersonOnItemGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<PersonOnItemGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof PersonOnItemGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], PersonOnItemGroupByOutputType[P]>
            : GetScalarType<T[P], PersonOnItemGroupByOutputType[P]>
        }
      >
    >


  export type PersonOnItemSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    personId?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["personOnItem"]>

  export type PersonOnItemSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    personId?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["personOnItem"]>

  export type PersonOnItemSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    personId?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["personOnItem"]>

  export type PersonOnItemSelectScalar = {
    itemId?: boolean
    personId?: boolean
  }

  export type PersonOnItemOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"itemId" | "personId", ExtArgs["result"]["personOnItem"]>
  export type PersonOnItemInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }
  export type PersonOnItemIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }
  export type PersonOnItemIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    person?: boolean | PersonDefaultArgs<ExtArgs>
  }

  export type $PersonOnItemPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "PersonOnItem"
    objects: {
      item: Prisma.$ItemPayload<ExtArgs>
      person: Prisma.$PersonPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      itemId: string
      personId: string
    }, ExtArgs["result"]["personOnItem"]>
    composites: {}
  }

  type PersonOnItemGetPayload<S extends boolean | null | undefined | PersonOnItemDefaultArgs> = $Result.GetResult<Prisma.$PersonOnItemPayload, S>

  type PersonOnItemCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<PersonOnItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: PersonOnItemCountAggregateInputType | true
    }

  export interface PersonOnItemDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['PersonOnItem'], meta: { name: 'PersonOnItem' } }
    /**
     * Find zero or one PersonOnItem that matches the filter.
     * @param {PersonOnItemFindUniqueArgs} args - Arguments to find a PersonOnItem
     * @example
     * // Get one PersonOnItem
     * const personOnItem = await prisma.personOnItem.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends PersonOnItemFindUniqueArgs>(args: SelectSubset<T, PersonOnItemFindUniqueArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one PersonOnItem that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {PersonOnItemFindUniqueOrThrowArgs} args - Arguments to find a PersonOnItem
     * @example
     * // Get one PersonOnItem
     * const personOnItem = await prisma.personOnItem.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends PersonOnItemFindUniqueOrThrowArgs>(args: SelectSubset<T, PersonOnItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PersonOnItem that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemFindFirstArgs} args - Arguments to find a PersonOnItem
     * @example
     * // Get one PersonOnItem
     * const personOnItem = await prisma.personOnItem.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends PersonOnItemFindFirstArgs>(args?: SelectSubset<T, PersonOnItemFindFirstArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first PersonOnItem that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemFindFirstOrThrowArgs} args - Arguments to find a PersonOnItem
     * @example
     * // Get one PersonOnItem
     * const personOnItem = await prisma.personOnItem.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends PersonOnItemFindFirstOrThrowArgs>(args?: SelectSubset<T, PersonOnItemFindFirstOrThrowArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more PersonOnItems that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all PersonOnItems
     * const personOnItems = await prisma.personOnItem.findMany()
     * 
     * // Get first 10 PersonOnItems
     * const personOnItems = await prisma.personOnItem.findMany({ take: 10 })
     * 
     * // Only select the `itemId`
     * const personOnItemWithItemIdOnly = await prisma.personOnItem.findMany({ select: { itemId: true } })
     * 
     */
    findMany<T extends PersonOnItemFindManyArgs>(args?: SelectSubset<T, PersonOnItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a PersonOnItem.
     * @param {PersonOnItemCreateArgs} args - Arguments to create a PersonOnItem.
     * @example
     * // Create one PersonOnItem
     * const PersonOnItem = await prisma.personOnItem.create({
     *   data: {
     *     // ... data to create a PersonOnItem
     *   }
     * })
     * 
     */
    create<T extends PersonOnItemCreateArgs>(args: SelectSubset<T, PersonOnItemCreateArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many PersonOnItems.
     * @param {PersonOnItemCreateManyArgs} args - Arguments to create many PersonOnItems.
     * @example
     * // Create many PersonOnItems
     * const personOnItem = await prisma.personOnItem.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends PersonOnItemCreateManyArgs>(args?: SelectSubset<T, PersonOnItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many PersonOnItems and returns the data saved in the database.
     * @param {PersonOnItemCreateManyAndReturnArgs} args - Arguments to create many PersonOnItems.
     * @example
     * // Create many PersonOnItems
     * const personOnItem = await prisma.personOnItem.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many PersonOnItems and only return the `itemId`
     * const personOnItemWithItemIdOnly = await prisma.personOnItem.createManyAndReturn({
     *   select: { itemId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends PersonOnItemCreateManyAndReturnArgs>(args?: SelectSubset<T, PersonOnItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a PersonOnItem.
     * @param {PersonOnItemDeleteArgs} args - Arguments to delete one PersonOnItem.
     * @example
     * // Delete one PersonOnItem
     * const PersonOnItem = await prisma.personOnItem.delete({
     *   where: {
     *     // ... filter to delete one PersonOnItem
     *   }
     * })
     * 
     */
    delete<T extends PersonOnItemDeleteArgs>(args: SelectSubset<T, PersonOnItemDeleteArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one PersonOnItem.
     * @param {PersonOnItemUpdateArgs} args - Arguments to update one PersonOnItem.
     * @example
     * // Update one PersonOnItem
     * const personOnItem = await prisma.personOnItem.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends PersonOnItemUpdateArgs>(args: SelectSubset<T, PersonOnItemUpdateArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more PersonOnItems.
     * @param {PersonOnItemDeleteManyArgs} args - Arguments to filter PersonOnItems to delete.
     * @example
     * // Delete a few PersonOnItems
     * const { count } = await prisma.personOnItem.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends PersonOnItemDeleteManyArgs>(args?: SelectSubset<T, PersonOnItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PersonOnItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many PersonOnItems
     * const personOnItem = await prisma.personOnItem.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends PersonOnItemUpdateManyArgs>(args: SelectSubset<T, PersonOnItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more PersonOnItems and returns the data updated in the database.
     * @param {PersonOnItemUpdateManyAndReturnArgs} args - Arguments to update many PersonOnItems.
     * @example
     * // Update many PersonOnItems
     * const personOnItem = await prisma.personOnItem.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more PersonOnItems and only return the `itemId`
     * const personOnItemWithItemIdOnly = await prisma.personOnItem.updateManyAndReturn({
     *   select: { itemId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends PersonOnItemUpdateManyAndReturnArgs>(args: SelectSubset<T, PersonOnItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one PersonOnItem.
     * @param {PersonOnItemUpsertArgs} args - Arguments to update or create a PersonOnItem.
     * @example
     * // Update or create a PersonOnItem
     * const personOnItem = await prisma.personOnItem.upsert({
     *   create: {
     *     // ... data to create a PersonOnItem
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the PersonOnItem we want to update
     *   }
     * })
     */
    upsert<T extends PersonOnItemUpsertArgs>(args: SelectSubset<T, PersonOnItemUpsertArgs<ExtArgs>>): Prisma__PersonOnItemClient<$Result.GetResult<Prisma.$PersonOnItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of PersonOnItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemCountArgs} args - Arguments to filter PersonOnItems to count.
     * @example
     * // Count the number of PersonOnItems
     * const count = await prisma.personOnItem.count({
     *   where: {
     *     // ... the filter for the PersonOnItems we want to count
     *   }
     * })
    **/
    count<T extends PersonOnItemCountArgs>(
      args?: Subset<T, PersonOnItemCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], PersonOnItemCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a PersonOnItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends PersonOnItemAggregateArgs>(args: Subset<T, PersonOnItemAggregateArgs>): Prisma.PrismaPromise<GetPersonOnItemAggregateType<T>>

    /**
     * Group by PersonOnItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {PersonOnItemGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends PersonOnItemGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: PersonOnItemGroupByArgs['orderBy'] }
        : { orderBy?: PersonOnItemGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, PersonOnItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetPersonOnItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the PersonOnItem model
   */
  readonly fields: PersonOnItemFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for PersonOnItem.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__PersonOnItemClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    item<T extends ItemDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ItemDefaultArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    person<T extends PersonDefaultArgs<ExtArgs> = {}>(args?: Subset<T, PersonDefaultArgs<ExtArgs>>): Prisma__PersonClient<$Result.GetResult<Prisma.$PersonPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the PersonOnItem model
   */
  interface PersonOnItemFieldRefs {
    readonly itemId: FieldRef<"PersonOnItem", 'String'>
    readonly personId: FieldRef<"PersonOnItem", 'String'>
  }
    

  // Custom InputTypes
  /**
   * PersonOnItem findUnique
   */
  export type PersonOnItemFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * Filter, which PersonOnItem to fetch.
     */
    where: PersonOnItemWhereUniqueInput
  }

  /**
   * PersonOnItem findUniqueOrThrow
   */
  export type PersonOnItemFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * Filter, which PersonOnItem to fetch.
     */
    where: PersonOnItemWhereUniqueInput
  }

  /**
   * PersonOnItem findFirst
   */
  export type PersonOnItemFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * Filter, which PersonOnItem to fetch.
     */
    where?: PersonOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonOnItems to fetch.
     */
    orderBy?: PersonOnItemOrderByWithRelationInput | PersonOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PersonOnItems.
     */
    cursor?: PersonOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PersonOnItems.
     */
    distinct?: PersonOnItemScalarFieldEnum | PersonOnItemScalarFieldEnum[]
  }

  /**
   * PersonOnItem findFirstOrThrow
   */
  export type PersonOnItemFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * Filter, which PersonOnItem to fetch.
     */
    where?: PersonOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonOnItems to fetch.
     */
    orderBy?: PersonOnItemOrderByWithRelationInput | PersonOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for PersonOnItems.
     */
    cursor?: PersonOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PersonOnItems.
     */
    distinct?: PersonOnItemScalarFieldEnum | PersonOnItemScalarFieldEnum[]
  }

  /**
   * PersonOnItem findMany
   */
  export type PersonOnItemFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * Filter, which PersonOnItems to fetch.
     */
    where?: PersonOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of PersonOnItems to fetch.
     */
    orderBy?: PersonOnItemOrderByWithRelationInput | PersonOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing PersonOnItems.
     */
    cursor?: PersonOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` PersonOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` PersonOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of PersonOnItems.
     */
    distinct?: PersonOnItemScalarFieldEnum | PersonOnItemScalarFieldEnum[]
  }

  /**
   * PersonOnItem create
   */
  export type PersonOnItemCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * The data needed to create a PersonOnItem.
     */
    data: XOR<PersonOnItemCreateInput, PersonOnItemUncheckedCreateInput>
  }

  /**
   * PersonOnItem createMany
   */
  export type PersonOnItemCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many PersonOnItems.
     */
    data: PersonOnItemCreateManyInput | PersonOnItemCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * PersonOnItem createManyAndReturn
   */
  export type PersonOnItemCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * The data used to create many PersonOnItems.
     */
    data: PersonOnItemCreateManyInput | PersonOnItemCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * PersonOnItem update
   */
  export type PersonOnItemUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * The data needed to update a PersonOnItem.
     */
    data: XOR<PersonOnItemUpdateInput, PersonOnItemUncheckedUpdateInput>
    /**
     * Choose, which PersonOnItem to update.
     */
    where: PersonOnItemWhereUniqueInput
  }

  /**
   * PersonOnItem updateMany
   */
  export type PersonOnItemUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update PersonOnItems.
     */
    data: XOR<PersonOnItemUpdateManyMutationInput, PersonOnItemUncheckedUpdateManyInput>
    /**
     * Filter which PersonOnItems to update
     */
    where?: PersonOnItemWhereInput
    /**
     * Limit how many PersonOnItems to update.
     */
    limit?: number
  }

  /**
   * PersonOnItem updateManyAndReturn
   */
  export type PersonOnItemUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * The data used to update PersonOnItems.
     */
    data: XOR<PersonOnItemUpdateManyMutationInput, PersonOnItemUncheckedUpdateManyInput>
    /**
     * Filter which PersonOnItems to update
     */
    where?: PersonOnItemWhereInput
    /**
     * Limit how many PersonOnItems to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * PersonOnItem upsert
   */
  export type PersonOnItemUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * The filter to search for the PersonOnItem to update in case it exists.
     */
    where: PersonOnItemWhereUniqueInput
    /**
     * In case the PersonOnItem found by the `where` argument doesn't exist, create a new PersonOnItem with this data.
     */
    create: XOR<PersonOnItemCreateInput, PersonOnItemUncheckedCreateInput>
    /**
     * In case the PersonOnItem was found with the provided `where` argument, update it with this data.
     */
    update: XOR<PersonOnItemUpdateInput, PersonOnItemUncheckedUpdateInput>
  }

  /**
   * PersonOnItem delete
   */
  export type PersonOnItemDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
    /**
     * Filter which PersonOnItem to delete.
     */
    where: PersonOnItemWhereUniqueInput
  }

  /**
   * PersonOnItem deleteMany
   */
  export type PersonOnItemDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which PersonOnItems to delete
     */
    where?: PersonOnItemWhereInput
    /**
     * Limit how many PersonOnItems to delete.
     */
    limit?: number
  }

  /**
   * PersonOnItem without action
   */
  export type PersonOnItemDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the PersonOnItem
     */
    select?: PersonOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the PersonOnItem
     */
    omit?: PersonOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: PersonOnItemInclude<ExtArgs> | null
  }


  /**
   * Model Event
   */

  export type AggregateEvent = {
    _count: EventCountAggregateOutputType | null
    _min: EventMinAggregateOutputType | null
    _max: EventMaxAggregateOutputType | null
  }

  export type EventMinAggregateOutputType = {
    id: string | null
    slug: string | null
    name: string | null
    createdAt: Date | null
  }

  export type EventMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    name: string | null
    createdAt: Date | null
  }

  export type EventCountAggregateOutputType = {
    id: number
    slug: number
    name: number
    createdAt: number
    _all: number
  }


  export type EventMinAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    createdAt?: true
  }

  export type EventMaxAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    createdAt?: true
  }

  export type EventCountAggregateInputType = {
    id?: true
    slug?: true
    name?: true
    createdAt?: true
    _all?: true
  }

  export type EventAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Event to aggregate.
     */
    where?: EventWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Events to fetch.
     */
    orderBy?: EventOrderByWithRelationInput | EventOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: EventWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Events from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Events.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Events
    **/
    _count?: true | EventCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: EventMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: EventMaxAggregateInputType
  }

  export type GetEventAggregateType<T extends EventAggregateArgs> = {
        [P in keyof T & keyof AggregateEvent]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateEvent[P]>
      : GetScalarType<T[P], AggregateEvent[P]>
  }




  export type EventGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: EventWhereInput
    orderBy?: EventOrderByWithAggregationInput | EventOrderByWithAggregationInput[]
    by: EventScalarFieldEnum[] | EventScalarFieldEnum
    having?: EventScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: EventCountAggregateInputType | true
    _min?: EventMinAggregateInputType
    _max?: EventMaxAggregateInputType
  }

  export type EventGroupByOutputType = {
    id: string
    slug: string
    name: string
    createdAt: Date
    _count: EventCountAggregateOutputType | null
    _min: EventMinAggregateOutputType | null
    _max: EventMaxAggregateOutputType | null
  }

  type GetEventGroupByPayload<T extends EventGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<EventGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof EventGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], EventGroupByOutputType[P]>
            : GetScalarType<T[P], EventGroupByOutputType[P]>
        }
      >
    >


  export type EventSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    createdAt?: boolean
    items?: boolean | Event$itemsArgs<ExtArgs>
    _count?: boolean | EventCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["event"]>

  export type EventSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["event"]>

  export type EventSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    name?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["event"]>

  export type EventSelectScalar = {
    id?: boolean
    slug?: boolean
    name?: boolean
    createdAt?: boolean
  }

  export type EventOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "name" | "createdAt", ExtArgs["result"]["event"]>
  export type EventInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | Event$itemsArgs<ExtArgs>
    _count?: boolean | EventCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type EventIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type EventIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $EventPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Event"
    objects: {
      items: Prisma.$ItemPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      name: string
      createdAt: Date
    }, ExtArgs["result"]["event"]>
    composites: {}
  }

  type EventGetPayload<S extends boolean | null | undefined | EventDefaultArgs> = $Result.GetResult<Prisma.$EventPayload, S>

  type EventCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<EventFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: EventCountAggregateInputType | true
    }

  export interface EventDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Event'], meta: { name: 'Event' } }
    /**
     * Find zero or one Event that matches the filter.
     * @param {EventFindUniqueArgs} args - Arguments to find a Event
     * @example
     * // Get one Event
     * const event = await prisma.event.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends EventFindUniqueArgs>(args: SelectSubset<T, EventFindUniqueArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Event that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {EventFindUniqueOrThrowArgs} args - Arguments to find a Event
     * @example
     * // Get one Event
     * const event = await prisma.event.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends EventFindUniqueOrThrowArgs>(args: SelectSubset<T, EventFindUniqueOrThrowArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Event that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventFindFirstArgs} args - Arguments to find a Event
     * @example
     * // Get one Event
     * const event = await prisma.event.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends EventFindFirstArgs>(args?: SelectSubset<T, EventFindFirstArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Event that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventFindFirstOrThrowArgs} args - Arguments to find a Event
     * @example
     * // Get one Event
     * const event = await prisma.event.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends EventFindFirstOrThrowArgs>(args?: SelectSubset<T, EventFindFirstOrThrowArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Events that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Events
     * const events = await prisma.event.findMany()
     * 
     * // Get first 10 Events
     * const events = await prisma.event.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const eventWithIdOnly = await prisma.event.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends EventFindManyArgs>(args?: SelectSubset<T, EventFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Event.
     * @param {EventCreateArgs} args - Arguments to create a Event.
     * @example
     * // Create one Event
     * const Event = await prisma.event.create({
     *   data: {
     *     // ... data to create a Event
     *   }
     * })
     * 
     */
    create<T extends EventCreateArgs>(args: SelectSubset<T, EventCreateArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Events.
     * @param {EventCreateManyArgs} args - Arguments to create many Events.
     * @example
     * // Create many Events
     * const event = await prisma.event.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends EventCreateManyArgs>(args?: SelectSubset<T, EventCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Events and returns the data saved in the database.
     * @param {EventCreateManyAndReturnArgs} args - Arguments to create many Events.
     * @example
     * // Create many Events
     * const event = await prisma.event.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Events and only return the `id`
     * const eventWithIdOnly = await prisma.event.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends EventCreateManyAndReturnArgs>(args?: SelectSubset<T, EventCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Event.
     * @param {EventDeleteArgs} args - Arguments to delete one Event.
     * @example
     * // Delete one Event
     * const Event = await prisma.event.delete({
     *   where: {
     *     // ... filter to delete one Event
     *   }
     * })
     * 
     */
    delete<T extends EventDeleteArgs>(args: SelectSubset<T, EventDeleteArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Event.
     * @param {EventUpdateArgs} args - Arguments to update one Event.
     * @example
     * // Update one Event
     * const event = await prisma.event.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends EventUpdateArgs>(args: SelectSubset<T, EventUpdateArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Events.
     * @param {EventDeleteManyArgs} args - Arguments to filter Events to delete.
     * @example
     * // Delete a few Events
     * const { count } = await prisma.event.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends EventDeleteManyArgs>(args?: SelectSubset<T, EventDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Events.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Events
     * const event = await prisma.event.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends EventUpdateManyArgs>(args: SelectSubset<T, EventUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Events and returns the data updated in the database.
     * @param {EventUpdateManyAndReturnArgs} args - Arguments to update many Events.
     * @example
     * // Update many Events
     * const event = await prisma.event.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Events and only return the `id`
     * const eventWithIdOnly = await prisma.event.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends EventUpdateManyAndReturnArgs>(args: SelectSubset<T, EventUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Event.
     * @param {EventUpsertArgs} args - Arguments to update or create a Event.
     * @example
     * // Update or create a Event
     * const event = await prisma.event.upsert({
     *   create: {
     *     // ... data to create a Event
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Event we want to update
     *   }
     * })
     */
    upsert<T extends EventUpsertArgs>(args: SelectSubset<T, EventUpsertArgs<ExtArgs>>): Prisma__EventClient<$Result.GetResult<Prisma.$EventPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Events.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventCountArgs} args - Arguments to filter Events to count.
     * @example
     * // Count the number of Events
     * const count = await prisma.event.count({
     *   where: {
     *     // ... the filter for the Events we want to count
     *   }
     * })
    **/
    count<T extends EventCountArgs>(
      args?: Subset<T, EventCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], EventCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Event.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends EventAggregateArgs>(args: Subset<T, EventAggregateArgs>): Prisma.PrismaPromise<GetEventAggregateType<T>>

    /**
     * Group by Event.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {EventGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends EventGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: EventGroupByArgs['orderBy'] }
        : { orderBy?: EventGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, EventGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetEventGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Event model
   */
  readonly fields: EventFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Event.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__EventClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    items<T extends Event$itemsArgs<ExtArgs> = {}>(args?: Subset<T, Event$itemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Event model
   */
  interface EventFieldRefs {
    readonly id: FieldRef<"Event", 'String'>
    readonly slug: FieldRef<"Event", 'String'>
    readonly name: FieldRef<"Event", 'String'>
    readonly createdAt: FieldRef<"Event", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Event findUnique
   */
  export type EventFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * Filter, which Event to fetch.
     */
    where: EventWhereUniqueInput
  }

  /**
   * Event findUniqueOrThrow
   */
  export type EventFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * Filter, which Event to fetch.
     */
    where: EventWhereUniqueInput
  }

  /**
   * Event findFirst
   */
  export type EventFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * Filter, which Event to fetch.
     */
    where?: EventWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Events to fetch.
     */
    orderBy?: EventOrderByWithRelationInput | EventOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Events.
     */
    cursor?: EventWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Events from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Events.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Events.
     */
    distinct?: EventScalarFieldEnum | EventScalarFieldEnum[]
  }

  /**
   * Event findFirstOrThrow
   */
  export type EventFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * Filter, which Event to fetch.
     */
    where?: EventWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Events to fetch.
     */
    orderBy?: EventOrderByWithRelationInput | EventOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Events.
     */
    cursor?: EventWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Events from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Events.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Events.
     */
    distinct?: EventScalarFieldEnum | EventScalarFieldEnum[]
  }

  /**
   * Event findMany
   */
  export type EventFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * Filter, which Events to fetch.
     */
    where?: EventWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Events to fetch.
     */
    orderBy?: EventOrderByWithRelationInput | EventOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Events.
     */
    cursor?: EventWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Events from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Events.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Events.
     */
    distinct?: EventScalarFieldEnum | EventScalarFieldEnum[]
  }

  /**
   * Event create
   */
  export type EventCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * The data needed to create a Event.
     */
    data: XOR<EventCreateInput, EventUncheckedCreateInput>
  }

  /**
   * Event createMany
   */
  export type EventCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Events.
     */
    data: EventCreateManyInput | EventCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Event createManyAndReturn
   */
  export type EventCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * The data used to create many Events.
     */
    data: EventCreateManyInput | EventCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Event update
   */
  export type EventUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * The data needed to update a Event.
     */
    data: XOR<EventUpdateInput, EventUncheckedUpdateInput>
    /**
     * Choose, which Event to update.
     */
    where: EventWhereUniqueInput
  }

  /**
   * Event updateMany
   */
  export type EventUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Events.
     */
    data: XOR<EventUpdateManyMutationInput, EventUncheckedUpdateManyInput>
    /**
     * Filter which Events to update
     */
    where?: EventWhereInput
    /**
     * Limit how many Events to update.
     */
    limit?: number
  }

  /**
   * Event updateManyAndReturn
   */
  export type EventUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * The data used to update Events.
     */
    data: XOR<EventUpdateManyMutationInput, EventUncheckedUpdateManyInput>
    /**
     * Filter which Events to update
     */
    where?: EventWhereInput
    /**
     * Limit how many Events to update.
     */
    limit?: number
  }

  /**
   * Event upsert
   */
  export type EventUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * The filter to search for the Event to update in case it exists.
     */
    where: EventWhereUniqueInput
    /**
     * In case the Event found by the `where` argument doesn't exist, create a new Event with this data.
     */
    create: XOR<EventCreateInput, EventUncheckedCreateInput>
    /**
     * In case the Event was found with the provided `where` argument, update it with this data.
     */
    update: XOR<EventUpdateInput, EventUncheckedUpdateInput>
  }

  /**
   * Event delete
   */
  export type EventDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
    /**
     * Filter which Event to delete.
     */
    where: EventWhereUniqueInput
  }

  /**
   * Event deleteMany
   */
  export type EventDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Events to delete
     */
    where?: EventWhereInput
    /**
     * Limit how many Events to delete.
     */
    limit?: number
  }

  /**
   * Event.items
   */
  export type Event$itemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Item
     */
    select?: ItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Item
     */
    omit?: ItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ItemInclude<ExtArgs> | null
    where?: ItemWhereInput
    orderBy?: ItemOrderByWithRelationInput | ItemOrderByWithRelationInput[]
    cursor?: ItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: ItemScalarFieldEnum | ItemScalarFieldEnum[]
  }

  /**
   * Event without action
   */
  export type EventDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Event
     */
    select?: EventSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Event
     */
    omit?: EventOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: EventInclude<ExtArgs> | null
  }


  /**
   * Model MediaFile
   */

  export type AggregateMediaFile = {
    _count: MediaFileCountAggregateOutputType | null
    _avg: MediaFileAvgAggregateOutputType | null
    _sum: MediaFileSumAggregateOutputType | null
    _min: MediaFileMinAggregateOutputType | null
    _max: MediaFileMaxAggregateOutputType | null
  }

  export type MediaFileAvgAggregateOutputType = {
    sizeBytes: number | null
    position: number | null
  }

  export type MediaFileSumAggregateOutputType = {
    sizeBytes: number | null
    position: number | null
  }

  export type MediaFileMinAggregateOutputType = {
    id: string | null
    itemId: string | null
    url: string | null
    fileName: string | null
    originalName: string | null
    mimeType: string | null
    sizeBytes: number | null
    checksum: string | null
    position: number | null
    caption: string | null
    thumbnailUrl: string | null
    createdAt: Date | null
  }

  export type MediaFileMaxAggregateOutputType = {
    id: string | null
    itemId: string | null
    url: string | null
    fileName: string | null
    originalName: string | null
    mimeType: string | null
    sizeBytes: number | null
    checksum: string | null
    position: number | null
    caption: string | null
    thumbnailUrl: string | null
    createdAt: Date | null
  }

  export type MediaFileCountAggregateOutputType = {
    id: number
    itemId: number
    url: number
    fileName: number
    originalName: number
    mimeType: number
    sizeBytes: number
    checksum: number
    position: number
    caption: number
    thumbnailUrl: number
    createdAt: number
    _all: number
  }


  export type MediaFileAvgAggregateInputType = {
    sizeBytes?: true
    position?: true
  }

  export type MediaFileSumAggregateInputType = {
    sizeBytes?: true
    position?: true
  }

  export type MediaFileMinAggregateInputType = {
    id?: true
    itemId?: true
    url?: true
    fileName?: true
    originalName?: true
    mimeType?: true
    sizeBytes?: true
    checksum?: true
    position?: true
    caption?: true
    thumbnailUrl?: true
    createdAt?: true
  }

  export type MediaFileMaxAggregateInputType = {
    id?: true
    itemId?: true
    url?: true
    fileName?: true
    originalName?: true
    mimeType?: true
    sizeBytes?: true
    checksum?: true
    position?: true
    caption?: true
    thumbnailUrl?: true
    createdAt?: true
  }

  export type MediaFileCountAggregateInputType = {
    id?: true
    itemId?: true
    url?: true
    fileName?: true
    originalName?: true
    mimeType?: true
    sizeBytes?: true
    checksum?: true
    position?: true
    caption?: true
    thumbnailUrl?: true
    createdAt?: true
    _all?: true
  }

  export type MediaFileAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MediaFile to aggregate.
     */
    where?: MediaFileWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MediaFiles to fetch.
     */
    orderBy?: MediaFileOrderByWithRelationInput | MediaFileOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: MediaFileWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MediaFiles from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MediaFiles.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned MediaFiles
    **/
    _count?: true | MediaFileCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: MediaFileAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: MediaFileSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: MediaFileMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: MediaFileMaxAggregateInputType
  }

  export type GetMediaFileAggregateType<T extends MediaFileAggregateArgs> = {
        [P in keyof T & keyof AggregateMediaFile]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateMediaFile[P]>
      : GetScalarType<T[P], AggregateMediaFile[P]>
  }




  export type MediaFileGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: MediaFileWhereInput
    orderBy?: MediaFileOrderByWithAggregationInput | MediaFileOrderByWithAggregationInput[]
    by: MediaFileScalarFieldEnum[] | MediaFileScalarFieldEnum
    having?: MediaFileScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: MediaFileCountAggregateInputType | true
    _avg?: MediaFileAvgAggregateInputType
    _sum?: MediaFileSumAggregateInputType
    _min?: MediaFileMinAggregateInputType
    _max?: MediaFileMaxAggregateInputType
  }

  export type MediaFileGroupByOutputType = {
    id: string
    itemId: string
    url: string
    fileName: string
    originalName: string | null
    mimeType: string
    sizeBytes: number | null
    checksum: string | null
    position: number
    caption: string | null
    thumbnailUrl: string | null
    createdAt: Date
    _count: MediaFileCountAggregateOutputType | null
    _avg: MediaFileAvgAggregateOutputType | null
    _sum: MediaFileSumAggregateOutputType | null
    _min: MediaFileMinAggregateOutputType | null
    _max: MediaFileMaxAggregateOutputType | null
  }

  type GetMediaFileGroupByPayload<T extends MediaFileGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<MediaFileGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof MediaFileGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], MediaFileGroupByOutputType[P]>
            : GetScalarType<T[P], MediaFileGroupByOutputType[P]>
        }
      >
    >


  export type MediaFileSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    itemId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    position?: boolean
    caption?: boolean
    thumbnailUrl?: boolean
    createdAt?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["mediaFile"]>

  export type MediaFileSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    itemId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    position?: boolean
    caption?: boolean
    thumbnailUrl?: boolean
    createdAt?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["mediaFile"]>

  export type MediaFileSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    itemId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    position?: boolean
    caption?: boolean
    thumbnailUrl?: boolean
    createdAt?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["mediaFile"]>

  export type MediaFileSelectScalar = {
    id?: boolean
    itemId?: boolean
    url?: boolean
    fileName?: boolean
    originalName?: boolean
    mimeType?: boolean
    sizeBytes?: boolean
    checksum?: boolean
    position?: boolean
    caption?: boolean
    thumbnailUrl?: boolean
    createdAt?: boolean
  }

  export type MediaFileOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "itemId" | "url" | "fileName" | "originalName" | "mimeType" | "sizeBytes" | "checksum" | "position" | "caption" | "thumbnailUrl" | "createdAt", ExtArgs["result"]["mediaFile"]>
  export type MediaFileInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
  }
  export type MediaFileIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
  }
  export type MediaFileIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
  }

  export type $MediaFilePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "MediaFile"
    objects: {
      item: Prisma.$ItemPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      itemId: string
      url: string
      fileName: string
      originalName: string | null
      mimeType: string
      sizeBytes: number | null
      checksum: string | null
      position: number
      /**
       * Legenda da peça, escrita pelo curador.
       */
      caption: string | null
      /**
       * Miniatura da peça.
       */
      thumbnailUrl: string | null
      createdAt: Date
    }, ExtArgs["result"]["mediaFile"]>
    composites: {}
  }

  type MediaFileGetPayload<S extends boolean | null | undefined | MediaFileDefaultArgs> = $Result.GetResult<Prisma.$MediaFilePayload, S>

  type MediaFileCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<MediaFileFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: MediaFileCountAggregateInputType | true
    }

  export interface MediaFileDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['MediaFile'], meta: { name: 'MediaFile' } }
    /**
     * Find zero or one MediaFile that matches the filter.
     * @param {MediaFileFindUniqueArgs} args - Arguments to find a MediaFile
     * @example
     * // Get one MediaFile
     * const mediaFile = await prisma.mediaFile.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends MediaFileFindUniqueArgs>(args: SelectSubset<T, MediaFileFindUniqueArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one MediaFile that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {MediaFileFindUniqueOrThrowArgs} args - Arguments to find a MediaFile
     * @example
     * // Get one MediaFile
     * const mediaFile = await prisma.mediaFile.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends MediaFileFindUniqueOrThrowArgs>(args: SelectSubset<T, MediaFileFindUniqueOrThrowArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first MediaFile that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileFindFirstArgs} args - Arguments to find a MediaFile
     * @example
     * // Get one MediaFile
     * const mediaFile = await prisma.mediaFile.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends MediaFileFindFirstArgs>(args?: SelectSubset<T, MediaFileFindFirstArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first MediaFile that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileFindFirstOrThrowArgs} args - Arguments to find a MediaFile
     * @example
     * // Get one MediaFile
     * const mediaFile = await prisma.mediaFile.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends MediaFileFindFirstOrThrowArgs>(args?: SelectSubset<T, MediaFileFindFirstOrThrowArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more MediaFiles that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all MediaFiles
     * const mediaFiles = await prisma.mediaFile.findMany()
     * 
     * // Get first 10 MediaFiles
     * const mediaFiles = await prisma.mediaFile.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const mediaFileWithIdOnly = await prisma.mediaFile.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends MediaFileFindManyArgs>(args?: SelectSubset<T, MediaFileFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a MediaFile.
     * @param {MediaFileCreateArgs} args - Arguments to create a MediaFile.
     * @example
     * // Create one MediaFile
     * const MediaFile = await prisma.mediaFile.create({
     *   data: {
     *     // ... data to create a MediaFile
     *   }
     * })
     * 
     */
    create<T extends MediaFileCreateArgs>(args: SelectSubset<T, MediaFileCreateArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many MediaFiles.
     * @param {MediaFileCreateManyArgs} args - Arguments to create many MediaFiles.
     * @example
     * // Create many MediaFiles
     * const mediaFile = await prisma.mediaFile.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends MediaFileCreateManyArgs>(args?: SelectSubset<T, MediaFileCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many MediaFiles and returns the data saved in the database.
     * @param {MediaFileCreateManyAndReturnArgs} args - Arguments to create many MediaFiles.
     * @example
     * // Create many MediaFiles
     * const mediaFile = await prisma.mediaFile.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many MediaFiles and only return the `id`
     * const mediaFileWithIdOnly = await prisma.mediaFile.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends MediaFileCreateManyAndReturnArgs>(args?: SelectSubset<T, MediaFileCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a MediaFile.
     * @param {MediaFileDeleteArgs} args - Arguments to delete one MediaFile.
     * @example
     * // Delete one MediaFile
     * const MediaFile = await prisma.mediaFile.delete({
     *   where: {
     *     // ... filter to delete one MediaFile
     *   }
     * })
     * 
     */
    delete<T extends MediaFileDeleteArgs>(args: SelectSubset<T, MediaFileDeleteArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one MediaFile.
     * @param {MediaFileUpdateArgs} args - Arguments to update one MediaFile.
     * @example
     * // Update one MediaFile
     * const mediaFile = await prisma.mediaFile.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends MediaFileUpdateArgs>(args: SelectSubset<T, MediaFileUpdateArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more MediaFiles.
     * @param {MediaFileDeleteManyArgs} args - Arguments to filter MediaFiles to delete.
     * @example
     * // Delete a few MediaFiles
     * const { count } = await prisma.mediaFile.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends MediaFileDeleteManyArgs>(args?: SelectSubset<T, MediaFileDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MediaFiles.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many MediaFiles
     * const mediaFile = await prisma.mediaFile.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends MediaFileUpdateManyArgs>(args: SelectSubset<T, MediaFileUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more MediaFiles and returns the data updated in the database.
     * @param {MediaFileUpdateManyAndReturnArgs} args - Arguments to update many MediaFiles.
     * @example
     * // Update many MediaFiles
     * const mediaFile = await prisma.mediaFile.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more MediaFiles and only return the `id`
     * const mediaFileWithIdOnly = await prisma.mediaFile.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends MediaFileUpdateManyAndReturnArgs>(args: SelectSubset<T, MediaFileUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one MediaFile.
     * @param {MediaFileUpsertArgs} args - Arguments to update or create a MediaFile.
     * @example
     * // Update or create a MediaFile
     * const mediaFile = await prisma.mediaFile.upsert({
     *   create: {
     *     // ... data to create a MediaFile
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the MediaFile we want to update
     *   }
     * })
     */
    upsert<T extends MediaFileUpsertArgs>(args: SelectSubset<T, MediaFileUpsertArgs<ExtArgs>>): Prisma__MediaFileClient<$Result.GetResult<Prisma.$MediaFilePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of MediaFiles.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileCountArgs} args - Arguments to filter MediaFiles to count.
     * @example
     * // Count the number of MediaFiles
     * const count = await prisma.mediaFile.count({
     *   where: {
     *     // ... the filter for the MediaFiles we want to count
     *   }
     * })
    **/
    count<T extends MediaFileCountArgs>(
      args?: Subset<T, MediaFileCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], MediaFileCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a MediaFile.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends MediaFileAggregateArgs>(args: Subset<T, MediaFileAggregateArgs>): Prisma.PrismaPromise<GetMediaFileAggregateType<T>>

    /**
     * Group by MediaFile.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {MediaFileGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends MediaFileGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: MediaFileGroupByArgs['orderBy'] }
        : { orderBy?: MediaFileGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, MediaFileGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetMediaFileGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the MediaFile model
   */
  readonly fields: MediaFileFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for MediaFile.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__MediaFileClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    item<T extends ItemDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ItemDefaultArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the MediaFile model
   */
  interface MediaFileFieldRefs {
    readonly id: FieldRef<"MediaFile", 'String'>
    readonly itemId: FieldRef<"MediaFile", 'String'>
    readonly url: FieldRef<"MediaFile", 'String'>
    readonly fileName: FieldRef<"MediaFile", 'String'>
    readonly originalName: FieldRef<"MediaFile", 'String'>
    readonly mimeType: FieldRef<"MediaFile", 'String'>
    readonly sizeBytes: FieldRef<"MediaFile", 'Int'>
    readonly checksum: FieldRef<"MediaFile", 'String'>
    readonly position: FieldRef<"MediaFile", 'Int'>
    readonly caption: FieldRef<"MediaFile", 'String'>
    readonly thumbnailUrl: FieldRef<"MediaFile", 'String'>
    readonly createdAt: FieldRef<"MediaFile", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * MediaFile findUnique
   */
  export type MediaFileFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * Filter, which MediaFile to fetch.
     */
    where: MediaFileWhereUniqueInput
  }

  /**
   * MediaFile findUniqueOrThrow
   */
  export type MediaFileFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * Filter, which MediaFile to fetch.
     */
    where: MediaFileWhereUniqueInput
  }

  /**
   * MediaFile findFirst
   */
  export type MediaFileFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * Filter, which MediaFile to fetch.
     */
    where?: MediaFileWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MediaFiles to fetch.
     */
    orderBy?: MediaFileOrderByWithRelationInput | MediaFileOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MediaFiles.
     */
    cursor?: MediaFileWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MediaFiles from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MediaFiles.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MediaFiles.
     */
    distinct?: MediaFileScalarFieldEnum | MediaFileScalarFieldEnum[]
  }

  /**
   * MediaFile findFirstOrThrow
   */
  export type MediaFileFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * Filter, which MediaFile to fetch.
     */
    where?: MediaFileWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MediaFiles to fetch.
     */
    orderBy?: MediaFileOrderByWithRelationInput | MediaFileOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for MediaFiles.
     */
    cursor?: MediaFileWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MediaFiles from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MediaFiles.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MediaFiles.
     */
    distinct?: MediaFileScalarFieldEnum | MediaFileScalarFieldEnum[]
  }

  /**
   * MediaFile findMany
   */
  export type MediaFileFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * Filter, which MediaFiles to fetch.
     */
    where?: MediaFileWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of MediaFiles to fetch.
     */
    orderBy?: MediaFileOrderByWithRelationInput | MediaFileOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing MediaFiles.
     */
    cursor?: MediaFileWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` MediaFiles from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` MediaFiles.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of MediaFiles.
     */
    distinct?: MediaFileScalarFieldEnum | MediaFileScalarFieldEnum[]
  }

  /**
   * MediaFile create
   */
  export type MediaFileCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * The data needed to create a MediaFile.
     */
    data: XOR<MediaFileCreateInput, MediaFileUncheckedCreateInput>
  }

  /**
   * MediaFile createMany
   */
  export type MediaFileCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many MediaFiles.
     */
    data: MediaFileCreateManyInput | MediaFileCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * MediaFile createManyAndReturn
   */
  export type MediaFileCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * The data used to create many MediaFiles.
     */
    data: MediaFileCreateManyInput | MediaFileCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * MediaFile update
   */
  export type MediaFileUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * The data needed to update a MediaFile.
     */
    data: XOR<MediaFileUpdateInput, MediaFileUncheckedUpdateInput>
    /**
     * Choose, which MediaFile to update.
     */
    where: MediaFileWhereUniqueInput
  }

  /**
   * MediaFile updateMany
   */
  export type MediaFileUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update MediaFiles.
     */
    data: XOR<MediaFileUpdateManyMutationInput, MediaFileUncheckedUpdateManyInput>
    /**
     * Filter which MediaFiles to update
     */
    where?: MediaFileWhereInput
    /**
     * Limit how many MediaFiles to update.
     */
    limit?: number
  }

  /**
   * MediaFile updateManyAndReturn
   */
  export type MediaFileUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * The data used to update MediaFiles.
     */
    data: XOR<MediaFileUpdateManyMutationInput, MediaFileUncheckedUpdateManyInput>
    /**
     * Filter which MediaFiles to update
     */
    where?: MediaFileWhereInput
    /**
     * Limit how many MediaFiles to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * MediaFile upsert
   */
  export type MediaFileUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * The filter to search for the MediaFile to update in case it exists.
     */
    where: MediaFileWhereUniqueInput
    /**
     * In case the MediaFile found by the `where` argument doesn't exist, create a new MediaFile with this data.
     */
    create: XOR<MediaFileCreateInput, MediaFileUncheckedCreateInput>
    /**
     * In case the MediaFile was found with the provided `where` argument, update it with this data.
     */
    update: XOR<MediaFileUpdateInput, MediaFileUncheckedUpdateInput>
  }

  /**
   * MediaFile delete
   */
  export type MediaFileDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
    /**
     * Filter which MediaFile to delete.
     */
    where: MediaFileWhereUniqueInput
  }

  /**
   * MediaFile deleteMany
   */
  export type MediaFileDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which MediaFiles to delete
     */
    where?: MediaFileWhereInput
    /**
     * Limit how many MediaFiles to delete.
     */
    limit?: number
  }

  /**
   * MediaFile without action
   */
  export type MediaFileDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the MediaFile
     */
    select?: MediaFileSelect<ExtArgs> | null
    /**
     * Omit specific fields from the MediaFile
     */
    omit?: MediaFileOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: MediaFileInclude<ExtArgs> | null
  }


  /**
   * Model Tag
   */

  export type AggregateTag = {
    _count: TagCountAggregateOutputType | null
    _min: TagMinAggregateOutputType | null
    _max: TagMaxAggregateOutputType | null
  }

  export type TagMinAggregateOutputType = {
    id: string | null
    slug: string | null
    label: string | null
  }

  export type TagMaxAggregateOutputType = {
    id: string | null
    slug: string | null
    label: string | null
  }

  export type TagCountAggregateOutputType = {
    id: number
    slug: number
    label: number
    _all: number
  }


  export type TagMinAggregateInputType = {
    id?: true
    slug?: true
    label?: true
  }

  export type TagMaxAggregateInputType = {
    id?: true
    slug?: true
    label?: true
  }

  export type TagCountAggregateInputType = {
    id?: true
    slug?: true
    label?: true
    _all?: true
  }

  export type TagAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Tag to aggregate.
     */
    where?: TagWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Tags to fetch.
     */
    orderBy?: TagOrderByWithRelationInput | TagOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: TagWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Tags from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Tags.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Tags
    **/
    _count?: true | TagCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: TagMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: TagMaxAggregateInputType
  }

  export type GetTagAggregateType<T extends TagAggregateArgs> = {
        [P in keyof T & keyof AggregateTag]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateTag[P]>
      : GetScalarType<T[P], AggregateTag[P]>
  }




  export type TagGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TagWhereInput
    orderBy?: TagOrderByWithAggregationInput | TagOrderByWithAggregationInput[]
    by: TagScalarFieldEnum[] | TagScalarFieldEnum
    having?: TagScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: TagCountAggregateInputType | true
    _min?: TagMinAggregateInputType
    _max?: TagMaxAggregateInputType
  }

  export type TagGroupByOutputType = {
    id: string
    slug: string
    label: string
    _count: TagCountAggregateOutputType | null
    _min: TagMinAggregateOutputType | null
    _max: TagMaxAggregateOutputType | null
  }

  type GetTagGroupByPayload<T extends TagGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<TagGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof TagGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], TagGroupByOutputType[P]>
            : GetScalarType<T[P], TagGroupByOutputType[P]>
        }
      >
    >


  export type TagSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    label?: boolean
    items?: boolean | Tag$itemsArgs<ExtArgs>
    _count?: boolean | TagCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["tag"]>

  export type TagSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    label?: boolean
  }, ExtArgs["result"]["tag"]>

  export type TagSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    slug?: boolean
    label?: boolean
  }, ExtArgs["result"]["tag"]>

  export type TagSelectScalar = {
    id?: boolean
    slug?: boolean
    label?: boolean
  }

  export type TagOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "slug" | "label", ExtArgs["result"]["tag"]>
  export type TagInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    items?: boolean | Tag$itemsArgs<ExtArgs>
    _count?: boolean | TagCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type TagIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type TagIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $TagPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Tag"
    objects: {
      items: Prisma.$TagOnItemPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      slug: string
      label: string
    }, ExtArgs["result"]["tag"]>
    composites: {}
  }

  type TagGetPayload<S extends boolean | null | undefined | TagDefaultArgs> = $Result.GetResult<Prisma.$TagPayload, S>

  type TagCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<TagFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: TagCountAggregateInputType | true
    }

  export interface TagDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Tag'], meta: { name: 'Tag' } }
    /**
     * Find zero or one Tag that matches the filter.
     * @param {TagFindUniqueArgs} args - Arguments to find a Tag
     * @example
     * // Get one Tag
     * const tag = await prisma.tag.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends TagFindUniqueArgs>(args: SelectSubset<T, TagFindUniqueArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Tag that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {TagFindUniqueOrThrowArgs} args - Arguments to find a Tag
     * @example
     * // Get one Tag
     * const tag = await prisma.tag.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends TagFindUniqueOrThrowArgs>(args: SelectSubset<T, TagFindUniqueOrThrowArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Tag that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagFindFirstArgs} args - Arguments to find a Tag
     * @example
     * // Get one Tag
     * const tag = await prisma.tag.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends TagFindFirstArgs>(args?: SelectSubset<T, TagFindFirstArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Tag that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagFindFirstOrThrowArgs} args - Arguments to find a Tag
     * @example
     * // Get one Tag
     * const tag = await prisma.tag.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends TagFindFirstOrThrowArgs>(args?: SelectSubset<T, TagFindFirstOrThrowArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Tags that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Tags
     * const tags = await prisma.tag.findMany()
     * 
     * // Get first 10 Tags
     * const tags = await prisma.tag.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const tagWithIdOnly = await prisma.tag.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends TagFindManyArgs>(args?: SelectSubset<T, TagFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Tag.
     * @param {TagCreateArgs} args - Arguments to create a Tag.
     * @example
     * // Create one Tag
     * const Tag = await prisma.tag.create({
     *   data: {
     *     // ... data to create a Tag
     *   }
     * })
     * 
     */
    create<T extends TagCreateArgs>(args: SelectSubset<T, TagCreateArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Tags.
     * @param {TagCreateManyArgs} args - Arguments to create many Tags.
     * @example
     * // Create many Tags
     * const tag = await prisma.tag.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends TagCreateManyArgs>(args?: SelectSubset<T, TagCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Tags and returns the data saved in the database.
     * @param {TagCreateManyAndReturnArgs} args - Arguments to create many Tags.
     * @example
     * // Create many Tags
     * const tag = await prisma.tag.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Tags and only return the `id`
     * const tagWithIdOnly = await prisma.tag.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends TagCreateManyAndReturnArgs>(args?: SelectSubset<T, TagCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Tag.
     * @param {TagDeleteArgs} args - Arguments to delete one Tag.
     * @example
     * // Delete one Tag
     * const Tag = await prisma.tag.delete({
     *   where: {
     *     // ... filter to delete one Tag
     *   }
     * })
     * 
     */
    delete<T extends TagDeleteArgs>(args: SelectSubset<T, TagDeleteArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Tag.
     * @param {TagUpdateArgs} args - Arguments to update one Tag.
     * @example
     * // Update one Tag
     * const tag = await prisma.tag.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends TagUpdateArgs>(args: SelectSubset<T, TagUpdateArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Tags.
     * @param {TagDeleteManyArgs} args - Arguments to filter Tags to delete.
     * @example
     * // Delete a few Tags
     * const { count } = await prisma.tag.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends TagDeleteManyArgs>(args?: SelectSubset<T, TagDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Tags.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Tags
     * const tag = await prisma.tag.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends TagUpdateManyArgs>(args: SelectSubset<T, TagUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Tags and returns the data updated in the database.
     * @param {TagUpdateManyAndReturnArgs} args - Arguments to update many Tags.
     * @example
     * // Update many Tags
     * const tag = await prisma.tag.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Tags and only return the `id`
     * const tagWithIdOnly = await prisma.tag.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends TagUpdateManyAndReturnArgs>(args: SelectSubset<T, TagUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Tag.
     * @param {TagUpsertArgs} args - Arguments to update or create a Tag.
     * @example
     * // Update or create a Tag
     * const tag = await prisma.tag.upsert({
     *   create: {
     *     // ... data to create a Tag
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Tag we want to update
     *   }
     * })
     */
    upsert<T extends TagUpsertArgs>(args: SelectSubset<T, TagUpsertArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Tags.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagCountArgs} args - Arguments to filter Tags to count.
     * @example
     * // Count the number of Tags
     * const count = await prisma.tag.count({
     *   where: {
     *     // ... the filter for the Tags we want to count
     *   }
     * })
    **/
    count<T extends TagCountArgs>(
      args?: Subset<T, TagCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], TagCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Tag.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends TagAggregateArgs>(args: Subset<T, TagAggregateArgs>): Prisma.PrismaPromise<GetTagAggregateType<T>>

    /**
     * Group by Tag.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends TagGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: TagGroupByArgs['orderBy'] }
        : { orderBy?: TagGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, TagGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetTagGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Tag model
   */
  readonly fields: TagFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Tag.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__TagClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    items<T extends Tag$itemsArgs<ExtArgs> = {}>(args?: Subset<T, Tag$itemsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the Tag model
   */
  interface TagFieldRefs {
    readonly id: FieldRef<"Tag", 'String'>
    readonly slug: FieldRef<"Tag", 'String'>
    readonly label: FieldRef<"Tag", 'String'>
  }
    

  // Custom InputTypes
  /**
   * Tag findUnique
   */
  export type TagFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * Filter, which Tag to fetch.
     */
    where: TagWhereUniqueInput
  }

  /**
   * Tag findUniqueOrThrow
   */
  export type TagFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * Filter, which Tag to fetch.
     */
    where: TagWhereUniqueInput
  }

  /**
   * Tag findFirst
   */
  export type TagFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * Filter, which Tag to fetch.
     */
    where?: TagWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Tags to fetch.
     */
    orderBy?: TagOrderByWithRelationInput | TagOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Tags.
     */
    cursor?: TagWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Tags from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Tags.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Tags.
     */
    distinct?: TagScalarFieldEnum | TagScalarFieldEnum[]
  }

  /**
   * Tag findFirstOrThrow
   */
  export type TagFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * Filter, which Tag to fetch.
     */
    where?: TagWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Tags to fetch.
     */
    orderBy?: TagOrderByWithRelationInput | TagOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Tags.
     */
    cursor?: TagWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Tags from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Tags.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Tags.
     */
    distinct?: TagScalarFieldEnum | TagScalarFieldEnum[]
  }

  /**
   * Tag findMany
   */
  export type TagFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * Filter, which Tags to fetch.
     */
    where?: TagWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Tags to fetch.
     */
    orderBy?: TagOrderByWithRelationInput | TagOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Tags.
     */
    cursor?: TagWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Tags from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Tags.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Tags.
     */
    distinct?: TagScalarFieldEnum | TagScalarFieldEnum[]
  }

  /**
   * Tag create
   */
  export type TagCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * The data needed to create a Tag.
     */
    data: XOR<TagCreateInput, TagUncheckedCreateInput>
  }

  /**
   * Tag createMany
   */
  export type TagCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Tags.
     */
    data: TagCreateManyInput | TagCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Tag createManyAndReturn
   */
  export type TagCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * The data used to create many Tags.
     */
    data: TagCreateManyInput | TagCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Tag update
   */
  export type TagUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * The data needed to update a Tag.
     */
    data: XOR<TagUpdateInput, TagUncheckedUpdateInput>
    /**
     * Choose, which Tag to update.
     */
    where: TagWhereUniqueInput
  }

  /**
   * Tag updateMany
   */
  export type TagUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Tags.
     */
    data: XOR<TagUpdateManyMutationInput, TagUncheckedUpdateManyInput>
    /**
     * Filter which Tags to update
     */
    where?: TagWhereInput
    /**
     * Limit how many Tags to update.
     */
    limit?: number
  }

  /**
   * Tag updateManyAndReturn
   */
  export type TagUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * The data used to update Tags.
     */
    data: XOR<TagUpdateManyMutationInput, TagUncheckedUpdateManyInput>
    /**
     * Filter which Tags to update
     */
    where?: TagWhereInput
    /**
     * Limit how many Tags to update.
     */
    limit?: number
  }

  /**
   * Tag upsert
   */
  export type TagUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * The filter to search for the Tag to update in case it exists.
     */
    where: TagWhereUniqueInput
    /**
     * In case the Tag found by the `where` argument doesn't exist, create a new Tag with this data.
     */
    create: XOR<TagCreateInput, TagUncheckedCreateInput>
    /**
     * In case the Tag was found with the provided `where` argument, update it with this data.
     */
    update: XOR<TagUpdateInput, TagUncheckedUpdateInput>
  }

  /**
   * Tag delete
   */
  export type TagDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
    /**
     * Filter which Tag to delete.
     */
    where: TagWhereUniqueInput
  }

  /**
   * Tag deleteMany
   */
  export type TagDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Tags to delete
     */
    where?: TagWhereInput
    /**
     * Limit how many Tags to delete.
     */
    limit?: number
  }

  /**
   * Tag.items
   */
  export type Tag$itemsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    where?: TagOnItemWhereInput
    orderBy?: TagOnItemOrderByWithRelationInput | TagOnItemOrderByWithRelationInput[]
    cursor?: TagOnItemWhereUniqueInput
    take?: number
    skip?: number
    distinct?: TagOnItemScalarFieldEnum | TagOnItemScalarFieldEnum[]
  }

  /**
   * Tag without action
   */
  export type TagDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Tag
     */
    select?: TagSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Tag
     */
    omit?: TagOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagInclude<ExtArgs> | null
  }


  /**
   * Model TagOnItem
   */

  export type AggregateTagOnItem = {
    _count: TagOnItemCountAggregateOutputType | null
    _min: TagOnItemMinAggregateOutputType | null
    _max: TagOnItemMaxAggregateOutputType | null
  }

  export type TagOnItemMinAggregateOutputType = {
    itemId: string | null
    tagId: string | null
  }

  export type TagOnItemMaxAggregateOutputType = {
    itemId: string | null
    tagId: string | null
  }

  export type TagOnItemCountAggregateOutputType = {
    itemId: number
    tagId: number
    _all: number
  }


  export type TagOnItemMinAggregateInputType = {
    itemId?: true
    tagId?: true
  }

  export type TagOnItemMaxAggregateInputType = {
    itemId?: true
    tagId?: true
  }

  export type TagOnItemCountAggregateInputType = {
    itemId?: true
    tagId?: true
    _all?: true
  }

  export type TagOnItemAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which TagOnItem to aggregate.
     */
    where?: TagOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TagOnItems to fetch.
     */
    orderBy?: TagOnItemOrderByWithRelationInput | TagOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: TagOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TagOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TagOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned TagOnItems
    **/
    _count?: true | TagOnItemCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: TagOnItemMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: TagOnItemMaxAggregateInputType
  }

  export type GetTagOnItemAggregateType<T extends TagOnItemAggregateArgs> = {
        [P in keyof T & keyof AggregateTagOnItem]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateTagOnItem[P]>
      : GetScalarType<T[P], AggregateTagOnItem[P]>
  }




  export type TagOnItemGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TagOnItemWhereInput
    orderBy?: TagOnItemOrderByWithAggregationInput | TagOnItemOrderByWithAggregationInput[]
    by: TagOnItemScalarFieldEnum[] | TagOnItemScalarFieldEnum
    having?: TagOnItemScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: TagOnItemCountAggregateInputType | true
    _min?: TagOnItemMinAggregateInputType
    _max?: TagOnItemMaxAggregateInputType
  }

  export type TagOnItemGroupByOutputType = {
    itemId: string
    tagId: string
    _count: TagOnItemCountAggregateOutputType | null
    _min: TagOnItemMinAggregateOutputType | null
    _max: TagOnItemMaxAggregateOutputType | null
  }

  type GetTagOnItemGroupByPayload<T extends TagOnItemGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<TagOnItemGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof TagOnItemGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], TagOnItemGroupByOutputType[P]>
            : GetScalarType<T[P], TagOnItemGroupByOutputType[P]>
        }
      >
    >


  export type TagOnItemSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    tagId?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    tag?: boolean | TagDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["tagOnItem"]>

  export type TagOnItemSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    tagId?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    tag?: boolean | TagDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["tagOnItem"]>

  export type TagOnItemSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    itemId?: boolean
    tagId?: boolean
    item?: boolean | ItemDefaultArgs<ExtArgs>
    tag?: boolean | TagDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["tagOnItem"]>

  export type TagOnItemSelectScalar = {
    itemId?: boolean
    tagId?: boolean
  }

  export type TagOnItemOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"itemId" | "tagId", ExtArgs["result"]["tagOnItem"]>
  export type TagOnItemInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    tag?: boolean | TagDefaultArgs<ExtArgs>
  }
  export type TagOnItemIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    tag?: boolean | TagDefaultArgs<ExtArgs>
  }
  export type TagOnItemIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    item?: boolean | ItemDefaultArgs<ExtArgs>
    tag?: boolean | TagDefaultArgs<ExtArgs>
  }

  export type $TagOnItemPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "TagOnItem"
    objects: {
      item: Prisma.$ItemPayload<ExtArgs>
      tag: Prisma.$TagPayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      itemId: string
      tagId: string
    }, ExtArgs["result"]["tagOnItem"]>
    composites: {}
  }

  type TagOnItemGetPayload<S extends boolean | null | undefined | TagOnItemDefaultArgs> = $Result.GetResult<Prisma.$TagOnItemPayload, S>

  type TagOnItemCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<TagOnItemFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: TagOnItemCountAggregateInputType | true
    }

  export interface TagOnItemDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['TagOnItem'], meta: { name: 'TagOnItem' } }
    /**
     * Find zero or one TagOnItem that matches the filter.
     * @param {TagOnItemFindUniqueArgs} args - Arguments to find a TagOnItem
     * @example
     * // Get one TagOnItem
     * const tagOnItem = await prisma.tagOnItem.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends TagOnItemFindUniqueArgs>(args: SelectSubset<T, TagOnItemFindUniqueArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one TagOnItem that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {TagOnItemFindUniqueOrThrowArgs} args - Arguments to find a TagOnItem
     * @example
     * // Get one TagOnItem
     * const tagOnItem = await prisma.tagOnItem.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends TagOnItemFindUniqueOrThrowArgs>(args: SelectSubset<T, TagOnItemFindUniqueOrThrowArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first TagOnItem that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemFindFirstArgs} args - Arguments to find a TagOnItem
     * @example
     * // Get one TagOnItem
     * const tagOnItem = await prisma.tagOnItem.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends TagOnItemFindFirstArgs>(args?: SelectSubset<T, TagOnItemFindFirstArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first TagOnItem that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemFindFirstOrThrowArgs} args - Arguments to find a TagOnItem
     * @example
     * // Get one TagOnItem
     * const tagOnItem = await prisma.tagOnItem.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends TagOnItemFindFirstOrThrowArgs>(args?: SelectSubset<T, TagOnItemFindFirstOrThrowArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more TagOnItems that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all TagOnItems
     * const tagOnItems = await prisma.tagOnItem.findMany()
     * 
     * // Get first 10 TagOnItems
     * const tagOnItems = await prisma.tagOnItem.findMany({ take: 10 })
     * 
     * // Only select the `itemId`
     * const tagOnItemWithItemIdOnly = await prisma.tagOnItem.findMany({ select: { itemId: true } })
     * 
     */
    findMany<T extends TagOnItemFindManyArgs>(args?: SelectSubset<T, TagOnItemFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a TagOnItem.
     * @param {TagOnItemCreateArgs} args - Arguments to create a TagOnItem.
     * @example
     * // Create one TagOnItem
     * const TagOnItem = await prisma.tagOnItem.create({
     *   data: {
     *     // ... data to create a TagOnItem
     *   }
     * })
     * 
     */
    create<T extends TagOnItemCreateArgs>(args: SelectSubset<T, TagOnItemCreateArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many TagOnItems.
     * @param {TagOnItemCreateManyArgs} args - Arguments to create many TagOnItems.
     * @example
     * // Create many TagOnItems
     * const tagOnItem = await prisma.tagOnItem.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends TagOnItemCreateManyArgs>(args?: SelectSubset<T, TagOnItemCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many TagOnItems and returns the data saved in the database.
     * @param {TagOnItemCreateManyAndReturnArgs} args - Arguments to create many TagOnItems.
     * @example
     * // Create many TagOnItems
     * const tagOnItem = await prisma.tagOnItem.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many TagOnItems and only return the `itemId`
     * const tagOnItemWithItemIdOnly = await prisma.tagOnItem.createManyAndReturn({
     *   select: { itemId: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends TagOnItemCreateManyAndReturnArgs>(args?: SelectSubset<T, TagOnItemCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a TagOnItem.
     * @param {TagOnItemDeleteArgs} args - Arguments to delete one TagOnItem.
     * @example
     * // Delete one TagOnItem
     * const TagOnItem = await prisma.tagOnItem.delete({
     *   where: {
     *     // ... filter to delete one TagOnItem
     *   }
     * })
     * 
     */
    delete<T extends TagOnItemDeleteArgs>(args: SelectSubset<T, TagOnItemDeleteArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one TagOnItem.
     * @param {TagOnItemUpdateArgs} args - Arguments to update one TagOnItem.
     * @example
     * // Update one TagOnItem
     * const tagOnItem = await prisma.tagOnItem.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends TagOnItemUpdateArgs>(args: SelectSubset<T, TagOnItemUpdateArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more TagOnItems.
     * @param {TagOnItemDeleteManyArgs} args - Arguments to filter TagOnItems to delete.
     * @example
     * // Delete a few TagOnItems
     * const { count } = await prisma.tagOnItem.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends TagOnItemDeleteManyArgs>(args?: SelectSubset<T, TagOnItemDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more TagOnItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many TagOnItems
     * const tagOnItem = await prisma.tagOnItem.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends TagOnItemUpdateManyArgs>(args: SelectSubset<T, TagOnItemUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more TagOnItems and returns the data updated in the database.
     * @param {TagOnItemUpdateManyAndReturnArgs} args - Arguments to update many TagOnItems.
     * @example
     * // Update many TagOnItems
     * const tagOnItem = await prisma.tagOnItem.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more TagOnItems and only return the `itemId`
     * const tagOnItemWithItemIdOnly = await prisma.tagOnItem.updateManyAndReturn({
     *   select: { itemId: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends TagOnItemUpdateManyAndReturnArgs>(args: SelectSubset<T, TagOnItemUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one TagOnItem.
     * @param {TagOnItemUpsertArgs} args - Arguments to update or create a TagOnItem.
     * @example
     * // Update or create a TagOnItem
     * const tagOnItem = await prisma.tagOnItem.upsert({
     *   create: {
     *     // ... data to create a TagOnItem
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the TagOnItem we want to update
     *   }
     * })
     */
    upsert<T extends TagOnItemUpsertArgs>(args: SelectSubset<T, TagOnItemUpsertArgs<ExtArgs>>): Prisma__TagOnItemClient<$Result.GetResult<Prisma.$TagOnItemPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of TagOnItems.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemCountArgs} args - Arguments to filter TagOnItems to count.
     * @example
     * // Count the number of TagOnItems
     * const count = await prisma.tagOnItem.count({
     *   where: {
     *     // ... the filter for the TagOnItems we want to count
     *   }
     * })
    **/
    count<T extends TagOnItemCountArgs>(
      args?: Subset<T, TagOnItemCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], TagOnItemCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a TagOnItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends TagOnItemAggregateArgs>(args: Subset<T, TagOnItemAggregateArgs>): Prisma.PrismaPromise<GetTagOnItemAggregateType<T>>

    /**
     * Group by TagOnItem.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TagOnItemGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends TagOnItemGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: TagOnItemGroupByArgs['orderBy'] }
        : { orderBy?: TagOnItemGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, TagOnItemGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetTagOnItemGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the TagOnItem model
   */
  readonly fields: TagOnItemFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for TagOnItem.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__TagOnItemClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    item<T extends ItemDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ItemDefaultArgs<ExtArgs>>): Prisma__ItemClient<$Result.GetResult<Prisma.$ItemPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    tag<T extends TagDefaultArgs<ExtArgs> = {}>(args?: Subset<T, TagDefaultArgs<ExtArgs>>): Prisma__TagClient<$Result.GetResult<Prisma.$TagPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the TagOnItem model
   */
  interface TagOnItemFieldRefs {
    readonly itemId: FieldRef<"TagOnItem", 'String'>
    readonly tagId: FieldRef<"TagOnItem", 'String'>
  }
    

  // Custom InputTypes
  /**
   * TagOnItem findUnique
   */
  export type TagOnItemFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * Filter, which TagOnItem to fetch.
     */
    where: TagOnItemWhereUniqueInput
  }

  /**
   * TagOnItem findUniqueOrThrow
   */
  export type TagOnItemFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * Filter, which TagOnItem to fetch.
     */
    where: TagOnItemWhereUniqueInput
  }

  /**
   * TagOnItem findFirst
   */
  export type TagOnItemFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * Filter, which TagOnItem to fetch.
     */
    where?: TagOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TagOnItems to fetch.
     */
    orderBy?: TagOnItemOrderByWithRelationInput | TagOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for TagOnItems.
     */
    cursor?: TagOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TagOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TagOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TagOnItems.
     */
    distinct?: TagOnItemScalarFieldEnum | TagOnItemScalarFieldEnum[]
  }

  /**
   * TagOnItem findFirstOrThrow
   */
  export type TagOnItemFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * Filter, which TagOnItem to fetch.
     */
    where?: TagOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TagOnItems to fetch.
     */
    orderBy?: TagOnItemOrderByWithRelationInput | TagOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for TagOnItems.
     */
    cursor?: TagOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TagOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TagOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TagOnItems.
     */
    distinct?: TagOnItemScalarFieldEnum | TagOnItemScalarFieldEnum[]
  }

  /**
   * TagOnItem findMany
   */
  export type TagOnItemFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * Filter, which TagOnItems to fetch.
     */
    where?: TagOnItemWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TagOnItems to fetch.
     */
    orderBy?: TagOnItemOrderByWithRelationInput | TagOnItemOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing TagOnItems.
     */
    cursor?: TagOnItemWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TagOnItems from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TagOnItems.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TagOnItems.
     */
    distinct?: TagOnItemScalarFieldEnum | TagOnItemScalarFieldEnum[]
  }

  /**
   * TagOnItem create
   */
  export type TagOnItemCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * The data needed to create a TagOnItem.
     */
    data: XOR<TagOnItemCreateInput, TagOnItemUncheckedCreateInput>
  }

  /**
   * TagOnItem createMany
   */
  export type TagOnItemCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many TagOnItems.
     */
    data: TagOnItemCreateManyInput | TagOnItemCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * TagOnItem createManyAndReturn
   */
  export type TagOnItemCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * The data used to create many TagOnItems.
     */
    data: TagOnItemCreateManyInput | TagOnItemCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * TagOnItem update
   */
  export type TagOnItemUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * The data needed to update a TagOnItem.
     */
    data: XOR<TagOnItemUpdateInput, TagOnItemUncheckedUpdateInput>
    /**
     * Choose, which TagOnItem to update.
     */
    where: TagOnItemWhereUniqueInput
  }

  /**
   * TagOnItem updateMany
   */
  export type TagOnItemUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update TagOnItems.
     */
    data: XOR<TagOnItemUpdateManyMutationInput, TagOnItemUncheckedUpdateManyInput>
    /**
     * Filter which TagOnItems to update
     */
    where?: TagOnItemWhereInput
    /**
     * Limit how many TagOnItems to update.
     */
    limit?: number
  }

  /**
   * TagOnItem updateManyAndReturn
   */
  export type TagOnItemUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * The data used to update TagOnItems.
     */
    data: XOR<TagOnItemUpdateManyMutationInput, TagOnItemUncheckedUpdateManyInput>
    /**
     * Filter which TagOnItems to update
     */
    where?: TagOnItemWhereInput
    /**
     * Limit how many TagOnItems to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * TagOnItem upsert
   */
  export type TagOnItemUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * The filter to search for the TagOnItem to update in case it exists.
     */
    where: TagOnItemWhereUniqueInput
    /**
     * In case the TagOnItem found by the `where` argument doesn't exist, create a new TagOnItem with this data.
     */
    create: XOR<TagOnItemCreateInput, TagOnItemUncheckedCreateInput>
    /**
     * In case the TagOnItem was found with the provided `where` argument, update it with this data.
     */
    update: XOR<TagOnItemUpdateInput, TagOnItemUncheckedUpdateInput>
  }

  /**
   * TagOnItem delete
   */
  export type TagOnItemDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
    /**
     * Filter which TagOnItem to delete.
     */
    where: TagOnItemWhereUniqueInput
  }

  /**
   * TagOnItem deleteMany
   */
  export type TagOnItemDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which TagOnItems to delete
     */
    where?: TagOnItemWhereInput
    /**
     * Limit how many TagOnItems to delete.
     */
    limit?: number
  }

  /**
   * TagOnItem without action
   */
  export type TagOnItemDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TagOnItem
     */
    select?: TagOnItemSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TagOnItem
     */
    omit?: TagOnItemOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TagOnItemInclude<ExtArgs> | null
  }


  /**
   * Model User
   */

  export type AggregateUser = {
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  export type UserMinAggregateOutputType = {
    id: string | null
    email: string | null
    name: string | null
    passwordHash: string | null
    role: $Enums.Role | null
    active: boolean | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type UserMaxAggregateOutputType = {
    id: string | null
    email: string | null
    name: string | null
    passwordHash: string | null
    role: $Enums.Role | null
    active: boolean | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type UserCountAggregateOutputType = {
    id: number
    email: number
    name: number
    passwordHash: number
    role: number
    active: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type UserMinAggregateInputType = {
    id?: true
    email?: true
    name?: true
    passwordHash?: true
    role?: true
    active?: true
    createdAt?: true
    updatedAt?: true
  }

  export type UserMaxAggregateInputType = {
    id?: true
    email?: true
    name?: true
    passwordHash?: true
    role?: true
    active?: true
    createdAt?: true
    updatedAt?: true
  }

  export type UserCountAggregateInputType = {
    id?: true
    email?: true
    name?: true
    passwordHash?: true
    role?: true
    active?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type UserAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which User to aggregate.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Users
    **/
    _count?: true | UserCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: UserMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: UserMaxAggregateInputType
  }

  export type GetUserAggregateType<T extends UserAggregateArgs> = {
        [P in keyof T & keyof AggregateUser]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateUser[P]>
      : GetScalarType<T[P], AggregateUser[P]>
  }




  export type UserGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: UserWhereInput
    orderBy?: UserOrderByWithAggregationInput | UserOrderByWithAggregationInput[]
    by: UserScalarFieldEnum[] | UserScalarFieldEnum
    having?: UserScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: UserCountAggregateInputType | true
    _min?: UserMinAggregateInputType
    _max?: UserMaxAggregateInputType
  }

  export type UserGroupByOutputType = {
    id: string
    email: string
    name: string
    passwordHash: string
    role: $Enums.Role
    active: boolean
    createdAt: Date
    updatedAt: Date
    _count: UserCountAggregateOutputType | null
    _min: UserMinAggregateOutputType | null
    _max: UserMaxAggregateOutputType | null
  }

  type GetUserGroupByPayload<T extends UserGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<UserGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof UserGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], UserGroupByOutputType[P]>
            : GetScalarType<T[P], UserGroupByOutputType[P]>
        }
      >
    >


  export type UserSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    email?: boolean
    name?: boolean
    passwordHash?: boolean
    role?: boolean
    active?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    auditLogs?: boolean | User$auditLogsArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["user"]>

  export type UserSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    email?: boolean
    name?: boolean
    passwordHash?: boolean
    role?: boolean
    active?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    email?: boolean
    name?: boolean
    passwordHash?: boolean
    role?: boolean
    active?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["user"]>

  export type UserSelectScalar = {
    id?: boolean
    email?: boolean
    name?: boolean
    passwordHash?: boolean
    role?: boolean
    active?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type UserOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "email" | "name" | "passwordHash" | "role" | "active" | "createdAt" | "updatedAt", ExtArgs["result"]["user"]>
  export type UserInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    auditLogs?: boolean | User$auditLogsArgs<ExtArgs>
    _count?: boolean | UserCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type UserIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type UserIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $UserPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "User"
    objects: {
      auditLogs: Prisma.$AuditLogPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      email: string
      name: string
      passwordHash: string
      role: $Enums.Role
      active: boolean
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["user"]>
    composites: {}
  }

  type UserGetPayload<S extends boolean | null | undefined | UserDefaultArgs> = $Result.GetResult<Prisma.$UserPayload, S>

  type UserCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<UserFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: UserCountAggregateInputType | true
    }

  export interface UserDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['User'], meta: { name: 'User' } }
    /**
     * Find zero or one User that matches the filter.
     * @param {UserFindUniqueArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends UserFindUniqueArgs>(args: SelectSubset<T, UserFindUniqueArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one User that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {UserFindUniqueOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends UserFindUniqueOrThrowArgs>(args: SelectSubset<T, UserFindUniqueOrThrowArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first User that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends UserFindFirstArgs>(args?: SelectSubset<T, UserFindFirstArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first User that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindFirstOrThrowArgs} args - Arguments to find a User
     * @example
     * // Get one User
     * const user = await prisma.user.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends UserFindFirstOrThrowArgs>(args?: SelectSubset<T, UserFindFirstOrThrowArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Users that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Users
     * const users = await prisma.user.findMany()
     * 
     * // Get first 10 Users
     * const users = await prisma.user.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const userWithIdOnly = await prisma.user.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends UserFindManyArgs>(args?: SelectSubset<T, UserFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a User.
     * @param {UserCreateArgs} args - Arguments to create a User.
     * @example
     * // Create one User
     * const User = await prisma.user.create({
     *   data: {
     *     // ... data to create a User
     *   }
     * })
     * 
     */
    create<T extends UserCreateArgs>(args: SelectSubset<T, UserCreateArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Users.
     * @param {UserCreateManyArgs} args - Arguments to create many Users.
     * @example
     * // Create many Users
     * const user = await prisma.user.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends UserCreateManyArgs>(args?: SelectSubset<T, UserCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Users and returns the data saved in the database.
     * @param {UserCreateManyAndReturnArgs} args - Arguments to create many Users.
     * @example
     * // Create many Users
     * const user = await prisma.user.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Users and only return the `id`
     * const userWithIdOnly = await prisma.user.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends UserCreateManyAndReturnArgs>(args?: SelectSubset<T, UserCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a User.
     * @param {UserDeleteArgs} args - Arguments to delete one User.
     * @example
     * // Delete one User
     * const User = await prisma.user.delete({
     *   where: {
     *     // ... filter to delete one User
     *   }
     * })
     * 
     */
    delete<T extends UserDeleteArgs>(args: SelectSubset<T, UserDeleteArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one User.
     * @param {UserUpdateArgs} args - Arguments to update one User.
     * @example
     * // Update one User
     * const user = await prisma.user.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends UserUpdateArgs>(args: SelectSubset<T, UserUpdateArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Users.
     * @param {UserDeleteManyArgs} args - Arguments to filter Users to delete.
     * @example
     * // Delete a few Users
     * const { count } = await prisma.user.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends UserDeleteManyArgs>(args?: SelectSubset<T, UserDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends UserUpdateManyArgs>(args: SelectSubset<T, UserUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Users and returns the data updated in the database.
     * @param {UserUpdateManyAndReturnArgs} args - Arguments to update many Users.
     * @example
     * // Update many Users
     * const user = await prisma.user.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Users and only return the `id`
     * const userWithIdOnly = await prisma.user.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends UserUpdateManyAndReturnArgs>(args: SelectSubset<T, UserUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one User.
     * @param {UserUpsertArgs} args - Arguments to update or create a User.
     * @example
     * // Update or create a User
     * const user = await prisma.user.upsert({
     *   create: {
     *     // ... data to create a User
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the User we want to update
     *   }
     * })
     */
    upsert<T extends UserUpsertArgs>(args: SelectSubset<T, UserUpsertArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Users.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserCountArgs} args - Arguments to filter Users to count.
     * @example
     * // Count the number of Users
     * const count = await prisma.user.count({
     *   where: {
     *     // ... the filter for the Users we want to count
     *   }
     * })
    **/
    count<T extends UserCountArgs>(
      args?: Subset<T, UserCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], UserCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends UserAggregateArgs>(args: Subset<T, UserAggregateArgs>): Prisma.PrismaPromise<GetUserAggregateType<T>>

    /**
     * Group by User.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {UserGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends UserGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: UserGroupByArgs['orderBy'] }
        : { orderBy?: UserGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, UserGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetUserGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the User model
   */
  readonly fields: UserFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for User.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__UserClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    auditLogs<T extends User$auditLogsArgs<ExtArgs> = {}>(args?: Subset<T, User$auditLogsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the User model
   */
  interface UserFieldRefs {
    readonly id: FieldRef<"User", 'String'>
    readonly email: FieldRef<"User", 'String'>
    readonly name: FieldRef<"User", 'String'>
    readonly passwordHash: FieldRef<"User", 'String'>
    readonly role: FieldRef<"User", 'Role'>
    readonly active: FieldRef<"User", 'Boolean'>
    readonly createdAt: FieldRef<"User", 'DateTime'>
    readonly updatedAt: FieldRef<"User", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * User findUnique
   */
  export type UserFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User findUniqueOrThrow
   */
  export type UserFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User findFirst
   */
  export type UserFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User findFirstOrThrow
   */
  export type UserFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which User to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User findMany
   */
  export type UserFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter, which Users to fetch.
     */
    where?: UserWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Users to fetch.
     */
    orderBy?: UserOrderByWithRelationInput | UserOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Users.
     */
    cursor?: UserWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Users from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Users.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Users.
     */
    distinct?: UserScalarFieldEnum | UserScalarFieldEnum[]
  }

  /**
   * User create
   */
  export type UserCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The data needed to create a User.
     */
    data: XOR<UserCreateInput, UserUncheckedCreateInput>
  }

  /**
   * User createMany
   */
  export type UserCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * User createManyAndReturn
   */
  export type UserCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data used to create many Users.
     */
    data: UserCreateManyInput | UserCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * User update
   */
  export type UserUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The data needed to update a User.
     */
    data: XOR<UserUpdateInput, UserUncheckedUpdateInput>
    /**
     * Choose, which User to update.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User updateMany
   */
  export type UserUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to update.
     */
    limit?: number
  }

  /**
   * User updateManyAndReturn
   */
  export type UserUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * The data used to update Users.
     */
    data: XOR<UserUpdateManyMutationInput, UserUncheckedUpdateManyInput>
    /**
     * Filter which Users to update
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to update.
     */
    limit?: number
  }

  /**
   * User upsert
   */
  export type UserUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * The filter to search for the User to update in case it exists.
     */
    where: UserWhereUniqueInput
    /**
     * In case the User found by the `where` argument doesn't exist, create a new User with this data.
     */
    create: XOR<UserCreateInput, UserUncheckedCreateInput>
    /**
     * In case the User was found with the provided `where` argument, update it with this data.
     */
    update: XOR<UserUpdateInput, UserUncheckedUpdateInput>
  }

  /**
   * User delete
   */
  export type UserDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    /**
     * Filter which User to delete.
     */
    where: UserWhereUniqueInput
  }

  /**
   * User deleteMany
   */
  export type UserDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Users to delete
     */
    where?: UserWhereInput
    /**
     * Limit how many Users to delete.
     */
    limit?: number
  }

  /**
   * User.auditLogs
   */
  export type User$auditLogsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    where?: AuditLogWhereInput
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    cursor?: AuditLogWhereUniqueInput
    take?: number
    skip?: number
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }

  /**
   * User without action
   */
  export type UserDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
  }


  /**
   * Model AuditLog
   */

  export type AggregateAuditLog = {
    _count: AuditLogCountAggregateOutputType | null
    _min: AuditLogMinAggregateOutputType | null
    _max: AuditLogMaxAggregateOutputType | null
  }

  export type AuditLogMinAggregateOutputType = {
    id: string | null
    userId: string | null
    action: string | null
    entity: string | null
    entityId: string | null
    createdAt: Date | null
  }

  export type AuditLogMaxAggregateOutputType = {
    id: string | null
    userId: string | null
    action: string | null
    entity: string | null
    entityId: string | null
    createdAt: Date | null
  }

  export type AuditLogCountAggregateOutputType = {
    id: number
    userId: number
    action: number
    entity: number
    entityId: number
    before: number
    after: number
    createdAt: number
    _all: number
  }


  export type AuditLogMinAggregateInputType = {
    id?: true
    userId?: true
    action?: true
    entity?: true
    entityId?: true
    createdAt?: true
  }

  export type AuditLogMaxAggregateInputType = {
    id?: true
    userId?: true
    action?: true
    entity?: true
    entityId?: true
    createdAt?: true
  }

  export type AuditLogCountAggregateInputType = {
    id?: true
    userId?: true
    action?: true
    entity?: true
    entityId?: true
    before?: true
    after?: true
    createdAt?: true
    _all?: true
  }

  export type AuditLogAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AuditLog to aggregate.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned AuditLogs
    **/
    _count?: true | AuditLogCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: AuditLogMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: AuditLogMaxAggregateInputType
  }

  export type GetAuditLogAggregateType<T extends AuditLogAggregateArgs> = {
        [P in keyof T & keyof AggregateAuditLog]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateAuditLog[P]>
      : GetScalarType<T[P], AggregateAuditLog[P]>
  }




  export type AuditLogGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: AuditLogWhereInput
    orderBy?: AuditLogOrderByWithAggregationInput | AuditLogOrderByWithAggregationInput[]
    by: AuditLogScalarFieldEnum[] | AuditLogScalarFieldEnum
    having?: AuditLogScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: AuditLogCountAggregateInputType | true
    _min?: AuditLogMinAggregateInputType
    _max?: AuditLogMaxAggregateInputType
  }

  export type AuditLogGroupByOutputType = {
    id: string
    userId: string | null
    action: string
    entity: string
    entityId: string
    before: JsonValue | null
    after: JsonValue | null
    createdAt: Date
    _count: AuditLogCountAggregateOutputType | null
    _min: AuditLogMinAggregateOutputType | null
    _max: AuditLogMaxAggregateOutputType | null
  }

  type GetAuditLogGroupByPayload<T extends AuditLogGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<AuditLogGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof AuditLogGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], AuditLogGroupByOutputType[P]>
            : GetScalarType<T[P], AuditLogGroupByOutputType[P]>
        }
      >
    >


  export type AuditLogSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    action?: boolean
    entity?: boolean
    entityId?: boolean
    before?: boolean
    after?: boolean
    createdAt?: boolean
    user?: boolean | AuditLog$userArgs<ExtArgs>
  }, ExtArgs["result"]["auditLog"]>

  export type AuditLogSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    action?: boolean
    entity?: boolean
    entityId?: boolean
    before?: boolean
    after?: boolean
    createdAt?: boolean
    user?: boolean | AuditLog$userArgs<ExtArgs>
  }, ExtArgs["result"]["auditLog"]>

  export type AuditLogSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    userId?: boolean
    action?: boolean
    entity?: boolean
    entityId?: boolean
    before?: boolean
    after?: boolean
    createdAt?: boolean
    user?: boolean | AuditLog$userArgs<ExtArgs>
  }, ExtArgs["result"]["auditLog"]>

  export type AuditLogSelectScalar = {
    id?: boolean
    userId?: boolean
    action?: boolean
    entity?: boolean
    entityId?: boolean
    before?: boolean
    after?: boolean
    createdAt?: boolean
  }

  export type AuditLogOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "userId" | "action" | "entity" | "entityId" | "before" | "after" | "createdAt", ExtArgs["result"]["auditLog"]>
  export type AuditLogInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | AuditLog$userArgs<ExtArgs>
  }
  export type AuditLogIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | AuditLog$userArgs<ExtArgs>
  }
  export type AuditLogIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    user?: boolean | AuditLog$userArgs<ExtArgs>
  }

  export type $AuditLogPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "AuditLog"
    objects: {
      user: Prisma.$UserPayload<ExtArgs> | null
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      userId: string | null
      action: string
      entity: string
      entityId: string
      /**
       * Estado anterior serializado. Sem isto, auditoria não reconstrói o passado.
       */
      before: Prisma.JsonValue | null
      after: Prisma.JsonValue | null
      createdAt: Date
    }, ExtArgs["result"]["auditLog"]>
    composites: {}
  }

  type AuditLogGetPayload<S extends boolean | null | undefined | AuditLogDefaultArgs> = $Result.GetResult<Prisma.$AuditLogPayload, S>

  type AuditLogCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<AuditLogFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: AuditLogCountAggregateInputType | true
    }

  export interface AuditLogDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['AuditLog'], meta: { name: 'AuditLog' } }
    /**
     * Find zero or one AuditLog that matches the filter.
     * @param {AuditLogFindUniqueArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends AuditLogFindUniqueArgs>(args: SelectSubset<T, AuditLogFindUniqueArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one AuditLog that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {AuditLogFindUniqueOrThrowArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends AuditLogFindUniqueOrThrowArgs>(args: SelectSubset<T, AuditLogFindUniqueOrThrowArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AuditLog that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogFindFirstArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends AuditLogFindFirstArgs>(args?: SelectSubset<T, AuditLogFindFirstArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first AuditLog that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogFindFirstOrThrowArgs} args - Arguments to find a AuditLog
     * @example
     * // Get one AuditLog
     * const auditLog = await prisma.auditLog.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends AuditLogFindFirstOrThrowArgs>(args?: SelectSubset<T, AuditLogFindFirstOrThrowArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more AuditLogs that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all AuditLogs
     * const auditLogs = await prisma.auditLog.findMany()
     * 
     * // Get first 10 AuditLogs
     * const auditLogs = await prisma.auditLog.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const auditLogWithIdOnly = await prisma.auditLog.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends AuditLogFindManyArgs>(args?: SelectSubset<T, AuditLogFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a AuditLog.
     * @param {AuditLogCreateArgs} args - Arguments to create a AuditLog.
     * @example
     * // Create one AuditLog
     * const AuditLog = await prisma.auditLog.create({
     *   data: {
     *     // ... data to create a AuditLog
     *   }
     * })
     * 
     */
    create<T extends AuditLogCreateArgs>(args: SelectSubset<T, AuditLogCreateArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many AuditLogs.
     * @param {AuditLogCreateManyArgs} args - Arguments to create many AuditLogs.
     * @example
     * // Create many AuditLogs
     * const auditLog = await prisma.auditLog.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends AuditLogCreateManyArgs>(args?: SelectSubset<T, AuditLogCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many AuditLogs and returns the data saved in the database.
     * @param {AuditLogCreateManyAndReturnArgs} args - Arguments to create many AuditLogs.
     * @example
     * // Create many AuditLogs
     * const auditLog = await prisma.auditLog.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many AuditLogs and only return the `id`
     * const auditLogWithIdOnly = await prisma.auditLog.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends AuditLogCreateManyAndReturnArgs>(args?: SelectSubset<T, AuditLogCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a AuditLog.
     * @param {AuditLogDeleteArgs} args - Arguments to delete one AuditLog.
     * @example
     * // Delete one AuditLog
     * const AuditLog = await prisma.auditLog.delete({
     *   where: {
     *     // ... filter to delete one AuditLog
     *   }
     * })
     * 
     */
    delete<T extends AuditLogDeleteArgs>(args: SelectSubset<T, AuditLogDeleteArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one AuditLog.
     * @param {AuditLogUpdateArgs} args - Arguments to update one AuditLog.
     * @example
     * // Update one AuditLog
     * const auditLog = await prisma.auditLog.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends AuditLogUpdateArgs>(args: SelectSubset<T, AuditLogUpdateArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more AuditLogs.
     * @param {AuditLogDeleteManyArgs} args - Arguments to filter AuditLogs to delete.
     * @example
     * // Delete a few AuditLogs
     * const { count } = await prisma.auditLog.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends AuditLogDeleteManyArgs>(args?: SelectSubset<T, AuditLogDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many AuditLogs
     * const auditLog = await prisma.auditLog.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends AuditLogUpdateManyArgs>(args: SelectSubset<T, AuditLogUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more AuditLogs and returns the data updated in the database.
     * @param {AuditLogUpdateManyAndReturnArgs} args - Arguments to update many AuditLogs.
     * @example
     * // Update many AuditLogs
     * const auditLog = await prisma.auditLog.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more AuditLogs and only return the `id`
     * const auditLogWithIdOnly = await prisma.auditLog.updateManyAndReturn({
     *   select: { id: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends AuditLogUpdateManyAndReturnArgs>(args: SelectSubset<T, AuditLogUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one AuditLog.
     * @param {AuditLogUpsertArgs} args - Arguments to update or create a AuditLog.
     * @example
     * // Update or create a AuditLog
     * const auditLog = await prisma.auditLog.upsert({
     *   create: {
     *     // ... data to create a AuditLog
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the AuditLog we want to update
     *   }
     * })
     */
    upsert<T extends AuditLogUpsertArgs>(args: SelectSubset<T, AuditLogUpsertArgs<ExtArgs>>): Prisma__AuditLogClient<$Result.GetResult<Prisma.$AuditLogPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of AuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogCountArgs} args - Arguments to filter AuditLogs to count.
     * @example
     * // Count the number of AuditLogs
     * const count = await prisma.auditLog.count({
     *   where: {
     *     // ... the filter for the AuditLogs we want to count
     *   }
     * })
    **/
    count<T extends AuditLogCountArgs>(
      args?: Subset<T, AuditLogCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], AuditLogCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a AuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends AuditLogAggregateArgs>(args: Subset<T, AuditLogAggregateArgs>): Prisma.PrismaPromise<GetAuditLogAggregateType<T>>

    /**
     * Group by AuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {AuditLogGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends AuditLogGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: AuditLogGroupByArgs['orderBy'] }
        : { orderBy?: AuditLogGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, AuditLogGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetAuditLogGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the AuditLog model
   */
  readonly fields: AuditLogFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for AuditLog.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__AuditLogClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    user<T extends AuditLog$userArgs<ExtArgs> = {}>(args?: Subset<T, AuditLog$userArgs<ExtArgs>>): Prisma__UserClient<$Result.GetResult<Prisma.$UserPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the AuditLog model
   */
  interface AuditLogFieldRefs {
    readonly id: FieldRef<"AuditLog", 'String'>
    readonly userId: FieldRef<"AuditLog", 'String'>
    readonly action: FieldRef<"AuditLog", 'String'>
    readonly entity: FieldRef<"AuditLog", 'String'>
    readonly entityId: FieldRef<"AuditLog", 'String'>
    readonly before: FieldRef<"AuditLog", 'Json'>
    readonly after: FieldRef<"AuditLog", 'Json'>
    readonly createdAt: FieldRef<"AuditLog", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * AuditLog findUnique
   */
  export type AuditLogFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where: AuditLogWhereUniqueInput
  }

  /**
   * AuditLog findUniqueOrThrow
   */
  export type AuditLogFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where: AuditLogWhereUniqueInput
  }

  /**
   * AuditLog findFirst
   */
  export type AuditLogFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AuditLogs.
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AuditLogs.
     */
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }

  /**
   * AuditLog findFirstOrThrow
   */
  export type AuditLogFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLog to fetch.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for AuditLogs.
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AuditLogs.
     */
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }

  /**
   * AuditLog findMany
   */
  export type AuditLogFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter, which AuditLogs to fetch.
     */
    where?: AuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of AuditLogs to fetch.
     */
    orderBy?: AuditLogOrderByWithRelationInput | AuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing AuditLogs.
     */
    cursor?: AuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` AuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` AuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of AuditLogs.
     */
    distinct?: AuditLogScalarFieldEnum | AuditLogScalarFieldEnum[]
  }

  /**
   * AuditLog create
   */
  export type AuditLogCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * The data needed to create a AuditLog.
     */
    data: XOR<AuditLogCreateInput, AuditLogUncheckedCreateInput>
  }

  /**
   * AuditLog createMany
   */
  export type AuditLogCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many AuditLogs.
     */
    data: AuditLogCreateManyInput | AuditLogCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * AuditLog createManyAndReturn
   */
  export type AuditLogCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * The data used to create many AuditLogs.
     */
    data: AuditLogCreateManyInput | AuditLogCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * AuditLog update
   */
  export type AuditLogUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * The data needed to update a AuditLog.
     */
    data: XOR<AuditLogUpdateInput, AuditLogUncheckedUpdateInput>
    /**
     * Choose, which AuditLog to update.
     */
    where: AuditLogWhereUniqueInput
  }

  /**
   * AuditLog updateMany
   */
  export type AuditLogUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update AuditLogs.
     */
    data: XOR<AuditLogUpdateManyMutationInput, AuditLogUncheckedUpdateManyInput>
    /**
     * Filter which AuditLogs to update
     */
    where?: AuditLogWhereInput
    /**
     * Limit how many AuditLogs to update.
     */
    limit?: number
  }

  /**
   * AuditLog updateManyAndReturn
   */
  export type AuditLogUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * The data used to update AuditLogs.
     */
    data: XOR<AuditLogUpdateManyMutationInput, AuditLogUncheckedUpdateManyInput>
    /**
     * Filter which AuditLogs to update
     */
    where?: AuditLogWhereInput
    /**
     * Limit how many AuditLogs to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * AuditLog upsert
   */
  export type AuditLogUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * The filter to search for the AuditLog to update in case it exists.
     */
    where: AuditLogWhereUniqueInput
    /**
     * In case the AuditLog found by the `where` argument doesn't exist, create a new AuditLog with this data.
     */
    create: XOR<AuditLogCreateInput, AuditLogUncheckedCreateInput>
    /**
     * In case the AuditLog was found with the provided `where` argument, update it with this data.
     */
    update: XOR<AuditLogUpdateInput, AuditLogUncheckedUpdateInput>
  }

  /**
   * AuditLog delete
   */
  export type AuditLogDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
    /**
     * Filter which AuditLog to delete.
     */
    where: AuditLogWhereUniqueInput
  }

  /**
   * AuditLog deleteMany
   */
  export type AuditLogDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which AuditLogs to delete
     */
    where?: AuditLogWhereInput
    /**
     * Limit how many AuditLogs to delete.
     */
    limit?: number
  }

  /**
   * AuditLog.user
   */
  export type AuditLog$userArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the User
     */
    select?: UserSelect<ExtArgs> | null
    /**
     * Omit specific fields from the User
     */
    omit?: UserOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: UserInclude<ExtArgs> | null
    where?: UserWhereInput
  }

  /**
   * AuditLog without action
   */
  export type AuditLogDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the AuditLog
     */
    select?: AuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the AuditLog
     */
    omit?: AuditLogOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: AuditLogInclude<ExtArgs> | null
  }


  /**
   * Model SystemSetting
   */

  export type AggregateSystemSetting = {
    _count: SystemSettingCountAggregateOutputType | null
    _min: SystemSettingMinAggregateOutputType | null
    _max: SystemSettingMaxAggregateOutputType | null
  }

  export type SystemSettingMinAggregateOutputType = {
    key: string | null
    updatedAt: Date | null
  }

  export type SystemSettingMaxAggregateOutputType = {
    key: string | null
    updatedAt: Date | null
  }

  export type SystemSettingCountAggregateOutputType = {
    key: number
    value: number
    updatedAt: number
    _all: number
  }


  export type SystemSettingMinAggregateInputType = {
    key?: true
    updatedAt?: true
  }

  export type SystemSettingMaxAggregateInputType = {
    key?: true
    updatedAt?: true
  }

  export type SystemSettingCountAggregateInputType = {
    key?: true
    value?: true
    updatedAt?: true
    _all?: true
  }

  export type SystemSettingAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which SystemSetting to aggregate.
     */
    where?: SystemSettingWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SystemSettings to fetch.
     */
    orderBy?: SystemSettingOrderByWithRelationInput | SystemSettingOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: SystemSettingWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SystemSettings from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SystemSettings.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned SystemSettings
    **/
    _count?: true | SystemSettingCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: SystemSettingMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: SystemSettingMaxAggregateInputType
  }

  export type GetSystemSettingAggregateType<T extends SystemSettingAggregateArgs> = {
        [P in keyof T & keyof AggregateSystemSetting]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateSystemSetting[P]>
      : GetScalarType<T[P], AggregateSystemSetting[P]>
  }




  export type SystemSettingGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: SystemSettingWhereInput
    orderBy?: SystemSettingOrderByWithAggregationInput | SystemSettingOrderByWithAggregationInput[]
    by: SystemSettingScalarFieldEnum[] | SystemSettingScalarFieldEnum
    having?: SystemSettingScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: SystemSettingCountAggregateInputType | true
    _min?: SystemSettingMinAggregateInputType
    _max?: SystemSettingMaxAggregateInputType
  }

  export type SystemSettingGroupByOutputType = {
    key: string
    value: JsonValue
    updatedAt: Date
    _count: SystemSettingCountAggregateOutputType | null
    _min: SystemSettingMinAggregateOutputType | null
    _max: SystemSettingMaxAggregateOutputType | null
  }

  type GetSystemSettingGroupByPayload<T extends SystemSettingGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<SystemSettingGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof SystemSettingGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], SystemSettingGroupByOutputType[P]>
            : GetScalarType<T[P], SystemSettingGroupByOutputType[P]>
        }
      >
    >


  export type SystemSettingSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    key?: boolean
    value?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["systemSetting"]>

  export type SystemSettingSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    key?: boolean
    value?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["systemSetting"]>

  export type SystemSettingSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    key?: boolean
    value?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["systemSetting"]>

  export type SystemSettingSelectScalar = {
    key?: boolean
    value?: boolean
    updatedAt?: boolean
  }

  export type SystemSettingOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"key" | "value" | "updatedAt", ExtArgs["result"]["systemSetting"]>

  export type $SystemSettingPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "SystemSetting"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      key: string
      value: Prisma.JsonValue
      updatedAt: Date
    }, ExtArgs["result"]["systemSetting"]>
    composites: {}
  }

  type SystemSettingGetPayload<S extends boolean | null | undefined | SystemSettingDefaultArgs> = $Result.GetResult<Prisma.$SystemSettingPayload, S>

  type SystemSettingCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<SystemSettingFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: SystemSettingCountAggregateInputType | true
    }

  export interface SystemSettingDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['SystemSetting'], meta: { name: 'SystemSetting' } }
    /**
     * Find zero or one SystemSetting that matches the filter.
     * @param {SystemSettingFindUniqueArgs} args - Arguments to find a SystemSetting
     * @example
     * // Get one SystemSetting
     * const systemSetting = await prisma.systemSetting.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends SystemSettingFindUniqueArgs>(args: SelectSubset<T, SystemSettingFindUniqueArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one SystemSetting that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {SystemSettingFindUniqueOrThrowArgs} args - Arguments to find a SystemSetting
     * @example
     * // Get one SystemSetting
     * const systemSetting = await prisma.systemSetting.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends SystemSettingFindUniqueOrThrowArgs>(args: SelectSubset<T, SystemSettingFindUniqueOrThrowArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first SystemSetting that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingFindFirstArgs} args - Arguments to find a SystemSetting
     * @example
     * // Get one SystemSetting
     * const systemSetting = await prisma.systemSetting.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends SystemSettingFindFirstArgs>(args?: SelectSubset<T, SystemSettingFindFirstArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first SystemSetting that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingFindFirstOrThrowArgs} args - Arguments to find a SystemSetting
     * @example
     * // Get one SystemSetting
     * const systemSetting = await prisma.systemSetting.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends SystemSettingFindFirstOrThrowArgs>(args?: SelectSubset<T, SystemSettingFindFirstOrThrowArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more SystemSettings that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all SystemSettings
     * const systemSettings = await prisma.systemSetting.findMany()
     * 
     * // Get first 10 SystemSettings
     * const systemSettings = await prisma.systemSetting.findMany({ take: 10 })
     * 
     * // Only select the `key`
     * const systemSettingWithKeyOnly = await prisma.systemSetting.findMany({ select: { key: true } })
     * 
     */
    findMany<T extends SystemSettingFindManyArgs>(args?: SelectSubset<T, SystemSettingFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a SystemSetting.
     * @param {SystemSettingCreateArgs} args - Arguments to create a SystemSetting.
     * @example
     * // Create one SystemSetting
     * const SystemSetting = await prisma.systemSetting.create({
     *   data: {
     *     // ... data to create a SystemSetting
     *   }
     * })
     * 
     */
    create<T extends SystemSettingCreateArgs>(args: SelectSubset<T, SystemSettingCreateArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many SystemSettings.
     * @param {SystemSettingCreateManyArgs} args - Arguments to create many SystemSettings.
     * @example
     * // Create many SystemSettings
     * const systemSetting = await prisma.systemSetting.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends SystemSettingCreateManyArgs>(args?: SelectSubset<T, SystemSettingCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many SystemSettings and returns the data saved in the database.
     * @param {SystemSettingCreateManyAndReturnArgs} args - Arguments to create many SystemSettings.
     * @example
     * // Create many SystemSettings
     * const systemSetting = await prisma.systemSetting.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many SystemSettings and only return the `key`
     * const systemSettingWithKeyOnly = await prisma.systemSetting.createManyAndReturn({
     *   select: { key: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends SystemSettingCreateManyAndReturnArgs>(args?: SelectSubset<T, SystemSettingCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a SystemSetting.
     * @param {SystemSettingDeleteArgs} args - Arguments to delete one SystemSetting.
     * @example
     * // Delete one SystemSetting
     * const SystemSetting = await prisma.systemSetting.delete({
     *   where: {
     *     // ... filter to delete one SystemSetting
     *   }
     * })
     * 
     */
    delete<T extends SystemSettingDeleteArgs>(args: SelectSubset<T, SystemSettingDeleteArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one SystemSetting.
     * @param {SystemSettingUpdateArgs} args - Arguments to update one SystemSetting.
     * @example
     * // Update one SystemSetting
     * const systemSetting = await prisma.systemSetting.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends SystemSettingUpdateArgs>(args: SelectSubset<T, SystemSettingUpdateArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more SystemSettings.
     * @param {SystemSettingDeleteManyArgs} args - Arguments to filter SystemSettings to delete.
     * @example
     * // Delete a few SystemSettings
     * const { count } = await prisma.systemSetting.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends SystemSettingDeleteManyArgs>(args?: SelectSubset<T, SystemSettingDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more SystemSettings.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many SystemSettings
     * const systemSetting = await prisma.systemSetting.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends SystemSettingUpdateManyArgs>(args: SelectSubset<T, SystemSettingUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more SystemSettings and returns the data updated in the database.
     * @param {SystemSettingUpdateManyAndReturnArgs} args - Arguments to update many SystemSettings.
     * @example
     * // Update many SystemSettings
     * const systemSetting = await prisma.systemSetting.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more SystemSettings and only return the `key`
     * const systemSettingWithKeyOnly = await prisma.systemSetting.updateManyAndReturn({
     *   select: { key: true },
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    updateManyAndReturn<T extends SystemSettingUpdateManyAndReturnArgs>(args: SelectSubset<T, SystemSettingUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one SystemSetting.
     * @param {SystemSettingUpsertArgs} args - Arguments to update or create a SystemSetting.
     * @example
     * // Update or create a SystemSetting
     * const systemSetting = await prisma.systemSetting.upsert({
     *   create: {
     *     // ... data to create a SystemSetting
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the SystemSetting we want to update
     *   }
     * })
     */
    upsert<T extends SystemSettingUpsertArgs>(args: SelectSubset<T, SystemSettingUpsertArgs<ExtArgs>>): Prisma__SystemSettingClient<$Result.GetResult<Prisma.$SystemSettingPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of SystemSettings.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingCountArgs} args - Arguments to filter SystemSettings to count.
     * @example
     * // Count the number of SystemSettings
     * const count = await prisma.systemSetting.count({
     *   where: {
     *     // ... the filter for the SystemSettings we want to count
     *   }
     * })
    **/
    count<T extends SystemSettingCountArgs>(
      args?: Subset<T, SystemSettingCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], SystemSettingCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a SystemSetting.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
     * @example
     * // Ordered by age ascending
     * // Where email contains prisma.io
     * // Limited to the 10 users
     * const aggregations = await prisma.user.aggregate({
     *   _avg: {
     *     age: true,
     *   },
     *   where: {
     *     email: {
     *       contains: "prisma.io",
     *     },
     *   },
     *   orderBy: {
     *     age: "asc",
     *   },
     *   take: 10,
     * })
    **/
    aggregate<T extends SystemSettingAggregateArgs>(args: Subset<T, SystemSettingAggregateArgs>): Prisma.PrismaPromise<GetSystemSettingAggregateType<T>>

    /**
     * Group by SystemSetting.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {SystemSettingGroupByArgs} args - Group by arguments.
     * @example
     * // Group by city, order by createdAt, get count
     * const result = await prisma.user.groupBy({
     *   by: ['city', 'createdAt'],
     *   orderBy: {
     *     createdAt: true
     *   },
     *   _count: {
     *     _all: true
     *   },
     * })
     * 
    **/
    groupBy<
      T extends SystemSettingGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: SystemSettingGroupByArgs['orderBy'] }
        : { orderBy?: SystemSettingGroupByArgs['orderBy'] },
      OrderFields extends ExcludeUnderscoreKeys<Keys<MaybeTupleToUnion<T['orderBy']>>>,
      ByFields extends MaybeTupleToUnion<T['by']>,
      ByValid extends Has<ByFields, OrderFields>,
      HavingFields extends GetHavingFields<T['having']>,
      HavingValid extends Has<ByFields, HavingFields>,
      ByEmpty extends T['by'] extends never[] ? True : False,
      InputErrors extends ByEmpty extends True
      ? `Error: "by" must not be empty.`
      : HavingValid extends False
      ? {
          [P in HavingFields]: P extends ByFields
            ? never
            : P extends string
            ? `Error: Field "${P}" used in "having" needs to be provided in "by".`
            : [
                Error,
                'Field ',
                P,
                ` in "having" needs to be provided in "by"`,
              ]
        }[HavingFields]
      : 'take' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "take", you also need to provide "orderBy"'
      : 'skip' extends Keys<T>
      ? 'orderBy' extends Keys<T>
        ? ByValid extends True
          ? {}
          : {
              [P in OrderFields]: P extends ByFields
                ? never
                : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
            }[OrderFields]
        : 'Error: If you provide "skip", you also need to provide "orderBy"'
      : ByValid extends True
      ? {}
      : {
          [P in OrderFields]: P extends ByFields
            ? never
            : `Error: Field "${P}" in "orderBy" needs to be provided in "by"`
        }[OrderFields]
    >(args: SubsetIntersection<T, SystemSettingGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetSystemSettingGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the SystemSetting model
   */
  readonly fields: SystemSettingFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for SystemSetting.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__SystemSettingClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    /**
     * Attaches callbacks for the resolution and/or rejection of the Promise.
     * @param onfulfilled The callback to execute when the Promise is resolved.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of which ever callback is executed.
     */
    then<TResult1 = T, TResult2 = never>(onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | undefined | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | undefined | null): $Utils.JsPromise<TResult1 | TResult2>
    /**
     * Attaches a callback for only the rejection of the Promise.
     * @param onrejected The callback to execute when the Promise is rejected.
     * @returns A Promise for the completion of the callback.
     */
    catch<TResult = never>(onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | undefined | null): $Utils.JsPromise<T | TResult>
    /**
     * Attaches a callback that is invoked when the Promise is settled (fulfilled or rejected). The
     * resolved value cannot be modified from the callback.
     * @param onfinally The callback to execute when the Promise is settled (fulfilled or rejected).
     * @returns A Promise for the completion of the callback.
     */
    finally(onfinally?: (() => void) | undefined | null): $Utils.JsPromise<T>
  }




  /**
   * Fields of the SystemSetting model
   */
  interface SystemSettingFieldRefs {
    readonly key: FieldRef<"SystemSetting", 'String'>
    readonly value: FieldRef<"SystemSetting", 'Json'>
    readonly updatedAt: FieldRef<"SystemSetting", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * SystemSetting findUnique
   */
  export type SystemSettingFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * Filter, which SystemSetting to fetch.
     */
    where: SystemSettingWhereUniqueInput
  }

  /**
   * SystemSetting findUniqueOrThrow
   */
  export type SystemSettingFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * Filter, which SystemSetting to fetch.
     */
    where: SystemSettingWhereUniqueInput
  }

  /**
   * SystemSetting findFirst
   */
  export type SystemSettingFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * Filter, which SystemSetting to fetch.
     */
    where?: SystemSettingWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SystemSettings to fetch.
     */
    orderBy?: SystemSettingOrderByWithRelationInput | SystemSettingOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for SystemSettings.
     */
    cursor?: SystemSettingWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SystemSettings from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SystemSettings.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of SystemSettings.
     */
    distinct?: SystemSettingScalarFieldEnum | SystemSettingScalarFieldEnum[]
  }

  /**
   * SystemSetting findFirstOrThrow
   */
  export type SystemSettingFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * Filter, which SystemSetting to fetch.
     */
    where?: SystemSettingWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SystemSettings to fetch.
     */
    orderBy?: SystemSettingOrderByWithRelationInput | SystemSettingOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for SystemSettings.
     */
    cursor?: SystemSettingWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SystemSettings from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SystemSettings.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of SystemSettings.
     */
    distinct?: SystemSettingScalarFieldEnum | SystemSettingScalarFieldEnum[]
  }

  /**
   * SystemSetting findMany
   */
  export type SystemSettingFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * Filter, which SystemSettings to fetch.
     */
    where?: SystemSettingWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of SystemSettings to fetch.
     */
    orderBy?: SystemSettingOrderByWithRelationInput | SystemSettingOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing SystemSettings.
     */
    cursor?: SystemSettingWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` SystemSettings from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` SystemSettings.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of SystemSettings.
     */
    distinct?: SystemSettingScalarFieldEnum | SystemSettingScalarFieldEnum[]
  }

  /**
   * SystemSetting create
   */
  export type SystemSettingCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * The data needed to create a SystemSetting.
     */
    data: XOR<SystemSettingCreateInput, SystemSettingUncheckedCreateInput>
  }

  /**
   * SystemSetting createMany
   */
  export type SystemSettingCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many SystemSettings.
     */
    data: SystemSettingCreateManyInput | SystemSettingCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * SystemSetting createManyAndReturn
   */
  export type SystemSettingCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * The data used to create many SystemSettings.
     */
    data: SystemSettingCreateManyInput | SystemSettingCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * SystemSetting update
   */
  export type SystemSettingUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * The data needed to update a SystemSetting.
     */
    data: XOR<SystemSettingUpdateInput, SystemSettingUncheckedUpdateInput>
    /**
     * Choose, which SystemSetting to update.
     */
    where: SystemSettingWhereUniqueInput
  }

  /**
   * SystemSetting updateMany
   */
  export type SystemSettingUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update SystemSettings.
     */
    data: XOR<SystemSettingUpdateManyMutationInput, SystemSettingUncheckedUpdateManyInput>
    /**
     * Filter which SystemSettings to update
     */
    where?: SystemSettingWhereInput
    /**
     * Limit how many SystemSettings to update.
     */
    limit?: number
  }

  /**
   * SystemSetting updateManyAndReturn
   */
  export type SystemSettingUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * The data used to update SystemSettings.
     */
    data: XOR<SystemSettingUpdateManyMutationInput, SystemSettingUncheckedUpdateManyInput>
    /**
     * Filter which SystemSettings to update
     */
    where?: SystemSettingWhereInput
    /**
     * Limit how many SystemSettings to update.
     */
    limit?: number
  }

  /**
   * SystemSetting upsert
   */
  export type SystemSettingUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * The filter to search for the SystemSetting to update in case it exists.
     */
    where: SystemSettingWhereUniqueInput
    /**
     * In case the SystemSetting found by the `where` argument doesn't exist, create a new SystemSetting with this data.
     */
    create: XOR<SystemSettingCreateInput, SystemSettingUncheckedCreateInput>
    /**
     * In case the SystemSetting was found with the provided `where` argument, update it with this data.
     */
    update: XOR<SystemSettingUpdateInput, SystemSettingUncheckedUpdateInput>
  }

  /**
   * SystemSetting delete
   */
  export type SystemSettingDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
    /**
     * Filter which SystemSetting to delete.
     */
    where: SystemSettingWhereUniqueInput
  }

  /**
   * SystemSetting deleteMany
   */
  export type SystemSettingDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which SystemSettings to delete
     */
    where?: SystemSettingWhereInput
    /**
     * Limit how many SystemSettings to delete.
     */
    limit?: number
  }

  /**
   * SystemSetting without action
   */
  export type SystemSettingDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the SystemSetting
     */
    select?: SystemSettingSelect<ExtArgs> | null
    /**
     * Omit specific fields from the SystemSetting
     */
    omit?: SystemSettingOmit<ExtArgs> | null
  }


  /**
   * Enums
   */

  export const TransactionIsolationLevel: {
    ReadUncommitted: 'ReadUncommitted',
    ReadCommitted: 'ReadCommitted',
    RepeatableRead: 'RepeatableRead',
    Serializable: 'Serializable'
  };

  export type TransactionIsolationLevel = (typeof TransactionIsolationLevel)[keyof typeof TransactionIsolationLevel]


  export const GroupScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    name: 'name',
    description: 'description',
    coverUrl: 'coverUrl',
    eyebrow: 'eyebrow',
    position: 'position',
    featured: 'featured',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type GroupScalarFieldEnum = (typeof GroupScalarFieldEnum)[keyof typeof GroupScalarFieldEnum]


  export const CollectionScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    title: 'title',
    description: 'description',
    coverUrl: 'coverUrl',
    eyebrow: 'eyebrow',
    position: 'position',
    featured: 'featured',
    referenceDate: 'referenceDate',
    kind: 'kind',
    status: 'status',
    publishedAt: 'publishedAt',
    groupId: 'groupId',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type CollectionScalarFieldEnum = (typeof CollectionScalarFieldEnum)[keyof typeof CollectionScalarFieldEnum]


  export const CollectionOnPersonScalarFieldEnum: {
    collectionId: 'collectionId',
    personId: 'personId'
  };

  export type CollectionOnPersonScalarFieldEnum = (typeof CollectionOnPersonScalarFieldEnum)[keyof typeof CollectionOnPersonScalarFieldEnum]


  export const ItemScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    title: 'title',
    description: 'description',
    type: 'type',
    embedUrl: 'embedUrl',
    datePrecision: 'datePrecision',
    dateStart: 'dateStart',
    dateEnd: 'dateEnd',
    rights: 'rights',
    locationState: 'locationState',
    locationCity: 'locationCity',
    status: 'status',
    publishedAt: 'publishedAt',
    eventId: 'eventId',
    peopleText: 'peopleText',
    searchText: 'searchText',
    viewCount: 'viewCount',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type ItemScalarFieldEnum = (typeof ItemScalarFieldEnum)[keyof typeof ItemScalarFieldEnum]


  export const CollectionOnItemScalarFieldEnum: {
    itemId: 'itemId',
    collectionId: 'collectionId',
    position: 'position'
  };

  export type CollectionOnItemScalarFieldEnum = (typeof CollectionOnItemScalarFieldEnum)[keyof typeof CollectionOnItemScalarFieldEnum]


  export const PersonScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    name: 'name',
    biography: 'biography',
    coverUrl: 'coverUrl',
    role: 'role',
    birthDate: 'birthDate',
    deathDate: 'deathDate',
    status: 'status',
    featured: 'featured',
    showCollections: 'showCollections',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type PersonScalarFieldEnum = (typeof PersonScalarFieldEnum)[keyof typeof PersonScalarFieldEnum]


  export const PersonAlbumImageScalarFieldEnum: {
    id: 'id',
    personId: 'personId',
    url: 'url',
    fileName: 'fileName',
    originalName: 'originalName',
    mimeType: 'mimeType',
    sizeBytes: 'sizeBytes',
    checksum: 'checksum',
    caption: 'caption',
    position: 'position',
    createdAt: 'createdAt'
  };

  export type PersonAlbumImageScalarFieldEnum = (typeof PersonAlbumImageScalarFieldEnum)[keyof typeof PersonAlbumImageScalarFieldEnum]


  export const PersonOnItemScalarFieldEnum: {
    itemId: 'itemId',
    personId: 'personId'
  };

  export type PersonOnItemScalarFieldEnum = (typeof PersonOnItemScalarFieldEnum)[keyof typeof PersonOnItemScalarFieldEnum]


  export const EventScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    name: 'name',
    createdAt: 'createdAt'
  };

  export type EventScalarFieldEnum = (typeof EventScalarFieldEnum)[keyof typeof EventScalarFieldEnum]


  export const MediaFileScalarFieldEnum: {
    id: 'id',
    itemId: 'itemId',
    url: 'url',
    fileName: 'fileName',
    originalName: 'originalName',
    mimeType: 'mimeType',
    sizeBytes: 'sizeBytes',
    checksum: 'checksum',
    position: 'position',
    caption: 'caption',
    thumbnailUrl: 'thumbnailUrl',
    createdAt: 'createdAt'
  };

  export type MediaFileScalarFieldEnum = (typeof MediaFileScalarFieldEnum)[keyof typeof MediaFileScalarFieldEnum]


  export const TagScalarFieldEnum: {
    id: 'id',
    slug: 'slug',
    label: 'label'
  };

  export type TagScalarFieldEnum = (typeof TagScalarFieldEnum)[keyof typeof TagScalarFieldEnum]


  export const TagOnItemScalarFieldEnum: {
    itemId: 'itemId',
    tagId: 'tagId'
  };

  export type TagOnItemScalarFieldEnum = (typeof TagOnItemScalarFieldEnum)[keyof typeof TagOnItemScalarFieldEnum]


  export const UserScalarFieldEnum: {
    id: 'id',
    email: 'email',
    name: 'name',
    passwordHash: 'passwordHash',
    role: 'role',
    active: 'active',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type UserScalarFieldEnum = (typeof UserScalarFieldEnum)[keyof typeof UserScalarFieldEnum]


  export const AuditLogScalarFieldEnum: {
    id: 'id',
    userId: 'userId',
    action: 'action',
    entity: 'entity',
    entityId: 'entityId',
    before: 'before',
    after: 'after',
    createdAt: 'createdAt'
  };

  export type AuditLogScalarFieldEnum = (typeof AuditLogScalarFieldEnum)[keyof typeof AuditLogScalarFieldEnum]


  export const SystemSettingScalarFieldEnum: {
    key: 'key',
    value: 'value',
    updatedAt: 'updatedAt'
  };

  export type SystemSettingScalarFieldEnum = (typeof SystemSettingScalarFieldEnum)[keyof typeof SystemSettingScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


  export const NullableJsonNullValueInput: {
    DbNull: typeof DbNull,
    JsonNull: typeof JsonNull
  };

  export type NullableJsonNullValueInput = (typeof NullableJsonNullValueInput)[keyof typeof NullableJsonNullValueInput]


  export const JsonNullValueInput: {
    JsonNull: typeof JsonNull
  };

  export type JsonNullValueInput = (typeof JsonNullValueInput)[keyof typeof JsonNullValueInput]


  export const QueryMode: {
    default: 'default',
    insensitive: 'insensitive'
  };

  export type QueryMode = (typeof QueryMode)[keyof typeof QueryMode]


  export const NullsOrder: {
    first: 'first',
    last: 'last'
  };

  export type NullsOrder = (typeof NullsOrder)[keyof typeof NullsOrder]


  export const JsonNullValueFilter: {
    DbNull: typeof DbNull,
    JsonNull: typeof JsonNull,
    AnyNull: typeof AnyNull
  };

  export type JsonNullValueFilter = (typeof JsonNullValueFilter)[keyof typeof JsonNullValueFilter]


  /**
   * Field references
   */


  /**
   * Reference to a field of type 'String'
   */
  export type StringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String'>
    


  /**
   * Reference to a field of type 'String[]'
   */
  export type ListStringFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'String[]'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'CollectionKind'
   */
  export type EnumCollectionKindFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'CollectionKind'>
    


  /**
   * Reference to a field of type 'CollectionKind[]'
   */
  export type ListEnumCollectionKindFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'CollectionKind[]'>
    


  /**
   * Reference to a field of type 'PublishStatus'
   */
  export type EnumPublishStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'PublishStatus'>
    


  /**
   * Reference to a field of type 'PublishStatus[]'
   */
  export type ListEnumPublishStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'PublishStatus[]'>
    


  /**
   * Reference to a field of type 'MediaType'
   */
  export type EnumMediaTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'MediaType'>
    


  /**
   * Reference to a field of type 'MediaType[]'
   */
  export type ListEnumMediaTypeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'MediaType[]'>
    


  /**
   * Reference to a field of type 'DatePrecision'
   */
  export type EnumDatePrecisionFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DatePrecision'>
    


  /**
   * Reference to a field of type 'DatePrecision[]'
   */
  export type ListEnumDatePrecisionFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DatePrecision[]'>
    


  /**
   * Reference to a field of type 'Role'
   */
  export type EnumRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Role'>
    


  /**
   * Reference to a field of type 'Role[]'
   */
  export type ListEnumRoleFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Role[]'>
    


  /**
   * Reference to a field of type 'Json'
   */
  export type JsonFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Json'>
    


  /**
   * Reference to a field of type 'QueryMode'
   */
  export type EnumQueryModeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'QueryMode'>
    


  /**
   * Reference to a field of type 'Float'
   */
  export type FloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float'>
    


  /**
   * Reference to a field of type 'Float[]'
   */
  export type ListFloatFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Float[]'>
    
  /**
   * Deep Input Types
   */


  export type GroupWhereInput = {
    AND?: GroupWhereInput | GroupWhereInput[]
    OR?: GroupWhereInput[]
    NOT?: GroupWhereInput | GroupWhereInput[]
    id?: StringFilter<"Group"> | string
    slug?: StringFilter<"Group"> | string
    name?: StringFilter<"Group"> | string
    description?: StringNullableFilter<"Group"> | string | null
    coverUrl?: StringNullableFilter<"Group"> | string | null
    eyebrow?: StringNullableFilter<"Group"> | string | null
    position?: IntFilter<"Group"> | number
    featured?: BoolFilter<"Group"> | boolean
    createdAt?: DateTimeFilter<"Group"> | Date | string
    updatedAt?: DateTimeFilter<"Group"> | Date | string
    collections?: CollectionListRelationFilter
  }

  export type GroupOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    description?: SortOrderInput | SortOrder
    coverUrl?: SortOrderInput | SortOrder
    eyebrow?: SortOrderInput | SortOrder
    position?: SortOrder
    featured?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    collections?: CollectionOrderByRelationAggregateInput
  }

  export type GroupWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: GroupWhereInput | GroupWhereInput[]
    OR?: GroupWhereInput[]
    NOT?: GroupWhereInput | GroupWhereInput[]
    name?: StringFilter<"Group"> | string
    description?: StringNullableFilter<"Group"> | string | null
    coverUrl?: StringNullableFilter<"Group"> | string | null
    eyebrow?: StringNullableFilter<"Group"> | string | null
    position?: IntFilter<"Group"> | number
    featured?: BoolFilter<"Group"> | boolean
    createdAt?: DateTimeFilter<"Group"> | Date | string
    updatedAt?: DateTimeFilter<"Group"> | Date | string
    collections?: CollectionListRelationFilter
  }, "id" | "slug">

  export type GroupOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    description?: SortOrderInput | SortOrder
    coverUrl?: SortOrderInput | SortOrder
    eyebrow?: SortOrderInput | SortOrder
    position?: SortOrder
    featured?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: GroupCountOrderByAggregateInput
    _avg?: GroupAvgOrderByAggregateInput
    _max?: GroupMaxOrderByAggregateInput
    _min?: GroupMinOrderByAggregateInput
    _sum?: GroupSumOrderByAggregateInput
  }

  export type GroupScalarWhereWithAggregatesInput = {
    AND?: GroupScalarWhereWithAggregatesInput | GroupScalarWhereWithAggregatesInput[]
    OR?: GroupScalarWhereWithAggregatesInput[]
    NOT?: GroupScalarWhereWithAggregatesInput | GroupScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Group"> | string
    slug?: StringWithAggregatesFilter<"Group"> | string
    name?: StringWithAggregatesFilter<"Group"> | string
    description?: StringNullableWithAggregatesFilter<"Group"> | string | null
    coverUrl?: StringNullableWithAggregatesFilter<"Group"> | string | null
    eyebrow?: StringNullableWithAggregatesFilter<"Group"> | string | null
    position?: IntWithAggregatesFilter<"Group"> | number
    featured?: BoolWithAggregatesFilter<"Group"> | boolean
    createdAt?: DateTimeWithAggregatesFilter<"Group"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Group"> | Date | string
  }

  export type CollectionWhereInput = {
    AND?: CollectionWhereInput | CollectionWhereInput[]
    OR?: CollectionWhereInput[]
    NOT?: CollectionWhereInput | CollectionWhereInput[]
    id?: StringFilter<"Collection"> | string
    slug?: StringFilter<"Collection"> | string
    title?: StringFilter<"Collection"> | string
    description?: StringNullableFilter<"Collection"> | string | null
    coverUrl?: StringNullableFilter<"Collection"> | string | null
    eyebrow?: StringNullableFilter<"Collection"> | string | null
    position?: IntFilter<"Collection"> | number
    featured?: BoolFilter<"Collection"> | boolean
    referenceDate?: DateTimeNullableFilter<"Collection"> | Date | string | null
    kind?: EnumCollectionKindFilter<"Collection"> | $Enums.CollectionKind
    status?: EnumPublishStatusFilter<"Collection"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableFilter<"Collection"> | Date | string | null
    groupId?: StringNullableFilter<"Collection"> | string | null
    createdAt?: DateTimeFilter<"Collection"> | Date | string
    updatedAt?: DateTimeFilter<"Collection"> | Date | string
    group?: XOR<GroupNullableScalarRelationFilter, GroupWhereInput> | null
    items?: CollectionOnItemListRelationFilter
    people?: CollectionOnPersonListRelationFilter
  }

  export type CollectionOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrderInput | SortOrder
    coverUrl?: SortOrderInput | SortOrder
    eyebrow?: SortOrderInput | SortOrder
    position?: SortOrder
    featured?: SortOrder
    referenceDate?: SortOrderInput | SortOrder
    kind?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrderInput | SortOrder
    groupId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    group?: GroupOrderByWithRelationInput
    items?: CollectionOnItemOrderByRelationAggregateInput
    people?: CollectionOnPersonOrderByRelationAggregateInput
  }

  export type CollectionWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: CollectionWhereInput | CollectionWhereInput[]
    OR?: CollectionWhereInput[]
    NOT?: CollectionWhereInput | CollectionWhereInput[]
    title?: StringFilter<"Collection"> | string
    description?: StringNullableFilter<"Collection"> | string | null
    coverUrl?: StringNullableFilter<"Collection"> | string | null
    eyebrow?: StringNullableFilter<"Collection"> | string | null
    position?: IntFilter<"Collection"> | number
    featured?: BoolFilter<"Collection"> | boolean
    referenceDate?: DateTimeNullableFilter<"Collection"> | Date | string | null
    kind?: EnumCollectionKindFilter<"Collection"> | $Enums.CollectionKind
    status?: EnumPublishStatusFilter<"Collection"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableFilter<"Collection"> | Date | string | null
    groupId?: StringNullableFilter<"Collection"> | string | null
    createdAt?: DateTimeFilter<"Collection"> | Date | string
    updatedAt?: DateTimeFilter<"Collection"> | Date | string
    group?: XOR<GroupNullableScalarRelationFilter, GroupWhereInput> | null
    items?: CollectionOnItemListRelationFilter
    people?: CollectionOnPersonListRelationFilter
  }, "id" | "slug">

  export type CollectionOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrderInput | SortOrder
    coverUrl?: SortOrderInput | SortOrder
    eyebrow?: SortOrderInput | SortOrder
    position?: SortOrder
    featured?: SortOrder
    referenceDate?: SortOrderInput | SortOrder
    kind?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrderInput | SortOrder
    groupId?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: CollectionCountOrderByAggregateInput
    _avg?: CollectionAvgOrderByAggregateInput
    _max?: CollectionMaxOrderByAggregateInput
    _min?: CollectionMinOrderByAggregateInput
    _sum?: CollectionSumOrderByAggregateInput
  }

  export type CollectionScalarWhereWithAggregatesInput = {
    AND?: CollectionScalarWhereWithAggregatesInput | CollectionScalarWhereWithAggregatesInput[]
    OR?: CollectionScalarWhereWithAggregatesInput[]
    NOT?: CollectionScalarWhereWithAggregatesInput | CollectionScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Collection"> | string
    slug?: StringWithAggregatesFilter<"Collection"> | string
    title?: StringWithAggregatesFilter<"Collection"> | string
    description?: StringNullableWithAggregatesFilter<"Collection"> | string | null
    coverUrl?: StringNullableWithAggregatesFilter<"Collection"> | string | null
    eyebrow?: StringNullableWithAggregatesFilter<"Collection"> | string | null
    position?: IntWithAggregatesFilter<"Collection"> | number
    featured?: BoolWithAggregatesFilter<"Collection"> | boolean
    referenceDate?: DateTimeNullableWithAggregatesFilter<"Collection"> | Date | string | null
    kind?: EnumCollectionKindWithAggregatesFilter<"Collection"> | $Enums.CollectionKind
    status?: EnumPublishStatusWithAggregatesFilter<"Collection"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableWithAggregatesFilter<"Collection"> | Date | string | null
    groupId?: StringNullableWithAggregatesFilter<"Collection"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Collection"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Collection"> | Date | string
  }

  export type CollectionOnPersonWhereInput = {
    AND?: CollectionOnPersonWhereInput | CollectionOnPersonWhereInput[]
    OR?: CollectionOnPersonWhereInput[]
    NOT?: CollectionOnPersonWhereInput | CollectionOnPersonWhereInput[]
    collectionId?: StringFilter<"CollectionOnPerson"> | string
    personId?: StringFilter<"CollectionOnPerson"> | string
    collection?: XOR<CollectionScalarRelationFilter, CollectionWhereInput>
    person?: XOR<PersonScalarRelationFilter, PersonWhereInput>
  }

  export type CollectionOnPersonOrderByWithRelationInput = {
    collectionId?: SortOrder
    personId?: SortOrder
    collection?: CollectionOrderByWithRelationInput
    person?: PersonOrderByWithRelationInput
  }

  export type CollectionOnPersonWhereUniqueInput = Prisma.AtLeast<{
    collectionId_personId?: CollectionOnPersonCollectionIdPersonIdCompoundUniqueInput
    AND?: CollectionOnPersonWhereInput | CollectionOnPersonWhereInput[]
    OR?: CollectionOnPersonWhereInput[]
    NOT?: CollectionOnPersonWhereInput | CollectionOnPersonWhereInput[]
    collectionId?: StringFilter<"CollectionOnPerson"> | string
    personId?: StringFilter<"CollectionOnPerson"> | string
    collection?: XOR<CollectionScalarRelationFilter, CollectionWhereInput>
    person?: XOR<PersonScalarRelationFilter, PersonWhereInput>
  }, "collectionId_personId">

  export type CollectionOnPersonOrderByWithAggregationInput = {
    collectionId?: SortOrder
    personId?: SortOrder
    _count?: CollectionOnPersonCountOrderByAggregateInput
    _max?: CollectionOnPersonMaxOrderByAggregateInput
    _min?: CollectionOnPersonMinOrderByAggregateInput
  }

  export type CollectionOnPersonScalarWhereWithAggregatesInput = {
    AND?: CollectionOnPersonScalarWhereWithAggregatesInput | CollectionOnPersonScalarWhereWithAggregatesInput[]
    OR?: CollectionOnPersonScalarWhereWithAggregatesInput[]
    NOT?: CollectionOnPersonScalarWhereWithAggregatesInput | CollectionOnPersonScalarWhereWithAggregatesInput[]
    collectionId?: StringWithAggregatesFilter<"CollectionOnPerson"> | string
    personId?: StringWithAggregatesFilter<"CollectionOnPerson"> | string
  }

  export type ItemWhereInput = {
    AND?: ItemWhereInput | ItemWhereInput[]
    OR?: ItemWhereInput[]
    NOT?: ItemWhereInput | ItemWhereInput[]
    id?: StringFilter<"Item"> | string
    slug?: StringFilter<"Item"> | string
    title?: StringFilter<"Item"> | string
    description?: StringNullableFilter<"Item"> | string | null
    type?: EnumMediaTypeFilter<"Item"> | $Enums.MediaType
    embedUrl?: StringNullableFilter<"Item"> | string | null
    datePrecision?: EnumDatePrecisionNullableFilter<"Item"> | $Enums.DatePrecision | null
    dateStart?: DateTimeNullableFilter<"Item"> | Date | string | null
    dateEnd?: DateTimeNullableFilter<"Item"> | Date | string | null
    rights?: StringNullableFilter<"Item"> | string | null
    locationState?: StringNullableFilter<"Item"> | string | null
    locationCity?: StringNullableFilter<"Item"> | string | null
    status?: EnumPublishStatusFilter<"Item"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableFilter<"Item"> | Date | string | null
    eventId?: StringNullableFilter<"Item"> | string | null
    peopleText?: StringNullableFilter<"Item"> | string | null
    searchText?: StringNullableFilter<"Item"> | string | null
    viewCount?: IntFilter<"Item"> | number
    createdAt?: DateTimeFilter<"Item"> | Date | string
    updatedAt?: DateTimeFilter<"Item"> | Date | string
    event?: XOR<EventNullableScalarRelationFilter, EventWhereInput> | null
    collections?: CollectionOnItemListRelationFilter
    people?: PersonOnItemListRelationFilter
    files?: MediaFileListRelationFilter
    tags?: TagOnItemListRelationFilter
  }

  export type ItemOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrderInput | SortOrder
    type?: SortOrder
    embedUrl?: SortOrderInput | SortOrder
    datePrecision?: SortOrderInput | SortOrder
    dateStart?: SortOrderInput | SortOrder
    dateEnd?: SortOrderInput | SortOrder
    rights?: SortOrderInput | SortOrder
    locationState?: SortOrderInput | SortOrder
    locationCity?: SortOrderInput | SortOrder
    status?: SortOrder
    publishedAt?: SortOrderInput | SortOrder
    eventId?: SortOrderInput | SortOrder
    peopleText?: SortOrderInput | SortOrder
    searchText?: SortOrderInput | SortOrder
    viewCount?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    event?: EventOrderByWithRelationInput
    collections?: CollectionOnItemOrderByRelationAggregateInput
    people?: PersonOnItemOrderByRelationAggregateInput
    files?: MediaFileOrderByRelationAggregateInput
    tags?: TagOnItemOrderByRelationAggregateInput
  }

  export type ItemWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: ItemWhereInput | ItemWhereInput[]
    OR?: ItemWhereInput[]
    NOT?: ItemWhereInput | ItemWhereInput[]
    title?: StringFilter<"Item"> | string
    description?: StringNullableFilter<"Item"> | string | null
    type?: EnumMediaTypeFilter<"Item"> | $Enums.MediaType
    embedUrl?: StringNullableFilter<"Item"> | string | null
    datePrecision?: EnumDatePrecisionNullableFilter<"Item"> | $Enums.DatePrecision | null
    dateStart?: DateTimeNullableFilter<"Item"> | Date | string | null
    dateEnd?: DateTimeNullableFilter<"Item"> | Date | string | null
    rights?: StringNullableFilter<"Item"> | string | null
    locationState?: StringNullableFilter<"Item"> | string | null
    locationCity?: StringNullableFilter<"Item"> | string | null
    status?: EnumPublishStatusFilter<"Item"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableFilter<"Item"> | Date | string | null
    eventId?: StringNullableFilter<"Item"> | string | null
    peopleText?: StringNullableFilter<"Item"> | string | null
    searchText?: StringNullableFilter<"Item"> | string | null
    viewCount?: IntFilter<"Item"> | number
    createdAt?: DateTimeFilter<"Item"> | Date | string
    updatedAt?: DateTimeFilter<"Item"> | Date | string
    event?: XOR<EventNullableScalarRelationFilter, EventWhereInput> | null
    collections?: CollectionOnItemListRelationFilter
    people?: PersonOnItemListRelationFilter
    files?: MediaFileListRelationFilter
    tags?: TagOnItemListRelationFilter
  }, "id" | "slug">

  export type ItemOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrderInput | SortOrder
    type?: SortOrder
    embedUrl?: SortOrderInput | SortOrder
    datePrecision?: SortOrderInput | SortOrder
    dateStart?: SortOrderInput | SortOrder
    dateEnd?: SortOrderInput | SortOrder
    rights?: SortOrderInput | SortOrder
    locationState?: SortOrderInput | SortOrder
    locationCity?: SortOrderInput | SortOrder
    status?: SortOrder
    publishedAt?: SortOrderInput | SortOrder
    eventId?: SortOrderInput | SortOrder
    peopleText?: SortOrderInput | SortOrder
    searchText?: SortOrderInput | SortOrder
    viewCount?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: ItemCountOrderByAggregateInput
    _avg?: ItemAvgOrderByAggregateInput
    _max?: ItemMaxOrderByAggregateInput
    _min?: ItemMinOrderByAggregateInput
    _sum?: ItemSumOrderByAggregateInput
  }

  export type ItemScalarWhereWithAggregatesInput = {
    AND?: ItemScalarWhereWithAggregatesInput | ItemScalarWhereWithAggregatesInput[]
    OR?: ItemScalarWhereWithAggregatesInput[]
    NOT?: ItemScalarWhereWithAggregatesInput | ItemScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Item"> | string
    slug?: StringWithAggregatesFilter<"Item"> | string
    title?: StringWithAggregatesFilter<"Item"> | string
    description?: StringNullableWithAggregatesFilter<"Item"> | string | null
    type?: EnumMediaTypeWithAggregatesFilter<"Item"> | $Enums.MediaType
    embedUrl?: StringNullableWithAggregatesFilter<"Item"> | string | null
    datePrecision?: EnumDatePrecisionNullableWithAggregatesFilter<"Item"> | $Enums.DatePrecision | null
    dateStart?: DateTimeNullableWithAggregatesFilter<"Item"> | Date | string | null
    dateEnd?: DateTimeNullableWithAggregatesFilter<"Item"> | Date | string | null
    rights?: StringNullableWithAggregatesFilter<"Item"> | string | null
    locationState?: StringNullableWithAggregatesFilter<"Item"> | string | null
    locationCity?: StringNullableWithAggregatesFilter<"Item"> | string | null
    status?: EnumPublishStatusWithAggregatesFilter<"Item"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableWithAggregatesFilter<"Item"> | Date | string | null
    eventId?: StringNullableWithAggregatesFilter<"Item"> | string | null
    peopleText?: StringNullableWithAggregatesFilter<"Item"> | string | null
    searchText?: StringNullableWithAggregatesFilter<"Item"> | string | null
    viewCount?: IntWithAggregatesFilter<"Item"> | number
    createdAt?: DateTimeWithAggregatesFilter<"Item"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Item"> | Date | string
  }

  export type CollectionOnItemWhereInput = {
    AND?: CollectionOnItemWhereInput | CollectionOnItemWhereInput[]
    OR?: CollectionOnItemWhereInput[]
    NOT?: CollectionOnItemWhereInput | CollectionOnItemWhereInput[]
    itemId?: StringFilter<"CollectionOnItem"> | string
    collectionId?: StringFilter<"CollectionOnItem"> | string
    position?: IntFilter<"CollectionOnItem"> | number
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
    collection?: XOR<CollectionScalarRelationFilter, CollectionWhereInput>
  }

  export type CollectionOnItemOrderByWithRelationInput = {
    itemId?: SortOrder
    collectionId?: SortOrder
    position?: SortOrder
    item?: ItemOrderByWithRelationInput
    collection?: CollectionOrderByWithRelationInput
  }

  export type CollectionOnItemWhereUniqueInput = Prisma.AtLeast<{
    itemId_collectionId?: CollectionOnItemItemIdCollectionIdCompoundUniqueInput
    AND?: CollectionOnItemWhereInput | CollectionOnItemWhereInput[]
    OR?: CollectionOnItemWhereInput[]
    NOT?: CollectionOnItemWhereInput | CollectionOnItemWhereInput[]
    itemId?: StringFilter<"CollectionOnItem"> | string
    collectionId?: StringFilter<"CollectionOnItem"> | string
    position?: IntFilter<"CollectionOnItem"> | number
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
    collection?: XOR<CollectionScalarRelationFilter, CollectionWhereInput>
  }, "itemId_collectionId">

  export type CollectionOnItemOrderByWithAggregationInput = {
    itemId?: SortOrder
    collectionId?: SortOrder
    position?: SortOrder
    _count?: CollectionOnItemCountOrderByAggregateInput
    _avg?: CollectionOnItemAvgOrderByAggregateInput
    _max?: CollectionOnItemMaxOrderByAggregateInput
    _min?: CollectionOnItemMinOrderByAggregateInput
    _sum?: CollectionOnItemSumOrderByAggregateInput
  }

  export type CollectionOnItemScalarWhereWithAggregatesInput = {
    AND?: CollectionOnItemScalarWhereWithAggregatesInput | CollectionOnItemScalarWhereWithAggregatesInput[]
    OR?: CollectionOnItemScalarWhereWithAggregatesInput[]
    NOT?: CollectionOnItemScalarWhereWithAggregatesInput | CollectionOnItemScalarWhereWithAggregatesInput[]
    itemId?: StringWithAggregatesFilter<"CollectionOnItem"> | string
    collectionId?: StringWithAggregatesFilter<"CollectionOnItem"> | string
    position?: IntWithAggregatesFilter<"CollectionOnItem"> | number
  }

  export type PersonWhereInput = {
    AND?: PersonWhereInput | PersonWhereInput[]
    OR?: PersonWhereInput[]
    NOT?: PersonWhereInput | PersonWhereInput[]
    id?: StringFilter<"Person"> | string
    slug?: StringFilter<"Person"> | string
    name?: StringFilter<"Person"> | string
    biography?: StringNullableFilter<"Person"> | string | null
    coverUrl?: StringNullableFilter<"Person"> | string | null
    role?: StringNullableFilter<"Person"> | string | null
    birthDate?: DateTimeNullableFilter<"Person"> | Date | string | null
    deathDate?: DateTimeNullableFilter<"Person"> | Date | string | null
    status?: EnumPublishStatusFilter<"Person"> | $Enums.PublishStatus
    featured?: BoolFilter<"Person"> | boolean
    showCollections?: BoolFilter<"Person"> | boolean
    createdAt?: DateTimeFilter<"Person"> | Date | string
    updatedAt?: DateTimeFilter<"Person"> | Date | string
    items?: PersonOnItemListRelationFilter
    albumImages?: PersonAlbumImageListRelationFilter
    collections?: CollectionOnPersonListRelationFilter
  }

  export type PersonOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    biography?: SortOrderInput | SortOrder
    coverUrl?: SortOrderInput | SortOrder
    role?: SortOrderInput | SortOrder
    birthDate?: SortOrderInput | SortOrder
    deathDate?: SortOrderInput | SortOrder
    status?: SortOrder
    featured?: SortOrder
    showCollections?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    items?: PersonOnItemOrderByRelationAggregateInput
    albumImages?: PersonAlbumImageOrderByRelationAggregateInput
    collections?: CollectionOnPersonOrderByRelationAggregateInput
  }

  export type PersonWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: PersonWhereInput | PersonWhereInput[]
    OR?: PersonWhereInput[]
    NOT?: PersonWhereInput | PersonWhereInput[]
    name?: StringFilter<"Person"> | string
    biography?: StringNullableFilter<"Person"> | string | null
    coverUrl?: StringNullableFilter<"Person"> | string | null
    role?: StringNullableFilter<"Person"> | string | null
    birthDate?: DateTimeNullableFilter<"Person"> | Date | string | null
    deathDate?: DateTimeNullableFilter<"Person"> | Date | string | null
    status?: EnumPublishStatusFilter<"Person"> | $Enums.PublishStatus
    featured?: BoolFilter<"Person"> | boolean
    showCollections?: BoolFilter<"Person"> | boolean
    createdAt?: DateTimeFilter<"Person"> | Date | string
    updatedAt?: DateTimeFilter<"Person"> | Date | string
    items?: PersonOnItemListRelationFilter
    albumImages?: PersonAlbumImageListRelationFilter
    collections?: CollectionOnPersonListRelationFilter
  }, "id" | "slug">

  export type PersonOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    biography?: SortOrderInput | SortOrder
    coverUrl?: SortOrderInput | SortOrder
    role?: SortOrderInput | SortOrder
    birthDate?: SortOrderInput | SortOrder
    deathDate?: SortOrderInput | SortOrder
    status?: SortOrder
    featured?: SortOrder
    showCollections?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: PersonCountOrderByAggregateInput
    _max?: PersonMaxOrderByAggregateInput
    _min?: PersonMinOrderByAggregateInput
  }

  export type PersonScalarWhereWithAggregatesInput = {
    AND?: PersonScalarWhereWithAggregatesInput | PersonScalarWhereWithAggregatesInput[]
    OR?: PersonScalarWhereWithAggregatesInput[]
    NOT?: PersonScalarWhereWithAggregatesInput | PersonScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Person"> | string
    slug?: StringWithAggregatesFilter<"Person"> | string
    name?: StringWithAggregatesFilter<"Person"> | string
    biography?: StringNullableWithAggregatesFilter<"Person"> | string | null
    coverUrl?: StringNullableWithAggregatesFilter<"Person"> | string | null
    role?: StringNullableWithAggregatesFilter<"Person"> | string | null
    birthDate?: DateTimeNullableWithAggregatesFilter<"Person"> | Date | string | null
    deathDate?: DateTimeNullableWithAggregatesFilter<"Person"> | Date | string | null
    status?: EnumPublishStatusWithAggregatesFilter<"Person"> | $Enums.PublishStatus
    featured?: BoolWithAggregatesFilter<"Person"> | boolean
    showCollections?: BoolWithAggregatesFilter<"Person"> | boolean
    createdAt?: DateTimeWithAggregatesFilter<"Person"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Person"> | Date | string
  }

  export type PersonAlbumImageWhereInput = {
    AND?: PersonAlbumImageWhereInput | PersonAlbumImageWhereInput[]
    OR?: PersonAlbumImageWhereInput[]
    NOT?: PersonAlbumImageWhereInput | PersonAlbumImageWhereInput[]
    id?: StringFilter<"PersonAlbumImage"> | string
    personId?: StringFilter<"PersonAlbumImage"> | string
    url?: StringFilter<"PersonAlbumImage"> | string
    fileName?: StringNullableFilter<"PersonAlbumImage"> | string | null
    originalName?: StringNullableFilter<"PersonAlbumImage"> | string | null
    mimeType?: StringNullableFilter<"PersonAlbumImage"> | string | null
    sizeBytes?: IntNullableFilter<"PersonAlbumImage"> | number | null
    checksum?: StringNullableFilter<"PersonAlbumImage"> | string | null
    caption?: StringNullableFilter<"PersonAlbumImage"> | string | null
    position?: IntFilter<"PersonAlbumImage"> | number
    createdAt?: DateTimeFilter<"PersonAlbumImage"> | Date | string
    person?: XOR<PersonScalarRelationFilter, PersonWhereInput>
  }

  export type PersonAlbumImageOrderByWithRelationInput = {
    id?: SortOrder
    personId?: SortOrder
    url?: SortOrder
    fileName?: SortOrderInput | SortOrder
    originalName?: SortOrderInput | SortOrder
    mimeType?: SortOrderInput | SortOrder
    sizeBytes?: SortOrderInput | SortOrder
    checksum?: SortOrderInput | SortOrder
    caption?: SortOrderInput | SortOrder
    position?: SortOrder
    createdAt?: SortOrder
    person?: PersonOrderByWithRelationInput
  }

  export type PersonAlbumImageWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: PersonAlbumImageWhereInput | PersonAlbumImageWhereInput[]
    OR?: PersonAlbumImageWhereInput[]
    NOT?: PersonAlbumImageWhereInput | PersonAlbumImageWhereInput[]
    personId?: StringFilter<"PersonAlbumImage"> | string
    url?: StringFilter<"PersonAlbumImage"> | string
    fileName?: StringNullableFilter<"PersonAlbumImage"> | string | null
    originalName?: StringNullableFilter<"PersonAlbumImage"> | string | null
    mimeType?: StringNullableFilter<"PersonAlbumImage"> | string | null
    sizeBytes?: IntNullableFilter<"PersonAlbumImage"> | number | null
    checksum?: StringNullableFilter<"PersonAlbumImage"> | string | null
    caption?: StringNullableFilter<"PersonAlbumImage"> | string | null
    position?: IntFilter<"PersonAlbumImage"> | number
    createdAt?: DateTimeFilter<"PersonAlbumImage"> | Date | string
    person?: XOR<PersonScalarRelationFilter, PersonWhereInput>
  }, "id">

  export type PersonAlbumImageOrderByWithAggregationInput = {
    id?: SortOrder
    personId?: SortOrder
    url?: SortOrder
    fileName?: SortOrderInput | SortOrder
    originalName?: SortOrderInput | SortOrder
    mimeType?: SortOrderInput | SortOrder
    sizeBytes?: SortOrderInput | SortOrder
    checksum?: SortOrderInput | SortOrder
    caption?: SortOrderInput | SortOrder
    position?: SortOrder
    createdAt?: SortOrder
    _count?: PersonAlbumImageCountOrderByAggregateInput
    _avg?: PersonAlbumImageAvgOrderByAggregateInput
    _max?: PersonAlbumImageMaxOrderByAggregateInput
    _min?: PersonAlbumImageMinOrderByAggregateInput
    _sum?: PersonAlbumImageSumOrderByAggregateInput
  }

  export type PersonAlbumImageScalarWhereWithAggregatesInput = {
    AND?: PersonAlbumImageScalarWhereWithAggregatesInput | PersonAlbumImageScalarWhereWithAggregatesInput[]
    OR?: PersonAlbumImageScalarWhereWithAggregatesInput[]
    NOT?: PersonAlbumImageScalarWhereWithAggregatesInput | PersonAlbumImageScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"PersonAlbumImage"> | string
    personId?: StringWithAggregatesFilter<"PersonAlbumImage"> | string
    url?: StringWithAggregatesFilter<"PersonAlbumImage"> | string
    fileName?: StringNullableWithAggregatesFilter<"PersonAlbumImage"> | string | null
    originalName?: StringNullableWithAggregatesFilter<"PersonAlbumImage"> | string | null
    mimeType?: StringNullableWithAggregatesFilter<"PersonAlbumImage"> | string | null
    sizeBytes?: IntNullableWithAggregatesFilter<"PersonAlbumImage"> | number | null
    checksum?: StringNullableWithAggregatesFilter<"PersonAlbumImage"> | string | null
    caption?: StringNullableWithAggregatesFilter<"PersonAlbumImage"> | string | null
    position?: IntWithAggregatesFilter<"PersonAlbumImage"> | number
    createdAt?: DateTimeWithAggregatesFilter<"PersonAlbumImage"> | Date | string
  }

  export type PersonOnItemWhereInput = {
    AND?: PersonOnItemWhereInput | PersonOnItemWhereInput[]
    OR?: PersonOnItemWhereInput[]
    NOT?: PersonOnItemWhereInput | PersonOnItemWhereInput[]
    itemId?: StringFilter<"PersonOnItem"> | string
    personId?: StringFilter<"PersonOnItem"> | string
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
    person?: XOR<PersonScalarRelationFilter, PersonWhereInput>
  }

  export type PersonOnItemOrderByWithRelationInput = {
    itemId?: SortOrder
    personId?: SortOrder
    item?: ItemOrderByWithRelationInput
    person?: PersonOrderByWithRelationInput
  }

  export type PersonOnItemWhereUniqueInput = Prisma.AtLeast<{
    itemId_personId?: PersonOnItemItemIdPersonIdCompoundUniqueInput
    AND?: PersonOnItemWhereInput | PersonOnItemWhereInput[]
    OR?: PersonOnItemWhereInput[]
    NOT?: PersonOnItemWhereInput | PersonOnItemWhereInput[]
    itemId?: StringFilter<"PersonOnItem"> | string
    personId?: StringFilter<"PersonOnItem"> | string
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
    person?: XOR<PersonScalarRelationFilter, PersonWhereInput>
  }, "itemId_personId">

  export type PersonOnItemOrderByWithAggregationInput = {
    itemId?: SortOrder
    personId?: SortOrder
    _count?: PersonOnItemCountOrderByAggregateInput
    _max?: PersonOnItemMaxOrderByAggregateInput
    _min?: PersonOnItemMinOrderByAggregateInput
  }

  export type PersonOnItemScalarWhereWithAggregatesInput = {
    AND?: PersonOnItemScalarWhereWithAggregatesInput | PersonOnItemScalarWhereWithAggregatesInput[]
    OR?: PersonOnItemScalarWhereWithAggregatesInput[]
    NOT?: PersonOnItemScalarWhereWithAggregatesInput | PersonOnItemScalarWhereWithAggregatesInput[]
    itemId?: StringWithAggregatesFilter<"PersonOnItem"> | string
    personId?: StringWithAggregatesFilter<"PersonOnItem"> | string
  }

  export type EventWhereInput = {
    AND?: EventWhereInput | EventWhereInput[]
    OR?: EventWhereInput[]
    NOT?: EventWhereInput | EventWhereInput[]
    id?: StringFilter<"Event"> | string
    slug?: StringFilter<"Event"> | string
    name?: StringFilter<"Event"> | string
    createdAt?: DateTimeFilter<"Event"> | Date | string
    items?: ItemListRelationFilter
  }

  export type EventOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    createdAt?: SortOrder
    items?: ItemOrderByRelationAggregateInput
  }

  export type EventWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: EventWhereInput | EventWhereInput[]
    OR?: EventWhereInput[]
    NOT?: EventWhereInput | EventWhereInput[]
    name?: StringFilter<"Event"> | string
    createdAt?: DateTimeFilter<"Event"> | Date | string
    items?: ItemListRelationFilter
  }, "id" | "slug">

  export type EventOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    createdAt?: SortOrder
    _count?: EventCountOrderByAggregateInput
    _max?: EventMaxOrderByAggregateInput
    _min?: EventMinOrderByAggregateInput
  }

  export type EventScalarWhereWithAggregatesInput = {
    AND?: EventScalarWhereWithAggregatesInput | EventScalarWhereWithAggregatesInput[]
    OR?: EventScalarWhereWithAggregatesInput[]
    NOT?: EventScalarWhereWithAggregatesInput | EventScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Event"> | string
    slug?: StringWithAggregatesFilter<"Event"> | string
    name?: StringWithAggregatesFilter<"Event"> | string
    createdAt?: DateTimeWithAggregatesFilter<"Event"> | Date | string
  }

  export type MediaFileWhereInput = {
    AND?: MediaFileWhereInput | MediaFileWhereInput[]
    OR?: MediaFileWhereInput[]
    NOT?: MediaFileWhereInput | MediaFileWhereInput[]
    id?: StringFilter<"MediaFile"> | string
    itemId?: StringFilter<"MediaFile"> | string
    url?: StringFilter<"MediaFile"> | string
    fileName?: StringFilter<"MediaFile"> | string
    originalName?: StringNullableFilter<"MediaFile"> | string | null
    mimeType?: StringFilter<"MediaFile"> | string
    sizeBytes?: IntNullableFilter<"MediaFile"> | number | null
    checksum?: StringNullableFilter<"MediaFile"> | string | null
    position?: IntFilter<"MediaFile"> | number
    caption?: StringNullableFilter<"MediaFile"> | string | null
    thumbnailUrl?: StringNullableFilter<"MediaFile"> | string | null
    createdAt?: DateTimeFilter<"MediaFile"> | Date | string
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
  }

  export type MediaFileOrderByWithRelationInput = {
    id?: SortOrder
    itemId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrderInput | SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrderInput | SortOrder
    checksum?: SortOrderInput | SortOrder
    position?: SortOrder
    caption?: SortOrderInput | SortOrder
    thumbnailUrl?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    item?: ItemOrderByWithRelationInput
  }

  export type MediaFileWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: MediaFileWhereInput | MediaFileWhereInput[]
    OR?: MediaFileWhereInput[]
    NOT?: MediaFileWhereInput | MediaFileWhereInput[]
    itemId?: StringFilter<"MediaFile"> | string
    url?: StringFilter<"MediaFile"> | string
    fileName?: StringFilter<"MediaFile"> | string
    originalName?: StringNullableFilter<"MediaFile"> | string | null
    mimeType?: StringFilter<"MediaFile"> | string
    sizeBytes?: IntNullableFilter<"MediaFile"> | number | null
    checksum?: StringNullableFilter<"MediaFile"> | string | null
    position?: IntFilter<"MediaFile"> | number
    caption?: StringNullableFilter<"MediaFile"> | string | null
    thumbnailUrl?: StringNullableFilter<"MediaFile"> | string | null
    createdAt?: DateTimeFilter<"MediaFile"> | Date | string
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
  }, "id">

  export type MediaFileOrderByWithAggregationInput = {
    id?: SortOrder
    itemId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrderInput | SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrderInput | SortOrder
    checksum?: SortOrderInput | SortOrder
    position?: SortOrder
    caption?: SortOrderInput | SortOrder
    thumbnailUrl?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: MediaFileCountOrderByAggregateInput
    _avg?: MediaFileAvgOrderByAggregateInput
    _max?: MediaFileMaxOrderByAggregateInput
    _min?: MediaFileMinOrderByAggregateInput
    _sum?: MediaFileSumOrderByAggregateInput
  }

  export type MediaFileScalarWhereWithAggregatesInput = {
    AND?: MediaFileScalarWhereWithAggregatesInput | MediaFileScalarWhereWithAggregatesInput[]
    OR?: MediaFileScalarWhereWithAggregatesInput[]
    NOT?: MediaFileScalarWhereWithAggregatesInput | MediaFileScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"MediaFile"> | string
    itemId?: StringWithAggregatesFilter<"MediaFile"> | string
    url?: StringWithAggregatesFilter<"MediaFile"> | string
    fileName?: StringWithAggregatesFilter<"MediaFile"> | string
    originalName?: StringNullableWithAggregatesFilter<"MediaFile"> | string | null
    mimeType?: StringWithAggregatesFilter<"MediaFile"> | string
    sizeBytes?: IntNullableWithAggregatesFilter<"MediaFile"> | number | null
    checksum?: StringNullableWithAggregatesFilter<"MediaFile"> | string | null
    position?: IntWithAggregatesFilter<"MediaFile"> | number
    caption?: StringNullableWithAggregatesFilter<"MediaFile"> | string | null
    thumbnailUrl?: StringNullableWithAggregatesFilter<"MediaFile"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"MediaFile"> | Date | string
  }

  export type TagWhereInput = {
    AND?: TagWhereInput | TagWhereInput[]
    OR?: TagWhereInput[]
    NOT?: TagWhereInput | TagWhereInput[]
    id?: StringFilter<"Tag"> | string
    slug?: StringFilter<"Tag"> | string
    label?: StringFilter<"Tag"> | string
    items?: TagOnItemListRelationFilter
  }

  export type TagOrderByWithRelationInput = {
    id?: SortOrder
    slug?: SortOrder
    label?: SortOrder
    items?: TagOnItemOrderByRelationAggregateInput
  }

  export type TagWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: TagWhereInput | TagWhereInput[]
    OR?: TagWhereInput[]
    NOT?: TagWhereInput | TagWhereInput[]
    label?: StringFilter<"Tag"> | string
    items?: TagOnItemListRelationFilter
  }, "id" | "slug">

  export type TagOrderByWithAggregationInput = {
    id?: SortOrder
    slug?: SortOrder
    label?: SortOrder
    _count?: TagCountOrderByAggregateInput
    _max?: TagMaxOrderByAggregateInput
    _min?: TagMinOrderByAggregateInput
  }

  export type TagScalarWhereWithAggregatesInput = {
    AND?: TagScalarWhereWithAggregatesInput | TagScalarWhereWithAggregatesInput[]
    OR?: TagScalarWhereWithAggregatesInput[]
    NOT?: TagScalarWhereWithAggregatesInput | TagScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Tag"> | string
    slug?: StringWithAggregatesFilter<"Tag"> | string
    label?: StringWithAggregatesFilter<"Tag"> | string
  }

  export type TagOnItemWhereInput = {
    AND?: TagOnItemWhereInput | TagOnItemWhereInput[]
    OR?: TagOnItemWhereInput[]
    NOT?: TagOnItemWhereInput | TagOnItemWhereInput[]
    itemId?: StringFilter<"TagOnItem"> | string
    tagId?: StringFilter<"TagOnItem"> | string
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
    tag?: XOR<TagScalarRelationFilter, TagWhereInput>
  }

  export type TagOnItemOrderByWithRelationInput = {
    itemId?: SortOrder
    tagId?: SortOrder
    item?: ItemOrderByWithRelationInput
    tag?: TagOrderByWithRelationInput
  }

  export type TagOnItemWhereUniqueInput = Prisma.AtLeast<{
    itemId_tagId?: TagOnItemItemIdTagIdCompoundUniqueInput
    AND?: TagOnItemWhereInput | TagOnItemWhereInput[]
    OR?: TagOnItemWhereInput[]
    NOT?: TagOnItemWhereInput | TagOnItemWhereInput[]
    itemId?: StringFilter<"TagOnItem"> | string
    tagId?: StringFilter<"TagOnItem"> | string
    item?: XOR<ItemScalarRelationFilter, ItemWhereInput>
    tag?: XOR<TagScalarRelationFilter, TagWhereInput>
  }, "itemId_tagId">

  export type TagOnItemOrderByWithAggregationInput = {
    itemId?: SortOrder
    tagId?: SortOrder
    _count?: TagOnItemCountOrderByAggregateInput
    _max?: TagOnItemMaxOrderByAggregateInput
    _min?: TagOnItemMinOrderByAggregateInput
  }

  export type TagOnItemScalarWhereWithAggregatesInput = {
    AND?: TagOnItemScalarWhereWithAggregatesInput | TagOnItemScalarWhereWithAggregatesInput[]
    OR?: TagOnItemScalarWhereWithAggregatesInput[]
    NOT?: TagOnItemScalarWhereWithAggregatesInput | TagOnItemScalarWhereWithAggregatesInput[]
    itemId?: StringWithAggregatesFilter<"TagOnItem"> | string
    tagId?: StringWithAggregatesFilter<"TagOnItem"> | string
  }

  export type UserWhereInput = {
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    id?: StringFilter<"User"> | string
    email?: StringFilter<"User"> | string
    name?: StringFilter<"User"> | string
    passwordHash?: StringFilter<"User"> | string
    role?: EnumRoleFilter<"User"> | $Enums.Role
    active?: BoolFilter<"User"> | boolean
    createdAt?: DateTimeFilter<"User"> | Date | string
    updatedAt?: DateTimeFilter<"User"> | Date | string
    auditLogs?: AuditLogListRelationFilter
  }

  export type UserOrderByWithRelationInput = {
    id?: SortOrder
    email?: SortOrder
    name?: SortOrder
    passwordHash?: SortOrder
    role?: SortOrder
    active?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    auditLogs?: AuditLogOrderByRelationAggregateInput
  }

  export type UserWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    email?: string
    AND?: UserWhereInput | UserWhereInput[]
    OR?: UserWhereInput[]
    NOT?: UserWhereInput | UserWhereInput[]
    name?: StringFilter<"User"> | string
    passwordHash?: StringFilter<"User"> | string
    role?: EnumRoleFilter<"User"> | $Enums.Role
    active?: BoolFilter<"User"> | boolean
    createdAt?: DateTimeFilter<"User"> | Date | string
    updatedAt?: DateTimeFilter<"User"> | Date | string
    auditLogs?: AuditLogListRelationFilter
  }, "id" | "email">

  export type UserOrderByWithAggregationInput = {
    id?: SortOrder
    email?: SortOrder
    name?: SortOrder
    passwordHash?: SortOrder
    role?: SortOrder
    active?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: UserCountOrderByAggregateInput
    _max?: UserMaxOrderByAggregateInput
    _min?: UserMinOrderByAggregateInput
  }

  export type UserScalarWhereWithAggregatesInput = {
    AND?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    OR?: UserScalarWhereWithAggregatesInput[]
    NOT?: UserScalarWhereWithAggregatesInput | UserScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"User"> | string
    email?: StringWithAggregatesFilter<"User"> | string
    name?: StringWithAggregatesFilter<"User"> | string
    passwordHash?: StringWithAggregatesFilter<"User"> | string
    role?: EnumRoleWithAggregatesFilter<"User"> | $Enums.Role
    active?: BoolWithAggregatesFilter<"User"> | boolean
    createdAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"User"> | Date | string
  }

  export type AuditLogWhereInput = {
    AND?: AuditLogWhereInput | AuditLogWhereInput[]
    OR?: AuditLogWhereInput[]
    NOT?: AuditLogWhereInput | AuditLogWhereInput[]
    id?: StringFilter<"AuditLog"> | string
    userId?: StringNullableFilter<"AuditLog"> | string | null
    action?: StringFilter<"AuditLog"> | string
    entity?: StringFilter<"AuditLog"> | string
    entityId?: StringFilter<"AuditLog"> | string
    before?: JsonNullableFilter<"AuditLog">
    after?: JsonNullableFilter<"AuditLog">
    createdAt?: DateTimeFilter<"AuditLog"> | Date | string
    user?: XOR<UserNullableScalarRelationFilter, UserWhereInput> | null
  }

  export type AuditLogOrderByWithRelationInput = {
    id?: SortOrder
    userId?: SortOrderInput | SortOrder
    action?: SortOrder
    entity?: SortOrder
    entityId?: SortOrder
    before?: SortOrderInput | SortOrder
    after?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    user?: UserOrderByWithRelationInput
  }

  export type AuditLogWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: AuditLogWhereInput | AuditLogWhereInput[]
    OR?: AuditLogWhereInput[]
    NOT?: AuditLogWhereInput | AuditLogWhereInput[]
    userId?: StringNullableFilter<"AuditLog"> | string | null
    action?: StringFilter<"AuditLog"> | string
    entity?: StringFilter<"AuditLog"> | string
    entityId?: StringFilter<"AuditLog"> | string
    before?: JsonNullableFilter<"AuditLog">
    after?: JsonNullableFilter<"AuditLog">
    createdAt?: DateTimeFilter<"AuditLog"> | Date | string
    user?: XOR<UserNullableScalarRelationFilter, UserWhereInput> | null
  }, "id">

  export type AuditLogOrderByWithAggregationInput = {
    id?: SortOrder
    userId?: SortOrderInput | SortOrder
    action?: SortOrder
    entity?: SortOrder
    entityId?: SortOrder
    before?: SortOrderInput | SortOrder
    after?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: AuditLogCountOrderByAggregateInput
    _max?: AuditLogMaxOrderByAggregateInput
    _min?: AuditLogMinOrderByAggregateInput
  }

  export type AuditLogScalarWhereWithAggregatesInput = {
    AND?: AuditLogScalarWhereWithAggregatesInput | AuditLogScalarWhereWithAggregatesInput[]
    OR?: AuditLogScalarWhereWithAggregatesInput[]
    NOT?: AuditLogScalarWhereWithAggregatesInput | AuditLogScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"AuditLog"> | string
    userId?: StringNullableWithAggregatesFilter<"AuditLog"> | string | null
    action?: StringWithAggregatesFilter<"AuditLog"> | string
    entity?: StringWithAggregatesFilter<"AuditLog"> | string
    entityId?: StringWithAggregatesFilter<"AuditLog"> | string
    before?: JsonNullableWithAggregatesFilter<"AuditLog">
    after?: JsonNullableWithAggregatesFilter<"AuditLog">
    createdAt?: DateTimeWithAggregatesFilter<"AuditLog"> | Date | string
  }

  export type SystemSettingWhereInput = {
    AND?: SystemSettingWhereInput | SystemSettingWhereInput[]
    OR?: SystemSettingWhereInput[]
    NOT?: SystemSettingWhereInput | SystemSettingWhereInput[]
    key?: StringFilter<"SystemSetting"> | string
    value?: JsonFilter<"SystemSetting">
    updatedAt?: DateTimeFilter<"SystemSetting"> | Date | string
  }

  export type SystemSettingOrderByWithRelationInput = {
    key?: SortOrder
    value?: SortOrder
    updatedAt?: SortOrder
  }

  export type SystemSettingWhereUniqueInput = Prisma.AtLeast<{
    key?: string
    AND?: SystemSettingWhereInput | SystemSettingWhereInput[]
    OR?: SystemSettingWhereInput[]
    NOT?: SystemSettingWhereInput | SystemSettingWhereInput[]
    value?: JsonFilter<"SystemSetting">
    updatedAt?: DateTimeFilter<"SystemSetting"> | Date | string
  }, "key">

  export type SystemSettingOrderByWithAggregationInput = {
    key?: SortOrder
    value?: SortOrder
    updatedAt?: SortOrder
    _count?: SystemSettingCountOrderByAggregateInput
    _max?: SystemSettingMaxOrderByAggregateInput
    _min?: SystemSettingMinOrderByAggregateInput
  }

  export type SystemSettingScalarWhereWithAggregatesInput = {
    AND?: SystemSettingScalarWhereWithAggregatesInput | SystemSettingScalarWhereWithAggregatesInput[]
    OR?: SystemSettingScalarWhereWithAggregatesInput[]
    NOT?: SystemSettingScalarWhereWithAggregatesInput | SystemSettingScalarWhereWithAggregatesInput[]
    key?: StringWithAggregatesFilter<"SystemSetting"> | string
    value?: JsonWithAggregatesFilter<"SystemSetting">
    updatedAt?: DateTimeWithAggregatesFilter<"SystemSetting"> | Date | string
  }

  export type GroupCreateInput = {
    id?: string
    slug: string
    name: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionCreateNestedManyWithoutGroupInput
  }

  export type GroupUncheckedCreateInput = {
    id?: string
    slug: string
    name: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionUncheckedCreateNestedManyWithoutGroupInput
  }

  export type GroupUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionUpdateManyWithoutGroupNestedInput
  }

  export type GroupUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionUncheckedUpdateManyWithoutGroupNestedInput
  }

  export type GroupCreateManyInput = {
    id?: string
    slug: string
    name: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type GroupUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type GroupUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionCreateInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    group?: GroupCreateNestedOneWithoutCollectionsInput
    items?: CollectionOnItemCreateNestedManyWithoutCollectionInput
    people?: CollectionOnPersonCreateNestedManyWithoutCollectionInput
  }

  export type CollectionUncheckedCreateInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    groupId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: CollectionOnItemUncheckedCreateNestedManyWithoutCollectionInput
    people?: CollectionOnPersonUncheckedCreateNestedManyWithoutCollectionInput
  }

  export type CollectionUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    group?: GroupUpdateOneWithoutCollectionsNestedInput
    items?: CollectionOnItemUpdateManyWithoutCollectionNestedInput
    people?: CollectionOnPersonUpdateManyWithoutCollectionNestedInput
  }

  export type CollectionUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    groupId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: CollectionOnItemUncheckedUpdateManyWithoutCollectionNestedInput
    people?: CollectionOnPersonUncheckedUpdateManyWithoutCollectionNestedInput
  }

  export type CollectionCreateManyInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    groupId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CollectionUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    groupId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionOnPersonCreateInput = {
    collection: CollectionCreateNestedOneWithoutPeopleInput
    person: PersonCreateNestedOneWithoutCollectionsInput
  }

  export type CollectionOnPersonUncheckedCreateInput = {
    collectionId: string
    personId: string
  }

  export type CollectionOnPersonUpdateInput = {
    collection?: CollectionUpdateOneRequiredWithoutPeopleNestedInput
    person?: PersonUpdateOneRequiredWithoutCollectionsNestedInput
  }

  export type CollectionOnPersonUncheckedUpdateInput = {
    collectionId?: StringFieldUpdateOperationsInput | string
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type CollectionOnPersonCreateManyInput = {
    collectionId: string
    personId: string
  }

  export type CollectionOnPersonUpdateManyMutationInput = {

  }

  export type CollectionOnPersonUncheckedUpdateManyInput = {
    collectionId?: StringFieldUpdateOperationsInput | string
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type ItemCreateInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    event?: EventCreateNestedOneWithoutItemsInput
    collections?: CollectionOnItemCreateNestedManyWithoutItemInput
    people?: PersonOnItemCreateNestedManyWithoutItemInput
    files?: MediaFileCreateNestedManyWithoutItemInput
    tags?: TagOnItemCreateNestedManyWithoutItemInput
  }

  export type ItemUncheckedCreateInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    eventId?: string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionOnItemUncheckedCreateNestedManyWithoutItemInput
    people?: PersonOnItemUncheckedCreateNestedManyWithoutItemInput
    files?: MediaFileUncheckedCreateNestedManyWithoutItemInput
    tags?: TagOnItemUncheckedCreateNestedManyWithoutItemInput
  }

  export type ItemUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: EventUpdateOneWithoutItemsNestedInput
    collections?: CollectionOnItemUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUpdateManyWithoutItemNestedInput
    files?: MediaFileUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    eventId?: NullableStringFieldUpdateOperationsInput | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionOnItemUncheckedUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUncheckedUpdateManyWithoutItemNestedInput
    files?: MediaFileUncheckedUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUncheckedUpdateManyWithoutItemNestedInput
  }

  export type ItemCreateManyInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    eventId?: string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ItemUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ItemUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    eventId?: NullableStringFieldUpdateOperationsInput | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionOnItemCreateInput = {
    position?: number
    item: ItemCreateNestedOneWithoutCollectionsInput
    collection: CollectionCreateNestedOneWithoutItemsInput
  }

  export type CollectionOnItemUncheckedCreateInput = {
    itemId: string
    collectionId: string
    position?: number
  }

  export type CollectionOnItemUpdateInput = {
    position?: IntFieldUpdateOperationsInput | number
    item?: ItemUpdateOneRequiredWithoutCollectionsNestedInput
    collection?: CollectionUpdateOneRequiredWithoutItemsNestedInput
  }

  export type CollectionOnItemUncheckedUpdateInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    collectionId?: StringFieldUpdateOperationsInput | string
    position?: IntFieldUpdateOperationsInput | number
  }

  export type CollectionOnItemCreateManyInput = {
    itemId: string
    collectionId: string
    position?: number
  }

  export type CollectionOnItemUpdateManyMutationInput = {
    position?: IntFieldUpdateOperationsInput | number
  }

  export type CollectionOnItemUncheckedUpdateManyInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    collectionId?: StringFieldUpdateOperationsInput | string
    position?: IntFieldUpdateOperationsInput | number
  }

  export type PersonCreateInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: PersonOnItemCreateNestedManyWithoutPersonInput
    albumImages?: PersonAlbumImageCreateNestedManyWithoutPersonInput
    collections?: CollectionOnPersonCreateNestedManyWithoutPersonInput
  }

  export type PersonUncheckedCreateInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: PersonOnItemUncheckedCreateNestedManyWithoutPersonInput
    albumImages?: PersonAlbumImageUncheckedCreateNestedManyWithoutPersonInput
    collections?: CollectionOnPersonUncheckedCreateNestedManyWithoutPersonInput
  }

  export type PersonUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: PersonOnItemUpdateManyWithoutPersonNestedInput
    albumImages?: PersonAlbumImageUpdateManyWithoutPersonNestedInput
    collections?: CollectionOnPersonUpdateManyWithoutPersonNestedInput
  }

  export type PersonUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: PersonOnItemUncheckedUpdateManyWithoutPersonNestedInput
    albumImages?: PersonAlbumImageUncheckedUpdateManyWithoutPersonNestedInput
    collections?: CollectionOnPersonUncheckedUpdateManyWithoutPersonNestedInput
  }

  export type PersonCreateManyInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type PersonUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonAlbumImageCreateInput = {
    id?: string
    url: string
    fileName?: string | null
    originalName?: string | null
    mimeType?: string | null
    sizeBytes?: number | null
    checksum?: string | null
    caption?: string | null
    position?: number
    createdAt?: Date | string
    person: PersonCreateNestedOneWithoutAlbumImagesInput
  }

  export type PersonAlbumImageUncheckedCreateInput = {
    id?: string
    personId: string
    url: string
    fileName?: string | null
    originalName?: string | null
    mimeType?: string | null
    sizeBytes?: number | null
    checksum?: string | null
    caption?: string | null
    position?: number
    createdAt?: Date | string
  }

  export type PersonAlbumImageUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    person?: PersonUpdateOneRequiredWithoutAlbumImagesNestedInput
  }

  export type PersonAlbumImageUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    personId?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonAlbumImageCreateManyInput = {
    id?: string
    personId: string
    url: string
    fileName?: string | null
    originalName?: string | null
    mimeType?: string | null
    sizeBytes?: number | null
    checksum?: string | null
    caption?: string | null
    position?: number
    createdAt?: Date | string
  }

  export type PersonAlbumImageUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonAlbumImageUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    personId?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonOnItemCreateInput = {
    item: ItemCreateNestedOneWithoutPeopleInput
    person: PersonCreateNestedOneWithoutItemsInput
  }

  export type PersonOnItemUncheckedCreateInput = {
    itemId: string
    personId: string
  }

  export type PersonOnItemUpdateInput = {
    item?: ItemUpdateOneRequiredWithoutPeopleNestedInput
    person?: PersonUpdateOneRequiredWithoutItemsNestedInput
  }

  export type PersonOnItemUncheckedUpdateInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type PersonOnItemCreateManyInput = {
    itemId: string
    personId: string
  }

  export type PersonOnItemUpdateManyMutationInput = {

  }

  export type PersonOnItemUncheckedUpdateManyInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type EventCreateInput = {
    id?: string
    slug: string
    name: string
    createdAt?: Date | string
    items?: ItemCreateNestedManyWithoutEventInput
  }

  export type EventUncheckedCreateInput = {
    id?: string
    slug: string
    name: string
    createdAt?: Date | string
    items?: ItemUncheckedCreateNestedManyWithoutEventInput
  }

  export type EventUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: ItemUpdateManyWithoutEventNestedInput
  }

  export type EventUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: ItemUncheckedUpdateManyWithoutEventNestedInput
  }

  export type EventCreateManyInput = {
    id?: string
    slug: string
    name: string
    createdAt?: Date | string
  }

  export type EventUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EventUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MediaFileCreateInput = {
    id?: string
    url: string
    fileName: string
    originalName?: string | null
    mimeType: string
    sizeBytes?: number | null
    checksum?: string | null
    position?: number
    caption?: string | null
    thumbnailUrl?: string | null
    createdAt?: Date | string
    item: ItemCreateNestedOneWithoutFilesInput
  }

  export type MediaFileUncheckedCreateInput = {
    id?: string
    itemId: string
    url: string
    fileName: string
    originalName?: string | null
    mimeType: string
    sizeBytes?: number | null
    checksum?: string | null
    position?: number
    caption?: string | null
    thumbnailUrl?: string | null
    createdAt?: Date | string
  }

  export type MediaFileUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    item?: ItemUpdateOneRequiredWithoutFilesNestedInput
  }

  export type MediaFileUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    itemId?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MediaFileCreateManyInput = {
    id?: string
    itemId: string
    url: string
    fileName: string
    originalName?: string | null
    mimeType: string
    sizeBytes?: number | null
    checksum?: string | null
    position?: number
    caption?: string | null
    thumbnailUrl?: string | null
    createdAt?: Date | string
  }

  export type MediaFileUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MediaFileUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    itemId?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TagCreateInput = {
    id?: string
    slug: string
    label: string
    items?: TagOnItemCreateNestedManyWithoutTagInput
  }

  export type TagUncheckedCreateInput = {
    id?: string
    slug: string
    label: string
    items?: TagOnItemUncheckedCreateNestedManyWithoutTagInput
  }

  export type TagUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    items?: TagOnItemUpdateManyWithoutTagNestedInput
  }

  export type TagUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
    items?: TagOnItemUncheckedUpdateManyWithoutTagNestedInput
  }

  export type TagCreateManyInput = {
    id?: string
    slug: string
    label: string
  }

  export type TagUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
  }

  export type TagUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
  }

  export type TagOnItemCreateInput = {
    item: ItemCreateNestedOneWithoutTagsInput
    tag: TagCreateNestedOneWithoutItemsInput
  }

  export type TagOnItemUncheckedCreateInput = {
    itemId: string
    tagId: string
  }

  export type TagOnItemUpdateInput = {
    item?: ItemUpdateOneRequiredWithoutTagsNestedInput
    tag?: TagUpdateOneRequiredWithoutItemsNestedInput
  }

  export type TagOnItemUncheckedUpdateInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    tagId?: StringFieldUpdateOperationsInput | string
  }

  export type TagOnItemCreateManyInput = {
    itemId: string
    tagId: string
  }

  export type TagOnItemUpdateManyMutationInput = {

  }

  export type TagOnItemUncheckedUpdateManyInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    tagId?: StringFieldUpdateOperationsInput | string
  }

  export type UserCreateInput = {
    id?: string
    email: string
    name: string
    passwordHash: string
    role?: $Enums.Role
    active?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    auditLogs?: AuditLogCreateNestedManyWithoutUserInput
  }

  export type UserUncheckedCreateInput = {
    id?: string
    email: string
    name: string
    passwordHash: string
    role?: $Enums.Role
    active?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    auditLogs?: AuditLogUncheckedCreateNestedManyWithoutUserInput
  }

  export type UserUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    active?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    auditLogs?: AuditLogUpdateManyWithoutUserNestedInput
  }

  export type UserUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    active?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    auditLogs?: AuditLogUncheckedUpdateManyWithoutUserNestedInput
  }

  export type UserCreateManyInput = {
    id?: string
    email: string
    name: string
    passwordHash: string
    role?: $Enums.Role
    active?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    active?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    active?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogCreateInput = {
    id?: string
    action: string
    entity: string
    entityId: string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
    user?: UserCreateNestedOneWithoutAuditLogsInput
  }

  export type AuditLogUncheckedCreateInput = {
    id?: string
    userId?: string | null
    action: string
    entity: string
    entityId: string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type AuditLogUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    user?: UserUpdateOneWithoutAuditLogsNestedInput
  }

  export type AuditLogUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogCreateManyInput = {
    id?: string
    userId?: string | null
    action: string
    entity: string
    entityId: string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type AuditLogUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    userId?: NullableStringFieldUpdateOperationsInput | string | null
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type SystemSettingCreateInput = {
    key: string
    value: JsonNullValueInput | InputJsonValue
    updatedAt?: Date | string
  }

  export type SystemSettingUncheckedCreateInput = {
    key: string
    value: JsonNullValueInput | InputJsonValue
    updatedAt?: Date | string
  }

  export type SystemSettingUpdateInput = {
    key?: StringFieldUpdateOperationsInput | string
    value?: JsonNullValueInput | InputJsonValue
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type SystemSettingUncheckedUpdateInput = {
    key?: StringFieldUpdateOperationsInput | string
    value?: JsonNullValueInput | InputJsonValue
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type SystemSettingCreateManyInput = {
    key: string
    value: JsonNullValueInput | InputJsonValue
    updatedAt?: Date | string
  }

  export type SystemSettingUpdateManyMutationInput = {
    key?: StringFieldUpdateOperationsInput | string
    value?: JsonNullValueInput | InputJsonValue
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type SystemSettingUncheckedUpdateManyInput = {
    key?: StringFieldUpdateOperationsInput | string
    value?: JsonNullValueInput | InputJsonValue
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type StringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type StringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type IntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type DateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type CollectionListRelationFilter = {
    every?: CollectionWhereInput
    some?: CollectionWhereInput
    none?: CollectionWhereInput
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type CollectionOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type GroupCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    description?: SortOrder
    coverUrl?: SortOrder
    eyebrow?: SortOrder
    position?: SortOrder
    featured?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type GroupAvgOrderByAggregateInput = {
    position?: SortOrder
  }

  export type GroupMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    description?: SortOrder
    coverUrl?: SortOrder
    eyebrow?: SortOrder
    position?: SortOrder
    featured?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type GroupMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    description?: SortOrder
    coverUrl?: SortOrder
    eyebrow?: SortOrder
    position?: SortOrder
    featured?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type GroupSumOrderByAggregateInput = {
    position?: SortOrder
  }

  export type StringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type StringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    mode?: QueryMode
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type IntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type DateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type DateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type EnumCollectionKindFilter<$PrismaModel = never> = {
    equals?: $Enums.CollectionKind | EnumCollectionKindFieldRefInput<$PrismaModel>
    in?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    notIn?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    not?: NestedEnumCollectionKindFilter<$PrismaModel> | $Enums.CollectionKind
  }

  export type EnumPublishStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.PublishStatus | EnumPublishStatusFieldRefInput<$PrismaModel>
    in?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumPublishStatusFilter<$PrismaModel> | $Enums.PublishStatus
  }

  export type GroupNullableScalarRelationFilter = {
    is?: GroupWhereInput | null
    isNot?: GroupWhereInput | null
  }

  export type CollectionOnItemListRelationFilter = {
    every?: CollectionOnItemWhereInput
    some?: CollectionOnItemWhereInput
    none?: CollectionOnItemWhereInput
  }

  export type CollectionOnPersonListRelationFilter = {
    every?: CollectionOnPersonWhereInput
    some?: CollectionOnPersonWhereInput
    none?: CollectionOnPersonWhereInput
  }

  export type CollectionOnItemOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type CollectionOnPersonOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type CollectionCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrder
    coverUrl?: SortOrder
    eyebrow?: SortOrder
    position?: SortOrder
    featured?: SortOrder
    referenceDate?: SortOrder
    kind?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrder
    groupId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CollectionAvgOrderByAggregateInput = {
    position?: SortOrder
  }

  export type CollectionMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrder
    coverUrl?: SortOrder
    eyebrow?: SortOrder
    position?: SortOrder
    featured?: SortOrder
    referenceDate?: SortOrder
    kind?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrder
    groupId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CollectionMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrder
    coverUrl?: SortOrder
    eyebrow?: SortOrder
    position?: SortOrder
    featured?: SortOrder
    referenceDate?: SortOrder
    kind?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrder
    groupId?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type CollectionSumOrderByAggregateInput = {
    position?: SortOrder
  }

  export type DateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type EnumCollectionKindWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.CollectionKind | EnumCollectionKindFieldRefInput<$PrismaModel>
    in?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    notIn?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    not?: NestedEnumCollectionKindWithAggregatesFilter<$PrismaModel> | $Enums.CollectionKind
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumCollectionKindFilter<$PrismaModel>
    _max?: NestedEnumCollectionKindFilter<$PrismaModel>
  }

  export type EnumPublishStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PublishStatus | EnumPublishStatusFieldRefInput<$PrismaModel>
    in?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumPublishStatusWithAggregatesFilter<$PrismaModel> | $Enums.PublishStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumPublishStatusFilter<$PrismaModel>
    _max?: NestedEnumPublishStatusFilter<$PrismaModel>
  }

  export type CollectionScalarRelationFilter = {
    is?: CollectionWhereInput
    isNot?: CollectionWhereInput
  }

  export type PersonScalarRelationFilter = {
    is?: PersonWhereInput
    isNot?: PersonWhereInput
  }

  export type CollectionOnPersonCollectionIdPersonIdCompoundUniqueInput = {
    collectionId: string
    personId: string
  }

  export type CollectionOnPersonCountOrderByAggregateInput = {
    collectionId?: SortOrder
    personId?: SortOrder
  }

  export type CollectionOnPersonMaxOrderByAggregateInput = {
    collectionId?: SortOrder
    personId?: SortOrder
  }

  export type CollectionOnPersonMinOrderByAggregateInput = {
    collectionId?: SortOrder
    personId?: SortOrder
  }

  export type EnumMediaTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.MediaType | EnumMediaTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMediaTypeFilter<$PrismaModel> | $Enums.MediaType
  }

  export type EnumDatePrecisionNullableFilter<$PrismaModel = never> = {
    equals?: $Enums.DatePrecision | EnumDatePrecisionFieldRefInput<$PrismaModel> | null
    in?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    not?: NestedEnumDatePrecisionNullableFilter<$PrismaModel> | $Enums.DatePrecision | null
  }

  export type EventNullableScalarRelationFilter = {
    is?: EventWhereInput | null
    isNot?: EventWhereInput | null
  }

  export type PersonOnItemListRelationFilter = {
    every?: PersonOnItemWhereInput
    some?: PersonOnItemWhereInput
    none?: PersonOnItemWhereInput
  }

  export type MediaFileListRelationFilter = {
    every?: MediaFileWhereInput
    some?: MediaFileWhereInput
    none?: MediaFileWhereInput
  }

  export type TagOnItemListRelationFilter = {
    every?: TagOnItemWhereInput
    some?: TagOnItemWhereInput
    none?: TagOnItemWhereInput
  }

  export type PersonOnItemOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type MediaFileOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type TagOnItemOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ItemCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrder
    type?: SortOrder
    embedUrl?: SortOrder
    datePrecision?: SortOrder
    dateStart?: SortOrder
    dateEnd?: SortOrder
    rights?: SortOrder
    locationState?: SortOrder
    locationCity?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrder
    eventId?: SortOrder
    peopleText?: SortOrder
    searchText?: SortOrder
    viewCount?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ItemAvgOrderByAggregateInput = {
    viewCount?: SortOrder
  }

  export type ItemMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrder
    type?: SortOrder
    embedUrl?: SortOrder
    datePrecision?: SortOrder
    dateStart?: SortOrder
    dateEnd?: SortOrder
    rights?: SortOrder
    locationState?: SortOrder
    locationCity?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrder
    eventId?: SortOrder
    peopleText?: SortOrder
    searchText?: SortOrder
    viewCount?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ItemMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    title?: SortOrder
    description?: SortOrder
    type?: SortOrder
    embedUrl?: SortOrder
    datePrecision?: SortOrder
    dateStart?: SortOrder
    dateEnd?: SortOrder
    rights?: SortOrder
    locationState?: SortOrder
    locationCity?: SortOrder
    status?: SortOrder
    publishedAt?: SortOrder
    eventId?: SortOrder
    peopleText?: SortOrder
    searchText?: SortOrder
    viewCount?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ItemSumOrderByAggregateInput = {
    viewCount?: SortOrder
  }

  export type EnumMediaTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.MediaType | EnumMediaTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMediaTypeWithAggregatesFilter<$PrismaModel> | $Enums.MediaType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumMediaTypeFilter<$PrismaModel>
    _max?: NestedEnumMediaTypeFilter<$PrismaModel>
  }

  export type EnumDatePrecisionNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.DatePrecision | EnumDatePrecisionFieldRefInput<$PrismaModel> | null
    in?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    not?: NestedEnumDatePrecisionNullableWithAggregatesFilter<$PrismaModel> | $Enums.DatePrecision | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedEnumDatePrecisionNullableFilter<$PrismaModel>
    _max?: NestedEnumDatePrecisionNullableFilter<$PrismaModel>
  }

  export type ItemScalarRelationFilter = {
    is?: ItemWhereInput
    isNot?: ItemWhereInput
  }

  export type CollectionOnItemItemIdCollectionIdCompoundUniqueInput = {
    itemId: string
    collectionId: string
  }

  export type CollectionOnItemCountOrderByAggregateInput = {
    itemId?: SortOrder
    collectionId?: SortOrder
    position?: SortOrder
  }

  export type CollectionOnItemAvgOrderByAggregateInput = {
    position?: SortOrder
  }

  export type CollectionOnItemMaxOrderByAggregateInput = {
    itemId?: SortOrder
    collectionId?: SortOrder
    position?: SortOrder
  }

  export type CollectionOnItemMinOrderByAggregateInput = {
    itemId?: SortOrder
    collectionId?: SortOrder
    position?: SortOrder
  }

  export type CollectionOnItemSumOrderByAggregateInput = {
    position?: SortOrder
  }

  export type PersonAlbumImageListRelationFilter = {
    every?: PersonAlbumImageWhereInput
    some?: PersonAlbumImageWhereInput
    none?: PersonAlbumImageWhereInput
  }

  export type PersonAlbumImageOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type PersonCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    biography?: SortOrder
    coverUrl?: SortOrder
    role?: SortOrder
    birthDate?: SortOrder
    deathDate?: SortOrder
    status?: SortOrder
    featured?: SortOrder
    showCollections?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PersonMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    biography?: SortOrder
    coverUrl?: SortOrder
    role?: SortOrder
    birthDate?: SortOrder
    deathDate?: SortOrder
    status?: SortOrder
    featured?: SortOrder
    showCollections?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type PersonMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    biography?: SortOrder
    coverUrl?: SortOrder
    role?: SortOrder
    birthDate?: SortOrder
    deathDate?: SortOrder
    status?: SortOrder
    featured?: SortOrder
    showCollections?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type IntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type PersonAlbumImageCountOrderByAggregateInput = {
    id?: SortOrder
    personId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrder
    checksum?: SortOrder
    caption?: SortOrder
    position?: SortOrder
    createdAt?: SortOrder
  }

  export type PersonAlbumImageAvgOrderByAggregateInput = {
    sizeBytes?: SortOrder
    position?: SortOrder
  }

  export type PersonAlbumImageMaxOrderByAggregateInput = {
    id?: SortOrder
    personId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrder
    checksum?: SortOrder
    caption?: SortOrder
    position?: SortOrder
    createdAt?: SortOrder
  }

  export type PersonAlbumImageMinOrderByAggregateInput = {
    id?: SortOrder
    personId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrder
    checksum?: SortOrder
    caption?: SortOrder
    position?: SortOrder
    createdAt?: SortOrder
  }

  export type PersonAlbumImageSumOrderByAggregateInput = {
    sizeBytes?: SortOrder
    position?: SortOrder
  }

  export type IntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableWithAggregatesFilter<$PrismaModel> | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedIntNullableFilter<$PrismaModel>
    _max?: NestedIntNullableFilter<$PrismaModel>
  }

  export type PersonOnItemItemIdPersonIdCompoundUniqueInput = {
    itemId: string
    personId: string
  }

  export type PersonOnItemCountOrderByAggregateInput = {
    itemId?: SortOrder
    personId?: SortOrder
  }

  export type PersonOnItemMaxOrderByAggregateInput = {
    itemId?: SortOrder
    personId?: SortOrder
  }

  export type PersonOnItemMinOrderByAggregateInput = {
    itemId?: SortOrder
    personId?: SortOrder
  }

  export type ItemListRelationFilter = {
    every?: ItemWhereInput
    some?: ItemWhereInput
    none?: ItemWhereInput
  }

  export type ItemOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type EventCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    createdAt?: SortOrder
  }

  export type EventMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    createdAt?: SortOrder
  }

  export type EventMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    name?: SortOrder
    createdAt?: SortOrder
  }

  export type MediaFileCountOrderByAggregateInput = {
    id?: SortOrder
    itemId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrder
    checksum?: SortOrder
    position?: SortOrder
    caption?: SortOrder
    thumbnailUrl?: SortOrder
    createdAt?: SortOrder
  }

  export type MediaFileAvgOrderByAggregateInput = {
    sizeBytes?: SortOrder
    position?: SortOrder
  }

  export type MediaFileMaxOrderByAggregateInput = {
    id?: SortOrder
    itemId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrder
    checksum?: SortOrder
    position?: SortOrder
    caption?: SortOrder
    thumbnailUrl?: SortOrder
    createdAt?: SortOrder
  }

  export type MediaFileMinOrderByAggregateInput = {
    id?: SortOrder
    itemId?: SortOrder
    url?: SortOrder
    fileName?: SortOrder
    originalName?: SortOrder
    mimeType?: SortOrder
    sizeBytes?: SortOrder
    checksum?: SortOrder
    position?: SortOrder
    caption?: SortOrder
    thumbnailUrl?: SortOrder
    createdAt?: SortOrder
  }

  export type MediaFileSumOrderByAggregateInput = {
    sizeBytes?: SortOrder
    position?: SortOrder
  }

  export type TagCountOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    label?: SortOrder
  }

  export type TagMaxOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    label?: SortOrder
  }

  export type TagMinOrderByAggregateInput = {
    id?: SortOrder
    slug?: SortOrder
    label?: SortOrder
  }

  export type TagScalarRelationFilter = {
    is?: TagWhereInput
    isNot?: TagWhereInput
  }

  export type TagOnItemItemIdTagIdCompoundUniqueInput = {
    itemId: string
    tagId: string
  }

  export type TagOnItemCountOrderByAggregateInput = {
    itemId?: SortOrder
    tagId?: SortOrder
  }

  export type TagOnItemMaxOrderByAggregateInput = {
    itemId?: SortOrder
    tagId?: SortOrder
  }

  export type TagOnItemMinOrderByAggregateInput = {
    itemId?: SortOrder
    tagId?: SortOrder
  }

  export type EnumRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleFilter<$PrismaModel> | $Enums.Role
  }

  export type AuditLogListRelationFilter = {
    every?: AuditLogWhereInput
    some?: AuditLogWhereInput
    none?: AuditLogWhereInput
  }

  export type AuditLogOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type UserCountOrderByAggregateInput = {
    id?: SortOrder
    email?: SortOrder
    name?: SortOrder
    passwordHash?: SortOrder
    role?: SortOrder
    active?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserMaxOrderByAggregateInput = {
    id?: SortOrder
    email?: SortOrder
    name?: SortOrder
    passwordHash?: SortOrder
    role?: SortOrder
    active?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type UserMinOrderByAggregateInput = {
    id?: SortOrder
    email?: SortOrder
    name?: SortOrder
    passwordHash?: SortOrder
    role?: SortOrder
    active?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type EnumRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleWithAggregatesFilter<$PrismaModel> | $Enums.Role
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumRoleFilter<$PrismaModel>
    _max?: NestedEnumRoleFilter<$PrismaModel>
  }
  export type JsonNullableFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonNullableFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonNullableFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonNullableFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonNullableFilterBase<$PrismaModel>>, 'path'>>

  export type JsonNullableFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type UserNullableScalarRelationFilter = {
    is?: UserWhereInput | null
    isNot?: UserWhereInput | null
  }

  export type AuditLogCountOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    entity?: SortOrder
    entityId?: SortOrder
    before?: SortOrder
    after?: SortOrder
    createdAt?: SortOrder
  }

  export type AuditLogMaxOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    entity?: SortOrder
    entityId?: SortOrder
    createdAt?: SortOrder
  }

  export type AuditLogMinOrderByAggregateInput = {
    id?: SortOrder
    userId?: SortOrder
    action?: SortOrder
    entity?: SortOrder
    entityId?: SortOrder
    createdAt?: SortOrder
  }
  export type JsonNullableWithAggregatesFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonNullableWithAggregatesFilterBase<$PrismaModel>>, 'path'>>

  export type JsonNullableWithAggregatesFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedJsonNullableFilter<$PrismaModel>
    _max?: NestedJsonNullableFilter<$PrismaModel>
  }
  export type JsonFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonFilterBase<$PrismaModel>>, 'path'>>

  export type JsonFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type SystemSettingCountOrderByAggregateInput = {
    key?: SortOrder
    value?: SortOrder
    updatedAt?: SortOrder
  }

  export type SystemSettingMaxOrderByAggregateInput = {
    key?: SortOrder
    updatedAt?: SortOrder
  }

  export type SystemSettingMinOrderByAggregateInput = {
    key?: SortOrder
    updatedAt?: SortOrder
  }
  export type JsonWithAggregatesFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<JsonWithAggregatesFilterBase<$PrismaModel>>, Exclude<keyof Required<JsonWithAggregatesFilterBase<$PrismaModel>>, 'path'>>,
        Required<JsonWithAggregatesFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<JsonWithAggregatesFilterBase<$PrismaModel>>, 'path'>>

  export type JsonWithAggregatesFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedJsonFilter<$PrismaModel>
    _max?: NestedJsonFilter<$PrismaModel>
  }

  export type CollectionCreateNestedManyWithoutGroupInput = {
    create?: XOR<CollectionCreateWithoutGroupInput, CollectionUncheckedCreateWithoutGroupInput> | CollectionCreateWithoutGroupInput[] | CollectionUncheckedCreateWithoutGroupInput[]
    connectOrCreate?: CollectionCreateOrConnectWithoutGroupInput | CollectionCreateOrConnectWithoutGroupInput[]
    createMany?: CollectionCreateManyGroupInputEnvelope
    connect?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
  }

  export type CollectionUncheckedCreateNestedManyWithoutGroupInput = {
    create?: XOR<CollectionCreateWithoutGroupInput, CollectionUncheckedCreateWithoutGroupInput> | CollectionCreateWithoutGroupInput[] | CollectionUncheckedCreateWithoutGroupInput[]
    connectOrCreate?: CollectionCreateOrConnectWithoutGroupInput | CollectionCreateOrConnectWithoutGroupInput[]
    createMany?: CollectionCreateManyGroupInputEnvelope
    connect?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type IntFieldUpdateOperationsInput = {
    set?: number
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type CollectionUpdateManyWithoutGroupNestedInput = {
    create?: XOR<CollectionCreateWithoutGroupInput, CollectionUncheckedCreateWithoutGroupInput> | CollectionCreateWithoutGroupInput[] | CollectionUncheckedCreateWithoutGroupInput[]
    connectOrCreate?: CollectionCreateOrConnectWithoutGroupInput | CollectionCreateOrConnectWithoutGroupInput[]
    upsert?: CollectionUpsertWithWhereUniqueWithoutGroupInput | CollectionUpsertWithWhereUniqueWithoutGroupInput[]
    createMany?: CollectionCreateManyGroupInputEnvelope
    set?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    disconnect?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    delete?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    connect?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    update?: CollectionUpdateWithWhereUniqueWithoutGroupInput | CollectionUpdateWithWhereUniqueWithoutGroupInput[]
    updateMany?: CollectionUpdateManyWithWhereWithoutGroupInput | CollectionUpdateManyWithWhereWithoutGroupInput[]
    deleteMany?: CollectionScalarWhereInput | CollectionScalarWhereInput[]
  }

  export type CollectionUncheckedUpdateManyWithoutGroupNestedInput = {
    create?: XOR<CollectionCreateWithoutGroupInput, CollectionUncheckedCreateWithoutGroupInput> | CollectionCreateWithoutGroupInput[] | CollectionUncheckedCreateWithoutGroupInput[]
    connectOrCreate?: CollectionCreateOrConnectWithoutGroupInput | CollectionCreateOrConnectWithoutGroupInput[]
    upsert?: CollectionUpsertWithWhereUniqueWithoutGroupInput | CollectionUpsertWithWhereUniqueWithoutGroupInput[]
    createMany?: CollectionCreateManyGroupInputEnvelope
    set?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    disconnect?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    delete?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    connect?: CollectionWhereUniqueInput | CollectionWhereUniqueInput[]
    update?: CollectionUpdateWithWhereUniqueWithoutGroupInput | CollectionUpdateWithWhereUniqueWithoutGroupInput[]
    updateMany?: CollectionUpdateManyWithWhereWithoutGroupInput | CollectionUpdateManyWithWhereWithoutGroupInput[]
    deleteMany?: CollectionScalarWhereInput | CollectionScalarWhereInput[]
  }

  export type GroupCreateNestedOneWithoutCollectionsInput = {
    create?: XOR<GroupCreateWithoutCollectionsInput, GroupUncheckedCreateWithoutCollectionsInput>
    connectOrCreate?: GroupCreateOrConnectWithoutCollectionsInput
    connect?: GroupWhereUniqueInput
  }

  export type CollectionOnItemCreateNestedManyWithoutCollectionInput = {
    create?: XOR<CollectionOnItemCreateWithoutCollectionInput, CollectionOnItemUncheckedCreateWithoutCollectionInput> | CollectionOnItemCreateWithoutCollectionInput[] | CollectionOnItemUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutCollectionInput | CollectionOnItemCreateOrConnectWithoutCollectionInput[]
    createMany?: CollectionOnItemCreateManyCollectionInputEnvelope
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
  }

  export type CollectionOnPersonCreateNestedManyWithoutCollectionInput = {
    create?: XOR<CollectionOnPersonCreateWithoutCollectionInput, CollectionOnPersonUncheckedCreateWithoutCollectionInput> | CollectionOnPersonCreateWithoutCollectionInput[] | CollectionOnPersonUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutCollectionInput | CollectionOnPersonCreateOrConnectWithoutCollectionInput[]
    createMany?: CollectionOnPersonCreateManyCollectionInputEnvelope
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
  }

  export type CollectionOnItemUncheckedCreateNestedManyWithoutCollectionInput = {
    create?: XOR<CollectionOnItemCreateWithoutCollectionInput, CollectionOnItemUncheckedCreateWithoutCollectionInput> | CollectionOnItemCreateWithoutCollectionInput[] | CollectionOnItemUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutCollectionInput | CollectionOnItemCreateOrConnectWithoutCollectionInput[]
    createMany?: CollectionOnItemCreateManyCollectionInputEnvelope
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
  }

  export type CollectionOnPersonUncheckedCreateNestedManyWithoutCollectionInput = {
    create?: XOR<CollectionOnPersonCreateWithoutCollectionInput, CollectionOnPersonUncheckedCreateWithoutCollectionInput> | CollectionOnPersonCreateWithoutCollectionInput[] | CollectionOnPersonUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutCollectionInput | CollectionOnPersonCreateOrConnectWithoutCollectionInput[]
    createMany?: CollectionOnPersonCreateManyCollectionInputEnvelope
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type EnumCollectionKindFieldUpdateOperationsInput = {
    set?: $Enums.CollectionKind
  }

  export type EnumPublishStatusFieldUpdateOperationsInput = {
    set?: $Enums.PublishStatus
  }

  export type GroupUpdateOneWithoutCollectionsNestedInput = {
    create?: XOR<GroupCreateWithoutCollectionsInput, GroupUncheckedCreateWithoutCollectionsInput>
    connectOrCreate?: GroupCreateOrConnectWithoutCollectionsInput
    upsert?: GroupUpsertWithoutCollectionsInput
    disconnect?: GroupWhereInput | boolean
    delete?: GroupWhereInput | boolean
    connect?: GroupWhereUniqueInput
    update?: XOR<XOR<GroupUpdateToOneWithWhereWithoutCollectionsInput, GroupUpdateWithoutCollectionsInput>, GroupUncheckedUpdateWithoutCollectionsInput>
  }

  export type CollectionOnItemUpdateManyWithoutCollectionNestedInput = {
    create?: XOR<CollectionOnItemCreateWithoutCollectionInput, CollectionOnItemUncheckedCreateWithoutCollectionInput> | CollectionOnItemCreateWithoutCollectionInput[] | CollectionOnItemUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutCollectionInput | CollectionOnItemCreateOrConnectWithoutCollectionInput[]
    upsert?: CollectionOnItemUpsertWithWhereUniqueWithoutCollectionInput | CollectionOnItemUpsertWithWhereUniqueWithoutCollectionInput[]
    createMany?: CollectionOnItemCreateManyCollectionInputEnvelope
    set?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    disconnect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    delete?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    update?: CollectionOnItemUpdateWithWhereUniqueWithoutCollectionInput | CollectionOnItemUpdateWithWhereUniqueWithoutCollectionInput[]
    updateMany?: CollectionOnItemUpdateManyWithWhereWithoutCollectionInput | CollectionOnItemUpdateManyWithWhereWithoutCollectionInput[]
    deleteMany?: CollectionOnItemScalarWhereInput | CollectionOnItemScalarWhereInput[]
  }

  export type CollectionOnPersonUpdateManyWithoutCollectionNestedInput = {
    create?: XOR<CollectionOnPersonCreateWithoutCollectionInput, CollectionOnPersonUncheckedCreateWithoutCollectionInput> | CollectionOnPersonCreateWithoutCollectionInput[] | CollectionOnPersonUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutCollectionInput | CollectionOnPersonCreateOrConnectWithoutCollectionInput[]
    upsert?: CollectionOnPersonUpsertWithWhereUniqueWithoutCollectionInput | CollectionOnPersonUpsertWithWhereUniqueWithoutCollectionInput[]
    createMany?: CollectionOnPersonCreateManyCollectionInputEnvelope
    set?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    disconnect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    delete?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    update?: CollectionOnPersonUpdateWithWhereUniqueWithoutCollectionInput | CollectionOnPersonUpdateWithWhereUniqueWithoutCollectionInput[]
    updateMany?: CollectionOnPersonUpdateManyWithWhereWithoutCollectionInput | CollectionOnPersonUpdateManyWithWhereWithoutCollectionInput[]
    deleteMany?: CollectionOnPersonScalarWhereInput | CollectionOnPersonScalarWhereInput[]
  }

  export type CollectionOnItemUncheckedUpdateManyWithoutCollectionNestedInput = {
    create?: XOR<CollectionOnItemCreateWithoutCollectionInput, CollectionOnItemUncheckedCreateWithoutCollectionInput> | CollectionOnItemCreateWithoutCollectionInput[] | CollectionOnItemUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutCollectionInput | CollectionOnItemCreateOrConnectWithoutCollectionInput[]
    upsert?: CollectionOnItemUpsertWithWhereUniqueWithoutCollectionInput | CollectionOnItemUpsertWithWhereUniqueWithoutCollectionInput[]
    createMany?: CollectionOnItemCreateManyCollectionInputEnvelope
    set?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    disconnect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    delete?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    update?: CollectionOnItemUpdateWithWhereUniqueWithoutCollectionInput | CollectionOnItemUpdateWithWhereUniqueWithoutCollectionInput[]
    updateMany?: CollectionOnItemUpdateManyWithWhereWithoutCollectionInput | CollectionOnItemUpdateManyWithWhereWithoutCollectionInput[]
    deleteMany?: CollectionOnItemScalarWhereInput | CollectionOnItemScalarWhereInput[]
  }

  export type CollectionOnPersonUncheckedUpdateManyWithoutCollectionNestedInput = {
    create?: XOR<CollectionOnPersonCreateWithoutCollectionInput, CollectionOnPersonUncheckedCreateWithoutCollectionInput> | CollectionOnPersonCreateWithoutCollectionInput[] | CollectionOnPersonUncheckedCreateWithoutCollectionInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutCollectionInput | CollectionOnPersonCreateOrConnectWithoutCollectionInput[]
    upsert?: CollectionOnPersonUpsertWithWhereUniqueWithoutCollectionInput | CollectionOnPersonUpsertWithWhereUniqueWithoutCollectionInput[]
    createMany?: CollectionOnPersonCreateManyCollectionInputEnvelope
    set?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    disconnect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    delete?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    update?: CollectionOnPersonUpdateWithWhereUniqueWithoutCollectionInput | CollectionOnPersonUpdateWithWhereUniqueWithoutCollectionInput[]
    updateMany?: CollectionOnPersonUpdateManyWithWhereWithoutCollectionInput | CollectionOnPersonUpdateManyWithWhereWithoutCollectionInput[]
    deleteMany?: CollectionOnPersonScalarWhereInput | CollectionOnPersonScalarWhereInput[]
  }

  export type CollectionCreateNestedOneWithoutPeopleInput = {
    create?: XOR<CollectionCreateWithoutPeopleInput, CollectionUncheckedCreateWithoutPeopleInput>
    connectOrCreate?: CollectionCreateOrConnectWithoutPeopleInput
    connect?: CollectionWhereUniqueInput
  }

  export type PersonCreateNestedOneWithoutCollectionsInput = {
    create?: XOR<PersonCreateWithoutCollectionsInput, PersonUncheckedCreateWithoutCollectionsInput>
    connectOrCreate?: PersonCreateOrConnectWithoutCollectionsInput
    connect?: PersonWhereUniqueInput
  }

  export type CollectionUpdateOneRequiredWithoutPeopleNestedInput = {
    create?: XOR<CollectionCreateWithoutPeopleInput, CollectionUncheckedCreateWithoutPeopleInput>
    connectOrCreate?: CollectionCreateOrConnectWithoutPeopleInput
    upsert?: CollectionUpsertWithoutPeopleInput
    connect?: CollectionWhereUniqueInput
    update?: XOR<XOR<CollectionUpdateToOneWithWhereWithoutPeopleInput, CollectionUpdateWithoutPeopleInput>, CollectionUncheckedUpdateWithoutPeopleInput>
  }

  export type PersonUpdateOneRequiredWithoutCollectionsNestedInput = {
    create?: XOR<PersonCreateWithoutCollectionsInput, PersonUncheckedCreateWithoutCollectionsInput>
    connectOrCreate?: PersonCreateOrConnectWithoutCollectionsInput
    upsert?: PersonUpsertWithoutCollectionsInput
    connect?: PersonWhereUniqueInput
    update?: XOR<XOR<PersonUpdateToOneWithWhereWithoutCollectionsInput, PersonUpdateWithoutCollectionsInput>, PersonUncheckedUpdateWithoutCollectionsInput>
  }

  export type EventCreateNestedOneWithoutItemsInput = {
    create?: XOR<EventCreateWithoutItemsInput, EventUncheckedCreateWithoutItemsInput>
    connectOrCreate?: EventCreateOrConnectWithoutItemsInput
    connect?: EventWhereUniqueInput
  }

  export type CollectionOnItemCreateNestedManyWithoutItemInput = {
    create?: XOR<CollectionOnItemCreateWithoutItemInput, CollectionOnItemUncheckedCreateWithoutItemInput> | CollectionOnItemCreateWithoutItemInput[] | CollectionOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutItemInput | CollectionOnItemCreateOrConnectWithoutItemInput[]
    createMany?: CollectionOnItemCreateManyItemInputEnvelope
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
  }

  export type PersonOnItemCreateNestedManyWithoutItemInput = {
    create?: XOR<PersonOnItemCreateWithoutItemInput, PersonOnItemUncheckedCreateWithoutItemInput> | PersonOnItemCreateWithoutItemInput[] | PersonOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutItemInput | PersonOnItemCreateOrConnectWithoutItemInput[]
    createMany?: PersonOnItemCreateManyItemInputEnvelope
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
  }

  export type MediaFileCreateNestedManyWithoutItemInput = {
    create?: XOR<MediaFileCreateWithoutItemInput, MediaFileUncheckedCreateWithoutItemInput> | MediaFileCreateWithoutItemInput[] | MediaFileUncheckedCreateWithoutItemInput[]
    connectOrCreate?: MediaFileCreateOrConnectWithoutItemInput | MediaFileCreateOrConnectWithoutItemInput[]
    createMany?: MediaFileCreateManyItemInputEnvelope
    connect?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
  }

  export type TagOnItemCreateNestedManyWithoutItemInput = {
    create?: XOR<TagOnItemCreateWithoutItemInput, TagOnItemUncheckedCreateWithoutItemInput> | TagOnItemCreateWithoutItemInput[] | TagOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutItemInput | TagOnItemCreateOrConnectWithoutItemInput[]
    createMany?: TagOnItemCreateManyItemInputEnvelope
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
  }

  export type CollectionOnItemUncheckedCreateNestedManyWithoutItemInput = {
    create?: XOR<CollectionOnItemCreateWithoutItemInput, CollectionOnItemUncheckedCreateWithoutItemInput> | CollectionOnItemCreateWithoutItemInput[] | CollectionOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutItemInput | CollectionOnItemCreateOrConnectWithoutItemInput[]
    createMany?: CollectionOnItemCreateManyItemInputEnvelope
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
  }

  export type PersonOnItemUncheckedCreateNestedManyWithoutItemInput = {
    create?: XOR<PersonOnItemCreateWithoutItemInput, PersonOnItemUncheckedCreateWithoutItemInput> | PersonOnItemCreateWithoutItemInput[] | PersonOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutItemInput | PersonOnItemCreateOrConnectWithoutItemInput[]
    createMany?: PersonOnItemCreateManyItemInputEnvelope
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
  }

  export type MediaFileUncheckedCreateNestedManyWithoutItemInput = {
    create?: XOR<MediaFileCreateWithoutItemInput, MediaFileUncheckedCreateWithoutItemInput> | MediaFileCreateWithoutItemInput[] | MediaFileUncheckedCreateWithoutItemInput[]
    connectOrCreate?: MediaFileCreateOrConnectWithoutItemInput | MediaFileCreateOrConnectWithoutItemInput[]
    createMany?: MediaFileCreateManyItemInputEnvelope
    connect?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
  }

  export type TagOnItemUncheckedCreateNestedManyWithoutItemInput = {
    create?: XOR<TagOnItemCreateWithoutItemInput, TagOnItemUncheckedCreateWithoutItemInput> | TagOnItemCreateWithoutItemInput[] | TagOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutItemInput | TagOnItemCreateOrConnectWithoutItemInput[]
    createMany?: TagOnItemCreateManyItemInputEnvelope
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
  }

  export type EnumMediaTypeFieldUpdateOperationsInput = {
    set?: $Enums.MediaType
  }

  export type NullableEnumDatePrecisionFieldUpdateOperationsInput = {
    set?: $Enums.DatePrecision | null
  }

  export type EventUpdateOneWithoutItemsNestedInput = {
    create?: XOR<EventCreateWithoutItemsInput, EventUncheckedCreateWithoutItemsInput>
    connectOrCreate?: EventCreateOrConnectWithoutItemsInput
    upsert?: EventUpsertWithoutItemsInput
    disconnect?: EventWhereInput | boolean
    delete?: EventWhereInput | boolean
    connect?: EventWhereUniqueInput
    update?: XOR<XOR<EventUpdateToOneWithWhereWithoutItemsInput, EventUpdateWithoutItemsInput>, EventUncheckedUpdateWithoutItemsInput>
  }

  export type CollectionOnItemUpdateManyWithoutItemNestedInput = {
    create?: XOR<CollectionOnItemCreateWithoutItemInput, CollectionOnItemUncheckedCreateWithoutItemInput> | CollectionOnItemCreateWithoutItemInput[] | CollectionOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutItemInput | CollectionOnItemCreateOrConnectWithoutItemInput[]
    upsert?: CollectionOnItemUpsertWithWhereUniqueWithoutItemInput | CollectionOnItemUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: CollectionOnItemCreateManyItemInputEnvelope
    set?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    disconnect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    delete?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    update?: CollectionOnItemUpdateWithWhereUniqueWithoutItemInput | CollectionOnItemUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: CollectionOnItemUpdateManyWithWhereWithoutItemInput | CollectionOnItemUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: CollectionOnItemScalarWhereInput | CollectionOnItemScalarWhereInput[]
  }

  export type PersonOnItemUpdateManyWithoutItemNestedInput = {
    create?: XOR<PersonOnItemCreateWithoutItemInput, PersonOnItemUncheckedCreateWithoutItemInput> | PersonOnItemCreateWithoutItemInput[] | PersonOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutItemInput | PersonOnItemCreateOrConnectWithoutItemInput[]
    upsert?: PersonOnItemUpsertWithWhereUniqueWithoutItemInput | PersonOnItemUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: PersonOnItemCreateManyItemInputEnvelope
    set?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    disconnect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    delete?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    update?: PersonOnItemUpdateWithWhereUniqueWithoutItemInput | PersonOnItemUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: PersonOnItemUpdateManyWithWhereWithoutItemInput | PersonOnItemUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: PersonOnItemScalarWhereInput | PersonOnItemScalarWhereInput[]
  }

  export type MediaFileUpdateManyWithoutItemNestedInput = {
    create?: XOR<MediaFileCreateWithoutItemInput, MediaFileUncheckedCreateWithoutItemInput> | MediaFileCreateWithoutItemInput[] | MediaFileUncheckedCreateWithoutItemInput[]
    connectOrCreate?: MediaFileCreateOrConnectWithoutItemInput | MediaFileCreateOrConnectWithoutItemInput[]
    upsert?: MediaFileUpsertWithWhereUniqueWithoutItemInput | MediaFileUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: MediaFileCreateManyItemInputEnvelope
    set?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    disconnect?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    delete?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    connect?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    update?: MediaFileUpdateWithWhereUniqueWithoutItemInput | MediaFileUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: MediaFileUpdateManyWithWhereWithoutItemInput | MediaFileUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: MediaFileScalarWhereInput | MediaFileScalarWhereInput[]
  }

  export type TagOnItemUpdateManyWithoutItemNestedInput = {
    create?: XOR<TagOnItemCreateWithoutItemInput, TagOnItemUncheckedCreateWithoutItemInput> | TagOnItemCreateWithoutItemInput[] | TagOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutItemInput | TagOnItemCreateOrConnectWithoutItemInput[]
    upsert?: TagOnItemUpsertWithWhereUniqueWithoutItemInput | TagOnItemUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: TagOnItemCreateManyItemInputEnvelope
    set?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    disconnect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    delete?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    update?: TagOnItemUpdateWithWhereUniqueWithoutItemInput | TagOnItemUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: TagOnItemUpdateManyWithWhereWithoutItemInput | TagOnItemUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: TagOnItemScalarWhereInput | TagOnItemScalarWhereInput[]
  }

  export type CollectionOnItemUncheckedUpdateManyWithoutItemNestedInput = {
    create?: XOR<CollectionOnItemCreateWithoutItemInput, CollectionOnItemUncheckedCreateWithoutItemInput> | CollectionOnItemCreateWithoutItemInput[] | CollectionOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: CollectionOnItemCreateOrConnectWithoutItemInput | CollectionOnItemCreateOrConnectWithoutItemInput[]
    upsert?: CollectionOnItemUpsertWithWhereUniqueWithoutItemInput | CollectionOnItemUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: CollectionOnItemCreateManyItemInputEnvelope
    set?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    disconnect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    delete?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    connect?: CollectionOnItemWhereUniqueInput | CollectionOnItemWhereUniqueInput[]
    update?: CollectionOnItemUpdateWithWhereUniqueWithoutItemInput | CollectionOnItemUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: CollectionOnItemUpdateManyWithWhereWithoutItemInput | CollectionOnItemUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: CollectionOnItemScalarWhereInput | CollectionOnItemScalarWhereInput[]
  }

  export type PersonOnItemUncheckedUpdateManyWithoutItemNestedInput = {
    create?: XOR<PersonOnItemCreateWithoutItemInput, PersonOnItemUncheckedCreateWithoutItemInput> | PersonOnItemCreateWithoutItemInput[] | PersonOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutItemInput | PersonOnItemCreateOrConnectWithoutItemInput[]
    upsert?: PersonOnItemUpsertWithWhereUniqueWithoutItemInput | PersonOnItemUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: PersonOnItemCreateManyItemInputEnvelope
    set?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    disconnect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    delete?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    update?: PersonOnItemUpdateWithWhereUniqueWithoutItemInput | PersonOnItemUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: PersonOnItemUpdateManyWithWhereWithoutItemInput | PersonOnItemUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: PersonOnItemScalarWhereInput | PersonOnItemScalarWhereInput[]
  }

  export type MediaFileUncheckedUpdateManyWithoutItemNestedInput = {
    create?: XOR<MediaFileCreateWithoutItemInput, MediaFileUncheckedCreateWithoutItemInput> | MediaFileCreateWithoutItemInput[] | MediaFileUncheckedCreateWithoutItemInput[]
    connectOrCreate?: MediaFileCreateOrConnectWithoutItemInput | MediaFileCreateOrConnectWithoutItemInput[]
    upsert?: MediaFileUpsertWithWhereUniqueWithoutItemInput | MediaFileUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: MediaFileCreateManyItemInputEnvelope
    set?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    disconnect?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    delete?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    connect?: MediaFileWhereUniqueInput | MediaFileWhereUniqueInput[]
    update?: MediaFileUpdateWithWhereUniqueWithoutItemInput | MediaFileUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: MediaFileUpdateManyWithWhereWithoutItemInput | MediaFileUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: MediaFileScalarWhereInput | MediaFileScalarWhereInput[]
  }

  export type TagOnItemUncheckedUpdateManyWithoutItemNestedInput = {
    create?: XOR<TagOnItemCreateWithoutItemInput, TagOnItemUncheckedCreateWithoutItemInput> | TagOnItemCreateWithoutItemInput[] | TagOnItemUncheckedCreateWithoutItemInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutItemInput | TagOnItemCreateOrConnectWithoutItemInput[]
    upsert?: TagOnItemUpsertWithWhereUniqueWithoutItemInput | TagOnItemUpsertWithWhereUniqueWithoutItemInput[]
    createMany?: TagOnItemCreateManyItemInputEnvelope
    set?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    disconnect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    delete?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    update?: TagOnItemUpdateWithWhereUniqueWithoutItemInput | TagOnItemUpdateWithWhereUniqueWithoutItemInput[]
    updateMany?: TagOnItemUpdateManyWithWhereWithoutItemInput | TagOnItemUpdateManyWithWhereWithoutItemInput[]
    deleteMany?: TagOnItemScalarWhereInput | TagOnItemScalarWhereInput[]
  }

  export type ItemCreateNestedOneWithoutCollectionsInput = {
    create?: XOR<ItemCreateWithoutCollectionsInput, ItemUncheckedCreateWithoutCollectionsInput>
    connectOrCreate?: ItemCreateOrConnectWithoutCollectionsInput
    connect?: ItemWhereUniqueInput
  }

  export type CollectionCreateNestedOneWithoutItemsInput = {
    create?: XOR<CollectionCreateWithoutItemsInput, CollectionUncheckedCreateWithoutItemsInput>
    connectOrCreate?: CollectionCreateOrConnectWithoutItemsInput
    connect?: CollectionWhereUniqueInput
  }

  export type ItemUpdateOneRequiredWithoutCollectionsNestedInput = {
    create?: XOR<ItemCreateWithoutCollectionsInput, ItemUncheckedCreateWithoutCollectionsInput>
    connectOrCreate?: ItemCreateOrConnectWithoutCollectionsInput
    upsert?: ItemUpsertWithoutCollectionsInput
    connect?: ItemWhereUniqueInput
    update?: XOR<XOR<ItemUpdateToOneWithWhereWithoutCollectionsInput, ItemUpdateWithoutCollectionsInput>, ItemUncheckedUpdateWithoutCollectionsInput>
  }

  export type CollectionUpdateOneRequiredWithoutItemsNestedInput = {
    create?: XOR<CollectionCreateWithoutItemsInput, CollectionUncheckedCreateWithoutItemsInput>
    connectOrCreate?: CollectionCreateOrConnectWithoutItemsInput
    upsert?: CollectionUpsertWithoutItemsInput
    connect?: CollectionWhereUniqueInput
    update?: XOR<XOR<CollectionUpdateToOneWithWhereWithoutItemsInput, CollectionUpdateWithoutItemsInput>, CollectionUncheckedUpdateWithoutItemsInput>
  }

  export type PersonOnItemCreateNestedManyWithoutPersonInput = {
    create?: XOR<PersonOnItemCreateWithoutPersonInput, PersonOnItemUncheckedCreateWithoutPersonInput> | PersonOnItemCreateWithoutPersonInput[] | PersonOnItemUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutPersonInput | PersonOnItemCreateOrConnectWithoutPersonInput[]
    createMany?: PersonOnItemCreateManyPersonInputEnvelope
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
  }

  export type PersonAlbumImageCreateNestedManyWithoutPersonInput = {
    create?: XOR<PersonAlbumImageCreateWithoutPersonInput, PersonAlbumImageUncheckedCreateWithoutPersonInput> | PersonAlbumImageCreateWithoutPersonInput[] | PersonAlbumImageUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonAlbumImageCreateOrConnectWithoutPersonInput | PersonAlbumImageCreateOrConnectWithoutPersonInput[]
    createMany?: PersonAlbumImageCreateManyPersonInputEnvelope
    connect?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
  }

  export type CollectionOnPersonCreateNestedManyWithoutPersonInput = {
    create?: XOR<CollectionOnPersonCreateWithoutPersonInput, CollectionOnPersonUncheckedCreateWithoutPersonInput> | CollectionOnPersonCreateWithoutPersonInput[] | CollectionOnPersonUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutPersonInput | CollectionOnPersonCreateOrConnectWithoutPersonInput[]
    createMany?: CollectionOnPersonCreateManyPersonInputEnvelope
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
  }

  export type PersonOnItemUncheckedCreateNestedManyWithoutPersonInput = {
    create?: XOR<PersonOnItemCreateWithoutPersonInput, PersonOnItemUncheckedCreateWithoutPersonInput> | PersonOnItemCreateWithoutPersonInput[] | PersonOnItemUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutPersonInput | PersonOnItemCreateOrConnectWithoutPersonInput[]
    createMany?: PersonOnItemCreateManyPersonInputEnvelope
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
  }

  export type PersonAlbumImageUncheckedCreateNestedManyWithoutPersonInput = {
    create?: XOR<PersonAlbumImageCreateWithoutPersonInput, PersonAlbumImageUncheckedCreateWithoutPersonInput> | PersonAlbumImageCreateWithoutPersonInput[] | PersonAlbumImageUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonAlbumImageCreateOrConnectWithoutPersonInput | PersonAlbumImageCreateOrConnectWithoutPersonInput[]
    createMany?: PersonAlbumImageCreateManyPersonInputEnvelope
    connect?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
  }

  export type CollectionOnPersonUncheckedCreateNestedManyWithoutPersonInput = {
    create?: XOR<CollectionOnPersonCreateWithoutPersonInput, CollectionOnPersonUncheckedCreateWithoutPersonInput> | CollectionOnPersonCreateWithoutPersonInput[] | CollectionOnPersonUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutPersonInput | CollectionOnPersonCreateOrConnectWithoutPersonInput[]
    createMany?: CollectionOnPersonCreateManyPersonInputEnvelope
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
  }

  export type PersonOnItemUpdateManyWithoutPersonNestedInput = {
    create?: XOR<PersonOnItemCreateWithoutPersonInput, PersonOnItemUncheckedCreateWithoutPersonInput> | PersonOnItemCreateWithoutPersonInput[] | PersonOnItemUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutPersonInput | PersonOnItemCreateOrConnectWithoutPersonInput[]
    upsert?: PersonOnItemUpsertWithWhereUniqueWithoutPersonInput | PersonOnItemUpsertWithWhereUniqueWithoutPersonInput[]
    createMany?: PersonOnItemCreateManyPersonInputEnvelope
    set?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    disconnect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    delete?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    update?: PersonOnItemUpdateWithWhereUniqueWithoutPersonInput | PersonOnItemUpdateWithWhereUniqueWithoutPersonInput[]
    updateMany?: PersonOnItemUpdateManyWithWhereWithoutPersonInput | PersonOnItemUpdateManyWithWhereWithoutPersonInput[]
    deleteMany?: PersonOnItemScalarWhereInput | PersonOnItemScalarWhereInput[]
  }

  export type PersonAlbumImageUpdateManyWithoutPersonNestedInput = {
    create?: XOR<PersonAlbumImageCreateWithoutPersonInput, PersonAlbumImageUncheckedCreateWithoutPersonInput> | PersonAlbumImageCreateWithoutPersonInput[] | PersonAlbumImageUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonAlbumImageCreateOrConnectWithoutPersonInput | PersonAlbumImageCreateOrConnectWithoutPersonInput[]
    upsert?: PersonAlbumImageUpsertWithWhereUniqueWithoutPersonInput | PersonAlbumImageUpsertWithWhereUniqueWithoutPersonInput[]
    createMany?: PersonAlbumImageCreateManyPersonInputEnvelope
    set?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    disconnect?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    delete?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    connect?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    update?: PersonAlbumImageUpdateWithWhereUniqueWithoutPersonInput | PersonAlbumImageUpdateWithWhereUniqueWithoutPersonInput[]
    updateMany?: PersonAlbumImageUpdateManyWithWhereWithoutPersonInput | PersonAlbumImageUpdateManyWithWhereWithoutPersonInput[]
    deleteMany?: PersonAlbumImageScalarWhereInput | PersonAlbumImageScalarWhereInput[]
  }

  export type CollectionOnPersonUpdateManyWithoutPersonNestedInput = {
    create?: XOR<CollectionOnPersonCreateWithoutPersonInput, CollectionOnPersonUncheckedCreateWithoutPersonInput> | CollectionOnPersonCreateWithoutPersonInput[] | CollectionOnPersonUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutPersonInput | CollectionOnPersonCreateOrConnectWithoutPersonInput[]
    upsert?: CollectionOnPersonUpsertWithWhereUniqueWithoutPersonInput | CollectionOnPersonUpsertWithWhereUniqueWithoutPersonInput[]
    createMany?: CollectionOnPersonCreateManyPersonInputEnvelope
    set?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    disconnect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    delete?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    update?: CollectionOnPersonUpdateWithWhereUniqueWithoutPersonInput | CollectionOnPersonUpdateWithWhereUniqueWithoutPersonInput[]
    updateMany?: CollectionOnPersonUpdateManyWithWhereWithoutPersonInput | CollectionOnPersonUpdateManyWithWhereWithoutPersonInput[]
    deleteMany?: CollectionOnPersonScalarWhereInput | CollectionOnPersonScalarWhereInput[]
  }

  export type PersonOnItemUncheckedUpdateManyWithoutPersonNestedInput = {
    create?: XOR<PersonOnItemCreateWithoutPersonInput, PersonOnItemUncheckedCreateWithoutPersonInput> | PersonOnItemCreateWithoutPersonInput[] | PersonOnItemUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonOnItemCreateOrConnectWithoutPersonInput | PersonOnItemCreateOrConnectWithoutPersonInput[]
    upsert?: PersonOnItemUpsertWithWhereUniqueWithoutPersonInput | PersonOnItemUpsertWithWhereUniqueWithoutPersonInput[]
    createMany?: PersonOnItemCreateManyPersonInputEnvelope
    set?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    disconnect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    delete?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    connect?: PersonOnItemWhereUniqueInput | PersonOnItemWhereUniqueInput[]
    update?: PersonOnItemUpdateWithWhereUniqueWithoutPersonInput | PersonOnItemUpdateWithWhereUniqueWithoutPersonInput[]
    updateMany?: PersonOnItemUpdateManyWithWhereWithoutPersonInput | PersonOnItemUpdateManyWithWhereWithoutPersonInput[]
    deleteMany?: PersonOnItemScalarWhereInput | PersonOnItemScalarWhereInput[]
  }

  export type PersonAlbumImageUncheckedUpdateManyWithoutPersonNestedInput = {
    create?: XOR<PersonAlbumImageCreateWithoutPersonInput, PersonAlbumImageUncheckedCreateWithoutPersonInput> | PersonAlbumImageCreateWithoutPersonInput[] | PersonAlbumImageUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: PersonAlbumImageCreateOrConnectWithoutPersonInput | PersonAlbumImageCreateOrConnectWithoutPersonInput[]
    upsert?: PersonAlbumImageUpsertWithWhereUniqueWithoutPersonInput | PersonAlbumImageUpsertWithWhereUniqueWithoutPersonInput[]
    createMany?: PersonAlbumImageCreateManyPersonInputEnvelope
    set?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    disconnect?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    delete?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    connect?: PersonAlbumImageWhereUniqueInput | PersonAlbumImageWhereUniqueInput[]
    update?: PersonAlbumImageUpdateWithWhereUniqueWithoutPersonInput | PersonAlbumImageUpdateWithWhereUniqueWithoutPersonInput[]
    updateMany?: PersonAlbumImageUpdateManyWithWhereWithoutPersonInput | PersonAlbumImageUpdateManyWithWhereWithoutPersonInput[]
    deleteMany?: PersonAlbumImageScalarWhereInput | PersonAlbumImageScalarWhereInput[]
  }

  export type CollectionOnPersonUncheckedUpdateManyWithoutPersonNestedInput = {
    create?: XOR<CollectionOnPersonCreateWithoutPersonInput, CollectionOnPersonUncheckedCreateWithoutPersonInput> | CollectionOnPersonCreateWithoutPersonInput[] | CollectionOnPersonUncheckedCreateWithoutPersonInput[]
    connectOrCreate?: CollectionOnPersonCreateOrConnectWithoutPersonInput | CollectionOnPersonCreateOrConnectWithoutPersonInput[]
    upsert?: CollectionOnPersonUpsertWithWhereUniqueWithoutPersonInput | CollectionOnPersonUpsertWithWhereUniqueWithoutPersonInput[]
    createMany?: CollectionOnPersonCreateManyPersonInputEnvelope
    set?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    disconnect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    delete?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    connect?: CollectionOnPersonWhereUniqueInput | CollectionOnPersonWhereUniqueInput[]
    update?: CollectionOnPersonUpdateWithWhereUniqueWithoutPersonInput | CollectionOnPersonUpdateWithWhereUniqueWithoutPersonInput[]
    updateMany?: CollectionOnPersonUpdateManyWithWhereWithoutPersonInput | CollectionOnPersonUpdateManyWithWhereWithoutPersonInput[]
    deleteMany?: CollectionOnPersonScalarWhereInput | CollectionOnPersonScalarWhereInput[]
  }

  export type PersonCreateNestedOneWithoutAlbumImagesInput = {
    create?: XOR<PersonCreateWithoutAlbumImagesInput, PersonUncheckedCreateWithoutAlbumImagesInput>
    connectOrCreate?: PersonCreateOrConnectWithoutAlbumImagesInput
    connect?: PersonWhereUniqueInput
  }

  export type NullableIntFieldUpdateOperationsInput = {
    set?: number | null
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type PersonUpdateOneRequiredWithoutAlbumImagesNestedInput = {
    create?: XOR<PersonCreateWithoutAlbumImagesInput, PersonUncheckedCreateWithoutAlbumImagesInput>
    connectOrCreate?: PersonCreateOrConnectWithoutAlbumImagesInput
    upsert?: PersonUpsertWithoutAlbumImagesInput
    connect?: PersonWhereUniqueInput
    update?: XOR<XOR<PersonUpdateToOneWithWhereWithoutAlbumImagesInput, PersonUpdateWithoutAlbumImagesInput>, PersonUncheckedUpdateWithoutAlbumImagesInput>
  }

  export type ItemCreateNestedOneWithoutPeopleInput = {
    create?: XOR<ItemCreateWithoutPeopleInput, ItemUncheckedCreateWithoutPeopleInput>
    connectOrCreate?: ItemCreateOrConnectWithoutPeopleInput
    connect?: ItemWhereUniqueInput
  }

  export type PersonCreateNestedOneWithoutItemsInput = {
    create?: XOR<PersonCreateWithoutItemsInput, PersonUncheckedCreateWithoutItemsInput>
    connectOrCreate?: PersonCreateOrConnectWithoutItemsInput
    connect?: PersonWhereUniqueInput
  }

  export type ItemUpdateOneRequiredWithoutPeopleNestedInput = {
    create?: XOR<ItemCreateWithoutPeopleInput, ItemUncheckedCreateWithoutPeopleInput>
    connectOrCreate?: ItemCreateOrConnectWithoutPeopleInput
    upsert?: ItemUpsertWithoutPeopleInput
    connect?: ItemWhereUniqueInput
    update?: XOR<XOR<ItemUpdateToOneWithWhereWithoutPeopleInput, ItemUpdateWithoutPeopleInput>, ItemUncheckedUpdateWithoutPeopleInput>
  }

  export type PersonUpdateOneRequiredWithoutItemsNestedInput = {
    create?: XOR<PersonCreateWithoutItemsInput, PersonUncheckedCreateWithoutItemsInput>
    connectOrCreate?: PersonCreateOrConnectWithoutItemsInput
    upsert?: PersonUpsertWithoutItemsInput
    connect?: PersonWhereUniqueInput
    update?: XOR<XOR<PersonUpdateToOneWithWhereWithoutItemsInput, PersonUpdateWithoutItemsInput>, PersonUncheckedUpdateWithoutItemsInput>
  }

  export type ItemCreateNestedManyWithoutEventInput = {
    create?: XOR<ItemCreateWithoutEventInput, ItemUncheckedCreateWithoutEventInput> | ItemCreateWithoutEventInput[] | ItemUncheckedCreateWithoutEventInput[]
    connectOrCreate?: ItemCreateOrConnectWithoutEventInput | ItemCreateOrConnectWithoutEventInput[]
    createMany?: ItemCreateManyEventInputEnvelope
    connect?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
  }

  export type ItemUncheckedCreateNestedManyWithoutEventInput = {
    create?: XOR<ItemCreateWithoutEventInput, ItemUncheckedCreateWithoutEventInput> | ItemCreateWithoutEventInput[] | ItemUncheckedCreateWithoutEventInput[]
    connectOrCreate?: ItemCreateOrConnectWithoutEventInput | ItemCreateOrConnectWithoutEventInput[]
    createMany?: ItemCreateManyEventInputEnvelope
    connect?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
  }

  export type ItemUpdateManyWithoutEventNestedInput = {
    create?: XOR<ItemCreateWithoutEventInput, ItemUncheckedCreateWithoutEventInput> | ItemCreateWithoutEventInput[] | ItemUncheckedCreateWithoutEventInput[]
    connectOrCreate?: ItemCreateOrConnectWithoutEventInput | ItemCreateOrConnectWithoutEventInput[]
    upsert?: ItemUpsertWithWhereUniqueWithoutEventInput | ItemUpsertWithWhereUniqueWithoutEventInput[]
    createMany?: ItemCreateManyEventInputEnvelope
    set?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    disconnect?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    delete?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    connect?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    update?: ItemUpdateWithWhereUniqueWithoutEventInput | ItemUpdateWithWhereUniqueWithoutEventInput[]
    updateMany?: ItemUpdateManyWithWhereWithoutEventInput | ItemUpdateManyWithWhereWithoutEventInput[]
    deleteMany?: ItemScalarWhereInput | ItemScalarWhereInput[]
  }

  export type ItemUncheckedUpdateManyWithoutEventNestedInput = {
    create?: XOR<ItemCreateWithoutEventInput, ItemUncheckedCreateWithoutEventInput> | ItemCreateWithoutEventInput[] | ItemUncheckedCreateWithoutEventInput[]
    connectOrCreate?: ItemCreateOrConnectWithoutEventInput | ItemCreateOrConnectWithoutEventInput[]
    upsert?: ItemUpsertWithWhereUniqueWithoutEventInput | ItemUpsertWithWhereUniqueWithoutEventInput[]
    createMany?: ItemCreateManyEventInputEnvelope
    set?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    disconnect?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    delete?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    connect?: ItemWhereUniqueInput | ItemWhereUniqueInput[]
    update?: ItemUpdateWithWhereUniqueWithoutEventInput | ItemUpdateWithWhereUniqueWithoutEventInput[]
    updateMany?: ItemUpdateManyWithWhereWithoutEventInput | ItemUpdateManyWithWhereWithoutEventInput[]
    deleteMany?: ItemScalarWhereInput | ItemScalarWhereInput[]
  }

  export type ItemCreateNestedOneWithoutFilesInput = {
    create?: XOR<ItemCreateWithoutFilesInput, ItemUncheckedCreateWithoutFilesInput>
    connectOrCreate?: ItemCreateOrConnectWithoutFilesInput
    connect?: ItemWhereUniqueInput
  }

  export type ItemUpdateOneRequiredWithoutFilesNestedInput = {
    create?: XOR<ItemCreateWithoutFilesInput, ItemUncheckedCreateWithoutFilesInput>
    connectOrCreate?: ItemCreateOrConnectWithoutFilesInput
    upsert?: ItemUpsertWithoutFilesInput
    connect?: ItemWhereUniqueInput
    update?: XOR<XOR<ItemUpdateToOneWithWhereWithoutFilesInput, ItemUpdateWithoutFilesInput>, ItemUncheckedUpdateWithoutFilesInput>
  }

  export type TagOnItemCreateNestedManyWithoutTagInput = {
    create?: XOR<TagOnItemCreateWithoutTagInput, TagOnItemUncheckedCreateWithoutTagInput> | TagOnItemCreateWithoutTagInput[] | TagOnItemUncheckedCreateWithoutTagInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutTagInput | TagOnItemCreateOrConnectWithoutTagInput[]
    createMany?: TagOnItemCreateManyTagInputEnvelope
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
  }

  export type TagOnItemUncheckedCreateNestedManyWithoutTagInput = {
    create?: XOR<TagOnItemCreateWithoutTagInput, TagOnItemUncheckedCreateWithoutTagInput> | TagOnItemCreateWithoutTagInput[] | TagOnItemUncheckedCreateWithoutTagInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutTagInput | TagOnItemCreateOrConnectWithoutTagInput[]
    createMany?: TagOnItemCreateManyTagInputEnvelope
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
  }

  export type TagOnItemUpdateManyWithoutTagNestedInput = {
    create?: XOR<TagOnItemCreateWithoutTagInput, TagOnItemUncheckedCreateWithoutTagInput> | TagOnItemCreateWithoutTagInput[] | TagOnItemUncheckedCreateWithoutTagInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutTagInput | TagOnItemCreateOrConnectWithoutTagInput[]
    upsert?: TagOnItemUpsertWithWhereUniqueWithoutTagInput | TagOnItemUpsertWithWhereUniqueWithoutTagInput[]
    createMany?: TagOnItemCreateManyTagInputEnvelope
    set?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    disconnect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    delete?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    update?: TagOnItemUpdateWithWhereUniqueWithoutTagInput | TagOnItemUpdateWithWhereUniqueWithoutTagInput[]
    updateMany?: TagOnItemUpdateManyWithWhereWithoutTagInput | TagOnItemUpdateManyWithWhereWithoutTagInput[]
    deleteMany?: TagOnItemScalarWhereInput | TagOnItemScalarWhereInput[]
  }

  export type TagOnItemUncheckedUpdateManyWithoutTagNestedInput = {
    create?: XOR<TagOnItemCreateWithoutTagInput, TagOnItemUncheckedCreateWithoutTagInput> | TagOnItemCreateWithoutTagInput[] | TagOnItemUncheckedCreateWithoutTagInput[]
    connectOrCreate?: TagOnItemCreateOrConnectWithoutTagInput | TagOnItemCreateOrConnectWithoutTagInput[]
    upsert?: TagOnItemUpsertWithWhereUniqueWithoutTagInput | TagOnItemUpsertWithWhereUniqueWithoutTagInput[]
    createMany?: TagOnItemCreateManyTagInputEnvelope
    set?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    disconnect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    delete?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    connect?: TagOnItemWhereUniqueInput | TagOnItemWhereUniqueInput[]
    update?: TagOnItemUpdateWithWhereUniqueWithoutTagInput | TagOnItemUpdateWithWhereUniqueWithoutTagInput[]
    updateMany?: TagOnItemUpdateManyWithWhereWithoutTagInput | TagOnItemUpdateManyWithWhereWithoutTagInput[]
    deleteMany?: TagOnItemScalarWhereInput | TagOnItemScalarWhereInput[]
  }

  export type ItemCreateNestedOneWithoutTagsInput = {
    create?: XOR<ItemCreateWithoutTagsInput, ItemUncheckedCreateWithoutTagsInput>
    connectOrCreate?: ItemCreateOrConnectWithoutTagsInput
    connect?: ItemWhereUniqueInput
  }

  export type TagCreateNestedOneWithoutItemsInput = {
    create?: XOR<TagCreateWithoutItemsInput, TagUncheckedCreateWithoutItemsInput>
    connectOrCreate?: TagCreateOrConnectWithoutItemsInput
    connect?: TagWhereUniqueInput
  }

  export type ItemUpdateOneRequiredWithoutTagsNestedInput = {
    create?: XOR<ItemCreateWithoutTagsInput, ItemUncheckedCreateWithoutTagsInput>
    connectOrCreate?: ItemCreateOrConnectWithoutTagsInput
    upsert?: ItemUpsertWithoutTagsInput
    connect?: ItemWhereUniqueInput
    update?: XOR<XOR<ItemUpdateToOneWithWhereWithoutTagsInput, ItemUpdateWithoutTagsInput>, ItemUncheckedUpdateWithoutTagsInput>
  }

  export type TagUpdateOneRequiredWithoutItemsNestedInput = {
    create?: XOR<TagCreateWithoutItemsInput, TagUncheckedCreateWithoutItemsInput>
    connectOrCreate?: TagCreateOrConnectWithoutItemsInput
    upsert?: TagUpsertWithoutItemsInput
    connect?: TagWhereUniqueInput
    update?: XOR<XOR<TagUpdateToOneWithWhereWithoutItemsInput, TagUpdateWithoutItemsInput>, TagUncheckedUpdateWithoutItemsInput>
  }

  export type AuditLogCreateNestedManyWithoutUserInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
  }

  export type AuditLogUncheckedCreateNestedManyWithoutUserInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
  }

  export type EnumRoleFieldUpdateOperationsInput = {
    set?: $Enums.Role
  }

  export type AuditLogUpdateManyWithoutUserNestedInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    upsert?: AuditLogUpsertWithWhereUniqueWithoutUserInput | AuditLogUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    set?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    disconnect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    delete?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    update?: AuditLogUpdateWithWhereUniqueWithoutUserInput | AuditLogUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: AuditLogUpdateManyWithWhereWithoutUserInput | AuditLogUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
  }

  export type AuditLogUncheckedUpdateManyWithoutUserNestedInput = {
    create?: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput> | AuditLogCreateWithoutUserInput[] | AuditLogUncheckedCreateWithoutUserInput[]
    connectOrCreate?: AuditLogCreateOrConnectWithoutUserInput | AuditLogCreateOrConnectWithoutUserInput[]
    upsert?: AuditLogUpsertWithWhereUniqueWithoutUserInput | AuditLogUpsertWithWhereUniqueWithoutUserInput[]
    createMany?: AuditLogCreateManyUserInputEnvelope
    set?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    disconnect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    delete?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    connect?: AuditLogWhereUniqueInput | AuditLogWhereUniqueInput[]
    update?: AuditLogUpdateWithWhereUniqueWithoutUserInput | AuditLogUpdateWithWhereUniqueWithoutUserInput[]
    updateMany?: AuditLogUpdateManyWithWhereWithoutUserInput | AuditLogUpdateManyWithWhereWithoutUserInput[]
    deleteMany?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
  }

  export type UserCreateNestedOneWithoutAuditLogsInput = {
    create?: XOR<UserCreateWithoutAuditLogsInput, UserUncheckedCreateWithoutAuditLogsInput>
    connectOrCreate?: UserCreateOrConnectWithoutAuditLogsInput
    connect?: UserWhereUniqueInput
  }

  export type UserUpdateOneWithoutAuditLogsNestedInput = {
    create?: XOR<UserCreateWithoutAuditLogsInput, UserUncheckedCreateWithoutAuditLogsInput>
    connectOrCreate?: UserCreateOrConnectWithoutAuditLogsInput
    upsert?: UserUpsertWithoutAuditLogsInput
    disconnect?: UserWhereInput | boolean
    delete?: UserWhereInput | boolean
    connect?: UserWhereUniqueInput
    update?: XOR<XOR<UserUpdateToOneWithWhereWithoutAuditLogsInput, UserUpdateWithoutAuditLogsInput>, UserUncheckedUpdateWithoutAuditLogsInput>
  }

  export type NestedStringFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringFilter<$PrismaModel> | string
  }

  export type NestedStringNullableFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableFilter<$PrismaModel> | string | null
  }

  export type NestedIntFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntFilter<$PrismaModel> | number
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedDateTimeFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeFilter<$PrismaModel> | Date | string
  }

  export type NestedStringWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel>
    in?: string[] | ListStringFieldRefInput<$PrismaModel>
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel>
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringWithAggregatesFilter<$PrismaModel> | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedStringFilter<$PrismaModel>
    _max?: NestedStringFilter<$PrismaModel>
  }

  export type NestedStringNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: string | StringFieldRefInput<$PrismaModel> | null
    in?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    notIn?: string[] | ListStringFieldRefInput<$PrismaModel> | null
    lt?: string | StringFieldRefInput<$PrismaModel>
    lte?: string | StringFieldRefInput<$PrismaModel>
    gt?: string | StringFieldRefInput<$PrismaModel>
    gte?: string | StringFieldRefInput<$PrismaModel>
    contains?: string | StringFieldRefInput<$PrismaModel>
    startsWith?: string | StringFieldRefInput<$PrismaModel>
    endsWith?: string | StringFieldRefInput<$PrismaModel>
    not?: NestedStringNullableWithAggregatesFilter<$PrismaModel> | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedStringNullableFilter<$PrismaModel>
    _max?: NestedStringNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableFilter<$PrismaModel> | number | null
  }

  export type NestedIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel>
    in?: number[] | ListIntFieldRefInput<$PrismaModel>
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel>
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntWithAggregatesFilter<$PrismaModel> | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedIntFilter<$PrismaModel>
    _min?: NestedIntFilter<$PrismaModel>
    _max?: NestedIntFilter<$PrismaModel>
  }

  export type NestedFloatFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel>
    in?: number[] | ListFloatFieldRefInput<$PrismaModel>
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel>
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatFilter<$PrismaModel> | number
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedDateTimeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel>
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeWithAggregatesFilter<$PrismaModel> | Date | string
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedDateTimeFilter<$PrismaModel>
    _max?: NestedDateTimeFilter<$PrismaModel>
  }

  export type NestedDateTimeNullableFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableFilter<$PrismaModel> | Date | string | null
  }

  export type NestedEnumCollectionKindFilter<$PrismaModel = never> = {
    equals?: $Enums.CollectionKind | EnumCollectionKindFieldRefInput<$PrismaModel>
    in?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    notIn?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    not?: NestedEnumCollectionKindFilter<$PrismaModel> | $Enums.CollectionKind
  }

  export type NestedEnumPublishStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.PublishStatus | EnumPublishStatusFieldRefInput<$PrismaModel>
    in?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumPublishStatusFilter<$PrismaModel> | $Enums.PublishStatus
  }

  export type NestedDateTimeNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: Date | string | DateTimeFieldRefInput<$PrismaModel> | null
    in?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    notIn?: Date[] | string[] | ListDateTimeFieldRefInput<$PrismaModel> | null
    lt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    lte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gt?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    gte?: Date | string | DateTimeFieldRefInput<$PrismaModel>
    not?: NestedDateTimeNullableWithAggregatesFilter<$PrismaModel> | Date | string | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedDateTimeNullableFilter<$PrismaModel>
    _max?: NestedDateTimeNullableFilter<$PrismaModel>
  }

  export type NestedEnumCollectionKindWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.CollectionKind | EnumCollectionKindFieldRefInput<$PrismaModel>
    in?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    notIn?: $Enums.CollectionKind[] | ListEnumCollectionKindFieldRefInput<$PrismaModel>
    not?: NestedEnumCollectionKindWithAggregatesFilter<$PrismaModel> | $Enums.CollectionKind
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumCollectionKindFilter<$PrismaModel>
    _max?: NestedEnumCollectionKindFilter<$PrismaModel>
  }

  export type NestedEnumPublishStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.PublishStatus | EnumPublishStatusFieldRefInput<$PrismaModel>
    in?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.PublishStatus[] | ListEnumPublishStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumPublishStatusWithAggregatesFilter<$PrismaModel> | $Enums.PublishStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumPublishStatusFilter<$PrismaModel>
    _max?: NestedEnumPublishStatusFilter<$PrismaModel>
  }

  export type NestedEnumMediaTypeFilter<$PrismaModel = never> = {
    equals?: $Enums.MediaType | EnumMediaTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMediaTypeFilter<$PrismaModel> | $Enums.MediaType
  }

  export type NestedEnumDatePrecisionNullableFilter<$PrismaModel = never> = {
    equals?: $Enums.DatePrecision | EnumDatePrecisionFieldRefInput<$PrismaModel> | null
    in?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    not?: NestedEnumDatePrecisionNullableFilter<$PrismaModel> | $Enums.DatePrecision | null
  }

  export type NestedEnumMediaTypeWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.MediaType | EnumMediaTypeFieldRefInput<$PrismaModel>
    in?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    notIn?: $Enums.MediaType[] | ListEnumMediaTypeFieldRefInput<$PrismaModel>
    not?: NestedEnumMediaTypeWithAggregatesFilter<$PrismaModel> | $Enums.MediaType
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumMediaTypeFilter<$PrismaModel>
    _max?: NestedEnumMediaTypeFilter<$PrismaModel>
  }

  export type NestedEnumDatePrecisionNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.DatePrecision | EnumDatePrecisionFieldRefInput<$PrismaModel> | null
    in?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    notIn?: $Enums.DatePrecision[] | ListEnumDatePrecisionFieldRefInput<$PrismaModel> | null
    not?: NestedEnumDatePrecisionNullableWithAggregatesFilter<$PrismaModel> | $Enums.DatePrecision | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedEnumDatePrecisionNullableFilter<$PrismaModel>
    _max?: NestedEnumDatePrecisionNullableFilter<$PrismaModel>
  }

  export type NestedIntNullableWithAggregatesFilter<$PrismaModel = never> = {
    equals?: number | IntFieldRefInput<$PrismaModel> | null
    in?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListIntFieldRefInput<$PrismaModel> | null
    lt?: number | IntFieldRefInput<$PrismaModel>
    lte?: number | IntFieldRefInput<$PrismaModel>
    gt?: number | IntFieldRefInput<$PrismaModel>
    gte?: number | IntFieldRefInput<$PrismaModel>
    not?: NestedIntNullableWithAggregatesFilter<$PrismaModel> | number | null
    _count?: NestedIntNullableFilter<$PrismaModel>
    _avg?: NestedFloatNullableFilter<$PrismaModel>
    _sum?: NestedIntNullableFilter<$PrismaModel>
    _min?: NestedIntNullableFilter<$PrismaModel>
    _max?: NestedIntNullableFilter<$PrismaModel>
  }

  export type NestedFloatNullableFilter<$PrismaModel = never> = {
    equals?: number | FloatFieldRefInput<$PrismaModel> | null
    in?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    notIn?: number[] | ListFloatFieldRefInput<$PrismaModel> | null
    lt?: number | FloatFieldRefInput<$PrismaModel>
    lte?: number | FloatFieldRefInput<$PrismaModel>
    gt?: number | FloatFieldRefInput<$PrismaModel>
    gte?: number | FloatFieldRefInput<$PrismaModel>
    not?: NestedFloatNullableFilter<$PrismaModel> | number | null
  }

  export type NestedEnumRoleFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleFilter<$PrismaModel> | $Enums.Role
  }

  export type NestedEnumRoleWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.Role | EnumRoleFieldRefInput<$PrismaModel>
    in?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    notIn?: $Enums.Role[] | ListEnumRoleFieldRefInput<$PrismaModel>
    not?: NestedEnumRoleWithAggregatesFilter<$PrismaModel> | $Enums.Role
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumRoleFilter<$PrismaModel>
    _max?: NestedEnumRoleFilter<$PrismaModel>
  }
  export type NestedJsonNullableFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<NestedJsonNullableFilterBase<$PrismaModel>>, Exclude<keyof Required<NestedJsonNullableFilterBase<$PrismaModel>>, 'path'>>,
        Required<NestedJsonNullableFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<NestedJsonNullableFilterBase<$PrismaModel>>, 'path'>>

  export type NestedJsonNullableFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }
  export type NestedJsonFilter<$PrismaModel = never> =
    | PatchUndefined<
        Either<Required<NestedJsonFilterBase<$PrismaModel>>, Exclude<keyof Required<NestedJsonFilterBase<$PrismaModel>>, 'path'>>,
        Required<NestedJsonFilterBase<$PrismaModel>>
      >
    | OptionalFlat<Omit<Required<NestedJsonFilterBase<$PrismaModel>>, 'path'>>

  export type NestedJsonFilterBase<$PrismaModel = never> = {
    equals?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
    path?: string[]
    mode?: QueryMode | EnumQueryModeFieldRefInput<$PrismaModel>
    string_contains?: string | StringFieldRefInput<$PrismaModel>
    string_starts_with?: string | StringFieldRefInput<$PrismaModel>
    string_ends_with?: string | StringFieldRefInput<$PrismaModel>
    array_starts_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_ends_with?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    array_contains?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | null
    lt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    lte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gt?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    gte?: InputJsonValue | JsonFieldRefInput<$PrismaModel>
    not?: InputJsonValue | JsonFieldRefInput<$PrismaModel> | JsonNullValueFilter
  }

  export type CollectionCreateWithoutGroupInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: CollectionOnItemCreateNestedManyWithoutCollectionInput
    people?: CollectionOnPersonCreateNestedManyWithoutCollectionInput
  }

  export type CollectionUncheckedCreateWithoutGroupInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: CollectionOnItemUncheckedCreateNestedManyWithoutCollectionInput
    people?: CollectionOnPersonUncheckedCreateNestedManyWithoutCollectionInput
  }

  export type CollectionCreateOrConnectWithoutGroupInput = {
    where: CollectionWhereUniqueInput
    create: XOR<CollectionCreateWithoutGroupInput, CollectionUncheckedCreateWithoutGroupInput>
  }

  export type CollectionCreateManyGroupInputEnvelope = {
    data: CollectionCreateManyGroupInput | CollectionCreateManyGroupInput[]
    skipDuplicates?: boolean
  }

  export type CollectionUpsertWithWhereUniqueWithoutGroupInput = {
    where: CollectionWhereUniqueInput
    update: XOR<CollectionUpdateWithoutGroupInput, CollectionUncheckedUpdateWithoutGroupInput>
    create: XOR<CollectionCreateWithoutGroupInput, CollectionUncheckedCreateWithoutGroupInput>
  }

  export type CollectionUpdateWithWhereUniqueWithoutGroupInput = {
    where: CollectionWhereUniqueInput
    data: XOR<CollectionUpdateWithoutGroupInput, CollectionUncheckedUpdateWithoutGroupInput>
  }

  export type CollectionUpdateManyWithWhereWithoutGroupInput = {
    where: CollectionScalarWhereInput
    data: XOR<CollectionUpdateManyMutationInput, CollectionUncheckedUpdateManyWithoutGroupInput>
  }

  export type CollectionScalarWhereInput = {
    AND?: CollectionScalarWhereInput | CollectionScalarWhereInput[]
    OR?: CollectionScalarWhereInput[]
    NOT?: CollectionScalarWhereInput | CollectionScalarWhereInput[]
    id?: StringFilter<"Collection"> | string
    slug?: StringFilter<"Collection"> | string
    title?: StringFilter<"Collection"> | string
    description?: StringNullableFilter<"Collection"> | string | null
    coverUrl?: StringNullableFilter<"Collection"> | string | null
    eyebrow?: StringNullableFilter<"Collection"> | string | null
    position?: IntFilter<"Collection"> | number
    featured?: BoolFilter<"Collection"> | boolean
    referenceDate?: DateTimeNullableFilter<"Collection"> | Date | string | null
    kind?: EnumCollectionKindFilter<"Collection"> | $Enums.CollectionKind
    status?: EnumPublishStatusFilter<"Collection"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableFilter<"Collection"> | Date | string | null
    groupId?: StringNullableFilter<"Collection"> | string | null
    createdAt?: DateTimeFilter<"Collection"> | Date | string
    updatedAt?: DateTimeFilter<"Collection"> | Date | string
  }

  export type GroupCreateWithoutCollectionsInput = {
    id?: string
    slug: string
    name: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type GroupUncheckedCreateWithoutCollectionsInput = {
    id?: string
    slug: string
    name: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type GroupCreateOrConnectWithoutCollectionsInput = {
    where: GroupWhereUniqueInput
    create: XOR<GroupCreateWithoutCollectionsInput, GroupUncheckedCreateWithoutCollectionsInput>
  }

  export type CollectionOnItemCreateWithoutCollectionInput = {
    position?: number
    item: ItemCreateNestedOneWithoutCollectionsInput
  }

  export type CollectionOnItemUncheckedCreateWithoutCollectionInput = {
    itemId: string
    position?: number
  }

  export type CollectionOnItemCreateOrConnectWithoutCollectionInput = {
    where: CollectionOnItemWhereUniqueInput
    create: XOR<CollectionOnItemCreateWithoutCollectionInput, CollectionOnItemUncheckedCreateWithoutCollectionInput>
  }

  export type CollectionOnItemCreateManyCollectionInputEnvelope = {
    data: CollectionOnItemCreateManyCollectionInput | CollectionOnItemCreateManyCollectionInput[]
    skipDuplicates?: boolean
  }

  export type CollectionOnPersonCreateWithoutCollectionInput = {
    person: PersonCreateNestedOneWithoutCollectionsInput
  }

  export type CollectionOnPersonUncheckedCreateWithoutCollectionInput = {
    personId: string
  }

  export type CollectionOnPersonCreateOrConnectWithoutCollectionInput = {
    where: CollectionOnPersonWhereUniqueInput
    create: XOR<CollectionOnPersonCreateWithoutCollectionInput, CollectionOnPersonUncheckedCreateWithoutCollectionInput>
  }

  export type CollectionOnPersonCreateManyCollectionInputEnvelope = {
    data: CollectionOnPersonCreateManyCollectionInput | CollectionOnPersonCreateManyCollectionInput[]
    skipDuplicates?: boolean
  }

  export type GroupUpsertWithoutCollectionsInput = {
    update: XOR<GroupUpdateWithoutCollectionsInput, GroupUncheckedUpdateWithoutCollectionsInput>
    create: XOR<GroupCreateWithoutCollectionsInput, GroupUncheckedCreateWithoutCollectionsInput>
    where?: GroupWhereInput
  }

  export type GroupUpdateToOneWithWhereWithoutCollectionsInput = {
    where?: GroupWhereInput
    data: XOR<GroupUpdateWithoutCollectionsInput, GroupUncheckedUpdateWithoutCollectionsInput>
  }

  export type GroupUpdateWithoutCollectionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type GroupUncheckedUpdateWithoutCollectionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionOnItemUpsertWithWhereUniqueWithoutCollectionInput = {
    where: CollectionOnItemWhereUniqueInput
    update: XOR<CollectionOnItemUpdateWithoutCollectionInput, CollectionOnItemUncheckedUpdateWithoutCollectionInput>
    create: XOR<CollectionOnItemCreateWithoutCollectionInput, CollectionOnItemUncheckedCreateWithoutCollectionInput>
  }

  export type CollectionOnItemUpdateWithWhereUniqueWithoutCollectionInput = {
    where: CollectionOnItemWhereUniqueInput
    data: XOR<CollectionOnItemUpdateWithoutCollectionInput, CollectionOnItemUncheckedUpdateWithoutCollectionInput>
  }

  export type CollectionOnItemUpdateManyWithWhereWithoutCollectionInput = {
    where: CollectionOnItemScalarWhereInput
    data: XOR<CollectionOnItemUpdateManyMutationInput, CollectionOnItemUncheckedUpdateManyWithoutCollectionInput>
  }

  export type CollectionOnItemScalarWhereInput = {
    AND?: CollectionOnItemScalarWhereInput | CollectionOnItemScalarWhereInput[]
    OR?: CollectionOnItemScalarWhereInput[]
    NOT?: CollectionOnItemScalarWhereInput | CollectionOnItemScalarWhereInput[]
    itemId?: StringFilter<"CollectionOnItem"> | string
    collectionId?: StringFilter<"CollectionOnItem"> | string
    position?: IntFilter<"CollectionOnItem"> | number
  }

  export type CollectionOnPersonUpsertWithWhereUniqueWithoutCollectionInput = {
    where: CollectionOnPersonWhereUniqueInput
    update: XOR<CollectionOnPersonUpdateWithoutCollectionInput, CollectionOnPersonUncheckedUpdateWithoutCollectionInput>
    create: XOR<CollectionOnPersonCreateWithoutCollectionInput, CollectionOnPersonUncheckedCreateWithoutCollectionInput>
  }

  export type CollectionOnPersonUpdateWithWhereUniqueWithoutCollectionInput = {
    where: CollectionOnPersonWhereUniqueInput
    data: XOR<CollectionOnPersonUpdateWithoutCollectionInput, CollectionOnPersonUncheckedUpdateWithoutCollectionInput>
  }

  export type CollectionOnPersonUpdateManyWithWhereWithoutCollectionInput = {
    where: CollectionOnPersonScalarWhereInput
    data: XOR<CollectionOnPersonUpdateManyMutationInput, CollectionOnPersonUncheckedUpdateManyWithoutCollectionInput>
  }

  export type CollectionOnPersonScalarWhereInput = {
    AND?: CollectionOnPersonScalarWhereInput | CollectionOnPersonScalarWhereInput[]
    OR?: CollectionOnPersonScalarWhereInput[]
    NOT?: CollectionOnPersonScalarWhereInput | CollectionOnPersonScalarWhereInput[]
    collectionId?: StringFilter<"CollectionOnPerson"> | string
    personId?: StringFilter<"CollectionOnPerson"> | string
  }

  export type CollectionCreateWithoutPeopleInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    group?: GroupCreateNestedOneWithoutCollectionsInput
    items?: CollectionOnItemCreateNestedManyWithoutCollectionInput
  }

  export type CollectionUncheckedCreateWithoutPeopleInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    groupId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: CollectionOnItemUncheckedCreateNestedManyWithoutCollectionInput
  }

  export type CollectionCreateOrConnectWithoutPeopleInput = {
    where: CollectionWhereUniqueInput
    create: XOR<CollectionCreateWithoutPeopleInput, CollectionUncheckedCreateWithoutPeopleInput>
  }

  export type PersonCreateWithoutCollectionsInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: PersonOnItemCreateNestedManyWithoutPersonInput
    albumImages?: PersonAlbumImageCreateNestedManyWithoutPersonInput
  }

  export type PersonUncheckedCreateWithoutCollectionsInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: PersonOnItemUncheckedCreateNestedManyWithoutPersonInput
    albumImages?: PersonAlbumImageUncheckedCreateNestedManyWithoutPersonInput
  }

  export type PersonCreateOrConnectWithoutCollectionsInput = {
    where: PersonWhereUniqueInput
    create: XOR<PersonCreateWithoutCollectionsInput, PersonUncheckedCreateWithoutCollectionsInput>
  }

  export type CollectionUpsertWithoutPeopleInput = {
    update: XOR<CollectionUpdateWithoutPeopleInput, CollectionUncheckedUpdateWithoutPeopleInput>
    create: XOR<CollectionCreateWithoutPeopleInput, CollectionUncheckedCreateWithoutPeopleInput>
    where?: CollectionWhereInput
  }

  export type CollectionUpdateToOneWithWhereWithoutPeopleInput = {
    where?: CollectionWhereInput
    data: XOR<CollectionUpdateWithoutPeopleInput, CollectionUncheckedUpdateWithoutPeopleInput>
  }

  export type CollectionUpdateWithoutPeopleInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    group?: GroupUpdateOneWithoutCollectionsNestedInput
    items?: CollectionOnItemUpdateManyWithoutCollectionNestedInput
  }

  export type CollectionUncheckedUpdateWithoutPeopleInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    groupId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: CollectionOnItemUncheckedUpdateManyWithoutCollectionNestedInput
  }

  export type PersonUpsertWithoutCollectionsInput = {
    update: XOR<PersonUpdateWithoutCollectionsInput, PersonUncheckedUpdateWithoutCollectionsInput>
    create: XOR<PersonCreateWithoutCollectionsInput, PersonUncheckedCreateWithoutCollectionsInput>
    where?: PersonWhereInput
  }

  export type PersonUpdateToOneWithWhereWithoutCollectionsInput = {
    where?: PersonWhereInput
    data: XOR<PersonUpdateWithoutCollectionsInput, PersonUncheckedUpdateWithoutCollectionsInput>
  }

  export type PersonUpdateWithoutCollectionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: PersonOnItemUpdateManyWithoutPersonNestedInput
    albumImages?: PersonAlbumImageUpdateManyWithoutPersonNestedInput
  }

  export type PersonUncheckedUpdateWithoutCollectionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: PersonOnItemUncheckedUpdateManyWithoutPersonNestedInput
    albumImages?: PersonAlbumImageUncheckedUpdateManyWithoutPersonNestedInput
  }

  export type EventCreateWithoutItemsInput = {
    id?: string
    slug: string
    name: string
    createdAt?: Date | string
  }

  export type EventUncheckedCreateWithoutItemsInput = {
    id?: string
    slug: string
    name: string
    createdAt?: Date | string
  }

  export type EventCreateOrConnectWithoutItemsInput = {
    where: EventWhereUniqueInput
    create: XOR<EventCreateWithoutItemsInput, EventUncheckedCreateWithoutItemsInput>
  }

  export type CollectionOnItemCreateWithoutItemInput = {
    position?: number
    collection: CollectionCreateNestedOneWithoutItemsInput
  }

  export type CollectionOnItemUncheckedCreateWithoutItemInput = {
    collectionId: string
    position?: number
  }

  export type CollectionOnItemCreateOrConnectWithoutItemInput = {
    where: CollectionOnItemWhereUniqueInput
    create: XOR<CollectionOnItemCreateWithoutItemInput, CollectionOnItemUncheckedCreateWithoutItemInput>
  }

  export type CollectionOnItemCreateManyItemInputEnvelope = {
    data: CollectionOnItemCreateManyItemInput | CollectionOnItemCreateManyItemInput[]
    skipDuplicates?: boolean
  }

  export type PersonOnItemCreateWithoutItemInput = {
    person: PersonCreateNestedOneWithoutItemsInput
  }

  export type PersonOnItemUncheckedCreateWithoutItemInput = {
    personId: string
  }

  export type PersonOnItemCreateOrConnectWithoutItemInput = {
    where: PersonOnItemWhereUniqueInput
    create: XOR<PersonOnItemCreateWithoutItemInput, PersonOnItemUncheckedCreateWithoutItemInput>
  }

  export type PersonOnItemCreateManyItemInputEnvelope = {
    data: PersonOnItemCreateManyItemInput | PersonOnItemCreateManyItemInput[]
    skipDuplicates?: boolean
  }

  export type MediaFileCreateWithoutItemInput = {
    id?: string
    url: string
    fileName: string
    originalName?: string | null
    mimeType: string
    sizeBytes?: number | null
    checksum?: string | null
    position?: number
    caption?: string | null
    thumbnailUrl?: string | null
    createdAt?: Date | string
  }

  export type MediaFileUncheckedCreateWithoutItemInput = {
    id?: string
    url: string
    fileName: string
    originalName?: string | null
    mimeType: string
    sizeBytes?: number | null
    checksum?: string | null
    position?: number
    caption?: string | null
    thumbnailUrl?: string | null
    createdAt?: Date | string
  }

  export type MediaFileCreateOrConnectWithoutItemInput = {
    where: MediaFileWhereUniqueInput
    create: XOR<MediaFileCreateWithoutItemInput, MediaFileUncheckedCreateWithoutItemInput>
  }

  export type MediaFileCreateManyItemInputEnvelope = {
    data: MediaFileCreateManyItemInput | MediaFileCreateManyItemInput[]
    skipDuplicates?: boolean
  }

  export type TagOnItemCreateWithoutItemInput = {
    tag: TagCreateNestedOneWithoutItemsInput
  }

  export type TagOnItemUncheckedCreateWithoutItemInput = {
    tagId: string
  }

  export type TagOnItemCreateOrConnectWithoutItemInput = {
    where: TagOnItemWhereUniqueInput
    create: XOR<TagOnItemCreateWithoutItemInput, TagOnItemUncheckedCreateWithoutItemInput>
  }

  export type TagOnItemCreateManyItemInputEnvelope = {
    data: TagOnItemCreateManyItemInput | TagOnItemCreateManyItemInput[]
    skipDuplicates?: boolean
  }

  export type EventUpsertWithoutItemsInput = {
    update: XOR<EventUpdateWithoutItemsInput, EventUncheckedUpdateWithoutItemsInput>
    create: XOR<EventCreateWithoutItemsInput, EventUncheckedCreateWithoutItemsInput>
    where?: EventWhereInput
  }

  export type EventUpdateToOneWithWhereWithoutItemsInput = {
    where?: EventWhereInput
    data: XOR<EventUpdateWithoutItemsInput, EventUncheckedUpdateWithoutItemsInput>
  }

  export type EventUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type EventUncheckedUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionOnItemUpsertWithWhereUniqueWithoutItemInput = {
    where: CollectionOnItemWhereUniqueInput
    update: XOR<CollectionOnItemUpdateWithoutItemInput, CollectionOnItemUncheckedUpdateWithoutItemInput>
    create: XOR<CollectionOnItemCreateWithoutItemInput, CollectionOnItemUncheckedCreateWithoutItemInput>
  }

  export type CollectionOnItemUpdateWithWhereUniqueWithoutItemInput = {
    where: CollectionOnItemWhereUniqueInput
    data: XOR<CollectionOnItemUpdateWithoutItemInput, CollectionOnItemUncheckedUpdateWithoutItemInput>
  }

  export type CollectionOnItemUpdateManyWithWhereWithoutItemInput = {
    where: CollectionOnItemScalarWhereInput
    data: XOR<CollectionOnItemUpdateManyMutationInput, CollectionOnItemUncheckedUpdateManyWithoutItemInput>
  }

  export type PersonOnItemUpsertWithWhereUniqueWithoutItemInput = {
    where: PersonOnItemWhereUniqueInput
    update: XOR<PersonOnItemUpdateWithoutItemInput, PersonOnItemUncheckedUpdateWithoutItemInput>
    create: XOR<PersonOnItemCreateWithoutItemInput, PersonOnItemUncheckedCreateWithoutItemInput>
  }

  export type PersonOnItemUpdateWithWhereUniqueWithoutItemInput = {
    where: PersonOnItemWhereUniqueInput
    data: XOR<PersonOnItemUpdateWithoutItemInput, PersonOnItemUncheckedUpdateWithoutItemInput>
  }

  export type PersonOnItemUpdateManyWithWhereWithoutItemInput = {
    where: PersonOnItemScalarWhereInput
    data: XOR<PersonOnItemUpdateManyMutationInput, PersonOnItemUncheckedUpdateManyWithoutItemInput>
  }

  export type PersonOnItemScalarWhereInput = {
    AND?: PersonOnItemScalarWhereInput | PersonOnItemScalarWhereInput[]
    OR?: PersonOnItemScalarWhereInput[]
    NOT?: PersonOnItemScalarWhereInput | PersonOnItemScalarWhereInput[]
    itemId?: StringFilter<"PersonOnItem"> | string
    personId?: StringFilter<"PersonOnItem"> | string
  }

  export type MediaFileUpsertWithWhereUniqueWithoutItemInput = {
    where: MediaFileWhereUniqueInput
    update: XOR<MediaFileUpdateWithoutItemInput, MediaFileUncheckedUpdateWithoutItemInput>
    create: XOR<MediaFileCreateWithoutItemInput, MediaFileUncheckedCreateWithoutItemInput>
  }

  export type MediaFileUpdateWithWhereUniqueWithoutItemInput = {
    where: MediaFileWhereUniqueInput
    data: XOR<MediaFileUpdateWithoutItemInput, MediaFileUncheckedUpdateWithoutItemInput>
  }

  export type MediaFileUpdateManyWithWhereWithoutItemInput = {
    where: MediaFileScalarWhereInput
    data: XOR<MediaFileUpdateManyMutationInput, MediaFileUncheckedUpdateManyWithoutItemInput>
  }

  export type MediaFileScalarWhereInput = {
    AND?: MediaFileScalarWhereInput | MediaFileScalarWhereInput[]
    OR?: MediaFileScalarWhereInput[]
    NOT?: MediaFileScalarWhereInput | MediaFileScalarWhereInput[]
    id?: StringFilter<"MediaFile"> | string
    itemId?: StringFilter<"MediaFile"> | string
    url?: StringFilter<"MediaFile"> | string
    fileName?: StringFilter<"MediaFile"> | string
    originalName?: StringNullableFilter<"MediaFile"> | string | null
    mimeType?: StringFilter<"MediaFile"> | string
    sizeBytes?: IntNullableFilter<"MediaFile"> | number | null
    checksum?: StringNullableFilter<"MediaFile"> | string | null
    position?: IntFilter<"MediaFile"> | number
    caption?: StringNullableFilter<"MediaFile"> | string | null
    thumbnailUrl?: StringNullableFilter<"MediaFile"> | string | null
    createdAt?: DateTimeFilter<"MediaFile"> | Date | string
  }

  export type TagOnItemUpsertWithWhereUniqueWithoutItemInput = {
    where: TagOnItemWhereUniqueInput
    update: XOR<TagOnItemUpdateWithoutItemInput, TagOnItemUncheckedUpdateWithoutItemInput>
    create: XOR<TagOnItemCreateWithoutItemInput, TagOnItemUncheckedCreateWithoutItemInput>
  }

  export type TagOnItemUpdateWithWhereUniqueWithoutItemInput = {
    where: TagOnItemWhereUniqueInput
    data: XOR<TagOnItemUpdateWithoutItemInput, TagOnItemUncheckedUpdateWithoutItemInput>
  }

  export type TagOnItemUpdateManyWithWhereWithoutItemInput = {
    where: TagOnItemScalarWhereInput
    data: XOR<TagOnItemUpdateManyMutationInput, TagOnItemUncheckedUpdateManyWithoutItemInput>
  }

  export type TagOnItemScalarWhereInput = {
    AND?: TagOnItemScalarWhereInput | TagOnItemScalarWhereInput[]
    OR?: TagOnItemScalarWhereInput[]
    NOT?: TagOnItemScalarWhereInput | TagOnItemScalarWhereInput[]
    itemId?: StringFilter<"TagOnItem"> | string
    tagId?: StringFilter<"TagOnItem"> | string
  }

  export type ItemCreateWithoutCollectionsInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    event?: EventCreateNestedOneWithoutItemsInput
    people?: PersonOnItemCreateNestedManyWithoutItemInput
    files?: MediaFileCreateNestedManyWithoutItemInput
    tags?: TagOnItemCreateNestedManyWithoutItemInput
  }

  export type ItemUncheckedCreateWithoutCollectionsInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    eventId?: string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    people?: PersonOnItemUncheckedCreateNestedManyWithoutItemInput
    files?: MediaFileUncheckedCreateNestedManyWithoutItemInput
    tags?: TagOnItemUncheckedCreateNestedManyWithoutItemInput
  }

  export type ItemCreateOrConnectWithoutCollectionsInput = {
    where: ItemWhereUniqueInput
    create: XOR<ItemCreateWithoutCollectionsInput, ItemUncheckedCreateWithoutCollectionsInput>
  }

  export type CollectionCreateWithoutItemsInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    group?: GroupCreateNestedOneWithoutCollectionsInput
    people?: CollectionOnPersonCreateNestedManyWithoutCollectionInput
  }

  export type CollectionUncheckedCreateWithoutItemsInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    groupId?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    people?: CollectionOnPersonUncheckedCreateNestedManyWithoutCollectionInput
  }

  export type CollectionCreateOrConnectWithoutItemsInput = {
    where: CollectionWhereUniqueInput
    create: XOR<CollectionCreateWithoutItemsInput, CollectionUncheckedCreateWithoutItemsInput>
  }

  export type ItemUpsertWithoutCollectionsInput = {
    update: XOR<ItemUpdateWithoutCollectionsInput, ItemUncheckedUpdateWithoutCollectionsInput>
    create: XOR<ItemCreateWithoutCollectionsInput, ItemUncheckedCreateWithoutCollectionsInput>
    where?: ItemWhereInput
  }

  export type ItemUpdateToOneWithWhereWithoutCollectionsInput = {
    where?: ItemWhereInput
    data: XOR<ItemUpdateWithoutCollectionsInput, ItemUncheckedUpdateWithoutCollectionsInput>
  }

  export type ItemUpdateWithoutCollectionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: EventUpdateOneWithoutItemsNestedInput
    people?: PersonOnItemUpdateManyWithoutItemNestedInput
    files?: MediaFileUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateWithoutCollectionsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    eventId?: NullableStringFieldUpdateOperationsInput | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    people?: PersonOnItemUncheckedUpdateManyWithoutItemNestedInput
    files?: MediaFileUncheckedUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUncheckedUpdateManyWithoutItemNestedInput
  }

  export type CollectionUpsertWithoutItemsInput = {
    update: XOR<CollectionUpdateWithoutItemsInput, CollectionUncheckedUpdateWithoutItemsInput>
    create: XOR<CollectionCreateWithoutItemsInput, CollectionUncheckedCreateWithoutItemsInput>
    where?: CollectionWhereInput
  }

  export type CollectionUpdateToOneWithWhereWithoutItemsInput = {
    where?: CollectionWhereInput
    data: XOR<CollectionUpdateWithoutItemsInput, CollectionUncheckedUpdateWithoutItemsInput>
  }

  export type CollectionUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    group?: GroupUpdateOneWithoutCollectionsNestedInput
    people?: CollectionOnPersonUpdateManyWithoutCollectionNestedInput
  }

  export type CollectionUncheckedUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    groupId?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    people?: CollectionOnPersonUncheckedUpdateManyWithoutCollectionNestedInput
  }

  export type PersonOnItemCreateWithoutPersonInput = {
    item: ItemCreateNestedOneWithoutPeopleInput
  }

  export type PersonOnItemUncheckedCreateWithoutPersonInput = {
    itemId: string
  }

  export type PersonOnItemCreateOrConnectWithoutPersonInput = {
    where: PersonOnItemWhereUniqueInput
    create: XOR<PersonOnItemCreateWithoutPersonInput, PersonOnItemUncheckedCreateWithoutPersonInput>
  }

  export type PersonOnItemCreateManyPersonInputEnvelope = {
    data: PersonOnItemCreateManyPersonInput | PersonOnItemCreateManyPersonInput[]
    skipDuplicates?: boolean
  }

  export type PersonAlbumImageCreateWithoutPersonInput = {
    id?: string
    url: string
    fileName?: string | null
    originalName?: string | null
    mimeType?: string | null
    sizeBytes?: number | null
    checksum?: string | null
    caption?: string | null
    position?: number
    createdAt?: Date | string
  }

  export type PersonAlbumImageUncheckedCreateWithoutPersonInput = {
    id?: string
    url: string
    fileName?: string | null
    originalName?: string | null
    mimeType?: string | null
    sizeBytes?: number | null
    checksum?: string | null
    caption?: string | null
    position?: number
    createdAt?: Date | string
  }

  export type PersonAlbumImageCreateOrConnectWithoutPersonInput = {
    where: PersonAlbumImageWhereUniqueInput
    create: XOR<PersonAlbumImageCreateWithoutPersonInput, PersonAlbumImageUncheckedCreateWithoutPersonInput>
  }

  export type PersonAlbumImageCreateManyPersonInputEnvelope = {
    data: PersonAlbumImageCreateManyPersonInput | PersonAlbumImageCreateManyPersonInput[]
    skipDuplicates?: boolean
  }

  export type CollectionOnPersonCreateWithoutPersonInput = {
    collection: CollectionCreateNestedOneWithoutPeopleInput
  }

  export type CollectionOnPersonUncheckedCreateWithoutPersonInput = {
    collectionId: string
  }

  export type CollectionOnPersonCreateOrConnectWithoutPersonInput = {
    where: CollectionOnPersonWhereUniqueInput
    create: XOR<CollectionOnPersonCreateWithoutPersonInput, CollectionOnPersonUncheckedCreateWithoutPersonInput>
  }

  export type CollectionOnPersonCreateManyPersonInputEnvelope = {
    data: CollectionOnPersonCreateManyPersonInput | CollectionOnPersonCreateManyPersonInput[]
    skipDuplicates?: boolean
  }

  export type PersonOnItemUpsertWithWhereUniqueWithoutPersonInput = {
    where: PersonOnItemWhereUniqueInput
    update: XOR<PersonOnItemUpdateWithoutPersonInput, PersonOnItemUncheckedUpdateWithoutPersonInput>
    create: XOR<PersonOnItemCreateWithoutPersonInput, PersonOnItemUncheckedCreateWithoutPersonInput>
  }

  export type PersonOnItemUpdateWithWhereUniqueWithoutPersonInput = {
    where: PersonOnItemWhereUniqueInput
    data: XOR<PersonOnItemUpdateWithoutPersonInput, PersonOnItemUncheckedUpdateWithoutPersonInput>
  }

  export type PersonOnItemUpdateManyWithWhereWithoutPersonInput = {
    where: PersonOnItemScalarWhereInput
    data: XOR<PersonOnItemUpdateManyMutationInput, PersonOnItemUncheckedUpdateManyWithoutPersonInput>
  }

  export type PersonAlbumImageUpsertWithWhereUniqueWithoutPersonInput = {
    where: PersonAlbumImageWhereUniqueInput
    update: XOR<PersonAlbumImageUpdateWithoutPersonInput, PersonAlbumImageUncheckedUpdateWithoutPersonInput>
    create: XOR<PersonAlbumImageCreateWithoutPersonInput, PersonAlbumImageUncheckedCreateWithoutPersonInput>
  }

  export type PersonAlbumImageUpdateWithWhereUniqueWithoutPersonInput = {
    where: PersonAlbumImageWhereUniqueInput
    data: XOR<PersonAlbumImageUpdateWithoutPersonInput, PersonAlbumImageUncheckedUpdateWithoutPersonInput>
  }

  export type PersonAlbumImageUpdateManyWithWhereWithoutPersonInput = {
    where: PersonAlbumImageScalarWhereInput
    data: XOR<PersonAlbumImageUpdateManyMutationInput, PersonAlbumImageUncheckedUpdateManyWithoutPersonInput>
  }

  export type PersonAlbumImageScalarWhereInput = {
    AND?: PersonAlbumImageScalarWhereInput | PersonAlbumImageScalarWhereInput[]
    OR?: PersonAlbumImageScalarWhereInput[]
    NOT?: PersonAlbumImageScalarWhereInput | PersonAlbumImageScalarWhereInput[]
    id?: StringFilter<"PersonAlbumImage"> | string
    personId?: StringFilter<"PersonAlbumImage"> | string
    url?: StringFilter<"PersonAlbumImage"> | string
    fileName?: StringNullableFilter<"PersonAlbumImage"> | string | null
    originalName?: StringNullableFilter<"PersonAlbumImage"> | string | null
    mimeType?: StringNullableFilter<"PersonAlbumImage"> | string | null
    sizeBytes?: IntNullableFilter<"PersonAlbumImage"> | number | null
    checksum?: StringNullableFilter<"PersonAlbumImage"> | string | null
    caption?: StringNullableFilter<"PersonAlbumImage"> | string | null
    position?: IntFilter<"PersonAlbumImage"> | number
    createdAt?: DateTimeFilter<"PersonAlbumImage"> | Date | string
  }

  export type CollectionOnPersonUpsertWithWhereUniqueWithoutPersonInput = {
    where: CollectionOnPersonWhereUniqueInput
    update: XOR<CollectionOnPersonUpdateWithoutPersonInput, CollectionOnPersonUncheckedUpdateWithoutPersonInput>
    create: XOR<CollectionOnPersonCreateWithoutPersonInput, CollectionOnPersonUncheckedCreateWithoutPersonInput>
  }

  export type CollectionOnPersonUpdateWithWhereUniqueWithoutPersonInput = {
    where: CollectionOnPersonWhereUniqueInput
    data: XOR<CollectionOnPersonUpdateWithoutPersonInput, CollectionOnPersonUncheckedUpdateWithoutPersonInput>
  }

  export type CollectionOnPersonUpdateManyWithWhereWithoutPersonInput = {
    where: CollectionOnPersonScalarWhereInput
    data: XOR<CollectionOnPersonUpdateManyMutationInput, CollectionOnPersonUncheckedUpdateManyWithoutPersonInput>
  }

  export type PersonCreateWithoutAlbumImagesInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: PersonOnItemCreateNestedManyWithoutPersonInput
    collections?: CollectionOnPersonCreateNestedManyWithoutPersonInput
  }

  export type PersonUncheckedCreateWithoutAlbumImagesInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    items?: PersonOnItemUncheckedCreateNestedManyWithoutPersonInput
    collections?: CollectionOnPersonUncheckedCreateNestedManyWithoutPersonInput
  }

  export type PersonCreateOrConnectWithoutAlbumImagesInput = {
    where: PersonWhereUniqueInput
    create: XOR<PersonCreateWithoutAlbumImagesInput, PersonUncheckedCreateWithoutAlbumImagesInput>
  }

  export type PersonUpsertWithoutAlbumImagesInput = {
    update: XOR<PersonUpdateWithoutAlbumImagesInput, PersonUncheckedUpdateWithoutAlbumImagesInput>
    create: XOR<PersonCreateWithoutAlbumImagesInput, PersonUncheckedCreateWithoutAlbumImagesInput>
    where?: PersonWhereInput
  }

  export type PersonUpdateToOneWithWhereWithoutAlbumImagesInput = {
    where?: PersonWhereInput
    data: XOR<PersonUpdateWithoutAlbumImagesInput, PersonUncheckedUpdateWithoutAlbumImagesInput>
  }

  export type PersonUpdateWithoutAlbumImagesInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: PersonOnItemUpdateManyWithoutPersonNestedInput
    collections?: CollectionOnPersonUpdateManyWithoutPersonNestedInput
  }

  export type PersonUncheckedUpdateWithoutAlbumImagesInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: PersonOnItemUncheckedUpdateManyWithoutPersonNestedInput
    collections?: CollectionOnPersonUncheckedUpdateManyWithoutPersonNestedInput
  }

  export type ItemCreateWithoutPeopleInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    event?: EventCreateNestedOneWithoutItemsInput
    collections?: CollectionOnItemCreateNestedManyWithoutItemInput
    files?: MediaFileCreateNestedManyWithoutItemInput
    tags?: TagOnItemCreateNestedManyWithoutItemInput
  }

  export type ItemUncheckedCreateWithoutPeopleInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    eventId?: string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionOnItemUncheckedCreateNestedManyWithoutItemInput
    files?: MediaFileUncheckedCreateNestedManyWithoutItemInput
    tags?: TagOnItemUncheckedCreateNestedManyWithoutItemInput
  }

  export type ItemCreateOrConnectWithoutPeopleInput = {
    where: ItemWhereUniqueInput
    create: XOR<ItemCreateWithoutPeopleInput, ItemUncheckedCreateWithoutPeopleInput>
  }

  export type PersonCreateWithoutItemsInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    albumImages?: PersonAlbumImageCreateNestedManyWithoutPersonInput
    collections?: CollectionOnPersonCreateNestedManyWithoutPersonInput
  }

  export type PersonUncheckedCreateWithoutItemsInput = {
    id?: string
    slug: string
    name: string
    biography?: string | null
    coverUrl?: string | null
    role?: string | null
    birthDate?: Date | string | null
    deathDate?: Date | string | null
    status?: $Enums.PublishStatus
    featured?: boolean
    showCollections?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
    albumImages?: PersonAlbumImageUncheckedCreateNestedManyWithoutPersonInput
    collections?: CollectionOnPersonUncheckedCreateNestedManyWithoutPersonInput
  }

  export type PersonCreateOrConnectWithoutItemsInput = {
    where: PersonWhereUniqueInput
    create: XOR<PersonCreateWithoutItemsInput, PersonUncheckedCreateWithoutItemsInput>
  }

  export type ItemUpsertWithoutPeopleInput = {
    update: XOR<ItemUpdateWithoutPeopleInput, ItemUncheckedUpdateWithoutPeopleInput>
    create: XOR<ItemCreateWithoutPeopleInput, ItemUncheckedCreateWithoutPeopleInput>
    where?: ItemWhereInput
  }

  export type ItemUpdateToOneWithWhereWithoutPeopleInput = {
    where?: ItemWhereInput
    data: XOR<ItemUpdateWithoutPeopleInput, ItemUncheckedUpdateWithoutPeopleInput>
  }

  export type ItemUpdateWithoutPeopleInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: EventUpdateOneWithoutItemsNestedInput
    collections?: CollectionOnItemUpdateManyWithoutItemNestedInput
    files?: MediaFileUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateWithoutPeopleInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    eventId?: NullableStringFieldUpdateOperationsInput | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionOnItemUncheckedUpdateManyWithoutItemNestedInput
    files?: MediaFileUncheckedUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUncheckedUpdateManyWithoutItemNestedInput
  }

  export type PersonUpsertWithoutItemsInput = {
    update: XOR<PersonUpdateWithoutItemsInput, PersonUncheckedUpdateWithoutItemsInput>
    create: XOR<PersonCreateWithoutItemsInput, PersonUncheckedCreateWithoutItemsInput>
    where?: PersonWhereInput
  }

  export type PersonUpdateToOneWithWhereWithoutItemsInput = {
    where?: PersonWhereInput
    data: XOR<PersonUpdateWithoutItemsInput, PersonUncheckedUpdateWithoutItemsInput>
  }

  export type PersonUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    albumImages?: PersonAlbumImageUpdateManyWithoutPersonNestedInput
    collections?: CollectionOnPersonUpdateManyWithoutPersonNestedInput
  }

  export type PersonUncheckedUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    biography?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    role?: NullableStringFieldUpdateOperationsInput | string | null
    birthDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    deathDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    featured?: BoolFieldUpdateOperationsInput | boolean
    showCollections?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    albumImages?: PersonAlbumImageUncheckedUpdateManyWithoutPersonNestedInput
    collections?: CollectionOnPersonUncheckedUpdateManyWithoutPersonNestedInput
  }

  export type ItemCreateWithoutEventInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionOnItemCreateNestedManyWithoutItemInput
    people?: PersonOnItemCreateNestedManyWithoutItemInput
    files?: MediaFileCreateNestedManyWithoutItemInput
    tags?: TagOnItemCreateNestedManyWithoutItemInput
  }

  export type ItemUncheckedCreateWithoutEventInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionOnItemUncheckedCreateNestedManyWithoutItemInput
    people?: PersonOnItemUncheckedCreateNestedManyWithoutItemInput
    files?: MediaFileUncheckedCreateNestedManyWithoutItemInput
    tags?: TagOnItemUncheckedCreateNestedManyWithoutItemInput
  }

  export type ItemCreateOrConnectWithoutEventInput = {
    where: ItemWhereUniqueInput
    create: XOR<ItemCreateWithoutEventInput, ItemUncheckedCreateWithoutEventInput>
  }

  export type ItemCreateManyEventInputEnvelope = {
    data: ItemCreateManyEventInput | ItemCreateManyEventInput[]
    skipDuplicates?: boolean
  }

  export type ItemUpsertWithWhereUniqueWithoutEventInput = {
    where: ItemWhereUniqueInput
    update: XOR<ItemUpdateWithoutEventInput, ItemUncheckedUpdateWithoutEventInput>
    create: XOR<ItemCreateWithoutEventInput, ItemUncheckedCreateWithoutEventInput>
  }

  export type ItemUpdateWithWhereUniqueWithoutEventInput = {
    where: ItemWhereUniqueInput
    data: XOR<ItemUpdateWithoutEventInput, ItemUncheckedUpdateWithoutEventInput>
  }

  export type ItemUpdateManyWithWhereWithoutEventInput = {
    where: ItemScalarWhereInput
    data: XOR<ItemUpdateManyMutationInput, ItemUncheckedUpdateManyWithoutEventInput>
  }

  export type ItemScalarWhereInput = {
    AND?: ItemScalarWhereInput | ItemScalarWhereInput[]
    OR?: ItemScalarWhereInput[]
    NOT?: ItemScalarWhereInput | ItemScalarWhereInput[]
    id?: StringFilter<"Item"> | string
    slug?: StringFilter<"Item"> | string
    title?: StringFilter<"Item"> | string
    description?: StringNullableFilter<"Item"> | string | null
    type?: EnumMediaTypeFilter<"Item"> | $Enums.MediaType
    embedUrl?: StringNullableFilter<"Item"> | string | null
    datePrecision?: EnumDatePrecisionNullableFilter<"Item"> | $Enums.DatePrecision | null
    dateStart?: DateTimeNullableFilter<"Item"> | Date | string | null
    dateEnd?: DateTimeNullableFilter<"Item"> | Date | string | null
    rights?: StringNullableFilter<"Item"> | string | null
    locationState?: StringNullableFilter<"Item"> | string | null
    locationCity?: StringNullableFilter<"Item"> | string | null
    status?: EnumPublishStatusFilter<"Item"> | $Enums.PublishStatus
    publishedAt?: DateTimeNullableFilter<"Item"> | Date | string | null
    eventId?: StringNullableFilter<"Item"> | string | null
    peopleText?: StringNullableFilter<"Item"> | string | null
    searchText?: StringNullableFilter<"Item"> | string | null
    viewCount?: IntFilter<"Item"> | number
    createdAt?: DateTimeFilter<"Item"> | Date | string
    updatedAt?: DateTimeFilter<"Item"> | Date | string
  }

  export type ItemCreateWithoutFilesInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    event?: EventCreateNestedOneWithoutItemsInput
    collections?: CollectionOnItemCreateNestedManyWithoutItemInput
    people?: PersonOnItemCreateNestedManyWithoutItemInput
    tags?: TagOnItemCreateNestedManyWithoutItemInput
  }

  export type ItemUncheckedCreateWithoutFilesInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    eventId?: string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionOnItemUncheckedCreateNestedManyWithoutItemInput
    people?: PersonOnItemUncheckedCreateNestedManyWithoutItemInput
    tags?: TagOnItemUncheckedCreateNestedManyWithoutItemInput
  }

  export type ItemCreateOrConnectWithoutFilesInput = {
    where: ItemWhereUniqueInput
    create: XOR<ItemCreateWithoutFilesInput, ItemUncheckedCreateWithoutFilesInput>
  }

  export type ItemUpsertWithoutFilesInput = {
    update: XOR<ItemUpdateWithoutFilesInput, ItemUncheckedUpdateWithoutFilesInput>
    create: XOR<ItemCreateWithoutFilesInput, ItemUncheckedCreateWithoutFilesInput>
    where?: ItemWhereInput
  }

  export type ItemUpdateToOneWithWhereWithoutFilesInput = {
    where?: ItemWhereInput
    data: XOR<ItemUpdateWithoutFilesInput, ItemUncheckedUpdateWithoutFilesInput>
  }

  export type ItemUpdateWithoutFilesInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: EventUpdateOneWithoutItemsNestedInput
    collections?: CollectionOnItemUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateWithoutFilesInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    eventId?: NullableStringFieldUpdateOperationsInput | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionOnItemUncheckedUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUncheckedUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUncheckedUpdateManyWithoutItemNestedInput
  }

  export type TagOnItemCreateWithoutTagInput = {
    item: ItemCreateNestedOneWithoutTagsInput
  }

  export type TagOnItemUncheckedCreateWithoutTagInput = {
    itemId: string
  }

  export type TagOnItemCreateOrConnectWithoutTagInput = {
    where: TagOnItemWhereUniqueInput
    create: XOR<TagOnItemCreateWithoutTagInput, TagOnItemUncheckedCreateWithoutTagInput>
  }

  export type TagOnItemCreateManyTagInputEnvelope = {
    data: TagOnItemCreateManyTagInput | TagOnItemCreateManyTagInput[]
    skipDuplicates?: boolean
  }

  export type TagOnItemUpsertWithWhereUniqueWithoutTagInput = {
    where: TagOnItemWhereUniqueInput
    update: XOR<TagOnItemUpdateWithoutTagInput, TagOnItemUncheckedUpdateWithoutTagInput>
    create: XOR<TagOnItemCreateWithoutTagInput, TagOnItemUncheckedCreateWithoutTagInput>
  }

  export type TagOnItemUpdateWithWhereUniqueWithoutTagInput = {
    where: TagOnItemWhereUniqueInput
    data: XOR<TagOnItemUpdateWithoutTagInput, TagOnItemUncheckedUpdateWithoutTagInput>
  }

  export type TagOnItemUpdateManyWithWhereWithoutTagInput = {
    where: TagOnItemScalarWhereInput
    data: XOR<TagOnItemUpdateManyMutationInput, TagOnItemUncheckedUpdateManyWithoutTagInput>
  }

  export type ItemCreateWithoutTagsInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    event?: EventCreateNestedOneWithoutItemsInput
    collections?: CollectionOnItemCreateNestedManyWithoutItemInput
    people?: PersonOnItemCreateNestedManyWithoutItemInput
    files?: MediaFileCreateNestedManyWithoutItemInput
  }

  export type ItemUncheckedCreateWithoutTagsInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    eventId?: string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
    collections?: CollectionOnItemUncheckedCreateNestedManyWithoutItemInput
    people?: PersonOnItemUncheckedCreateNestedManyWithoutItemInput
    files?: MediaFileUncheckedCreateNestedManyWithoutItemInput
  }

  export type ItemCreateOrConnectWithoutTagsInput = {
    where: ItemWhereUniqueInput
    create: XOR<ItemCreateWithoutTagsInput, ItemUncheckedCreateWithoutTagsInput>
  }

  export type TagCreateWithoutItemsInput = {
    id?: string
    slug: string
    label: string
  }

  export type TagUncheckedCreateWithoutItemsInput = {
    id?: string
    slug: string
    label: string
  }

  export type TagCreateOrConnectWithoutItemsInput = {
    where: TagWhereUniqueInput
    create: XOR<TagCreateWithoutItemsInput, TagUncheckedCreateWithoutItemsInput>
  }

  export type ItemUpsertWithoutTagsInput = {
    update: XOR<ItemUpdateWithoutTagsInput, ItemUncheckedUpdateWithoutTagsInput>
    create: XOR<ItemCreateWithoutTagsInput, ItemUncheckedCreateWithoutTagsInput>
    where?: ItemWhereInput
  }

  export type ItemUpdateToOneWithWhereWithoutTagsInput = {
    where?: ItemWhereInput
    data: XOR<ItemUpdateWithoutTagsInput, ItemUncheckedUpdateWithoutTagsInput>
  }

  export type ItemUpdateWithoutTagsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    event?: EventUpdateOneWithoutItemsNestedInput
    collections?: CollectionOnItemUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUpdateManyWithoutItemNestedInput
    files?: MediaFileUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateWithoutTagsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    eventId?: NullableStringFieldUpdateOperationsInput | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionOnItemUncheckedUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUncheckedUpdateManyWithoutItemNestedInput
    files?: MediaFileUncheckedUpdateManyWithoutItemNestedInput
  }

  export type TagUpsertWithoutItemsInput = {
    update: XOR<TagUpdateWithoutItemsInput, TagUncheckedUpdateWithoutItemsInput>
    create: XOR<TagCreateWithoutItemsInput, TagUncheckedCreateWithoutItemsInput>
    where?: TagWhereInput
  }

  export type TagUpdateToOneWithWhereWithoutItemsInput = {
    where?: TagWhereInput
    data: XOR<TagUpdateWithoutItemsInput, TagUncheckedUpdateWithoutItemsInput>
  }

  export type TagUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
  }

  export type TagUncheckedUpdateWithoutItemsInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    label?: StringFieldUpdateOperationsInput | string
  }

  export type AuditLogCreateWithoutUserInput = {
    id?: string
    action: string
    entity: string
    entityId: string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type AuditLogUncheckedCreateWithoutUserInput = {
    id?: string
    action: string
    entity: string
    entityId: string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type AuditLogCreateOrConnectWithoutUserInput = {
    where: AuditLogWhereUniqueInput
    create: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput>
  }

  export type AuditLogCreateManyUserInputEnvelope = {
    data: AuditLogCreateManyUserInput | AuditLogCreateManyUserInput[]
    skipDuplicates?: boolean
  }

  export type AuditLogUpsertWithWhereUniqueWithoutUserInput = {
    where: AuditLogWhereUniqueInput
    update: XOR<AuditLogUpdateWithoutUserInput, AuditLogUncheckedUpdateWithoutUserInput>
    create: XOR<AuditLogCreateWithoutUserInput, AuditLogUncheckedCreateWithoutUserInput>
  }

  export type AuditLogUpdateWithWhereUniqueWithoutUserInput = {
    where: AuditLogWhereUniqueInput
    data: XOR<AuditLogUpdateWithoutUserInput, AuditLogUncheckedUpdateWithoutUserInput>
  }

  export type AuditLogUpdateManyWithWhereWithoutUserInput = {
    where: AuditLogScalarWhereInput
    data: XOR<AuditLogUpdateManyMutationInput, AuditLogUncheckedUpdateManyWithoutUserInput>
  }

  export type AuditLogScalarWhereInput = {
    AND?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
    OR?: AuditLogScalarWhereInput[]
    NOT?: AuditLogScalarWhereInput | AuditLogScalarWhereInput[]
    id?: StringFilter<"AuditLog"> | string
    userId?: StringNullableFilter<"AuditLog"> | string | null
    action?: StringFilter<"AuditLog"> | string
    entity?: StringFilter<"AuditLog"> | string
    entityId?: StringFilter<"AuditLog"> | string
    before?: JsonNullableFilter<"AuditLog">
    after?: JsonNullableFilter<"AuditLog">
    createdAt?: DateTimeFilter<"AuditLog"> | Date | string
  }

  export type UserCreateWithoutAuditLogsInput = {
    id?: string
    email: string
    name: string
    passwordHash: string
    role?: $Enums.Role
    active?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserUncheckedCreateWithoutAuditLogsInput = {
    id?: string
    email: string
    name: string
    passwordHash: string
    role?: $Enums.Role
    active?: boolean
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type UserCreateOrConnectWithoutAuditLogsInput = {
    where: UserWhereUniqueInput
    create: XOR<UserCreateWithoutAuditLogsInput, UserUncheckedCreateWithoutAuditLogsInput>
  }

  export type UserUpsertWithoutAuditLogsInput = {
    update: XOR<UserUpdateWithoutAuditLogsInput, UserUncheckedUpdateWithoutAuditLogsInput>
    create: XOR<UserCreateWithoutAuditLogsInput, UserUncheckedCreateWithoutAuditLogsInput>
    where?: UserWhereInput
  }

  export type UserUpdateToOneWithWhereWithoutAuditLogsInput = {
    where?: UserWhereInput
    data: XOR<UserUpdateWithoutAuditLogsInput, UserUncheckedUpdateWithoutAuditLogsInput>
  }

  export type UserUpdateWithoutAuditLogsInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    active?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type UserUncheckedUpdateWithoutAuditLogsInput = {
    id?: StringFieldUpdateOperationsInput | string
    email?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    passwordHash?: StringFieldUpdateOperationsInput | string
    role?: EnumRoleFieldUpdateOperationsInput | $Enums.Role
    active?: BoolFieldUpdateOperationsInput | boolean
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionCreateManyGroupInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    coverUrl?: string | null
    eyebrow?: string | null
    position?: number
    featured?: boolean
    referenceDate?: Date | string | null
    kind?: $Enums.CollectionKind
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type CollectionUpdateWithoutGroupInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: CollectionOnItemUpdateManyWithoutCollectionNestedInput
    people?: CollectionOnPersonUpdateManyWithoutCollectionNestedInput
  }

  export type CollectionUncheckedUpdateWithoutGroupInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    items?: CollectionOnItemUncheckedUpdateManyWithoutCollectionNestedInput
    people?: CollectionOnPersonUncheckedUpdateManyWithoutCollectionNestedInput
  }

  export type CollectionUncheckedUpdateManyWithoutGroupInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    coverUrl?: NullableStringFieldUpdateOperationsInput | string | null
    eyebrow?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    featured?: BoolFieldUpdateOperationsInput | boolean
    referenceDate?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    kind?: EnumCollectionKindFieldUpdateOperationsInput | $Enums.CollectionKind
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionOnItemCreateManyCollectionInput = {
    itemId: string
    position?: number
  }

  export type CollectionOnPersonCreateManyCollectionInput = {
    personId: string
  }

  export type CollectionOnItemUpdateWithoutCollectionInput = {
    position?: IntFieldUpdateOperationsInput | number
    item?: ItemUpdateOneRequiredWithoutCollectionsNestedInput
  }

  export type CollectionOnItemUncheckedUpdateWithoutCollectionInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    position?: IntFieldUpdateOperationsInput | number
  }

  export type CollectionOnItemUncheckedUpdateManyWithoutCollectionInput = {
    itemId?: StringFieldUpdateOperationsInput | string
    position?: IntFieldUpdateOperationsInput | number
  }

  export type CollectionOnPersonUpdateWithoutCollectionInput = {
    person?: PersonUpdateOneRequiredWithoutCollectionsNestedInput
  }

  export type CollectionOnPersonUncheckedUpdateWithoutCollectionInput = {
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type CollectionOnPersonUncheckedUpdateManyWithoutCollectionInput = {
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type CollectionOnItemCreateManyItemInput = {
    collectionId: string
    position?: number
  }

  export type PersonOnItemCreateManyItemInput = {
    personId: string
  }

  export type MediaFileCreateManyItemInput = {
    id?: string
    url: string
    fileName: string
    originalName?: string | null
    mimeType: string
    sizeBytes?: number | null
    checksum?: string | null
    position?: number
    caption?: string | null
    thumbnailUrl?: string | null
    createdAt?: Date | string
  }

  export type TagOnItemCreateManyItemInput = {
    tagId: string
  }

  export type CollectionOnItemUpdateWithoutItemInput = {
    position?: IntFieldUpdateOperationsInput | number
    collection?: CollectionUpdateOneRequiredWithoutItemsNestedInput
  }

  export type CollectionOnItemUncheckedUpdateWithoutItemInput = {
    collectionId?: StringFieldUpdateOperationsInput | string
    position?: IntFieldUpdateOperationsInput | number
  }

  export type CollectionOnItemUncheckedUpdateManyWithoutItemInput = {
    collectionId?: StringFieldUpdateOperationsInput | string
    position?: IntFieldUpdateOperationsInput | number
  }

  export type PersonOnItemUpdateWithoutItemInput = {
    person?: PersonUpdateOneRequiredWithoutItemsNestedInput
  }

  export type PersonOnItemUncheckedUpdateWithoutItemInput = {
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type PersonOnItemUncheckedUpdateManyWithoutItemInput = {
    personId?: StringFieldUpdateOperationsInput | string
  }

  export type MediaFileUpdateWithoutItemInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MediaFileUncheckedUpdateWithoutItemInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type MediaFileUncheckedUpdateManyWithoutItemInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: StringFieldUpdateOperationsInput | string
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: StringFieldUpdateOperationsInput | string
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    thumbnailUrl?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TagOnItemUpdateWithoutItemInput = {
    tag?: TagUpdateOneRequiredWithoutItemsNestedInput
  }

  export type TagOnItemUncheckedUpdateWithoutItemInput = {
    tagId?: StringFieldUpdateOperationsInput | string
  }

  export type TagOnItemUncheckedUpdateManyWithoutItemInput = {
    tagId?: StringFieldUpdateOperationsInput | string
  }

  export type PersonOnItemCreateManyPersonInput = {
    itemId: string
  }

  export type PersonAlbumImageCreateManyPersonInput = {
    id?: string
    url: string
    fileName?: string | null
    originalName?: string | null
    mimeType?: string | null
    sizeBytes?: number | null
    checksum?: string | null
    caption?: string | null
    position?: number
    createdAt?: Date | string
  }

  export type CollectionOnPersonCreateManyPersonInput = {
    collectionId: string
  }

  export type PersonOnItemUpdateWithoutPersonInput = {
    item?: ItemUpdateOneRequiredWithoutPeopleNestedInput
  }

  export type PersonOnItemUncheckedUpdateWithoutPersonInput = {
    itemId?: StringFieldUpdateOperationsInput | string
  }

  export type PersonOnItemUncheckedUpdateManyWithoutPersonInput = {
    itemId?: StringFieldUpdateOperationsInput | string
  }

  export type PersonAlbumImageUpdateWithoutPersonInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonAlbumImageUncheckedUpdateWithoutPersonInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type PersonAlbumImageUncheckedUpdateManyWithoutPersonInput = {
    id?: StringFieldUpdateOperationsInput | string
    url?: StringFieldUpdateOperationsInput | string
    fileName?: NullableStringFieldUpdateOperationsInput | string | null
    originalName?: NullableStringFieldUpdateOperationsInput | string | null
    mimeType?: NullableStringFieldUpdateOperationsInput | string | null
    sizeBytes?: NullableIntFieldUpdateOperationsInput | number | null
    checksum?: NullableStringFieldUpdateOperationsInput | string | null
    caption?: NullableStringFieldUpdateOperationsInput | string | null
    position?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type CollectionOnPersonUpdateWithoutPersonInput = {
    collection?: CollectionUpdateOneRequiredWithoutPeopleNestedInput
  }

  export type CollectionOnPersonUncheckedUpdateWithoutPersonInput = {
    collectionId?: StringFieldUpdateOperationsInput | string
  }

  export type CollectionOnPersonUncheckedUpdateManyWithoutPersonInput = {
    collectionId?: StringFieldUpdateOperationsInput | string
  }

  export type ItemCreateManyEventInput = {
    id?: string
    slug: string
    title: string
    description?: string | null
    type?: $Enums.MediaType
    embedUrl?: string | null
    datePrecision?: $Enums.DatePrecision | null
    dateStart?: Date | string | null
    dateEnd?: Date | string | null
    rights?: string | null
    locationState?: string | null
    locationCity?: string | null
    status?: $Enums.PublishStatus
    publishedAt?: Date | string | null
    peopleText?: string | null
    searchText?: string | null
    viewCount?: number
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ItemUpdateWithoutEventInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionOnItemUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUpdateManyWithoutItemNestedInput
    files?: MediaFileUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateWithoutEventInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    collections?: CollectionOnItemUncheckedUpdateManyWithoutItemNestedInput
    people?: PersonOnItemUncheckedUpdateManyWithoutItemNestedInput
    files?: MediaFileUncheckedUpdateManyWithoutItemNestedInput
    tags?: TagOnItemUncheckedUpdateManyWithoutItemNestedInput
  }

  export type ItemUncheckedUpdateManyWithoutEventInput = {
    id?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    title?: StringFieldUpdateOperationsInput | string
    description?: NullableStringFieldUpdateOperationsInput | string | null
    type?: EnumMediaTypeFieldUpdateOperationsInput | $Enums.MediaType
    embedUrl?: NullableStringFieldUpdateOperationsInput | string | null
    datePrecision?: NullableEnumDatePrecisionFieldUpdateOperationsInput | $Enums.DatePrecision | null
    dateStart?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    dateEnd?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    rights?: NullableStringFieldUpdateOperationsInput | string | null
    locationState?: NullableStringFieldUpdateOperationsInput | string | null
    locationCity?: NullableStringFieldUpdateOperationsInput | string | null
    status?: EnumPublishStatusFieldUpdateOperationsInput | $Enums.PublishStatus
    publishedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    peopleText?: NullableStringFieldUpdateOperationsInput | string | null
    searchText?: NullableStringFieldUpdateOperationsInput | string | null
    viewCount?: IntFieldUpdateOperationsInput | number
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TagOnItemCreateManyTagInput = {
    itemId: string
  }

  export type TagOnItemUpdateWithoutTagInput = {
    item?: ItemUpdateOneRequiredWithoutTagsNestedInput
  }

  export type TagOnItemUncheckedUpdateWithoutTagInput = {
    itemId?: StringFieldUpdateOperationsInput | string
  }

  export type TagOnItemUncheckedUpdateManyWithoutTagInput = {
    itemId?: StringFieldUpdateOperationsInput | string
  }

  export type AuditLogCreateManyUserInput = {
    id?: string
    action: string
    entity: string
    entityId: string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: Date | string
  }

  export type AuditLogUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogUncheckedUpdateWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type AuditLogUncheckedUpdateManyWithoutUserInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    entity?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    before?: NullableJsonNullValueInput | InputJsonValue
    after?: NullableJsonNullValueInput | InputJsonValue
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }



  /**
   * Batch Payload for updateMany & deleteMany & createMany
   */

  export type BatchPayload = {
    count: number
  }

  /**
   * DMMF
   */
  export const dmmf: runtime.BaseDMMF
}