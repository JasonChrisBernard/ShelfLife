import { EmptyState, GlassCard, SectionHeader, cx } from "../ui";

/**
 * A titled chart surface with an empty state and a "Data table" disclosure that lists the exact values drawn,
 * for screen readers and for anyone who wants the numbers.
 */
function ChartCard({ id, icon, title, subtitle, action, empty, emptyTitle = "Nothing to show", emptyText, table, className, children }) {
  return (
    <GlassCard as="section" className={cx("an-card", className)} aria-labelledby={`${id}-title`}>
      <SectionHeader titleId={`${id}-title`} level={3} icon={icon} title={title} subtitle={subtitle} action={!empty && action} />
      {empty ? (
        <EmptyState icon={icon} title={emptyTitle} description={emptyText} headingLevel={4} className="an-empty" />
      ) : (
        <>
          {children}
          {table && (
            <details className="an-table">
              <summary>Data table</summary>
              <div className="an-table__scroll">
                <table>
                  <caption className="an-sr-only">{title}</caption>
                  <thead>
                    <tr>
                      {table.columns.map((column) => (
                        <th key={column} scope="col">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, index) => (
                      <tr key={index}>
                        <th scope="row">{row[0]}</th>
                        {row.slice(1).map((value, column) => (
                          <td key={column}>{value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </>
      )}
    </GlassCard>
  );
}

export default ChartCard;
