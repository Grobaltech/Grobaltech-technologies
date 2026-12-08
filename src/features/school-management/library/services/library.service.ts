import { supabase } from '../../../../lib/supabase'

export type LibraryCategory={id:string;name:string;description:string|null}
export type LibraryBook={id:string;category_id:string|null;title:string;author:string|null;isbn:string|null;subject:string|null;shelf_location:string|null;active:boolean;category?:LibraryCategory|null}
export type LibraryCopy={id:string;book_id:string;accession_number:string;barcode:string|null;condition:string;status:'available'|'issued'|'lost'|'damaged'|'withdrawn';book?:LibraryBook}
export type LibraryBorrower={id:string;admission_no:string;name:string}
export type LibraryLoan={id:string;copy_id:string;student_id:string;issued_at:string;due_on:string;status:'issued'|'returned'|'lost';returned_at:string|null;borrower?:LibraryBorrower;copy?:LibraryCopy}
export type LibraryReservation={id:string;book_id:string;student_id:string;reserved_at:string;status:string;book?:LibraryBook;borrower?:LibraryBorrower}

export async function loadLibraryData(schoolId:string){
 const [categories,catalogue,copies,loans,reservations,students]=await Promise.all([
  supabase.from('school_library_categories').select('id,name,description').eq('school_id',schoolId).order('name'),
  supabase.from('school_library_books').select('id,category_id,title,author,isbn,subject,shelf_location,active').eq('school_id',schoolId).order('title'),
  supabase.from('school_library_copies').select('id,book_id,accession_number,barcode,condition,status').eq('school_id',schoolId).order('accession_number'),
  supabase.from('school_library_loans').select('id,copy_id,student_id,issued_at,due_on,status,returned_at').eq('school_id',schoolId).order('issued_at',{ascending:false}).limit(500),
  supabase.from('school_library_reservations').select('id,book_id,student_id,reserved_at,status').eq('school_id',schoolId).order('reserved_at',{ascending:true}).limit(500),
  supabase.from('students').select('id,person_id,admission_no').eq('school_id',schoolId).order('admission_no')
 ])
 for(const result of [categories,catalogue,copies,loans,reservations,students])if(result.error)throw result.error
 const peopleIds=(students.data||[]).map(s=>s.person_id)
 const peopleResult=peopleIds.length?await supabase.from('persons').select('id,first_name,other_names,last_name').eq('school_id',schoolId).in('id',peopleIds):{data:[],error:null}
 if(peopleResult.error)throw peopleResult.error
 const borrowers:LibraryBorrower[]=(students.data||[]).map(s=>{
  const person=(peopleResult.data||[]).find(p=>p.id===s.person_id)
  return {id:s.id,admission_no:s.admission_no||'',name:[person?.first_name,person?.other_names,person?.last_name].filter(Boolean).join(' ')}
 })
 const categoryRows=(categories.data||[]) as LibraryCategory[]
 const books:LibraryBook[]=(catalogue.data||[]).map(book=>({...book,category:categoryRows.find(c=>c.id===book.category_id)||null})) as LibraryBook[]
 const copyRows:LibraryCopy[]=(copies.data||[]).map(copy=>({...copy,book:books.find(b=>b.id===copy.book_id)})) as LibraryCopy[]
 const loanRows:LibraryLoan[]=(loans.data||[]).map(loan=>({...loan,borrower:borrowers.find(b=>b.id===loan.student_id),copy:copyRows.find(c=>c.id===loan.copy_id)})) as LibraryLoan[]
 const reservationRows:LibraryReservation[]=(reservations.data||[]).map(row=>({...row,book:books.find(b=>b.id===row.book_id),borrower:borrowers.find(b=>b.id===row.student_id)})) as LibraryReservation[]
 return {categories:categoryRows,books,copies:copyRows,loans:loanRows,reservations:reservationRows,borrowers}
}
export async function createLibraryCategory(schoolId:string,name:string,description:string){
 const {data:user}=await supabase.auth.getUser()
 const {error}=await supabase.from('school_library_categories').insert({school_id:schoolId,name:name.trim(),description:description.trim()||null,created_by:user.user?.id||null})
 if(error)throw error
}
export async function createLibraryBook(schoolId:string,input:{title:string;author:string;isbn:string;category_id:string;subject:string;shelf_location:string}){
 const {data:user}=await supabase.auth.getUser()
 const {error}=await supabase.from('school_library_books').insert({school_id:schoolId,...input,title:input.title.trim(),author:input.author.trim()||null,isbn:input.isbn.trim()||null,category_id:input.category_id||null,subject:input.subject.trim()||null,shelf_location:input.shelf_location.trim()||null,created_by:user.user?.id||null})
 if(error)throw error
}
export async function createLibraryCopy(schoolId:string,input:{book_id:string;accession_number:string;barcode:string;condition:string;acquired_on:string}){
 const {error}=await supabase.from('school_library_copies').insert({school_id:schoolId,...input,accession_number:input.accession_number.trim(),barcode:input.barcode.trim()||null,acquired_on:input.acquired_on||null})
 if(error)throw error
}
export async function issueLibraryCopy(schoolId:string,copyId:string,studentId:string,dueOn:string,notes:string){
 const {error}=await supabase.rpc('school_library_issue_copy',{p_school_id:schoolId,p_copy_id:copyId,p_student_id:studentId,p_due_on:dueOn,p_notes:notes||null})
 if(error)throw error
}
export async function returnLibraryCopy(schoolId:string,loanId:string,notes:string){
 const {error}=await supabase.rpc('school_library_return_copy',{p_school_id:schoolId,p_loan_id:loanId,p_notes:notes||null})
 if(error)throw error
}
export async function reserveLibraryBook(schoolId:string,bookId:string,studentId:string){
 const {error}=await supabase.from('school_library_reservations').insert({school_id:schoolId,book_id:bookId,student_id:studentId})
 if(error)throw error
}
export async function updateLibraryReservation(schoolId:string,id:string,status:'fulfilled'|'cancelled'|'expired'){
 const {error}=await supabase.from('school_library_reservations').update({status,fulfilled_at:status==='fulfilled'?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq('school_id',schoolId).eq('id',id)
 if(error)throw error
}
