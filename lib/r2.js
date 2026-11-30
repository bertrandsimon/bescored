import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function trimSlashes(value = "") {
  return String(value || "").replace(/^\/+|\/+$/g, "");
}

export function resolveR2ImageUrl(imageUrl = "") {
  const src = String(imageUrl || "").trim();
  if (!src) return src;
  if (/^https?:\/\//i.test(src)) return src;

  const base = trimSlashes(process.env.R2_PUBLIC_BASE_URL || "");
  if (!base) return src;

  const prefix = trimSlashes(
    process.env.R2_BUCKET_PREFIX || "bescored-images/news"
  );
  const filename = src.split("/").filter(Boolean).pop();

  return [base, prefix, filename].filter(Boolean).join("/");
}

function sanitizeFilename(name = "") {
  const base = String(name).split(/[/\\]/).pop() || "image";
  const cleaned = base
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || `image-${Date.now()}.jpg`;
}

function env(name) {
  return String(process.env[name] || "").trim();
}

function getR2Client() {
  const accountId = env("R2_ACCOUNT_ID");
  const accessKeyId = env("R2_ACCESS_KEY_ID");
  const secretAccessKey = env("R2_SECRET_ACCESS_KEY");
  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing Cloudflare R2 credentials");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

function imagesRoot() {
  const newsPrefix = trimSlashes(
    env("R2_BUCKET_PREFIX") || "bescored-images/news"
  );
  return newsPrefix.replace(/\/news$/i, "") || "bescored-images";
}

export async function uploadR2Image({
  folder = "news",
  filename,
  buffer,
  contentType,
}) {
  const bucket = env("R2_BUCKET_NAME");
  const base = trimSlashes(env("R2_PUBLIC_BASE_URL"));
  if (!bucket || !base) {
    throw new Error("Missing R2 bucket configuration");
  }

  const prefix = `${imagesRoot()}/${trimSlashes(folder) || "news"}`;
  const safeName = sanitizeFilename(filename);
  const key = `${prefix}/${safeName}`;
  const client = getR2Client();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType || "application/octet-stream",
    })
  );

  return {
    key,
    filename: safeName,
    url: `${base}/${key}`,
  };
}

export async function uploadNewsImage(opts) {
  return uploadR2Image({ ...opts, folder: "news" });
}

export async function uploadChroniquesImage(opts) {
  return uploadR2Image({ ...opts, folder: "chroniques" });
}
