import type { SignatureComponent } from '@syncfusion/ej2-react-inputs'

const SIGNATURE_FONT =
  '"Segoe Script", "Brush Script MT", "Apple Chancery", cursive'

export function base64ToPngFile(
  base64: string,
  filename = 'signature.png',
): File {
  const dataUrl = base64.startsWith('data:')
    ? base64
    : `data:image/png;base64,${base64}`
  const parts = dataUrl.split(',')
  const mime =
    parts[0]?.match(/:(.*?);/)?.[1] ?? 'image/png'
  const byteString = atob(parts[1] ?? '')
  const ab = new ArrayBuffer(byteString.length)
  const ia = new Uint8Array(ab)
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i)
  }
  return new File([ab], filename, { type: mime })
}

export function blobToPngFile(blob: Blob, filename = 'signature.png'): File {
  return new File([blob], filename, { type: blob.type || 'image/png' })
}

export function isSignatureEmpty(
  signature: SignatureComponent | null | undefined,
): boolean {
  if (!signature) return true
  return signature.isEmpty()
}

export async function typedNameToPngFile(
  name: string,
  filename = 'signature.png',
): Promise<File> {
  const trimmed = name.trim()
  const canvas = document.createElement('canvas')
  const width = 400
  const height = 120
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas not supported')
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#111827'
  ctx.font = `36px ${SIGNATURE_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(trimmed, width / 2, height / 2)

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result)
        else reject(new Error('Failed to export signature'))
      },
      'image/png',
    )
  })

  return blobToPngFile(blob, filename)
}

export function signatureComponentToPngFile(
  signature: SignatureComponent,
  filename = 'signature.png',
): File {
  const blob = signature.saveAsBlob()
  return blobToPngFile(blob, filename)
}

export function drawTypedNameOnSignature(
  signature: SignatureComponent,
  name: string,
): void {
  signature.clear()
  signature.draw(name.trim(), SIGNATURE_FONT, 36)
}
