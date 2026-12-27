import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { Link } from 'wouter';
import type { CmsMenuItem } from '@workspace/api-client-react';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { item: CmsMenuItem };

/** A link for a CMS menu item: in-app routes, external https links, or plain text when it has no page. */
export const MenuLink = forwardRef<HTMLAnchorElement, Props>(function MenuLink({ item, children, ...props }, ref) {
  const path = item.path ?? '';
  const external = /^https:\/\//i.test(path);
  const internal = path.startsWith('/') && !path.startsWith('//');
  if (!external && !internal) return <a ref={ref} tabIndex={0} {...props}>{children ?? item.label}</a>;
  if (external || item.opensNewTab) {
    return <a ref={ref} {...props} href={path} target={item.opensNewTab ? '_blank' : undefined} rel="noreferrer" data-testid={`link-menu-item-${item.id}`}>{children ?? item.label}</a>;
  }
  return <Link ref={ref} {...props} href={path} data-testid={`link-menu-item-${item.id}`}>{children ?? item.label}</Link>;
});
