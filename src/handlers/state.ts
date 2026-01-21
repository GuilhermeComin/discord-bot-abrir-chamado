export interface CustomFieldSelection {
  id: string;
  value: string;
}

export interface PendingIssue {
  issueType?: string;
  title?: string;
  description?: string;
  userId: string;
  timestamp: number;
  // Custom fields
  projeto?: CustomFieldSelection;
  objetivo?: CustomFieldSelection;
  roteiro?: CustomFieldSelection;
  atendente?: CustomFieldSelection;
}

export const pendingIssues = new Map<string, PendingIssue>();

const PENDING_ISSUE_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

export function cleanupOldPendingIssues(): void {
  const now = Date.now();
  for (const [key, value] of pendingIssues.entries()) {
    if (now - value.timestamp > PENDING_ISSUE_TIMEOUT_MS) {
      pendingIssues.delete(key);
    }
  }
}

export function createPendingIssue(userId: string): string {
  cleanupOldPendingIssues();
  const key = `${userId}-${Date.now()}`;
  pendingIssues.set(key, {
    userId,
    timestamp: Date.now(),
  });
  return key;
}

export function getPendingIssue(key: string): PendingIssue | undefined {
  return pendingIssues.get(key);
}

export function updatePendingIssue(key: string, updates: Partial<PendingIssue>): void {
  const existing = pendingIssues.get(key);
  if (existing) {
    pendingIssues.set(key, { ...existing, ...updates, timestamp: Date.now() });
  }
}

export function deletePendingIssue(key: string): void {
  pendingIssues.delete(key);
}
