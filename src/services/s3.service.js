const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
} = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const fs = require("fs");
const path = require("path");
const config = require("../utils/config");

class S3Service {
  constructor() {
    this.client = new S3Client({
      region: config.aws.region,
      credentials: {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey,
      },
    });

    this.bucket = config.aws.s3Bucket;
    this.folder = config.aws.s3Folder;
  }

  // Upload file ke S3
  async uploadFile(filePath, filename) {
    try {
      const fileStream = fs.createReadStream(filePath);
      const key = `${this.folder}/${filename}`;

      const upload = new Upload({
        client: this.client,
        params: {
          Bucket: this.bucket,
          Key: key,
          Body: fileStream,
          ContentType: "application/x-mbtiles",
        },
      });

      // Track progress (optional)
      upload.on("httpUploadProgress", (progress) => {
        const percentage = Math.round((progress.loaded / progress.total) * 100);
        console.log(`Upload progress: ${percentage}%`);
      });

      const result = await upload.done();

      return {
        success: true,
        bucket: this.bucket,
        key: key,
        location: result.Location,
        etag: result.ETag,
      };
    } catch (error) {
      console.error("S3 upload error:", error);
      throw new Error(`Failed to upload to S3: ${error.message}`);
    }
  }

  // List semua files di S3
  async listFiles() {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.bucket,
        Prefix: `${this.folder}/`,
      });

      const response = await this.client.send(command);

      if (!response.Contents) {
        return [];
      }

      const files = response.Contents.filter((item) =>
        item.Key.endsWith(".mbtiles")
      ).map((item) => ({
        key: item.Key,
        filename: path.basename(item.Key),
        size: item.Size,
        sizeFormatted: this.formatBytes(item.Size),
        lastModified: item.LastModified,
        etag: item.ETag,
      }));

      return files;
    } catch (error) {
      console.error("S3 list error:", error);
      throw new Error(`Failed to list S3 files: ${error.message}`);
    }
  }

  // Download file dari S3 ke local
  async downloadFile(filename, destPath) {
    try {
      const key = `${this.folder}/${filename}`;

      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      const response = await this.client.send(command);
      const writeStream = fs.createWriteStream(destPath);

      return new Promise((resolve, reject) => {
        response.Body.pipe(writeStream)
          .on("finish", () => resolve({ success: true, path: destPath }))
          .on("error", reject);
      });
    } catch (error) {
      console.error("S3 download error:", error);
      throw new Error(`Failed to download from S3: ${error.message}`);
    }
  }

  // Delete file dari S3
  async deleteFile(filename) {
    try {
      const key = `${this.folder}/${filename}`;

      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      await this.client.send(command);

      return {
        success: true,
        message: "File deleted from S3",
        key: key,
      };
    } catch (error) {
      console.error("S3 delete error:", error);
      throw new Error(`Failed to delete from S3: ${error.message}`);
    }
  }

  // Check if file exists di S3
  async fileExists(filename) {
    try {
      const key = `${this.folder}/${filename}`;

      const command = new HeadObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      await this.client.send(command);
      return true;
    } catch (error) {
      if (error.name === "NotFound") {
        return false;
      }
      throw error;
    }
  }

  // Helper: Format bytes
  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  }
}

module.exports = new S3Service();
