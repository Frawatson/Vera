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
    
    const result = await client.uploadFromBytes(objectName, buffer);
    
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
      const result = await client.downloadAsBytes(objectName);
      if (!result.ok) {
        throw new ObjectNotFoundError();
      }
      
      const contentType = this.getContentTypeFromName(objectName);
      
      res.set({
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
      });
      
      res.send(result.value);
    } catch (error) {
      console.error("Error downloading file:", error);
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
}
