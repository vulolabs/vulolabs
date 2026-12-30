/* global vulopilotAppLocalizer */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent, SkeletonComponent } from '@zyra/components';
import { useApiList } from '../../services/useApiList';
import { formatWpDate } from '../../services/formatWpDate';
import type { HistoryRow } from '../../services/historyTypes';

const LOOK: Record<HistoryRow['category'], { icon: string; label: string }> = {
	scan: { icon: 'scan', label: __('Scan', 'vulopilot') },
	change: { icon: 'edit', label: __('Change', 'vulopilot') },
	conversation: { icon: 'ai', label: __('AI', 'vulopilot') },
};

/** "What changed": the newest rows of `GET /history`, the same feed Reports → History shows, one line each. */
const ActivityFeed: React.FC = () => {
	const { data, isLoading } = useApiList<HistoryRow>('history', { per_page: 5 });
	const historyUrl = (id?: HistoryRow['id']) =>
		`${vulopilotAppLocalizer.admin_url}#&tab=reports&subtab=history${id === undefined ? '' : `&vulopilot_history_id=${id}`}`;

	return (
		<CardComponent
			title={__('What changed', 'vulopilot')}
			desc={__('Scans, fixes and AI actions, newest first.', 'vulopilot')}
			link={{ label: __('History', 'vulopilot'), href: historyUrl() }}
		>
			{isLoading && <SkeletonComponent variant="rectangular" height={3} />}
			{!isLoading && 0 === data.length && (
				<p className="vp-rail-note">{__('Nothing yet. Scans, fixes and AI actions show up here as they happen.', 'vulopilot')}</p>
			)}

			{data.length > 0 && (
				<ol className="vp-feed">
					{data.map((row) => {
						const look = LOOK[row.category] ?? LOOK.scan;
						const flagged = 'critical' === row.severity || 'high' === row.severity;

						return (
							<li key={row.id} className={flagged ? 'is-flagged' : ''}>
								<span className="vp-feed-dot" aria-hidden="true">
									<i className={`adminfont-${look.icon}`} />
								</span>
								<a href={historyUrl(row.id)}>
									<strong>{row.message}</strong>
									<span>
										{look.label} · {formatWpDate(row.created_at)}
									</span>
								</a>
							</li>
						);
					})}
				</ol>
			)}
		</CardComponent>
	);
};

export default ActivityFeed;
