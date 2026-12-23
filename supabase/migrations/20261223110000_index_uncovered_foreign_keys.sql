-- Add B-tree indexes for foreign-key columns that do not already have
-- a usable leading-column index. Existing indexes were inspected first;
-- already-covered foreign keys are intentionally left unchanged.

CREATE INDEX IF NOT EXISTS access_requests_company_id_idx
  ON public.access_requests (company_id);
CREATE INDEX IF NOT EXISTS access_requests_investor_id_idx
  ON public.access_requests (investor_id);
CREATE INDEX IF NOT EXISTS activity_feed_actor_id_idx
  ON public.activity_feed (actor_id);
CREATE INDEX IF NOT EXISTS agent_requests_agent_id_idx
  ON public.agent_requests (agent_id);
CREATE INDEX IF NOT EXISTS agent_requests_company_id_idx
  ON public.agent_requests (company_id);
CREATE INDEX IF NOT EXISTS agent_requests_document_id_idx
  ON public.agent_requests (document_id);
CREATE INDEX IF NOT EXISTS companies_founder_id_idx
  ON public.companies (founder_id);
CREATE INDEX IF NOT EXISTS data_access_logs_company_id_idx
  ON public.data_access_logs (company_id);
CREATE INDEX IF NOT EXISTS data_access_logs_investor_id_idx
  ON public.data_access_logs (investor_id);
CREATE INDEX IF NOT EXISTS document_permissions_granted_by_idx
  ON public.document_permissions (granted_by);
CREATE INDEX IF NOT EXISTS governance_documents_company_id_idx
  ON public.governance_documents (company_id);
CREATE INDEX IF NOT EXISTS governance_documents_uploaded_by_idx
  ON public.governance_documents (uploaded_by);
CREATE INDEX IF NOT EXISTS governance_documents_verified_by_idx
  ON public.governance_documents (verified_by);
CREATE INDEX IF NOT EXISTS invoices_company_id_idx
  ON public.invoices (company_id);
CREATE INDEX IF NOT EXISTS service_tokens_company_id_idx
  ON public.service_tokens (company_id);
CREATE INDEX IF NOT EXISTS staff_members_user_id_idx
  ON public.staff_members (user_id);
CREATE INDEX IF NOT EXISTS team_messages_sender_id_idx
  ON public.team_messages (sender_id);

-- Additional foreign keys introduced by the security, investor, ledger and
-- payment migrations above. Keep the final schema fully covered as well.
CREATE INDEX IF NOT EXISTS investor_document_permissions_document_id_idx
  ON public.investor_document_permissions (document_id);
CREATE INDEX IF NOT EXISTS investor_invitations_invited_by_idx
  ON public.investor_invitations (invited_by);
CREATE INDEX IF NOT EXISTS investor_invitations_investor_identity_id_idx
  ON public.investor_invitations (investor_identity_id);
CREATE INDEX IF NOT EXISTS ledger_entries_correction_of_idx
  ON public.ledger_entries (correction_of);
CREATE INDEX IF NOT EXISTS ledger_entries_created_by_idx
  ON public.ledger_entries (created_by);
CREATE INDEX IF NOT EXISTS payments_user_id_idx
  ON public.payments (user_id);
