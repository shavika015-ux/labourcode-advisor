import { useGetPublishedCmsMenu, type CmsMenuItem } from '@workspace/api-client-react';
import { allServices, codes, serviceHref, STATES, toolGroups } from '@/data/site';
import { toolHref } from '@/data/tool-pages';

export type MenuPlacement = 'header' | 'footer' | 'mobile';
type Node = [label: string, path: string | null, children?: Node[]];

export const childrenOf = (items: CmsMenuItem[], parentId: string | null) =>
  items.filter((item) => item.parentId === parentId).sort((a, b) => a.position - b.position);

function flatten(prefix: string, nodes: Node[], parentId: string | null = null): CmsMenuItem[] {
  return nodes.flatMap(([label, path, children], position) => {
    const id = `${parentId ?? prefix}-${position}`;
    return [
      { id, parentId, label, path, position, kind: children ? 'dropdown' as const : 'link' as const, opensNewTab: false },
      ...flatten(prefix, children ?? [], id),
    ];
  });
}

export const guideLinks: [string, string][] = [
  ['Overview of the four Codes', '/new-labour-codes#four-codes'],
  ['Key changes for employers', '/new-labour-codes#key-changes'],
  ['Salary restructuring (50% rule)', '/new-labour-codes#salary-guide'],
  ['Labour Code FAQs', '/new-labour-codes#faqs'],
  ['Implementation service', '/services/labour-code-implementation'],
];
export const aboutLinks: [string, string, string][] = [
  ['About us', 'Our story and practice', '/about'],
  ['Leadership & team', 'The people behind your account', '/about#team'],
  ['Why Labour Code Advisor', 'How we are different', '/about#why'],
  ['Clients & testimonials', 'Who we work with', '/#clients'],
  ['Partner network', 'CA, CS and law firms', '/about#partners'],
  ['Careers', 'Join the team', '/careers'],
];
export const moreLinks: [string, string, string, string][] = [
  ['EO', 'Employer of Record', 'Hire in India without setting up an entity', '/employer-of-record'],
  ['FS', 'Foreign subsidiaries', 'HR and labour law support for overseas companies in India', '/foreign-subsidiaries'],
];

const toolNodes: Node[] = toolGroups.map((group) => [
  group.name,
  `/resources#${group.id}`,
  group.tools.map(([name]) => [name, toolHref(name)]),
]);
const moreNodes: Node[] = moreLinks.map(([, label, , path]) => [label, path]);
const aboutNodes: Node[] = aboutLinks.map(([label, , path]) => [label, path]);

/** Shown while the published menu loads, or if it cannot be loaded. */
const fallback: Record<MenuPlacement, CmsMenuItem[]> = {
  header: flatten('header', [
    ['Services', '/services', allServices.map((s): Node => [s.name, serviceHref(s), STATES.map((state): Node => [state, `${serviceHref(s)}?state=${state}`])])],
    ['New Labour Codes', '/new-labour-codes', [...codes.map((c): Node => [c.short, `/new-labour-codes#${c.id}`]), ...guideLinks]],
    ['Resources', '/resources', toolNodes],
    ['Insights', '/insights'],
    ['About', '/about', aboutNodes],
    ['More', null, moreNodes],
    ['Contact', '/contact'],
  ]),
  footer: flatten('footer', [
    ['Services', null, [
      ['Labour Code implementation', '/services/labour-code-implementation'],
      ['Compliance management', '/services/compliance-management'],
      ['Payroll outsourcing', '/services/payroll-outsourcing'],
      ['Employer of Record', '/employer-of-record'],
      ['Audit & due diligence', '/services/labour-law-audit'],
      ['PoSH compliance', '/services/posh-compliance'],
      ['All services →', '/services'],
    ]],
    ['Company', null, [
      ['About & team', '/about'],
      ['Partner network', '/about#partners'],
      ['Insights', '/insights'],
      ['Resources', '/resources'],
      ['Contact', '/contact'],
      ['Client login', '/sign-in?role=client'],
      ['Staff login', '/sign-in?role=staff'],
    ]],
  ]),
  mobile: flatten('mobile', [
    ['Services', '/services', [
      ['Labour Code implementation', '/services/labour-code-implementation'],
      ['Compliance management', '/services/compliance-management'],
      ['Payroll outsourcing', '/services/payroll-outsourcing'],
      ['Employer of Record', '/employer-of-record'],
      ['All 21 services →', '/services'],
    ]],
    ['New Labour Codes', '/new-labour-codes', guideLinks],
    ['Resources', '/resources', [...toolGroups.map((g): Node => [g.name, `/resources#${g.id}`]), ['All free HR tools →', '/resources']]],
    ['Insights', '/insights'],
    ['About', '/about', aboutNodes],
    ['More', null, moreNodes],
    ['Contact', '/contact'],
  ]),
};

export function useSiteMenu(placement: MenuPlacement): CmsMenuItem[] {
  const published = useGetPublishedCmsMenu(placement);
  const items = published.data?.items;
  return items?.length ? items : fallback[placement];
}
