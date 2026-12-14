-- ---------------------------------------------------------------- attractiveness features --

-- Account type: individual consultant vs company. Lets the platform show
-- personal-consultancy opportunities to individuals and company tenders to companies.
alter table organisations add column if not exists account_type text not null default 'company'
  check (account_type in ('individual', 'company'));

-- Bidder scope on an opportunity: who may bid. Derived from the notice text.
-- 'any' means no restriction was stated.
alter table opportunities add column if not exists bidder_scope text not null default 'any'
  check (bidder_scope in ('individual', 'company', 'any'));

-- Approval workflow fields on bid workspaces.
alter table bid_workspaces add column if not exists approval_status text not null default 'draft'
  check (approval_status in ('draft', 'pending_approval', 'approved', 'rejected'));
alter table bid_workspaces add column if not exists approved_by uuid references profiles (id);
alter table bid_workspaces add column if not exists approved_at timestamptz;
alter table bid_workspaces add column if not exists approval_note text;

-- Approval policy per organisation (stored as jsonb).
alter table organisations add column if not exists approval_policy jsonb not null default '{"requireApprovalForBid": false, "approvers": []}'::jsonb;

-- Member invitations already exist in 0001. Ensure index.
create index if not exists organisation_invitations_org_idx on organisation_invitations (organisation_id);

-- AI extraction jobs already exist in 0001. Add a column for the source text snippet.
alter table ai_extraction_jobs add column if not exists source_text text;