import { AboutTemplate } from '@/components/templates/AboutTemplate';
import { VersionTemplate } from '@/components/templates/VersionTemplate';
import { about } from '@/content/about';
import { buildVersion } from '@/content/version';

const AboutPage = () => (
  <>
    <AboutTemplate {...about} />
    <VersionTemplate version={buildVersion} />
  </>
);

export default AboutPage;
