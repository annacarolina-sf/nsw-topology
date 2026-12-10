import React from 'react';
import { Modal } from '@grafana/ui';
import ReactMarkdown from 'react-markdown';
import { COLORS, FONT, statusDot, tooltipDivider, tooltipLabel, tooltipRow } from 'styles/tokens';
import { getThresholdColor } from 'data/parser';
import { formattedValueToString, getValueFormat } from '@grafana/data';
import { HyperlinkData, ThresholdsConfig } from 'types';


export type TrafficHistoryPoint = { time: number; dl: number; ul: number };

interface Props {
    data: any;
    source: string;
    target: string;
    thresholdOptions: ThresholdsConfig[];
    onClose: () => void;
}

const formatAxisValue = (bps: number): string => {
    if (bps >= 1e9) {
        return `${(bps / 1e9).toFixed(1)}G`;
    }
    if (bps >= 1e6) {
        return `${(bps / 1e6).toFixed(0)}M`;
    }
    if (bps >= 1e3) {
        return `${(bps / 1e3).toFixed(0)}K`;
    }
    return `${bps.toFixed(0)}`;
};

const Sparkline: React.FC<{ data: TrafficHistoryPoint[]; height: number; capacity: number }> = ({
    data,
    height,
    capacity,
}) => {
    if (!data || data.length < 2) {
        return (
            <div style={{ color: COLORS.textMuted, fontSize: FONT.sm, textAlign: 'center', padding: 4 }}>
                Sem dados históricos
            </div>
        );
    }

    const capacityBps = capacity * 1e6;
    const maxTraffic = Math.max(...data.map((d) => Math.max(d.dl, d.ul)), 1);
    const yMax = Math.max(capacityBps, maxTraffic) * 1.1;

    const leftMargin = 42;
    const chartWidth = 100;

    const gridLines = [0.25, 0.5, 0.75, 1.0].map((pct) => ({
        bps: capacityBps * pct,
        y: 100 - ((capacityBps * pct) / yMax) * 100,
        label: formatAxisValue(capacityBps * pct),
    }));

    const capacityY = 100 - (capacityBps / yMax) * 100;

    const dlPoints = data
        .map((d, i) => {
            const x = (i / (data.length - 1)) * chartWidth;
            const y = 100 - (d.dl / yMax) * 100;
            return `${x},${y}`;
        })
        .join(' ');
    const ulPoints = data
        .map((d, i) => {
            const x = (i / (data.length - 1)) * chartWidth;
            const y = 100 - (d.ul / yMax) * 100;
            return `${x},${y}`;
        })
        .join(' ');

    return (
        <div style={{ position: 'relative', width: '100%', height, display: 'flex' }}>
            <div
                style={{
                    width: leftMargin,
                    height: '100%',
                    position: 'relative',
                    flexShrink: 0,
                    borderRight: '1px solid rgba(255,255,255,0.2)',
                }}
            >
                {gridLines.map((g, idx) => (
                    <div
                        key={idx}
                        style={{
                            position: 'absolute',
                            right: 3,
                            top: `${g.y}%`,
                            transform: 'translateY(-50%)',
                            fontSize: FONT.xs,
                            color: COLORS.textMuted,
                            lineHeight: 1,
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {g.label}
                    </div>
                ))}
                <div
                    style={{
                        position: 'absolute',
                        right: 3,
                        bottom: 0,
                        fontSize: FONT.xs,
                        color: COLORS.textMuted,
                        lineHeight: 1,
                    }}
                >
                    0
                </div>
            </div>

            <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <svg
                    width="100%"
                    height="100%"
                    viewBox={`0 -2 ${chartWidth} 104`}
                    preserveAspectRatio="none"
                    style={{ display: 'block' }}
                >
                    {gridLines.map((g, idx) => (
                        <line
                            key={idx}
                            x1="0"
                            y1={g.y}
                            x2={chartWidth}
                            y2={g.y}
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="0.5"
                            vectorEffect="non-scaling-stroke"
                        />
                    ))}
                    <line
                        x1="0"
                        y1="100"
                        x2={chartWidth}
                        y2="100"
                        stroke="rgba(255,255,255,0.2)"
                        strokeWidth="0.5"
                        vectorEffect="non-scaling-stroke"
                    />
                    <line
                        x1="0"
                        y1={capacityY}
                        x2={chartWidth}
                        y2={capacityY}
                        stroke={COLORS.trafficCapacity}
                        strokeWidth="1"
                        strokeDasharray="4,3"
                        vectorEffect="non-scaling-stroke"
                        opacity={0.6}
                    />
                    <polyline
                        points={dlPoints}
                        fill="none"
                        stroke={COLORS.trafficDownload}
                        strokeWidth="1.5"
                        vectorEffect="non-scaling-stroke"
                        opacity={0.9}
                    />
                    <polyline
                        points={ulPoints}
                        fill="none"
                        stroke={COLORS.trafficUpload}
                        strokeWidth="1.5"
                        vectorEffect="non-scaling-stroke"
                        opacity={0.9}
                    />
                </svg>
            </div>
        </div>
    );
};

// MODIF: Componente criado para substituir o tooltip com os detalhes presentes no WeathermapEdge
export const EdgeDetailsModal: React.FC<Props> = ({ data, source, target, thresholdOptions, onClose }) => {
    return (
        <Modal title={`${data?.sourceName || source} ↔ ${data?.targetName || target}`} isOpen={true} onDismiss={onClose}>
            {data?.interfaceName && (
                <div style={{ fontSize: FONT.sm + 1, color: COLORS.textMuted, marginBottom: 2 }}>
                    {data.interfaceName}
                </div>
            )}
            <div style={tooltipDivider} />
            <div style={tooltipRow}>
                <span style={tooltipLabel}>{data?.sourceName || source}:</span>
                <span
                    style={{ color: data?.sourceStatus === 'online' ? COLORS.green : COLORS.danger, fontWeight: 600 }}
                >
                    {data?.sourceStatus === 'online' ? '● Online' : '● Offline'}
                </span>
            </div>
            <div style={tooltipRow}>
                <span style={tooltipLabel}>{data?.targetName || target}:</span>
                <span
                    style={{ color: data?.targetStatus === 'online' ? COLORS.green : COLORS.danger, fontWeight: 600 }}
                >
                    {data?.targetStatus === 'online' ? '● Online' : '● Offline'}
                </span>
            </div>
            {/* MODIF: adição de observações customizadas */}
            {data?.observation && (
                <>
                    <div style={tooltipDivider} />
                    <div style={tooltipRow}>
                        <div style={tooltipLabel}>
                            <ReactMarkdown
                                components={{
                                    p: ({ children }) => (
                                        <p style={{ margin: 0 }}>{children}</p>
                                    ),
                                    strong: ({ children }) => (
                                        <strong style={{ fontWeight: 700 }}>
                                            {children}
                                        </strong>
                                    ),
                                }}
                            >
                                {data.observation}
                            </ReactMarkdown>
                        </div>
                    </div>
                </>
            )}

            {/* MODIF: adição da distância */}
            {data?.distance && (
                <>
                    <div style={tooltipDivider} />
                    <div style={tooltipRow}>
                        <span style={tooltipLabel}>Distance:</span>
                        <span style={{ color: COLORS.text, fontWeight: 600 }}>{`${data.distance} km`}</span>
                    </div>
                </>
            )}

            {/* MODIF: adição de hyperlink */}
            {data?.hyperlinks?.length > 0 && (
                <>
                    <div style={tooltipDivider} />
                    <div style={{ ...tooltipLabel, marginBottom: 2 }}>Hyperlinks:</div>
                </>
            )}
            {data?.hyperlinks?.map((hyperlinkData: HyperlinkData, idx: number) => (
                <div style={{ ...tooltipRow, cursor: 'pointer' }} onClick={() => window.open(hyperlinkData.hyperlink, '_blank')}>
                    <span>🔗</span>
                    <span style={{ color: COLORS.textSecondary }}>{hyperlinkData.hyperlinkLabel}</span>
                </div>
            ))}
            {/* {data?.hyperlink != '' && (
                <>
                    <div style={tooltipDivider} />
                    <div style={{ ...tooltipLabel, marginBottom: 2 }}>Hyperlinks:</div>
                    <div style={{ ...tooltipRow, cursor: 'pointer' }} onClick={() => window.open(data.hyperlink, '_blank')}>
                        <span>🔗</span>
                        <span style={{ color: COLORS.textSecondary }}>{data.hyperlinkLabel}</span>
                    </div>
                </>
            )} */}

            {(data?.downloadValue || data?.uploadValue) && (
                <>
                    <div style={tooltipDivider} />
                    <div style={tooltipRow}>
                        <span style={{ color: COLORS.trafficDownload, fontWeight: 600 }}>↓ Download:</span>
                        <span style={{ color: COLORS.trafficDownload, fontWeight: 600 }}>{data?.downloadValue || '—'}</span>
                    </div>
                    <div style={tooltipRow}>
                        <span style={{ color: COLORS.trafficUpload, fontWeight: 600 }}>↑ Upload:</span>
                        <span style={{ color: COLORS.trafficUpload, fontWeight: 600 }}>{data?.uploadValue || '—'}</span>
                    </div>
                </>
            )}

            {data?.customMetrics && data.customMetrics.length > 0 && (
                <>
                    <div style={tooltipDivider} />
                    {data.customMetrics.map(
                        (m: any, idx: any) =>
                            m.computedValue !== null && (
                                <div key={idx} style={tooltipRow}>
                                    <span style={{ ...tooltipLabel, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        {m.icon && <span>{m.icon}</span>}
                                        {m.name}:
                                    </span>
                                    <span
                                        style={{
                                            color: getThresholdColor(m.computedValue, m.thresholdName, thresholdOptions) || COLORS.textWhite, // MODIF: THRESHOLDS
                                            fontWeight: 600,
                                        }}
                                    >
                                        {(() => {
                                            const isNumber = typeof m.computedValue === 'number';
                                            if (!isNumber) return m.computedValue;

                                            if (m.unit && m.unit !== 'none') {
                                                const fmt = getValueFormat(m.unit);
                                                return formattedValueToString(fmt(m.computedValue, m.decimals ?? 1));
                                            }
                                            return m.computedValue.toFixed(m.decimals ?? 1);
                                        })()}
                                    </span>
                                </div>
                            )
                    )}
                </>
            )}

            {data?.trafficHistory && data.trafficHistory.length > 1 && (
                <>
                    <div style={tooltipDivider} />
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: FONT.sm,
                            color: COLORS.textMuted,
                            marginBottom: 2,
                        }}
                    >
                        <div style={statusDot(data.isRed ? COLORS.danger : COLORS.green)} />
                        Tráfego
                    </div>
                    <div
                        style={{
                            background: 'rgba(255,255,255,0.03)',
                            borderRadius: 4,
                            padding: '4px 0',
                            marginTop: 2,
                            width: '100%',
                            overflow: 'hidden',
                        }}
                    >
                        {/* MODIF: alterando a altura do gráfico (valor original = 80) */}
                        <Sparkline data={data.trafficHistory} height={200} capacity={data.capacity || 1000} />
                    </div>
                    <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: FONT.sm }}>
                        <span style={{ color: COLORS.trafficDownload }}>— Download</span>
                        <span style={{ color: COLORS.trafficUpload }}>— Upload</span>
                        <span style={{ color: COLORS.trafficCapacity, opacity: 0.6 }}>┈ Capacity</span>
                    </div>
                </>
            )}
        </Modal>
    )
}