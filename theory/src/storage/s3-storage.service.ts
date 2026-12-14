import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { UploadedImageFile } from './uploaded-image.type';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

@Injectable()
export class S3StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly region: string;

  constructor(private readonly config: ConfigService) {
    this.region = this.config.get<string>('AWS_REGION') ?? 'eu-north-1';
    this.bucket =
      this.config.get<string>('AWS_BUCKET_NAME') ?? 's3-instructor-bucket';

    const accessKeyId = this.config.get<string>('AWS_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('AWS_SECRET_ACCESS_KEY');

    this.client = new S3Client({
      region: this.region,
      ...(accessKeyId && secretAccessKey
        ? { credentials: { accessKeyId, secretAccessKey } }
        : {}),
    });
  }

  async uploadTicketQuestionImage(
    ticketId: string,
    file: UploadedImageFile,
  ): Promise<string> {
    return this.uploadImage(`tickets/${ticketId}`, file);
  }

  private async uploadImage(
    folder: string,
    file: UploadedImageFile,
  ): Promise<string> {
    if (
      !this.config.get<string>('AWS_ACCESS_KEY_ID') ||
      !this.config.get<string>('AWS_SECRET_ACCESS_KEY')
    ) {
      throw new BadRequestException('AWS credentials are not configured');
    }

    const mime = file.mimetype.toLowerCase();
    if (!ALLOWED_MIME.has(mime)) {
      throw new BadRequestException('Unsupported image type');
    }
    const ext = EXT_BY_MIME[mime] ?? 'bin';
    const key = `${folder}/${randomUUID()}.${ext}`;

    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: mime,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
    } catch {
      throw new InternalServerErrorException('Failed to upload image');
    }

    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/')}`;
  }
}