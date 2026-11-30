import { contentText } from '../../server/page-language'
import { PaginationView, type PaginationProps } from './pagination-view'

export { pagesToShow, type PaginationProps } from './pagination-view'

/**
 * The pages of a list (the admin UI spec, 4.32): "Showing 51 to 100 of
 * 128", Previous, the page numbers, Next and "Rows per page"; on a narrow
 * list, Previous, "Page 2 of 3" and Next. A log's cursor gives Newer and
 * Older, with no total. Rendered on the server, in the page's language.
 */
export function Pagination(props: PaginationProps) {
  const { t, locale } = contentText()
  return <PaginationView {...props} t={t} locale={locale} />
}
