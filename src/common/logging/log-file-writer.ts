import * as fs from 'fs';
import * as path from 'path';

function timestampForFilename(): string {
  return new Date().toISOString().replace(/:/g, '-');
}

export class LogFileWriter {
  private readonly logFilePath: string;
  private readonly logDir: string;
  private readonly maxFileSizeBytes: number;

  constructor(cwd: string, maxFileSizeKilobytes: number) {
    this.logDir = path.join(cwd, 'logs');
    this.logFilePath = path.join(this.logDir, 'app.log');
    this.maxFileSizeBytes = Math.max(1, maxFileSizeKilobytes) * 1024;
  }

  ensureDir(): void {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  appendLine(line: string): void {
    this.ensureDir();
    const newBytes = Buffer.byteLength(line, 'utf8') + 1;
    if (fs.existsSync(this.logFilePath)) {
      const stat = fs.statSync(this.logFilePath);
      if (stat.size + newBytes > this.maxFileSizeBytes) {
        this.rotate();
      }
    }
    fs.appendFileSync(this.logFilePath, `${line}\n`, { encoding: 'utf8' });
  }

  private rotate(): void {
    if (fs.existsSync(this.logFilePath)) {
      const rotated = path.join(
        this.logDir,
        `app-${timestampForFilename()}.log`,
      );
      fs.renameSync(this.logFilePath, rotated);
    }
  }
}
