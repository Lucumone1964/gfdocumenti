import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import { Readable } from 'stream';
import { v4 as uuidv4 } from 'uuid';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env';

export interface StorageDriver {
  readonly name: 'local' | 's3';
  put(input: { buffer: Buffer; mimeType: string; originalName: string; userId: string }): Promise<{
    storageKey: string;
  }>;
  getStream(storageKey: string): Promise<NodeJS.ReadableStream>;
  getSignedDownloadUrl?(storageKey: string, filename: string): Promise<string | null>;
  delete(storageKey: string): Promise<void>;
}

class LocalDriver implements StorageDriver {
  public readonly name = 'local' as const;
  private root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
    if (!fs.existsSync(this.root)) fs.mkdirSync(this.root, { recursive: true });
  }

  async put({ buffer, originalName, userId }: { buffer: Buffer; mimeType: string; originalName: string; userId: string }) {
    const safeName = originalName.replace(/[^\w.\-]+/g, '_');
    const key = path.posix.join('users', userId, `${uuidv4()}-${safeName}`);
    const fullPath = path.join(this.root, key);
    await fsp.mkdir(path.dirname(fullPath), { recursive: true });
    await fsp.writeFile(fullPath, buffer);
    return { storageKey: key };
  }

  async getStream(storageKey: string) {
    const fullPath = path.join(this.root, storageKey);
    return fs.createReadStream(fullPath);
  }

  async getSignedDownloadUrl() {
    return null; // local driver streams directly
  }

  async delete(storageKey: string) {
    const fullPath = path.join(this.root, storageKey);
    await fsp.rm(fullPath, { force: true });
  }
}

class S3Driver implements StorageDriver {
  public readonly name = 's3' as const;
  private client: S3Client;
  private bucket: string;

  constructor() {
    this.bucket = env.S3_BUCKET;
    this.client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT || undefined,
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      credentials:
        env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
          ? {
              accessKeyId: env.S3_ACCESS_KEY_ID,
              secretAccessKey: env.S3_SECRET_ACCESS_KEY,
            }
          : undefined,
    });
  }

  async put({
    buffer,
    mimeType,
    originalName,
    userId,
  }: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
    userId: string;
  }) {
    const safeName = originalName.replace(/[^\w.\-]+/g, '_');
    const key = `users/${userId}/${uuidv4()}-${safeName}`;
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
      }),
    );
    return { storageKey: key };
  }

  async getStream(storageKey: string) {
    const res = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: storageKey }),
    );
    return res.Body as Readable;
  }

  async getSignedDownloadUrl(storageKey: string, filename: string) {
    const cmd = new GetObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      ResponseContentDisposition: `attachment; filename="${encodeURIComponent(filename)}"`,
    });
    return getSignedUrl(this.client, cmd, { expiresIn: 60 * 5 });
  }

  async delete(storageKey: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: storageKey }));
  }
}

export const storage: StorageDriver =
  env.STORAGE_DRIVER === 's3' ? new S3Driver() : new LocalDriver(env.LOCAL_STORAGE_DIR);
