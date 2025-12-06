import { Storage } from "@google-cloud/storage";

const storage = new Storage({
  projectId: "replit-object-storage"
});

export class ObjectStorageService {
  private bucketId: string;
  private bucket: any;

  constructor() {
    this.bucketId = process.env.REPLIT_OBJECT_STORAGE_BUCKET_ID || "";
    if (!this.bucketId) {
      console.warn("REPLIT_OBJECT_STORAGE_BUCKET_ID not set - file uploads will not work");
    }
    this.bucket = storage.bucket(this.bucketId);
  }

  async getObjectEntityUploadURL(fileName: string, contentType: string): Promise<{ url: string; objectPath: string }> {
    const objectPath = `profile-images/${Date.now()}-${fileName}`;
    
    const [signedUrl] = await this.bucket.file(objectPath).getSignedUrl({
      version: "v4",
      action: "write",
      expires: Date.now() + 15 * 60 * 1000,
      contentType,
      extensionHeaders: {
        "x-goog-content-length-range": "0,10485760",
      },
    }, {
      signingEndpoint: process.env.REPLIT_SIDECAR_ENDPOINT
    });

    return { url: signedUrl, objectPath };
  }

  async downloadObject(objectPath: string): Promise<{ buffer: Buffer; contentType: string | undefined }> {
    const file = this.bucket.file(objectPath);
    const [exists] = await file.exists();
    
    if (!exists) {
      throw new Error("File not found");
    }

    const [metadata] = await file.getMetadata();
    const [buffer] = await file.download();

    return {
      buffer,
      contentType: metadata.contentType,
    };
  }

  async deleteObject(objectPath: string): Promise<void> {
    const file = this.bucket.file(objectPath);
    await file.delete({ ignoreNotFound: true });
  }
}

export const objectStorageService = new ObjectStorageService();
