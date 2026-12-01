export type StorageDriver = 'local' | 'azure-blob';

export interface AppConfig {
  port: number;
  db: {
    server: string;
    port: number;
    database: string;
    user: string;
    password: string;
    encrypt: boolean;
    trustServerCertificate: boolean;
    poolMin: number;
    poolMax: number;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  bcryptSaltRounds: number;
  storage: {
    driver: StorageDriver;
    pdfDir: string;
    signatureDir: string;
    azureBlob: {
      containerUrl: string;
      sasToken: string;
    };
  };
}

export default (): AppConfig => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    port: Number(process.env.PORT ?? 4000),
    db: {
      server: process.env.DB_SERVER ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 1433),
      database: process.env.DB_NAME ?? 'TmoGradingQueue',
      user: process.env.DB_USER ?? 'sa',
      password: process.env.DB_PASSWORD ?? '',
      encrypt: process.env.DB_ENCRYPT !== 'false',
      // Azure SQL requires encrypt=true + trustServerCertificate=false unless explicitly overridden.
      trustServerCertificate:
        process.env.DB_TRUST_SERVER_CERTIFICATE !== undefined
          ? process.env.DB_TRUST_SERVER_CERTIFICATE === 'true'
          : !isProd,
      poolMin: Number(process.env.DB_POOL_MIN ?? 2),
      poolMax: Number(process.env.DB_POOL_MAX ?? 10),
    },
    jwt: {
      secret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '12h',
    },
    bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS ?? 10),
    storage: {
      driver: process.env.STORAGE_DRIVER === 'azure-blob' ? 'azure-blob' : 'local',
      pdfDir: process.env.PDF_STORAGE_DIR ?? './storage/pdfs',
      signatureDir: process.env.SIGNATURE_STORAGE_DIR ?? './storage/signatures',
      azureBlob: {
        containerUrl: (process.env.AZURE_BLOB_CONTAINER_URL ?? '').replace(/\/+$/, ''),
        sasToken: (process.env.AZURE_BLOB_SAS_TOKEN ?? '').replace(/^\?/, ''),
      },
    },
  };
};
