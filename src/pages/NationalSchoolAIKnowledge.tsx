import SchoolAIKnowledgeManager from '../features/school-management/ai/SchoolAIKnowledgeManager'

export default function NationalSchoolAIKnowledge() {
  return <div className="space-y-4">
    <div><h1 className="text-2xl font-extrabold text-slate-900">National School AI Knowledge</h1><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">Curate verified Uganda-wide education references shared across Grobaltech schools. Only active Grobaltech super administrators can add or publish national material.</p></div>
    <SchoolAIKnowledgeManager scopeType="national" primaryColor="#2563eb"/>
  </div>
}
