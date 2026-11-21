const PAGE_PARAM = 'page';
const FIRST_PAGE = 1;

export function readPageParam(searchParams) {
  const page = Number.parseInt(searchParams.get(PAGE_PARAM) ?? '', 10);
  return Number.isInteger(page) && page >= FIRST_PAGE ? page : FIRST_PAGE;
}

export function withPage(searchParams, page) {
  const next = new URLSearchParams(searchParams);
  if (page <= FIRST_PAGE) next.delete(PAGE_PARAM);
  else next.set(PAGE_PARAM, String(page));
  return next;
}
