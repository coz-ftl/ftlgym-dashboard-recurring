/**
 * Approvals — configuration change requests waiting for a decision.
 * List: GET /membership/v1/recurring/approvals?offset=&limit=
 */

export type ApprovalStatus = "pending" | "approved" | "rejected";

/** Default page size for the Approvals list. */
export const APPROVALS_PAGE_SIZE = 25;

/** Raw row from GET /membership/v1/recurring/approvals. */
export type ApprovalApiRow = {
  id: number | string;
  approval_type?: string | null;
  module_name?: string | null;
  table_name?: string | null;
  table_id?: number | string | null;
  data_key?: string | number | null;
  old_data?: unknown;
  new_data?: unknown;
  status?: string | null;
  note?: string | null;
  created_by?: string | number | null;
  created_by_name?: string | null;
  created_at?: string | null;
  approved_by?: string | number | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
};

export type ApprovalsListResponse = {
  status: boolean;
  message: string;
  message_i18n?: string | null;
  data: ApprovalApiRow[] | null;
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

export type ApprovalDecision = "approved" | "rejected";

export type ApprovalDecideResponse = {
  status: boolean;
  message: string;
};

/** One approval request shaped for the Approvals UI. */
export type ApprovalRequest = {
  id: string;
  approvalType: string;
  moduleName: string;
  tableName: string;
  /** Primary key of the target table row when present. */
  tableId: string;
  dataKey: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  status: ApprovalStatus;
  note: string;
  createdBy: string;
  createdAt: string | null;
  approvedBy: string;
  approvedAt: string | null;
};

export type ApprovalsPage = {
  requests: ApprovalRequest[];
  total: number;
  offset: number;
  limit: number;
};
