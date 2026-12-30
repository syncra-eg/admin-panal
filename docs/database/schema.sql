-- =====================================================================
-- Syncra Admin Panel: MySQL 8 schema (also runs on MariaDB 10.6+)
-- Matches the front-end data model in src/lib/db/types.ts.
--
-- Rules
--   * Every business table has unit_id. The data layer must ALWAYS filter
--     by the signed-in user's unit (MySQL has no row-level security).
--   * IDs are strings made by the app (e.g. "lead_k3j9x2ab"), VARCHAR(40).
--   * Money is DECIMAL(12,2) in EGP. Times are UTC DATETIME.
--   * Values the UI works out (invoice status, totals, project progress)
--     are NOT stored; see the views at the end.
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- 1. Units, users, access
-- ---------------------------------------------------------------------

CREATE TABLE business_units (
  id          VARCHAR(20)  NOT NULL,              -- 'solutions' | 'academy' | 'training'
  name        VARCHAR(100) NOT NULL,
  is_active   BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id             VARCHAR(40)  NOT NULL,
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(190) NOT NULL,
  password_hash  VARCHAR(255) NULL,                -- bcrypt/argon2; NULL for Google-only accounts
  google_sub     VARCHAR(64)  NULL,                -- for "Sign in with Google" later
  is_owner       BOOLEAN      NOT NULL DEFAULT FALSE, -- founders: see aggregated numbers of all units
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login_at  DATETIME     NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_google (google_sub)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Which units a user can open, and their role inside each unit.
CREATE TABLE memberships (
  user_id     VARCHAR(40) NOT NULL,
  unit_id     VARCHAR(20) NOT NULL,
  role        ENUM('admin','sales','automation') NOT NULL,
  created_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, unit_id),
  KEY ix_memberships_unit (unit_id),
  CONSTRAINT fk_mem_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_mem_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Login sessions (the front end uses a signed cookie; store the hash of its token here).
CREATE TABLE sessions (
  id          VARCHAR(40)  NOT NULL,
  user_id     VARCHAR(40)  NOT NULL,
  token_hash  CHAR(64)     NOT NULL,               -- sha256 of the cookie token
  unit_id     VARCHAR(20)  NOT NULL,               -- unit currently open
  expires_at  DATETIME     NOT NULL,
  ip          VARCHAR(45)  NULL,
  user_agent  VARCHAR(255) NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sessions_token (token_hash),
  KEY ix_sessions_user (user_id),
  CONSTRAINT fk_ses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ses_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Unit settings and lists
-- ---------------------------------------------------------------------

CREATE TABLE unit_settings (
  unit_id          VARCHAR(20)  NOT NULL,
  company_name     VARCHAR(150) NOT NULL,
  company_email    VARCHAR(190) NOT NULL DEFAULT '',
  company_phone    VARCHAR(40)  NOT NULL DEFAULT '',
  company_address  VARCHAR(255) NOT NULL DEFAULT '',
  invoice_notes    TEXT         NULL,              -- printed on every new invoice
  currency         CHAR(3)      NOT NULL DEFAULT 'EGP',
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (unit_id),
  CONSTRAINT fk_set_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tags (
  id       VARCHAR(40) NOT NULL,
  unit_id  VARCHAR(20) NOT NULL,
  name     VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tags_name (unit_id, name),
  CONSTRAINT fk_tag_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE lost_reasons (
  id        VARCHAR(40)  NOT NULL,
  unit_id   VARCHAR(20)  NOT NULL,
  name      VARCHAR(120) NOT NULL,
  position  SMALLINT     NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lost_name (unit_id, name),
  CONSTRAINT fk_lost_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Google Docs templates (quote, contract, meeting minutes, handover).
CREATE TABLE doc_templates (
  id          VARCHAR(40)  NOT NULL,
  unit_id     VARCHAR(20)  NOT NULL,
  name        VARCHAR(150) NOT NULL,
  kind        ENUM('quote','contract','minutes','handover','other') NOT NULL DEFAULT 'other',
  url         VARCHAR(500) NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_tpl_unit (unit_id),
  CONSTRAINT fk_tpl_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Safe running numbers per unit and year: Q-2026-001, INV-2026-014.
-- Use: UPDATE ... SET last_value = LAST_INSERT_ID(last_value + 1) inside the same transaction.
CREATE TABLE number_sequences (
  unit_id     VARCHAR(20) NOT NULL,
  kind        ENUM('quote','invoice') NOT NULL,
  year        SMALLINT    NOT NULL,
  last_value  INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (unit_id, kind, year),
  CONSTRAINT fk_seq_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Services catalog
-- ---------------------------------------------------------------------

CREATE TABLE services (
  id             VARCHAR(40)   NOT NULL,
  unit_id        VARCHAR(20)   NOT NULL,
  name           VARCHAR(150)  NOT NULL,
  description    TEXT          NULL,
  price_from     DECIMAL(12,2) NOT NULL DEFAULT 0,
  duration_days  SMALLINT      NOT NULL DEFAULT 14,
  is_recurring   BOOLEAN       NOT NULL DEFAULT FALSE,   -- monthly plan
  is_active      BOOLEAN       NOT NULL DEFAULT TRUE,    -- hidden services stay for old records
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_svc_unit (unit_id, is_active),
  CONSTRAINT fk_svc_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Phases become tasks when a project starts from the service.
CREATE TABLE service_phases (
  id          VARCHAR(40)  NOT NULL,
  service_id  VARCHAR(40)  NOT NULL,
  position    SMALLINT     NOT NULL,
  name        VARCHAR(150) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_phase_pos (service_id, position),
  CONSTRAINT fk_phase_svc FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. CRM: imports, leads, clients, activity
-- ---------------------------------------------------------------------

CREATE TABLE lead_imports (
  id          VARCHAR(40)  NOT NULL,
  unit_id     VARCHAR(20)  NOT NULL,
  user_id     VARCHAR(40)  NOT NULL,
  file_name   VARCHAR(255) NOT NULL,
  total_rows  INT          NOT NULL DEFAULT 0,
  imported    INT          NOT NULL DEFAULT 0,
  merged      INT          NOT NULL DEFAULT 0,
  skipped     INT          NOT NULL DEFAULT 0,
  undone_at   DATETIME     NULL,                   -- "undo import" deletes leads with this import_id
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_imp_unit (unit_id, created_at),
  CONSTRAINT fk_imp_unit FOREIGN KEY (unit_id) REFERENCES business_units(id),
  CONSTRAINT fk_imp_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE clients (
  id            VARCHAR(40)  NOT NULL,
  unit_id       VARCHAR(20)  NOT NULL,
  name          VARCHAR(150) NOT NULL,
  contact_name  VARCHAR(120) NOT NULL DEFAULT '',
  phone         VARCHAR(30)  NOT NULL DEFAULT '',   -- stored as +20 10 1234 5678
  email         VARCHAR(190) NOT NULL DEFAULT '',
  city          VARCHAR(80)  NOT NULL DEFAULT '',
  industry      VARCHAR(80)  NOT NULL DEFAULT '',
  drive_url     VARCHAR(500) NOT NULL DEFAULT '',   -- Google Drive folder
  status        ENUM('active','paused','former') NOT NULL DEFAULT 'active',
  archived_at   DATETIME     NULL,                  -- "delete" archives when it has projects/invoices
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_cl_unit (unit_id, status),
  CONSTRAINT fk_cl_unit FOREIGN KEY (unit_id) REFERENCES business_units(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE leads (
  id                VARCHAR(40)   NOT NULL,
  unit_id           VARCHAR(20)   NOT NULL,
  company           VARCHAR(150)  NOT NULL,
  contact_name      VARCHAR(120)  NOT NULL DEFAULT '',
  phone             VARCHAR(30)   NOT NULL DEFAULT '',
  phone_digits      VARCHAR(20)   NOT NULL DEFAULT '', -- digits only, for search and duplicate check
  email             VARCHAR(190)  NOT NULL DEFAULT '',
  website           VARCHAR(255)  NOT NULL DEFAULT '',
  city              VARCHAR(80)   NOT NULL DEFAULT '',
  industry          VARCHAR(80)   NOT NULL DEFAULT '',
  source            ENUM('google_maps','facebook','instagram','website','referral','whatsapp','import') NOT NULL,
  stage             ENUM('new','contacted','audit','quote','negotiation','won','lost') NOT NULL DEFAULT 'new',
  service_id        VARCHAR(40)   NULL,
  value             DECIMAL(12,2) NOT NULL DEFAULT 0,   -- expected deal value
  owner_id          VARCHAR(40)   NOT NULL,
  notes             TEXT          NULL,
  lost_reason       VARCHAR(120)  NULL,                 -- copy of the reason name at the time
  client_id         VARCHAR(40)   NULL,                 -- set when converted
  import_id         VARCHAR(40)   NULL,
  stage_changed_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_contact_at   DATETIME      NULL,
  next_follow_up_at DATETIME      NULL,
  created_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_leads_stage    (unit_id, stage),
  KEY ix_leads_owner    (unit_id, owner_id),
  KEY ix_leads_followup (unit_id, next_follow_up_at),
  KEY ix_leads_created  (unit_id, created_at),
  KEY ix_leads_phone    (unit_id, phone_digits),
  KEY ix_leads_import   (import_id),
  CONSTRAINT fk_lead_unit    FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_lead_owner   FOREIGN KEY (owner_id)   REFERENCES users(id),
  CONSTRAINT fk_lead_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  CONSTRAINT fk_lead_client  FOREIGN KEY (client_id)  REFERENCES clients(id)  ON DELETE SET NULL,
  CONSTRAINT fk_lead_import  FOREIGN KEY (import_id)  REFERENCES lead_imports(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE lead_tags (
  lead_id  VARCHAR(40) NOT NULL,
  tag_id   VARCHAR(40) NOT NULL,
  PRIMARY KEY (lead_id, tag_id),
  KEY ix_lt_tag (tag_id),
  CONSTRAINT fk_lt_lead FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  CONSTRAINT fk_lt_tag  FOREIGN KEY (tag_id)  REFERENCES tags(id)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Delivery: projects, automations, tasks
-- ---------------------------------------------------------------------

CREATE TABLE projects (
  id          VARCHAR(40)   NOT NULL,
  unit_id     VARCHAR(20)   NOT NULL,
  client_id   VARCHAR(40)   NOT NULL,
  service_id  VARCHAR(40)   NULL,
  lead_id     VARCHAR(40)   NULL,                -- the deal it came from
  owner_id    VARCHAR(40)   NOT NULL,
  name        VARCHAR(150)  NOT NULL,
  stage       ENUM('discovery','build','testing','live','support') NOT NULL DEFAULT 'discovery',
  value       DECIMAL(12,2) NOT NULL DEFAULT 0,
  start_date  DATE          NOT NULL,
  due_date    DATE          NOT NULL,
  drive_url   VARCHAR(500)  NOT NULL DEFAULT '',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_prj_stage  (unit_id, stage),
  KEY ix_prj_client (client_id),
  CONSTRAINT fk_prj_unit    FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_prj_client  FOREIGN KEY (client_id)  REFERENCES clients(id),
  CONSTRAINT fk_prj_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
  CONSTRAINT fk_prj_lead    FOREIGN KEY (lead_id)    REFERENCES leads(id)    ON DELETE SET NULL,
  CONSTRAINT fk_prj_owner   FOREIGN KEY (owner_id)   REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- n8n workflows linked to a project (was a JSON list inside Project in the front end).
CREATE TABLE automations (
  id               VARCHAR(40)  NOT NULL,
  unit_id          VARCHAR(20)  NOT NULL,
  project_id       VARCHAR(40)  NOT NULL,
  name             VARCHAR(150) NOT NULL,         -- e.g. Roastery_AutoReply
  n8n_workflow_id  VARCHAR(64)  NULL,             -- real id in n8n, filled when connected
  status           ENUM('active','paused','error') NOT NULL DEFAULT 'active',
  runs_count       INT          NOT NULL DEFAULT 0,
  last_run_at      DATETIME     NULL,
  last_error       TEXT         NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_auto_name (project_id, name),
  KEY ix_auto_status (unit_id, status),
  CONSTRAINT fk_auto_unit    FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_auto_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tasks (
  id            VARCHAR(40)  NOT NULL,
  unit_id       VARCHAR(20)  NOT NULL,
  project_id    VARCHAR(40)  NULL,
  lead_id       VARCHAR(40)  NULL,
  assignee_id   VARCHAR(40)  NOT NULL,
  title         VARCHAR(255) NOT NULL,
  status        ENUM('todo','doing','review','done') NOT NULL DEFAULT 'todo',
  priority      ENUM('low','medium','high')          NOT NULL DEFAULT 'medium',
  due_date      DATE         NULL,
  completed_at  DATETIME     NULL,
  created_by    VARCHAR(40)  NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_task_assignee (unit_id, assignee_id, status),
  KEY ix_task_project  (project_id),
  KEY ix_task_lead     (lead_id),
  CONSTRAINT fk_task_unit     FOREIGN KEY (unit_id)     REFERENCES business_units(id),
  CONSTRAINT fk_task_project  FOREIGN KEY (project_id)  REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_task_lead     FOREIGN KEY (lead_id)     REFERENCES leads(id)    ON DELETE CASCADE,
  CONSTRAINT fk_task_assignee FOREIGN KEY (assignee_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Timeline entries for leads, clients and projects (calls, notes, system events).
CREATE TABLE activities (
  id          VARCHAR(40) NOT NULL,
  unit_id     VARCHAR(20) NOT NULL,
  lead_id     VARCHAR(40) NULL,
  client_id   VARCHAR(40) NULL,
  project_id  VARCHAR(40) NULL,
  user_id     VARCHAR(40) NOT NULL,
  type        ENUM('call','whatsapp','email','meeting','note','stage','system') NOT NULL,
  body        TEXT        NULL,          -- what the user wrote; empty for system events
  meta        JSON        NULL,          -- {"event":"stage","stage":"audit"} / {"event":"payment","amount":5000}
  created_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_act_unit    (unit_id, created_at),
  KEY ix_act_lead    (lead_id, created_at),
  KEY ix_act_client  (client_id, created_at),
  KEY ix_act_project (project_id, created_at),
  CONSTRAINT fk_act_unit    FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_act_lead    FOREIGN KEY (lead_id)    REFERENCES leads(id)    ON DELETE CASCADE,
  CONSTRAINT fk_act_client  FOREIGN KEY (client_id)  REFERENCES clients(id)  ON DELETE CASCADE,
  CONSTRAINT fk_act_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_act_user    FOREIGN KEY (user_id)    REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Finance: quotes, invoices, payments
-- ---------------------------------------------------------------------

CREATE TABLE quotes (
  id            VARCHAR(40)  NOT NULL,
  unit_id       VARCHAR(20)  NOT NULL,
  number        VARCHAR(20)  NOT NULL,             -- Q-2026-031
  lead_id       VARCHAR(40)  NULL,
  client_id     VARCHAR(40)  NULL,                 -- app must require lead_id OR client_id (MySQL forbids CHECK on SET NULL FK columns)
  status        ENUM('draft','sent','accepted','rejected') NOT NULL DEFAULT 'draft',
  discount_pct  DECIMAL(5,2) NOT NULL DEFAULT 0,
  issue_date    DATE         NOT NULL,
  valid_until   DATE         NOT NULL,
  notes         TEXT         NULL,
  sent_at       DATETIME     NULL,
  decided_at    DATETIME     NULL,                 -- accepted or rejected
  created_by    VARCHAR(40)  NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_quote_number (unit_id, number),
  KEY ix_quote_status (unit_id, status),
  KEY ix_quote_lead   (lead_id),
  KEY ix_quote_client (client_id),
  CONSTRAINT fk_q_unit   FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_q_lead   FOREIGN KEY (lead_id)    REFERENCES leads(id)   ON DELETE SET NULL,
  CONSTRAINT fk_q_client FOREIGN KEY (client_id)  REFERENCES clients(id) ON DELETE SET NULL,
  CONSTRAINT fk_q_user   FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT ck_q_disc   CHECK (discount_pct BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE quote_items (
  id           VARCHAR(40)   NOT NULL,
  quote_id     VARCHAR(40)   NOT NULL,
  position     SMALLINT      NOT NULL,
  service_id   VARCHAR(40)   NULL,
  description  VARCHAR(255)  NOT NULL,
  qty          DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit_price   DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY ix_qi_quote (quote_id, position),
  CONSTRAINT fk_qi_quote   FOREIGN KEY (quote_id)   REFERENCES quotes(id)   ON DELETE CASCADE,
  CONSTRAINT fk_qi_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE invoices (
  id            VARCHAR(40)  NOT NULL,
  unit_id       VARCHAR(20)  NOT NULL,
  number        VARCHAR(20)  NOT NULL,             -- INV-2026-014
  client_id     VARCHAR(40)  NOT NULL,
  project_id    VARCHAR(40)  NULL,
  quote_id      VARCHAR(40)  NULL,                 -- created from this quote
  discount_pct  DECIMAL(5,2) NOT NULL DEFAULT 0,
  issue_date    DATE         NOT NULL,
  due_date      DATE         NOT NULL,
  notes         TEXT         NULL,
  sent_at       DATETIME     NULL,                 -- NULL = draft
  created_by    VARCHAR(40)  NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inv_number (unit_id, number),
  KEY ix_inv_due     (unit_id, due_date),
  KEY ix_inv_client  (client_id),
  KEY ix_inv_project (project_id),
  CONSTRAINT fk_inv_unit    FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_inv_client  FOREIGN KEY (client_id)  REFERENCES clients(id),
  CONSTRAINT fk_inv_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  CONSTRAINT fk_inv_quote   FOREIGN KEY (quote_id)   REFERENCES quotes(id)   ON DELETE SET NULL,
  CONSTRAINT fk_inv_user    FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT ck_inv_disc    CHECK (discount_pct BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE invoice_items (
  id           VARCHAR(40)   NOT NULL,
  invoice_id   VARCHAR(40)   NOT NULL,
  position     SMALLINT      NOT NULL,
  service_id   VARCHAR(40)   NULL,
  description  VARCHAR(255)  NOT NULL,
  qty          DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit_price   DECIMAL(12,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY ix_ii_invoice (invoice_id, position),
  CONSTRAINT fk_ii_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  CONSTRAINT fk_ii_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id           VARCHAR(40)   NOT NULL,
  unit_id      VARCHAR(20)   NOT NULL,
  invoice_id   VARCHAR(40)   NOT NULL,
  amount       DECIMAL(12,2) NOT NULL,
  method       ENUM('bank','instapay','vodafone_cash','cash') NOT NULL,
  paid_on      DATE          NOT NULL,
  reference    VARCHAR(120)  NOT NULL DEFAULT '',   -- transfer number
  receipt_url  VARCHAR(500)  NOT NULL DEFAULT '',   -- receipt on Google Drive
  created_by   VARCHAR(40)   NOT NULL,
  created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_pay_unit    (unit_id, paid_on),
  KEY ix_pay_invoice (invoice_id),
  CONSTRAINT fk_pay_unit    FOREIGN KEY (unit_id)    REFERENCES business_units(id),
  CONSTRAINT fk_pay_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id),   -- invoice with payments can't be deleted
  CONSTRAINT fk_pay_user    FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT ck_pay_amount  CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. Notifications and audit
-- ---------------------------------------------------------------------

CREATE TABLE notifications (
  id          VARCHAR(40)   NOT NULL,
  unit_id     VARCHAR(20)   NOT NULL,
  user_id     VARCHAR(40)   NULL,                  -- NULL = everyone in the unit
  kind        ENUM('invoice_overdue','flow_failed','quote_opened','payment_received','lead_assigned','import_done','website_lead') NOT NULL,
  subject     VARCHAR(150)  NOT NULL,              -- invoice number, flow name, company...
  amount      DECIMAL(12,2) NULL,
  href        VARCHAR(255)  NOT NULL,              -- relative to /{lang}/admin, e.g. /invoices/inv_14
  read_at     DATETIME      NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_notif_user (unit_id, user_id, read_at),
  CONSTRAINT fk_notif_unit FOREIGN KEY (unit_id) REFERENCES business_units(id),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Who changed what (useful with 3+ people working in the same unit).
CREATE TABLE audit_log (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  unit_id      VARCHAR(20)  NOT NULL,
  user_id      VARCHAR(40)  NULL,
  action       VARCHAR(40)  NOT NULL,              -- create | update | delete | restore | login
  entity       VARCHAR(40)  NOT NULL,              -- lead | client | invoice ...
  entity_id    VARCHAR(40)  NOT NULL,
  changes      JSON         NULL,                  -- {"stage":["new","contacted"]}
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_audit_entity (entity, entity_id),
  KEY ix_audit_unit   (unit_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 8. Views for values the UI works out (no stored duplicates)
-- ---------------------------------------------------------------------

CREATE VIEW v_invoice_totals AS
SELECT i.id, i.unit_id, i.number, i.client_id, i.project_id, i.issue_date, i.due_date, i.sent_at,
       ROUND(COALESCE(it.subtotal, 0) * (1 - i.discount_pct / 100), 2)            AS total,
       COALESCE(p.paid, 0)                                                         AS paid,
       CASE
         WHEN COALESCE(p.paid, 0) >= ROUND(COALESCE(it.subtotal, 0) * (1 - i.discount_pct / 100), 2)
              AND COALESCE(it.subtotal, 0) > 0                                     THEN 'paid'
         WHEN i.sent_at IS NULL                                                    THEN 'draft'
         WHEN i.due_date < CURRENT_DATE                                            THEN 'overdue'
         WHEN COALESCE(p.paid, 0) > 0                                              THEN 'partial'
         ELSE 'sent'
       END                                                                         AS status
FROM invoices i
LEFT JOIN (SELECT invoice_id, SUM(qty * unit_price) AS subtotal FROM invoice_items GROUP BY invoice_id) it ON it.invoice_id = i.id
LEFT JOIN (SELECT invoice_id, SUM(amount) AS paid FROM payments GROUP BY invoice_id) p ON p.invoice_id = i.id;

CREATE VIEW v_quote_totals AS
SELECT q.id, q.unit_id, q.number, q.status,
       ROUND(COALESCE(SUM(qi.qty * qi.unit_price), 0) * (1 - q.discount_pct / 100), 2) AS total
FROM quotes q LEFT JOIN quote_items qi ON qi.quote_id = q.id
GROUP BY q.id, q.unit_id, q.number, q.status, q.discount_pct;

-- Progress = share of the project's tasks that are done.
CREATE VIEW v_project_progress AS
SELECT p.id, p.unit_id,
       COUNT(t.id)                                         AS tasks_total,
       SUM(t.status = 'done')                              AS tasks_done,
       CASE WHEN COUNT(t.id) = 0 THEN 0
            ELSE ROUND(100 * SUM(t.status = 'done') / COUNT(t.id)) END AS progress
FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
GROUP BY p.id, p.unit_id;
