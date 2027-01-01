import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { OCRResult } from '@/types/receipt';
import { parseReceiptLines } from '@/utils/receiptParser';

export interface OcrAvailability {
  available: boolean;
  engine: string;
  reason?: string;
}

interface TextExtractorModule {
  isSupported: boolean;
  extractTextFromImage: (uri: string) => Promise<string[]>;
}

function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

function loadTextExtractor(): TextExtractorModule | null {
  if (Platform.OS === 'web' || isExpoGo()) return null;
  try {
    // Check globalThis.expo.modules first without importing expo-modules-core at top-level
    const expoGlobal = (
      globalThis as { expo?: { modules?: Record<string, unknown> } }
    ).expo;
    const directNativeMod = expoGlobal?.modules?.ExpoTextExtractor;
    if (!directNativeMod) {
      // Fallback lazy check only if globalThis.expo is initialized
      if (!expoGlobal) return null;
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const core = require('expo-modules-core') as {
        requireOptionalNativeModule?: (name: string) => unknown;
      };
      if (!core?.requireOptionalNativeModule?.('ExpoTextExtractor')) return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-text-extractor') as Partial<TextExtractorModule>;
    if (typeof mod?.extractTextFromImage === 'function') {
      return {
        isSupported: Boolean(mod.isSupported),
        extractTextFromImage: mod.extractTextFromImage,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getOcrAvailability(): OcrAvailability {
  const engine =
    Platform.OS === 'ios'
      ? 'Apple Vision OCR'
      : Platform.OS === 'android'
        ? 'Google ML Kit OCR'
        : 'Native On-Device OCR';

  if (Platform.OS === 'web') {
    return {
      available: false,
      engine,
      reason: 'On-device OCR is only available on iOS and Android devices.',
    };
  }

  const mod = loadTextExtractor();
  if (!mod) {
    return {
      available: false,
      engine,
      reason:
        'Native OCR module is not bundled in Expo Go. Build an Expo development build (`npx eas-cli@latest build --profile development --platform android` or `npx expo run:android`) to run real on-device OCR.',
    };
  }

  if (!mod.isSupported) {
    return {
      available: false,
      engine,
      reason: `${engine} reports it is not supported on this device.`,
    };
  }

  return { available: true, engine };
}

export interface ImageQualityCheck {
  ok: boolean;
  warnings: string[];
  width: number;
  height: number;
}

export function validateReceiptImageDimensions(
  width: number,
  height: number
): ImageQualityCheck {
  const warnings: string[] = [];
  if (!width || !height) {
    return { ok: false, warnings: ['Unable to read image dimensions.'], width, height };
  }
  const minSide = Math.min(width, height);
  if (minSide < 350) {
    return {
      ok: false,
      warnings: ['Image resolution is too low for reliable OCR. Capture a closer, sharper photo.'],
      width,
      height,
    };
  }
  if (minSide < 700) {
    warnings.push('Moderate resolution detected. Blurry or tiny text may need manual correction.');
  }
  return { ok: true, warnings, width, height };
}

export async function prepareReceiptImage(
  uri: string,
  options?: { rotateDegrees?: number; maxWidth?: number; width?: number }
): Promise<{ uri: string; width: number; height: number }> {
  const context = ImageManipulator.manipulate(uri);
  const rotate = options?.rotateDegrees ?? 0;
  if (rotate % 360 !== 0) {
    context.rotate(rotate % 360);
  }
  const maxWidth = options?.maxWidth ?? 2000;
  if (options?.width && options.width > maxWidth) {
    context.resize({ width: maxWidth });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.92,
    format: SaveFormat.JPEG,
  });
  return {
    uri: saved.uri,
    width: saved.width,
    height: saved.height,
  };
}

export async function runReceiptOcr(imageUri: string): Promise<OCRResult> {
  const availability = getOcrAvailability();
  if (!availability.available) {
    throw new Error(availability.reason || 'On-device OCR is unavailable on this build.');
  }

  const mod = loadTextExtractor();
  if (!mod) {
    throw new Error('Native OCR module could not be loaded.');
  }

  const rawLines = await mod.extractTextFromImage(imageUri);
  const normalizedLines = Array.isArray(rawLines) ? rawLines : [];
  return parseReceiptLines(normalizedLines, availability.engine, null);
}
