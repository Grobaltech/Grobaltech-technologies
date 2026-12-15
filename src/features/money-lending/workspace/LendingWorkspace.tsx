import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import LocationPicker, { type UgandaLocationValue } from '../../../components/LocationPicker'
import type { Institution, Borrower, Product } from '../shared/types'
import { DEFAULT_LENDING_BRANDING, buildLendingThemeStyle, type LendingBranding } from '../shared/branding'
import { input, card, staffRoles, expenseCategories } from '../shared/config'
import { money } from '../shared/utils/format'
import { loadLendingWorkspaceIdentity } from '../shared/services/institutionService'
import { loadLendingWorkspaceData } from './services/lendingWorkspaceDataService'
import { ArrowLeft, Home, Loader2, Menu, X, LayoutDashboard, Users, FileText, Wallet, HandCoins, Package, Building2, BriefcaseBusiness, Receipt, Calculator, ChartNoAxesCombined, Settings } from 'lucide-react'
import BorrowerList from '../borrowers/BorrowerList'
import LoanProductList from '../loan-products/LoanProductList'
import BranchManagement, { type BranchForm } from '../branches/BranchManagement'
import CollectionsManagement from '../collections/CollectionsManagement'
import RepaymentRegister from '../repayments/RepaymentRegister'
import ExpenseManagement from '../expenses/ExpenseManagement'
import HumanResources from '../hr/HumanResources'
import InspectionManagement from '../inspections/InspectionManagement'
import ApprovalQueue from '../approvals/ApprovalQueue'
import DisbursementManagement from '../disbursements/DisbursementManagement'
import LendingDashboard from '../dashboard/LendingDashboard'
import LendingAccounting from '../accounting/LendingAccounting'
import LendingReports from '../reports/LendingReports'
import LendingSettings from '../settings/LendingSettings'
import LoanApplicationRegister from '../loan-applications/LoanApplicationRegister'
import LendingLoanDetails from '../loan-applications/LendingLoanDetails'
import { useExpenseActions } from '../expenses/useExpenseActions'
import { useBranchActions } from '../branches/useBranchActions'
import { useHumanResourceActions } from '../hr/useHumanResourceActions'
import { useBorrowerActions } from '../borrowers/useBorrowerActions'
import { useLoanProductActions } from '../loan-products/useLoanProductActions'
import { useLoanApplicationActions } from '../loan-applications/useLoanApplicationActions'
import { useDisbursementActions } from '../disbursements/useDisbursementActions'
import { useRepaymentActions } from '../repayments/useRepaymentActions'
import { useCollectionActions } from '../collections/useCollectionActions'
import { useInspectionActions } from '../inspections/useInspectionActions'
import { useLendingPrintActions } from './useLendingPrintActions'

export default function LendingOperations({institutionSlug}:{institutionSlug?:string}={}){
 const navigate=useNavigate()
 const location=useLocation()
 const [institution,setInstitution]=useState<Institution|null>(null)
 const [branding,setBranding]=useState<LendingBranding>(DEFAULT_LENDING_BRANDING)
 const [userId,setUserId]=useState('')
 const [userRole,setUserRole]=useState('')
 const [borrowers,setBorrowers]=useState<Borrower[]>([])
 const [borrowerLocation,setBorrowerLocation]=useState<UgandaLocationValue>({country:'Uganda',countryOther:'',district:'',county:'',sub_county:'',parish:'',village:'',address_line:''})
 const [products,setProducts]=useState<Product[]>([])
 const [loans,setLoans]=useState<any[]>([])
 const [repayments,setRepayments]=useState<any[]>([])
 const [monthlyCollected,setMonthlyCollected]=useState<any[]>([])
 const [installments,setInstallments]=useState<any[]>([])
 const [followups,setFollowups]=useState<any[]>([])
 const [expenses,setExpenses]=useState<any[]>([])
 const [branches,setBranches]=useState<any[]>([])
 const [staff,setStaff]=useState<any[]>([])
 const [jobApplications,setJobApplications]=useState<any[]>([])
 const [departments,setDepartments]=useState<any[]>([])
 const [attendance,setAttendance]=useState<any[]>([])
 const [payrollRuns,setPayrollRuns]=useState<any[]>([])
 const [attendanceDate,setAttendanceDate]=useState(new Date().toISOString().slice(0,10))
 const [branchForm,setBranchForm]=useState<BranchForm>({name:'',branch_code:'',district:'',address:'',location_details:{country:'Uganda',district:'',county:'',sub_county:'',parish:'',village:'',address_line:''},phone:'',email:'',opened_on:'',manager_staff_id:''})
 const [jobForm,setJobForm]=useState({full_name:'',email:'',phone:'',position_applied:'loans_officer',branch_id:'',experience_years:'',education_level:'',district:'',address:'',resume_url:''})
 const [showExpense,setShowExpense]=useState(false)
 const [expenseStatus,setExpenseStatus]=useState('all')
 const [expenseCategory,setExpenseCategory]=useState('all')
 const [expenseForm,setExpenseForm]=useState({expense_date:new Date().toISOString().slice(0,10),branch_id:'',category:'other',description:'',payee:'',amount:'',currency_code:'UGX',payment_method:'cash',payment_reference:'',receipt_url:'',notes:''})
 const [tab,setTab]=useState<'dashboard'|'borrowers'|'applications'|'disbursements'|'collections'|'products'|'expenses'|'hr'|'branches'|'accounting'|'reports'|'settings'>('dashboard')
 const [showProfileMenu,setShowProfileMenu]=useState(false)
 const [mobileNavExpanded,setMobileNavExpanded]=useState(false)
 const [mobileNavVisible,setMobileNavVisible]=useState(true)
 const [mobileNavLabel,setMobileNavLabel]=useState<string|null>(null)
 const [search,setSearch]=useState('')
 const [showBorrower,setShowBorrower]=useState(false)
 const [showLoan,setShowLoan]=useState(false)
 const [showProduct,setShowProduct]=useState(false)
 const [editingProduct,setEditingProduct]=useState<Product|null>(null)
 const [reviewLoan,setReviewLoan]=useState<any|null>(null)
 const [inspection,setInspection]=useState({visit_location:'',identity_verified:false,residence_verified:false,income_verified:false,guarantor_contacted:false,estimated_income:'',findings:'',recommendation:'approve',recommended_amount:''})
 const [p,setP]=useState({name:'',description:'',min_amount:'',max_amount:'',currency_code:'UGX',term_days:'30',interest_method:'flat',interest_rate:'',repayment_frequency:'bullet',grace_period_days:'0',late_fee_type:'none',late_fee_value:'0'})
 const [busy,setBusy]=useState<string | boolean>(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [b,setB]=useState({branch_id:'',full_name:'',phone:'',email:'',national_id:'',date_of_birth:'',sex:'',occupation:'',employer:'',monthly_income:'',district:'',address:'',next_name:'',next_phone:'',next_relation:'',guarantor_name:'',guarantor_phone:'',guarantor_national_id:'',guarantor_relationship:'',guarantor_address:'',guarantor_occupation:''})
 const [l,setL]=useState({branch_id:'',borrower_id:'',product_id:'',principal:'',purpose:'',applied_on:new Date().toISOString().slice(0,10)})
 async function load(){
  setError('')
  const identity=await loadLendingWorkspaceIdentity(institutionSlug)
  if(identity.unauthenticated){navigate(institutionSlug ? (window.location.pathname.startsWith('/lending/') ? `/lending/${institutionSlug}/employee` : '/employee') : '/features/money-lending/login',{replace:true});return}
  if(identity.error||!identity.institution){setError(identity.error||'Unable to load institution context.');return}
  setUserId(identity.userId)
  setUserRole(identity.role)
  const inst=identity.institution
  setInstitution(inst)
  const {data:brandingRow}=await supabase.from('lending_branding').select('logo_url,logo_path,primary_color,secondary_color,accent_color,font_family,corner_style').eq('institution_id',inst.id).maybeSingle()
  setBranding({...DEFAULT_LENDING_BRANDING,...(brandingRow||{})} as LendingBranding)
  const workspaceData=await loadLendingWorkspaceData(inst.id)
  const results=[
   workspaceData.borrowers,workspaceData.products,workspaceData.loans,workspaceData.repayments,
   workspaceData.monthlyCollected,workspaceData.installments,workspaceData.followups,
   workspaceData.expenses,workspaceData.branches,workspaceData.staff,workspaceData.jobApplications,
   workspaceData.departments,workspaceData.attendance,workspaceData.payrollRuns,
  ]
  for(const result of results){if(result.error){setError(result.error.message);break}}
  if(!workspaceData.borrowers.error)setBorrowers(workspaceData.borrowers.data)
  if(!workspaceData.products.error)setProducts((workspaceData.products.data||[]) as Product[])
  if(!workspaceData.loans.error)setLoans((workspaceData.loans.data||[]) as any[])
  if(!workspaceData.repayments.error)setRepayments((workspaceData.repayments.data||[]) as any[])
  if(!workspaceData.monthlyCollected.error)setMonthlyCollected((workspaceData.monthlyCollected.data||[]) as any[])
  if(!workspaceData.installments.error)setInstallments((workspaceData.installments.data||[]) as any[])
  if(!workspaceData.followups.error)setFollowups((workspaceData.followups.data||[]) as any[])
  if(!workspaceData.expenses.error)setExpenses((workspaceData.expenses.data||[]) as any[])
  if(!workspaceData.branches.error)setBranches(workspaceData.branches.data||[])
  if(!workspaceData.staff.error)setStaff(workspaceData.staff.data||[])
  if(!workspaceData.jobApplications.error)setJobApplications(workspaceData.jobApplications.data||[])
  if(!workspaceData.departments.error)setDepartments(workspaceData.departments.data||[])
  if(!workspaceData.attendance.error)setAttendance(workspaceData.attendance.data||[])
  if(!workspaceData.payrollRuns.error)setPayrollRuns((workspaceData.payrollRuns.data||[]) as any[])
 }
 useEffect(()=>{void load()},[])
 const actionContext={
 institution,userId,userRole,borrowers,borrowerLocation,products,loans,repayments,monthlyCollected,installments,followups,expenses,branches,staff,jobApplications,departments,attendance,payrollRuns,attendanceDate,
 branchForm,setBranchForm,jobForm,setJobForm,expenseForm,setExpenseForm,showExpense,setShowExpense,expenseStatus,setExpenseStatus,expenseCategory,setExpenseCategory,
 tab,setTab,search,setSearch,showBorrower,setShowBorrower,showLoan,setShowLoan,showProduct,setShowProduct,editingProduct,setEditingProduct,reviewLoan,setReviewLoan,inspection,setInspection,
 p,setP,busy,setBusy,error,setError,message,setMessage,b,setB,l,setL,setLoans,setBorrowers,load,
 }
 const actions={
 ...useExpenseActions(actionContext),...useBranchActions(actionContext),...useHumanResourceActions(actionContext),
 ...useBorrowerActions(actionContext),...useLoanProductActions(actionContext),...useLoanApplicationActions(actionContext),
 ...useDisbursementActions(actionContext),...useRepaymentActions(actionContext),...useCollectionActions(actionContext),
 ...useInspectionActions(actionContext),...useLendingPrintActions(actionContext),
 }
 const {saveExpense,reviewExpense,markExpensePaid,saveBranch,toggleBranch,saveJobApplication,updateJobStatus,hireApplicant,updateStaffStatus,saveDepartment,toggleDepartment,assignDepartment,saveEmployeeProfile,markAttendance,checkOutAttendance,createPayroll,updatePayrollItem,approvePayroll,payPayroll,saveBorrower,reviewBorrower,saveProduct,toggleProduct,editProduct,decideLoan,disburseLoan,recordRepayment,createFollowup,completeFollowup,assessLateFee,printReceiptRecord,printLoanStatement,sendReminder,saveInspection,saveLoan}=actions
 const menuItems:{key:typeof tab;label:string}[]=[
  {key:'dashboard',label:'Dashboard'},
  {key:'borrowers',label:'Borrowers'},
  {key:'applications',label:'Loan applications'},
  {key:'disbursements',label:'Disbursements'},
  {key:'collections',label:'Collections & repayments'},
  {key:'products',label:'Loan products'},
  {key:'branches',label:'Branches'},
  {key:'hr',label:'Human resources'},
  {key:'expenses',label:'Expenses'},
  {key:'accounting',label:'Accounting'},
  {key:'reports',label:'Reports'},
  {key:'settings',label:'Settings'},
 ]
 const validSections: typeof tab[]=['dashboard','borrowers','applications','disbursements','collections','products','branches','hr','expenses','accounting','reports','settings']
 const pathParts=location.pathname.split('/').filter(Boolean)
 const loanSegment=pathParts.lastIndexOf('loan')
 const selectedLoanId=loanSegment>=0?pathParts[loanSegment+1]:null
 const selectedLoan=selectedLoanId?loans.find(x=>x.id===selectedLoanId):null
 const routeSection=pathParts.at(-1) as typeof tab
 useEffect(()=>{if(validSections.includes(routeSection))setTab(routeSection);else if(location.pathname.includes('/workspace'))setTab('dashboard');setMobileNavExpanded(false);window.scrollTo({top:0,behavior:'instant'})},[location.pathname])
 useEffect(()=>{let previous=window.scrollY;const onScroll=()=>{const current=window.scrollY;if(Math.abs(current-previous)>8){setMobileNavVisible(current<previous||current<40);if(current>previous)setMobileNavExpanded(false);previous=current}};window.addEventListener('scroll',onScroll,{passive:true});return()=>window.removeEventListener('scroll',onScroll)},[])
 const chooseSection=(key:typeof tab)=>{setTab(key);setMobileNavVisible(true);setMobileNavExpanded(false);setMobileNavLabel(null);setShowProfileMenu(false);setShowExpense(false);setShowBorrower(false);setShowLoan(false);setShowProduct(false);navigate(institutionSlug && !location.pathname.startsWith('/features/money-lending/workspace') ? `${(location.pathname.endsWith('/') ? location.pathname.slice(0,-1) : location.pathname)}/${key}` : `/features/money-lending/workspace/${key}`)}

 if(!institution&&!error)return <main className="min-h-screen grid place-items-center text-slate-500"><Loader2 className="animate-spin mr-2"/>Loading lending operations…</main>
 return <main data-lending-theme style={buildLendingThemeStyle(branding)} className="min-h-screen bg-slate-50"><header className="sticky top-0 z-40 w-full border-b bg-white/95 backdrop-blur"><div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3 sm:px-4 sm:py-4"><div className="flex min-w-0 items-center gap-3 overflow-hidden">{branding.logo_url&&<img src={branding.logo_url} alt="" className="max-h-11 max-w-20 shrink-0 object-contain"/>}<div className="min-w-0"><Link to={institutionSlug ? (window.location.pathname.startsWith('/lending/') ? '/lending/'+institutionSlug : '/') : '/features/money-lending/workspace'} className="text-xs font-bold text-primary-600">MONEY LENDING</Link><h1 className="mt-1 max-w-full break-words text-base font-extrabold leading-tight sm:text-xl">{institution?.name||'Lending workspace'}</h1></div></div><div className="flex shrink-0 items-center justify-self-end"><div className="relative shrink-0"><button type="button" aria-label="Open features menu" aria-expanded={showProfileMenu} onClick={()=>setShowProfileMenu(v=>!v)} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 text-sm font-bold text-primary-700 hover:bg-primary-100 sm:h-11"><Menu size={19}/><span>Features</span></button>{showProfileMenu&&<div className="absolute right-0 top-full z-50 mt-2 max-h-[min(80vh,38rem)] w-[min(18rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"><p className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-400">Workspace navigation</p>{menuItems.map(item=><button key={item.key} type="button" onClick={()=>chooseSection(item.key)} className={'block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold '+(tab===item.key?'bg-primary-50 text-primary-700':'text-slate-700 hover:bg-slate-50')}>{item.label}</button>)}<div className="my-2 border-t border-slate-100"/>{!institutionSlug&&<Link to="/" onClick={()=>setShowProfileMenu(false)} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Home size={17}/> Grobaltech main site</Link>}<button type="button" onClick={()=>void supabase.auth.signOut().then(()=>navigate(institutionSlug ? (window.location.pathname.startsWith('/lending/') ? `/lending/${institutionSlug}/employee` : '/employee') : '/features/money-lending'))} className="block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50">Log out</button></div>}</div></div></div></header>
 <div className="mx-auto max-w-[1600px] px-3 py-5 sm:px-5 lg:px-7">
 <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500"><Link to={institutionSlug ? (location.pathname.startsWith('/lending/') ? `/lending/${institutionSlug}` : '/') : '/features/money-lending/workspace/dashboard'} className="hover:text-primary-700">Home</Link><span>/</span><span>Money Lending</span><span>/</span><span className="font-bold capitalize text-slate-800">{tab==='hr'?'Human resources':tab==='applications'?'Loan applications':tab==='collections'?'Collections & repayments':tab}</span></div>
 <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
 <aside className="hidden lg:block"><div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><p className="px-3 pb-3 pt-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Workspace</p><nav className="space-y-1">{menuItems.map(item=><button key={item.key} type="button" onClick={()=>chooseSection(item.key)} className={'flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition '+(tab===item.key?'bg-primary-50 text-primary-700':'text-slate-600 hover:bg-slate-50')}>{item.label}</button>)}</nav></div></aside>
 <section className="min-w-0">
 <Link to={institutionSlug ? (location.pathname.startsWith('/lending/') ? `/lending/${institutionSlug}` : '/') : '/features/money-lending'} className="mb-3 inline-flex items-center gap-2 text-xs text-primary-700"><ArrowLeft size={14}/> {institutionSlug?'Public website':'Money Lending'}</Link>
 {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded-xl bg-primary-50 p-3 text-sm text-primary-700">{message}</p>}
 {institution&&<><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-slate-500">Operations</p><h2 className="break-words text-2xl font-extrabold sm:text-3xl">{{dashboard:'Portfolio dashboard',borrowers:'Borrowers',applications:'Loan applications',disbursements:'Disbursements',collections:'Collections & repayments',products:'Loan products',branches:'Branches',hr:'Human resources',expenses:'Expenses',accounting:'Accounting',reports:'Reports',settings:'Institution settings'}[tab]}</h2><p className="mt-1 text-sm text-slate-500">Records are restricted to your lending institution.</p></div><div className="flex flex-wrap gap-2"><button onClick={()=>{setShowBorrower(true);setShowLoan(false)}} className="rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white">+ Register borrower</button><button onClick={()=>{setShowLoan(true);setShowBorrower(false);setShowProduct(false)}} disabled={!borrowers.length||!products.some(x=>x.active)} className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-700 disabled:opacity-40">+ New loan application</button>{['director','branch_manager'].includes(userRole)&&<button onClick={()=>{setShowProduct(true);setShowBorrower(false);setShowLoan(false);setShowExpense(false)}} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700">+ Loan product</button>}{['director','branch_manager','loans_officer','cashier'].includes(userRole)&&<button onClick={()=>{setShowExpense(true);setShowBorrower(false);setShowLoan(false);setShowProduct(false);setTab('expenses')}} className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-700">+ Record expense</button>}</div></div>
{tab==='dashboard'&&!selectedLoanId&&<LendingDashboard borrowers={borrowers} loans={loans} installments={installments} followups={followups} monthlyCollected={monthlyCollected} cardClass={card} />}
  {!selectedLoanId&&<><ExpenseManagement card={card} showExpense={showExpense} tab={tab} input={input} expenseForm={expenseForm} expenses={expenses} branches={branches} busy={busy} expenseStatus={expenseStatus} expenseCategory={expenseCategory} expenseCategories={expenseCategories} userRole={userRole} userId={userId} onExpenseFormChange={setExpenseForm} onClose={() => setShowExpense(false)} onSaveExpense={saveExpense} onExpenseStatusChange={setExpenseStatus} onExpenseCategoryChange={setExpenseCategory} onReviewExpense={(expense, status) => void reviewExpense(expense, status)} onMarkExpensePaid={(expense) => void markExpensePaid(expense)} />{showBorrower&&<form onSubmit={saveBorrower} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Register a loan applicant / borrower</h3><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-bold">Branch<select className={input} value={b.branch_id} onChange={e=>setB(v=>({...v,branch_id:e.target.value}))}><option value="">Head office / not assigned</option>{branches.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>{([[ 'Full name *','full_name'],['Phone number *','phone'],['Email','email'],['National ID / NIN','national_id'],['Date of birth','date_of_birth'],['Occupation','occupation'],['Employer / business','employer'],['Monthly income (UGX)','monthly_income']] as [string, string][]).map(([label,key])=><label key={key} className="text-xs font-bold">{label}<input required={key==='full_name'||key==='phone'} type={key==='date_of_birth'?'date':key==='monthly_income'?'number':'text'} min={key==='monthly_income'?'0':undefined} className={input} value={(b as any)[key]} onChange={e=>setB(v=>({...v,[key]:e.target.value}))}/></label>)}<label className="text-xs font-bold">Sex<select className={input} value={b.sex} onChange={e=>setB(v=>({...v,sex:e.target.value}))}><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></label><label className="text-xs font-bold">Next of kin name<input className={input} value={b.next_name} onChange={e=>setB(v=>({...v,next_name:e.target.value}))}/></label><label className="text-xs font-bold">Next of kin phone<input className={input} value={b.next_phone} onChange={e=>setB(v=>({...v,next_phone:e.target.value}))}/></label><label className="text-xs font-bold">Relationship<input className={input} value={b.next_relation} onChange={e=>setB(v=>({...v,next_relation:e.target.value}))}/></label></div><div className="mt-4"><LocationPicker title="Borrower residential location" value={borrowerLocation} onChange={setBorrowerLocation}/></div><div className="mt-5 border-t border-slate-100 pt-4"><h4 className="font-bold text-sm">Guarantor details</h4><p className="mt-1 text-xs text-slate-500">Capture the person guaranteeing this loan applicant. Leave blank only when the lending product does not require a guarantor.</p><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{([[ 'Guarantor full name','guarantor_name'],['Phone number','guarantor_phone'],['National ID / NIN','guarantor_national_id'],['Relationship to borrower','guarantor_relationship'],['Residential address','guarantor_address'],['Occupation','guarantor_occupation']] as [string,string][]).map(([label,key])=><label key={key} className="text-xs font-bold">{label}<input className={input} value={(b as any)[key]} onChange={e=>setB(v=>({...v,[key]:e.target.value}))}/></label>)}</div></div><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Save borrower'}</button><button type="button" onClick={()=>setShowBorrower(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 <InspectionManagement card={card} input={input} loan={reviewLoan} inspection={inspection} busy={busy} onInspectionChange={setInspection} onSave={saveInspection} onCancel={() => setReviewLoan(null)} />{showProduct&&<form onSubmit={saveProduct} className={card+' mt-5'}><h3 className="text-lg font-extrabold">{editingProduct?'Edit loan product':'Create loan product'}</h3><p className="mt-1 text-sm text-slate-500">Configure a product offered by this institution. Product creation and activation are restricted to the institution Director and authorised branch managers.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-xs font-bold">Product name *<input required className={input} value={p.name} onChange={e=>setP(v=>({...v,name:e.target.value}))}/></label><label className="text-xs font-bold">Currency *<select className={input} value={p.currency_code} onChange={e=>setP(v=>({...v,currency_code:e.target.value}))}><option value="UGX">UGX — Uganda Shillings</option><option value="USD">USD — US Dollars</option><option value="KES">KES — Kenya Shillings</option><option value="TZS">TZS — Tanzania Shillings</option></select></label><label className="text-xs font-bold">Minimum amount *<input required type="number" min="1" className={input} value={p.min_amount} onChange={e=>setP(v=>({...v,min_amount:e.target.value}))}/></label><label className="text-xs font-bold">Maximum amount *<input required type="number" min="1" className={input} value={p.max_amount} onChange={e=>setP(v=>({...v,max_amount:e.target.value}))}/></label><label className="text-xs font-bold">Loan term (days) *<input required type="number" min="1" className={input} value={p.term_days} onChange={e=>setP(v=>({...v,term_days:e.target.value}))}/></label><label className="text-xs font-bold">Interest method *<select className={input} value={p.interest_method} onChange={e=>setP(v=>({...v,interest_method:e.target.value}))}><option value="flat">Flat rate</option><option value="reducing_balance">Reducing balance</option><option value="fixed_fee">Fixed fee</option></select></label><label className="text-xs font-bold">{p.interest_method==='fixed_fee'?'Fixed fee amount *':'Interest rate for full loan term (%) *'}<input required type="number" min="0" step="0.01" placeholder={p.interest_method==='fixed_fee'?'Enter fee amount':'Enter full-term percentage rate'} className={input} value={p.interest_rate} onChange={e=>setP(v=>({...v,interest_rate:e.target.value}))}/></label><label className="text-xs font-bold">Repayment frequency<select className={input} value={p.repayment_frequency} onChange={e=>setP(v=>({...v,repayment_frequency:e.target.value}))}><option value="bullet">One payment at end</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="biweekly">Every two weeks</option><option value="monthly">Monthly</option></select></label><label className="text-xs font-bold">Grace period (days)<input type="number" min="0" max="365" className={input} value={p.grace_period_days} onChange={e=>setP(v=>({...v,grace_period_days:e.target.value}))}/></label><label className="text-xs font-bold">Late fee type<select className={input} value={p.late_fee_type} onChange={e=>setP(v=>({...v,late_fee_type:e.target.value}))}><option value="none">No late fee</option><option value="fixed">Fixed amount</option><option value="percentage">Percentage of overdue instalment</option></select></label><label className="text-xs font-bold">Late fee value<input type="number" min="0" step="0.01" className={input} value={p.late_fee_value} onChange={e=>setP(v=>({...v,late_fee_value:e.target.value}))}/></label><label className="text-xs font-bold sm:col-span-2">Description<input className={input} value={p.description} onChange={e=>setP(v=>({...v,description:e.target.value}))}/></label></div><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':editingProduct?'Save changes':'Save product'}</button><button type="button" onClick={()=>{setShowProduct(false);setEditingProduct(null)}} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {showLoan&&<form onSubmit={saveLoan} className={card+' mt-5'}><h3 className="text-lg font-extrabold">Create loan application</h3><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Borrower *<select required className={input} value={l.borrower_id} onChange={e=>setL(v=>({...v,borrower_id:e.target.value}))}><option value="">Select borrower</option>{borrowers.map(x=><option key={x.id} value={x.id}>{x.full_name} · {x.phone}</option>)}</select></label><label className="text-xs font-bold">Loan product *<select required className={input} value={l.product_id} onChange={e=>setL(v=>({...v,product_id:e.target.value}))}><option value="">Select product</option>{products.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name} ({money(x.min_amount,x.currency_code)}–{money(x.max_amount,x.currency_code)})</option>)}</select></label><label className="text-xs font-bold">Branch<select className={input} value={l.branch_id} onChange={e=>setL(v=>({...v,branch_id:e.target.value}))}><option value="">Head office / not assigned</option>{branches.filter(x=>x.active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label className="text-xs font-bold">Amount requested *<input required type="number" min="1" className={input} value={l.principal} onChange={e=>setL(v=>({...v,principal:e.target.value}))}/></label><label className="text-xs font-bold">Application date *<input required type="date" className={input} value={l.applied_on} onChange={e=>setL(v=>({...v,applied_on:e.target.value}))}/></label><label className="text-xs font-bold sm:col-span-2">Loan purpose<textarea className={input} rows={3} value={l.purpose} onChange={e=>setL(v=>({...v,purpose:e.target.value}))}/></label></div><p className="mt-3 text-xs text-slate-500">Applications are saved as pending. Approval and disbursement are separate controlled steps.</p><div className="mt-4 flex gap-2"><button disabled={Boolean(busy)} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">{busy?'Saving…':'Submit application'}</button><button type="button" onClick={()=>setShowLoan(false)} className="rounded-xl border px-5 py-2.5 text-sm">Cancel</button></div></form>}
 {(tab==='borrowers'||tab==='applications') && (tab==='borrowers' ? <BorrowerList borrowers={borrowers} branches={branches} search={search} onSearchChange={setSearch} cardClass={card} userRole={userRole} busy={busy} onReview={(borrower, decision) => void reviewBorrower(borrower, decision)} /> : <><ApprovalQueue loans={loans} busy={busy} cardClass={card} onDecide={(loan, decision) => void decideLoan(loan, decision)} /><LoanApplicationRegister loans={loans} busy={busy} cardClass={card} onInspect={(loan) => { setReviewLoan(loan); setInspection({visit_location:'',identity_verified:false,residence_verified:false,income_verified:false,guarantor_contacted:false,estimated_income:'',findings:'',recommendation:'approve',recommended_amount:String(loan.principal)}) }} onRecordRepayment={(loan) => void recordRepayment(loan)} onPrintStatement={printLoanStatement} onOpen={(loan)=>navigate((location.pathname.includes('/loan/')?location.pathname.slice(0,location.pathname.lastIndexOf('/loan/')):location.pathname)+'/loan/'+loan.id)} /></>)}{tab==='applications'&&<RepaymentRegister repayments={repayments} cardClass={card} onPrintReceipt={printReceiptRecord} />}{tab==='disbursements'&&<DisbursementManagement loans={loans} busy={busy} cardClass={card} userRole={userRole} onDisburse={(loan) => void disburseLoan(loan)} />}{tab==='collections'&&<CollectionsManagement cardClass={card} installments={installments} followups={followups} loans={loans} busy={busy} userRole={userRole} onAssessLateFee={(item) => void assessLateFee(item)} onCreateFollowup={(loan) => void createFollowup(loan)} onSendReminder={sendReminder} onCompleteFollowup={(item) => void completeFollowup(item)} />}{tab==='products'&&<LoanProductList products={products} busy={busy} cardClass={card} onToggle={(product) => void toggleProduct(product)} onEdit={editProduct} />}</>}
{tab==='accounting'&&<LendingAccounting institutionId={institution.id} institutionName={institution.name} userRole={userRole} userId={userId} repayments={repayments} expenses={expenses} cardClass={card} inputClass={input} />}{tab==='reports'&&<LendingReports loans={loans} installments={installments} cardClass={card} />}
 {tab==='settings'&&<LendingSettings institution={institution} userRole={userRole} cardClass={card} branding={branding} onBrandingChange={setBranding} />}
 {tab==='branches'&&<BranchManagement branches={branches} staff={staff} branchForm={branchForm} busy={busy} inputClass={input} cardClass={card} onFormChange={setBranchForm} onSubmit={saveBranch} onToggle={(branch) => void toggleBranch(branch)} />}
 {tab==='hr'&&<HumanResources card={card} input={input} staffRoles={staffRoles} jobForm={jobForm} jobApplications={jobApplications} staff={staff} branches={branches} busy={busy} departments={departments} attendance={attendance} attendanceDate={attendanceDate} payrollRuns={payrollRuns} onJobFormChange={setJobForm} onSaveJobApplication={saveJobApplication} onUpdateJobStatus={(app, status) => void updateJobStatus(app, status)} onHireApplicant={(app) => void hireApplicant(app)} onUpdateStaffStatus={(person, status) => void updateStaffStatus(person, status)} onAssignDepartment={(person, departmentId) => void assignDepartment(person, departmentId)} onSaveEmployee={(person, form) => void saveEmployeeProfile(person, form)} onSaveDepartment={(form) => void saveDepartment(form)} onToggleDepartment={(department) => void toggleDepartment(department)} onAttendanceDateChange={setAttendanceDate} onMarkAttendance={(person, status) => void markAttendance(person, status)} onCheckOut={(record) => void checkOutAttendance(record)} onCreatePayroll={(form) => void createPayroll(form)} onApprovePayroll={(run) => void approvePayroll(run)} onUpdatePayrollItem={(item, allowances, deductions) => void updatePayrollItem(item, allowances, deductions)} onPayPayroll={(run, method, reference) => void payPayroll(run, method, reference)} />}</>}
 {selectedLoan&&<LendingLoanDetails loan={selectedLoan} institutionId={institution.id} installments={installments} repayments={repayments} branches={branches} onBack={()=>navigate(location.pathname.slice(0,location.pathname.lastIndexOf('/loan/'))+'/applications')} onRepayment={()=>void recordRepayment(selectedLoan)} onStatement={()=>printLoanStatement(selectedLoan)} />}
 </section></div>
 <div className={'fixed bottom-5 right-4 z-50 flex flex-col items-end gap-2 transition-all duration-300 lg:hidden '+(mobileNavVisible?'translate-y-0 opacity-100':'translate-y-24 opacity-0 pointer-events-none')}>
 <div className={'mb-1 flex max-h-[65vh] flex-col-reverse gap-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-2xl backdrop-blur transition-all duration-200 '+(mobileNavExpanded?'scale-100 opacity-100':'pointer-events-none translate-y-3 scale-95 opacity-0')}>
 {menuItems.map(item=>{const icons:Record<string,any>={dashboard:LayoutDashboard,borrowers:Users,applications:FileText,disbursements:Wallet,collections:HandCoins,products:Package,branches:Building2,hr:BriefcaseBusiness,expenses:Receipt,accounting:Calculator,reports:ChartNoAxesCombined,settings:Settings};const Icon=icons[item.key]||Menu;return <button key={item.key} type="button" title={item.label} aria-label={item.label} onClick={()=>{setMobileNavLabel(item.key);window.setTimeout(()=>chooseSection(item.key),420)}} className={'group flex h-11 shrink-0 flex-row-reverse items-center justify-start gap-2 overflow-hidden rounded-xl px-3 transition-all duration-300 ease-out '+(mobileNavLabel===item.key?'w-44':'w-11')+' '+(tab===item.key?'bg-primary-600 text-white':'text-slate-600 hover:bg-slate-100')}><Icon size={19} className="shrink-0"/><span className={'whitespace-nowrap text-sm font-semibold transition-all duration-300 '+(mobileNavLabel===item.key?'translate-x-0 opacity-100':'translate-x-2 opacity-0')}>{item.label}</span></button>})}
 </div><button type="button" aria-label={mobileNavExpanded?'Collapse navigation':'Expand navigation'} aria-expanded={mobileNavExpanded} onClick={()=>setMobileNavExpanded(v=>!v)} className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-xl ring-4 ring-white/80">{mobileNavExpanded?<X size={22}/>:<Menu size={23}/>}</button></div>
 </div></main>
}
