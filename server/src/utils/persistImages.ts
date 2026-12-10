import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

export async function persistUploadedImages(
  files: Express.Multer.File[],
): Promise<string[]> {
  const uploadDir = path.join(__dirname, "../../uploads/");
  await fs.mkdir(uploadDir, { recursive: true });

  const urls: string[] = [];
  for (const file of files) {
    const ext = file.mimetype === "image/png" ? "png" : "jpg";
    const name = `${randomUUID()}.${ext}`;
    await fs.writeFile(path.join(uploadDir, name), file.buffer);
    urls.push(`/uploads/${name}`);
  }
  return urls;
}