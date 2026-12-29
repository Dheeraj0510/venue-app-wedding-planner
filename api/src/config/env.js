const dotenv = require("dotenv");
const { z } = require("zod");
const { isIP } = require("node:net");

dotenv.config();

const trustedProxySchema = z.string().refine((proxy) => {
  const [address, prefix, ...extra] = proxy.split("/");
  if (!address || extra.length > 0) {
    return false;
  }

  const family = isIP(address);
  if (family === 0) {
    return prefix === undefined && ["loopback", "linklocal", "uniquelocal"].includes(address);
  }

  if (prefix === undefined) {
    return true;
  }

  return /^\d+$/.test(prefix) && Number(prefix) <= (family === 4 ? 32 : 128);
});

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  TRUSTED_PROXIES: z.string().default("").transform((value) =>
    value.split(",").map((proxy) => proxy.trim()).filter(Boolean)
  ).pipe(z.array(trustedProxySchema)),
  MONGODB_URI: z.string().min(1),
  ACCESS_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1).optional(),
  CLOUDINARY_API_KEY: z.string().trim().min(1).optional(),
  CLOUDINARY_API_SECRET: z.string().trim().min(1).optional(),
  MAX_IMAGE_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
  MAX_VIDEO_BYTES: z.coerce.number().int().positive().default(50 * 1024 * 1024)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

module.exports = parsed.data;
