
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
 * Model Client
 * 
 */
export type Client = $Result.DefaultSelection<Prisma.$ClientPayload>
/**
 * Model License
 * 
 */
export type License = $Result.DefaultSelection<Prisma.$LicensePayload>
/**
 * Model Instance
 * 
 */
export type Instance = $Result.DefaultSelection<Prisma.$InstancePayload>
/**
 * Model TelemetrySnapshot
 * 
 */
export type TelemetrySnapshot = $Result.DefaultSelection<Prisma.$TelemetrySnapshotPayload>
/**
 * Model Release
 * 
 */
export type Release = $Result.DefaultSelection<Prisma.$ReleasePayload>
/**
 * Model ControlAuditLog
 * 
 */
export type ControlAuditLog = $Result.DefaultSelection<Prisma.$ControlAuditLogPayload>

/**
 * Enums
 */
export namespace $Enums {
  export const ClientStatus: {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  BLOCKED: 'BLOCKED'
};

export type ClientStatus = (typeof ClientStatus)[keyof typeof ClientStatus]


export const LicensePlan: {
  STANDALONE: 'STANDALONE',
  PRO: 'PRO',
  ENTERPRISE: 'ENTERPRISE',
  GOV: 'GOV'
};

export type LicensePlan = (typeof LicensePlan)[keyof typeof LicensePlan]


export const LicenseStatus: {
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
  SUSPENDED: 'SUSPENDED'
};

export type LicenseStatus = (typeof LicenseStatus)[keyof typeof LicenseStatus]


export const InstanceStatus: {
  ONLINE: 'ONLINE',
  AWAY: 'AWAY',
  OFFLINE: 'OFFLINE',
  UNLICENSED: 'UNLICENSED'
};

export type InstanceStatus = (typeof InstanceStatus)[keyof typeof InstanceStatus]


export const ReleaseChannel: {
  STABLE: 'STABLE',
  BETA: 'BETA',
  LTS: 'LTS',
  NIGHTLY: 'NIGHTLY'
};

export type ReleaseChannel = (typeof ReleaseChannel)[keyof typeof ReleaseChannel]


export const ReleaseCriticality: {
  LOW: 'LOW',
  RECOMMENDED: 'RECOMMENDED',
  CRITICAL_SECURITY: 'CRITICAL_SECURITY'
};

export type ReleaseCriticality = (typeof ReleaseCriticality)[keyof typeof ReleaseCriticality]

}

export type ClientStatus = $Enums.ClientStatus

export const ClientStatus: typeof $Enums.ClientStatus

export type LicensePlan = $Enums.LicensePlan

export const LicensePlan: typeof $Enums.LicensePlan

export type LicenseStatus = $Enums.LicenseStatus

export const LicenseStatus: typeof $Enums.LicenseStatus

export type InstanceStatus = $Enums.InstanceStatus

export const InstanceStatus: typeof $Enums.InstanceStatus

export type ReleaseChannel = $Enums.ReleaseChannel

export const ReleaseChannel: typeof $Enums.ReleaseChannel

export type ReleaseCriticality = $Enums.ReleaseCriticality

export const ReleaseCriticality: typeof $Enums.ReleaseCriticality

/**
 * ##  Prisma Client ʲˢ
 *
 * Type-safe database client for TypeScript & Node.js
 * @example
 * ```
 * const prisma = new PrismaClient({
 *   adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL })
 * })
 * // Fetch zero or more Clients
 * const clients = await prisma.client.findMany()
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
   * // Fetch zero or more Clients
   * const clients = await prisma.client.findMany()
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
   * `prisma.client`: Exposes CRUD operations for the **Client** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Clients
    * const clients = await prisma.client.findMany()
    * ```
    */
  get client(): Prisma.ClientDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.license`: Exposes CRUD operations for the **License** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Licenses
    * const licenses = await prisma.license.findMany()
    * ```
    */
  get license(): Prisma.LicenseDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.instance`: Exposes CRUD operations for the **Instance** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Instances
    * const instances = await prisma.instance.findMany()
    * ```
    */
  get instance(): Prisma.InstanceDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.telemetrySnapshot`: Exposes CRUD operations for the **TelemetrySnapshot** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more TelemetrySnapshots
    * const telemetrySnapshots = await prisma.telemetrySnapshot.findMany()
    * ```
    */
  get telemetrySnapshot(): Prisma.TelemetrySnapshotDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.release`: Exposes CRUD operations for the **Release** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more Releases
    * const releases = await prisma.release.findMany()
    * ```
    */
  get release(): Prisma.ReleaseDelegate<ExtArgs, ClientOptions>;

  /**
   * `prisma.controlAuditLog`: Exposes CRUD operations for the **ControlAuditLog** model.
    * Example usage:
    * ```ts
    * // Fetch zero or more ControlAuditLogs
    * const controlAuditLogs = await prisma.controlAuditLog.findMany()
    * ```
    */
  get controlAuditLog(): Prisma.ControlAuditLogDelegate<ExtArgs, ClientOptions>;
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
    Client: 'Client',
    License: 'License',
    Instance: 'Instance',
    TelemetrySnapshot: 'TelemetrySnapshot',
    Release: 'Release',
    ControlAuditLog: 'ControlAuditLog'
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
      modelProps: "client" | "license" | "instance" | "telemetrySnapshot" | "release" | "controlAuditLog"
      txIsolationLevel: Prisma.TransactionIsolationLevel
    }
    model: {
      Client: {
        payload: Prisma.$ClientPayload<ExtArgs>
        fields: Prisma.ClientFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ClientFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ClientFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>
          }
          findFirst: {
            args: Prisma.ClientFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ClientFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>
          }
          findMany: {
            args: Prisma.ClientFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>[]
          }
          create: {
            args: Prisma.ClientCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>
          }
          createMany: {
            args: Prisma.ClientCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ClientCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>[]
          }
          delete: {
            args: Prisma.ClientDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>
          }
          update: {
            args: Prisma.ClientUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>
          }
          deleteMany: {
            args: Prisma.ClientDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ClientUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ClientUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>[]
          }
          upsert: {
            args: Prisma.ClientUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ClientPayload>
          }
          aggregate: {
            args: Prisma.ClientAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateClient>
          }
          groupBy: {
            args: Prisma.ClientGroupByArgs<ExtArgs>
            result: $Utils.Optional<ClientGroupByOutputType>[]
          }
          count: {
            args: Prisma.ClientCountArgs<ExtArgs>
            result: $Utils.Optional<ClientCountAggregateOutputType> | number
          }
        }
      }
      License: {
        payload: Prisma.$LicensePayload<ExtArgs>
        fields: Prisma.LicenseFieldRefs
        operations: {
          findUnique: {
            args: Prisma.LicenseFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.LicenseFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>
          }
          findFirst: {
            args: Prisma.LicenseFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.LicenseFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>
          }
          findMany: {
            args: Prisma.LicenseFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>[]
          }
          create: {
            args: Prisma.LicenseCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>
          }
          createMany: {
            args: Prisma.LicenseCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.LicenseCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>[]
          }
          delete: {
            args: Prisma.LicenseDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>
          }
          update: {
            args: Prisma.LicenseUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>
          }
          deleteMany: {
            args: Prisma.LicenseDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.LicenseUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.LicenseUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>[]
          }
          upsert: {
            args: Prisma.LicenseUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$LicensePayload>
          }
          aggregate: {
            args: Prisma.LicenseAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateLicense>
          }
          groupBy: {
            args: Prisma.LicenseGroupByArgs<ExtArgs>
            result: $Utils.Optional<LicenseGroupByOutputType>[]
          }
          count: {
            args: Prisma.LicenseCountArgs<ExtArgs>
            result: $Utils.Optional<LicenseCountAggregateOutputType> | number
          }
        }
      }
      Instance: {
        payload: Prisma.$InstancePayload<ExtArgs>
        fields: Prisma.InstanceFieldRefs
        operations: {
          findUnique: {
            args: Prisma.InstanceFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.InstanceFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>
          }
          findFirst: {
            args: Prisma.InstanceFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.InstanceFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>
          }
          findMany: {
            args: Prisma.InstanceFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>[]
          }
          create: {
            args: Prisma.InstanceCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>
          }
          createMany: {
            args: Prisma.InstanceCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.InstanceCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>[]
          }
          delete: {
            args: Prisma.InstanceDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>
          }
          update: {
            args: Prisma.InstanceUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>
          }
          deleteMany: {
            args: Prisma.InstanceDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.InstanceUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.InstanceUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>[]
          }
          upsert: {
            args: Prisma.InstanceUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$InstancePayload>
          }
          aggregate: {
            args: Prisma.InstanceAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateInstance>
          }
          groupBy: {
            args: Prisma.InstanceGroupByArgs<ExtArgs>
            result: $Utils.Optional<InstanceGroupByOutputType>[]
          }
          count: {
            args: Prisma.InstanceCountArgs<ExtArgs>
            result: $Utils.Optional<InstanceCountAggregateOutputType> | number
          }
        }
      }
      TelemetrySnapshot: {
        payload: Prisma.$TelemetrySnapshotPayload<ExtArgs>
        fields: Prisma.TelemetrySnapshotFieldRefs
        operations: {
          findUnique: {
            args: Prisma.TelemetrySnapshotFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.TelemetrySnapshotFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>
          }
          findFirst: {
            args: Prisma.TelemetrySnapshotFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.TelemetrySnapshotFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>
          }
          findMany: {
            args: Prisma.TelemetrySnapshotFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>[]
          }
          create: {
            args: Prisma.TelemetrySnapshotCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>
          }
          createMany: {
            args: Prisma.TelemetrySnapshotCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.TelemetrySnapshotCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>[]
          }
          delete: {
            args: Prisma.TelemetrySnapshotDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>
          }
          update: {
            args: Prisma.TelemetrySnapshotUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>
          }
          deleteMany: {
            args: Prisma.TelemetrySnapshotDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.TelemetrySnapshotUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.TelemetrySnapshotUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>[]
          }
          upsert: {
            args: Prisma.TelemetrySnapshotUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$TelemetrySnapshotPayload>
          }
          aggregate: {
            args: Prisma.TelemetrySnapshotAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateTelemetrySnapshot>
          }
          groupBy: {
            args: Prisma.TelemetrySnapshotGroupByArgs<ExtArgs>
            result: $Utils.Optional<TelemetrySnapshotGroupByOutputType>[]
          }
          count: {
            args: Prisma.TelemetrySnapshotCountArgs<ExtArgs>
            result: $Utils.Optional<TelemetrySnapshotCountAggregateOutputType> | number
          }
        }
      }
      Release: {
        payload: Prisma.$ReleasePayload<ExtArgs>
        fields: Prisma.ReleaseFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ReleaseFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ReleaseFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>
          }
          findFirst: {
            args: Prisma.ReleaseFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ReleaseFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>
          }
          findMany: {
            args: Prisma.ReleaseFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>[]
          }
          create: {
            args: Prisma.ReleaseCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>
          }
          createMany: {
            args: Prisma.ReleaseCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ReleaseCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>[]
          }
          delete: {
            args: Prisma.ReleaseDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>
          }
          update: {
            args: Prisma.ReleaseUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>
          }
          deleteMany: {
            args: Prisma.ReleaseDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ReleaseUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ReleaseUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>[]
          }
          upsert: {
            args: Prisma.ReleaseUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ReleasePayload>
          }
          aggregate: {
            args: Prisma.ReleaseAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateRelease>
          }
          groupBy: {
            args: Prisma.ReleaseGroupByArgs<ExtArgs>
            result: $Utils.Optional<ReleaseGroupByOutputType>[]
          }
          count: {
            args: Prisma.ReleaseCountArgs<ExtArgs>
            result: $Utils.Optional<ReleaseCountAggregateOutputType> | number
          }
        }
      }
      ControlAuditLog: {
        payload: Prisma.$ControlAuditLogPayload<ExtArgs>
        fields: Prisma.ControlAuditLogFieldRefs
        operations: {
          findUnique: {
            args: Prisma.ControlAuditLogFindUniqueArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload> | null
          }
          findUniqueOrThrow: {
            args: Prisma.ControlAuditLogFindUniqueOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>
          }
          findFirst: {
            args: Prisma.ControlAuditLogFindFirstArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload> | null
          }
          findFirstOrThrow: {
            args: Prisma.ControlAuditLogFindFirstOrThrowArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>
          }
          findMany: {
            args: Prisma.ControlAuditLogFindManyArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>[]
          }
          create: {
            args: Prisma.ControlAuditLogCreateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>
          }
          createMany: {
            args: Prisma.ControlAuditLogCreateManyArgs<ExtArgs>
            result: BatchPayload
          }
          createManyAndReturn: {
            args: Prisma.ControlAuditLogCreateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>[]
          }
          delete: {
            args: Prisma.ControlAuditLogDeleteArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>
          }
          update: {
            args: Prisma.ControlAuditLogUpdateArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>
          }
          deleteMany: {
            args: Prisma.ControlAuditLogDeleteManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateMany: {
            args: Prisma.ControlAuditLogUpdateManyArgs<ExtArgs>
            result: BatchPayload
          }
          updateManyAndReturn: {
            args: Prisma.ControlAuditLogUpdateManyAndReturnArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>[]
          }
          upsert: {
            args: Prisma.ControlAuditLogUpsertArgs<ExtArgs>
            result: $Utils.PayloadToResult<Prisma.$ControlAuditLogPayload>
          }
          aggregate: {
            args: Prisma.ControlAuditLogAggregateArgs<ExtArgs>
            result: $Utils.Optional<AggregateControlAuditLog>
          }
          groupBy: {
            args: Prisma.ControlAuditLogGroupByArgs<ExtArgs>
            result: $Utils.Optional<ControlAuditLogGroupByOutputType>[]
          }
          count: {
            args: Prisma.ControlAuditLogCountArgs<ExtArgs>
            result: $Utils.Optional<ControlAuditLogCountAggregateOutputType> | number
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
    client?: ClientOmit
    license?: LicenseOmit
    instance?: InstanceOmit
    telemetrySnapshot?: TelemetrySnapshotOmit
    release?: ReleaseOmit
    controlAuditLog?: ControlAuditLogOmit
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
   * Count Type ClientCountOutputType
   */

  export type ClientCountOutputType = {
    licenses: number
    instances: number
  }

  export type ClientCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    licenses?: boolean | ClientCountOutputTypeCountLicensesArgs
    instances?: boolean | ClientCountOutputTypeCountInstancesArgs
  }

  // Custom InputTypes
  /**
   * ClientCountOutputType without action
   */
  export type ClientCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ClientCountOutputType
     */
    select?: ClientCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * ClientCountOutputType without action
   */
  export type ClientCountOutputTypeCountLicensesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: LicenseWhereInput
  }

  /**
   * ClientCountOutputType without action
   */
  export type ClientCountOutputTypeCountInstancesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: InstanceWhereInput
  }


  /**
   * Count Type LicenseCountOutputType
   */

  export type LicenseCountOutputType = {
    instances: number
  }

  export type LicenseCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    instances?: boolean | LicenseCountOutputTypeCountInstancesArgs
  }

  // Custom InputTypes
  /**
   * LicenseCountOutputType without action
   */
  export type LicenseCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the LicenseCountOutputType
     */
    select?: LicenseCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * LicenseCountOutputType without action
   */
  export type LicenseCountOutputTypeCountInstancesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: InstanceWhereInput
  }


  /**
   * Count Type InstanceCountOutputType
   */

  export type InstanceCountOutputType = {
    telemetrySnapshots: number
  }

  export type InstanceCountOutputTypeSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    telemetrySnapshots?: boolean | InstanceCountOutputTypeCountTelemetrySnapshotsArgs
  }

  // Custom InputTypes
  /**
   * InstanceCountOutputType without action
   */
  export type InstanceCountOutputTypeDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the InstanceCountOutputType
     */
    select?: InstanceCountOutputTypeSelect<ExtArgs> | null
  }

  /**
   * InstanceCountOutputType without action
   */
  export type InstanceCountOutputTypeCountTelemetrySnapshotsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TelemetrySnapshotWhereInput
  }


  /**
   * Models
   */

  /**
   * Model Client
   */

  export type AggregateClient = {
    _count: ClientCountAggregateOutputType | null
    _min: ClientMinAggregateOutputType | null
    _max: ClientMaxAggregateOutputType | null
  }

  export type ClientMinAggregateOutputType = {
    id: string | null
    name: string | null
    slug: string | null
    document: string | null
    contactName: string | null
    contactEmail: string | null
    contactPhone: string | null
    plan: $Enums.LicensePlan | null
    status: $Enums.ClientStatus | null
    notes: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ClientMaxAggregateOutputType = {
    id: string | null
    name: string | null
    slug: string | null
    document: string | null
    contactName: string | null
    contactEmail: string | null
    contactPhone: string | null
    plan: $Enums.LicensePlan | null
    status: $Enums.ClientStatus | null
    notes: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type ClientCountAggregateOutputType = {
    id: number
    name: number
    slug: number
    document: number
    contactName: number
    contactEmail: number
    contactPhone: number
    plan: number
    status: number
    notes: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type ClientMinAggregateInputType = {
    id?: true
    name?: true
    slug?: true
    document?: true
    contactName?: true
    contactEmail?: true
    contactPhone?: true
    plan?: true
    status?: true
    notes?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ClientMaxAggregateInputType = {
    id?: true
    name?: true
    slug?: true
    document?: true
    contactName?: true
    contactEmail?: true
    contactPhone?: true
    plan?: true
    status?: true
    notes?: true
    createdAt?: true
    updatedAt?: true
  }

  export type ClientCountAggregateInputType = {
    id?: true
    name?: true
    slug?: true
    document?: true
    contactName?: true
    contactEmail?: true
    contactPhone?: true
    plan?: true
    status?: true
    notes?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type ClientAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Client to aggregate.
     */
    where?: ClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Clients to fetch.
     */
    orderBy?: ClientOrderByWithRelationInput | ClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Clients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Clients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Clients
    **/
    _count?: true | ClientCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ClientMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ClientMaxAggregateInputType
  }

  export type GetClientAggregateType<T extends ClientAggregateArgs> = {
        [P in keyof T & keyof AggregateClient]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateClient[P]>
      : GetScalarType<T[P], AggregateClient[P]>
  }




  export type ClientGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ClientWhereInput
    orderBy?: ClientOrderByWithAggregationInput | ClientOrderByWithAggregationInput[]
    by: ClientScalarFieldEnum[] | ClientScalarFieldEnum
    having?: ClientScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ClientCountAggregateInputType | true
    _min?: ClientMinAggregateInputType
    _max?: ClientMaxAggregateInputType
  }

  export type ClientGroupByOutputType = {
    id: string
    name: string
    slug: string
    document: string | null
    contactName: string | null
    contactEmail: string | null
    contactPhone: string | null
    plan: $Enums.LicensePlan
    status: $Enums.ClientStatus
    notes: string | null
    createdAt: Date
    updatedAt: Date
    _count: ClientCountAggregateOutputType | null
    _min: ClientMinAggregateOutputType | null
    _max: ClientMaxAggregateOutputType | null
  }

  type GetClientGroupByPayload<T extends ClientGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ClientGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ClientGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ClientGroupByOutputType[P]>
            : GetScalarType<T[P], ClientGroupByOutputType[P]>
        }
      >
    >


  export type ClientSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    document?: boolean
    contactName?: boolean
    contactEmail?: boolean
    contactPhone?: boolean
    plan?: boolean
    status?: boolean
    notes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    licenses?: boolean | Client$licensesArgs<ExtArgs>
    instances?: boolean | Client$instancesArgs<ExtArgs>
    _count?: boolean | ClientCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["client"]>

  export type ClientSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    document?: boolean
    contactName?: boolean
    contactEmail?: boolean
    contactPhone?: boolean
    plan?: boolean
    status?: boolean
    notes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["client"]>

  export type ClientSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    name?: boolean
    slug?: boolean
    document?: boolean
    contactName?: boolean
    contactEmail?: boolean
    contactPhone?: boolean
    plan?: boolean
    status?: boolean
    notes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }, ExtArgs["result"]["client"]>

  export type ClientSelectScalar = {
    id?: boolean
    name?: boolean
    slug?: boolean
    document?: boolean
    contactName?: boolean
    contactEmail?: boolean
    contactPhone?: boolean
    plan?: boolean
    status?: boolean
    notes?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type ClientOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "name" | "slug" | "document" | "contactName" | "contactEmail" | "contactPhone" | "plan" | "status" | "notes" | "createdAt" | "updatedAt", ExtArgs["result"]["client"]>
  export type ClientInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    licenses?: boolean | Client$licensesArgs<ExtArgs>
    instances?: boolean | Client$instancesArgs<ExtArgs>
    _count?: boolean | ClientCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type ClientIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}
  export type ClientIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {}

  export type $ClientPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Client"
    objects: {
      licenses: Prisma.$LicensePayload<ExtArgs>[]
      instances: Prisma.$InstancePayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      name: string
      slug: string
      document: string | null
      contactName: string | null
      contactEmail: string | null
      contactPhone: string | null
      plan: $Enums.LicensePlan
      status: $Enums.ClientStatus
      notes: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["client"]>
    composites: {}
  }

  type ClientGetPayload<S extends boolean | null | undefined | ClientDefaultArgs> = $Result.GetResult<Prisma.$ClientPayload, S>

  type ClientCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ClientFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ClientCountAggregateInputType | true
    }

  export interface ClientDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Client'], meta: { name: 'Client' } }
    /**
     * Find zero or one Client that matches the filter.
     * @param {ClientFindUniqueArgs} args - Arguments to find a Client
     * @example
     * // Get one Client
     * const client = await prisma.client.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ClientFindUniqueArgs>(args: SelectSubset<T, ClientFindUniqueArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Client that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ClientFindUniqueOrThrowArgs} args - Arguments to find a Client
     * @example
     * // Get one Client
     * const client = await prisma.client.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ClientFindUniqueOrThrowArgs>(args: SelectSubset<T, ClientFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Client that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientFindFirstArgs} args - Arguments to find a Client
     * @example
     * // Get one Client
     * const client = await prisma.client.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ClientFindFirstArgs>(args?: SelectSubset<T, ClientFindFirstArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Client that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientFindFirstOrThrowArgs} args - Arguments to find a Client
     * @example
     * // Get one Client
     * const client = await prisma.client.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ClientFindFirstOrThrowArgs>(args?: SelectSubset<T, ClientFindFirstOrThrowArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Clients that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Clients
     * const clients = await prisma.client.findMany()
     * 
     * // Get first 10 Clients
     * const clients = await prisma.client.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const clientWithIdOnly = await prisma.client.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ClientFindManyArgs>(args?: SelectSubset<T, ClientFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Client.
     * @param {ClientCreateArgs} args - Arguments to create a Client.
     * @example
     * // Create one Client
     * const Client = await prisma.client.create({
     *   data: {
     *     // ... data to create a Client
     *   }
     * })
     * 
     */
    create<T extends ClientCreateArgs>(args: SelectSubset<T, ClientCreateArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Clients.
     * @param {ClientCreateManyArgs} args - Arguments to create many Clients.
     * @example
     * // Create many Clients
     * const client = await prisma.client.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ClientCreateManyArgs>(args?: SelectSubset<T, ClientCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Clients and returns the data saved in the database.
     * @param {ClientCreateManyAndReturnArgs} args - Arguments to create many Clients.
     * @example
     * // Create many Clients
     * const client = await prisma.client.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Clients and only return the `id`
     * const clientWithIdOnly = await prisma.client.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ClientCreateManyAndReturnArgs>(args?: SelectSubset<T, ClientCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Client.
     * @param {ClientDeleteArgs} args - Arguments to delete one Client.
     * @example
     * // Delete one Client
     * const Client = await prisma.client.delete({
     *   where: {
     *     // ... filter to delete one Client
     *   }
     * })
     * 
     */
    delete<T extends ClientDeleteArgs>(args: SelectSubset<T, ClientDeleteArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Client.
     * @param {ClientUpdateArgs} args - Arguments to update one Client.
     * @example
     * // Update one Client
     * const client = await prisma.client.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ClientUpdateArgs>(args: SelectSubset<T, ClientUpdateArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Clients.
     * @param {ClientDeleteManyArgs} args - Arguments to filter Clients to delete.
     * @example
     * // Delete a few Clients
     * const { count } = await prisma.client.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ClientDeleteManyArgs>(args?: SelectSubset<T, ClientDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Clients.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Clients
     * const client = await prisma.client.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ClientUpdateManyArgs>(args: SelectSubset<T, ClientUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Clients and returns the data updated in the database.
     * @param {ClientUpdateManyAndReturnArgs} args - Arguments to update many Clients.
     * @example
     * // Update many Clients
     * const client = await prisma.client.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Clients and only return the `id`
     * const clientWithIdOnly = await prisma.client.updateManyAndReturn({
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
    updateManyAndReturn<T extends ClientUpdateManyAndReturnArgs>(args: SelectSubset<T, ClientUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Client.
     * @param {ClientUpsertArgs} args - Arguments to update or create a Client.
     * @example
     * // Update or create a Client
     * const client = await prisma.client.upsert({
     *   create: {
     *     // ... data to create a Client
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Client we want to update
     *   }
     * })
     */
    upsert<T extends ClientUpsertArgs>(args: SelectSubset<T, ClientUpsertArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Clients.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientCountArgs} args - Arguments to filter Clients to count.
     * @example
     * // Count the number of Clients
     * const count = await prisma.client.count({
     *   where: {
     *     // ... the filter for the Clients we want to count
     *   }
     * })
    **/
    count<T extends ClientCountArgs>(
      args?: Subset<T, ClientCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ClientCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Client.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends ClientAggregateArgs>(args: Subset<T, ClientAggregateArgs>): Prisma.PrismaPromise<GetClientAggregateType<T>>

    /**
     * Group by Client.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ClientGroupByArgs} args - Group by arguments.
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
      T extends ClientGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ClientGroupByArgs['orderBy'] }
        : { orderBy?: ClientGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, ClientGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetClientGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Client model
   */
  readonly fields: ClientFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Client.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ClientClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    licenses<T extends Client$licensesArgs<ExtArgs> = {}>(args?: Subset<T, Client$licensesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
    instances<T extends Client$instancesArgs<ExtArgs> = {}>(args?: Subset<T, Client$instancesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the Client model
   */
  interface ClientFieldRefs {
    readonly id: FieldRef<"Client", 'String'>
    readonly name: FieldRef<"Client", 'String'>
    readonly slug: FieldRef<"Client", 'String'>
    readonly document: FieldRef<"Client", 'String'>
    readonly contactName: FieldRef<"Client", 'String'>
    readonly contactEmail: FieldRef<"Client", 'String'>
    readonly contactPhone: FieldRef<"Client", 'String'>
    readonly plan: FieldRef<"Client", 'LicensePlan'>
    readonly status: FieldRef<"Client", 'ClientStatus'>
    readonly notes: FieldRef<"Client", 'String'>
    readonly createdAt: FieldRef<"Client", 'DateTime'>
    readonly updatedAt: FieldRef<"Client", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Client findUnique
   */
  export type ClientFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * Filter, which Client to fetch.
     */
    where: ClientWhereUniqueInput
  }

  /**
   * Client findUniqueOrThrow
   */
  export type ClientFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * Filter, which Client to fetch.
     */
    where: ClientWhereUniqueInput
  }

  /**
   * Client findFirst
   */
  export type ClientFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * Filter, which Client to fetch.
     */
    where?: ClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Clients to fetch.
     */
    orderBy?: ClientOrderByWithRelationInput | ClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Clients.
     */
    cursor?: ClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Clients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Clients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Clients.
     */
    distinct?: ClientScalarFieldEnum | ClientScalarFieldEnum[]
  }

  /**
   * Client findFirstOrThrow
   */
  export type ClientFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * Filter, which Client to fetch.
     */
    where?: ClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Clients to fetch.
     */
    orderBy?: ClientOrderByWithRelationInput | ClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Clients.
     */
    cursor?: ClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Clients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Clients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Clients.
     */
    distinct?: ClientScalarFieldEnum | ClientScalarFieldEnum[]
  }

  /**
   * Client findMany
   */
  export type ClientFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * Filter, which Clients to fetch.
     */
    where?: ClientWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Clients to fetch.
     */
    orderBy?: ClientOrderByWithRelationInput | ClientOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Clients.
     */
    cursor?: ClientWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Clients from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Clients.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Clients.
     */
    distinct?: ClientScalarFieldEnum | ClientScalarFieldEnum[]
  }

  /**
   * Client create
   */
  export type ClientCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * The data needed to create a Client.
     */
    data: XOR<ClientCreateInput, ClientUncheckedCreateInput>
  }

  /**
   * Client createMany
   */
  export type ClientCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Clients.
     */
    data: ClientCreateManyInput | ClientCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Client createManyAndReturn
   */
  export type ClientCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * The data used to create many Clients.
     */
    data: ClientCreateManyInput | ClientCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Client update
   */
  export type ClientUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * The data needed to update a Client.
     */
    data: XOR<ClientUpdateInput, ClientUncheckedUpdateInput>
    /**
     * Choose, which Client to update.
     */
    where: ClientWhereUniqueInput
  }

  /**
   * Client updateMany
   */
  export type ClientUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Clients.
     */
    data: XOR<ClientUpdateManyMutationInput, ClientUncheckedUpdateManyInput>
    /**
     * Filter which Clients to update
     */
    where?: ClientWhereInput
    /**
     * Limit how many Clients to update.
     */
    limit?: number
  }

  /**
   * Client updateManyAndReturn
   */
  export type ClientUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * The data used to update Clients.
     */
    data: XOR<ClientUpdateManyMutationInput, ClientUncheckedUpdateManyInput>
    /**
     * Filter which Clients to update
     */
    where?: ClientWhereInput
    /**
     * Limit how many Clients to update.
     */
    limit?: number
  }

  /**
   * Client upsert
   */
  export type ClientUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * The filter to search for the Client to update in case it exists.
     */
    where: ClientWhereUniqueInput
    /**
     * In case the Client found by the `where` argument doesn't exist, create a new Client with this data.
     */
    create: XOR<ClientCreateInput, ClientUncheckedCreateInput>
    /**
     * In case the Client was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ClientUpdateInput, ClientUncheckedUpdateInput>
  }

  /**
   * Client delete
   */
  export type ClientDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
    /**
     * Filter which Client to delete.
     */
    where: ClientWhereUniqueInput
  }

  /**
   * Client deleteMany
   */
  export type ClientDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Clients to delete
     */
    where?: ClientWhereInput
    /**
     * Limit how many Clients to delete.
     */
    limit?: number
  }

  /**
   * Client.licenses
   */
  export type Client$licensesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    where?: LicenseWhereInput
    orderBy?: LicenseOrderByWithRelationInput | LicenseOrderByWithRelationInput[]
    cursor?: LicenseWhereUniqueInput
    take?: number
    skip?: number
    distinct?: LicenseScalarFieldEnum | LicenseScalarFieldEnum[]
  }

  /**
   * Client.instances
   */
  export type Client$instancesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    where?: InstanceWhereInput
    orderBy?: InstanceOrderByWithRelationInput | InstanceOrderByWithRelationInput[]
    cursor?: InstanceWhereUniqueInput
    take?: number
    skip?: number
    distinct?: InstanceScalarFieldEnum | InstanceScalarFieldEnum[]
  }

  /**
   * Client without action
   */
  export type ClientDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Client
     */
    select?: ClientSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Client
     */
    omit?: ClientOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: ClientInclude<ExtArgs> | null
  }


  /**
   * Model License
   */

  export type AggregateLicense = {
    _count: LicenseCountAggregateOutputType | null
    _avg: LicenseAvgAggregateOutputType | null
    _sum: LicenseSumAggregateOutputType | null
    _min: LicenseMinAggregateOutputType | null
    _max: LicenseMaxAggregateOutputType | null
  }

  export type LicenseAvgAggregateOutputType = {
    gracePeriodDays: number | null
    maxItems: number | null
    maxStorageGb: number | null
    maxUsers: number | null
  }

  export type LicenseSumAggregateOutputType = {
    gracePeriodDays: number | null
    maxItems: number | null
    maxStorageGb: number | null
    maxUsers: number | null
  }

  export type LicenseMinAggregateOutputType = {
    id: string | null
    licenseKey: string | null
    token: string | null
    clientId: string | null
    plan: $Enums.LicensePlan | null
    status: $Enums.LicenseStatus | null
    issuedAt: Date | null
    validFrom: Date | null
    validUntil: Date | null
    gracePeriodDays: number | null
    maxItems: number | null
    maxStorageGb: number | null
    maxUsers: number | null
    features: string | null
    allowedDomains: string | null
    revokedAt: Date | null
    revocationReason: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type LicenseMaxAggregateOutputType = {
    id: string | null
    licenseKey: string | null
    token: string | null
    clientId: string | null
    plan: $Enums.LicensePlan | null
    status: $Enums.LicenseStatus | null
    issuedAt: Date | null
    validFrom: Date | null
    validUntil: Date | null
    gracePeriodDays: number | null
    maxItems: number | null
    maxStorageGb: number | null
    maxUsers: number | null
    features: string | null
    allowedDomains: string | null
    revokedAt: Date | null
    revocationReason: string | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type LicenseCountAggregateOutputType = {
    id: number
    licenseKey: number
    token: number
    clientId: number
    plan: number
    status: number
    issuedAt: number
    validFrom: number
    validUntil: number
    gracePeriodDays: number
    maxItems: number
    maxStorageGb: number
    maxUsers: number
    features: number
    allowedDomains: number
    revokedAt: number
    revocationReason: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type LicenseAvgAggregateInputType = {
    gracePeriodDays?: true
    maxItems?: true
    maxStorageGb?: true
    maxUsers?: true
  }

  export type LicenseSumAggregateInputType = {
    gracePeriodDays?: true
    maxItems?: true
    maxStorageGb?: true
    maxUsers?: true
  }

  export type LicenseMinAggregateInputType = {
    id?: true
    licenseKey?: true
    token?: true
    clientId?: true
    plan?: true
    status?: true
    issuedAt?: true
    validFrom?: true
    validUntil?: true
    gracePeriodDays?: true
    maxItems?: true
    maxStorageGb?: true
    maxUsers?: true
    features?: true
    allowedDomains?: true
    revokedAt?: true
    revocationReason?: true
    createdAt?: true
    updatedAt?: true
  }

  export type LicenseMaxAggregateInputType = {
    id?: true
    licenseKey?: true
    token?: true
    clientId?: true
    plan?: true
    status?: true
    issuedAt?: true
    validFrom?: true
    validUntil?: true
    gracePeriodDays?: true
    maxItems?: true
    maxStorageGb?: true
    maxUsers?: true
    features?: true
    allowedDomains?: true
    revokedAt?: true
    revocationReason?: true
    createdAt?: true
    updatedAt?: true
  }

  export type LicenseCountAggregateInputType = {
    id?: true
    licenseKey?: true
    token?: true
    clientId?: true
    plan?: true
    status?: true
    issuedAt?: true
    validFrom?: true
    validUntil?: true
    gracePeriodDays?: true
    maxItems?: true
    maxStorageGb?: true
    maxUsers?: true
    features?: true
    allowedDomains?: true
    revokedAt?: true
    revocationReason?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type LicenseAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which License to aggregate.
     */
    where?: LicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Licenses to fetch.
     */
    orderBy?: LicenseOrderByWithRelationInput | LicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: LicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Licenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Licenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Licenses
    **/
    _count?: true | LicenseCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: LicenseAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: LicenseSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: LicenseMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: LicenseMaxAggregateInputType
  }

  export type GetLicenseAggregateType<T extends LicenseAggregateArgs> = {
        [P in keyof T & keyof AggregateLicense]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateLicense[P]>
      : GetScalarType<T[P], AggregateLicense[P]>
  }




  export type LicenseGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: LicenseWhereInput
    orderBy?: LicenseOrderByWithAggregationInput | LicenseOrderByWithAggregationInput[]
    by: LicenseScalarFieldEnum[] | LicenseScalarFieldEnum
    having?: LicenseScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: LicenseCountAggregateInputType | true
    _avg?: LicenseAvgAggregateInputType
    _sum?: LicenseSumAggregateInputType
    _min?: LicenseMinAggregateInputType
    _max?: LicenseMaxAggregateInputType
  }

  export type LicenseGroupByOutputType = {
    id: string
    licenseKey: string
    token: string
    clientId: string
    plan: $Enums.LicensePlan
    status: $Enums.LicenseStatus
    issuedAt: Date
    validFrom: Date
    validUntil: Date
    gracePeriodDays: number
    maxItems: number
    maxStorageGb: number
    maxUsers: number
    features: string
    allowedDomains: string
    revokedAt: Date | null
    revocationReason: string | null
    createdAt: Date
    updatedAt: Date
    _count: LicenseCountAggregateOutputType | null
    _avg: LicenseAvgAggregateOutputType | null
    _sum: LicenseSumAggregateOutputType | null
    _min: LicenseMinAggregateOutputType | null
    _max: LicenseMaxAggregateOutputType | null
  }

  type GetLicenseGroupByPayload<T extends LicenseGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<LicenseGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof LicenseGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], LicenseGroupByOutputType[P]>
            : GetScalarType<T[P], LicenseGroupByOutputType[P]>
        }
      >
    >


  export type LicenseSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    licenseKey?: boolean
    token?: boolean
    clientId?: boolean
    plan?: boolean
    status?: boolean
    issuedAt?: boolean
    validFrom?: boolean
    validUntil?: boolean
    gracePeriodDays?: boolean
    maxItems?: boolean
    maxStorageGb?: boolean
    maxUsers?: boolean
    features?: boolean
    allowedDomains?: boolean
    revokedAt?: boolean
    revocationReason?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    client?: boolean | ClientDefaultArgs<ExtArgs>
    instances?: boolean | License$instancesArgs<ExtArgs>
    _count?: boolean | LicenseCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["license"]>

  export type LicenseSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    licenseKey?: boolean
    token?: boolean
    clientId?: boolean
    plan?: boolean
    status?: boolean
    issuedAt?: boolean
    validFrom?: boolean
    validUntil?: boolean
    gracePeriodDays?: boolean
    maxItems?: boolean
    maxStorageGb?: boolean
    maxUsers?: boolean
    features?: boolean
    allowedDomains?: boolean
    revokedAt?: boolean
    revocationReason?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    client?: boolean | ClientDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["license"]>

  export type LicenseSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    licenseKey?: boolean
    token?: boolean
    clientId?: boolean
    plan?: boolean
    status?: boolean
    issuedAt?: boolean
    validFrom?: boolean
    validUntil?: boolean
    gracePeriodDays?: boolean
    maxItems?: boolean
    maxStorageGb?: boolean
    maxUsers?: boolean
    features?: boolean
    allowedDomains?: boolean
    revokedAt?: boolean
    revocationReason?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    client?: boolean | ClientDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["license"]>

  export type LicenseSelectScalar = {
    id?: boolean
    licenseKey?: boolean
    token?: boolean
    clientId?: boolean
    plan?: boolean
    status?: boolean
    issuedAt?: boolean
    validFrom?: boolean
    validUntil?: boolean
    gracePeriodDays?: boolean
    maxItems?: boolean
    maxStorageGb?: boolean
    maxUsers?: boolean
    features?: boolean
    allowedDomains?: boolean
    revokedAt?: boolean
    revocationReason?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type LicenseOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "licenseKey" | "token" | "clientId" | "plan" | "status" | "issuedAt" | "validFrom" | "validUntil" | "gracePeriodDays" | "maxItems" | "maxStorageGb" | "maxUsers" | "features" | "allowedDomains" | "revokedAt" | "revocationReason" | "createdAt" | "updatedAt", ExtArgs["result"]["license"]>
  export type LicenseInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    client?: boolean | ClientDefaultArgs<ExtArgs>
    instances?: boolean | License$instancesArgs<ExtArgs>
    _count?: boolean | LicenseCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type LicenseIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    client?: boolean | ClientDefaultArgs<ExtArgs>
  }
  export type LicenseIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    client?: boolean | ClientDefaultArgs<ExtArgs>
  }

  export type $LicensePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "License"
    objects: {
      client: Prisma.$ClientPayload<ExtArgs>
      instances: Prisma.$InstancePayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      licenseKey: string
      token: string
      clientId: string
      plan: $Enums.LicensePlan
      status: $Enums.LicenseStatus
      issuedAt: Date
      validFrom: Date
      validUntil: Date
      gracePeriodDays: number
      maxItems: number
      maxStorageGb: number
      maxUsers: number
      features: string
      allowedDomains: string
      revokedAt: Date | null
      revocationReason: string | null
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["license"]>
    composites: {}
  }

  type LicenseGetPayload<S extends boolean | null | undefined | LicenseDefaultArgs> = $Result.GetResult<Prisma.$LicensePayload, S>

  type LicenseCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<LicenseFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: LicenseCountAggregateInputType | true
    }

  export interface LicenseDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['License'], meta: { name: 'License' } }
    /**
     * Find zero or one License that matches the filter.
     * @param {LicenseFindUniqueArgs} args - Arguments to find a License
     * @example
     * // Get one License
     * const license = await prisma.license.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends LicenseFindUniqueArgs>(args: SelectSubset<T, LicenseFindUniqueArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one License that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {LicenseFindUniqueOrThrowArgs} args - Arguments to find a License
     * @example
     * // Get one License
     * const license = await prisma.license.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends LicenseFindUniqueOrThrowArgs>(args: SelectSubset<T, LicenseFindUniqueOrThrowArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first License that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseFindFirstArgs} args - Arguments to find a License
     * @example
     * // Get one License
     * const license = await prisma.license.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends LicenseFindFirstArgs>(args?: SelectSubset<T, LicenseFindFirstArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first License that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseFindFirstOrThrowArgs} args - Arguments to find a License
     * @example
     * // Get one License
     * const license = await prisma.license.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends LicenseFindFirstOrThrowArgs>(args?: SelectSubset<T, LicenseFindFirstOrThrowArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Licenses that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Licenses
     * const licenses = await prisma.license.findMany()
     * 
     * // Get first 10 Licenses
     * const licenses = await prisma.license.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const licenseWithIdOnly = await prisma.license.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends LicenseFindManyArgs>(args?: SelectSubset<T, LicenseFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a License.
     * @param {LicenseCreateArgs} args - Arguments to create a License.
     * @example
     * // Create one License
     * const License = await prisma.license.create({
     *   data: {
     *     // ... data to create a License
     *   }
     * })
     * 
     */
    create<T extends LicenseCreateArgs>(args: SelectSubset<T, LicenseCreateArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Licenses.
     * @param {LicenseCreateManyArgs} args - Arguments to create many Licenses.
     * @example
     * // Create many Licenses
     * const license = await prisma.license.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends LicenseCreateManyArgs>(args?: SelectSubset<T, LicenseCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Licenses and returns the data saved in the database.
     * @param {LicenseCreateManyAndReturnArgs} args - Arguments to create many Licenses.
     * @example
     * // Create many Licenses
     * const license = await prisma.license.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Licenses and only return the `id`
     * const licenseWithIdOnly = await prisma.license.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends LicenseCreateManyAndReturnArgs>(args?: SelectSubset<T, LicenseCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a License.
     * @param {LicenseDeleteArgs} args - Arguments to delete one License.
     * @example
     * // Delete one License
     * const License = await prisma.license.delete({
     *   where: {
     *     // ... filter to delete one License
     *   }
     * })
     * 
     */
    delete<T extends LicenseDeleteArgs>(args: SelectSubset<T, LicenseDeleteArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one License.
     * @param {LicenseUpdateArgs} args - Arguments to update one License.
     * @example
     * // Update one License
     * const license = await prisma.license.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends LicenseUpdateArgs>(args: SelectSubset<T, LicenseUpdateArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Licenses.
     * @param {LicenseDeleteManyArgs} args - Arguments to filter Licenses to delete.
     * @example
     * // Delete a few Licenses
     * const { count } = await prisma.license.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends LicenseDeleteManyArgs>(args?: SelectSubset<T, LicenseDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Licenses.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Licenses
     * const license = await prisma.license.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends LicenseUpdateManyArgs>(args: SelectSubset<T, LicenseUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Licenses and returns the data updated in the database.
     * @param {LicenseUpdateManyAndReturnArgs} args - Arguments to update many Licenses.
     * @example
     * // Update many Licenses
     * const license = await prisma.license.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Licenses and only return the `id`
     * const licenseWithIdOnly = await prisma.license.updateManyAndReturn({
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
    updateManyAndReturn<T extends LicenseUpdateManyAndReturnArgs>(args: SelectSubset<T, LicenseUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one License.
     * @param {LicenseUpsertArgs} args - Arguments to update or create a License.
     * @example
     * // Update or create a License
     * const license = await prisma.license.upsert({
     *   create: {
     *     // ... data to create a License
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the License we want to update
     *   }
     * })
     */
    upsert<T extends LicenseUpsertArgs>(args: SelectSubset<T, LicenseUpsertArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Licenses.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseCountArgs} args - Arguments to filter Licenses to count.
     * @example
     * // Count the number of Licenses
     * const count = await prisma.license.count({
     *   where: {
     *     // ... the filter for the Licenses we want to count
     *   }
     * })
    **/
    count<T extends LicenseCountArgs>(
      args?: Subset<T, LicenseCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], LicenseCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a License.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends LicenseAggregateArgs>(args: Subset<T, LicenseAggregateArgs>): Prisma.PrismaPromise<GetLicenseAggregateType<T>>

    /**
     * Group by License.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {LicenseGroupByArgs} args - Group by arguments.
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
      T extends LicenseGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: LicenseGroupByArgs['orderBy'] }
        : { orderBy?: LicenseGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, LicenseGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetLicenseGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the License model
   */
  readonly fields: LicenseFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for License.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__LicenseClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    client<T extends ClientDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ClientDefaultArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    instances<T extends License$instancesArgs<ExtArgs> = {}>(args?: Subset<T, License$instancesArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the License model
   */
  interface LicenseFieldRefs {
    readonly id: FieldRef<"License", 'String'>
    readonly licenseKey: FieldRef<"License", 'String'>
    readonly token: FieldRef<"License", 'String'>
    readonly clientId: FieldRef<"License", 'String'>
    readonly plan: FieldRef<"License", 'LicensePlan'>
    readonly status: FieldRef<"License", 'LicenseStatus'>
    readonly issuedAt: FieldRef<"License", 'DateTime'>
    readonly validFrom: FieldRef<"License", 'DateTime'>
    readonly validUntil: FieldRef<"License", 'DateTime'>
    readonly gracePeriodDays: FieldRef<"License", 'Int'>
    readonly maxItems: FieldRef<"License", 'Int'>
    readonly maxStorageGb: FieldRef<"License", 'Int'>
    readonly maxUsers: FieldRef<"License", 'Int'>
    readonly features: FieldRef<"License", 'String'>
    readonly allowedDomains: FieldRef<"License", 'String'>
    readonly revokedAt: FieldRef<"License", 'DateTime'>
    readonly revocationReason: FieldRef<"License", 'String'>
    readonly createdAt: FieldRef<"License", 'DateTime'>
    readonly updatedAt: FieldRef<"License", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * License findUnique
   */
  export type LicenseFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * Filter, which License to fetch.
     */
    where: LicenseWhereUniqueInput
  }

  /**
   * License findUniqueOrThrow
   */
  export type LicenseFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * Filter, which License to fetch.
     */
    where: LicenseWhereUniqueInput
  }

  /**
   * License findFirst
   */
  export type LicenseFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * Filter, which License to fetch.
     */
    where?: LicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Licenses to fetch.
     */
    orderBy?: LicenseOrderByWithRelationInput | LicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Licenses.
     */
    cursor?: LicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Licenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Licenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Licenses.
     */
    distinct?: LicenseScalarFieldEnum | LicenseScalarFieldEnum[]
  }

  /**
   * License findFirstOrThrow
   */
  export type LicenseFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * Filter, which License to fetch.
     */
    where?: LicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Licenses to fetch.
     */
    orderBy?: LicenseOrderByWithRelationInput | LicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Licenses.
     */
    cursor?: LicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Licenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Licenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Licenses.
     */
    distinct?: LicenseScalarFieldEnum | LicenseScalarFieldEnum[]
  }

  /**
   * License findMany
   */
  export type LicenseFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * Filter, which Licenses to fetch.
     */
    where?: LicenseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Licenses to fetch.
     */
    orderBy?: LicenseOrderByWithRelationInput | LicenseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Licenses.
     */
    cursor?: LicenseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Licenses from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Licenses.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Licenses.
     */
    distinct?: LicenseScalarFieldEnum | LicenseScalarFieldEnum[]
  }

  /**
   * License create
   */
  export type LicenseCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * The data needed to create a License.
     */
    data: XOR<LicenseCreateInput, LicenseUncheckedCreateInput>
  }

  /**
   * License createMany
   */
  export type LicenseCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Licenses.
     */
    data: LicenseCreateManyInput | LicenseCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * License createManyAndReturn
   */
  export type LicenseCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * The data used to create many Licenses.
     */
    data: LicenseCreateManyInput | LicenseCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * License update
   */
  export type LicenseUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * The data needed to update a License.
     */
    data: XOR<LicenseUpdateInput, LicenseUncheckedUpdateInput>
    /**
     * Choose, which License to update.
     */
    where: LicenseWhereUniqueInput
  }

  /**
   * License updateMany
   */
  export type LicenseUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Licenses.
     */
    data: XOR<LicenseUpdateManyMutationInput, LicenseUncheckedUpdateManyInput>
    /**
     * Filter which Licenses to update
     */
    where?: LicenseWhereInput
    /**
     * Limit how many Licenses to update.
     */
    limit?: number
  }

  /**
   * License updateManyAndReturn
   */
  export type LicenseUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * The data used to update Licenses.
     */
    data: XOR<LicenseUpdateManyMutationInput, LicenseUncheckedUpdateManyInput>
    /**
     * Filter which Licenses to update
     */
    where?: LicenseWhereInput
    /**
     * Limit how many Licenses to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * License upsert
   */
  export type LicenseUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * The filter to search for the License to update in case it exists.
     */
    where: LicenseWhereUniqueInput
    /**
     * In case the License found by the `where` argument doesn't exist, create a new License with this data.
     */
    create: XOR<LicenseCreateInput, LicenseUncheckedCreateInput>
    /**
     * In case the License was found with the provided `where` argument, update it with this data.
     */
    update: XOR<LicenseUpdateInput, LicenseUncheckedUpdateInput>
  }

  /**
   * License delete
   */
  export type LicenseDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
    /**
     * Filter which License to delete.
     */
    where: LicenseWhereUniqueInput
  }

  /**
   * License deleteMany
   */
  export type LicenseDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Licenses to delete
     */
    where?: LicenseWhereInput
    /**
     * Limit how many Licenses to delete.
     */
    limit?: number
  }

  /**
   * License.instances
   */
  export type License$instancesArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    where?: InstanceWhereInput
    orderBy?: InstanceOrderByWithRelationInput | InstanceOrderByWithRelationInput[]
    cursor?: InstanceWhereUniqueInput
    take?: number
    skip?: number
    distinct?: InstanceScalarFieldEnum | InstanceScalarFieldEnum[]
  }

  /**
   * License without action
   */
  export type LicenseDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the License
     */
    select?: LicenseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the License
     */
    omit?: LicenseOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: LicenseInclude<ExtArgs> | null
  }


  /**
   * Model Instance
   */

  export type AggregateInstance = {
    _count: InstanceCountAggregateOutputType | null
    _min: InstanceMinAggregateOutputType | null
    _max: InstanceMaxAggregateOutputType | null
  }

  export type InstanceMinAggregateOutputType = {
    id: string | null
    clientId: string | null
    licenseId: string | null
    instanceFingerprint: string | null
    hostname: string | null
    ipAddress: string | null
    appVersion: string | null
    lastHeartbeatAt: Date | null
    status: $Enums.InstanceStatus | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type InstanceMaxAggregateOutputType = {
    id: string | null
    clientId: string | null
    licenseId: string | null
    instanceFingerprint: string | null
    hostname: string | null
    ipAddress: string | null
    appVersion: string | null
    lastHeartbeatAt: Date | null
    status: $Enums.InstanceStatus | null
    createdAt: Date | null
    updatedAt: Date | null
  }

  export type InstanceCountAggregateOutputType = {
    id: number
    clientId: number
    licenseId: number
    instanceFingerprint: number
    hostname: number
    ipAddress: number
    appVersion: number
    lastHeartbeatAt: number
    status: number
    createdAt: number
    updatedAt: number
    _all: number
  }


  export type InstanceMinAggregateInputType = {
    id?: true
    clientId?: true
    licenseId?: true
    instanceFingerprint?: true
    hostname?: true
    ipAddress?: true
    appVersion?: true
    lastHeartbeatAt?: true
    status?: true
    createdAt?: true
    updatedAt?: true
  }

  export type InstanceMaxAggregateInputType = {
    id?: true
    clientId?: true
    licenseId?: true
    instanceFingerprint?: true
    hostname?: true
    ipAddress?: true
    appVersion?: true
    lastHeartbeatAt?: true
    status?: true
    createdAt?: true
    updatedAt?: true
  }

  export type InstanceCountAggregateInputType = {
    id?: true
    clientId?: true
    licenseId?: true
    instanceFingerprint?: true
    hostname?: true
    ipAddress?: true
    appVersion?: true
    lastHeartbeatAt?: true
    status?: true
    createdAt?: true
    updatedAt?: true
    _all?: true
  }

  export type InstanceAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Instance to aggregate.
     */
    where?: InstanceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Instances to fetch.
     */
    orderBy?: InstanceOrderByWithRelationInput | InstanceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: InstanceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Instances from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Instances.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Instances
    **/
    _count?: true | InstanceCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: InstanceMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: InstanceMaxAggregateInputType
  }

  export type GetInstanceAggregateType<T extends InstanceAggregateArgs> = {
        [P in keyof T & keyof AggregateInstance]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateInstance[P]>
      : GetScalarType<T[P], AggregateInstance[P]>
  }




  export type InstanceGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: InstanceWhereInput
    orderBy?: InstanceOrderByWithAggregationInput | InstanceOrderByWithAggregationInput[]
    by: InstanceScalarFieldEnum[] | InstanceScalarFieldEnum
    having?: InstanceScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: InstanceCountAggregateInputType | true
    _min?: InstanceMinAggregateInputType
    _max?: InstanceMaxAggregateInputType
  }

  export type InstanceGroupByOutputType = {
    id: string
    clientId: string
    licenseId: string
    instanceFingerprint: string | null
    hostname: string | null
    ipAddress: string | null
    appVersion: string
    lastHeartbeatAt: Date | null
    status: $Enums.InstanceStatus
    createdAt: Date
    updatedAt: Date
    _count: InstanceCountAggregateOutputType | null
    _min: InstanceMinAggregateOutputType | null
    _max: InstanceMaxAggregateOutputType | null
  }

  type GetInstanceGroupByPayload<T extends InstanceGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<InstanceGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof InstanceGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], InstanceGroupByOutputType[P]>
            : GetScalarType<T[P], InstanceGroupByOutputType[P]>
        }
      >
    >


  export type InstanceSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    licenseId?: boolean
    instanceFingerprint?: boolean
    hostname?: boolean
    ipAddress?: boolean
    appVersion?: boolean
    lastHeartbeatAt?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    client?: boolean | ClientDefaultArgs<ExtArgs>
    license?: boolean | LicenseDefaultArgs<ExtArgs>
    telemetrySnapshots?: boolean | Instance$telemetrySnapshotsArgs<ExtArgs>
    _count?: boolean | InstanceCountOutputTypeDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["instance"]>

  export type InstanceSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    licenseId?: boolean
    instanceFingerprint?: boolean
    hostname?: boolean
    ipAddress?: boolean
    appVersion?: boolean
    lastHeartbeatAt?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    client?: boolean | ClientDefaultArgs<ExtArgs>
    license?: boolean | LicenseDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["instance"]>

  export type InstanceSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    clientId?: boolean
    licenseId?: boolean
    instanceFingerprint?: boolean
    hostname?: boolean
    ipAddress?: boolean
    appVersion?: boolean
    lastHeartbeatAt?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
    client?: boolean | ClientDefaultArgs<ExtArgs>
    license?: boolean | LicenseDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["instance"]>

  export type InstanceSelectScalar = {
    id?: boolean
    clientId?: boolean
    licenseId?: boolean
    instanceFingerprint?: boolean
    hostname?: boolean
    ipAddress?: boolean
    appVersion?: boolean
    lastHeartbeatAt?: boolean
    status?: boolean
    createdAt?: boolean
    updatedAt?: boolean
  }

  export type InstanceOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "clientId" | "licenseId" | "instanceFingerprint" | "hostname" | "ipAddress" | "appVersion" | "lastHeartbeatAt" | "status" | "createdAt" | "updatedAt", ExtArgs["result"]["instance"]>
  export type InstanceInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    client?: boolean | ClientDefaultArgs<ExtArgs>
    license?: boolean | LicenseDefaultArgs<ExtArgs>
    telemetrySnapshots?: boolean | Instance$telemetrySnapshotsArgs<ExtArgs>
    _count?: boolean | InstanceCountOutputTypeDefaultArgs<ExtArgs>
  }
  export type InstanceIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    client?: boolean | ClientDefaultArgs<ExtArgs>
    license?: boolean | LicenseDefaultArgs<ExtArgs>
  }
  export type InstanceIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    client?: boolean | ClientDefaultArgs<ExtArgs>
    license?: boolean | LicenseDefaultArgs<ExtArgs>
  }

  export type $InstancePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Instance"
    objects: {
      client: Prisma.$ClientPayload<ExtArgs>
      license: Prisma.$LicensePayload<ExtArgs>
      telemetrySnapshots: Prisma.$TelemetrySnapshotPayload<ExtArgs>[]
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      clientId: string
      licenseId: string
      instanceFingerprint: string | null
      hostname: string | null
      ipAddress: string | null
      appVersion: string
      lastHeartbeatAt: Date | null
      status: $Enums.InstanceStatus
      createdAt: Date
      updatedAt: Date
    }, ExtArgs["result"]["instance"]>
    composites: {}
  }

  type InstanceGetPayload<S extends boolean | null | undefined | InstanceDefaultArgs> = $Result.GetResult<Prisma.$InstancePayload, S>

  type InstanceCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<InstanceFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: InstanceCountAggregateInputType | true
    }

  export interface InstanceDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Instance'], meta: { name: 'Instance' } }
    /**
     * Find zero or one Instance that matches the filter.
     * @param {InstanceFindUniqueArgs} args - Arguments to find a Instance
     * @example
     * // Get one Instance
     * const instance = await prisma.instance.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends InstanceFindUniqueArgs>(args: SelectSubset<T, InstanceFindUniqueArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Instance that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {InstanceFindUniqueOrThrowArgs} args - Arguments to find a Instance
     * @example
     * // Get one Instance
     * const instance = await prisma.instance.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends InstanceFindUniqueOrThrowArgs>(args: SelectSubset<T, InstanceFindUniqueOrThrowArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Instance that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceFindFirstArgs} args - Arguments to find a Instance
     * @example
     * // Get one Instance
     * const instance = await prisma.instance.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends InstanceFindFirstArgs>(args?: SelectSubset<T, InstanceFindFirstArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Instance that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceFindFirstOrThrowArgs} args - Arguments to find a Instance
     * @example
     * // Get one Instance
     * const instance = await prisma.instance.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends InstanceFindFirstOrThrowArgs>(args?: SelectSubset<T, InstanceFindFirstOrThrowArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Instances that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Instances
     * const instances = await prisma.instance.findMany()
     * 
     * // Get first 10 Instances
     * const instances = await prisma.instance.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const instanceWithIdOnly = await prisma.instance.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends InstanceFindManyArgs>(args?: SelectSubset<T, InstanceFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Instance.
     * @param {InstanceCreateArgs} args - Arguments to create a Instance.
     * @example
     * // Create one Instance
     * const Instance = await prisma.instance.create({
     *   data: {
     *     // ... data to create a Instance
     *   }
     * })
     * 
     */
    create<T extends InstanceCreateArgs>(args: SelectSubset<T, InstanceCreateArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Instances.
     * @param {InstanceCreateManyArgs} args - Arguments to create many Instances.
     * @example
     * // Create many Instances
     * const instance = await prisma.instance.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends InstanceCreateManyArgs>(args?: SelectSubset<T, InstanceCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Instances and returns the data saved in the database.
     * @param {InstanceCreateManyAndReturnArgs} args - Arguments to create many Instances.
     * @example
     * // Create many Instances
     * const instance = await prisma.instance.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Instances and only return the `id`
     * const instanceWithIdOnly = await prisma.instance.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends InstanceCreateManyAndReturnArgs>(args?: SelectSubset<T, InstanceCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Instance.
     * @param {InstanceDeleteArgs} args - Arguments to delete one Instance.
     * @example
     * // Delete one Instance
     * const Instance = await prisma.instance.delete({
     *   where: {
     *     // ... filter to delete one Instance
     *   }
     * })
     * 
     */
    delete<T extends InstanceDeleteArgs>(args: SelectSubset<T, InstanceDeleteArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Instance.
     * @param {InstanceUpdateArgs} args - Arguments to update one Instance.
     * @example
     * // Update one Instance
     * const instance = await prisma.instance.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends InstanceUpdateArgs>(args: SelectSubset<T, InstanceUpdateArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Instances.
     * @param {InstanceDeleteManyArgs} args - Arguments to filter Instances to delete.
     * @example
     * // Delete a few Instances
     * const { count } = await prisma.instance.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends InstanceDeleteManyArgs>(args?: SelectSubset<T, InstanceDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Instances.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Instances
     * const instance = await prisma.instance.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends InstanceUpdateManyArgs>(args: SelectSubset<T, InstanceUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Instances and returns the data updated in the database.
     * @param {InstanceUpdateManyAndReturnArgs} args - Arguments to update many Instances.
     * @example
     * // Update many Instances
     * const instance = await prisma.instance.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Instances and only return the `id`
     * const instanceWithIdOnly = await prisma.instance.updateManyAndReturn({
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
    updateManyAndReturn<T extends InstanceUpdateManyAndReturnArgs>(args: SelectSubset<T, InstanceUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Instance.
     * @param {InstanceUpsertArgs} args - Arguments to update or create a Instance.
     * @example
     * // Update or create a Instance
     * const instance = await prisma.instance.upsert({
     *   create: {
     *     // ... data to create a Instance
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Instance we want to update
     *   }
     * })
     */
    upsert<T extends InstanceUpsertArgs>(args: SelectSubset<T, InstanceUpsertArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Instances.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceCountArgs} args - Arguments to filter Instances to count.
     * @example
     * // Count the number of Instances
     * const count = await prisma.instance.count({
     *   where: {
     *     // ... the filter for the Instances we want to count
     *   }
     * })
    **/
    count<T extends InstanceCountArgs>(
      args?: Subset<T, InstanceCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], InstanceCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Instance.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends InstanceAggregateArgs>(args: Subset<T, InstanceAggregateArgs>): Prisma.PrismaPromise<GetInstanceAggregateType<T>>

    /**
     * Group by Instance.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {InstanceGroupByArgs} args - Group by arguments.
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
      T extends InstanceGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: InstanceGroupByArgs['orderBy'] }
        : { orderBy?: InstanceGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, InstanceGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetInstanceGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Instance model
   */
  readonly fields: InstanceFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Instance.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__InstanceClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    client<T extends ClientDefaultArgs<ExtArgs> = {}>(args?: Subset<T, ClientDefaultArgs<ExtArgs>>): Prisma__ClientClient<$Result.GetResult<Prisma.$ClientPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    license<T extends LicenseDefaultArgs<ExtArgs> = {}>(args?: Subset<T, LicenseDefaultArgs<ExtArgs>>): Prisma__LicenseClient<$Result.GetResult<Prisma.$LicensePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
    telemetrySnapshots<T extends Instance$telemetrySnapshotsArgs<ExtArgs> = {}>(args?: Subset<T, Instance$telemetrySnapshotsArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "findMany", GlobalOmitOptions> | Null>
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
   * Fields of the Instance model
   */
  interface InstanceFieldRefs {
    readonly id: FieldRef<"Instance", 'String'>
    readonly clientId: FieldRef<"Instance", 'String'>
    readonly licenseId: FieldRef<"Instance", 'String'>
    readonly instanceFingerprint: FieldRef<"Instance", 'String'>
    readonly hostname: FieldRef<"Instance", 'String'>
    readonly ipAddress: FieldRef<"Instance", 'String'>
    readonly appVersion: FieldRef<"Instance", 'String'>
    readonly lastHeartbeatAt: FieldRef<"Instance", 'DateTime'>
    readonly status: FieldRef<"Instance", 'InstanceStatus'>
    readonly createdAt: FieldRef<"Instance", 'DateTime'>
    readonly updatedAt: FieldRef<"Instance", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Instance findUnique
   */
  export type InstanceFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * Filter, which Instance to fetch.
     */
    where: InstanceWhereUniqueInput
  }

  /**
   * Instance findUniqueOrThrow
   */
  export type InstanceFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * Filter, which Instance to fetch.
     */
    where: InstanceWhereUniqueInput
  }

  /**
   * Instance findFirst
   */
  export type InstanceFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * Filter, which Instance to fetch.
     */
    where?: InstanceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Instances to fetch.
     */
    orderBy?: InstanceOrderByWithRelationInput | InstanceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Instances.
     */
    cursor?: InstanceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Instances from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Instances.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Instances.
     */
    distinct?: InstanceScalarFieldEnum | InstanceScalarFieldEnum[]
  }

  /**
   * Instance findFirstOrThrow
   */
  export type InstanceFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * Filter, which Instance to fetch.
     */
    where?: InstanceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Instances to fetch.
     */
    orderBy?: InstanceOrderByWithRelationInput | InstanceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Instances.
     */
    cursor?: InstanceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Instances from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Instances.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Instances.
     */
    distinct?: InstanceScalarFieldEnum | InstanceScalarFieldEnum[]
  }

  /**
   * Instance findMany
   */
  export type InstanceFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * Filter, which Instances to fetch.
     */
    where?: InstanceWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Instances to fetch.
     */
    orderBy?: InstanceOrderByWithRelationInput | InstanceOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Instances.
     */
    cursor?: InstanceWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Instances from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Instances.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Instances.
     */
    distinct?: InstanceScalarFieldEnum | InstanceScalarFieldEnum[]
  }

  /**
   * Instance create
   */
  export type InstanceCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * The data needed to create a Instance.
     */
    data: XOR<InstanceCreateInput, InstanceUncheckedCreateInput>
  }

  /**
   * Instance createMany
   */
  export type InstanceCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Instances.
     */
    data: InstanceCreateManyInput | InstanceCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Instance createManyAndReturn
   */
  export type InstanceCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * The data used to create many Instances.
     */
    data: InstanceCreateManyInput | InstanceCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * Instance update
   */
  export type InstanceUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * The data needed to update a Instance.
     */
    data: XOR<InstanceUpdateInput, InstanceUncheckedUpdateInput>
    /**
     * Choose, which Instance to update.
     */
    where: InstanceWhereUniqueInput
  }

  /**
   * Instance updateMany
   */
  export type InstanceUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Instances.
     */
    data: XOR<InstanceUpdateManyMutationInput, InstanceUncheckedUpdateManyInput>
    /**
     * Filter which Instances to update
     */
    where?: InstanceWhereInput
    /**
     * Limit how many Instances to update.
     */
    limit?: number
  }

  /**
   * Instance updateManyAndReturn
   */
  export type InstanceUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * The data used to update Instances.
     */
    data: XOR<InstanceUpdateManyMutationInput, InstanceUncheckedUpdateManyInput>
    /**
     * Filter which Instances to update
     */
    where?: InstanceWhereInput
    /**
     * Limit how many Instances to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * Instance upsert
   */
  export type InstanceUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * The filter to search for the Instance to update in case it exists.
     */
    where: InstanceWhereUniqueInput
    /**
     * In case the Instance found by the `where` argument doesn't exist, create a new Instance with this data.
     */
    create: XOR<InstanceCreateInput, InstanceUncheckedCreateInput>
    /**
     * In case the Instance was found with the provided `where` argument, update it with this data.
     */
    update: XOR<InstanceUpdateInput, InstanceUncheckedUpdateInput>
  }

  /**
   * Instance delete
   */
  export type InstanceDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
    /**
     * Filter which Instance to delete.
     */
    where: InstanceWhereUniqueInput
  }

  /**
   * Instance deleteMany
   */
  export type InstanceDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Instances to delete
     */
    where?: InstanceWhereInput
    /**
     * Limit how many Instances to delete.
     */
    limit?: number
  }

  /**
   * Instance.telemetrySnapshots
   */
  export type Instance$telemetrySnapshotsArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    where?: TelemetrySnapshotWhereInput
    orderBy?: TelemetrySnapshotOrderByWithRelationInput | TelemetrySnapshotOrderByWithRelationInput[]
    cursor?: TelemetrySnapshotWhereUniqueInput
    take?: number
    skip?: number
    distinct?: TelemetrySnapshotScalarFieldEnum | TelemetrySnapshotScalarFieldEnum[]
  }

  /**
   * Instance without action
   */
  export type InstanceDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Instance
     */
    select?: InstanceSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Instance
     */
    omit?: InstanceOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: InstanceInclude<ExtArgs> | null
  }


  /**
   * Model TelemetrySnapshot
   */

  export type AggregateTelemetrySnapshot = {
    _count: TelemetrySnapshotCountAggregateOutputType | null
    _avg: TelemetrySnapshotAvgAggregateOutputType | null
    _sum: TelemetrySnapshotSumAggregateOutputType | null
    _min: TelemetrySnapshotMinAggregateOutputType | null
    _max: TelemetrySnapshotMaxAggregateOutputType | null
  }

  export type TelemetrySnapshotAvgAggregateOutputType = {
    itemCount: number | null
    groupCount: number | null
    collectionCount: number | null
    storageBytes: number | null
    userCount: number | null
    ocrJobsPending: number | null
    systemUptimeSeconds: number | null
  }

  export type TelemetrySnapshotSumAggregateOutputType = {
    itemCount: number | null
    groupCount: number | null
    collectionCount: number | null
    storageBytes: bigint | null
    userCount: number | null
    ocrJobsPending: number | null
    systemUptimeSeconds: number | null
  }

  export type TelemetrySnapshotMinAggregateOutputType = {
    id: string | null
    instanceId: string | null
    appVersion: string | null
    itemCount: number | null
    groupCount: number | null
    collectionCount: number | null
    storageBytes: bigint | null
    userCount: number | null
    dbHealthy: boolean | null
    storageHealthy: boolean | null
    ocrJobsPending: number | null
    systemUptimeSeconds: number | null
    rawPayload: string | null
    createdAt: Date | null
  }

  export type TelemetrySnapshotMaxAggregateOutputType = {
    id: string | null
    instanceId: string | null
    appVersion: string | null
    itemCount: number | null
    groupCount: number | null
    collectionCount: number | null
    storageBytes: bigint | null
    userCount: number | null
    dbHealthy: boolean | null
    storageHealthy: boolean | null
    ocrJobsPending: number | null
    systemUptimeSeconds: number | null
    rawPayload: string | null
    createdAt: Date | null
  }

  export type TelemetrySnapshotCountAggregateOutputType = {
    id: number
    instanceId: number
    appVersion: number
    itemCount: number
    groupCount: number
    collectionCount: number
    storageBytes: number
    userCount: number
    dbHealthy: number
    storageHealthy: number
    ocrJobsPending: number
    systemUptimeSeconds: number
    rawPayload: number
    createdAt: number
    _all: number
  }


  export type TelemetrySnapshotAvgAggregateInputType = {
    itemCount?: true
    groupCount?: true
    collectionCount?: true
    storageBytes?: true
    userCount?: true
    ocrJobsPending?: true
    systemUptimeSeconds?: true
  }

  export type TelemetrySnapshotSumAggregateInputType = {
    itemCount?: true
    groupCount?: true
    collectionCount?: true
    storageBytes?: true
    userCount?: true
    ocrJobsPending?: true
    systemUptimeSeconds?: true
  }

  export type TelemetrySnapshotMinAggregateInputType = {
    id?: true
    instanceId?: true
    appVersion?: true
    itemCount?: true
    groupCount?: true
    collectionCount?: true
    storageBytes?: true
    userCount?: true
    dbHealthy?: true
    storageHealthy?: true
    ocrJobsPending?: true
    systemUptimeSeconds?: true
    rawPayload?: true
    createdAt?: true
  }

  export type TelemetrySnapshotMaxAggregateInputType = {
    id?: true
    instanceId?: true
    appVersion?: true
    itemCount?: true
    groupCount?: true
    collectionCount?: true
    storageBytes?: true
    userCount?: true
    dbHealthy?: true
    storageHealthy?: true
    ocrJobsPending?: true
    systemUptimeSeconds?: true
    rawPayload?: true
    createdAt?: true
  }

  export type TelemetrySnapshotCountAggregateInputType = {
    id?: true
    instanceId?: true
    appVersion?: true
    itemCount?: true
    groupCount?: true
    collectionCount?: true
    storageBytes?: true
    userCount?: true
    dbHealthy?: true
    storageHealthy?: true
    ocrJobsPending?: true
    systemUptimeSeconds?: true
    rawPayload?: true
    createdAt?: true
    _all?: true
  }

  export type TelemetrySnapshotAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which TelemetrySnapshot to aggregate.
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TelemetrySnapshots to fetch.
     */
    orderBy?: TelemetrySnapshotOrderByWithRelationInput | TelemetrySnapshotOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: TelemetrySnapshotWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TelemetrySnapshots from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TelemetrySnapshots.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned TelemetrySnapshots
    **/
    _count?: true | TelemetrySnapshotCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to average
    **/
    _avg?: TelemetrySnapshotAvgAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to sum
    **/
    _sum?: TelemetrySnapshotSumAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: TelemetrySnapshotMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: TelemetrySnapshotMaxAggregateInputType
  }

  export type GetTelemetrySnapshotAggregateType<T extends TelemetrySnapshotAggregateArgs> = {
        [P in keyof T & keyof AggregateTelemetrySnapshot]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateTelemetrySnapshot[P]>
      : GetScalarType<T[P], AggregateTelemetrySnapshot[P]>
  }




  export type TelemetrySnapshotGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: TelemetrySnapshotWhereInput
    orderBy?: TelemetrySnapshotOrderByWithAggregationInput | TelemetrySnapshotOrderByWithAggregationInput[]
    by: TelemetrySnapshotScalarFieldEnum[] | TelemetrySnapshotScalarFieldEnum
    having?: TelemetrySnapshotScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: TelemetrySnapshotCountAggregateInputType | true
    _avg?: TelemetrySnapshotAvgAggregateInputType
    _sum?: TelemetrySnapshotSumAggregateInputType
    _min?: TelemetrySnapshotMinAggregateInputType
    _max?: TelemetrySnapshotMaxAggregateInputType
  }

  export type TelemetrySnapshotGroupByOutputType = {
    id: string
    instanceId: string
    appVersion: string
    itemCount: number
    groupCount: number
    collectionCount: number
    storageBytes: bigint
    userCount: number
    dbHealthy: boolean
    storageHealthy: boolean
    ocrJobsPending: number
    systemUptimeSeconds: number
    rawPayload: string | null
    createdAt: Date
    _count: TelemetrySnapshotCountAggregateOutputType | null
    _avg: TelemetrySnapshotAvgAggregateOutputType | null
    _sum: TelemetrySnapshotSumAggregateOutputType | null
    _min: TelemetrySnapshotMinAggregateOutputType | null
    _max: TelemetrySnapshotMaxAggregateOutputType | null
  }

  type GetTelemetrySnapshotGroupByPayload<T extends TelemetrySnapshotGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<TelemetrySnapshotGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof TelemetrySnapshotGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], TelemetrySnapshotGroupByOutputType[P]>
            : GetScalarType<T[P], TelemetrySnapshotGroupByOutputType[P]>
        }
      >
    >


  export type TelemetrySnapshotSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    instanceId?: boolean
    appVersion?: boolean
    itemCount?: boolean
    groupCount?: boolean
    collectionCount?: boolean
    storageBytes?: boolean
    userCount?: boolean
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: boolean
    systemUptimeSeconds?: boolean
    rawPayload?: boolean
    createdAt?: boolean
    instance?: boolean | InstanceDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["telemetrySnapshot"]>

  export type TelemetrySnapshotSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    instanceId?: boolean
    appVersion?: boolean
    itemCount?: boolean
    groupCount?: boolean
    collectionCount?: boolean
    storageBytes?: boolean
    userCount?: boolean
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: boolean
    systemUptimeSeconds?: boolean
    rawPayload?: boolean
    createdAt?: boolean
    instance?: boolean | InstanceDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["telemetrySnapshot"]>

  export type TelemetrySnapshotSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    instanceId?: boolean
    appVersion?: boolean
    itemCount?: boolean
    groupCount?: boolean
    collectionCount?: boolean
    storageBytes?: boolean
    userCount?: boolean
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: boolean
    systemUptimeSeconds?: boolean
    rawPayload?: boolean
    createdAt?: boolean
    instance?: boolean | InstanceDefaultArgs<ExtArgs>
  }, ExtArgs["result"]["telemetrySnapshot"]>

  export type TelemetrySnapshotSelectScalar = {
    id?: boolean
    instanceId?: boolean
    appVersion?: boolean
    itemCount?: boolean
    groupCount?: boolean
    collectionCount?: boolean
    storageBytes?: boolean
    userCount?: boolean
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: boolean
    systemUptimeSeconds?: boolean
    rawPayload?: boolean
    createdAt?: boolean
  }

  export type TelemetrySnapshotOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "instanceId" | "appVersion" | "itemCount" | "groupCount" | "collectionCount" | "storageBytes" | "userCount" | "dbHealthy" | "storageHealthy" | "ocrJobsPending" | "systemUptimeSeconds" | "rawPayload" | "createdAt", ExtArgs["result"]["telemetrySnapshot"]>
  export type TelemetrySnapshotInclude<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    instance?: boolean | InstanceDefaultArgs<ExtArgs>
  }
  export type TelemetrySnapshotIncludeCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    instance?: boolean | InstanceDefaultArgs<ExtArgs>
  }
  export type TelemetrySnapshotIncludeUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    instance?: boolean | InstanceDefaultArgs<ExtArgs>
  }

  export type $TelemetrySnapshotPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "TelemetrySnapshot"
    objects: {
      instance: Prisma.$InstancePayload<ExtArgs>
    }
    scalars: $Extensions.GetPayloadResult<{
      id: string
      instanceId: string
      appVersion: string
      itemCount: number
      groupCount: number
      collectionCount: number
      storageBytes: bigint
      userCount: number
      dbHealthy: boolean
      storageHealthy: boolean
      ocrJobsPending: number
      systemUptimeSeconds: number
      rawPayload: string | null
      createdAt: Date
    }, ExtArgs["result"]["telemetrySnapshot"]>
    composites: {}
  }

  type TelemetrySnapshotGetPayload<S extends boolean | null | undefined | TelemetrySnapshotDefaultArgs> = $Result.GetResult<Prisma.$TelemetrySnapshotPayload, S>

  type TelemetrySnapshotCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<TelemetrySnapshotFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: TelemetrySnapshotCountAggregateInputType | true
    }

  export interface TelemetrySnapshotDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['TelemetrySnapshot'], meta: { name: 'TelemetrySnapshot' } }
    /**
     * Find zero or one TelemetrySnapshot that matches the filter.
     * @param {TelemetrySnapshotFindUniqueArgs} args - Arguments to find a TelemetrySnapshot
     * @example
     * // Get one TelemetrySnapshot
     * const telemetrySnapshot = await prisma.telemetrySnapshot.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends TelemetrySnapshotFindUniqueArgs>(args: SelectSubset<T, TelemetrySnapshotFindUniqueArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one TelemetrySnapshot that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {TelemetrySnapshotFindUniqueOrThrowArgs} args - Arguments to find a TelemetrySnapshot
     * @example
     * // Get one TelemetrySnapshot
     * const telemetrySnapshot = await prisma.telemetrySnapshot.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends TelemetrySnapshotFindUniqueOrThrowArgs>(args: SelectSubset<T, TelemetrySnapshotFindUniqueOrThrowArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first TelemetrySnapshot that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotFindFirstArgs} args - Arguments to find a TelemetrySnapshot
     * @example
     * // Get one TelemetrySnapshot
     * const telemetrySnapshot = await prisma.telemetrySnapshot.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends TelemetrySnapshotFindFirstArgs>(args?: SelectSubset<T, TelemetrySnapshotFindFirstArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first TelemetrySnapshot that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotFindFirstOrThrowArgs} args - Arguments to find a TelemetrySnapshot
     * @example
     * // Get one TelemetrySnapshot
     * const telemetrySnapshot = await prisma.telemetrySnapshot.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends TelemetrySnapshotFindFirstOrThrowArgs>(args?: SelectSubset<T, TelemetrySnapshotFindFirstOrThrowArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more TelemetrySnapshots that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all TelemetrySnapshots
     * const telemetrySnapshots = await prisma.telemetrySnapshot.findMany()
     * 
     * // Get first 10 TelemetrySnapshots
     * const telemetrySnapshots = await prisma.telemetrySnapshot.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const telemetrySnapshotWithIdOnly = await prisma.telemetrySnapshot.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends TelemetrySnapshotFindManyArgs>(args?: SelectSubset<T, TelemetrySnapshotFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a TelemetrySnapshot.
     * @param {TelemetrySnapshotCreateArgs} args - Arguments to create a TelemetrySnapshot.
     * @example
     * // Create one TelemetrySnapshot
     * const TelemetrySnapshot = await prisma.telemetrySnapshot.create({
     *   data: {
     *     // ... data to create a TelemetrySnapshot
     *   }
     * })
     * 
     */
    create<T extends TelemetrySnapshotCreateArgs>(args: SelectSubset<T, TelemetrySnapshotCreateArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many TelemetrySnapshots.
     * @param {TelemetrySnapshotCreateManyArgs} args - Arguments to create many TelemetrySnapshots.
     * @example
     * // Create many TelemetrySnapshots
     * const telemetrySnapshot = await prisma.telemetrySnapshot.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends TelemetrySnapshotCreateManyArgs>(args?: SelectSubset<T, TelemetrySnapshotCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many TelemetrySnapshots and returns the data saved in the database.
     * @param {TelemetrySnapshotCreateManyAndReturnArgs} args - Arguments to create many TelemetrySnapshots.
     * @example
     * // Create many TelemetrySnapshots
     * const telemetrySnapshot = await prisma.telemetrySnapshot.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many TelemetrySnapshots and only return the `id`
     * const telemetrySnapshotWithIdOnly = await prisma.telemetrySnapshot.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends TelemetrySnapshotCreateManyAndReturnArgs>(args?: SelectSubset<T, TelemetrySnapshotCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a TelemetrySnapshot.
     * @param {TelemetrySnapshotDeleteArgs} args - Arguments to delete one TelemetrySnapshot.
     * @example
     * // Delete one TelemetrySnapshot
     * const TelemetrySnapshot = await prisma.telemetrySnapshot.delete({
     *   where: {
     *     // ... filter to delete one TelemetrySnapshot
     *   }
     * })
     * 
     */
    delete<T extends TelemetrySnapshotDeleteArgs>(args: SelectSubset<T, TelemetrySnapshotDeleteArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one TelemetrySnapshot.
     * @param {TelemetrySnapshotUpdateArgs} args - Arguments to update one TelemetrySnapshot.
     * @example
     * // Update one TelemetrySnapshot
     * const telemetrySnapshot = await prisma.telemetrySnapshot.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends TelemetrySnapshotUpdateArgs>(args: SelectSubset<T, TelemetrySnapshotUpdateArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more TelemetrySnapshots.
     * @param {TelemetrySnapshotDeleteManyArgs} args - Arguments to filter TelemetrySnapshots to delete.
     * @example
     * // Delete a few TelemetrySnapshots
     * const { count } = await prisma.telemetrySnapshot.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends TelemetrySnapshotDeleteManyArgs>(args?: SelectSubset<T, TelemetrySnapshotDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more TelemetrySnapshots.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many TelemetrySnapshots
     * const telemetrySnapshot = await prisma.telemetrySnapshot.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends TelemetrySnapshotUpdateManyArgs>(args: SelectSubset<T, TelemetrySnapshotUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more TelemetrySnapshots and returns the data updated in the database.
     * @param {TelemetrySnapshotUpdateManyAndReturnArgs} args - Arguments to update many TelemetrySnapshots.
     * @example
     * // Update many TelemetrySnapshots
     * const telemetrySnapshot = await prisma.telemetrySnapshot.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more TelemetrySnapshots and only return the `id`
     * const telemetrySnapshotWithIdOnly = await prisma.telemetrySnapshot.updateManyAndReturn({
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
    updateManyAndReturn<T extends TelemetrySnapshotUpdateManyAndReturnArgs>(args: SelectSubset<T, TelemetrySnapshotUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one TelemetrySnapshot.
     * @param {TelemetrySnapshotUpsertArgs} args - Arguments to update or create a TelemetrySnapshot.
     * @example
     * // Update or create a TelemetrySnapshot
     * const telemetrySnapshot = await prisma.telemetrySnapshot.upsert({
     *   create: {
     *     // ... data to create a TelemetrySnapshot
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the TelemetrySnapshot we want to update
     *   }
     * })
     */
    upsert<T extends TelemetrySnapshotUpsertArgs>(args: SelectSubset<T, TelemetrySnapshotUpsertArgs<ExtArgs>>): Prisma__TelemetrySnapshotClient<$Result.GetResult<Prisma.$TelemetrySnapshotPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of TelemetrySnapshots.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotCountArgs} args - Arguments to filter TelemetrySnapshots to count.
     * @example
     * // Count the number of TelemetrySnapshots
     * const count = await prisma.telemetrySnapshot.count({
     *   where: {
     *     // ... the filter for the TelemetrySnapshots we want to count
     *   }
     * })
    **/
    count<T extends TelemetrySnapshotCountArgs>(
      args?: Subset<T, TelemetrySnapshotCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], TelemetrySnapshotCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a TelemetrySnapshot.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends TelemetrySnapshotAggregateArgs>(args: Subset<T, TelemetrySnapshotAggregateArgs>): Prisma.PrismaPromise<GetTelemetrySnapshotAggregateType<T>>

    /**
     * Group by TelemetrySnapshot.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {TelemetrySnapshotGroupByArgs} args - Group by arguments.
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
      T extends TelemetrySnapshotGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: TelemetrySnapshotGroupByArgs['orderBy'] }
        : { orderBy?: TelemetrySnapshotGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, TelemetrySnapshotGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetTelemetrySnapshotGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the TelemetrySnapshot model
   */
  readonly fields: TelemetrySnapshotFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for TelemetrySnapshot.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__TelemetrySnapshotClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
    readonly [Symbol.toStringTag]: "PrismaPromise"
    instance<T extends InstanceDefaultArgs<ExtArgs> = {}>(args?: Subset<T, InstanceDefaultArgs<ExtArgs>>): Prisma__InstanceClient<$Result.GetResult<Prisma.$InstancePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions> | Null, Null, ExtArgs, GlobalOmitOptions>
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
   * Fields of the TelemetrySnapshot model
   */
  interface TelemetrySnapshotFieldRefs {
    readonly id: FieldRef<"TelemetrySnapshot", 'String'>
    readonly instanceId: FieldRef<"TelemetrySnapshot", 'String'>
    readonly appVersion: FieldRef<"TelemetrySnapshot", 'String'>
    readonly itemCount: FieldRef<"TelemetrySnapshot", 'Int'>
    readonly groupCount: FieldRef<"TelemetrySnapshot", 'Int'>
    readonly collectionCount: FieldRef<"TelemetrySnapshot", 'Int'>
    readonly storageBytes: FieldRef<"TelemetrySnapshot", 'BigInt'>
    readonly userCount: FieldRef<"TelemetrySnapshot", 'Int'>
    readonly dbHealthy: FieldRef<"TelemetrySnapshot", 'Boolean'>
    readonly storageHealthy: FieldRef<"TelemetrySnapshot", 'Boolean'>
    readonly ocrJobsPending: FieldRef<"TelemetrySnapshot", 'Int'>
    readonly systemUptimeSeconds: FieldRef<"TelemetrySnapshot", 'Int'>
    readonly rawPayload: FieldRef<"TelemetrySnapshot", 'String'>
    readonly createdAt: FieldRef<"TelemetrySnapshot", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * TelemetrySnapshot findUnique
   */
  export type TelemetrySnapshotFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * Filter, which TelemetrySnapshot to fetch.
     */
    where: TelemetrySnapshotWhereUniqueInput
  }

  /**
   * TelemetrySnapshot findUniqueOrThrow
   */
  export type TelemetrySnapshotFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * Filter, which TelemetrySnapshot to fetch.
     */
    where: TelemetrySnapshotWhereUniqueInput
  }

  /**
   * TelemetrySnapshot findFirst
   */
  export type TelemetrySnapshotFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * Filter, which TelemetrySnapshot to fetch.
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TelemetrySnapshots to fetch.
     */
    orderBy?: TelemetrySnapshotOrderByWithRelationInput | TelemetrySnapshotOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for TelemetrySnapshots.
     */
    cursor?: TelemetrySnapshotWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TelemetrySnapshots from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TelemetrySnapshots.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TelemetrySnapshots.
     */
    distinct?: TelemetrySnapshotScalarFieldEnum | TelemetrySnapshotScalarFieldEnum[]
  }

  /**
   * TelemetrySnapshot findFirstOrThrow
   */
  export type TelemetrySnapshotFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * Filter, which TelemetrySnapshot to fetch.
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TelemetrySnapshots to fetch.
     */
    orderBy?: TelemetrySnapshotOrderByWithRelationInput | TelemetrySnapshotOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for TelemetrySnapshots.
     */
    cursor?: TelemetrySnapshotWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TelemetrySnapshots from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TelemetrySnapshots.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TelemetrySnapshots.
     */
    distinct?: TelemetrySnapshotScalarFieldEnum | TelemetrySnapshotScalarFieldEnum[]
  }

  /**
   * TelemetrySnapshot findMany
   */
  export type TelemetrySnapshotFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * Filter, which TelemetrySnapshots to fetch.
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of TelemetrySnapshots to fetch.
     */
    orderBy?: TelemetrySnapshotOrderByWithRelationInput | TelemetrySnapshotOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing TelemetrySnapshots.
     */
    cursor?: TelemetrySnapshotWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` TelemetrySnapshots from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` TelemetrySnapshots.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of TelemetrySnapshots.
     */
    distinct?: TelemetrySnapshotScalarFieldEnum | TelemetrySnapshotScalarFieldEnum[]
  }

  /**
   * TelemetrySnapshot create
   */
  export type TelemetrySnapshotCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * The data needed to create a TelemetrySnapshot.
     */
    data: XOR<TelemetrySnapshotCreateInput, TelemetrySnapshotUncheckedCreateInput>
  }

  /**
   * TelemetrySnapshot createMany
   */
  export type TelemetrySnapshotCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many TelemetrySnapshots.
     */
    data: TelemetrySnapshotCreateManyInput | TelemetrySnapshotCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * TelemetrySnapshot createManyAndReturn
   */
  export type TelemetrySnapshotCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * The data used to create many TelemetrySnapshots.
     */
    data: TelemetrySnapshotCreateManyInput | TelemetrySnapshotCreateManyInput[]
    skipDuplicates?: boolean
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotIncludeCreateManyAndReturn<ExtArgs> | null
  }

  /**
   * TelemetrySnapshot update
   */
  export type TelemetrySnapshotUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * The data needed to update a TelemetrySnapshot.
     */
    data: XOR<TelemetrySnapshotUpdateInput, TelemetrySnapshotUncheckedUpdateInput>
    /**
     * Choose, which TelemetrySnapshot to update.
     */
    where: TelemetrySnapshotWhereUniqueInput
  }

  /**
   * TelemetrySnapshot updateMany
   */
  export type TelemetrySnapshotUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update TelemetrySnapshots.
     */
    data: XOR<TelemetrySnapshotUpdateManyMutationInput, TelemetrySnapshotUncheckedUpdateManyInput>
    /**
     * Filter which TelemetrySnapshots to update
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * Limit how many TelemetrySnapshots to update.
     */
    limit?: number
  }

  /**
   * TelemetrySnapshot updateManyAndReturn
   */
  export type TelemetrySnapshotUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * The data used to update TelemetrySnapshots.
     */
    data: XOR<TelemetrySnapshotUpdateManyMutationInput, TelemetrySnapshotUncheckedUpdateManyInput>
    /**
     * Filter which TelemetrySnapshots to update
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * Limit how many TelemetrySnapshots to update.
     */
    limit?: number
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotIncludeUpdateManyAndReturn<ExtArgs> | null
  }

  /**
   * TelemetrySnapshot upsert
   */
  export type TelemetrySnapshotUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * The filter to search for the TelemetrySnapshot to update in case it exists.
     */
    where: TelemetrySnapshotWhereUniqueInput
    /**
     * In case the TelemetrySnapshot found by the `where` argument doesn't exist, create a new TelemetrySnapshot with this data.
     */
    create: XOR<TelemetrySnapshotCreateInput, TelemetrySnapshotUncheckedCreateInput>
    /**
     * In case the TelemetrySnapshot was found with the provided `where` argument, update it with this data.
     */
    update: XOR<TelemetrySnapshotUpdateInput, TelemetrySnapshotUncheckedUpdateInput>
  }

  /**
   * TelemetrySnapshot delete
   */
  export type TelemetrySnapshotDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
    /**
     * Filter which TelemetrySnapshot to delete.
     */
    where: TelemetrySnapshotWhereUniqueInput
  }

  /**
   * TelemetrySnapshot deleteMany
   */
  export type TelemetrySnapshotDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which TelemetrySnapshots to delete
     */
    where?: TelemetrySnapshotWhereInput
    /**
     * Limit how many TelemetrySnapshots to delete.
     */
    limit?: number
  }

  /**
   * TelemetrySnapshot without action
   */
  export type TelemetrySnapshotDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the TelemetrySnapshot
     */
    select?: TelemetrySnapshotSelect<ExtArgs> | null
    /**
     * Omit specific fields from the TelemetrySnapshot
     */
    omit?: TelemetrySnapshotOmit<ExtArgs> | null
    /**
     * Choose, which related nodes to fetch as well
     */
    include?: TelemetrySnapshotInclude<ExtArgs> | null
  }


  /**
   * Model Release
   */

  export type AggregateRelease = {
    _count: ReleaseCountAggregateOutputType | null
    _min: ReleaseMinAggregateOutputType | null
    _max: ReleaseMaxAggregateOutputType | null
  }

  export type ReleaseMinAggregateOutputType = {
    id: string | null
    version: string | null
    channel: $Enums.ReleaseChannel | null
    criticality: $Enums.ReleaseCriticality | null
    releaseNotes: string | null
    minDbVersion: string | null
    downloadUrl: string | null
    checksumSha256: string | null
    publishedAt: Date | null
    createdAt: Date | null
  }

  export type ReleaseMaxAggregateOutputType = {
    id: string | null
    version: string | null
    channel: $Enums.ReleaseChannel | null
    criticality: $Enums.ReleaseCriticality | null
    releaseNotes: string | null
    minDbVersion: string | null
    downloadUrl: string | null
    checksumSha256: string | null
    publishedAt: Date | null
    createdAt: Date | null
  }

  export type ReleaseCountAggregateOutputType = {
    id: number
    version: number
    channel: number
    criticality: number
    releaseNotes: number
    minDbVersion: number
    downloadUrl: number
    checksumSha256: number
    publishedAt: number
    createdAt: number
    _all: number
  }


  export type ReleaseMinAggregateInputType = {
    id?: true
    version?: true
    channel?: true
    criticality?: true
    releaseNotes?: true
    minDbVersion?: true
    downloadUrl?: true
    checksumSha256?: true
    publishedAt?: true
    createdAt?: true
  }

  export type ReleaseMaxAggregateInputType = {
    id?: true
    version?: true
    channel?: true
    criticality?: true
    releaseNotes?: true
    minDbVersion?: true
    downloadUrl?: true
    checksumSha256?: true
    publishedAt?: true
    createdAt?: true
  }

  export type ReleaseCountAggregateInputType = {
    id?: true
    version?: true
    channel?: true
    criticality?: true
    releaseNotes?: true
    minDbVersion?: true
    downloadUrl?: true
    checksumSha256?: true
    publishedAt?: true
    createdAt?: true
    _all?: true
  }

  export type ReleaseAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Release to aggregate.
     */
    where?: ReleaseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Releases to fetch.
     */
    orderBy?: ReleaseOrderByWithRelationInput | ReleaseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ReleaseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Releases from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Releases.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned Releases
    **/
    _count?: true | ReleaseCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ReleaseMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ReleaseMaxAggregateInputType
  }

  export type GetReleaseAggregateType<T extends ReleaseAggregateArgs> = {
        [P in keyof T & keyof AggregateRelease]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateRelease[P]>
      : GetScalarType<T[P], AggregateRelease[P]>
  }




  export type ReleaseGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ReleaseWhereInput
    orderBy?: ReleaseOrderByWithAggregationInput | ReleaseOrderByWithAggregationInput[]
    by: ReleaseScalarFieldEnum[] | ReleaseScalarFieldEnum
    having?: ReleaseScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ReleaseCountAggregateInputType | true
    _min?: ReleaseMinAggregateInputType
    _max?: ReleaseMaxAggregateInputType
  }

  export type ReleaseGroupByOutputType = {
    id: string
    version: string
    channel: $Enums.ReleaseChannel
    criticality: $Enums.ReleaseCriticality
    releaseNotes: string
    minDbVersion: string | null
    downloadUrl: string | null
    checksumSha256: string | null
    publishedAt: Date
    createdAt: Date
    _count: ReleaseCountAggregateOutputType | null
    _min: ReleaseMinAggregateOutputType | null
    _max: ReleaseMaxAggregateOutputType | null
  }

  type GetReleaseGroupByPayload<T extends ReleaseGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ReleaseGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ReleaseGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ReleaseGroupByOutputType[P]>
            : GetScalarType<T[P], ReleaseGroupByOutputType[P]>
        }
      >
    >


  export type ReleaseSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    version?: boolean
    channel?: boolean
    criticality?: boolean
    releaseNotes?: boolean
    minDbVersion?: boolean
    downloadUrl?: boolean
    checksumSha256?: boolean
    publishedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["release"]>

  export type ReleaseSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    version?: boolean
    channel?: boolean
    criticality?: boolean
    releaseNotes?: boolean
    minDbVersion?: boolean
    downloadUrl?: boolean
    checksumSha256?: boolean
    publishedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["release"]>

  export type ReleaseSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    version?: boolean
    channel?: boolean
    criticality?: boolean
    releaseNotes?: boolean
    minDbVersion?: boolean
    downloadUrl?: boolean
    checksumSha256?: boolean
    publishedAt?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["release"]>

  export type ReleaseSelectScalar = {
    id?: boolean
    version?: boolean
    channel?: boolean
    criticality?: boolean
    releaseNotes?: boolean
    minDbVersion?: boolean
    downloadUrl?: boolean
    checksumSha256?: boolean
    publishedAt?: boolean
    createdAt?: boolean
  }

  export type ReleaseOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "version" | "channel" | "criticality" | "releaseNotes" | "minDbVersion" | "downloadUrl" | "checksumSha256" | "publishedAt" | "createdAt", ExtArgs["result"]["release"]>

  export type $ReleasePayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "Release"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      version: string
      channel: $Enums.ReleaseChannel
      criticality: $Enums.ReleaseCriticality
      releaseNotes: string
      minDbVersion: string | null
      downloadUrl: string | null
      checksumSha256: string | null
      publishedAt: Date
      createdAt: Date
    }, ExtArgs["result"]["release"]>
    composites: {}
  }

  type ReleaseGetPayload<S extends boolean | null | undefined | ReleaseDefaultArgs> = $Result.GetResult<Prisma.$ReleasePayload, S>

  type ReleaseCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ReleaseFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ReleaseCountAggregateInputType | true
    }

  export interface ReleaseDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['Release'], meta: { name: 'Release' } }
    /**
     * Find zero or one Release that matches the filter.
     * @param {ReleaseFindUniqueArgs} args - Arguments to find a Release
     * @example
     * // Get one Release
     * const release = await prisma.release.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ReleaseFindUniqueArgs>(args: SelectSubset<T, ReleaseFindUniqueArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one Release that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ReleaseFindUniqueOrThrowArgs} args - Arguments to find a Release
     * @example
     * // Get one Release
     * const release = await prisma.release.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ReleaseFindUniqueOrThrowArgs>(args: SelectSubset<T, ReleaseFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Release that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseFindFirstArgs} args - Arguments to find a Release
     * @example
     * // Get one Release
     * const release = await prisma.release.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ReleaseFindFirstArgs>(args?: SelectSubset<T, ReleaseFindFirstArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first Release that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseFindFirstOrThrowArgs} args - Arguments to find a Release
     * @example
     * // Get one Release
     * const release = await prisma.release.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ReleaseFindFirstOrThrowArgs>(args?: SelectSubset<T, ReleaseFindFirstOrThrowArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more Releases that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all Releases
     * const releases = await prisma.release.findMany()
     * 
     * // Get first 10 Releases
     * const releases = await prisma.release.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const releaseWithIdOnly = await prisma.release.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ReleaseFindManyArgs>(args?: SelectSubset<T, ReleaseFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a Release.
     * @param {ReleaseCreateArgs} args - Arguments to create a Release.
     * @example
     * // Create one Release
     * const Release = await prisma.release.create({
     *   data: {
     *     // ... data to create a Release
     *   }
     * })
     * 
     */
    create<T extends ReleaseCreateArgs>(args: SelectSubset<T, ReleaseCreateArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many Releases.
     * @param {ReleaseCreateManyArgs} args - Arguments to create many Releases.
     * @example
     * // Create many Releases
     * const release = await prisma.release.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ReleaseCreateManyArgs>(args?: SelectSubset<T, ReleaseCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many Releases and returns the data saved in the database.
     * @param {ReleaseCreateManyAndReturnArgs} args - Arguments to create many Releases.
     * @example
     * // Create many Releases
     * const release = await prisma.release.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many Releases and only return the `id`
     * const releaseWithIdOnly = await prisma.release.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ReleaseCreateManyAndReturnArgs>(args?: SelectSubset<T, ReleaseCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a Release.
     * @param {ReleaseDeleteArgs} args - Arguments to delete one Release.
     * @example
     * // Delete one Release
     * const Release = await prisma.release.delete({
     *   where: {
     *     // ... filter to delete one Release
     *   }
     * })
     * 
     */
    delete<T extends ReleaseDeleteArgs>(args: SelectSubset<T, ReleaseDeleteArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one Release.
     * @param {ReleaseUpdateArgs} args - Arguments to update one Release.
     * @example
     * // Update one Release
     * const release = await prisma.release.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ReleaseUpdateArgs>(args: SelectSubset<T, ReleaseUpdateArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more Releases.
     * @param {ReleaseDeleteManyArgs} args - Arguments to filter Releases to delete.
     * @example
     * // Delete a few Releases
     * const { count } = await prisma.release.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ReleaseDeleteManyArgs>(args?: SelectSubset<T, ReleaseDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Releases.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many Releases
     * const release = await prisma.release.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ReleaseUpdateManyArgs>(args: SelectSubset<T, ReleaseUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more Releases and returns the data updated in the database.
     * @param {ReleaseUpdateManyAndReturnArgs} args - Arguments to update many Releases.
     * @example
     * // Update many Releases
     * const release = await prisma.release.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more Releases and only return the `id`
     * const releaseWithIdOnly = await prisma.release.updateManyAndReturn({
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
    updateManyAndReturn<T extends ReleaseUpdateManyAndReturnArgs>(args: SelectSubset<T, ReleaseUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one Release.
     * @param {ReleaseUpsertArgs} args - Arguments to update or create a Release.
     * @example
     * // Update or create a Release
     * const release = await prisma.release.upsert({
     *   create: {
     *     // ... data to create a Release
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the Release we want to update
     *   }
     * })
     */
    upsert<T extends ReleaseUpsertArgs>(args: SelectSubset<T, ReleaseUpsertArgs<ExtArgs>>): Prisma__ReleaseClient<$Result.GetResult<Prisma.$ReleasePayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of Releases.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseCountArgs} args - Arguments to filter Releases to count.
     * @example
     * // Count the number of Releases
     * const count = await prisma.release.count({
     *   where: {
     *     // ... the filter for the Releases we want to count
     *   }
     * })
    **/
    count<T extends ReleaseCountArgs>(
      args?: Subset<T, ReleaseCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ReleaseCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a Release.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends ReleaseAggregateArgs>(args: Subset<T, ReleaseAggregateArgs>): Prisma.PrismaPromise<GetReleaseAggregateType<T>>

    /**
     * Group by Release.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ReleaseGroupByArgs} args - Group by arguments.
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
      T extends ReleaseGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ReleaseGroupByArgs['orderBy'] }
        : { orderBy?: ReleaseGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, ReleaseGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetReleaseGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the Release model
   */
  readonly fields: ReleaseFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for Release.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ReleaseClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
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
   * Fields of the Release model
   */
  interface ReleaseFieldRefs {
    readonly id: FieldRef<"Release", 'String'>
    readonly version: FieldRef<"Release", 'String'>
    readonly channel: FieldRef<"Release", 'ReleaseChannel'>
    readonly criticality: FieldRef<"Release", 'ReleaseCriticality'>
    readonly releaseNotes: FieldRef<"Release", 'String'>
    readonly minDbVersion: FieldRef<"Release", 'String'>
    readonly downloadUrl: FieldRef<"Release", 'String'>
    readonly checksumSha256: FieldRef<"Release", 'String'>
    readonly publishedAt: FieldRef<"Release", 'DateTime'>
    readonly createdAt: FieldRef<"Release", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * Release findUnique
   */
  export type ReleaseFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * Filter, which Release to fetch.
     */
    where: ReleaseWhereUniqueInput
  }

  /**
   * Release findUniqueOrThrow
   */
  export type ReleaseFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * Filter, which Release to fetch.
     */
    where: ReleaseWhereUniqueInput
  }

  /**
   * Release findFirst
   */
  export type ReleaseFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * Filter, which Release to fetch.
     */
    where?: ReleaseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Releases to fetch.
     */
    orderBy?: ReleaseOrderByWithRelationInput | ReleaseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Releases.
     */
    cursor?: ReleaseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Releases from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Releases.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Releases.
     */
    distinct?: ReleaseScalarFieldEnum | ReleaseScalarFieldEnum[]
  }

  /**
   * Release findFirstOrThrow
   */
  export type ReleaseFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * Filter, which Release to fetch.
     */
    where?: ReleaseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Releases to fetch.
     */
    orderBy?: ReleaseOrderByWithRelationInput | ReleaseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for Releases.
     */
    cursor?: ReleaseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Releases from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Releases.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Releases.
     */
    distinct?: ReleaseScalarFieldEnum | ReleaseScalarFieldEnum[]
  }

  /**
   * Release findMany
   */
  export type ReleaseFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * Filter, which Releases to fetch.
     */
    where?: ReleaseWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of Releases to fetch.
     */
    orderBy?: ReleaseOrderByWithRelationInput | ReleaseOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing Releases.
     */
    cursor?: ReleaseWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` Releases from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` Releases.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of Releases.
     */
    distinct?: ReleaseScalarFieldEnum | ReleaseScalarFieldEnum[]
  }

  /**
   * Release create
   */
  export type ReleaseCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * The data needed to create a Release.
     */
    data: XOR<ReleaseCreateInput, ReleaseUncheckedCreateInput>
  }

  /**
   * Release createMany
   */
  export type ReleaseCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many Releases.
     */
    data: ReleaseCreateManyInput | ReleaseCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Release createManyAndReturn
   */
  export type ReleaseCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * The data used to create many Releases.
     */
    data: ReleaseCreateManyInput | ReleaseCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * Release update
   */
  export type ReleaseUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * The data needed to update a Release.
     */
    data: XOR<ReleaseUpdateInput, ReleaseUncheckedUpdateInput>
    /**
     * Choose, which Release to update.
     */
    where: ReleaseWhereUniqueInput
  }

  /**
   * Release updateMany
   */
  export type ReleaseUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update Releases.
     */
    data: XOR<ReleaseUpdateManyMutationInput, ReleaseUncheckedUpdateManyInput>
    /**
     * Filter which Releases to update
     */
    where?: ReleaseWhereInput
    /**
     * Limit how many Releases to update.
     */
    limit?: number
  }

  /**
   * Release updateManyAndReturn
   */
  export type ReleaseUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * The data used to update Releases.
     */
    data: XOR<ReleaseUpdateManyMutationInput, ReleaseUncheckedUpdateManyInput>
    /**
     * Filter which Releases to update
     */
    where?: ReleaseWhereInput
    /**
     * Limit how many Releases to update.
     */
    limit?: number
  }

  /**
   * Release upsert
   */
  export type ReleaseUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * The filter to search for the Release to update in case it exists.
     */
    where: ReleaseWhereUniqueInput
    /**
     * In case the Release found by the `where` argument doesn't exist, create a new Release with this data.
     */
    create: XOR<ReleaseCreateInput, ReleaseUncheckedCreateInput>
    /**
     * In case the Release was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ReleaseUpdateInput, ReleaseUncheckedUpdateInput>
  }

  /**
   * Release delete
   */
  export type ReleaseDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
    /**
     * Filter which Release to delete.
     */
    where: ReleaseWhereUniqueInput
  }

  /**
   * Release deleteMany
   */
  export type ReleaseDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which Releases to delete
     */
    where?: ReleaseWhereInput
    /**
     * Limit how many Releases to delete.
     */
    limit?: number
  }

  /**
   * Release without action
   */
  export type ReleaseDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the Release
     */
    select?: ReleaseSelect<ExtArgs> | null
    /**
     * Omit specific fields from the Release
     */
    omit?: ReleaseOmit<ExtArgs> | null
  }


  /**
   * Model ControlAuditLog
   */

  export type AggregateControlAuditLog = {
    _count: ControlAuditLogCountAggregateOutputType | null
    _min: ControlAuditLogMinAggregateOutputType | null
    _max: ControlAuditLogMaxAggregateOutputType | null
  }

  export type ControlAuditLogMinAggregateOutputType = {
    id: string | null
    action: string | null
    operatorEmail: string | null
    entityType: string | null
    entityId: string | null
    details: string | null
    ipAddress: string | null
    createdAt: Date | null
  }

  export type ControlAuditLogMaxAggregateOutputType = {
    id: string | null
    action: string | null
    operatorEmail: string | null
    entityType: string | null
    entityId: string | null
    details: string | null
    ipAddress: string | null
    createdAt: Date | null
  }

  export type ControlAuditLogCountAggregateOutputType = {
    id: number
    action: number
    operatorEmail: number
    entityType: number
    entityId: number
    details: number
    ipAddress: number
    createdAt: number
    _all: number
  }


  export type ControlAuditLogMinAggregateInputType = {
    id?: true
    action?: true
    operatorEmail?: true
    entityType?: true
    entityId?: true
    details?: true
    ipAddress?: true
    createdAt?: true
  }

  export type ControlAuditLogMaxAggregateInputType = {
    id?: true
    action?: true
    operatorEmail?: true
    entityType?: true
    entityId?: true
    details?: true
    ipAddress?: true
    createdAt?: true
  }

  export type ControlAuditLogCountAggregateInputType = {
    id?: true
    action?: true
    operatorEmail?: true
    entityType?: true
    entityId?: true
    details?: true
    ipAddress?: true
    createdAt?: true
    _all?: true
  }

  export type ControlAuditLogAggregateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ControlAuditLog to aggregate.
     */
    where?: ControlAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ControlAuditLogs to fetch.
     */
    orderBy?: ControlAuditLogOrderByWithRelationInput | ControlAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the start position
     */
    cursor?: ControlAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ControlAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ControlAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Count returned ControlAuditLogs
    **/
    _count?: true | ControlAuditLogCountAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the minimum value
    **/
    _min?: ControlAuditLogMinAggregateInputType
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/aggregations Aggregation Docs}
     * 
     * Select which fields to find the maximum value
    **/
    _max?: ControlAuditLogMaxAggregateInputType
  }

  export type GetControlAuditLogAggregateType<T extends ControlAuditLogAggregateArgs> = {
        [P in keyof T & keyof AggregateControlAuditLog]: P extends '_count' | 'count'
      ? T[P] extends true
        ? number
        : GetScalarType<T[P], AggregateControlAuditLog[P]>
      : GetScalarType<T[P], AggregateControlAuditLog[P]>
  }




  export type ControlAuditLogGroupByArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    where?: ControlAuditLogWhereInput
    orderBy?: ControlAuditLogOrderByWithAggregationInput | ControlAuditLogOrderByWithAggregationInput[]
    by: ControlAuditLogScalarFieldEnum[] | ControlAuditLogScalarFieldEnum
    having?: ControlAuditLogScalarWhereWithAggregatesInput
    take?: number
    skip?: number
    _count?: ControlAuditLogCountAggregateInputType | true
    _min?: ControlAuditLogMinAggregateInputType
    _max?: ControlAuditLogMaxAggregateInputType
  }

  export type ControlAuditLogGroupByOutputType = {
    id: string
    action: string
    operatorEmail: string | null
    entityType: string
    entityId: string
    details: string | null
    ipAddress: string | null
    createdAt: Date
    _count: ControlAuditLogCountAggregateOutputType | null
    _min: ControlAuditLogMinAggregateOutputType | null
    _max: ControlAuditLogMaxAggregateOutputType | null
  }

  type GetControlAuditLogGroupByPayload<T extends ControlAuditLogGroupByArgs> = Prisma.PrismaPromise<
    Array<
      PickEnumerable<ControlAuditLogGroupByOutputType, T['by']> &
        {
          [P in ((keyof T) & (keyof ControlAuditLogGroupByOutputType))]: P extends '_count'
            ? T[P] extends boolean
              ? number
              : GetScalarType<T[P], ControlAuditLogGroupByOutputType[P]>
            : GetScalarType<T[P], ControlAuditLogGroupByOutputType[P]>
        }
      >
    >


  export type ControlAuditLogSelect<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    action?: boolean
    operatorEmail?: boolean
    entityType?: boolean
    entityId?: boolean
    details?: boolean
    ipAddress?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["controlAuditLog"]>

  export type ControlAuditLogSelectCreateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    action?: boolean
    operatorEmail?: boolean
    entityType?: boolean
    entityId?: boolean
    details?: boolean
    ipAddress?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["controlAuditLog"]>

  export type ControlAuditLogSelectUpdateManyAndReturn<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetSelect<{
    id?: boolean
    action?: boolean
    operatorEmail?: boolean
    entityType?: boolean
    entityId?: boolean
    details?: boolean
    ipAddress?: boolean
    createdAt?: boolean
  }, ExtArgs["result"]["controlAuditLog"]>

  export type ControlAuditLogSelectScalar = {
    id?: boolean
    action?: boolean
    operatorEmail?: boolean
    entityType?: boolean
    entityId?: boolean
    details?: boolean
    ipAddress?: boolean
    createdAt?: boolean
  }

  export type ControlAuditLogOmit<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = $Extensions.GetOmit<"id" | "action" | "operatorEmail" | "entityType" | "entityId" | "details" | "ipAddress" | "createdAt", ExtArgs["result"]["controlAuditLog"]>

  export type $ControlAuditLogPayload<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    name: "ControlAuditLog"
    objects: {}
    scalars: $Extensions.GetPayloadResult<{
      id: string
      action: string
      operatorEmail: string | null
      entityType: string
      entityId: string
      details: string | null
      ipAddress: string | null
      createdAt: Date
    }, ExtArgs["result"]["controlAuditLog"]>
    composites: {}
  }

  type ControlAuditLogGetPayload<S extends boolean | null | undefined | ControlAuditLogDefaultArgs> = $Result.GetResult<Prisma.$ControlAuditLogPayload, S>

  type ControlAuditLogCountArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> =
    Omit<ControlAuditLogFindManyArgs, 'select' | 'include' | 'distinct' | 'omit'> & {
      select?: ControlAuditLogCountAggregateInputType | true
    }

  export interface ControlAuditLogDelegate<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> {
    [K: symbol]: { types: Prisma.TypeMap<ExtArgs>['model']['ControlAuditLog'], meta: { name: 'ControlAuditLog' } }
    /**
     * Find zero or one ControlAuditLog that matches the filter.
     * @param {ControlAuditLogFindUniqueArgs} args - Arguments to find a ControlAuditLog
     * @example
     * // Get one ControlAuditLog
     * const controlAuditLog = await prisma.controlAuditLog.findUnique({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUnique<T extends ControlAuditLogFindUniqueArgs>(args: SelectSubset<T, ControlAuditLogFindUniqueArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "findUnique", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find one ControlAuditLog that matches the filter or throw an error with `error.code='P2025'`
     * if no matches were found.
     * @param {ControlAuditLogFindUniqueOrThrowArgs} args - Arguments to find a ControlAuditLog
     * @example
     * // Get one ControlAuditLog
     * const controlAuditLog = await prisma.controlAuditLog.findUniqueOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findUniqueOrThrow<T extends ControlAuditLogFindUniqueOrThrowArgs>(args: SelectSubset<T, ControlAuditLogFindUniqueOrThrowArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "findUniqueOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ControlAuditLog that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogFindFirstArgs} args - Arguments to find a ControlAuditLog
     * @example
     * // Get one ControlAuditLog
     * const controlAuditLog = await prisma.controlAuditLog.findFirst({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirst<T extends ControlAuditLogFindFirstArgs>(args?: SelectSubset<T, ControlAuditLogFindFirstArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "findFirst", GlobalOmitOptions> | null, null, ExtArgs, GlobalOmitOptions>

    /**
     * Find the first ControlAuditLog that matches the filter or
     * throw `PrismaKnownClientError` with `P2025` code if no matches were found.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogFindFirstOrThrowArgs} args - Arguments to find a ControlAuditLog
     * @example
     * // Get one ControlAuditLog
     * const controlAuditLog = await prisma.controlAuditLog.findFirstOrThrow({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     */
    findFirstOrThrow<T extends ControlAuditLogFindFirstOrThrowArgs>(args?: SelectSubset<T, ControlAuditLogFindFirstOrThrowArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "findFirstOrThrow", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Find zero or more ControlAuditLogs that matches the filter.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogFindManyArgs} args - Arguments to filter and select certain fields only.
     * @example
     * // Get all ControlAuditLogs
     * const controlAuditLogs = await prisma.controlAuditLog.findMany()
     * 
     * // Get first 10 ControlAuditLogs
     * const controlAuditLogs = await prisma.controlAuditLog.findMany({ take: 10 })
     * 
     * // Only select the `id`
     * const controlAuditLogWithIdOnly = await prisma.controlAuditLog.findMany({ select: { id: true } })
     * 
     */
    findMany<T extends ControlAuditLogFindManyArgs>(args?: SelectSubset<T, ControlAuditLogFindManyArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "findMany", GlobalOmitOptions>>

    /**
     * Create a ControlAuditLog.
     * @param {ControlAuditLogCreateArgs} args - Arguments to create a ControlAuditLog.
     * @example
     * // Create one ControlAuditLog
     * const ControlAuditLog = await prisma.controlAuditLog.create({
     *   data: {
     *     // ... data to create a ControlAuditLog
     *   }
     * })
     * 
     */
    create<T extends ControlAuditLogCreateArgs>(args: SelectSubset<T, ControlAuditLogCreateArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "create", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Create many ControlAuditLogs.
     * @param {ControlAuditLogCreateManyArgs} args - Arguments to create many ControlAuditLogs.
     * @example
     * // Create many ControlAuditLogs
     * const controlAuditLog = await prisma.controlAuditLog.createMany({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     *     
     */
    createMany<T extends ControlAuditLogCreateManyArgs>(args?: SelectSubset<T, ControlAuditLogCreateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Create many ControlAuditLogs and returns the data saved in the database.
     * @param {ControlAuditLogCreateManyAndReturnArgs} args - Arguments to create many ControlAuditLogs.
     * @example
     * // Create many ControlAuditLogs
     * const controlAuditLog = await prisma.controlAuditLog.createManyAndReturn({
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Create many ControlAuditLogs and only return the `id`
     * const controlAuditLogWithIdOnly = await prisma.controlAuditLog.createManyAndReturn({
     *   select: { id: true },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * 
     */
    createManyAndReturn<T extends ControlAuditLogCreateManyAndReturnArgs>(args?: SelectSubset<T, ControlAuditLogCreateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "createManyAndReturn", GlobalOmitOptions>>

    /**
     * Delete a ControlAuditLog.
     * @param {ControlAuditLogDeleteArgs} args - Arguments to delete one ControlAuditLog.
     * @example
     * // Delete one ControlAuditLog
     * const ControlAuditLog = await prisma.controlAuditLog.delete({
     *   where: {
     *     // ... filter to delete one ControlAuditLog
     *   }
     * })
     * 
     */
    delete<T extends ControlAuditLogDeleteArgs>(args: SelectSubset<T, ControlAuditLogDeleteArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "delete", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Update one ControlAuditLog.
     * @param {ControlAuditLogUpdateArgs} args - Arguments to update one ControlAuditLog.
     * @example
     * // Update one ControlAuditLog
     * const controlAuditLog = await prisma.controlAuditLog.update({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    update<T extends ControlAuditLogUpdateArgs>(args: SelectSubset<T, ControlAuditLogUpdateArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "update", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>

    /**
     * Delete zero or more ControlAuditLogs.
     * @param {ControlAuditLogDeleteManyArgs} args - Arguments to filter ControlAuditLogs to delete.
     * @example
     * // Delete a few ControlAuditLogs
     * const { count } = await prisma.controlAuditLog.deleteMany({
     *   where: {
     *     // ... provide filter here
     *   }
     * })
     * 
     */
    deleteMany<T extends ControlAuditLogDeleteManyArgs>(args?: SelectSubset<T, ControlAuditLogDeleteManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ControlAuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogUpdateManyArgs} args - Arguments to update one or more rows.
     * @example
     * // Update many ControlAuditLogs
     * const controlAuditLog = await prisma.controlAuditLog.updateMany({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: {
     *     // ... provide data here
     *   }
     * })
     * 
     */
    updateMany<T extends ControlAuditLogUpdateManyArgs>(args: SelectSubset<T, ControlAuditLogUpdateManyArgs<ExtArgs>>): Prisma.PrismaPromise<BatchPayload>

    /**
     * Update zero or more ControlAuditLogs and returns the data updated in the database.
     * @param {ControlAuditLogUpdateManyAndReturnArgs} args - Arguments to update many ControlAuditLogs.
     * @example
     * // Update many ControlAuditLogs
     * const controlAuditLog = await prisma.controlAuditLog.updateManyAndReturn({
     *   where: {
     *     // ... provide filter here
     *   },
     *   data: [
     *     // ... provide data here
     *   ]
     * })
     * 
     * // Update zero or more ControlAuditLogs and only return the `id`
     * const controlAuditLogWithIdOnly = await prisma.controlAuditLog.updateManyAndReturn({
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
    updateManyAndReturn<T extends ControlAuditLogUpdateManyAndReturnArgs>(args: SelectSubset<T, ControlAuditLogUpdateManyAndReturnArgs<ExtArgs>>): Prisma.PrismaPromise<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "updateManyAndReturn", GlobalOmitOptions>>

    /**
     * Create or update one ControlAuditLog.
     * @param {ControlAuditLogUpsertArgs} args - Arguments to update or create a ControlAuditLog.
     * @example
     * // Update or create a ControlAuditLog
     * const controlAuditLog = await prisma.controlAuditLog.upsert({
     *   create: {
     *     // ... data to create a ControlAuditLog
     *   },
     *   update: {
     *     // ... in case it already exists, update
     *   },
     *   where: {
     *     // ... the filter for the ControlAuditLog we want to update
     *   }
     * })
     */
    upsert<T extends ControlAuditLogUpsertArgs>(args: SelectSubset<T, ControlAuditLogUpsertArgs<ExtArgs>>): Prisma__ControlAuditLogClient<$Result.GetResult<Prisma.$ControlAuditLogPayload<ExtArgs>, T, "upsert", GlobalOmitOptions>, never, ExtArgs, GlobalOmitOptions>


    /**
     * Count the number of ControlAuditLogs.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogCountArgs} args - Arguments to filter ControlAuditLogs to count.
     * @example
     * // Count the number of ControlAuditLogs
     * const count = await prisma.controlAuditLog.count({
     *   where: {
     *     // ... the filter for the ControlAuditLogs we want to count
     *   }
     * })
    **/
    count<T extends ControlAuditLogCountArgs>(
      args?: Subset<T, ControlAuditLogCountArgs>,
    ): Prisma.PrismaPromise<
      T extends $Utils.Record<'select', any>
        ? T['select'] extends true
          ? number
          : GetScalarType<T['select'], ControlAuditLogCountAggregateOutputType>
        : number
    >

    /**
     * Allows you to perform aggregations operations on a ControlAuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogAggregateArgs} args - Select which aggregations you would like to apply and on what fields.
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
    aggregate<T extends ControlAuditLogAggregateArgs>(args: Subset<T, ControlAuditLogAggregateArgs>): Prisma.PrismaPromise<GetControlAuditLogAggregateType<T>>

    /**
     * Group by ControlAuditLog.
     * Note, that providing `undefined` is treated as the value not being there.
     * Read more here: https://pris.ly/d/null-undefined
     * @param {ControlAuditLogGroupByArgs} args - Group by arguments.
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
      T extends ControlAuditLogGroupByArgs,
      HasSelectOrTake extends Or<
        Extends<'skip', Keys<T>>,
        Extends<'take', Keys<T>>
      >,
      OrderByArg extends True extends HasSelectOrTake
        ? { orderBy: ControlAuditLogGroupByArgs['orderBy'] }
        : { orderBy?: ControlAuditLogGroupByArgs['orderBy'] },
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
    >(args: SubsetIntersection<T, ControlAuditLogGroupByArgs, OrderByArg> & InputErrors): {} extends InputErrors ? GetControlAuditLogGroupByPayload<T> : Prisma.PrismaPromise<InputErrors>
  /**
   * Fields of the ControlAuditLog model
   */
  readonly fields: ControlAuditLogFieldRefs;
  }

  /**
   * The delegate class that acts as a "Promise-like" for ControlAuditLog.
   * Why is this prefixed with `Prisma__`?
   * Because we want to prevent naming conflicts as mentioned in
   * https://github.com/prisma/prisma-client-js/issues/707
   */
  export interface Prisma__ControlAuditLogClient<T, Null = never, ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs, GlobalOmitOptions = {}> extends Prisma.PrismaPromise<T> {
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
   * Fields of the ControlAuditLog model
   */
  interface ControlAuditLogFieldRefs {
    readonly id: FieldRef<"ControlAuditLog", 'String'>
    readonly action: FieldRef<"ControlAuditLog", 'String'>
    readonly operatorEmail: FieldRef<"ControlAuditLog", 'String'>
    readonly entityType: FieldRef<"ControlAuditLog", 'String'>
    readonly entityId: FieldRef<"ControlAuditLog", 'String'>
    readonly details: FieldRef<"ControlAuditLog", 'String'>
    readonly ipAddress: FieldRef<"ControlAuditLog", 'String'>
    readonly createdAt: FieldRef<"ControlAuditLog", 'DateTime'>
  }
    

  // Custom InputTypes
  /**
   * ControlAuditLog findUnique
   */
  export type ControlAuditLogFindUniqueArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which ControlAuditLog to fetch.
     */
    where: ControlAuditLogWhereUniqueInput
  }

  /**
   * ControlAuditLog findUniqueOrThrow
   */
  export type ControlAuditLogFindUniqueOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which ControlAuditLog to fetch.
     */
    where: ControlAuditLogWhereUniqueInput
  }

  /**
   * ControlAuditLog findFirst
   */
  export type ControlAuditLogFindFirstArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which ControlAuditLog to fetch.
     */
    where?: ControlAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ControlAuditLogs to fetch.
     */
    orderBy?: ControlAuditLogOrderByWithRelationInput | ControlAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ControlAuditLogs.
     */
    cursor?: ControlAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ControlAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ControlAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ControlAuditLogs.
     */
    distinct?: ControlAuditLogScalarFieldEnum | ControlAuditLogScalarFieldEnum[]
  }

  /**
   * ControlAuditLog findFirstOrThrow
   */
  export type ControlAuditLogFindFirstOrThrowArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which ControlAuditLog to fetch.
     */
    where?: ControlAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ControlAuditLogs to fetch.
     */
    orderBy?: ControlAuditLogOrderByWithRelationInput | ControlAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for searching for ControlAuditLogs.
     */
    cursor?: ControlAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ControlAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ControlAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ControlAuditLogs.
     */
    distinct?: ControlAuditLogScalarFieldEnum | ControlAuditLogScalarFieldEnum[]
  }

  /**
   * ControlAuditLog findMany
   */
  export type ControlAuditLogFindManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * Filter, which ControlAuditLogs to fetch.
     */
    where?: ControlAuditLogWhereInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/sorting Sorting Docs}
     * 
     * Determine the order of ControlAuditLogs to fetch.
     */
    orderBy?: ControlAuditLogOrderByWithRelationInput | ControlAuditLogOrderByWithRelationInput[]
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination#cursor-based-pagination Cursor Docs}
     * 
     * Sets the position for listing ControlAuditLogs.
     */
    cursor?: ControlAuditLogWhereUniqueInput
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Take `±n` ControlAuditLogs from the position of the cursor.
     */
    take?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/pagination Pagination Docs}
     * 
     * Skip the first `n` ControlAuditLogs.
     */
    skip?: number
    /**
     * {@link https://www.prisma.io/docs/concepts/components/prisma-client/distinct Distinct Docs}
     * 
     * Filter by unique combinations of ControlAuditLogs.
     */
    distinct?: ControlAuditLogScalarFieldEnum | ControlAuditLogScalarFieldEnum[]
  }

  /**
   * ControlAuditLog create
   */
  export type ControlAuditLogCreateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * The data needed to create a ControlAuditLog.
     */
    data: XOR<ControlAuditLogCreateInput, ControlAuditLogUncheckedCreateInput>
  }

  /**
   * ControlAuditLog createMany
   */
  export type ControlAuditLogCreateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to create many ControlAuditLogs.
     */
    data: ControlAuditLogCreateManyInput | ControlAuditLogCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * ControlAuditLog createManyAndReturn
   */
  export type ControlAuditLogCreateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelectCreateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * The data used to create many ControlAuditLogs.
     */
    data: ControlAuditLogCreateManyInput | ControlAuditLogCreateManyInput[]
    skipDuplicates?: boolean
  }

  /**
   * ControlAuditLog update
   */
  export type ControlAuditLogUpdateArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * The data needed to update a ControlAuditLog.
     */
    data: XOR<ControlAuditLogUpdateInput, ControlAuditLogUncheckedUpdateInput>
    /**
     * Choose, which ControlAuditLog to update.
     */
    where: ControlAuditLogWhereUniqueInput
  }

  /**
   * ControlAuditLog updateMany
   */
  export type ControlAuditLogUpdateManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * The data used to update ControlAuditLogs.
     */
    data: XOR<ControlAuditLogUpdateManyMutationInput, ControlAuditLogUncheckedUpdateManyInput>
    /**
     * Filter which ControlAuditLogs to update
     */
    where?: ControlAuditLogWhereInput
    /**
     * Limit how many ControlAuditLogs to update.
     */
    limit?: number
  }

  /**
   * ControlAuditLog updateManyAndReturn
   */
  export type ControlAuditLogUpdateManyAndReturnArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelectUpdateManyAndReturn<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * The data used to update ControlAuditLogs.
     */
    data: XOR<ControlAuditLogUpdateManyMutationInput, ControlAuditLogUncheckedUpdateManyInput>
    /**
     * Filter which ControlAuditLogs to update
     */
    where?: ControlAuditLogWhereInput
    /**
     * Limit how many ControlAuditLogs to update.
     */
    limit?: number
  }

  /**
   * ControlAuditLog upsert
   */
  export type ControlAuditLogUpsertArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * The filter to search for the ControlAuditLog to update in case it exists.
     */
    where: ControlAuditLogWhereUniqueInput
    /**
     * In case the ControlAuditLog found by the `where` argument doesn't exist, create a new ControlAuditLog with this data.
     */
    create: XOR<ControlAuditLogCreateInput, ControlAuditLogUncheckedCreateInput>
    /**
     * In case the ControlAuditLog was found with the provided `where` argument, update it with this data.
     */
    update: XOR<ControlAuditLogUpdateInput, ControlAuditLogUncheckedUpdateInput>
  }

  /**
   * ControlAuditLog delete
   */
  export type ControlAuditLogDeleteArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
    /**
     * Filter which ControlAuditLog to delete.
     */
    where: ControlAuditLogWhereUniqueInput
  }

  /**
   * ControlAuditLog deleteMany
   */
  export type ControlAuditLogDeleteManyArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Filter which ControlAuditLogs to delete
     */
    where?: ControlAuditLogWhereInput
    /**
     * Limit how many ControlAuditLogs to delete.
     */
    limit?: number
  }

  /**
   * ControlAuditLog without action
   */
  export type ControlAuditLogDefaultArgs<ExtArgs extends $Extensions.InternalArgs = $Extensions.DefaultArgs> = {
    /**
     * Select specific fields to fetch from the ControlAuditLog
     */
    select?: ControlAuditLogSelect<ExtArgs> | null
    /**
     * Omit specific fields from the ControlAuditLog
     */
    omit?: ControlAuditLogOmit<ExtArgs> | null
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


  export const ClientScalarFieldEnum: {
    id: 'id',
    name: 'name',
    slug: 'slug',
    document: 'document',
    contactName: 'contactName',
    contactEmail: 'contactEmail',
    contactPhone: 'contactPhone',
    plan: 'plan',
    status: 'status',
    notes: 'notes',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type ClientScalarFieldEnum = (typeof ClientScalarFieldEnum)[keyof typeof ClientScalarFieldEnum]


  export const LicenseScalarFieldEnum: {
    id: 'id',
    licenseKey: 'licenseKey',
    token: 'token',
    clientId: 'clientId',
    plan: 'plan',
    status: 'status',
    issuedAt: 'issuedAt',
    validFrom: 'validFrom',
    validUntil: 'validUntil',
    gracePeriodDays: 'gracePeriodDays',
    maxItems: 'maxItems',
    maxStorageGb: 'maxStorageGb',
    maxUsers: 'maxUsers',
    features: 'features',
    allowedDomains: 'allowedDomains',
    revokedAt: 'revokedAt',
    revocationReason: 'revocationReason',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type LicenseScalarFieldEnum = (typeof LicenseScalarFieldEnum)[keyof typeof LicenseScalarFieldEnum]


  export const InstanceScalarFieldEnum: {
    id: 'id',
    clientId: 'clientId',
    licenseId: 'licenseId',
    instanceFingerprint: 'instanceFingerprint',
    hostname: 'hostname',
    ipAddress: 'ipAddress',
    appVersion: 'appVersion',
    lastHeartbeatAt: 'lastHeartbeatAt',
    status: 'status',
    createdAt: 'createdAt',
    updatedAt: 'updatedAt'
  };

  export type InstanceScalarFieldEnum = (typeof InstanceScalarFieldEnum)[keyof typeof InstanceScalarFieldEnum]


  export const TelemetrySnapshotScalarFieldEnum: {
    id: 'id',
    instanceId: 'instanceId',
    appVersion: 'appVersion',
    itemCount: 'itemCount',
    groupCount: 'groupCount',
    collectionCount: 'collectionCount',
    storageBytes: 'storageBytes',
    userCount: 'userCount',
    dbHealthy: 'dbHealthy',
    storageHealthy: 'storageHealthy',
    ocrJobsPending: 'ocrJobsPending',
    systemUptimeSeconds: 'systemUptimeSeconds',
    rawPayload: 'rawPayload',
    createdAt: 'createdAt'
  };

  export type TelemetrySnapshotScalarFieldEnum = (typeof TelemetrySnapshotScalarFieldEnum)[keyof typeof TelemetrySnapshotScalarFieldEnum]


  export const ReleaseScalarFieldEnum: {
    id: 'id',
    version: 'version',
    channel: 'channel',
    criticality: 'criticality',
    releaseNotes: 'releaseNotes',
    minDbVersion: 'minDbVersion',
    downloadUrl: 'downloadUrl',
    checksumSha256: 'checksumSha256',
    publishedAt: 'publishedAt',
    createdAt: 'createdAt'
  };

  export type ReleaseScalarFieldEnum = (typeof ReleaseScalarFieldEnum)[keyof typeof ReleaseScalarFieldEnum]


  export const ControlAuditLogScalarFieldEnum: {
    id: 'id',
    action: 'action',
    operatorEmail: 'operatorEmail',
    entityType: 'entityType',
    entityId: 'entityId',
    details: 'details',
    ipAddress: 'ipAddress',
    createdAt: 'createdAt'
  };

  export type ControlAuditLogScalarFieldEnum = (typeof ControlAuditLogScalarFieldEnum)[keyof typeof ControlAuditLogScalarFieldEnum]


  export const SortOrder: {
    asc: 'asc',
    desc: 'desc'
  };

  export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder]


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
   * Reference to a field of type 'LicensePlan'
   */
  export type EnumLicensePlanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'LicensePlan'>
    


  /**
   * Reference to a field of type 'LicensePlan[]'
   */
  export type ListEnumLicensePlanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'LicensePlan[]'>
    


  /**
   * Reference to a field of type 'ClientStatus'
   */
  export type EnumClientStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ClientStatus'>
    


  /**
   * Reference to a field of type 'ClientStatus[]'
   */
  export type ListEnumClientStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ClientStatus[]'>
    


  /**
   * Reference to a field of type 'DateTime'
   */
  export type DateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime'>
    


  /**
   * Reference to a field of type 'DateTime[]'
   */
  export type ListDateTimeFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'DateTime[]'>
    


  /**
   * Reference to a field of type 'LicenseStatus'
   */
  export type EnumLicenseStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'LicenseStatus'>
    


  /**
   * Reference to a field of type 'LicenseStatus[]'
   */
  export type ListEnumLicenseStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'LicenseStatus[]'>
    


  /**
   * Reference to a field of type 'Int'
   */
  export type IntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int'>
    


  /**
   * Reference to a field of type 'Int[]'
   */
  export type ListIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Int[]'>
    


  /**
   * Reference to a field of type 'InstanceStatus'
   */
  export type EnumInstanceStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'InstanceStatus'>
    


  /**
   * Reference to a field of type 'InstanceStatus[]'
   */
  export type ListEnumInstanceStatusFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'InstanceStatus[]'>
    


  /**
   * Reference to a field of type 'BigInt'
   */
  export type BigIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BigInt'>
    


  /**
   * Reference to a field of type 'BigInt[]'
   */
  export type ListBigIntFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'BigInt[]'>
    


  /**
   * Reference to a field of type 'Boolean'
   */
  export type BooleanFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'Boolean'>
    


  /**
   * Reference to a field of type 'ReleaseChannel'
   */
  export type EnumReleaseChannelFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ReleaseChannel'>
    


  /**
   * Reference to a field of type 'ReleaseChannel[]'
   */
  export type ListEnumReleaseChannelFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ReleaseChannel[]'>
    


  /**
   * Reference to a field of type 'ReleaseCriticality'
   */
  export type EnumReleaseCriticalityFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ReleaseCriticality'>
    


  /**
   * Reference to a field of type 'ReleaseCriticality[]'
   */
  export type ListEnumReleaseCriticalityFieldRefInput<$PrismaModel> = FieldRefInputType<$PrismaModel, 'ReleaseCriticality[]'>
    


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


  export type ClientWhereInput = {
    AND?: ClientWhereInput | ClientWhereInput[]
    OR?: ClientWhereInput[]
    NOT?: ClientWhereInput | ClientWhereInput[]
    id?: StringFilter<"Client"> | string
    name?: StringFilter<"Client"> | string
    slug?: StringFilter<"Client"> | string
    document?: StringNullableFilter<"Client"> | string | null
    contactName?: StringNullableFilter<"Client"> | string | null
    contactEmail?: StringNullableFilter<"Client"> | string | null
    contactPhone?: StringNullableFilter<"Client"> | string | null
    plan?: EnumLicensePlanFilter<"Client"> | $Enums.LicensePlan
    status?: EnumClientStatusFilter<"Client"> | $Enums.ClientStatus
    notes?: StringNullableFilter<"Client"> | string | null
    createdAt?: DateTimeFilter<"Client"> | Date | string
    updatedAt?: DateTimeFilter<"Client"> | Date | string
    licenses?: LicenseListRelationFilter
    instances?: InstanceListRelationFilter
  }

  export type ClientOrderByWithRelationInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    document?: SortOrderInput | SortOrder
    contactName?: SortOrderInput | SortOrder
    contactEmail?: SortOrderInput | SortOrder
    contactPhone?: SortOrderInput | SortOrder
    plan?: SortOrder
    status?: SortOrder
    notes?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    licenses?: LicenseOrderByRelationAggregateInput
    instances?: InstanceOrderByRelationAggregateInput
  }

  export type ClientWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    slug?: string
    AND?: ClientWhereInput | ClientWhereInput[]
    OR?: ClientWhereInput[]
    NOT?: ClientWhereInput | ClientWhereInput[]
    name?: StringFilter<"Client"> | string
    document?: StringNullableFilter<"Client"> | string | null
    contactName?: StringNullableFilter<"Client"> | string | null
    contactEmail?: StringNullableFilter<"Client"> | string | null
    contactPhone?: StringNullableFilter<"Client"> | string | null
    plan?: EnumLicensePlanFilter<"Client"> | $Enums.LicensePlan
    status?: EnumClientStatusFilter<"Client"> | $Enums.ClientStatus
    notes?: StringNullableFilter<"Client"> | string | null
    createdAt?: DateTimeFilter<"Client"> | Date | string
    updatedAt?: DateTimeFilter<"Client"> | Date | string
    licenses?: LicenseListRelationFilter
    instances?: InstanceListRelationFilter
  }, "id" | "slug">

  export type ClientOrderByWithAggregationInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    document?: SortOrderInput | SortOrder
    contactName?: SortOrderInput | SortOrder
    contactEmail?: SortOrderInput | SortOrder
    contactPhone?: SortOrderInput | SortOrder
    plan?: SortOrder
    status?: SortOrder
    notes?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: ClientCountOrderByAggregateInput
    _max?: ClientMaxOrderByAggregateInput
    _min?: ClientMinOrderByAggregateInput
  }

  export type ClientScalarWhereWithAggregatesInput = {
    AND?: ClientScalarWhereWithAggregatesInput | ClientScalarWhereWithAggregatesInput[]
    OR?: ClientScalarWhereWithAggregatesInput[]
    NOT?: ClientScalarWhereWithAggregatesInput | ClientScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Client"> | string
    name?: StringWithAggregatesFilter<"Client"> | string
    slug?: StringWithAggregatesFilter<"Client"> | string
    document?: StringNullableWithAggregatesFilter<"Client"> | string | null
    contactName?: StringNullableWithAggregatesFilter<"Client"> | string | null
    contactEmail?: StringNullableWithAggregatesFilter<"Client"> | string | null
    contactPhone?: StringNullableWithAggregatesFilter<"Client"> | string | null
    plan?: EnumLicensePlanWithAggregatesFilter<"Client"> | $Enums.LicensePlan
    status?: EnumClientStatusWithAggregatesFilter<"Client"> | $Enums.ClientStatus
    notes?: StringNullableWithAggregatesFilter<"Client"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"Client"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Client"> | Date | string
  }

  export type LicenseWhereInput = {
    AND?: LicenseWhereInput | LicenseWhereInput[]
    OR?: LicenseWhereInput[]
    NOT?: LicenseWhereInput | LicenseWhereInput[]
    id?: StringFilter<"License"> | string
    licenseKey?: StringFilter<"License"> | string
    token?: StringFilter<"License"> | string
    clientId?: StringFilter<"License"> | string
    plan?: EnumLicensePlanFilter<"License"> | $Enums.LicensePlan
    status?: EnumLicenseStatusFilter<"License"> | $Enums.LicenseStatus
    issuedAt?: DateTimeFilter<"License"> | Date | string
    validFrom?: DateTimeFilter<"License"> | Date | string
    validUntil?: DateTimeFilter<"License"> | Date | string
    gracePeriodDays?: IntFilter<"License"> | number
    maxItems?: IntFilter<"License"> | number
    maxStorageGb?: IntFilter<"License"> | number
    maxUsers?: IntFilter<"License"> | number
    features?: StringFilter<"License"> | string
    allowedDomains?: StringFilter<"License"> | string
    revokedAt?: DateTimeNullableFilter<"License"> | Date | string | null
    revocationReason?: StringNullableFilter<"License"> | string | null
    createdAt?: DateTimeFilter<"License"> | Date | string
    updatedAt?: DateTimeFilter<"License"> | Date | string
    client?: XOR<ClientScalarRelationFilter, ClientWhereInput>
    instances?: InstanceListRelationFilter
  }

  export type LicenseOrderByWithRelationInput = {
    id?: SortOrder
    licenseKey?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    issuedAt?: SortOrder
    validFrom?: SortOrder
    validUntil?: SortOrder
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
    features?: SortOrder
    allowedDomains?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    revocationReason?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    client?: ClientOrderByWithRelationInput
    instances?: InstanceOrderByRelationAggregateInput
  }

  export type LicenseWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    licenseKey?: string
    AND?: LicenseWhereInput | LicenseWhereInput[]
    OR?: LicenseWhereInput[]
    NOT?: LicenseWhereInput | LicenseWhereInput[]
    token?: StringFilter<"License"> | string
    clientId?: StringFilter<"License"> | string
    plan?: EnumLicensePlanFilter<"License"> | $Enums.LicensePlan
    status?: EnumLicenseStatusFilter<"License"> | $Enums.LicenseStatus
    issuedAt?: DateTimeFilter<"License"> | Date | string
    validFrom?: DateTimeFilter<"License"> | Date | string
    validUntil?: DateTimeFilter<"License"> | Date | string
    gracePeriodDays?: IntFilter<"License"> | number
    maxItems?: IntFilter<"License"> | number
    maxStorageGb?: IntFilter<"License"> | number
    maxUsers?: IntFilter<"License"> | number
    features?: StringFilter<"License"> | string
    allowedDomains?: StringFilter<"License"> | string
    revokedAt?: DateTimeNullableFilter<"License"> | Date | string | null
    revocationReason?: StringNullableFilter<"License"> | string | null
    createdAt?: DateTimeFilter<"License"> | Date | string
    updatedAt?: DateTimeFilter<"License"> | Date | string
    client?: XOR<ClientScalarRelationFilter, ClientWhereInput>
    instances?: InstanceListRelationFilter
  }, "id" | "licenseKey">

  export type LicenseOrderByWithAggregationInput = {
    id?: SortOrder
    licenseKey?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    issuedAt?: SortOrder
    validFrom?: SortOrder
    validUntil?: SortOrder
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
    features?: SortOrder
    allowedDomains?: SortOrder
    revokedAt?: SortOrderInput | SortOrder
    revocationReason?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: LicenseCountOrderByAggregateInput
    _avg?: LicenseAvgOrderByAggregateInput
    _max?: LicenseMaxOrderByAggregateInput
    _min?: LicenseMinOrderByAggregateInput
    _sum?: LicenseSumOrderByAggregateInput
  }

  export type LicenseScalarWhereWithAggregatesInput = {
    AND?: LicenseScalarWhereWithAggregatesInput | LicenseScalarWhereWithAggregatesInput[]
    OR?: LicenseScalarWhereWithAggregatesInput[]
    NOT?: LicenseScalarWhereWithAggregatesInput | LicenseScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"License"> | string
    licenseKey?: StringWithAggregatesFilter<"License"> | string
    token?: StringWithAggregatesFilter<"License"> | string
    clientId?: StringWithAggregatesFilter<"License"> | string
    plan?: EnumLicensePlanWithAggregatesFilter<"License"> | $Enums.LicensePlan
    status?: EnumLicenseStatusWithAggregatesFilter<"License"> | $Enums.LicenseStatus
    issuedAt?: DateTimeWithAggregatesFilter<"License"> | Date | string
    validFrom?: DateTimeWithAggregatesFilter<"License"> | Date | string
    validUntil?: DateTimeWithAggregatesFilter<"License"> | Date | string
    gracePeriodDays?: IntWithAggregatesFilter<"License"> | number
    maxItems?: IntWithAggregatesFilter<"License"> | number
    maxStorageGb?: IntWithAggregatesFilter<"License"> | number
    maxUsers?: IntWithAggregatesFilter<"License"> | number
    features?: StringWithAggregatesFilter<"License"> | string
    allowedDomains?: StringWithAggregatesFilter<"License"> | string
    revokedAt?: DateTimeNullableWithAggregatesFilter<"License"> | Date | string | null
    revocationReason?: StringNullableWithAggregatesFilter<"License"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"License"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"License"> | Date | string
  }

  export type InstanceWhereInput = {
    AND?: InstanceWhereInput | InstanceWhereInput[]
    OR?: InstanceWhereInput[]
    NOT?: InstanceWhereInput | InstanceWhereInput[]
    id?: StringFilter<"Instance"> | string
    clientId?: StringFilter<"Instance"> | string
    licenseId?: StringFilter<"Instance"> | string
    instanceFingerprint?: StringNullableFilter<"Instance"> | string | null
    hostname?: StringNullableFilter<"Instance"> | string | null
    ipAddress?: StringNullableFilter<"Instance"> | string | null
    appVersion?: StringFilter<"Instance"> | string
    lastHeartbeatAt?: DateTimeNullableFilter<"Instance"> | Date | string | null
    status?: EnumInstanceStatusFilter<"Instance"> | $Enums.InstanceStatus
    createdAt?: DateTimeFilter<"Instance"> | Date | string
    updatedAt?: DateTimeFilter<"Instance"> | Date | string
    client?: XOR<ClientScalarRelationFilter, ClientWhereInput>
    license?: XOR<LicenseScalarRelationFilter, LicenseWhereInput>
    telemetrySnapshots?: TelemetrySnapshotListRelationFilter
  }

  export type InstanceOrderByWithRelationInput = {
    id?: SortOrder
    clientId?: SortOrder
    licenseId?: SortOrder
    instanceFingerprint?: SortOrderInput | SortOrder
    hostname?: SortOrderInput | SortOrder
    ipAddress?: SortOrderInput | SortOrder
    appVersion?: SortOrder
    lastHeartbeatAt?: SortOrderInput | SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    client?: ClientOrderByWithRelationInput
    license?: LicenseOrderByWithRelationInput
    telemetrySnapshots?: TelemetrySnapshotOrderByRelationAggregateInput
  }

  export type InstanceWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: InstanceWhereInput | InstanceWhereInput[]
    OR?: InstanceWhereInput[]
    NOT?: InstanceWhereInput | InstanceWhereInput[]
    clientId?: StringFilter<"Instance"> | string
    licenseId?: StringFilter<"Instance"> | string
    instanceFingerprint?: StringNullableFilter<"Instance"> | string | null
    hostname?: StringNullableFilter<"Instance"> | string | null
    ipAddress?: StringNullableFilter<"Instance"> | string | null
    appVersion?: StringFilter<"Instance"> | string
    lastHeartbeatAt?: DateTimeNullableFilter<"Instance"> | Date | string | null
    status?: EnumInstanceStatusFilter<"Instance"> | $Enums.InstanceStatus
    createdAt?: DateTimeFilter<"Instance"> | Date | string
    updatedAt?: DateTimeFilter<"Instance"> | Date | string
    client?: XOR<ClientScalarRelationFilter, ClientWhereInput>
    license?: XOR<LicenseScalarRelationFilter, LicenseWhereInput>
    telemetrySnapshots?: TelemetrySnapshotListRelationFilter
  }, "id">

  export type InstanceOrderByWithAggregationInput = {
    id?: SortOrder
    clientId?: SortOrder
    licenseId?: SortOrder
    instanceFingerprint?: SortOrderInput | SortOrder
    hostname?: SortOrderInput | SortOrder
    ipAddress?: SortOrderInput | SortOrder
    appVersion?: SortOrder
    lastHeartbeatAt?: SortOrderInput | SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
    _count?: InstanceCountOrderByAggregateInput
    _max?: InstanceMaxOrderByAggregateInput
    _min?: InstanceMinOrderByAggregateInput
  }

  export type InstanceScalarWhereWithAggregatesInput = {
    AND?: InstanceScalarWhereWithAggregatesInput | InstanceScalarWhereWithAggregatesInput[]
    OR?: InstanceScalarWhereWithAggregatesInput[]
    NOT?: InstanceScalarWhereWithAggregatesInput | InstanceScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Instance"> | string
    clientId?: StringWithAggregatesFilter<"Instance"> | string
    licenseId?: StringWithAggregatesFilter<"Instance"> | string
    instanceFingerprint?: StringNullableWithAggregatesFilter<"Instance"> | string | null
    hostname?: StringNullableWithAggregatesFilter<"Instance"> | string | null
    ipAddress?: StringNullableWithAggregatesFilter<"Instance"> | string | null
    appVersion?: StringWithAggregatesFilter<"Instance"> | string
    lastHeartbeatAt?: DateTimeNullableWithAggregatesFilter<"Instance"> | Date | string | null
    status?: EnumInstanceStatusWithAggregatesFilter<"Instance"> | $Enums.InstanceStatus
    createdAt?: DateTimeWithAggregatesFilter<"Instance"> | Date | string
    updatedAt?: DateTimeWithAggregatesFilter<"Instance"> | Date | string
  }

  export type TelemetrySnapshotWhereInput = {
    AND?: TelemetrySnapshotWhereInput | TelemetrySnapshotWhereInput[]
    OR?: TelemetrySnapshotWhereInput[]
    NOT?: TelemetrySnapshotWhereInput | TelemetrySnapshotWhereInput[]
    id?: StringFilter<"TelemetrySnapshot"> | string
    instanceId?: StringFilter<"TelemetrySnapshot"> | string
    appVersion?: StringFilter<"TelemetrySnapshot"> | string
    itemCount?: IntFilter<"TelemetrySnapshot"> | number
    groupCount?: IntFilter<"TelemetrySnapshot"> | number
    collectionCount?: IntFilter<"TelemetrySnapshot"> | number
    storageBytes?: BigIntFilter<"TelemetrySnapshot"> | bigint | number
    userCount?: IntFilter<"TelemetrySnapshot"> | number
    dbHealthy?: BoolFilter<"TelemetrySnapshot"> | boolean
    storageHealthy?: BoolFilter<"TelemetrySnapshot"> | boolean
    ocrJobsPending?: IntFilter<"TelemetrySnapshot"> | number
    systemUptimeSeconds?: IntFilter<"TelemetrySnapshot"> | number
    rawPayload?: StringNullableFilter<"TelemetrySnapshot"> | string | null
    createdAt?: DateTimeFilter<"TelemetrySnapshot"> | Date | string
    instance?: XOR<InstanceScalarRelationFilter, InstanceWhereInput>
  }

  export type TelemetrySnapshotOrderByWithRelationInput = {
    id?: SortOrder
    instanceId?: SortOrder
    appVersion?: SortOrder
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    dbHealthy?: SortOrder
    storageHealthy?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
    rawPayload?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    instance?: InstanceOrderByWithRelationInput
  }

  export type TelemetrySnapshotWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: TelemetrySnapshotWhereInput | TelemetrySnapshotWhereInput[]
    OR?: TelemetrySnapshotWhereInput[]
    NOT?: TelemetrySnapshotWhereInput | TelemetrySnapshotWhereInput[]
    instanceId?: StringFilter<"TelemetrySnapshot"> | string
    appVersion?: StringFilter<"TelemetrySnapshot"> | string
    itemCount?: IntFilter<"TelemetrySnapshot"> | number
    groupCount?: IntFilter<"TelemetrySnapshot"> | number
    collectionCount?: IntFilter<"TelemetrySnapshot"> | number
    storageBytes?: BigIntFilter<"TelemetrySnapshot"> | bigint | number
    userCount?: IntFilter<"TelemetrySnapshot"> | number
    dbHealthy?: BoolFilter<"TelemetrySnapshot"> | boolean
    storageHealthy?: BoolFilter<"TelemetrySnapshot"> | boolean
    ocrJobsPending?: IntFilter<"TelemetrySnapshot"> | number
    systemUptimeSeconds?: IntFilter<"TelemetrySnapshot"> | number
    rawPayload?: StringNullableFilter<"TelemetrySnapshot"> | string | null
    createdAt?: DateTimeFilter<"TelemetrySnapshot"> | Date | string
    instance?: XOR<InstanceScalarRelationFilter, InstanceWhereInput>
  }, "id">

  export type TelemetrySnapshotOrderByWithAggregationInput = {
    id?: SortOrder
    instanceId?: SortOrder
    appVersion?: SortOrder
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    dbHealthy?: SortOrder
    storageHealthy?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
    rawPayload?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: TelemetrySnapshotCountOrderByAggregateInput
    _avg?: TelemetrySnapshotAvgOrderByAggregateInput
    _max?: TelemetrySnapshotMaxOrderByAggregateInput
    _min?: TelemetrySnapshotMinOrderByAggregateInput
    _sum?: TelemetrySnapshotSumOrderByAggregateInput
  }

  export type TelemetrySnapshotScalarWhereWithAggregatesInput = {
    AND?: TelemetrySnapshotScalarWhereWithAggregatesInput | TelemetrySnapshotScalarWhereWithAggregatesInput[]
    OR?: TelemetrySnapshotScalarWhereWithAggregatesInput[]
    NOT?: TelemetrySnapshotScalarWhereWithAggregatesInput | TelemetrySnapshotScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"TelemetrySnapshot"> | string
    instanceId?: StringWithAggregatesFilter<"TelemetrySnapshot"> | string
    appVersion?: StringWithAggregatesFilter<"TelemetrySnapshot"> | string
    itemCount?: IntWithAggregatesFilter<"TelemetrySnapshot"> | number
    groupCount?: IntWithAggregatesFilter<"TelemetrySnapshot"> | number
    collectionCount?: IntWithAggregatesFilter<"TelemetrySnapshot"> | number
    storageBytes?: BigIntWithAggregatesFilter<"TelemetrySnapshot"> | bigint | number
    userCount?: IntWithAggregatesFilter<"TelemetrySnapshot"> | number
    dbHealthy?: BoolWithAggregatesFilter<"TelemetrySnapshot"> | boolean
    storageHealthy?: BoolWithAggregatesFilter<"TelemetrySnapshot"> | boolean
    ocrJobsPending?: IntWithAggregatesFilter<"TelemetrySnapshot"> | number
    systemUptimeSeconds?: IntWithAggregatesFilter<"TelemetrySnapshot"> | number
    rawPayload?: StringNullableWithAggregatesFilter<"TelemetrySnapshot"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"TelemetrySnapshot"> | Date | string
  }

  export type ReleaseWhereInput = {
    AND?: ReleaseWhereInput | ReleaseWhereInput[]
    OR?: ReleaseWhereInput[]
    NOT?: ReleaseWhereInput | ReleaseWhereInput[]
    id?: StringFilter<"Release"> | string
    version?: StringFilter<"Release"> | string
    channel?: EnumReleaseChannelFilter<"Release"> | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityFilter<"Release"> | $Enums.ReleaseCriticality
    releaseNotes?: StringFilter<"Release"> | string
    minDbVersion?: StringNullableFilter<"Release"> | string | null
    downloadUrl?: StringNullableFilter<"Release"> | string | null
    checksumSha256?: StringNullableFilter<"Release"> | string | null
    publishedAt?: DateTimeFilter<"Release"> | Date | string
    createdAt?: DateTimeFilter<"Release"> | Date | string
  }

  export type ReleaseOrderByWithRelationInput = {
    id?: SortOrder
    version?: SortOrder
    channel?: SortOrder
    criticality?: SortOrder
    releaseNotes?: SortOrder
    minDbVersion?: SortOrderInput | SortOrder
    downloadUrl?: SortOrderInput | SortOrder
    checksumSha256?: SortOrderInput | SortOrder
    publishedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type ReleaseWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    version?: string
    AND?: ReleaseWhereInput | ReleaseWhereInput[]
    OR?: ReleaseWhereInput[]
    NOT?: ReleaseWhereInput | ReleaseWhereInput[]
    channel?: EnumReleaseChannelFilter<"Release"> | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityFilter<"Release"> | $Enums.ReleaseCriticality
    releaseNotes?: StringFilter<"Release"> | string
    minDbVersion?: StringNullableFilter<"Release"> | string | null
    downloadUrl?: StringNullableFilter<"Release"> | string | null
    checksumSha256?: StringNullableFilter<"Release"> | string | null
    publishedAt?: DateTimeFilter<"Release"> | Date | string
    createdAt?: DateTimeFilter<"Release"> | Date | string
  }, "id" | "version">

  export type ReleaseOrderByWithAggregationInput = {
    id?: SortOrder
    version?: SortOrder
    channel?: SortOrder
    criticality?: SortOrder
    releaseNotes?: SortOrder
    minDbVersion?: SortOrderInput | SortOrder
    downloadUrl?: SortOrderInput | SortOrder
    checksumSha256?: SortOrderInput | SortOrder
    publishedAt?: SortOrder
    createdAt?: SortOrder
    _count?: ReleaseCountOrderByAggregateInput
    _max?: ReleaseMaxOrderByAggregateInput
    _min?: ReleaseMinOrderByAggregateInput
  }

  export type ReleaseScalarWhereWithAggregatesInput = {
    AND?: ReleaseScalarWhereWithAggregatesInput | ReleaseScalarWhereWithAggregatesInput[]
    OR?: ReleaseScalarWhereWithAggregatesInput[]
    NOT?: ReleaseScalarWhereWithAggregatesInput | ReleaseScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"Release"> | string
    version?: StringWithAggregatesFilter<"Release"> | string
    channel?: EnumReleaseChannelWithAggregatesFilter<"Release"> | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityWithAggregatesFilter<"Release"> | $Enums.ReleaseCriticality
    releaseNotes?: StringWithAggregatesFilter<"Release"> | string
    minDbVersion?: StringNullableWithAggregatesFilter<"Release"> | string | null
    downloadUrl?: StringNullableWithAggregatesFilter<"Release"> | string | null
    checksumSha256?: StringNullableWithAggregatesFilter<"Release"> | string | null
    publishedAt?: DateTimeWithAggregatesFilter<"Release"> | Date | string
    createdAt?: DateTimeWithAggregatesFilter<"Release"> | Date | string
  }

  export type ControlAuditLogWhereInput = {
    AND?: ControlAuditLogWhereInput | ControlAuditLogWhereInput[]
    OR?: ControlAuditLogWhereInput[]
    NOT?: ControlAuditLogWhereInput | ControlAuditLogWhereInput[]
    id?: StringFilter<"ControlAuditLog"> | string
    action?: StringFilter<"ControlAuditLog"> | string
    operatorEmail?: StringNullableFilter<"ControlAuditLog"> | string | null
    entityType?: StringFilter<"ControlAuditLog"> | string
    entityId?: StringFilter<"ControlAuditLog"> | string
    details?: StringNullableFilter<"ControlAuditLog"> | string | null
    ipAddress?: StringNullableFilter<"ControlAuditLog"> | string | null
    createdAt?: DateTimeFilter<"ControlAuditLog"> | Date | string
  }

  export type ControlAuditLogOrderByWithRelationInput = {
    id?: SortOrder
    action?: SortOrder
    operatorEmail?: SortOrderInput | SortOrder
    entityType?: SortOrder
    entityId?: SortOrder
    details?: SortOrderInput | SortOrder
    ipAddress?: SortOrderInput | SortOrder
    createdAt?: SortOrder
  }

  export type ControlAuditLogWhereUniqueInput = Prisma.AtLeast<{
    id?: string
    AND?: ControlAuditLogWhereInput | ControlAuditLogWhereInput[]
    OR?: ControlAuditLogWhereInput[]
    NOT?: ControlAuditLogWhereInput | ControlAuditLogWhereInput[]
    action?: StringFilter<"ControlAuditLog"> | string
    operatorEmail?: StringNullableFilter<"ControlAuditLog"> | string | null
    entityType?: StringFilter<"ControlAuditLog"> | string
    entityId?: StringFilter<"ControlAuditLog"> | string
    details?: StringNullableFilter<"ControlAuditLog"> | string | null
    ipAddress?: StringNullableFilter<"ControlAuditLog"> | string | null
    createdAt?: DateTimeFilter<"ControlAuditLog"> | Date | string
  }, "id">

  export type ControlAuditLogOrderByWithAggregationInput = {
    id?: SortOrder
    action?: SortOrder
    operatorEmail?: SortOrderInput | SortOrder
    entityType?: SortOrder
    entityId?: SortOrder
    details?: SortOrderInput | SortOrder
    ipAddress?: SortOrderInput | SortOrder
    createdAt?: SortOrder
    _count?: ControlAuditLogCountOrderByAggregateInput
    _max?: ControlAuditLogMaxOrderByAggregateInput
    _min?: ControlAuditLogMinOrderByAggregateInput
  }

  export type ControlAuditLogScalarWhereWithAggregatesInput = {
    AND?: ControlAuditLogScalarWhereWithAggregatesInput | ControlAuditLogScalarWhereWithAggregatesInput[]
    OR?: ControlAuditLogScalarWhereWithAggregatesInput[]
    NOT?: ControlAuditLogScalarWhereWithAggregatesInput | ControlAuditLogScalarWhereWithAggregatesInput[]
    id?: StringWithAggregatesFilter<"ControlAuditLog"> | string
    action?: StringWithAggregatesFilter<"ControlAuditLog"> | string
    operatorEmail?: StringNullableWithAggregatesFilter<"ControlAuditLog"> | string | null
    entityType?: StringWithAggregatesFilter<"ControlAuditLog"> | string
    entityId?: StringWithAggregatesFilter<"ControlAuditLog"> | string
    details?: StringNullableWithAggregatesFilter<"ControlAuditLog"> | string | null
    ipAddress?: StringNullableWithAggregatesFilter<"ControlAuditLog"> | string | null
    createdAt?: DateTimeWithAggregatesFilter<"ControlAuditLog"> | Date | string
  }

  export type ClientCreateInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    licenses?: LicenseCreateNestedManyWithoutClientInput
    instances?: InstanceCreateNestedManyWithoutClientInput
  }

  export type ClientUncheckedCreateInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    licenses?: LicenseUncheckedCreateNestedManyWithoutClientInput
    instances?: InstanceUncheckedCreateNestedManyWithoutClientInput
  }

  export type ClientUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    licenses?: LicenseUpdateManyWithoutClientNestedInput
    instances?: InstanceUpdateManyWithoutClientNestedInput
  }

  export type ClientUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    licenses?: LicenseUncheckedUpdateManyWithoutClientNestedInput
    instances?: InstanceUncheckedUpdateManyWithoutClientNestedInput
  }

  export type ClientCreateManyInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type ClientUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ClientUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type LicenseCreateInput = {
    id?: string
    licenseKey: string
    token: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    client: ClientCreateNestedOneWithoutLicensesInput
    instances?: InstanceCreateNestedManyWithoutLicenseInput
  }

  export type LicenseUncheckedCreateInput = {
    id?: string
    licenseKey: string
    token: string
    clientId: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    instances?: InstanceUncheckedCreateNestedManyWithoutLicenseInput
  }

  export type LicenseUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    client?: ClientUpdateOneRequiredWithoutLicensesNestedInput
    instances?: InstanceUpdateManyWithoutLicenseNestedInput
  }

  export type LicenseUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    instances?: InstanceUncheckedUpdateManyWithoutLicenseNestedInput
  }

  export type LicenseCreateManyInput = {
    id?: string
    licenseKey: string
    token: string
    clientId: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type LicenseUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type LicenseUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type InstanceCreateInput = {
    id?: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    client: ClientCreateNestedOneWithoutInstancesInput
    license: LicenseCreateNestedOneWithoutInstancesInput
    telemetrySnapshots?: TelemetrySnapshotCreateNestedManyWithoutInstanceInput
  }

  export type InstanceUncheckedCreateInput = {
    id?: string
    clientId: string
    licenseId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    telemetrySnapshots?: TelemetrySnapshotUncheckedCreateNestedManyWithoutInstanceInput
  }

  export type InstanceUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    client?: ClientUpdateOneRequiredWithoutInstancesNestedInput
    license?: LicenseUpdateOneRequiredWithoutInstancesNestedInput
    telemetrySnapshots?: TelemetrySnapshotUpdateManyWithoutInstanceNestedInput
  }

  export type InstanceUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    telemetrySnapshots?: TelemetrySnapshotUncheckedUpdateManyWithoutInstanceNestedInput
  }

  export type InstanceCreateManyInput = {
    id?: string
    clientId: string
    licenseId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type InstanceUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type InstanceUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotCreateInput = {
    id?: string
    appVersion: string
    itemCount?: number
    groupCount?: number
    collectionCount?: number
    storageBytes?: bigint | number
    userCount?: number
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: number
    systemUptimeSeconds?: number
    rawPayload?: string | null
    createdAt?: Date | string
    instance: InstanceCreateNestedOneWithoutTelemetrySnapshotsInput
  }

  export type TelemetrySnapshotUncheckedCreateInput = {
    id?: string
    instanceId: string
    appVersion: string
    itemCount?: number
    groupCount?: number
    collectionCount?: number
    storageBytes?: bigint | number
    userCount?: number
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: number
    systemUptimeSeconds?: number
    rawPayload?: string | null
    createdAt?: Date | string
  }

  export type TelemetrySnapshotUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    instance?: InstanceUpdateOneRequiredWithoutTelemetrySnapshotsNestedInput
  }

  export type TelemetrySnapshotUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceId?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotCreateManyInput = {
    id?: string
    instanceId: string
    appVersion: string
    itemCount?: number
    groupCount?: number
    collectionCount?: number
    storageBytes?: bigint | number
    userCount?: number
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: number
    systemUptimeSeconds?: number
    rawPayload?: string | null
    createdAt?: Date | string
  }

  export type TelemetrySnapshotUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceId?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReleaseCreateInput = {
    id?: string
    version: string
    channel?: $Enums.ReleaseChannel
    criticality?: $Enums.ReleaseCriticality
    releaseNotes: string
    minDbVersion?: string | null
    downloadUrl?: string | null
    checksumSha256?: string | null
    publishedAt?: Date | string
    createdAt?: Date | string
  }

  export type ReleaseUncheckedCreateInput = {
    id?: string
    version: string
    channel?: $Enums.ReleaseChannel
    criticality?: $Enums.ReleaseCriticality
    releaseNotes: string
    minDbVersion?: string | null
    downloadUrl?: string | null
    checksumSha256?: string | null
    publishedAt?: Date | string
    createdAt?: Date | string
  }

  export type ReleaseUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    channel?: EnumReleaseChannelFieldUpdateOperationsInput | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityFieldUpdateOperationsInput | $Enums.ReleaseCriticality
    releaseNotes?: StringFieldUpdateOperationsInput | string
    minDbVersion?: NullableStringFieldUpdateOperationsInput | string | null
    downloadUrl?: NullableStringFieldUpdateOperationsInput | string | null
    checksumSha256?: NullableStringFieldUpdateOperationsInput | string | null
    publishedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReleaseUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    channel?: EnumReleaseChannelFieldUpdateOperationsInput | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityFieldUpdateOperationsInput | $Enums.ReleaseCriticality
    releaseNotes?: StringFieldUpdateOperationsInput | string
    minDbVersion?: NullableStringFieldUpdateOperationsInput | string | null
    downloadUrl?: NullableStringFieldUpdateOperationsInput | string | null
    checksumSha256?: NullableStringFieldUpdateOperationsInput | string | null
    publishedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReleaseCreateManyInput = {
    id?: string
    version: string
    channel?: $Enums.ReleaseChannel
    criticality?: $Enums.ReleaseCriticality
    releaseNotes: string
    minDbVersion?: string | null
    downloadUrl?: string | null
    checksumSha256?: string | null
    publishedAt?: Date | string
    createdAt?: Date | string
  }

  export type ReleaseUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    channel?: EnumReleaseChannelFieldUpdateOperationsInput | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityFieldUpdateOperationsInput | $Enums.ReleaseCriticality
    releaseNotes?: StringFieldUpdateOperationsInput | string
    minDbVersion?: NullableStringFieldUpdateOperationsInput | string | null
    downloadUrl?: NullableStringFieldUpdateOperationsInput | string | null
    checksumSha256?: NullableStringFieldUpdateOperationsInput | string | null
    publishedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ReleaseUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    version?: StringFieldUpdateOperationsInput | string
    channel?: EnumReleaseChannelFieldUpdateOperationsInput | $Enums.ReleaseChannel
    criticality?: EnumReleaseCriticalityFieldUpdateOperationsInput | $Enums.ReleaseCriticality
    releaseNotes?: StringFieldUpdateOperationsInput | string
    minDbVersion?: NullableStringFieldUpdateOperationsInput | string | null
    downloadUrl?: NullableStringFieldUpdateOperationsInput | string | null
    checksumSha256?: NullableStringFieldUpdateOperationsInput | string | null
    publishedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ControlAuditLogCreateInput = {
    id?: string
    action: string
    operatorEmail?: string | null
    entityType: string
    entityId: string
    details?: string | null
    ipAddress?: string | null
    createdAt?: Date | string
  }

  export type ControlAuditLogUncheckedCreateInput = {
    id?: string
    action: string
    operatorEmail?: string | null
    entityType: string
    entityId: string
    details?: string | null
    ipAddress?: string | null
    createdAt?: Date | string
  }

  export type ControlAuditLogUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    entityType?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ControlAuditLogUncheckedUpdateInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    entityType?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ControlAuditLogCreateManyInput = {
    id?: string
    action: string
    operatorEmail?: string | null
    entityType: string
    entityId: string
    details?: string | null
    ipAddress?: string | null
    createdAt?: Date | string
  }

  export type ControlAuditLogUpdateManyMutationInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    entityType?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type ControlAuditLogUncheckedUpdateManyInput = {
    id?: StringFieldUpdateOperationsInput | string
    action?: StringFieldUpdateOperationsInput | string
    operatorEmail?: NullableStringFieldUpdateOperationsInput | string | null
    entityType?: StringFieldUpdateOperationsInput | string
    entityId?: StringFieldUpdateOperationsInput | string
    details?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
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

  export type EnumLicensePlanFilter<$PrismaModel = never> = {
    equals?: $Enums.LicensePlan | EnumLicensePlanFieldRefInput<$PrismaModel>
    in?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    not?: NestedEnumLicensePlanFilter<$PrismaModel> | $Enums.LicensePlan
  }

  export type EnumClientStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.ClientStatus | EnumClientStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumClientStatusFilter<$PrismaModel> | $Enums.ClientStatus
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

  export type LicenseListRelationFilter = {
    every?: LicenseWhereInput
    some?: LicenseWhereInput
    none?: LicenseWhereInput
  }

  export type InstanceListRelationFilter = {
    every?: InstanceWhereInput
    some?: InstanceWhereInput
    none?: InstanceWhereInput
  }

  export type SortOrderInput = {
    sort: SortOrder
    nulls?: NullsOrder
  }

  export type LicenseOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type InstanceOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type ClientCountOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    document?: SortOrder
    contactName?: SortOrder
    contactEmail?: SortOrder
    contactPhone?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    notes?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ClientMaxOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    document?: SortOrder
    contactName?: SortOrder
    contactEmail?: SortOrder
    contactPhone?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    notes?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type ClientMinOrderByAggregateInput = {
    id?: SortOrder
    name?: SortOrder
    slug?: SortOrder
    document?: SortOrder
    contactName?: SortOrder
    contactEmail?: SortOrder
    contactPhone?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    notes?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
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

  export type EnumLicensePlanWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.LicensePlan | EnumLicensePlanFieldRefInput<$PrismaModel>
    in?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    not?: NestedEnumLicensePlanWithAggregatesFilter<$PrismaModel> | $Enums.LicensePlan
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumLicensePlanFilter<$PrismaModel>
    _max?: NestedEnumLicensePlanFilter<$PrismaModel>
  }

  export type EnumClientStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ClientStatus | EnumClientStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumClientStatusWithAggregatesFilter<$PrismaModel> | $Enums.ClientStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumClientStatusFilter<$PrismaModel>
    _max?: NestedEnumClientStatusFilter<$PrismaModel>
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

  export type EnumLicenseStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.LicenseStatus | EnumLicenseStatusFieldRefInput<$PrismaModel>
    in?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumLicenseStatusFilter<$PrismaModel> | $Enums.LicenseStatus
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

  export type ClientScalarRelationFilter = {
    is?: ClientWhereInput
    isNot?: ClientWhereInput
  }

  export type LicenseCountOrderByAggregateInput = {
    id?: SortOrder
    licenseKey?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    issuedAt?: SortOrder
    validFrom?: SortOrder
    validUntil?: SortOrder
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
    features?: SortOrder
    allowedDomains?: SortOrder
    revokedAt?: SortOrder
    revocationReason?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type LicenseAvgOrderByAggregateInput = {
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
  }

  export type LicenseMaxOrderByAggregateInput = {
    id?: SortOrder
    licenseKey?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    issuedAt?: SortOrder
    validFrom?: SortOrder
    validUntil?: SortOrder
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
    features?: SortOrder
    allowedDomains?: SortOrder
    revokedAt?: SortOrder
    revocationReason?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type LicenseMinOrderByAggregateInput = {
    id?: SortOrder
    licenseKey?: SortOrder
    token?: SortOrder
    clientId?: SortOrder
    plan?: SortOrder
    status?: SortOrder
    issuedAt?: SortOrder
    validFrom?: SortOrder
    validUntil?: SortOrder
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
    features?: SortOrder
    allowedDomains?: SortOrder
    revokedAt?: SortOrder
    revocationReason?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type LicenseSumOrderByAggregateInput = {
    gracePeriodDays?: SortOrder
    maxItems?: SortOrder
    maxStorageGb?: SortOrder
    maxUsers?: SortOrder
  }

  export type EnumLicenseStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.LicenseStatus | EnumLicenseStatusFieldRefInput<$PrismaModel>
    in?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumLicenseStatusWithAggregatesFilter<$PrismaModel> | $Enums.LicenseStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumLicenseStatusFilter<$PrismaModel>
    _max?: NestedEnumLicenseStatusFilter<$PrismaModel>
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

  export type EnumInstanceStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.InstanceStatus | EnumInstanceStatusFieldRefInput<$PrismaModel>
    in?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumInstanceStatusFilter<$PrismaModel> | $Enums.InstanceStatus
  }

  export type LicenseScalarRelationFilter = {
    is?: LicenseWhereInput
    isNot?: LicenseWhereInput
  }

  export type TelemetrySnapshotListRelationFilter = {
    every?: TelemetrySnapshotWhereInput
    some?: TelemetrySnapshotWhereInput
    none?: TelemetrySnapshotWhereInput
  }

  export type TelemetrySnapshotOrderByRelationAggregateInput = {
    _count?: SortOrder
  }

  export type InstanceCountOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    licenseId?: SortOrder
    instanceFingerprint?: SortOrder
    hostname?: SortOrder
    ipAddress?: SortOrder
    appVersion?: SortOrder
    lastHeartbeatAt?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type InstanceMaxOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    licenseId?: SortOrder
    instanceFingerprint?: SortOrder
    hostname?: SortOrder
    ipAddress?: SortOrder
    appVersion?: SortOrder
    lastHeartbeatAt?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type InstanceMinOrderByAggregateInput = {
    id?: SortOrder
    clientId?: SortOrder
    licenseId?: SortOrder
    instanceFingerprint?: SortOrder
    hostname?: SortOrder
    ipAddress?: SortOrder
    appVersion?: SortOrder
    lastHeartbeatAt?: SortOrder
    status?: SortOrder
    createdAt?: SortOrder
    updatedAt?: SortOrder
  }

  export type EnumInstanceStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.InstanceStatus | EnumInstanceStatusFieldRefInput<$PrismaModel>
    in?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumInstanceStatusWithAggregatesFilter<$PrismaModel> | $Enums.InstanceStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumInstanceStatusFilter<$PrismaModel>
    _max?: NestedEnumInstanceStatusFilter<$PrismaModel>
  }

  export type BigIntFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntFilter<$PrismaModel> | bigint | number
  }

  export type BoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type InstanceScalarRelationFilter = {
    is?: InstanceWhereInput
    isNot?: InstanceWhereInput
  }

  export type TelemetrySnapshotCountOrderByAggregateInput = {
    id?: SortOrder
    instanceId?: SortOrder
    appVersion?: SortOrder
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    dbHealthy?: SortOrder
    storageHealthy?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
    rawPayload?: SortOrder
    createdAt?: SortOrder
  }

  export type TelemetrySnapshotAvgOrderByAggregateInput = {
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
  }

  export type TelemetrySnapshotMaxOrderByAggregateInput = {
    id?: SortOrder
    instanceId?: SortOrder
    appVersion?: SortOrder
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    dbHealthy?: SortOrder
    storageHealthy?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
    rawPayload?: SortOrder
    createdAt?: SortOrder
  }

  export type TelemetrySnapshotMinOrderByAggregateInput = {
    id?: SortOrder
    instanceId?: SortOrder
    appVersion?: SortOrder
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    dbHealthy?: SortOrder
    storageHealthy?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
    rawPayload?: SortOrder
    createdAt?: SortOrder
  }

  export type TelemetrySnapshotSumOrderByAggregateInput = {
    itemCount?: SortOrder
    groupCount?: SortOrder
    collectionCount?: SortOrder
    storageBytes?: SortOrder
    userCount?: SortOrder
    ocrJobsPending?: SortOrder
    systemUptimeSeconds?: SortOrder
  }

  export type BigIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntWithAggregatesFilter<$PrismaModel> | bigint | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedBigIntFilter<$PrismaModel>
    _min?: NestedBigIntFilter<$PrismaModel>
    _max?: NestedBigIntFilter<$PrismaModel>
  }

  export type BoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type EnumReleaseChannelFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseChannel | EnumReleaseChannelFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseChannelFilter<$PrismaModel> | $Enums.ReleaseChannel
  }

  export type EnumReleaseCriticalityFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseCriticality | EnumReleaseCriticalityFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseCriticalityFilter<$PrismaModel> | $Enums.ReleaseCriticality
  }

  export type ReleaseCountOrderByAggregateInput = {
    id?: SortOrder
    version?: SortOrder
    channel?: SortOrder
    criticality?: SortOrder
    releaseNotes?: SortOrder
    minDbVersion?: SortOrder
    downloadUrl?: SortOrder
    checksumSha256?: SortOrder
    publishedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type ReleaseMaxOrderByAggregateInput = {
    id?: SortOrder
    version?: SortOrder
    channel?: SortOrder
    criticality?: SortOrder
    releaseNotes?: SortOrder
    minDbVersion?: SortOrder
    downloadUrl?: SortOrder
    checksumSha256?: SortOrder
    publishedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type ReleaseMinOrderByAggregateInput = {
    id?: SortOrder
    version?: SortOrder
    channel?: SortOrder
    criticality?: SortOrder
    releaseNotes?: SortOrder
    minDbVersion?: SortOrder
    downloadUrl?: SortOrder
    checksumSha256?: SortOrder
    publishedAt?: SortOrder
    createdAt?: SortOrder
  }

  export type EnumReleaseChannelWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseChannel | EnumReleaseChannelFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseChannelWithAggregatesFilter<$PrismaModel> | $Enums.ReleaseChannel
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumReleaseChannelFilter<$PrismaModel>
    _max?: NestedEnumReleaseChannelFilter<$PrismaModel>
  }

  export type EnumReleaseCriticalityWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseCriticality | EnumReleaseCriticalityFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseCriticalityWithAggregatesFilter<$PrismaModel> | $Enums.ReleaseCriticality
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumReleaseCriticalityFilter<$PrismaModel>
    _max?: NestedEnumReleaseCriticalityFilter<$PrismaModel>
  }

  export type ControlAuditLogCountOrderByAggregateInput = {
    id?: SortOrder
    action?: SortOrder
    operatorEmail?: SortOrder
    entityType?: SortOrder
    entityId?: SortOrder
    details?: SortOrder
    ipAddress?: SortOrder
    createdAt?: SortOrder
  }

  export type ControlAuditLogMaxOrderByAggregateInput = {
    id?: SortOrder
    action?: SortOrder
    operatorEmail?: SortOrder
    entityType?: SortOrder
    entityId?: SortOrder
    details?: SortOrder
    ipAddress?: SortOrder
    createdAt?: SortOrder
  }

  export type ControlAuditLogMinOrderByAggregateInput = {
    id?: SortOrder
    action?: SortOrder
    operatorEmail?: SortOrder
    entityType?: SortOrder
    entityId?: SortOrder
    details?: SortOrder
    ipAddress?: SortOrder
    createdAt?: SortOrder
  }

  export type LicenseCreateNestedManyWithoutClientInput = {
    create?: XOR<LicenseCreateWithoutClientInput, LicenseUncheckedCreateWithoutClientInput> | LicenseCreateWithoutClientInput[] | LicenseUncheckedCreateWithoutClientInput[]
    connectOrCreate?: LicenseCreateOrConnectWithoutClientInput | LicenseCreateOrConnectWithoutClientInput[]
    createMany?: LicenseCreateManyClientInputEnvelope
    connect?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
  }

  export type InstanceCreateNestedManyWithoutClientInput = {
    create?: XOR<InstanceCreateWithoutClientInput, InstanceUncheckedCreateWithoutClientInput> | InstanceCreateWithoutClientInput[] | InstanceUncheckedCreateWithoutClientInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutClientInput | InstanceCreateOrConnectWithoutClientInput[]
    createMany?: InstanceCreateManyClientInputEnvelope
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
  }

  export type LicenseUncheckedCreateNestedManyWithoutClientInput = {
    create?: XOR<LicenseCreateWithoutClientInput, LicenseUncheckedCreateWithoutClientInput> | LicenseCreateWithoutClientInput[] | LicenseUncheckedCreateWithoutClientInput[]
    connectOrCreate?: LicenseCreateOrConnectWithoutClientInput | LicenseCreateOrConnectWithoutClientInput[]
    createMany?: LicenseCreateManyClientInputEnvelope
    connect?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
  }

  export type InstanceUncheckedCreateNestedManyWithoutClientInput = {
    create?: XOR<InstanceCreateWithoutClientInput, InstanceUncheckedCreateWithoutClientInput> | InstanceCreateWithoutClientInput[] | InstanceUncheckedCreateWithoutClientInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutClientInput | InstanceCreateOrConnectWithoutClientInput[]
    createMany?: InstanceCreateManyClientInputEnvelope
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
  }

  export type StringFieldUpdateOperationsInput = {
    set?: string
  }

  export type NullableStringFieldUpdateOperationsInput = {
    set?: string | null
  }

  export type EnumLicensePlanFieldUpdateOperationsInput = {
    set?: $Enums.LicensePlan
  }

  export type EnumClientStatusFieldUpdateOperationsInput = {
    set?: $Enums.ClientStatus
  }

  export type DateTimeFieldUpdateOperationsInput = {
    set?: Date | string
  }

  export type LicenseUpdateManyWithoutClientNestedInput = {
    create?: XOR<LicenseCreateWithoutClientInput, LicenseUncheckedCreateWithoutClientInput> | LicenseCreateWithoutClientInput[] | LicenseUncheckedCreateWithoutClientInput[]
    connectOrCreate?: LicenseCreateOrConnectWithoutClientInput | LicenseCreateOrConnectWithoutClientInput[]
    upsert?: LicenseUpsertWithWhereUniqueWithoutClientInput | LicenseUpsertWithWhereUniqueWithoutClientInput[]
    createMany?: LicenseCreateManyClientInputEnvelope
    set?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    disconnect?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    delete?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    connect?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    update?: LicenseUpdateWithWhereUniqueWithoutClientInput | LicenseUpdateWithWhereUniqueWithoutClientInput[]
    updateMany?: LicenseUpdateManyWithWhereWithoutClientInput | LicenseUpdateManyWithWhereWithoutClientInput[]
    deleteMany?: LicenseScalarWhereInput | LicenseScalarWhereInput[]
  }

  export type InstanceUpdateManyWithoutClientNestedInput = {
    create?: XOR<InstanceCreateWithoutClientInput, InstanceUncheckedCreateWithoutClientInput> | InstanceCreateWithoutClientInput[] | InstanceUncheckedCreateWithoutClientInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutClientInput | InstanceCreateOrConnectWithoutClientInput[]
    upsert?: InstanceUpsertWithWhereUniqueWithoutClientInput | InstanceUpsertWithWhereUniqueWithoutClientInput[]
    createMany?: InstanceCreateManyClientInputEnvelope
    set?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    disconnect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    delete?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    update?: InstanceUpdateWithWhereUniqueWithoutClientInput | InstanceUpdateWithWhereUniqueWithoutClientInput[]
    updateMany?: InstanceUpdateManyWithWhereWithoutClientInput | InstanceUpdateManyWithWhereWithoutClientInput[]
    deleteMany?: InstanceScalarWhereInput | InstanceScalarWhereInput[]
  }

  export type LicenseUncheckedUpdateManyWithoutClientNestedInput = {
    create?: XOR<LicenseCreateWithoutClientInput, LicenseUncheckedCreateWithoutClientInput> | LicenseCreateWithoutClientInput[] | LicenseUncheckedCreateWithoutClientInput[]
    connectOrCreate?: LicenseCreateOrConnectWithoutClientInput | LicenseCreateOrConnectWithoutClientInput[]
    upsert?: LicenseUpsertWithWhereUniqueWithoutClientInput | LicenseUpsertWithWhereUniqueWithoutClientInput[]
    createMany?: LicenseCreateManyClientInputEnvelope
    set?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    disconnect?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    delete?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    connect?: LicenseWhereUniqueInput | LicenseWhereUniqueInput[]
    update?: LicenseUpdateWithWhereUniqueWithoutClientInput | LicenseUpdateWithWhereUniqueWithoutClientInput[]
    updateMany?: LicenseUpdateManyWithWhereWithoutClientInput | LicenseUpdateManyWithWhereWithoutClientInput[]
    deleteMany?: LicenseScalarWhereInput | LicenseScalarWhereInput[]
  }

  export type InstanceUncheckedUpdateManyWithoutClientNestedInput = {
    create?: XOR<InstanceCreateWithoutClientInput, InstanceUncheckedCreateWithoutClientInput> | InstanceCreateWithoutClientInput[] | InstanceUncheckedCreateWithoutClientInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutClientInput | InstanceCreateOrConnectWithoutClientInput[]
    upsert?: InstanceUpsertWithWhereUniqueWithoutClientInput | InstanceUpsertWithWhereUniqueWithoutClientInput[]
    createMany?: InstanceCreateManyClientInputEnvelope
    set?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    disconnect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    delete?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    update?: InstanceUpdateWithWhereUniqueWithoutClientInput | InstanceUpdateWithWhereUniqueWithoutClientInput[]
    updateMany?: InstanceUpdateManyWithWhereWithoutClientInput | InstanceUpdateManyWithWhereWithoutClientInput[]
    deleteMany?: InstanceScalarWhereInput | InstanceScalarWhereInput[]
  }

  export type ClientCreateNestedOneWithoutLicensesInput = {
    create?: XOR<ClientCreateWithoutLicensesInput, ClientUncheckedCreateWithoutLicensesInput>
    connectOrCreate?: ClientCreateOrConnectWithoutLicensesInput
    connect?: ClientWhereUniqueInput
  }

  export type InstanceCreateNestedManyWithoutLicenseInput = {
    create?: XOR<InstanceCreateWithoutLicenseInput, InstanceUncheckedCreateWithoutLicenseInput> | InstanceCreateWithoutLicenseInput[] | InstanceUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutLicenseInput | InstanceCreateOrConnectWithoutLicenseInput[]
    createMany?: InstanceCreateManyLicenseInputEnvelope
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
  }

  export type InstanceUncheckedCreateNestedManyWithoutLicenseInput = {
    create?: XOR<InstanceCreateWithoutLicenseInput, InstanceUncheckedCreateWithoutLicenseInput> | InstanceCreateWithoutLicenseInput[] | InstanceUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutLicenseInput | InstanceCreateOrConnectWithoutLicenseInput[]
    createMany?: InstanceCreateManyLicenseInputEnvelope
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
  }

  export type EnumLicenseStatusFieldUpdateOperationsInput = {
    set?: $Enums.LicenseStatus
  }

  export type IntFieldUpdateOperationsInput = {
    set?: number
    increment?: number
    decrement?: number
    multiply?: number
    divide?: number
  }

  export type NullableDateTimeFieldUpdateOperationsInput = {
    set?: Date | string | null
  }

  export type ClientUpdateOneRequiredWithoutLicensesNestedInput = {
    create?: XOR<ClientCreateWithoutLicensesInput, ClientUncheckedCreateWithoutLicensesInput>
    connectOrCreate?: ClientCreateOrConnectWithoutLicensesInput
    upsert?: ClientUpsertWithoutLicensesInput
    connect?: ClientWhereUniqueInput
    update?: XOR<XOR<ClientUpdateToOneWithWhereWithoutLicensesInput, ClientUpdateWithoutLicensesInput>, ClientUncheckedUpdateWithoutLicensesInput>
  }

  export type InstanceUpdateManyWithoutLicenseNestedInput = {
    create?: XOR<InstanceCreateWithoutLicenseInput, InstanceUncheckedCreateWithoutLicenseInput> | InstanceCreateWithoutLicenseInput[] | InstanceUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutLicenseInput | InstanceCreateOrConnectWithoutLicenseInput[]
    upsert?: InstanceUpsertWithWhereUniqueWithoutLicenseInput | InstanceUpsertWithWhereUniqueWithoutLicenseInput[]
    createMany?: InstanceCreateManyLicenseInputEnvelope
    set?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    disconnect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    delete?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    update?: InstanceUpdateWithWhereUniqueWithoutLicenseInput | InstanceUpdateWithWhereUniqueWithoutLicenseInput[]
    updateMany?: InstanceUpdateManyWithWhereWithoutLicenseInput | InstanceUpdateManyWithWhereWithoutLicenseInput[]
    deleteMany?: InstanceScalarWhereInput | InstanceScalarWhereInput[]
  }

  export type InstanceUncheckedUpdateManyWithoutLicenseNestedInput = {
    create?: XOR<InstanceCreateWithoutLicenseInput, InstanceUncheckedCreateWithoutLicenseInput> | InstanceCreateWithoutLicenseInput[] | InstanceUncheckedCreateWithoutLicenseInput[]
    connectOrCreate?: InstanceCreateOrConnectWithoutLicenseInput | InstanceCreateOrConnectWithoutLicenseInput[]
    upsert?: InstanceUpsertWithWhereUniqueWithoutLicenseInput | InstanceUpsertWithWhereUniqueWithoutLicenseInput[]
    createMany?: InstanceCreateManyLicenseInputEnvelope
    set?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    disconnect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    delete?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    connect?: InstanceWhereUniqueInput | InstanceWhereUniqueInput[]
    update?: InstanceUpdateWithWhereUniqueWithoutLicenseInput | InstanceUpdateWithWhereUniqueWithoutLicenseInput[]
    updateMany?: InstanceUpdateManyWithWhereWithoutLicenseInput | InstanceUpdateManyWithWhereWithoutLicenseInput[]
    deleteMany?: InstanceScalarWhereInput | InstanceScalarWhereInput[]
  }

  export type ClientCreateNestedOneWithoutInstancesInput = {
    create?: XOR<ClientCreateWithoutInstancesInput, ClientUncheckedCreateWithoutInstancesInput>
    connectOrCreate?: ClientCreateOrConnectWithoutInstancesInput
    connect?: ClientWhereUniqueInput
  }

  export type LicenseCreateNestedOneWithoutInstancesInput = {
    create?: XOR<LicenseCreateWithoutInstancesInput, LicenseUncheckedCreateWithoutInstancesInput>
    connectOrCreate?: LicenseCreateOrConnectWithoutInstancesInput
    connect?: LicenseWhereUniqueInput
  }

  export type TelemetrySnapshotCreateNestedManyWithoutInstanceInput = {
    create?: XOR<TelemetrySnapshotCreateWithoutInstanceInput, TelemetrySnapshotUncheckedCreateWithoutInstanceInput> | TelemetrySnapshotCreateWithoutInstanceInput[] | TelemetrySnapshotUncheckedCreateWithoutInstanceInput[]
    connectOrCreate?: TelemetrySnapshotCreateOrConnectWithoutInstanceInput | TelemetrySnapshotCreateOrConnectWithoutInstanceInput[]
    createMany?: TelemetrySnapshotCreateManyInstanceInputEnvelope
    connect?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
  }

  export type TelemetrySnapshotUncheckedCreateNestedManyWithoutInstanceInput = {
    create?: XOR<TelemetrySnapshotCreateWithoutInstanceInput, TelemetrySnapshotUncheckedCreateWithoutInstanceInput> | TelemetrySnapshotCreateWithoutInstanceInput[] | TelemetrySnapshotUncheckedCreateWithoutInstanceInput[]
    connectOrCreate?: TelemetrySnapshotCreateOrConnectWithoutInstanceInput | TelemetrySnapshotCreateOrConnectWithoutInstanceInput[]
    createMany?: TelemetrySnapshotCreateManyInstanceInputEnvelope
    connect?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
  }

  export type EnumInstanceStatusFieldUpdateOperationsInput = {
    set?: $Enums.InstanceStatus
  }

  export type ClientUpdateOneRequiredWithoutInstancesNestedInput = {
    create?: XOR<ClientCreateWithoutInstancesInput, ClientUncheckedCreateWithoutInstancesInput>
    connectOrCreate?: ClientCreateOrConnectWithoutInstancesInput
    upsert?: ClientUpsertWithoutInstancesInput
    connect?: ClientWhereUniqueInput
    update?: XOR<XOR<ClientUpdateToOneWithWhereWithoutInstancesInput, ClientUpdateWithoutInstancesInput>, ClientUncheckedUpdateWithoutInstancesInput>
  }

  export type LicenseUpdateOneRequiredWithoutInstancesNestedInput = {
    create?: XOR<LicenseCreateWithoutInstancesInput, LicenseUncheckedCreateWithoutInstancesInput>
    connectOrCreate?: LicenseCreateOrConnectWithoutInstancesInput
    upsert?: LicenseUpsertWithoutInstancesInput
    connect?: LicenseWhereUniqueInput
    update?: XOR<XOR<LicenseUpdateToOneWithWhereWithoutInstancesInput, LicenseUpdateWithoutInstancesInput>, LicenseUncheckedUpdateWithoutInstancesInput>
  }

  export type TelemetrySnapshotUpdateManyWithoutInstanceNestedInput = {
    create?: XOR<TelemetrySnapshotCreateWithoutInstanceInput, TelemetrySnapshotUncheckedCreateWithoutInstanceInput> | TelemetrySnapshotCreateWithoutInstanceInput[] | TelemetrySnapshotUncheckedCreateWithoutInstanceInput[]
    connectOrCreate?: TelemetrySnapshotCreateOrConnectWithoutInstanceInput | TelemetrySnapshotCreateOrConnectWithoutInstanceInput[]
    upsert?: TelemetrySnapshotUpsertWithWhereUniqueWithoutInstanceInput | TelemetrySnapshotUpsertWithWhereUniqueWithoutInstanceInput[]
    createMany?: TelemetrySnapshotCreateManyInstanceInputEnvelope
    set?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    disconnect?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    delete?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    connect?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    update?: TelemetrySnapshotUpdateWithWhereUniqueWithoutInstanceInput | TelemetrySnapshotUpdateWithWhereUniqueWithoutInstanceInput[]
    updateMany?: TelemetrySnapshotUpdateManyWithWhereWithoutInstanceInput | TelemetrySnapshotUpdateManyWithWhereWithoutInstanceInput[]
    deleteMany?: TelemetrySnapshotScalarWhereInput | TelemetrySnapshotScalarWhereInput[]
  }

  export type TelemetrySnapshotUncheckedUpdateManyWithoutInstanceNestedInput = {
    create?: XOR<TelemetrySnapshotCreateWithoutInstanceInput, TelemetrySnapshotUncheckedCreateWithoutInstanceInput> | TelemetrySnapshotCreateWithoutInstanceInput[] | TelemetrySnapshotUncheckedCreateWithoutInstanceInput[]
    connectOrCreate?: TelemetrySnapshotCreateOrConnectWithoutInstanceInput | TelemetrySnapshotCreateOrConnectWithoutInstanceInput[]
    upsert?: TelemetrySnapshotUpsertWithWhereUniqueWithoutInstanceInput | TelemetrySnapshotUpsertWithWhereUniqueWithoutInstanceInput[]
    createMany?: TelemetrySnapshotCreateManyInstanceInputEnvelope
    set?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    disconnect?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    delete?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    connect?: TelemetrySnapshotWhereUniqueInput | TelemetrySnapshotWhereUniqueInput[]
    update?: TelemetrySnapshotUpdateWithWhereUniqueWithoutInstanceInput | TelemetrySnapshotUpdateWithWhereUniqueWithoutInstanceInput[]
    updateMany?: TelemetrySnapshotUpdateManyWithWhereWithoutInstanceInput | TelemetrySnapshotUpdateManyWithWhereWithoutInstanceInput[]
    deleteMany?: TelemetrySnapshotScalarWhereInput | TelemetrySnapshotScalarWhereInput[]
  }

  export type InstanceCreateNestedOneWithoutTelemetrySnapshotsInput = {
    create?: XOR<InstanceCreateWithoutTelemetrySnapshotsInput, InstanceUncheckedCreateWithoutTelemetrySnapshotsInput>
    connectOrCreate?: InstanceCreateOrConnectWithoutTelemetrySnapshotsInput
    connect?: InstanceWhereUniqueInput
  }

  export type BigIntFieldUpdateOperationsInput = {
    set?: bigint | number
    increment?: bigint | number
    decrement?: bigint | number
    multiply?: bigint | number
    divide?: bigint | number
  }

  export type BoolFieldUpdateOperationsInput = {
    set?: boolean
  }

  export type InstanceUpdateOneRequiredWithoutTelemetrySnapshotsNestedInput = {
    create?: XOR<InstanceCreateWithoutTelemetrySnapshotsInput, InstanceUncheckedCreateWithoutTelemetrySnapshotsInput>
    connectOrCreate?: InstanceCreateOrConnectWithoutTelemetrySnapshotsInput
    upsert?: InstanceUpsertWithoutTelemetrySnapshotsInput
    connect?: InstanceWhereUniqueInput
    update?: XOR<XOR<InstanceUpdateToOneWithWhereWithoutTelemetrySnapshotsInput, InstanceUpdateWithoutTelemetrySnapshotsInput>, InstanceUncheckedUpdateWithoutTelemetrySnapshotsInput>
  }

  export type EnumReleaseChannelFieldUpdateOperationsInput = {
    set?: $Enums.ReleaseChannel
  }

  export type EnumReleaseCriticalityFieldUpdateOperationsInput = {
    set?: $Enums.ReleaseCriticality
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

  export type NestedEnumLicensePlanFilter<$PrismaModel = never> = {
    equals?: $Enums.LicensePlan | EnumLicensePlanFieldRefInput<$PrismaModel>
    in?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    not?: NestedEnumLicensePlanFilter<$PrismaModel> | $Enums.LicensePlan
  }

  export type NestedEnumClientStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.ClientStatus | EnumClientStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumClientStatusFilter<$PrismaModel> | $Enums.ClientStatus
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

  export type NestedEnumLicensePlanWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.LicensePlan | EnumLicensePlanFieldRefInput<$PrismaModel>
    in?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicensePlan[] | ListEnumLicensePlanFieldRefInput<$PrismaModel>
    not?: NestedEnumLicensePlanWithAggregatesFilter<$PrismaModel> | $Enums.LicensePlan
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumLicensePlanFilter<$PrismaModel>
    _max?: NestedEnumLicensePlanFilter<$PrismaModel>
  }

  export type NestedEnumClientStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ClientStatus | EnumClientStatusFieldRefInput<$PrismaModel>
    in?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.ClientStatus[] | ListEnumClientStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumClientStatusWithAggregatesFilter<$PrismaModel> | $Enums.ClientStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumClientStatusFilter<$PrismaModel>
    _max?: NestedEnumClientStatusFilter<$PrismaModel>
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

  export type NestedEnumLicenseStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.LicenseStatus | EnumLicenseStatusFieldRefInput<$PrismaModel>
    in?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumLicenseStatusFilter<$PrismaModel> | $Enums.LicenseStatus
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

  export type NestedEnumLicenseStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.LicenseStatus | EnumLicenseStatusFieldRefInput<$PrismaModel>
    in?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.LicenseStatus[] | ListEnumLicenseStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumLicenseStatusWithAggregatesFilter<$PrismaModel> | $Enums.LicenseStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumLicenseStatusFilter<$PrismaModel>
    _max?: NestedEnumLicenseStatusFilter<$PrismaModel>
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

  export type NestedEnumInstanceStatusFilter<$PrismaModel = never> = {
    equals?: $Enums.InstanceStatus | EnumInstanceStatusFieldRefInput<$PrismaModel>
    in?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumInstanceStatusFilter<$PrismaModel> | $Enums.InstanceStatus
  }

  export type NestedEnumInstanceStatusWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.InstanceStatus | EnumInstanceStatusFieldRefInput<$PrismaModel>
    in?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    notIn?: $Enums.InstanceStatus[] | ListEnumInstanceStatusFieldRefInput<$PrismaModel>
    not?: NestedEnumInstanceStatusWithAggregatesFilter<$PrismaModel> | $Enums.InstanceStatus
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumInstanceStatusFilter<$PrismaModel>
    _max?: NestedEnumInstanceStatusFilter<$PrismaModel>
  }

  export type NestedBigIntFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntFilter<$PrismaModel> | bigint | number
  }

  export type NestedBoolFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolFilter<$PrismaModel> | boolean
  }

  export type NestedBigIntWithAggregatesFilter<$PrismaModel = never> = {
    equals?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    in?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    notIn?: bigint[] | number[] | ListBigIntFieldRefInput<$PrismaModel>
    lt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    lte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gt?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    gte?: bigint | number | BigIntFieldRefInput<$PrismaModel>
    not?: NestedBigIntWithAggregatesFilter<$PrismaModel> | bigint | number
    _count?: NestedIntFilter<$PrismaModel>
    _avg?: NestedFloatFilter<$PrismaModel>
    _sum?: NestedBigIntFilter<$PrismaModel>
    _min?: NestedBigIntFilter<$PrismaModel>
    _max?: NestedBigIntFilter<$PrismaModel>
  }

  export type NestedBoolWithAggregatesFilter<$PrismaModel = never> = {
    equals?: boolean | BooleanFieldRefInput<$PrismaModel>
    not?: NestedBoolWithAggregatesFilter<$PrismaModel> | boolean
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedBoolFilter<$PrismaModel>
    _max?: NestedBoolFilter<$PrismaModel>
  }

  export type NestedEnumReleaseChannelFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseChannel | EnumReleaseChannelFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseChannelFilter<$PrismaModel> | $Enums.ReleaseChannel
  }

  export type NestedEnumReleaseCriticalityFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseCriticality | EnumReleaseCriticalityFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseCriticalityFilter<$PrismaModel> | $Enums.ReleaseCriticality
  }

  export type NestedEnumReleaseChannelWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseChannel | EnumReleaseChannelFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseChannel[] | ListEnumReleaseChannelFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseChannelWithAggregatesFilter<$PrismaModel> | $Enums.ReleaseChannel
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumReleaseChannelFilter<$PrismaModel>
    _max?: NestedEnumReleaseChannelFilter<$PrismaModel>
  }

  export type NestedEnumReleaseCriticalityWithAggregatesFilter<$PrismaModel = never> = {
    equals?: $Enums.ReleaseCriticality | EnumReleaseCriticalityFieldRefInput<$PrismaModel>
    in?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    notIn?: $Enums.ReleaseCriticality[] | ListEnumReleaseCriticalityFieldRefInput<$PrismaModel>
    not?: NestedEnumReleaseCriticalityWithAggregatesFilter<$PrismaModel> | $Enums.ReleaseCriticality
    _count?: NestedIntFilter<$PrismaModel>
    _min?: NestedEnumReleaseCriticalityFilter<$PrismaModel>
    _max?: NestedEnumReleaseCriticalityFilter<$PrismaModel>
  }

  export type LicenseCreateWithoutClientInput = {
    id?: string
    licenseKey: string
    token: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    instances?: InstanceCreateNestedManyWithoutLicenseInput
  }

  export type LicenseUncheckedCreateWithoutClientInput = {
    id?: string
    licenseKey: string
    token: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    instances?: InstanceUncheckedCreateNestedManyWithoutLicenseInput
  }

  export type LicenseCreateOrConnectWithoutClientInput = {
    where: LicenseWhereUniqueInput
    create: XOR<LicenseCreateWithoutClientInput, LicenseUncheckedCreateWithoutClientInput>
  }

  export type LicenseCreateManyClientInputEnvelope = {
    data: LicenseCreateManyClientInput | LicenseCreateManyClientInput[]
    skipDuplicates?: boolean
  }

  export type InstanceCreateWithoutClientInput = {
    id?: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    license: LicenseCreateNestedOneWithoutInstancesInput
    telemetrySnapshots?: TelemetrySnapshotCreateNestedManyWithoutInstanceInput
  }

  export type InstanceUncheckedCreateWithoutClientInput = {
    id?: string
    licenseId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    telemetrySnapshots?: TelemetrySnapshotUncheckedCreateNestedManyWithoutInstanceInput
  }

  export type InstanceCreateOrConnectWithoutClientInput = {
    where: InstanceWhereUniqueInput
    create: XOR<InstanceCreateWithoutClientInput, InstanceUncheckedCreateWithoutClientInput>
  }

  export type InstanceCreateManyClientInputEnvelope = {
    data: InstanceCreateManyClientInput | InstanceCreateManyClientInput[]
    skipDuplicates?: boolean
  }

  export type LicenseUpsertWithWhereUniqueWithoutClientInput = {
    where: LicenseWhereUniqueInput
    update: XOR<LicenseUpdateWithoutClientInput, LicenseUncheckedUpdateWithoutClientInput>
    create: XOR<LicenseCreateWithoutClientInput, LicenseUncheckedCreateWithoutClientInput>
  }

  export type LicenseUpdateWithWhereUniqueWithoutClientInput = {
    where: LicenseWhereUniqueInput
    data: XOR<LicenseUpdateWithoutClientInput, LicenseUncheckedUpdateWithoutClientInput>
  }

  export type LicenseUpdateManyWithWhereWithoutClientInput = {
    where: LicenseScalarWhereInput
    data: XOR<LicenseUpdateManyMutationInput, LicenseUncheckedUpdateManyWithoutClientInput>
  }

  export type LicenseScalarWhereInput = {
    AND?: LicenseScalarWhereInput | LicenseScalarWhereInput[]
    OR?: LicenseScalarWhereInput[]
    NOT?: LicenseScalarWhereInput | LicenseScalarWhereInput[]
    id?: StringFilter<"License"> | string
    licenseKey?: StringFilter<"License"> | string
    token?: StringFilter<"License"> | string
    clientId?: StringFilter<"License"> | string
    plan?: EnumLicensePlanFilter<"License"> | $Enums.LicensePlan
    status?: EnumLicenseStatusFilter<"License"> | $Enums.LicenseStatus
    issuedAt?: DateTimeFilter<"License"> | Date | string
    validFrom?: DateTimeFilter<"License"> | Date | string
    validUntil?: DateTimeFilter<"License"> | Date | string
    gracePeriodDays?: IntFilter<"License"> | number
    maxItems?: IntFilter<"License"> | number
    maxStorageGb?: IntFilter<"License"> | number
    maxUsers?: IntFilter<"License"> | number
    features?: StringFilter<"License"> | string
    allowedDomains?: StringFilter<"License"> | string
    revokedAt?: DateTimeNullableFilter<"License"> | Date | string | null
    revocationReason?: StringNullableFilter<"License"> | string | null
    createdAt?: DateTimeFilter<"License"> | Date | string
    updatedAt?: DateTimeFilter<"License"> | Date | string
  }

  export type InstanceUpsertWithWhereUniqueWithoutClientInput = {
    where: InstanceWhereUniqueInput
    update: XOR<InstanceUpdateWithoutClientInput, InstanceUncheckedUpdateWithoutClientInput>
    create: XOR<InstanceCreateWithoutClientInput, InstanceUncheckedCreateWithoutClientInput>
  }

  export type InstanceUpdateWithWhereUniqueWithoutClientInput = {
    where: InstanceWhereUniqueInput
    data: XOR<InstanceUpdateWithoutClientInput, InstanceUncheckedUpdateWithoutClientInput>
  }

  export type InstanceUpdateManyWithWhereWithoutClientInput = {
    where: InstanceScalarWhereInput
    data: XOR<InstanceUpdateManyMutationInput, InstanceUncheckedUpdateManyWithoutClientInput>
  }

  export type InstanceScalarWhereInput = {
    AND?: InstanceScalarWhereInput | InstanceScalarWhereInput[]
    OR?: InstanceScalarWhereInput[]
    NOT?: InstanceScalarWhereInput | InstanceScalarWhereInput[]
    id?: StringFilter<"Instance"> | string
    clientId?: StringFilter<"Instance"> | string
    licenseId?: StringFilter<"Instance"> | string
    instanceFingerprint?: StringNullableFilter<"Instance"> | string | null
    hostname?: StringNullableFilter<"Instance"> | string | null
    ipAddress?: StringNullableFilter<"Instance"> | string | null
    appVersion?: StringFilter<"Instance"> | string
    lastHeartbeatAt?: DateTimeNullableFilter<"Instance"> | Date | string | null
    status?: EnumInstanceStatusFilter<"Instance"> | $Enums.InstanceStatus
    createdAt?: DateTimeFilter<"Instance"> | Date | string
    updatedAt?: DateTimeFilter<"Instance"> | Date | string
  }

  export type ClientCreateWithoutLicensesInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    instances?: InstanceCreateNestedManyWithoutClientInput
  }

  export type ClientUncheckedCreateWithoutLicensesInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    instances?: InstanceUncheckedCreateNestedManyWithoutClientInput
  }

  export type ClientCreateOrConnectWithoutLicensesInput = {
    where: ClientWhereUniqueInput
    create: XOR<ClientCreateWithoutLicensesInput, ClientUncheckedCreateWithoutLicensesInput>
  }

  export type InstanceCreateWithoutLicenseInput = {
    id?: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    client: ClientCreateNestedOneWithoutInstancesInput
    telemetrySnapshots?: TelemetrySnapshotCreateNestedManyWithoutInstanceInput
  }

  export type InstanceUncheckedCreateWithoutLicenseInput = {
    id?: string
    clientId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    telemetrySnapshots?: TelemetrySnapshotUncheckedCreateNestedManyWithoutInstanceInput
  }

  export type InstanceCreateOrConnectWithoutLicenseInput = {
    where: InstanceWhereUniqueInput
    create: XOR<InstanceCreateWithoutLicenseInput, InstanceUncheckedCreateWithoutLicenseInput>
  }

  export type InstanceCreateManyLicenseInputEnvelope = {
    data: InstanceCreateManyLicenseInput | InstanceCreateManyLicenseInput[]
    skipDuplicates?: boolean
  }

  export type ClientUpsertWithoutLicensesInput = {
    update: XOR<ClientUpdateWithoutLicensesInput, ClientUncheckedUpdateWithoutLicensesInput>
    create: XOR<ClientCreateWithoutLicensesInput, ClientUncheckedCreateWithoutLicensesInput>
    where?: ClientWhereInput
  }

  export type ClientUpdateToOneWithWhereWithoutLicensesInput = {
    where?: ClientWhereInput
    data: XOR<ClientUpdateWithoutLicensesInput, ClientUncheckedUpdateWithoutLicensesInput>
  }

  export type ClientUpdateWithoutLicensesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    instances?: InstanceUpdateManyWithoutClientNestedInput
  }

  export type ClientUncheckedUpdateWithoutLicensesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    instances?: InstanceUncheckedUpdateManyWithoutClientNestedInput
  }

  export type InstanceUpsertWithWhereUniqueWithoutLicenseInput = {
    where: InstanceWhereUniqueInput
    update: XOR<InstanceUpdateWithoutLicenseInput, InstanceUncheckedUpdateWithoutLicenseInput>
    create: XOR<InstanceCreateWithoutLicenseInput, InstanceUncheckedCreateWithoutLicenseInput>
  }

  export type InstanceUpdateWithWhereUniqueWithoutLicenseInput = {
    where: InstanceWhereUniqueInput
    data: XOR<InstanceUpdateWithoutLicenseInput, InstanceUncheckedUpdateWithoutLicenseInput>
  }

  export type InstanceUpdateManyWithWhereWithoutLicenseInput = {
    where: InstanceScalarWhereInput
    data: XOR<InstanceUpdateManyMutationInput, InstanceUncheckedUpdateManyWithoutLicenseInput>
  }

  export type ClientCreateWithoutInstancesInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    licenses?: LicenseCreateNestedManyWithoutClientInput
  }

  export type ClientUncheckedCreateWithoutInstancesInput = {
    id?: string
    name: string
    slug: string
    document?: string | null
    contactName?: string | null
    contactEmail?: string | null
    contactPhone?: string | null
    plan?: $Enums.LicensePlan
    status?: $Enums.ClientStatus
    notes?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    licenses?: LicenseUncheckedCreateNestedManyWithoutClientInput
  }

  export type ClientCreateOrConnectWithoutInstancesInput = {
    where: ClientWhereUniqueInput
    create: XOR<ClientCreateWithoutInstancesInput, ClientUncheckedCreateWithoutInstancesInput>
  }

  export type LicenseCreateWithoutInstancesInput = {
    id?: string
    licenseKey: string
    token: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
    client: ClientCreateNestedOneWithoutLicensesInput
  }

  export type LicenseUncheckedCreateWithoutInstancesInput = {
    id?: string
    licenseKey: string
    token: string
    clientId: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type LicenseCreateOrConnectWithoutInstancesInput = {
    where: LicenseWhereUniqueInput
    create: XOR<LicenseCreateWithoutInstancesInput, LicenseUncheckedCreateWithoutInstancesInput>
  }

  export type TelemetrySnapshotCreateWithoutInstanceInput = {
    id?: string
    appVersion: string
    itemCount?: number
    groupCount?: number
    collectionCount?: number
    storageBytes?: bigint | number
    userCount?: number
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: number
    systemUptimeSeconds?: number
    rawPayload?: string | null
    createdAt?: Date | string
  }

  export type TelemetrySnapshotUncheckedCreateWithoutInstanceInput = {
    id?: string
    appVersion: string
    itemCount?: number
    groupCount?: number
    collectionCount?: number
    storageBytes?: bigint | number
    userCount?: number
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: number
    systemUptimeSeconds?: number
    rawPayload?: string | null
    createdAt?: Date | string
  }

  export type TelemetrySnapshotCreateOrConnectWithoutInstanceInput = {
    where: TelemetrySnapshotWhereUniqueInput
    create: XOR<TelemetrySnapshotCreateWithoutInstanceInput, TelemetrySnapshotUncheckedCreateWithoutInstanceInput>
  }

  export type TelemetrySnapshotCreateManyInstanceInputEnvelope = {
    data: TelemetrySnapshotCreateManyInstanceInput | TelemetrySnapshotCreateManyInstanceInput[]
    skipDuplicates?: boolean
  }

  export type ClientUpsertWithoutInstancesInput = {
    update: XOR<ClientUpdateWithoutInstancesInput, ClientUncheckedUpdateWithoutInstancesInput>
    create: XOR<ClientCreateWithoutInstancesInput, ClientUncheckedCreateWithoutInstancesInput>
    where?: ClientWhereInput
  }

  export type ClientUpdateToOneWithWhereWithoutInstancesInput = {
    where?: ClientWhereInput
    data: XOR<ClientUpdateWithoutInstancesInput, ClientUncheckedUpdateWithoutInstancesInput>
  }

  export type ClientUpdateWithoutInstancesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    licenses?: LicenseUpdateManyWithoutClientNestedInput
  }

  export type ClientUncheckedUpdateWithoutInstancesInput = {
    id?: StringFieldUpdateOperationsInput | string
    name?: StringFieldUpdateOperationsInput | string
    slug?: StringFieldUpdateOperationsInput | string
    document?: NullableStringFieldUpdateOperationsInput | string | null
    contactName?: NullableStringFieldUpdateOperationsInput | string | null
    contactEmail?: NullableStringFieldUpdateOperationsInput | string | null
    contactPhone?: NullableStringFieldUpdateOperationsInput | string | null
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumClientStatusFieldUpdateOperationsInput | $Enums.ClientStatus
    notes?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    licenses?: LicenseUncheckedUpdateManyWithoutClientNestedInput
  }

  export type LicenseUpsertWithoutInstancesInput = {
    update: XOR<LicenseUpdateWithoutInstancesInput, LicenseUncheckedUpdateWithoutInstancesInput>
    create: XOR<LicenseCreateWithoutInstancesInput, LicenseUncheckedCreateWithoutInstancesInput>
    where?: LicenseWhereInput
  }

  export type LicenseUpdateToOneWithWhereWithoutInstancesInput = {
    where?: LicenseWhereInput
    data: XOR<LicenseUpdateWithoutInstancesInput, LicenseUncheckedUpdateWithoutInstancesInput>
  }

  export type LicenseUpdateWithoutInstancesInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    client?: ClientUpdateOneRequiredWithoutLicensesNestedInput
  }

  export type LicenseUncheckedUpdateWithoutInstancesInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotUpsertWithWhereUniqueWithoutInstanceInput = {
    where: TelemetrySnapshotWhereUniqueInput
    update: XOR<TelemetrySnapshotUpdateWithoutInstanceInput, TelemetrySnapshotUncheckedUpdateWithoutInstanceInput>
    create: XOR<TelemetrySnapshotCreateWithoutInstanceInput, TelemetrySnapshotUncheckedCreateWithoutInstanceInput>
  }

  export type TelemetrySnapshotUpdateWithWhereUniqueWithoutInstanceInput = {
    where: TelemetrySnapshotWhereUniqueInput
    data: XOR<TelemetrySnapshotUpdateWithoutInstanceInput, TelemetrySnapshotUncheckedUpdateWithoutInstanceInput>
  }

  export type TelemetrySnapshotUpdateManyWithWhereWithoutInstanceInput = {
    where: TelemetrySnapshotScalarWhereInput
    data: XOR<TelemetrySnapshotUpdateManyMutationInput, TelemetrySnapshotUncheckedUpdateManyWithoutInstanceInput>
  }

  export type TelemetrySnapshotScalarWhereInput = {
    AND?: TelemetrySnapshotScalarWhereInput | TelemetrySnapshotScalarWhereInput[]
    OR?: TelemetrySnapshotScalarWhereInput[]
    NOT?: TelemetrySnapshotScalarWhereInput | TelemetrySnapshotScalarWhereInput[]
    id?: StringFilter<"TelemetrySnapshot"> | string
    instanceId?: StringFilter<"TelemetrySnapshot"> | string
    appVersion?: StringFilter<"TelemetrySnapshot"> | string
    itemCount?: IntFilter<"TelemetrySnapshot"> | number
    groupCount?: IntFilter<"TelemetrySnapshot"> | number
    collectionCount?: IntFilter<"TelemetrySnapshot"> | number
    storageBytes?: BigIntFilter<"TelemetrySnapshot"> | bigint | number
    userCount?: IntFilter<"TelemetrySnapshot"> | number
    dbHealthy?: BoolFilter<"TelemetrySnapshot"> | boolean
    storageHealthy?: BoolFilter<"TelemetrySnapshot"> | boolean
    ocrJobsPending?: IntFilter<"TelemetrySnapshot"> | number
    systemUptimeSeconds?: IntFilter<"TelemetrySnapshot"> | number
    rawPayload?: StringNullableFilter<"TelemetrySnapshot"> | string | null
    createdAt?: DateTimeFilter<"TelemetrySnapshot"> | Date | string
  }

  export type InstanceCreateWithoutTelemetrySnapshotsInput = {
    id?: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
    client: ClientCreateNestedOneWithoutInstancesInput
    license: LicenseCreateNestedOneWithoutInstancesInput
  }

  export type InstanceUncheckedCreateWithoutTelemetrySnapshotsInput = {
    id?: string
    clientId: string
    licenseId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type InstanceCreateOrConnectWithoutTelemetrySnapshotsInput = {
    where: InstanceWhereUniqueInput
    create: XOR<InstanceCreateWithoutTelemetrySnapshotsInput, InstanceUncheckedCreateWithoutTelemetrySnapshotsInput>
  }

  export type InstanceUpsertWithoutTelemetrySnapshotsInput = {
    update: XOR<InstanceUpdateWithoutTelemetrySnapshotsInput, InstanceUncheckedUpdateWithoutTelemetrySnapshotsInput>
    create: XOR<InstanceCreateWithoutTelemetrySnapshotsInput, InstanceUncheckedCreateWithoutTelemetrySnapshotsInput>
    where?: InstanceWhereInput
  }

  export type InstanceUpdateToOneWithWhereWithoutTelemetrySnapshotsInput = {
    where?: InstanceWhereInput
    data: XOR<InstanceUpdateWithoutTelemetrySnapshotsInput, InstanceUncheckedUpdateWithoutTelemetrySnapshotsInput>
  }

  export type InstanceUpdateWithoutTelemetrySnapshotsInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    client?: ClientUpdateOneRequiredWithoutInstancesNestedInput
    license?: LicenseUpdateOneRequiredWithoutInstancesNestedInput
  }

  export type InstanceUncheckedUpdateWithoutTelemetrySnapshotsInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type LicenseCreateManyClientInput = {
    id?: string
    licenseKey: string
    token: string
    plan?: $Enums.LicensePlan
    status?: $Enums.LicenseStatus
    issuedAt?: Date | string
    validFrom?: Date | string
    validUntil: Date | string
    gracePeriodDays?: number
    maxItems?: number
    maxStorageGb?: number
    maxUsers?: number
    features?: string
    allowedDomains?: string
    revokedAt?: Date | string | null
    revocationReason?: string | null
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type InstanceCreateManyClientInput = {
    id?: string
    licenseId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type LicenseUpdateWithoutClientInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    instances?: InstanceUpdateManyWithoutLicenseNestedInput
  }

  export type LicenseUncheckedUpdateWithoutClientInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    instances?: InstanceUncheckedUpdateManyWithoutLicenseNestedInput
  }

  export type LicenseUncheckedUpdateManyWithoutClientInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseKey?: StringFieldUpdateOperationsInput | string
    token?: StringFieldUpdateOperationsInput | string
    plan?: EnumLicensePlanFieldUpdateOperationsInput | $Enums.LicensePlan
    status?: EnumLicenseStatusFieldUpdateOperationsInput | $Enums.LicenseStatus
    issuedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    validFrom?: DateTimeFieldUpdateOperationsInput | Date | string
    validUntil?: DateTimeFieldUpdateOperationsInput | Date | string
    gracePeriodDays?: IntFieldUpdateOperationsInput | number
    maxItems?: IntFieldUpdateOperationsInput | number
    maxStorageGb?: IntFieldUpdateOperationsInput | number
    maxUsers?: IntFieldUpdateOperationsInput | number
    features?: StringFieldUpdateOperationsInput | string
    allowedDomains?: StringFieldUpdateOperationsInput | string
    revokedAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    revocationReason?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type InstanceUpdateWithoutClientInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    license?: LicenseUpdateOneRequiredWithoutInstancesNestedInput
    telemetrySnapshots?: TelemetrySnapshotUpdateManyWithoutInstanceNestedInput
  }

  export type InstanceUncheckedUpdateWithoutClientInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    telemetrySnapshots?: TelemetrySnapshotUncheckedUpdateManyWithoutInstanceNestedInput
  }

  export type InstanceUncheckedUpdateManyWithoutClientInput = {
    id?: StringFieldUpdateOperationsInput | string
    licenseId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type InstanceCreateManyLicenseInput = {
    id?: string
    clientId: string
    instanceFingerprint?: string | null
    hostname?: string | null
    ipAddress?: string | null
    appVersion?: string
    lastHeartbeatAt?: Date | string | null
    status?: $Enums.InstanceStatus
    createdAt?: Date | string
    updatedAt?: Date | string
  }

  export type InstanceUpdateWithoutLicenseInput = {
    id?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    client?: ClientUpdateOneRequiredWithoutInstancesNestedInput
    telemetrySnapshots?: TelemetrySnapshotUpdateManyWithoutInstanceNestedInput
  }

  export type InstanceUncheckedUpdateWithoutLicenseInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
    telemetrySnapshots?: TelemetrySnapshotUncheckedUpdateManyWithoutInstanceNestedInput
  }

  export type InstanceUncheckedUpdateManyWithoutLicenseInput = {
    id?: StringFieldUpdateOperationsInput | string
    clientId?: StringFieldUpdateOperationsInput | string
    instanceFingerprint?: NullableStringFieldUpdateOperationsInput | string | null
    hostname?: NullableStringFieldUpdateOperationsInput | string | null
    ipAddress?: NullableStringFieldUpdateOperationsInput | string | null
    appVersion?: StringFieldUpdateOperationsInput | string
    lastHeartbeatAt?: NullableDateTimeFieldUpdateOperationsInput | Date | string | null
    status?: EnumInstanceStatusFieldUpdateOperationsInput | $Enums.InstanceStatus
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
    updatedAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotCreateManyInstanceInput = {
    id?: string
    appVersion: string
    itemCount?: number
    groupCount?: number
    collectionCount?: number
    storageBytes?: bigint | number
    userCount?: number
    dbHealthy?: boolean
    storageHealthy?: boolean
    ocrJobsPending?: number
    systemUptimeSeconds?: number
    rawPayload?: string | null
    createdAt?: Date | string
  }

  export type TelemetrySnapshotUpdateWithoutInstanceInput = {
    id?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotUncheckedUpdateWithoutInstanceInput = {
    id?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
    createdAt?: DateTimeFieldUpdateOperationsInput | Date | string
  }

  export type TelemetrySnapshotUncheckedUpdateManyWithoutInstanceInput = {
    id?: StringFieldUpdateOperationsInput | string
    appVersion?: StringFieldUpdateOperationsInput | string
    itemCount?: IntFieldUpdateOperationsInput | number
    groupCount?: IntFieldUpdateOperationsInput | number
    collectionCount?: IntFieldUpdateOperationsInput | number
    storageBytes?: BigIntFieldUpdateOperationsInput | bigint | number
    userCount?: IntFieldUpdateOperationsInput | number
    dbHealthy?: BoolFieldUpdateOperationsInput | boolean
    storageHealthy?: BoolFieldUpdateOperationsInput | boolean
    ocrJobsPending?: IntFieldUpdateOperationsInput | number
    systemUptimeSeconds?: IntFieldUpdateOperationsInput | number
    rawPayload?: NullableStringFieldUpdateOperationsInput | string | null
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