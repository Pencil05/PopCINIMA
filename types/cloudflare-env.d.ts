declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    MEDIA: R2Bucket;
    MEDIA_UPLOAD_SIGNING_SECRET?: string;
    PLAYBACK_SIGNING_SECRET?: string;
  }
}
