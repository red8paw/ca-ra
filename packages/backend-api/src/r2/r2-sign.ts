import { AwsClient } from "aws4fetch";
import { z } from "zod";

/** The R2_* variables: in .env, in the Pages settings (the Function) and in CI. */
export const r2ConfigSchema = z
  .object({
    R2_ACCOUNT_ID: z.string().min(1),
    R2_BUCKET: z.string().min(1),
    R2_ACCESS_KEY_ID: z.string().min(1),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
  })
  .transform((env) => ({
    accountId: env.R2_ACCOUNT_ID,
    bucket: env.R2_BUCKET,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  }));

export type R2Config = z.infer<typeof r2ConfigSchema>;

/** A link that lets anyone holding it read (GET) or write (PUT) one file, for `seconds`. */
export type SignR2 = (method: "GET" | "PUT", key: string, seconds: number) => Promise<string>;

// R2 speaks the S3 API: a presigned URL is SigV4 with the signature in the query string.
export const createR2Signer = (config: R2Config): SignR2 => {
  const aws = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  return async (method, key, seconds) => {
    const url = new URL(
      `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}/${key}`,
    );
    url.searchParams.set("X-Amz-Expires", String(seconds));
    const signed = await aws.sign(new Request(url, { method }), { aws: { signQuery: true } });
    return signed.url;
  };
};
