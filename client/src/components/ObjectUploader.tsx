import { useState, useEffect } from "react";
import Uppy from "@uppy/core";
import Dashboard from "@uppy/react/lib/Dashboard";
import AwsS3 from "@uppy/aws-s3";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

interface ObjectUploaderProps {
  onUploadComplete: (objectPath: string) => void;
  buttonText?: string;
}

export function ObjectUploader({ onUploadComplete, buttonText = "Upload Photo" }: ObjectUploaderProps) {
  const [showUploader, setShowUploader] = useState(false);
  const [uppy] = useState(() => {
    const uppyInstance = new Uppy({
      restrictions: {
        maxNumberOfFiles: 1,
        allowedFileTypes: ["image/*"],
        maxFileSize: 10 * 1024 * 1024,
      },
      autoProceed: true,
    });

    uppyInstance.use(AwsS3, {
      shouldUseMultipart: false,
      async getUploadParameters(file: any) {
        const response = await fetch("/api/objects/upload-url", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to get upload URL");
        }

        const { url, objectPath } = await response.json();

        file.meta.objectPath = objectPath;

        return {
          method: "PUT" as const,
          url,
          headers: {
            "Content-Type": file.type || "application/octet-stream",
          },
        };
      },
    });

    return uppyInstance;
  });

  useEffect(() => {
    const handleUploadSuccess = (file: any) => {
      if (file?.meta?.objectPath) {
        onUploadComplete(file.meta.objectPath);
        setShowUploader(false);
        uppy.clear();
      }
    };

    uppy.on("upload-success", handleUploadSuccess);
    
    return () => {
      uppy.off("upload-success", handleUploadSuccess);
    };
  }, [uppy, onUploadComplete]);

  useEffect(() => {
    return () => {
      uppy.clear();
    };
  }, [uppy]);

  if (!showUploader) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => setShowUploader(true)}
        className="w-full"
        data-testid="button-upload-photo"
      >
        <Upload className="h-4 w-4 mr-2" />
        {buttonText}
      </Button>
    );
  }

  return (
    <div className="space-y-4">
      <Dashboard
        uppy={uppy}
        height={300}
        showProgressDetails
        proudlyDisplayPoweredByUppy={false}
        note="Images only, up to 10 MB"
      />
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          setShowUploader(false);
          uppy.clear();
        }}
        className="w-full"
        data-testid="button-cancel-upload"
      >
        Cancel
      </Button>
    </div>
  );
}
