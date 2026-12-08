import type { WebsiteItem } from '../../website-studio/section-builder/sectionModel'
export default function FooterGallery({items}:{items:WebsiteItem[]}){
 if(!items.length)return null
 return <div className="mt-7 grid grid-cols-3 gap-3 sm:max-w-xl sm:gap-4">{items.slice(0,3).map(item=><img key={item.id} src={item.imageUrl} alt={item.title||'School life'} loading="lazy" className="aspect-square w-full rounded-[22px] object-cover shadow-lg"/>)}</div>
}
