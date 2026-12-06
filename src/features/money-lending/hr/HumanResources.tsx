import type { FormEvent } from 'react'
import RecruitmentManagement from './recruitment/RecruitmentManagement'
import EmployeeRegister from './employees/EmployeeRegister'
import DepartmentManagement from './departments/DepartmentManagement'
import StaffAttendance from './attendance/StaffAttendance'
import PayrollManagement from './payroll/PayrollManagement'

type Props = {
  card: string; input: string; staffRoles: string[]; jobForm: any; jobApplications: any[]; staff: any[]; branches: any[]; busy: any
  departments: any[]; attendance: any[]; attendanceDate: string; payrollRuns: any[]
  onJobFormChange: (value: any) => void
  onSaveJobApplication: (event: FormEvent<HTMLFormElement>) => void
  onUpdateJobStatus: (app: any, status: string) => void
  onHireApplicant: (app: any) => void
  onUpdateStaffStatus: (person: any, status: string) => void
  onAssignDepartment: (person: any, departmentId: string) => void
  onSaveEmployee: (person: any, form: any) => void
  onSaveDepartment: (form: any) => void
  onToggleDepartment: (department: any) => void
  onAttendanceDateChange: (date: string) => void
  onMarkAttendance: (person: any, status: string) => void
  onCheckOut: (record: any) => void
  onCreatePayroll: (form: any) => void
  onApprovePayroll: (run: any) => void
  onPayPayroll: (run: any, method: string, reference: string) => void
}

export default function HumanResources(props: Props) {
  return <>
    <RecruitmentManagement {...props} />
    <EmployeeRegister card={props.card} input={props.input} staff={props.staff} branches={props.branches} departments={props.departments} onUpdateStaffStatus={props.onUpdateStaffStatus} onAssignDepartment={props.onAssignDepartment} onSaveEmployee={props.onSaveEmployee} />
    <DepartmentManagement card={props.card} input={props.input} departments={props.departments} staff={props.staff} busy={props.busy} onSave={props.onSaveDepartment} onToggle={props.onToggleDepartment} />
    <StaffAttendance card={props.card} input={props.input} staff={props.staff} branches={props.branches} attendance={props.attendance} date={props.attendanceDate} busy={props.busy} onDateChange={props.onAttendanceDateChange} onMark={props.onMarkAttendance} onCheckOut={props.onCheckOut} />
    <PayrollManagement card={props.card} input={props.input} staff={props.staff} runs={props.payrollRuns} busy={props.busy} onCreate={props.onCreatePayroll} onApprove={props.onApprovePayroll} onPay={props.onPayPayroll} />
  </>
}
