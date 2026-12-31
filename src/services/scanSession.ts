import { OCRResult } from '@/types/receipt';

export interface ScanSessionPayload {
  imageUri: string;
  ocrResult: OCRResult | null;
  createdAt: number;
}

let currentPayload: ScanSessionPayload | null = null;

export function setScanSession(payload: ScanSessionPayload | null): void {
  currentPayload = payload;
}

export function consumeScanSession(): ScanSessionPayload | null {
  const payload = currentPayload;
  currentPayload = null;
  return payload;
}

export function peekScanSession(): ScanSessionPayload | null {
  return currentPayload;
}
