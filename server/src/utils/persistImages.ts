export async function persistUploadedImages(
  files: Express.Multer.File[],
): Promise<string[]> {
  return files.map(
    (file) => `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
  );
}