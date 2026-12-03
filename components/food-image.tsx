import Image from 'next/image';
import hero from '@/public/images/placeholders/hero.webp';
import story from '@/public/images/placeholders/story.webp';
import padThai from '@/public/images/placeholders/pad-thai.webp';
import curry from '@/public/images/placeholders/green-curry.webp';
import mango from '@/public/images/placeholders/mango-rice.webp';

const images = {
  hero: { src: hero, alt: 'Illustration of lime, red chilies and basil on a dark prep surface' },
  story: { src: story, alt: 'Illustrated prep board with herbs, lime and a mortar' },
  padThai: { src: padThai, alt: 'Illustration of noodles with a lime wedge on a dark plate' },
  curry: { src: curry, alt: 'Illustration of green curry with herbs in a glazed bowl' },
  mango: { src: mango, alt: 'Illustration of fanned mango slices and sticky rice on a green leaf' },
};
export type FoodImageName = keyof typeof images;
export function FoodImage({ name, heroLabel }: { name: FoodImageName; heroLabel?: string }) {
  const { src, alt } = images[name];
  const isHero = name === 'hero';
  const sizes = name === 'hero' || name === 'story' ? '(max-width: 760px) 94vw, (max-width: 1450px) 47vw, 675px' : '(max-width: 465px) 94vw, (max-width: 1450px) 31vw, 425px';
  return <figure className="food-figure"><div className="food-picture"><Image src={src} alt={alt} fill sizes={sizes} placeholder="blur" preload={isHero}/></div><figcaption>{heroLabel && <span>{heroLabel}</span>}<span className="image-credit">Placeholder illustration</span></figcaption></figure>;
}
