/**
 * Pure salary slip computation. Database access is deliberately kept outside
 * this module so payroll calculations can be previewed and independently
 * persisted by the trusted payroll workflow.
 */
import { evaluateFormula, type FormulaContext } from "./formula-engine";

export interface SalaryComponentDefinition {
 componentId:string; name:string; abbreviation:string; componentType:"earning"|"deduction";
 formulaExpression:string|null; defaultAmount:number|string|null; overrideFormula?:string|null;
 overrideAmount?:number|string|null; isStatutory:boolean; isFlexibleBenefit:boolean;
 dependsOnPaymentDays:boolean; doNotIncludeInTotal:boolean; isPayableByEmployer:boolean; sortOrder:number;
}
export interface EmployeeAdvanceForPayroll { status:"disbursed"|"partially_recovered"|string; balanceAmount:number|string|null; recoveryAmountPerInstallment:number|string|null }
export interface SalarySlipInput {
 employeeProfile:{id:string;baseSalary:number|string|null};
 salaryStructure?:{id:string;name:string;isActive:boolean}|null;
 components?:SalaryComponentDefinition[];
 advances?:EmployeeAdvanceForPayroll[];
 totalWorkingDays:number;paymentDays:number;commissionAmount?:number;includeAdvanceRecovery?:boolean;
}
export interface ComputedComponent {
 componentId:string;componentName:string;componentType:"earning"|"deduction";abbreviation:string;
 formulaUsed:string|null;amount:number;isStatutory:boolean;doNotIncludeInTotal:boolean;
 isPayableByEmployer:boolean;sortOrder:number;
}
export interface ComputedSlipData {
 baseSalary:number;grossPay:number;totalDeductions:number;totalEmployerContributions:number;netPay:number;
 commissionAmount:number;advanceDeduction:number;components:ComputedComponent[];
 salaryStructureId:string|null;salaryStructureName:string|null;
}
const amount=(v:number|string|null|undefined)=>{const n=Number(v??0);return Number.isFinite(n)?n:0};
const money=(v:number)=>Math.round((v+Number.EPSILON)*100)/100;

/** Reproduces the original Smart ERP earning, deduction, proration and advance rules. */
export function computeSalarySlip(input:SalarySlipInput):ComputedSlipData {
 const {employeeProfile,totalWorkingDays,paymentDays,commissionAmount=0,includeAdvanceRecovery=true}=input;
 if(!employeeProfile?.id)throw new Error("Employee profile not found");
 if(totalWorkingDays<=0)throw new Error("totalWorkingDays must be greater than 0");
 if(paymentDays<0)throw new Error("paymentDays cannot be negative");
 if(paymentDays>totalWorkingDays)throw new Error("paymentDays cannot exceed totalWorkingDays");
 const baseSalary=amount(employeeProfile.baseSalary);
 const structure=input.salaryStructure?.isActive?input.salaryStructure:null;
 const components=(structure?input.components||[]:[]).slice().sort((a,b)=>a.sortOrder-b.sortOrder);
 const context:FormulaContext={base:baseSalary,gross:0,net:0,amount:0};
 const computedComponents:ComputedComponent[]=[];
 const proRateRatio=paymentDays/totalWorkingDays;
 let totalEmployerContributions=0;
 for(const comp of components.filter(c=>c.componentType==="earning")){
  const formula=comp.overrideFormula||comp.formulaExpression;
  const defaultAmt=amount(comp.overrideAmount??comp.defaultAmount);
  context.amount=defaultAmt;
  let value=formula?evaluateFormula(formula,context):defaultAmt;
  if(comp.dependsOnPaymentDays&&proRateRatio!==1)value=money(value*proRateRatio);
  context[comp.abbreviation]=value;
  if(!comp.doNotIncludeInTotal)context.gross+=value;
  if(comp.isPayableByEmployer)totalEmployerContributions+=value;
  computedComponents.push({componentId:comp.componentId,componentName:comp.name,componentType:"earning",abbreviation:comp.abbreviation,formulaUsed:formula,amount:value,isStatutory:comp.isStatutory,doNotIncludeInTotal:comp.doNotIncludeInTotal,isPayableByEmployer:comp.isPayableByEmployer,sortOrder:comp.sortOrder});
 }
 if(commissionAmount>0)context.gross+=commissionAmount;
 context.net=context.gross;
 for(const comp of components.filter(c=>c.componentType==="deduction")){
  const formula=comp.overrideFormula||comp.formulaExpression;
  const defaultAmt=amount(comp.overrideAmount??comp.defaultAmount);
  context.amount=defaultAmt;
  let value=formula?evaluateFormula(formula,context):defaultAmt;
  if(comp.dependsOnPaymentDays&&proRateRatio<1)value=money(value*proRateRatio);
  context[comp.abbreviation]=value;
  if(!comp.doNotIncludeInTotal)context.net-=value;
  if(comp.isPayableByEmployer)totalEmployerContributions+=value;
  computedComponents.push({componentId:comp.componentId,componentName:comp.name,componentType:"deduction",abbreviation:comp.abbreviation,formulaUsed:formula,amount:value,isStatutory:comp.isStatutory,doNotIncludeInTotal:comp.doNotIncludeInTotal,isPayableByEmployer:comp.isPayableByEmployer,sortOrder:comp.sortOrder});
 }
 let advanceDeduction=0;
 if(includeAdvanceRecovery){
  for(const advance of input.advances||[]){
   if(advance.status!=="disbursed"&&advance.status!=="partially_recovered")continue;
   const balance=amount(advance.balanceAmount);if(balance<=0)continue;
   const installment=amount(advance.recoveryAmountPerInstallment)||balance;
   advanceDeduction+=Math.min(installment,balance);
  }
 }
 context.net-=advanceDeduction;
 const grossPay=money(context.gross);
 const totalDeductions=money(computedComponents.filter(c=>c.componentType==="deduction"&&!c.doNotIncludeInTotal&&!c.isPayableByEmployer).reduce((sum,c)=>sum+c.amount,0))+advanceDeduction;
 return {baseSalary,grossPay,totalDeductions:money(totalDeductions),totalEmployerContributions:money(totalEmployerContributions),netPay:money(context.net),commissionAmount,advanceDeduction:money(advanceDeduction),components:computedComponents,salaryStructureId:structure?.id||null,salaryStructureName:structure?.name||null};
}
