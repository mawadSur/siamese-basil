import Image from 'next/image';
import photos from '@/data/menu-photos.json';
import type { MenuItem } from '@/lib/catalog';

const photoById: Partial<Record<string, { src: string; width: number; height: number }>> = photos;
const menuSizes = '(max-width: 425px) calc(100vw - 66px), (max-width: 760px) calc(50vw - 57px), (max-width: 1000px) calc(33.33vw - 65px), (max-width: 1432px) calc(33.33vw - 80px), 397px';
const featuredSizes = '(max-width: 465px) 132px, (max-width: 1000px) 31vw, (max-width: 1432px) calc(33.33vw - 50px), 427px';

export function DishPhoto({ dish, featured = false }: { dish: MenuItem; featured?: boolean }) {
  const photo = photoById[dish.id];
  return <figure className={`food-figure dish-photo${photo ? '' : ' dish-photo-placeholder'}`}>
    <div className="food-picture">
      {photo ? <Image src={photo.src} width={photo.width} height={photo.height} sizes={featured ? featuredSizes : menuSizes} alt={dish.name}/>
        : <svg aria-hidden="true" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="60" cy="60" r="43"/><circle cx="60" cy="60" r="34"/><path d="m46 73 28-28M54 81l28-28"/></svg>}
    </div>
    {!photo && <figcaption>Photo placeholder · No verified photo</figcaption>}
  </figure>;
}
