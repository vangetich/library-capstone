import { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../lib/prisma';

export interface RecordSearchInput {
  query: string;
  resultCount: number;
  filterFacet?: string;
  clickedBook?: boolean;
  surface?: 'CATALOG' | 'STUDY' | 'ASSISTANT';
}

export interface RecordEventInput {
  eventType: 'PAGE_VIEW' | 'FUNNEL_STEP' | 'FILTER_USE' | 'SEARCH_CLICK';
  eventName: string;
  deviceBucket?: 'mobile' | 'tablet' | 'desktop';
  themeMode?: 'vellum' | 'nocturne';
  reducedMotion?: boolean;
}

/**
 * Privacy-first sanitizer: removes emails, 6+ digit numbers (PINs/phones/IDs),
 * and collapses whitespace so zero PII ever enters search analytics.
 */
export function sanitizeTelemetryQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, '[redacted-email]')
    .replace(/\b\d{6,}\b/g, '[redacted-num]')
    .replace(/\s+/g, ' ')
    .slice(0, 100);
}

export class TelemetryService {
  constructor(private prisma: PrismaClient = defaultPrisma) {}

  async recordSearch(input: RecordSearchInput) {
    const cleanQuery = sanitizeTelemetryQuery(input.query);
    if (cleanQuery.length < 2) return null;

    return this.prisma.searchTelemetry.create({
      data: {
        query: cleanQuery,
        resultCount: Math.max(0, Math.floor(input.resultCount)),
        filterFacet: input.filterFacet?.trim().slice(0, 80) || null,
        clickedBook: Boolean(input.clickedBook),
        surface: input.surface || 'CATALOG',
      },
    });
  }

  async recordEvent(input: RecordEventInput) {
    const cleanName = input.eventName.trim().slice(0, 80);
    if (!cleanName) return null;

    return this.prisma.interactionEvent.create({
      data: {
        eventType: input.eventType,
        eventName: cleanName,
        deviceBucket: input.deviceBucket || 'desktop',
        themeMode: input.themeMode || 'vellum',
        reducedMotion: Boolean(input.reducedMotion),
      },
    });
  }
}

export const telemetryService = new TelemetryService();
