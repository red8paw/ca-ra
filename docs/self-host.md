# Self-host the song files

What the NAS must give the app (D81), and how to check that it reads. The app only needs an S3 API on a public
HTTPS host: Sam's setup is Garage behind a Cloudflare Tunnel, but any S3 API with the points below works.

## What the app needs

1. **An S3 API** with SigV4 links signed in the query (presigned URLs), path style:
   `https://<host>/<bucket>/<ISRC>/<file>`. Garage's region is `garage`; a signature for another region gets
   HTTP 400 "unexpected scope".
2. **One private bucket** (`ca-ra-dev`): song files at `<ISRC>/<file>` (`original.m4a`, `instrumental.m4a`,
   `vocals.m4a`, `karaoke.json`, `cover.jpg`). No public read.
3. **Two keys:**
   - **read only** (`ca-ra-web`): the Pages Function, the tests and CI;
   - **read and write**: `song-library`'s `upload`. To set CORS on Garage, this key must also own the bucket.
4. **CORS on the bucket**, for the site, its preview deployments and localhost (`pnpm dev`, `vite preview` for
   E2E). The player reads the audio with Web Audio and the cover's pixels, so both need it (D57, D72).
5. **Byte ranges** (HTTP 206), so the player can seek.
6. **A public HTTPS host** for the API: a Cloudflare Tunnel, so the NAS opens no port.

## Garage

The S3 part of `garage.toml`:

```toml
[s3_api]
s3_region = "garage"
api_bind_addr = "[::]:3900"
```

The bucket and the keys:

```sh
garage bucket create ca-ra-dev
garage key create ca-ra-web
garage bucket allow --read ca-ra-dev --key ca-ra-web
garage key create ca-ra-upload   # any name
garage bucket allow --read --write --owner ca-ra-dev --key ca-ra-upload
```

CORS, with the upload key (`cors.json` is the bucket's rule today):

```json
{
  "CORSRules": [
    {
      "AllowedHeaders": ["*"],
      "AllowedMethods": ["GET", "HEAD"],
      "AllowedOrigins": [
        "https://cara-99y.pages.dev",
        "https://*.cara-99y.pages.dev",
        "http://localhost:5173",
        "http://localhost:4173",
        "http://localhost:4175"
      ],
      "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges", "ETag"],
      "MaxAgeSeconds": 3600
    }
  ]
}
```

```sh
aws s3api put-bucket-cors --bucket ca-ra-dev --cors-configuration file://cors.json
aws s3api get-bucket-cors --bucket ca-ra-dev
```

## Cloudflare Tunnel

`cloudflared`'s `config.yml` on the NAS: the public host goes to Garage's S3 port.

```yaml
tunnel: <tunnel id>
credentials-file: /etc/cloudflared/<tunnel id>.json
ingress:
  - hostname: s3.example.com
    service: http://localhost:3900
  - service: http_status:404
```

- **Don't set `httpHostHeader`.** The signature covers the `Host` header, so Garage must see the public host name.
- **Turn off the cache for this host:** a Cloudflare Cache Rule, "Bypass cache" for `s3.example.com`, then purge it.
  Cloudflare caches `.jpg` and ignores `Vary: Origin`, so a cover first fetched without CORS is served without the
  CORS header for up to 4 h (D81, still open).

## Where the keys go

| Who                         | Where                                               | Variables                                                                                           |
| --------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Tests, `wrangler pages dev` | root `.env`, `apps/web/.dev.vars`                   | `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`                 |
| The Pages Function          | Cloudflare Pages → Settings → Variables and Secrets | the same, read-only key                                                                             |
| CI                          | GitHub → Settings → Secrets and variables → Actions | the same, read-only key                                                                             |
| `song-library` `upload`     | `services/song-library/.env`                        | `AWS_ENDPOINT_URL`, `AWS_DEFAULT_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET` |

## Check that it reads

**By hand**, with the AWS CLI and `services/song-library/.env` loaded (it signs the same kind of link as the
Function). `XXE2E2600001` is an E2E test song, so its files are always there:

```sh
url=$(aws s3 presign s3://ca-ra-dev/XXE2E2600001/cover.jpg --expires-in 60)
curl -s -o /dev/null -D - -H "Origin: https://cara-99y.pages.dev" "$url"  # 200, access-control-allow-origin
curl -s -o /dev/null -w '%{http_code}\n' -H "Range: bytes=0-1" "$url"      # 206: seeking works
curl -s -o /dev/null -w '%{http_code}\n' "${url%%\?*}"                     # 403: no link, no file
```

**The test**, with the read-only key in the root `.env` (skipped without it):

```sh
pnpm --filter @ca-ra/backend-api test s3-sign
```

It signs a link like the Function, then checks the file, the CORS header, a byte range, and that a changed or
unsigned link is refused.

**The test files** are uploaded once, with the upload key: the tests only read, because the NAS can't delete
(D46). To put them back, see `packages/backend-api/src/supabase/test-files.ts`.
