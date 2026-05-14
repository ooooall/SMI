import imageCompression from "browser-image-compression";
import { createClient } from "@/lib/supabase/browser";

export type UploadedAttachment = {
  path: string;
  mime: string;
  size: number;
  width?: number;
  height?: number;
  name: string;
};

async function getImageDimensions(file: File) {
  const bitmap = await createImageBitmap(file);
  return {
    width: bitmap.width,
    height: bitmap.height
  };
}

export async function compressImage(file: File) {
  if (!file.type.startsWith("image/")) return file;

  const compressed = await imageCompression(file, {
    maxSizeMB: 1.2,
    maxWidthOrHeight: 1920,
    initialQuality: 0.82,
    useWebWorker: true,
    fileType: "image/webp"
  });

  return new File([compressed], file.name.replace(/\.[^.]+$/, ".webp"), {
    type: compressed.type || "image/webp"
  });
}

export async function uploadChatAttachment(chatId: string, messageId: string, file: File) {
  const supabase = createClient();
  const finalFile = await compressImage(file);
  const cleanName = finalFile.name.replace(/\s+/g, "-").toLowerCase();
  const path = `${chatId}/${messageId}/${crypto.randomUUID()}-${cleanName}`;

  const { error } = await supabase.storage.from("chat-media").upload(path, finalFile, {
    cacheControl: "3600",
    contentType: finalFile.type,
    upsert: false
  });

  if (error) throw error;

  const dimensions = finalFile.type.startsWith("image/")
    ? await getImageDimensions(finalFile)
    : {};

  return {
    path,
    mime: finalFile.type,
    size: finalFile.size,
    name: finalFile.name,
    ...dimensions
  } satisfies UploadedAttachment;
}

export async function createSignedMediaUrl(path: string) {
  const supabase = createClient();
  const { data, error } = await supabase.storage.from("chat-media").createSignedUrl(path, 3600);

  if (error) throw error;
  return data.signedUrl;
}
