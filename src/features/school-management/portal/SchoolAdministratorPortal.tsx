import { useParams } from 'react-router-dom'
import SchoolDashboard from '../workspace/SchoolDashboard'

export default function SchoolAdministratorPortal() {
  const { slug } = useParams<{ slug: string }>()
  return <SchoolDashboard portalType="administrators" schoolSlug={slug} />
}
