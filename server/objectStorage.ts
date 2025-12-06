import { Client } from "@replit/object-storage";
import { Response } from "express";
import { randomUUID } from "crypto";
import { Readable } from "stream";

const client = new Client();

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class ObjectStorageService {
  constructor() {}

  async uploadFromBuffer(buffer: Buffer, contentType?: string): Promise<string> {
    const objectId = randomUUID();
    const extension = this.getExtensionFromContentType(contentType);
    const objectName = `uploads/${objectId}${extension}`;
    
    const result = await client.uploadFromBytes(objectName, buffer, { compress: false });
    
    if (!result.ok) {
      throw new Error(`Failed to upload: ${result.error.message}`);
    }
    
    return `/objects/${objectName}`;
  }

  private getExtensionFromContentType(contentType?: string): string {
    if (!contentType) return "";
    const map: Record<string, string> = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/gif": ".gif",
      "image/webp": ".webp",
    };
    return map[contentType] || "";
  }

  async downloadObject(objectName: string, res: Response) {
    try {
      const contentType = this.getContentTypeFromName(objectName);
      
      res.set({
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
      });
      
      const stream = await client.downloadAsStream(objectName);
      stream.pipe(res);
      
      stream.on("error", (error: any) => {
        console.error("Stream error:", error);
        if (!res.headersSent) {
          res.status(500).json({ error: "Error streaming file" });
        }
      });
    } catch (error: any) {
      console.error("Error downloading file:", error);
      if (error?.message?.includes("not found") || error?.statusCode === 404) {
        throw new ObjectNotFoundError();
      }
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }

  private getContentTypeFromName(name: string): string {
    const ext = name.split(".").pop()?.toLowerCase();
    const types: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
    };
    return types[ext || ""] || "application/octet-stream";
  }

  async objectExists(objectName: string): Promise<boolean> {
    const result = await client.exists(objectName);
    return result.ok && result.value;
  }

  getObjectNameFromPath(objectPath: string): string | null {
    if (!objectPath.startsWith("/objects/")) {
      return null;
    }
    return objectPath.slice("/objects/".length);
  }

  async getObjectAsBuffer(objectName: string): Promise<Buffer | null> {
    try {
      if (!objectName) return null;
      
      const result = await client.downloadAsBytes(objectName);
      if (!result.ok) {
        console.error("Failed to download object:", result.error);
        return null;
      }
      const value = result.value as unknown as ArrayBuffer | Uint8Array;
      return Buffer.from(value);
    } catch (error) {
      console.error("Error getting object as buffer:", error);
      return null;
    }
  }
}
