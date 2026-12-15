export type EmployeeStatus = 'active' | 'on_leave' | 'suspended' | 'terminated'
export type EmploymentType = 'permanent' | 'contract' | 'part_time' | 'casual' | 'intern'
export type LeaveRequestStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'cancelled'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'on_leave'
export type PayrollRunStatus = 'draft' | 'pending_approval' | 'approved' | 'paid' | 'cancelled'

export interface EmployeeRecord {
  id: string
  tenantId: string
  employeeNumber: string
  firstName: string
  lastName: string
  workEmail: string | null
  phone: string | null
  departmentId: string | null
  positionId: string | null
  employmentType: EmploymentType
  startDate: string
  status: EmployeeStatus
}

export interface DepartmentRecord {
  id: string
  tenantId: string
  name: string
  managerEmployeeId: string | null
}

export interface LeaveRequest {
  id: string
  tenantId: string
  employeeId: string
  leaveType: string
  startDate: string
  endDate: string
  status: LeaveRequestStatus
}

export interface AttendanceRecord {
  id: string
  tenantId: string
  employeeId: string
  workDate: string
  status: AttendanceStatus
  checkInAt: string | null
  checkOutAt: string | null
}

export interface PayrollRun {
  id: string
  tenantId: string
  periodStart: string
  periodEnd: string
  status: PayrollRunStatus
  currencyCode: string
  grossTotal: number
  deductionsTotal: number
  netTotal: number
}
