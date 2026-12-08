import { AwsClient } from "aws4fetch";
import { z } from "zod";

/** The S3_* variables: in .env, in the Pages settings (the Function) and in CI. A read-only key is enough. */
export const s3ConfigSchema = z
  .object({
    S3_ENDPOINT: z.url({ protocol: /^https$/ }),
    S3_REGION: z.string().min(1),
    S3_BUCKET: z.string().min(1),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
  })
  .transform((env) => ({
    endpoint: env.S3_ENDPOINT.replace(/\/$/, ""),
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  }));

export type S3Config = z.infer<typeof s3ConfigSchema>;

/** A link that lets anyone holding it read (GET) one file, for `seconds`. */
export type SignS3 = (key: string, seconds: number) => Promise<string>;

// D81: any S3 API (Sam's NAS). A presigned URL is SigV4 with the signature in the query string;
// path style (endpoint/bucket/key), which every S3 server takes.
export const createS3Signer = (config: S3Config): SignS3 => {
  const aws = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: config.region,
  });
  return async (key, seconds) => {
    const url = new URL(`${config.endpoint}/${config.bucket}/${key}`);
    url.searchParams.set("X-Amz-Expires", String(seconds));
    const signed = await aws.sign(new Request(url, { method: "GET" }), {
      aws: { signQuery: true },
    });
    return signed.url;
  };
};
