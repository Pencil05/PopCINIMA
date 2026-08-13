import type { MediaProcessor } from "@/lib/ports/media";

export class LocalMediaProcessor implements MediaProcessor {
  async submit(input: {
    sourceKey: string;
    idempotencyKey: string;
    callbackUrl: URL;
  }) {
    void input.callbackUrl;
    return { providerJobId: `local_${input.idempotencyKey}` };
  }
  async inspect(providerJobId: string) {
    return {
      state: providerJobId.startsWith("local_")
        ? ("RUNNING" as const)
        : ("FAILED" as const),
      error: providerJobId.startsWith("local_")
        ? undefined
        : "Unknown local job",
    };
  }
}
