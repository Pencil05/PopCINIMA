export type UploadPart = { partNumber: number; etag: string };

export interface MediaStorage {
  createMultipartUpload(input: {
    objectKey: string;
    contentType: string;
    bytes: number;
  }): Promise<{ uploadId: string }>;
  signUploadPart(input: {
    objectKey: string;
    uploadId: string;
    partNumber: number;
    expiresInSeconds: number;
  }): Promise<URL>;
  completeMultipartUpload(input: {
    objectKey: string;
    uploadId: string;
    parts: UploadPart[];
  }): Promise<void>;
  createPlaybackUrl(objectKey: string, expiresInSeconds: number): Promise<URL>;
}

export interface MediaProcessor {
  submit(input: {
    sourceKey: string;
    idempotencyKey: string;
    callbackUrl: URL;
  }): Promise<{ providerJobId: string }>;
  inspect(
    providerJobId: string,
  ): Promise<{ state: "RUNNING" | "COMPLETED" | "FAILED"; error?: string }>;
}
