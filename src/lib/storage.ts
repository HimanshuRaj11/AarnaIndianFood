import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  type S3ClientConfig,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient } from "@supabase/supabase-js";
import path from "node:path";

export type StorageFolder = "products" | "avatars" | "company" | "documents";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB max for menu/avatar/company images
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB max for staff & branch documents

const PROJECT_REF = "frjolyffotcqgfbycqaf";
const DEFAULT_SUPABASE_URL = `https://${PROJECT_REF}.supabase.co`;

const DEFAULT_BUCKET =
  process.env.R2_BUCKET_NAME ||
  process.env.AWS_S3_BUCKET ||
  process.env.AWS_BUCKET_NAME ||
  process.env.S3_BUCKET_NAME ||
  process.env.S3_BUCKET ||
  process.env.SUPABASE_S3_BUCKET ||
  "aarna-storage";

const DEFAULT_REGION =
  process.env.AWS_REGION ||
  process.env.AWS_DEFAULT_REGION ||
  process.env.SUPABASE_S3_REGION ||
  process.env.S3_REGION ||
  "ap-northeast-1";

export interface StorageValidationResult {
  valid: boolean;
  error?: string;
}

export function validateFileConstraints(
  folder: StorageFolder,
  contentType: string,
  sizeBytes: number,
  filename: string
): StorageValidationResult {
  const isImage = contentType.startsWith("image/");
  const isPdf = contentType === "application/pdf";

  if (folder === "documents") {
    if (!isImage && !isPdf) {
      return {
        valid: false,
        error: `Document "${filename}" must be a PDF or image file.`,
      };
    }
    if (sizeBytes > MAX_DOCUMENT_BYTES) {
      return {
        valid: false,
        error: `Document "${filename}" exceeds the 5 MB size limit.`,
      };
    }
    return { valid: true };
  }

  if (!isImage) {
    return {
      valid: false,
      error: `File "${filename}" must be a valid image format.`,
    };
  }
  if (sizeBytes > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: `Image "${filename}" exceeds the 2 MB size limit.`,
    };
  }
  return { valid: true };
}

interface S3Config {
  provider: "r2" | "aws" | "supabase" | "custom";
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  documentsBucket: string;
  region: string;
  endpoint?: string;
  publicBaseUrl?: string;
  hasPrivateDocumentsBucket: boolean;
}

function getS3Config(): S3Config | null {
  // 1. Cloudflare R2 (highest priority when configured)
  const r2AccessKey = process.env.R2_ACCESS_KEY_ID?.trim();
  const r2SecretKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const r2AccountId = process.env.R2_ACCOUNT_ID?.trim();
  const r2Endpoint = process.env.R2_ENDPOINT?.trim();

  if (r2AccessKey && r2SecretKey && (r2AccountId || r2Endpoint)) {
    const bucket = process.env.R2_BUCKET_NAME?.trim() || DEFAULT_BUCKET;
    const privateDocsBucket = process.env.R2_DOCUMENTS_BUCKET?.trim();
    const publicBase =
      process.env.R2_PUBLIC_URL?.trim() ||
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim() ||
      process.env.NEXT_PUBLIC_S3_PUBLIC_URL?.trim();

    return {
      provider: "r2",
      accessKeyId: r2AccessKey,
      secretAccessKey: r2SecretKey,
      bucket,
      documentsBucket: privateDocsBucket || bucket,
      region: "auto",
      endpoint: r2Endpoint || `https://${r2AccountId}.r2.cloudflarestorage.com`,
      publicBaseUrl: publicBase,
      hasPrivateDocumentsBucket: Boolean(privateDocsBucket),
    };
  }

  // 2. AWS S3 or Supabase S3 fallback
  const accessKeyId =
    process.env.AWS_ACCESS_KEY_ID?.trim() ||
    process.env.SUPABASE_S3_ACCESS_KEY_ID?.trim() ||
    process.env.S3_ACCESS_KEY_ID?.trim();

  const secretAccessKey =
    process.env.AWS_SECRET_ACCESS_KEY?.trim() ||
    process.env.SUPABASE_S3_SECRET_ACCESS_KEY?.trim() ||
    process.env.S3_SECRET_ACCESS_KEY?.trim();

  if (!accessKeyId || !secretAccessKey) {
    return null;
  }

  const bucket = DEFAULT_BUCKET;
  const region = DEFAULT_REGION;

  let endpoint =
    process.env.AWS_S3_ENDPOINT?.trim() ||
    process.env.SUPABASE_S3_ENDPOINT?.trim() ||
    process.env.S3_ENDPOINT?.trim();

  const isSupabase =
    Boolean(process.env.SUPABASE_S3_ACCESS_KEY_ID) ||
    Boolean(process.env.SUPABASE_S3_ENDPOINT) ||
    Boolean(endpoint && endpoint.includes("supabase.co"));

  if (!endpoint && isSupabase) {
    endpoint = `https://${PROJECT_REF}.storage.supabase.co/storage/v1/s3`;
  }

  const isR2Endpoint = Boolean(endpoint && endpoint.includes("r2.cloudflarestorage.com"));
  const publicBase =
    process.env.R2_PUBLIC_URL?.trim() ||
    process.env.NEXT_PUBLIC_S3_PUBLIC_URL?.trim() ||
    process.env.S3_PUBLIC_URL?.trim() ||
    process.env.AWS_S3_PUBLIC_URL?.trim();

  return {
    provider: isR2Endpoint ? "r2" : isSupabase ? "supabase" : endpoint ? "custom" : "aws",
    accessKeyId,
    secretAccessKey,
    bucket,
    documentsBucket: process.env.R2_DOCUMENTS_BUCKET?.trim() || bucket,
    region: isR2Endpoint ? "auto" : region,
    endpoint,
    publicBaseUrl: publicBase,
    hasPrivateDocumentsBucket: Boolean(process.env.R2_DOCUMENTS_BUCKET?.trim()),
  };
}

function getS3Client(): { client: S3Client; config: S3Config } | null {
  const config = getS3Config();
  if (!config) return null;

  const clientConfig: S3ClientConfig = {
    region: config.region,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  };

  if (config.endpoint) {
    clientConfig.endpoint = config.endpoint;
    clientConfig.forcePathStyle = config.provider !== "r2" ? true : true;
  }

  return {
    client: new S3Client(clientConfig),
    config,
  };
}

function getSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    return createClient(supabaseUrl, supabaseKey);
  }
  return null;
}

export function buildStorageKey(folder: StorageFolder, filename: string): string {
  const rawExt = path.extname(filename);
  const ext = rawExt || (folder === "documents" ? ".pdf" : ".png");
  const baseName = path
    .basename(filename, rawExt)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 64);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${folder}/${Date.now()}_${rand}_${baseName}${ext}`;
}

function resolveFileUrl(config: S3Config, key: string, folder: StorageFolder): string {
  // If documents use a dedicated private bucket, or R2 has no public URL configured,
  // route through our authenticated signed-URL endpoint.
  if (
    (folder === "documents" && config.hasPrivateDocumentsBucket) ||
    (config.provider === "r2" && !config.publicBaseUrl)
  ) {
    return `/api/storage/file?key=${encodeURIComponent(key)}`;
  }

  // 1. Explicit CDN / R2.dev / Public base URL
  if (config.publicBaseUrl) {
    return `${config.publicBaseUrl.replace(/\/$/, "")}/${key}`;
  }

  // 2. Supabase S3 bucket public URL
  if (
    config.provider === "supabase" ||
    (config.endpoint && config.endpoint.includes("supabase.co"))
  ) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
    return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${config.bucket}/${key}`;
  }

  // 3. AWS S3 standard public URL
  if (!config.endpoint || config.endpoint.includes("amazonaws.com")) {
    return `https://${config.bucket}.s3.${config.region}.amazonaws.com/${key}`;
  }

  // 4. Custom S3 endpoint (Path style)
  return `${config.endpoint.replace(/\/$/, "")}/${config.bucket}/${key}`;
}

function getBucketForKey(config: S3Config, key: string): string {
  if (key.startsWith("documents/") && config.documentsBucket) {
    return config.documentsBucket;
  }
  return config.bucket;
}

export function isDirectCloudStorageConfigured(): boolean {
  return Boolean(getS3Config());
}

export interface UploadResult {
  success: boolean;
  url?: string;
  key?: string;
  error?: string;
}

/**
 * Upload a file directly from server to Cloudflare R2 / S3 (or Supabase Storage fallback).
 */
export async function uploadFileToStorage(
  fileBuffer: Buffer | Uint8Array,
  filename: string,
  folder: StorageFolder,
  contentType: string = "image/png"
): Promise<UploadResult> {
  const validation = validateFileConstraints(
    folder,
    contentType,
    fileBuffer.byteLength,
    filename
  );
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const uniqueKey = buildStorageKey(folder, filename);

  // 1. Upload via Cloudflare R2 / S3 Client
  const s3Setup = getS3Client();
  if (s3Setup) {
    try {
      const targetBucket = getBucketForKey(s3Setup.config, uniqueKey);
      const cacheControl =
        folder === "documents"
          ? "private, max-age=3600"
          : "public, max-age=31536000, immutable";

      const command = new PutObjectCommand({
        Bucket: targetBucket,
        Key: uniqueKey,
        Body: Buffer.from(fileBuffer),
        ContentType: contentType,
        CacheControl: cacheControl,
      });

      await s3Setup.client.send(command);

      const fileUrl = resolveFileUrl(s3Setup.config, uniqueKey, folder);
      return { success: true, url: fileUrl, key: uniqueKey };
    } catch (err: unknown) {
      console.error("R2/S3 PutObjectCommand error:", err);
      const msg = err instanceof Error ? err.message : "Verify storage credentials and bucket permissions.";
      return {
        success: false,
        error: `Cloud storage upload failed: ${msg}`,
      };
    }
  }

  // 2. Supabase Storage API fallback
  const supabaseClient = getSupabaseClient();
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.storage
        .from(DEFAULT_BUCKET)
        .upload(uniqueKey, Buffer.from(fileBuffer), {
          contentType,
          upsert: true,
        });

      if (error) {
        return {
          success: false,
          error: `Supabase Storage upload failed: ${error.message}`,
        };
      }

      if (data) {
        const { data: urlData } = supabaseClient.storage
          .from(DEFAULT_BUCKET)
          .getPublicUrl(uniqueKey);
        return { success: true, url: urlData.publicUrl, key: uniqueKey };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload to cloud storage.";
      return {
        success: false,
        error: `Storage upload error: ${msg}`,
      };
    }
  }

  return {
    success: false,
    error:
      "Cloudflare R2 / S3 storage credentials are not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL in .env.",
  };
}

/**
 * Generates a short-lived presigned PUT URL so the browser can upload directly
 * to Cloudflare R2 / S3 (bypassing Vercel's 4.5 MB request body limit for 5 MB PDFs).
 */
export async function createPresignedUploadUrl(params: {
  filename: string;
  folder: StorageFolder;
  contentType: string;
  sizeBytes: number;
}): Promise<{
  success: boolean;
  mode?: "presigned" | "server";
  uploadUrl?: string;
  fileUrl?: string;
  key?: string;
  cacheControl?: string;
  error?: string;
}> {
  const validation = validateFileConstraints(
    params.folder,
    params.contentType,
    params.sizeBytes,
    params.filename
  );
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const s3Setup = getS3Client();
  if (!s3Setup) {
    // Fallback to server upload (e.g. Supabase client)
    return { success: true, mode: "server" };
  }

  try {
    const key = buildStorageKey(params.folder, params.filename);
    const targetBucket = getBucketForKey(s3Setup.config, key);
    const cacheControl =
      params.folder === "documents"
        ? "private, max-age=3600"
        : "public, max-age=31536000, immutable";

    const command = new PutObjectCommand({
      Bucket: targetBucket,
      Key: key,
      ContentType: params.contentType,
      CacheControl: cacheControl,
    });

    const uploadUrl = await getSignedUrl(s3Setup.client, command, {
      expiresIn: 120,
    });
    const fileUrl = resolveFileUrl(s3Setup.config, key, params.folder);

    return {
      success: true,
      mode: "presigned",
      uploadUrl,
      fileUrl,
      key,
      cacheControl,
    };
  } catch (err: unknown) {
    console.error("Create presigned upload URL error:", err);
    const msg = err instanceof Error ? err.message : "Failed to initialize direct upload.";
    return { success: false, error: msg };
  }
}

/**
 * Generates a short-lived signed GET URL for viewing private R2/S3 files.
 */
export async function createSignedDownloadUrl(
  key: string,
  expiresInSeconds = 120
): Promise<{ success: boolean; url?: string; error?: string }> {
  const s3Setup = getS3Client();
  if (!s3Setup) {
    return {
      success: false,
      error: "Cloudflare R2 / S3 credentials are not configured.",
    };
  }

  try {
    const cleanKey = key.replace(/^\/+/, "");
    const targetBucket = getBucketForKey(s3Setup.config, cleanKey);
    const command = new GetObjectCommand({
      Bucket: targetBucket,
      Key: cleanKey,
    });

    const signedUrl = await getSignedUrl(s3Setup.client, command, {
      expiresIn: expiresInSeconds,
    });
    return { success: true, url: signedUrl };
  } catch (err: unknown) {
    console.error("Create signed download URL error:", err);
    const msg = err instanceof Error ? err.message : "Failed to sign file URL.";
    return { success: false, error: msg };
  }
}

/**
 * Extracts the storage object key from a stored file URL (R2, S3, Supabase, or proxy path).
 */
export function extractStorageKeyFromUrl(
  fileUrl: string,
  bucketName: string = DEFAULT_BUCKET
): string | null {
  if (!fileUrl) return null;

  // Proxy URL: /api/storage/file?key=documents%2F...
  if (fileUrl.startsWith("/api/storage/file")) {
    try {
      const parsed = new URL(fileUrl, "http://localhost");
      return parsed.searchParams.get("key");
    } catch {
      return null;
    }
  }

  // Ignore local static asset paths (e.g. /aarna.png)
  if (fileUrl.startsWith("/") && !fileUrl.startsWith("http")) {
    return null;
  }

  if (fileUrl.includes(`/object/public/${bucketName}/`)) {
    return fileUrl.split(`/object/public/${bucketName}/`)[1];
  }
  if (fileUrl.includes(`/${bucketName}/`)) {
    return fileUrl.split(`/${bucketName}/`)[1];
  }

  try {
    const parsed = new URL(fileUrl);
    return parsed.pathname.replace(/^\/+/, "");
  } catch {
    return fileUrl;
  }
}

/**
 * Delete a file from Cloudflare R2 / S3 (or Supabase Storage fallback).
 */
export async function deleteFileFromStorage(
  fileUrl: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!fileUrl) return { success: true };

    const s3Setup = getS3Client();
    const defaultBucket = s3Setup ? s3Setup.config.bucket : DEFAULT_BUCKET;
    const key = extractStorageKeyFromUrl(fileUrl, defaultBucket);

    if (!key) return { success: true };

    if (s3Setup) {
      const targetBucket = getBucketForKey(s3Setup.config, key);
      await s3Setup.client.send(
        new DeleteObjectCommand({ Bucket: targetBucket, Key: key })
      );
    }

    const supabaseClient = getSupabaseClient();
    if (supabaseClient) {
      await supabaseClient.storage.from(defaultBucket).remove([key]);
    }

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to delete file from storage";
    console.warn("Storage file deletion error:", msg);
    return { success: false, error: msg };
  }
}
