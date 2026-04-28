export interface RegistrationImportResult {
  eventId: number;
  eventName: string;
  processedRows: number;
  importedCount: number;
  skippedCount: number;
  messages: string[];
}
