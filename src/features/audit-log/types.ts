/**
 * Audit Log — GET /membership/v1/recurring/audits?offset=&limit=
 */

/** Default page size for the Audit Log list. */
export const AUDIT_LOG_PAGE_SIZE = 25;

/** Raw row from GET /membership/v1/recurring/audits. */
export type AuditApiRow = {
  id: number | string;
  action_type?: string | null;
  module_name?: string | null;
  table_name?: string | null;
  table_id?: number | string | null;
  data_key?: string | number | null;
  approval_id?: number | string | null;
  old_data?: unknown;
  new_data?: unknown;
  note?: string | null;
  created_by?: string | number | null;
  created_by_name?: string | null;
  created_at?: string | null;
};

export type AuditsListResponse = {
  status: boolean;
  message: string;
  message_i18n?: string | null;
  data: AuditApiRow[] | null;
  error_code?: string | null;
  meta?: {
    total?: number | null;
    total_record?: number | null;
    page?: number | null;
    per_page?: number | null;
    offset?: number | null;
    limit?: number | null;
  } | null;
  timestamp?: string | null;
};

/** One audit entry shaped for the Audit Log UI. */
export type AuditLogEntry = {
  id: string;
  actionType: string;
  moduleName: string;
  tableName: string;
  dataKey: string;
  approvalId: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  note: string;
  createdBy: string;
  createdAt: string | null;
};

export type AuditsPage = {
  entries: AuditLogEntry[];
  total: number;
  offset: number;
  limit: number;
};
