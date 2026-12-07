import type { AttendanceStatus, EmployeeStatus, EmploymentType, LeaveRequestStatus, PayrollRunStatus } from '../types/humanResources'

export const employeeStatusLabels: Record<EmployeeStatus, string> = {
  active: 'Active', on_leave: 'On leave', suspended: 'Suspended', terminated: 'Terminated',
}
export const employmentTypeLabels: Record<EmploymentType, string> = {
  permanent: 'Permanent', contract: 'Contract', part_time: 'Part-time', casual: 'Casual', intern: 'Intern',
}
export const leaveStatusLabels: Record<LeaveRequestStatus, string> = {
  draft: 'Draft', pending: 'Pending approval', approved: 'Approved', rejected: 'Rejected', cancelled: 'Cancelled',
}
export const attendanceStatusLabels: Record<AttendanceStatus, string> = {
  present: 'Present', absent: 'Absent', late: 'Late', half_day: 'Half day', on_leave: 'On leave',
}
export const payrollStatusLabels: Record<PayrollRunStatus, string> = {
  draft: 'Draft', pending_approval: 'Pending approval', approved: 'Approved', paid: 'Paid', cancelled: 'Cancelled',
}
export const hrSections = [
  { key: 'employees', label: 'Employees', description: 'Employee directory and employment records.' },
  { key: 'departments', label: 'Departments & positions', description: 'Organisational structure and reporting lines.' },
  { key: 'attendance', label: 'Attendance', description: 'Daily attendance, shifts and timesheets.' },
  { key: 'leave', label: 'Leave management', description: 'Leave balances, requests and approvals.' },
  { key: 'payroll', label: 'Payroll', description: 'Payroll periods, deductions and payslips.' },
] as const
