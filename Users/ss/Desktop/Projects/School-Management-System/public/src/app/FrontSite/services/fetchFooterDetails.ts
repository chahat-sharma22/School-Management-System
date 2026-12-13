// lib/api/footer.ts
import { trytonApiCall } from '@/lib/utils';

export type Page = {
  id: number;
  title: string;
  url: string;
  tenant: number;
};

export type FooterApiData = {
  pages: Page[];
};

const SCHOOL_TENANT_ID = localStorage.getItem('tenantIDs');

export const fetchFooterData = async (): Promise<FooterApiData> => {
  const payload = {
    jsonrpc: '2.0',
    method: 'model.school.pages.search_read',
    params: [
      [], // domain
      0,
      null,
      null,
      ['id', 'title', 'url', 'tenant'],
      {},
    ],
  };

  const result = await trytonApiCall(payload);

  
  const pages: Page[] = result
  .filter((p: any) => String(p.tenant) === String(SCHOOL_TENANT_ID))
  .map((p: any) => ({
    id: p.id,
    title: p.title,
    url: p.url || '#',
    tenant: p.tenant,
  }));


  // Sort alphabetically by title
  pages.sort((a, b) => a.title.localeCompare(b.title));

  return { pages };
};