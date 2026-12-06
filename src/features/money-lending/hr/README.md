# Human resources

The HR workspace composes five independent modules and keeps their data scoped to the active lending institution.

- `recruitment/RecruitmentManagement.tsx`: candidate registration, shortlist, interview scheduling, offer, hiring and rejection.
- `employees/EmployeeRegister.tsx`: employee register, employment status, department assignment, employee number, job title, salary rate/frequency and contract dates.
- `departments/DepartmentManagement.tsx`: department creation, department heads and activation.
- `attendance/StaffAttendance.tsx`: daily attendance status, check-in and check-out records.
- `payroll/PayrollManagement.tsx`: draft payroll, per-employee allowances/deductions, approval and payment recording.

`HumanResources.tsx` provides the HR submodule navigation. Database operations are tenant-filtered in the lending workspace and protected by RLS policies and payroll RPC authorization.

Payroll does not automatically calculate PAYE, NSSF or other statutory deductions. Verified amounts must be entered before approval.
