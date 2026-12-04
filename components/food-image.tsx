import Image from 'next/image';
import hero from '@/public/images/placeholders/hero.webp';
import story from '@/public/images/placeholders/story.webp';

const images = {
  hero: { src: hero, alt: 'Illustration of lime, red chilies and basil on a dark prep surface' },
  story: { src: story, alt: 'Illustrated prep board with herbs, lime and a mortar' },
};
type FoodImageName = keyof typeof images;
export function FoodImage({ name, heroLabel }: { name: FoodImageName; heroLabel?: string }) {
  const { src, alt } = images[name];
  const isHero = name === 'hero';
  const sizes = '(max-width: 760px) 94vw, (max-width: 1450px) 47vw, 675px';
  return <figure className="food-figure"><div className="food-picture"><Image src={src} alt={alt} fill sizes={sizes} placeholder="blur" preload={isHero}/></div><figcaption>{heroLabel && <span>{heroLabel}</span>}<span className="image-credit">Placeholder illustration</span></figcaption></figure>;
}
