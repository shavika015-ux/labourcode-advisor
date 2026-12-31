-- Local-only sample data for Labour Code Advisor.
-- Run after creating the database and applying the schema:
--   psql -U postgres -d labour_code_advisor -f scripts/seed-demo.sql
-- Or paste this file into pgAdmin's Query Tool while connected to labour_code_advisor.
--
-- The sample rows use fictional names and .example email addresses.
-- Re-running this file does not add duplicate sample rows.

BEGIN;

INSERT INTO enquiries (
  type, email, name, phone, company, service, headcount, location, message, lead_stage, activity
)
SELECT demo.type, demo.email, demo.name, demo.phone, demo.company, demo.service,
       demo.headcount, demo.location, demo.message, demo.lead_stage, '[]'::jsonb
FROM (VALUES
  (
    'consultation', 'ananya@northstar.example', 'Ananya Rao', '+91 90000 10001',
    'Northstar Components', 'Payroll compliance', '250–500', 'Pune, Maharashtra',
    'We need help reviewing payroll and statutory filing processes.', 'new'
  ),
  (
    'contact', 'rohan@greenfield.example', 'Rohan Mehta', '+91 90000 10002',
    'Greenfield Foods', 'Labour code readiness', '100–250', 'Ahmedabad, Gujarat',
    'Please share the steps for a labour code readiness assessment.', 'contacted'
  ),
  (
    'eor_quote', 'meera@orbit.example', 'Meera Nair', '+91 90000 10003',
    'Orbit Systems', 'Employer of Record', '50–100', 'Bengaluru, Karnataka',
    'We are evaluating hiring support for a small India team.', 'proposal'
  )
) AS demo(type, email, name, phone, company, service, headcount, location, message, lead_stage)
WHERE NOT EXISTS (
  SELECT 1 FROM enquiries existing WHERE existing.email = demo.email
);

INSERT INTO portal_records (kind, title, status, data, created_by)
SELECT 'client', demo.title, demo.status, demo.data::jsonb, 'local-demo-seed'
FROM (VALUES
  (
    'Northstar Components',
    'active',
    '{"mainContact":"Ananya Rao","email":"ananya@northstar.example","phone":"+91 90000 10001","services":["Payroll compliance","PF and ESI"],"branches":["Pune","Nashik"]}'
  ),
  (
    'Greenfield Foods',
    'active',
    '{"mainContact":"Rohan Mehta","email":"rohan@greenfield.example","phone":"+91 90000 10002","services":["Labour code readiness"],"branches":["Ahmedabad","Surat"]}'
  ),
  (
    'Orbit Systems',
    'prospect',
    '{"mainContact":"Meera Nair","email":"meera@orbit.example","phone":"+91 90000 10003","services":["Employer of Record"],"branches":["Bengaluru"]}'
  )
) AS demo(title, status, data)
WHERE NOT EXISTS (
  SELECT 1
  FROM portal_records existing
  WHERE existing.kind = 'client' AND existing.title = demo.title
);

INSERT INTO portal_records (kind, title, status, client_id, data, created_by)
SELECT
  'ticket',
  'Review monthly PF filing',
  'open',
  client.id,
  '{"category":"EPF","priority":"high","message":"Please review the monthly PF filing summary and confirm the employee count before submission.","activity":[]}'::jsonb,
  'local-demo-seed'
FROM portal_records client
WHERE client.kind = 'client'
  AND client.title = 'Northstar Components'
  AND NOT EXISTS (
    SELECT 1 FROM portal_records existing
    WHERE existing.kind = 'ticket' AND existing.title = 'Review monthly PF filing'
  )
LIMIT 1;

INSERT INTO portal_records (kind, title, status, client_id, data, created_by)
SELECT
  'task',
  demo.title,
  demo.title_status,
  demo.client_id,
  demo.data::jsonb,
  'local-demo-seed'
FROM (
  SELECT
    'Prepare labour code readiness checklist' AS title,
    'todo' AS title_status,
    client.id AS client_id,
    jsonb_build_object(
      'category', 'Labour Code',
      'dueAt', (CURRENT_DATE + 3)::text
    )::text AS data
  FROM portal_records client
  WHERE client.kind = 'client' AND client.title = 'Greenfield Foods'
  UNION ALL
  SELECT
    'Confirm payroll inputs',
    'in_progress',
    client.id,
    jsonb_build_object(
      'category', 'Payroll',
      'dueAt', (CURRENT_DATE + 1)::text
    )::text
  FROM portal_records client
  WHERE client.kind = 'client' AND client.title = 'Northstar Components'
) AS demo
WHERE demo.client_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM portal_records existing
    WHERE existing.kind = 'task' AND existing.title = demo.title
  );

INSERT INTO portal_records (kind, title, status, client_id, data, created_by)
SELECT
  'time_entry',
  'Payroll compliance review',
  'submitted',
  client.id,
  jsonb_build_object(
    'date', CURRENT_DATE::text,
    'durationHours', 2.5,
    'billable', true,
    'category', 'Payroll'
  ),
  'local-demo-seed'
FROM portal_records client
WHERE client.kind = 'client'
  AND client.title = 'Northstar Components'
  AND NOT EXISTS (
    SELECT 1 FROM portal_records existing
    WHERE existing.kind = 'time_entry' AND existing.title = 'Payroll compliance review'
  )
LIMIT 1;

COMMIT;

-- Quick check: show the number of sample rows added by this file.
SELECT 'leads' AS sample_type, count(*) AS row_count
FROM enquiries
WHERE email IN (
  'ananya@northstar.example',
  'rohan@greenfield.example',
  'meera@orbit.example'
)
UNION ALL
SELECT kind, count(*)
FROM portal_records
WHERE title IN (
  'Northstar Components',
  'Greenfield Foods',
  'Orbit Systems',
  'Review monthly PF filing',
  'Prepare labour code readiness checklist',
  'Confirm payroll inputs',
  'Payroll compliance review'
)
GROUP BY kind
ORDER BY sample_type;
