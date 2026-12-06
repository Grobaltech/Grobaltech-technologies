import type { FormEvent } from 'react'
import RecruitmentManagement from './recruitment/RecruitmentManagement'

type Props = {
  card: string; input: string; staffRoles: string[]; jobForm: any; jobApplications: any[]; staff: any[]; branches: any[]; busy: any
  onJobFormChange: (value: any) => void
  onSaveJobApplication: (event: FormEvent<HTMLFormElement>) => void
  onUpdateJobStatus: (app: any, status: string) => void
  onHireApplicant: (app: any) => void
  onUpdateStaffStatus: (person: any, status: string) => void
}

export default function HumanResources(props: Props) {
  return <RecruitmentManagement {...props} />
}
