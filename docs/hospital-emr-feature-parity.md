# Grobaltech Hospital EMR — Danphe feature parity register

Reference: https://github.com/opensource-emr/hospital-management-emr (MIT-licensed Danphe EMR)

This register tracks functional parity, not just menu labels. A module is **implemented** only when its database model, tenant-scoped policies, role permissions, user workflows, validation, audit trail, and reports/outputs are working. A menu card or placeholder does not count.

## Current Grobaltech baseline (verified in source)

- Hospital onboarding application and platform-admin review/approval.
- Tenant hospital workspace and membership-based access.
- Patient registration and patient directory.
- Appointment scheduling, check-in, completion, and cancellation.
- Clinical encounter records and status workflow.
- Hospital department management.
- Staff invitations by existing Grobaltech account email, role assignment, suspension/restoration.
- Role-aware data loading and hospital audit triggers on patient, appointment, and encounter changes.

These are the existing foundation, not full parity with Danphe.

## Danphe application areas and parity status

| Danphe area | Grobaltech status | Required functional scope |
|---|---|---|
| Patients / registration | Foundation implemented | Registration, unique MRN, demographics, contacts, guardians, identifiers, duplicate detection, patient merge, search, visit history, alerts, consent, patient portal |
| Appointments | Foundation implemented | Provider/department calendars, slots, recurring appointments, waitlists, reminders, rescheduling, no-shows, walk-ins, queue integration |
| Clinical | Foundation implemented | Vitals, structured notes, diagnosis coding, orders, allergies, medication reconciliation, care plans, referrals, signatures, templates |
| Doctors | Partial foundation | Provider profiles, specialties, schedules, consultation queues, visit notes, workload, availability |
| ADT (admission/discharge/transfer) | Foundation implemented | Admission, bed/ward allocation, transfers, discharge planning, discharge summary, readmission, patient census |
| Discharge summary & planning | Foundation implemented | Admission-linked structured discharge plan, principal/secondary diagnoses, procedures and hospital course, condition and destination, discharge medicines, diet/activity and warning signs, role-specific clinical/nursing/pharmacy/billing/records/follow-up/transport clearances, signed and locked medical-record summary, follow-up appointment creation, audited completion and atomic bed release. Remaining: medication reconciliation directly from prescription/dispense items, configurable checklist templates, patient/guardian acknowledgement, referral/ambulance handover, dedicated print stylesheet and insurance/claims clearance |
| Billing | Foundation implemented | UGX service catalogue with department/category/tax configuration; multi-line patient invoices linked to existing patients, encounters and admissions; server-calculated line totals/discounts/tax; payment posting, balance controls, void-before-payment and audited payment reversals. Remaining: deposits/advance wallets, cashier shifts, refunds to original tenders, insurance billing/claims, pharmacy auto-charge capture, inpatient bed-day billing and discharge settlement |
| Accounting | Foundation implemented | Tenant chart of accounts with standard UGX accounts, manual double-entry journals, server-side debit/credit balancing, immutable posted entries, exact reversal journals, general ledger and security-invoker trial balance. Remaining: automatic billing/procurement posting, cash/bank books, bank reconciliation, AP/AR ageing, vouchers/approvals, period close, income statement, balance sheet and cash-flow reports |
| Inventory | Foundation implemented | Tenant-scoped item catalogue, stores/sub-stores, supplier directory, stock ledger, stock transfers with atomic source-balance checks, pharmacy-linked receipts and movement history. Remaining: adjustment and supplier-return audit exports, expiry alert scheduling, weighted-average valuation reports, purchase invoicing and ward issue/consumption workflows |
| Procurement | Foundation extended | Purchase requests with owner/admin approval, supplier records, purchase orders from approved requests, partial goods receipts (GRN), receipt audit and pharmacy batch integration; supplier quotation register with line-level pricing, supplier invoice register, outstanding payable balances and atomic invoice payment matching with overpayment prevention. Remaining: linked multi-quotation comparison/award workflow, supplier credit notes, PO amendment/cancellation controls, procurement analytics and automatic accounting-ledger posting |
| Pharmacy | Foundation implemented | Medication catalogue, patient prescriptions, batch/expiry stock receipt, pharmacist dispensing with locked stock decrement, dispense ledger and reorder warnings. Remaining: multi-item prescription composer, substitutions, returns, supplier ledger, billing integration and pharmacy reports |
| Dispensary / sub-store | Partial foundation | Store/sub-store master data and inter-store transfers for general inventory. Remaining: ward requisitions, controlled issue/receive, medication store-level batches, stock reconciliation and consumption |
| Laboratory / LIS | Foundation implemented | Test catalogue, orders, specimen collection/barcodes, worklists, result entry, validation, reference ranges, critical alerts, reports |
| Radiology / DICOM | Foundation implemented | Imaging requests by modality and priority, accession tracking, radiology reports, report verification and audit. DICOM/PACS viewer and modality integration remain outstanding. | Imaging orders, modality worklists, reports, image links/viewer integration, results, critical findings |
| Nursing | Foundation implemented | Nursing assessment, observations, vitals charting, medication administration, care plans, handover, shift notes |
| Emergency | Foundation implemented | Emergency visit registration for existing/new patients, arrival mode and mechanism, acuity 1–5 triage with reassessment history, vital-sign capture, pain score/red flags, treatment/intervention log, admission-linked or other disposition, active emergency queue and KPI cards. Remaining: resuscitation/ALS chart, emergency order sets, structured medication administration, observation charts, ambulance/transfer coordination, ED billing, discharge paperwork, triage timers/escalation and throughput reports |
| Medical records | Foundation implemented | Tenant-scoped longitudinal patient record timeline, clinical record drafts, clinician sign-and-lock, linked amendment drafts, private document vault (PDF/images/text), file-size/type restrictions, restricted-record permissions, immutable document identity, private Storage bucket and logged views/downloads/uploads. Remaining: release-of-information workflow, retention and legal holds, document versioning, coded document index, bulk scanning/import, printable patient summaries and configurable record-access review reports |
| Reporting / dashboards | Basic workspace overview only | Role dashboards, operational KPIs, clinical and financial reports, filters, exports, scheduled reports |
| User / security / RBAC | Foundation implemented | Fine-grained permissions, role templates, user lifecycle, session/device controls, access reviews, audit viewer |
| Settings / master data | Partial foundation | Hospital profile, branches, departments, services, price lists, clinical catalogues, numbering, templates, configurable workflows |
| Clinical notes | Partial foundation | Reusable note templates, structured sections, diagnosis/procedure catalogues, signed/locked notes, amendments |
| Orders | Not implemented | Lab, imaging, medication, procedure and service orders with status tracking |
| Queue management | Foundation implemented | Tenant-scoped service queues, daily token counters, walk-in and patient-linked tickets, routine/urgent/emergency priority, live status transitions, call/recall, service start/pause/resume/completion, no-show/cancellation, event history and privacy-friendly waiting-room display. Remaining: appointment auto-check-in integration, audible display announcement, transfer between queues, configurable operating hours, average wait/service-time reporting and SMS/email notifications |
| Scheduling | Not implemented | Staff rosters, rooms, theatre and resource calendars, shift planning |
| Maternity | Foundation implemented | Antenatal pregnancy booking and risk classification, ANC visits and observations, labour monitoring, delivery outcomes, newborn records and APGAR/feeding/disposition, postnatal maternal/newborn checks. Remaining: partograph charting and alert lines, ANC screening protocols and immunisation schedule, referral/transfer workflow, maternal/newborn linkage to longitudinal patient records, printable maternity notes and birth notifications, maternal mortality/perinatal audit and outcomes reports. |
| Operation theatre (OT) | Foundation implemented | Theatre rooms and conflict-checked scheduling, surgical case register, pre-operative safety/ASA checklist, anaesthesia record, operative notes, implant/device lot and serial traceability, recovery observations and case status workflow. Remaining: surgeon/anaesthetist roster assignment, surgical time-out/signatures, WHO checklist phases, blood/product requests, theatre consumables, PACU discharge scoring, post-op orders, printable forms and theatre utilisation reports. |
| CSSD | Foundation implemented | Instrument-set and sterilizer registers, dirty-return receiving, cleaning/inspection, packing, sterilisation cycle recording, chemical/biological indicator gating, quarantine/release, sterile issue/return movements and audit. Remaining: item-level instrument tracking, validated load configuration, sterilizer maintenance/calibration, barcode labels, recall workflow, expiry automation, printouts and CSSD performance reports |
| Blood bank & transfusion | Foundation implemented | Donor registration with pending-first eligibility and auditable eligibility/deferral history, donation collection, five-marker infectious screening, quarantine-gated component release, ABO/Rh component inventory, patient crossmatch capture, atomic controlled issue, transfusion start/completion, atomic reaction reporting and unit disposition, storage equipment temperature logs with configurable thresholds, tenant RLS and audit. Remaining: donor recall notifications, component preparation/processing traceability, clinically governed compatibility rules, stock reservation and expiry automation, automated temperature-excursion escalation, UBTS reporting exports and blood bank operational reports |\n| Vaccination & immunisation | Foundation implemented | Tenant vaccine catalogue, lot/expiry and cold-chain metadata, vaccine receipt ledger, patient-linked dose history, due-date tracking, expiry/stock validation, atomic stock consumption, and adverse-event reporting register. Remaining: configurable national schedule and age-based due calculations, reminder delivery, wastage/adjustment approvals, certificate generation, temperature excursion logs and reporting exports |
| Insurance / claims | Foundation implemented | Tenant-scoped payer and plan directory, patient coverage registration and finance verification, validity and member relationships, pre-authorisation request register, invoice-linked claim creation with patient/coverage matching and unpaid balance checks, payer submission/review/approval/denial workflow, immutable claim event history, partial/full remittance ledger and role-restricted financial actions. Remaining: external payer API/EDI exchange, eligibility verification integration, claim line coding and attachment bundles, formal appeal/resubmission workflow, insurer ageing/reconciliation reports and posting insurer remittances into the accounting ledger |
| Claim management | Not implemented | Claim lifecycle, attachments, coding, review, status, resubmission and reconciliation |
| Employee / HR | Foundation implemented | Tenant-bound employee profiles linked to appointed hospital memberships, employee numbers and departments, employment type/status, professional credentials and verification status, contract register and renewal dates, staff leave requests with manager approval/rejection, self-service attendance check-in/out, HR attendance register and shift roster. Sensitive employee/contract data is restricted to hospital owners/admins; staff can view their own profile, credentials, leave and attendance. Remaining: document vault for contracts/credentials, credential renewal reminders, leave balances/accrual and holiday calendars, biometric/device attendance integration, shift conflict detection, staff appraisal/disciplinary records and HR reports |
| Payroll | Foundation implemented | Confidential salary structures by employee and effective date; payroll runs generated from active staff and matching salary/currency; prorated first/last service periods; allowances, overtime, bonuses, PAYE, employee NSSF, other deductions and employer NSSF; payroll totals; draft → submitted → approved → paid → closed workflow; per-employee payment references; employee self-service payslip access. Salary and payroll data are tenant-isolated and restricted to owners/admins and the employee concerned. Statutory deductions are manually entered using the hospital's verified current rules rather than hard-coded tax rates. Remaining: configurable statutory rate tables and automated tax/NSSF calculations, payroll exports and bank files, accounting journal posting, multi-level approvals, bulk payment reconciliation, printable/downloadable payslip templates and statutory returns |
| Fixed assets | Foundation implemented | Tenant-scoped asset categories and register; asset tags, serial/model/manufacturer, acquisition cost, residual value, purchase/in-service dates, useful life, department and employee assignment, location and supplier references; straight-line monthly depreciation with idempotent per-asset/per-period posting and book-value snapshots; maintenance work orders, scheduling, vendor/cost and completion tracking; disposal requests with approval/rejection and controlled asset status changes; audit history and owner/admin-only write permissions. Remaining: multiple depreciation methods, configurable fiscal calendars, impairment/revaluation, insurance/warranty tracking, attachments, asset transfer/assignment history, capitalisation from procurement, general-ledger posting, fixed-asset register export and disposal gain/loss accounting |
| Incentives | Not implemented | Provider/service incentive rules, calculations, approval and payout reports |
| Helpdesk | Foundation implemented | Hospital-scoped internal support tickets with requester tracking, category and priority, automatic first-response SLA targets, admin assignment, staff/requester conversation, private internal notes, status workflow, overdue tracking and immutable event history. Remaining: configurable SLA calendars and escalation rules, attachment uploads, email/SMS/in-app notifications, knowledge base, support analytics and cross-hospital Grobaltech support console |
| Social service unit | Not implemented | Assistance eligibility, case management, subsidies and approvals |
| Marketing referrals | Not implemented | Referral sources, campaigns, referral tracking and conversion reports |
| Stickers / printing | Not implemented | Patient labels, specimen labels, wristbands, receipts, prescriptions and configurable print templates |
| Dynamic reporting | Not implemented | Report builder, saved filters, controlled exports and audit |
| Dynamic templates | Not implemented | Configurable forms, versioning, field validation and controlled publishing |
| Verification | Not implemented | Verification workflows for results, prescriptions, claims and critical documents |
| Notifications | Not implemented | In-app, email and SMS notifications, preferences, delivery logs and reminders |
| Ward supply | Not implemented | Ward requisitions, supply issues, returns, stock and asset tracking |
| System administration | Partial foundation | Tenant configuration, feature flags, role templates, system logs, backups and support tooling |
| Utilities / integrations | Not implemented | Interoperability APIs, import/export, payment, SMS/email, lab/radiology integrations and integration logs |

## Delivery order

### Phase 1 — Complete the core hospital operating system
1. Patient registration: identifiers, duplicate checks, patient history and documents.
2. Provider/doctor profiles, provider schedules and appointment calendars.
3. Clinical workflow: vitals, allergies, diagnosis, orders, notes, signatures and care plans.
4. ADT & discharge: wards, rooms, beds, admissions, transfers, staged discharge planning, role-based clearances, clinician-signed summary, follow-up appointment creation and controlled bed release.
5. Nursing: observations, medication administration, care plans and shift handover.
6. Queue management foundation: department/service tokens, live waiting board, priority-aware calling, service lifecycle and event history. Remaining: appointment integration, cross-queue transfer, audible display, operational analytics and delivery-provider notifications.

### Phase 2 — Diagnostics and treatment
7. Laboratory/LIS foundation: tenant-scoped test catalogue, clinician orders, specimen accessioning, result entry, role-restricted verification and audit trail. Remaining: barcode printing/scanning, reference-range rule engine, critical-result escalation, instrument interfaces, amended-result workflow and printable signed reports.
8. Radiology foundation: imaging requests, modality worklist, report entry and verification. Remaining: DICOM/PACS image links/viewer, modality worklist integration, critical finding escalation and signed printable reports.
9. Pharmacy, prescriptions, dispensing and stock.
10. Inventory & procurement: supplier records, purchase requests/approval, purchase orders, partial GRNs, Pharmacy-linked receiving, store transfers, adjustment approval, supplier returns and physical stock count/variance posting. Complete quotations, invoicing, valuation reports and ward stock issue/consumption.
11. Emergency foundation: registration, triage acuity and reassessment, vital-sign capture, interventions, active queue and disposition. Complete resuscitation/ALS, ED orders, observation charts, transfer coordination, ED billing, printable discharge paperwork and throughput reports.
12. Maternity foundation: antenatal booking, risk classification, ANC observations, labour observations, delivery outcome, newborn records and postnatal checks. Complete partograph/alert chart, screening/immunisation pathways, transfer/referral, printable documents and maternal/perinatal audit; then CSSD and vaccination/immunisation.
13. Operation theatre foundation: theatre rooms, collision-safe case scheduling, pre-op assessment, anaesthesia, operative notes, implant traceability and recovery observations. Complete WHO checklist/signatures, PACU discharge scoring, post-op orders and utilisation reports; then CSSD.\n14. CSSD foundation: instrument sets, decontamination, packing, sterilizer cycles, indicator-gated release, sterile issue/return and traceability.\n15. Medical records and document management foundation: longitudinal patient file, private document vault, immutable sign-off and amendment history. Complete release-of-information, retention, legal holds and coded indexing.

### Phase 3 — Finance and administration
15. Billing foundation: service catalogue, multi-line patient invoices, payment posting, balance management, void and reversal controls. Complete deposits, cashier shifts, refunds, insurance billing, pharmacy auto-charge and inpatient/discharge billing.
16. Accounting foundation: chart of accounts, balanced manual journals, immutable reversals, general ledger and trial balance. Complete billing/procurement auto-posting, cash/bank books, reconciliation, AP/AR, period close and financial statements.
17. Insurance and claims.
18. Employee and HR management; payroll; staff incentive plans, award calculations, approvals and payouts; fixed asset register, maintenance, depreciation and disposal.
19. Reporting, dashboards, helpdesk and system administration.

### Phase 4 — Enterprise extensions
20. Vaccination, social service, referral marketing, dynamic templates/reports, print systems, verification, notifications and integrations.

## Mandatory acceptance rules for every module

- Every record carries a hospital/tenant ID and is protected by tested Row Level Security.
- No hospital can read or mutate another hospital's data, including through RPCs, storage, exports, or reports.
- Role-based permissions are enforced server-side, not only by hiding buttons.
- Create, read, update, cancel/void, and approval flows are implemented where applicable.
- Important clinical and financial changes are audited with actor, timestamp, action, and record reference.
- Clinical notes/results and financial transactions have appropriate locking, correction, and reversal rules.
- Search, pagination, empty/loading/error states, validation, and accessible mobile layouts are included.
- Reports and printable documents are generated from persisted records, not demo/static data.
- No fake patient data or placeholder actions are presented as operational functionality.
- Uganda-ready configuration: UGX, Africa/Kampala time, Uganda contact/address fields and locally configurable tax/insurance/payment settings.

## Important architecture constraint

Danphe's source is an older Angular/.NET/SQL Server application. Grobaltech must implement equivalent workflows in its existing React + Supabase + Cloudflare stack. Do not import Danphe's database, credentials, server binaries, or legacy runtime into the Grobaltech deployment. Use the upstream repository as a functional reference and preserve its MIT license/attribution when reusing any source code.
