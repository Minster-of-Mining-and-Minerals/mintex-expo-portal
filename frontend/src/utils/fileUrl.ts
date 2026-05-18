export const getFileUrl = (filePath: string) => {
  // const apiBase =
  //   process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";
  const apiBase = process.env.NEXT_PUBLIC_FILE_URL || "http://localhost:4000";

  // const serverBase = apiBase.replace(/\/api\/?$/, "");

  return `${apiBase}/${filePath.replace(/\\/g, "/")}`;
};

export const getFileType = (fileName: string): string => {
  const extension = fileName.toLowerCase().split(".").pop();
  if (
    ["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg"].includes(
      extension || ""
    )
  ) {
    return "image";
  }
  if (["mp4", "webm", "mov", "avi", "mkv", "m4v"].includes(extension || "")) {
    return "video";
  }
  if (["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(extension || "")) {
    return "audio";
  }
  if (extension === "pdf") {
    return "pdf";
  }
  if (["doc", "docx", "txt", "rtf"].includes(extension || "")) {
    return "document";
  }
  return "other";
};