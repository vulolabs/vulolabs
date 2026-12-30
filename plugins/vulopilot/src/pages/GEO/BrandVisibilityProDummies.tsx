import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import {
	AnalyticsComponent,
	BadgeComponent,
	CardComponent,
	ListComponent,
	DummyDataComponent,
} from '@zyra/components';
import { ButtonInput } from '@zyra/inputs';
import { TableCard } from '@zyra/table';
import {
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	ResponsiveContainer,
	XAxis,
	YAxis,
} from 'recharts';
import { BlurredProContent } from '../../components/UpgradeToProOverlay';
import './SeoVisibility.scss';

interface DummyCardProps {
	onClick: () => void;
}


const BlurredDummyContent = ({
	title,
	titleIcon,
	desc,
	action,
	contentClassName,
	onClick,
	children,
}: {
	title: string;
	titleIcon: string;
	desc: string;
	/** `CardComponent`'s own header `action` slot. */
	action?: ReactNode;
	/** This dummy's own content class. */
	contentClassName: string;
	onClick: () => void;
	children: ReactNode;
}) => (
	<CardComponent title={title} titleIcon={titleIcon} desc={desc} action={action}>
		<BlurredProContent contentClassName={contentClassName} onClick={onClick}>
			{children}
		</BlurredProContent>
		<DummyDataComponent variant="banner" note={__('This is dummy data for visualization purposes only.', 'vulopilot')} />
	</CardComponent>
);

const DUMMY_AUTHORITY_HISTORY = [
	{ day: __('Day 1', 'vulopilot'), brand: 92, trust: 96, authority: 88, entity: 85 },
	{ day: __('Day 2', 'vulopilot'), brand: 90, trust: 96, authority: 86, entity: 85 },
	{ day: __('Day 3', 'vulopilot'), brand: 89, trust: 95, authority: 85, entity: 84 },
	{ day: __('Day 4', 'vulopilot'), brand: 89, trust: 95, authority: 85, entity: 84 },
	{ day: __('Day 5', 'vulopilot'), brand: 89, trust: 95, authority: 85, entity: 84 },
	{ day: __('Day 6', 'vulopilot'), brand: 89, trust: 95, authority: 85, entity: 84 },
	{ day: __('Day 7', 'vulopilot'), brand: 89, trust: 95, authority: 85, entity: 84 },
];

export const AuthorityTrendsDummy = ({ onClick }: DummyCardProps) => (
	<BlurredDummyContent
		title={__('Authority Trends', 'vulopilot')}
		titleIcon="identity-verification"
		desc={__(
			'Brand, Trust, Authority, and Entity scores over time, one point per day the snapshot schedule ran.',
			'vulopilot'
		)}
		contentClassName="brand-authority-trends-dummy"
		onClick={onClick}
	>
		<ResponsiveContainer width="100%" height={240}>
			<LineChart data={DUMMY_AUTHORITY_HISTORY}>
				<CartesianGrid strokeDasharray="3 3" />
				<XAxis dataKey="day" />
				<YAxis domain={[0, 100]} />
				<Legend />
				<Line
					type="monotone"
					dataKey="authority"
					name={__('Authority', 'vulopilot')}
					stroke="var(--color-warning)"
					dot={false}
				/>
				<Line
					type="monotone"
					dataKey="brand"
					name={__('Brand', 'vulopilot')}
					stroke="var(--color-primary)"
					dot={false}
				/>
				<Line
					type="monotone"
					dataKey="entity"
					name={__('Entity', 'vulopilot')}
					stroke="var(--color-error)"
					dot={false}
				/>
				<Line
					type="monotone"
					dataKey="trust"
					name={__('Trust', 'vulopilot')}
					stroke="var(--color-secondary)"
					dot={false}
				/>
			</LineChart>
		</ResponsiveContainer>
	</BlurredDummyContent>
);

/** Placeholder titles like "(Example post N)" so the list is never mistaken for real findings. */
const DUMMY_KNOWLEDGE_PANEL_FINDINGS: { title: string }[] = [
	{ title: __('No author schema found: (Example post 1)', 'vulopilot') },
	{ title: __('No author schema found: (Example post 2)', 'vulopilot') },
	{ title: __('No author schema found: (Example post 3)', 'vulopilot') },
	{ title: __('No author schema found: (Example post 4)', 'vulopilot') },
];

export const KnowledgePanelDummy = ({ onClick }: DummyCardProps) => (
	<BlurredDummyContent
		title={__('Knowledge Panel Optimization', 'vulopilot')}
		titleIcon="identity-verification"
		desc={__(
			'Adds Organization schema (homepage) and author Person schema (posts/pages) wherever missing - the structured data Google Knowledge Panels and AI answer engines read. Deterministic, no AI cost.',
			'vulopilot'
		)}
		action={
			<ButtonInput
				buttons={[
					{
						text: __('Optimize Knowledge Panel', 'vulopilot'),
						rightIcon: 'pagination-right-arrow',
						color: 'text-primary',
						onClick,
					},
				]}
			/>
		}
		contentClassName="brand-knowledge-panel-dummy"
		onClick={onClick}
	>
		<AnalyticsComponent
			variant="small-card"
			cols={3}
			data={[
				{
					icon: 'person',
					colorClass: 'yellow',
					number: 4,
					text: __(
						'pages missing an author schema',
						'vulopilot'
					),
				},
			]}
		/>
		<ul className="brand-knowledge-panel-dummy-list">
			{DUMMY_KNOWLEDGE_PANEL_FINDINGS.map((finding) => (
				<li
					key={finding.title}
					className="brand-knowledge-panel-dummy-item"
					aria-hidden="true"
				>
					<span className="brand-knowledge-panel-dummy-icon">
						<i className="adminfont-error" />
					</span>
					<div className="brand-knowledge-panel-dummy-title">
						{finding.title}
					</div>
					<BadgeComponent
						text={__('Author Schema', 'vulopilot')}
						color="primary"
						variant="dot"
					/>
				</li>
			))}
		</ul>
	</BlurredDummyContent>
);

const DUMMY_MENTIONS: { title: string; source: string }[] = [
	{ title: __('(Example mention 1)', 'vulopilot'), source: 'r/example' },
	{ title: __('(Example mention 2)', 'vulopilot'), source: 'r/example' },
	{ title: __('(Example mention 3)', 'vulopilot'), source: 'r/example' },
	{ title: __('(Example mention 4)', 'vulopilot'), source: 'r/example' },
];

export const OffSiteMentionsDummy = ({ onClick }: DummyCardProps) => (
	<BlurredDummyContent
		title={__('Off-site mentions', 'vulopilot')}
		titleIcon="web-page-website"
		desc={__(
			'Real mentions of your site, found via Google News, Bing News, and Reddit - 3 free, keyless sources. This covers what those 3 indexes surface, not the full web (blogs, other forums, other social platforms, review sites), so treat counts as a real but partial signal, not a comprehensive total the way a paid tool like Ahrefs Brand Radar would be.',
			'vulopilot'
		)}
		contentClassName="brand-offsite-mentions-dummy"
		onClick={onClick}
	>
		<div className="brand-offsite-mentions-dummy-summary">
			<div className="brand-offsite-mentions-dummy-stat">
				<span className="brand-offsite-mentions-dummy-value">
					12
				</span>
				<span className="desc">{__('mentions', 'vulopilot')}</span>
			</div>
			<div className="brand-offsite-mentions-dummy-stat">
				<span className="brand-offsite-mentions-dummy-value">
					5
				</span>
				<span className="desc">
					{__('citing domains', 'vulopilot')}
				</span>
			</div>
		</div>

		<div className="brand-offsite-mentions-dummy-list" aria-hidden="true">
			<ListComponent
				className="mini-card report"
				items={DUMMY_MENTIONS.map((mention) => ({
					id: mention.title,
					title: mention.title,
					desc: `${mention.source} · ${__('today', 'vulopilot')}`,
				}))}
			/>
		</div>
	</BlurredDummyContent>
);

const COMPETITOR_SIGNAL_COLUMNS: string[] = [
	__('Organization schema', 'vulopilot'),
	__('Author schema', 'vulopilot'),
	__('FAQ schema', 'vulopilot'),
	__('Meta description', 'vulopilot'),
	__('Open Graph tags', 'vulopilot'),
];

const DUMMY_COMPETITOR_ROWS: { label: string; score: string; signals: boolean[] }[] = [
	{
		label: __('Your Site', 'vulopilot'),
		score: '-',
		signals: [true, false, false, true, true],
	},
	{
		label: __('(Example competitor 1)', 'vulopilot'),
		score: '82/100',
		signals: [true, true, false, true, true],
	},
	{
		label: __('(Example competitor 2)', 'vulopilot'),
		score: '74/100',
		signals: [true, false, true, true, false],
	},
];

export const CompetitorComparisonDummy = ({ onClick }: DummyCardProps) => (
	<BlurredDummyContent
		title={__('Competitor Comparison', 'vulopilot')}
		titleIcon="tools"
		desc={__(
			'Compares your own site against competitor pages across 11 real signals - Organization/Author/FAQ/Breadcrumb/Review schema, meta description, Open Graph, Twitter Card, an About/Contact link, a Privacy Policy link, and real visible contact info. Real page fetches, no AI involved.',
			'vulopilot'
		)}
		action={
			<ButtonInput
				buttons={[
					{
						text: __('Add competitors', 'vulopilot'),
						onClick,
						icon: 'plus',
						color: 'border-primary',
					},
					{
						text: __('Analyze competitors', 'vulopilot'),
						onClick,
					},
				]}
			/>
		}
		contentClassName="brand-competitor-comparison-dummy"
		onClick={onClick}
	>
		<div
			className="brand-competitor-comparison-dummy-table-wrapper"
			aria-hidden="true"
		>
			<TableCard
				variant="transparent"
				hideHeader={false}
				showMenu={false}
				headers={{
					label: { label: __('URL', 'vulopilot') },
					score: { label: __('Score', 'vulopilot') },
					...Object.fromEntries(
						COMPETITOR_SIGNAL_COLUMNS.map((label, index) => [
							`signal_${index}`,
							{ label },
						])
					),
				}}
				rows={DUMMY_COMPETITOR_ROWS.map((row) => ({
					id: row.label,
					label: row.label,
					score: row.score,
					...Object.fromEntries(
						row.signals.map((hasSignal, index) => [
							`signal_${index}`,
							hasSignal ? '✓' : '-',
						])
					),
				}))}
			/>
		</div>
	</BlurredDummyContent>
);
