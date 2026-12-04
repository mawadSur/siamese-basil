import type { Metadata } from 'next';
import Image from 'next/image';
import { PageHead, SectionLabel, TextLink } from '@/components/site';

const officialAbout = 'https://sb.thepos.online/about-us';
const reportedHistory = 'https://285south.substack.com/p/we-wouldnt-be-who-we-are-without-22-02-24';

export const metadata: Metadata = { title: 'Our Story', description: 'Chatchai and Jirawan founded Siamese Basil in the fall of 1996. Meet the family-owned Thai restaurant in Norcross, Georgia.' };

export default function Story() {
  return <>
    <PageHead label="Our story / Since 1996" title="A family kitchen." detail="Siamese Basil is a family-owned Thai restaurant in Norcross, Georgia."/>
    <section className="story-page container-wide" aria-labelledby="timeline-title">
      <div>
        <SectionLabel>From the beginning</SectionLabel>
        <h2 id="timeline-title">Then &amp; now.</h2>
        {/* PLACEHOLDER COPY — pending owner approval: expanded, attributed history below. */}
        {process.env.NODE_ENV === 'development' && <p className="eyebrow">PLACEHOLDER COPY — pending owner approval</p>}
        <ol className="timeline">
          <li><p className="eyebrow">Fall 1996</p><h3>The beginning</h3><p>The <a className="source-link" href={officialAbout}>restaurant’s About page</a> credits Chatchai and Jirawan with founding Siamese Basil in the fall of 1996.</p></li>
          <li><p className="eyebrow">In the kitchen</p><h3>Cooking for the family restaurant</h3><p>In a <a className="source-link" href={reportedHistory}>2022 story by Sophia Qureshi for 285 South</a>, Jintana Ortiz described their mother as the cook at Siamese Basil. The article also reports that their mother previously cooked at a Thai restaurant in Jacksonville.</p></li>
          <li><p className="eyebrow">2021</p><h3>Reopening after the fire</h3><p><a className="source-link" href={reportedHistory}>285 South reports</a> that a fire broke out at Colony Village Plaza on May 6 and Siamese Basil reopened for takeout in late October that year.</p></li>
          <li><p className="eyebrow">Today</p><h3>Thai food and hospitality</h3><p>The <a className="source-link" href={officialAbout}>restaurant’s About page</a> describes its focus on authentic Thai food and hospitality.</p></li>
        </ol>
        <TextLink href="/visit">Plan your visit</TextLink>
      </div>
      <figure className="food-figure chef-portrait">
        <Image src="/images/placeholders/chef-portrait.svg" width={640} height={800} sizes="(max-width: 440px) calc(100vw - 32px), (max-width: 760px) 408px, 40vw" alt="Illustrated chef’s hat; no person is shown" unoptimized/>
        <figcaption>Chef portrait placeholder · No verified portrait available</figcaption>
      </figure>
    </section>
  </>;
}
