// src/modules/admin/log/utils/formatLogForAi.ts
import type { IAdminLog } from "../types";

export function formatLogForAi(log: IAdminLog): string {
  const sections: string[] = [];

  const statusText = log.resolved_at
    ? `Resolved (at ${log.resolved_at}${log.resolved_by_name ? ` by ${log.resolved_by_name}` : ""})`
    : "Unresolved";

  sections.push(
    "# Client Error Report",
    "",
    "## Error Summary",
    `- Message: ${log.message || "N/A"}`,
    `- Severity: ${log.severity || "unknown"}`,
    `- Status: ${statusText}`,
    `- Occurrences: ${log.occurrence_count}`,
    `- Log ID: ${log.id}`,
    "",
    "## Trigger & Route",
    `- Action / Method: ${log.method || "N/A"}`,
    `- URL / Route: ${log.url || "N/A"}`,
    `- First Seen: ${log.created_at}`,
    `- Last Occurred: ${log.last_occurred_at || log.updated_at}`,
    "",
    "## Environment & Device",
    `- Platform: ${log.platform || "unknown"}`,
    `- Environment: ${log.environment || "unknown"}`,
    `- App Version: ${log.app_version || "N/A"}`,
    `- OS: ${[log.os, log.os_version].filter(Boolean).join(" ") || "N/A"}`,
    `- Device: ${log.device || "N/A"}`,
    `- Browser: ${log.browser || "N/A"}`,
  );

  if (log.user_agent) {
    sections.push(`- User Agent: ${log.user_agent}`);
  }

  if (log.stack_trace && log.stack_trace.length > 0) {
    sections.push(
      "",
      "## Stack Trace",
      "```text",
      log.stack_trace.join("\n"),
      "```",
    );
  }

  if (log.metadata && Object.keys(log.metadata).length > 0) {
    sections.push(
      "",
      "## Metadata Snapshot",
      "```json",
      JSON.stringify(log.metadata, null, 2),
      "```",
    );
  }

  const storageLines: string[] = [];
  if (log.local_storage_keys && log.local_storage_keys.length > 0) {
    storageLines.push(
      `- Local Storage Keys: ${log.local_storage_keys.join(", ")}`,
    );
  }
  if (log.session_storage_keys && log.session_storage_keys.length > 0) {
    storageLines.push(
      `- Session Storage Keys: ${log.session_storage_keys.join(", ")}`,
    );
  }
  const cookieKeys = log.cookies ? Object.keys(log.cookies) : [];
  if (cookieKeys.length > 0) {
    storageLines.push(`- Cookie Keys: ${cookieKeys.join(", ")}`);
  }

  if (storageLines.length > 0) {
    sections.push("", "## Storage & Cookies Keys", ...storageLines);
  }

  return sections.join("\n");
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand when Clipboard API is unavailable or blocked.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const succeeded = document.execCommand("copy");
    document.body.removeChild(textarea);
    return succeeded;
  } catch {
    return false;
  }
}
