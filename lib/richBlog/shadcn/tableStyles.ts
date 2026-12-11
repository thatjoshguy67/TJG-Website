// shadcn/ui (MIT). Shared by React tables and preserved article HTML.
export const TABLE_STYLES = {
  container: 'rb:relative rb:w-full rb:overflow-x-auto',
  table: 'rb:w-full rb:caption-bottom rb:text-sm',
  header: 'rb:[&_tr]:border-b',
  body: 'rb:[&_tr:last-child]:border-0',
  footer: 'rb:border-t rb:bg-muted/50 rb:font-medium rb:[&>tr]:last:border-b-0',
  row: 'rb:border-b rb:transition-colors rb:hover:bg-muted/50 rb:has-aria-expanded:bg-muted/50 rb:data-[state=selected]:bg-muted',
  head: 'rb:h-10 rb:px-2 rb:text-left rb:align-middle rb:font-medium rb:whitespace-nowrap rb:text-foreground rb:[&:has([role=checkbox])]:pr-0 rb:[&>[role=checkbox]]:translate-y-[2px]',
  cell: 'rb:p-2 rb:align-middle rb:whitespace-nowrap rb:[&:has([role=checkbox])]:pr-0 rb:[&>[role=checkbox]]:translate-y-[2px]',
  caption: 'rb:mt-4 rb:text-sm rb:text-muted-foreground',
};
