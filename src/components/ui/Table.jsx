const Table = ({ columns, data, onRowClick, renderActions, emptyMessage = 'No data found' }) => {
    return (
        <div className="table-container">
            <table className="data-table">
                <thead>
                    <tr>
                        {columns.map((col, i) => (
                            <th key={i} style={col.width ? { width: col.width } : {}}>{col.header}</th>
                        ))}
                        {renderActions && <th style={{ width: '120px' }}>Actions</th>}
                    </tr>
                </thead>
                <tbody>
                    {data.length === 0 ? (
                        <tr>
                            <td colSpan={columns.length + (renderActions ? 1 : 0)} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--silver-400)' }}>
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : (
                        data.map((row, rowIndex) => (
                            <tr
                                key={row._id || row.id || rowIndex}
                                onClick={() => onRowClick?.(row)}
                                style={onRowClick ? { cursor: 'pointer' } : {}}
                            >
                                {columns.map((col, colIndex) => (
                                    <td key={colIndex} className={col.mono ? 'mono' : ''}>
                                        {col.render ? col.render(row) : row[col.accessor]}
                                    </td>
                                ))}
                                {renderActions && (
                                    <td>
                                        <div className="flex gap-xs">
                                            {renderActions(row)}
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
};

export default Table;
