import { useState, type FormEvent } from 'react'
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
  onUpdatePayrollItem: (item: any, allowances: number, deductions: number) => void
  onPayPayroll: (run: any, method: string, reference: string) => void
}

export default function HumanResources(props: Props) {
  const [section,setSection] = useState<'recruitment'|'employees'|'departments'|'attendance'|'payroll'>('recruitment')
  const tabs = [
    ['recruitment','Recruitment'],
    ['employees','Employees'],
    ['departments','Departments'],
    ['attendance','Attendance'],
    ['payroll','Payroll'],
  ] as const
  return <>
    <nav aria-label="Human resources modules" className="mt-5 flex gap-2 overflow-x-auto border-b">
      {tabs.map(([key,label])=><button key={key} type="button" onClick={()=>setSection(key)} className={'whitespace-nowrap px-4 py-3 text-sm font-bold '+(section===key?'border-b-2 border-primary-600 text-primary-700':'text-slate-500')}>{label}{key==='employees'?' ('+props.staff.length+')':''}</button>)}
    </nav>
    {section==='recruitment'&&<RecruitmentManagement {...props} />}
    {section==='employees'&&<EmployeeRegister card={props.card} input={props.input} staff={props.staff} branches={props.branches} departments={props.departments} onUpdateStaffStatus={props.onUpdateStaffStatus} onAssignDepartment={props.onAssignDepartment} onSaveEmployee={props.onSaveEmployee} />}
    {section==='departments'&&<DepartmentManagement card={props.card} input={props.input} departments={props.departments} staff={props.staff} busy={props.busy} onSave={props.onSaveDepartment} onToggle={props.onToggleDepartment} />}
    {section==='attendance'&&<StaffAttendance card={props.card} input={props.input} staff={props.staff} branches={props.branches} attendance={props.attendance} date={props.attendanceDate} busy={props.busy} onDateChange={props.onAttendanceDateChange} onMark={props.onMarkAttendance} onCheckOut={props.onCheckOut} />}
    {section==='payroll'&&<PayrollManagement card={props.card} input={props.input} staff={props.staff} runs={props.payrollRuns} busy={props.busy} onCreate={props.onCreatePayroll} onApprove={props.onApprovePayroll} onUpdateItem={props.onUpdatePayrollItem} onPay={props.onPayPayroll} />}
  </>
}
