import type { SignatureComponent } from "@syncfusion/ej2-react-inputs";

export function base64ToPngFile(
  base64: string,
  filename = "signature.png",
): File {
  const dataUrl = base64.startsWith("data:")
    ? base64
    : `data:image/png;base64,${base64}`;
  const parts = dataUrl.split(",");
  const mime = parts[0]?.match(/:(.*?);/)?.[1] ?? "image/png";
  const byteString = atob(parts[1] ?? "");
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new File([ab], filename, { type: mime });
}

export function isSignatureEmpty(
  signature: SignatureComponent | null | undefined,
): boolean {
  if (!signature) return true;
  return signature.isEmpty();
}
