import { Link } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCartShopping, faBookOpen, faHeadset } from '@fortawesome/free-solid-svg-icons'
type Page={id:string;title?:string;published_title:string|null;slug?:string;published_slug:string|null}
export default function SchoolQuickActions({schoolPhone,navPages,pagePath}:{schoolPhone:string|null;navPages:Page[];pagePath:(slug:string)=>string}){
 const programmes=navPages.find(page=>(page.published_slug||page.slug||'').includes('programme'))
 return <div className="fixed right-0 top-[42%] z-30 flex flex-col overflow-hidden rounded-l-xl bg-white shadow-[0_8px_35px_rgba(15,23,42,.22)]">
  <a href="#admissions" aria-label="Admissions and registration" title="Admissions" className="grid h-14 w-[54px] place-items-center sm:h-16 sm:w-[68px] text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faCartShopping} size="lg"/></a>
  <Link to={pagePath(programmes?.published_slug||programmes?.slug||'programmes')} aria-label="Programmes" title="Programmes" className="grid h-16 w-[68px] place-items-center text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faBookOpen} size="lg"/></Link>
  <a href={schoolPhone?'tel:'+schoolPhone:'#contact'} aria-label="Contact the school" title="Contact" className="grid h-16 w-[68px] place-items-center text-slate-900 transition hover:bg-slate-50"><FontAwesomeIcon icon={faHeadset} size="lg"/></a>
 </div>
}
