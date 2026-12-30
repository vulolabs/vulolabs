/* global multivendorxAppLocalizer */
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { __, _n, sprintf } from '@wordpress/i18n';
import { getApiLink } from '@zyra/core';
import {
	ActivityListComponent,
	AttentionListComponent,
	AvatarComponent,
	BadgeComponent,
	BarTrendChartComponent,
	CardComponent,
	ColumnComponent,
	ContainerComponent,
	EmptyStateComponent,
	SetupProgressComponent,
	SetupStepsComponent,
	StatComponent,
	TrendStatComponent,
} from '@zyra/components';
import { ToggleInput } from '@zyra/inputs';
import './insights.scss';
import { DOCS_URL } from '../../services/links';
import { getModuleData } from '../../services/templateService';

interface PeriodCount {
	current: number;
	previous: number;
}

/** GET multivendorx/v1/admin-dashboard (classes/RestAPI/Controllers/AdminDashboard.php). */
interface DashboardData {
	period_days: number;
	/** The periods the range switch offers, e.g. [7, 30, 90]. */
	period_choices?: number[];
	/** The store's currency code. */
	currency?: string;
	is_data_populated?: boolean;
	/** Ids of the modules that are on. */
	modules: string[];
	/** All-time counts, for the setup steps. */
	totals: { stores: number; active_stores: number; orders: number };
	sales: {
		/** Order totals. */
		sales: PeriodCount;
		/** Sales less what the stores are paid. */
		earnings: PeriodCount;
		orders: PeriodCount;
	};
	new_stores: PeriodCount;
	daily: Array<{
		date: string;
		sales: number;
		orders: number;
		/** Added in 5.0.23; an older response leaves the earnings and new-store lines flat. */
		earnings?: number;
		new_stores?: number;
	}>;
	top_stores: Array<{
		id: number;
		name: string;
		sales: number;
		orders: number;
	}>;
	/** What is waiting for the admin, by kind; `refunds` only while the Marketplace Refund module is on. */
	queue: {
		stores: number;
		products: number;
		coupons: number;
		withdrawals: number;
		deactivations: number;
		refunds?: number;
	};
	newest_stores: Array<{
		id: number;
		name: string;
		status: string;
		date: string;
	}>;
}

type Severity = 'critical' | 'warning' | 'info';

interface Insight {
	id: string;
	severity: Severity;
	title: string;
	detail: string;
	cta: string;
	link: string;
}

const TAB = {
	modules: '#&tab=settings&subtab=modules',
	commissions: '#&tab=settings&subtab=commissions',
	onboarding: '#&tab=settings&subtab=onboarding',
	stores: '#&tab=stores',
	reports: '#&tab=reports',
	queue: (subtab: string) => `#&tab=approval-queue&subtab=${subtab}`,
	store: (id: number) => `#&tab=stores&edit/${id}/&subtab=store-overview`,
};

const SEVERITY_LABEL: Record<Severity, string> = {
	critical: __('Critical', 'dc-woocommerce-multi-vendor'),
	warning: __('Warning', 'dc-woocommerce-multi-vendor'),
	info: __('Info', 'dc-woocommerce-multi-vendor'),
};

const SEVERITY_ORDER: Record<Severity, number> = {
	critical: 0,
	warning: 1,
	info: 2,
};

const STORE_STATUS_LABEL: Record<string, string> = {
	active: __('Active', 'dc-woocommerce-multi-vendor'),
	pending: __('Pending', 'dc-woocommerce-multi-vendor'),
	rejected: __('Rejected', 'dc-woocommerce-multi-vendor'),
	permanently_rejected: __('Rejected', 'dc-woocommerce-multi-vendor'),
	under_review: __('In review', 'dc-woocommerce-multi-vendor'),
	suspended: __('Suspended', 'dc-woocommerce-multi-vendor'),
	deactivated: __('Deactivated', 'dc-woocommerce-multi-vendor'),
};

/** Each store status's badge colour. */
const STORE_STATUS_COLOR: Record<string, string> = {
	active: 'green',
	pending: 'yellow',
	under_review: 'yellow',
	rejected: 'red',
	permanently_rejected: 'red',
	suspended: 'red',
	deactivated: 'gray',
};

const numberFormat = new Intl.NumberFormat();

/** How many "needs your attention" items show before "Show all". */
const INSIGHTS_SHOWN = 3;

/** How many modules "What is switched on" lists before "+N more". */
const MODULES_SHOWN = 6;

/** "$1,240" in the store's currency (whole amounts in tiles, cents where they matter). */
const formatMoney = (
	amount: number,
	currency = 'USD',
	cents = false
): string => {
	try {
		return new Intl.NumberFormat(undefined, {
			style: 'currency',
			currency,
			minimumFractionDigits: cents ? 2 : 0,
			maximumFractionDigits: cents ? 2 : 0,
		}).format(amount);
	} catch {
		return numberFormat.format(Math.round(amount));
	}
};

/** "+25%" / "−10%" against the previous period; null when there is nothing to compare with. */
const percentChange = ({ current, previous }: PeriodCount): number | null =>
	previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

const relativeTime = new Intl.RelativeTimeFormat(undefined, {
	numeric: 'auto',
});

/** "3 hours ago", "yesterday", "2 weeks ago". */
const formatAgo = (isoDateTime: string): string => {
	const seconds = (new Date(isoDateTime).getTime() - Date.now()) / 1000;
	const steps: Array<[Intl.RelativeTimeFormatUnit, number]> = [
		['year', 31536000],
		['month', 2592000],
		['week', 604800],
		['day', 86400],
		['hour', 3600],
		['minute', 60],
	];

	for (const [unit, size] of steps) {
		if (Math.abs(seconds) >= size) {
			return relativeTime.format(Math.round(seconds / size), unit);
		}
	}

	return __('just now', 'dc-woocommerce-multi-vendor');
};

/** One "N things are waiting" item, when there are any. */
const queueInsight = (
	count: number,
	insight: Omit<Insight, 'title'> & { title: (count: string) => string }
): Insight[] =>
	count > 0
		? [{ ...insight, title: insight.title(numberFormat.format(count)) }]
		: [];

/** Turns the dashboard numbers into what needs doing, most urgent first. */
const buildInsights = (data: DashboardData): Insight[] => {
	const { queue, sales, period_days: periodDays } = data;
	const insights: Insight[] = [
		...queueInsight(queue.withdrawals, {
			id: 'withdrawals',
			severity: 'critical',
			title: (count) =>
				sprintf(
					/* translators: %s: number of stores. */
					_n(
						'%s store is waiting for a payout',
						'%s stores are waiting for a payout',
						queue.withdrawals,
						'dc-woocommerce-multi-vendor'
					),
					count
				),
			detail: __(
				'They asked to withdraw their earnings. Approve or reject each request so they know where they stand.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Review withdrawals', 'dc-woocommerce-multi-vendor'),
			link: TAB.queue('withdrawal'),
		}),
		...queueInsight(queue.refunds ?? 0, {
			id: 'refunds',
			severity: 'critical',
			title: (count) =>
				sprintf(
					/* translators: %s: number of refund requests. */
					_n(
						'%s refund request needs a decision',
						'%s refund requests need a decision',
						queue.refunds ?? 0,
						'dc-woocommerce-multi-vendor'
					),
					count
				),
			detail: __(
				'A customer asked for their money back. Answer quickly to keep their trust in your marketplace.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Review refunds', 'dc-woocommerce-multi-vendor'),
			link: TAB.queue('refund-requests'),
		}),
		...queueInsight(queue.stores, {
			id: 'stores',
			severity: 'warning',
			title: (count) =>
				sprintf(
					/* translators: %s: number of stores. */
					_n(
						'%s store is waiting for approval',
						'%s stores are waiting for approval',
						queue.stores,
						'dc-woocommerce-multi-vendor'
					),
					count
				),
			detail: __(
				'They signed up to sell on your marketplace and can’t list products until you approve them.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Review stores', 'dc-woocommerce-multi-vendor'),
			link: TAB.queue('stores'),
		}),
		...queueInsight(queue.products, {
			id: 'products',
			severity: 'warning',
			title: (count) =>
				sprintf(
					/* translators: %s: number of products. */
					_n(
						'%s product is waiting for review',
						'%s products are waiting for review',
						queue.products,
						'dc-woocommerce-multi-vendor'
					),
					count
				),
			detail: __(
				'Stores submitted them for sale. Customers can’t buy them until you publish them.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Review products', 'dc-woocommerce-multi-vendor'),
			link: TAB.queue('products'),
		}),
		...queueInsight(queue.coupons, {
			id: 'coupons',
			severity: 'info',
			title: (count) =>
				sprintf(
					/* translators: %s: number of coupons. */
					_n(
						'%s store coupon is waiting for review',
						'%s store coupons are waiting for review',
						queue.coupons,
						'dc-woocommerce-multi-vendor'
					),
					count
				),
			detail: __(
				'Stores created them for their customers.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Review coupons', 'dc-woocommerce-multi-vendor'),
			link: TAB.queue('coupons'),
		}),
		...queueInsight(queue.deactivations, {
			id: 'deactivations',
			severity: 'info',
			title: (count) =>
				sprintf(
					/* translators: %s: number of stores. */
					_n(
						'%s store asked to close',
						'%s stores asked to close',
						queue.deactivations,
						'dc-woocommerce-multi-vendor'
					),
					count
				),
			detail: __(
				'Read their reasons: some can be kept with a quick conversation.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Review requests', 'dc-woocommerce-multi-vendor'),
			link: TAB.queue('deactivate-requests'),
		}),
	];

	const salesChange = percentChange(sales.sales);

	if (
		null !== salesChange &&
		salesChange <= -25 &&
		sales.orders.previous >= 5
	) {
		insights.push({
			id: 'sales-down',
			severity: 'warning',
			title: sprintf(
				/* translators: 1: percentage drop, 2: number of days. */
				__(
					'Sales are down %1$s%% on the previous %2$s days',
					'dc-woocommerce-multi-vendor'
				),
				Math.abs(salesChange),
				periodDays
			),
			detail: __(
				'See which stores sold less in Reports, and whether their products are still published.',
				'dc-woocommerce-multi-vendor'
			),
			cta: __('Open reports', 'dc-woocommerce-multi-vendor'),
			link: TAB.reports,
		});
	}

	return insights.sort(
		(a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
	);
};

/**
 * From a fresh install to the first sale: a store signs up, it is approved, it sells. If a step comes undone (every
 * store deleted), it is the step to do again.
 */
const buildSetupSteps = (data: DashboardData) => [
	{
		id: 'first-store',
		done: data.totals.stores > 0,
		title: __('Get your first store', 'dc-woocommerce-multi-vendor'),
		doneTitle: __('First store signed up', 'dc-woocommerce-multi-vendor'),
		detail: __(
			'Sellers sign up from the store registration page, or you add a store yourself. Decide what they fill in under Onboarding.',
			'dc-woocommerce-multi-vendor'
		),
		cta: __('Set up onboarding', 'dc-woocommerce-multi-vendor'),
		link: TAB.onboarding,
	},
	{
		id: 'active-store',
		done: data.totals.active_stores > 0,
		title: __('Approve a store', 'dc-woocommerce-multi-vendor'),
		doneTitle: __('A store is selling', 'dc-woocommerce-multi-vendor'),
		detail: __(
			'A store can list products once it is active. Approve new stores by hand, or let them in automatically.',
			'dc-woocommerce-multi-vendor'
		),
		cta: __('Review stores', 'dc-woocommerce-multi-vendor'),
		link: TAB.stores,
	},
	{
		id: 'first-sale',
		done: data.totals.orders > 0,
		title: __(
			'Make your first marketplace sale',
			'dc-woocommerce-multi-vendor'
		),
		doneTitle: __('First sale made', 'dc-woocommerce-multi-vendor'),
		detail: __(
			'Set what the marketplace keeps from each sale. When a customer buys from a store, the order and its commission show up here.',
			'dc-woocommerce-multi-vendor'
		),
		cta: __('Set commissions', 'dc-woocommerce-multi-vendor'),
		link: TAB.commissions,
	},
];

/**
 * A tile's change badge, "+25%" against the previous period: green when it went up, red when it went down, grey when
 * there is nothing to compare with.
 */
const changeBadge = (
	period: PeriodCount
): { text: string; color: string } | undefined => {
	const change = percentChange(period);

	if (null === change) {
		return period.current > 0
			? { text: __('New', 'dc-woocommerce-multi-vendor'), color: 'gray' }
			: undefined;
	}

	if (0 === change) {
		return { text: '0%', color: 'gray' };
	}

	return {
		text: `${change > 0 ? '+' : '−'}${Math.abs(change)}%`,
		color: change > 0 ? 'green' : 'red',
	};
};

/** One daily series (sales or orders): thin bars, a hover tooltip, and the same figures as a table for screen readers. */
const DailyTrend = ({
	daily,
	valueOf,
	formatValue,
	formatAxis,
	caption,
	emptyText,
}: {
	daily: DashboardData['daily'];
	valueOf: (day: DashboardData['daily'][number]) => number;
	/** The tooltip's and table's figure ("$1,240", "3 orders"). */
	formatValue: (value: number) => string;
	/** The axis labels' figure. */
	formatAxis: (value: number) => string;
	/** The screen-reader table's caption and its figure column. */
	caption: { title: string; column: string };
	emptyText: string;
}) => (
	<BarTrendChartComponent
		data={daily.map((day) => ({ date: day.date, value: valueOf(day) }))}
		formatValue={formatValue}
		formatAxis={formatAxis}
		caption={caption}
		emptyText={emptyText}
		labels={{
			today: __('Today', 'dc-woocommerce-multi-vendor'),
			date: __('Date', 'dc-woocommerce-multi-vendor'),
		}}
	/>
);

/** Where the marketplace is, for the welcome block above the tabs: still setting up, or running. */
export interface MarketplaceStage {
	setupComplete: boolean;
	doneSteps: number;
	totalSteps: number;
	/** The first step not yet done, while setting up. */
	nextStepTitle?: string;
}

interface InsightsProps {
	/** The reporting period in days, from the switch beside the dashboard's tabs. */
	days: number;
	/** Told the marketplace's stage each time the figures load. */
	onStage?: (stage: MarketplaceStage) => void;
	/** The most-used modules as quick switches. */
	modules: React.ReactNode;
	/** The "Do more with MultiVendorX Pro" card; null with Pro active. */
	pro: React.ReactNode;
	/** Help & resources: learning, troubleshooting and the ways to reach the team. */
	help: React.ReactNode;
	/** More from the MultiVendorX team. */
	team: React.ReactNode;
}

/** The cards under the setup row or the figures: Help & resources, then Pro. */
const SupportRows = ({ pro, help }: Pick<InsightsProps, 'pro' | 'help'>) => (
	<>
		{help}
		{pro}
	</>
);

/**
 * The whole Overview tab. Until the first sale it is a setup page: the setup card beside the team's plugins, then
 * Learn beside Help & Support, then Pro. After it, the period's figures lead: tiles, what needs attention, the daily
 * trend and the top stores, with a side column of the team's plugins, the setup card (if a step comes undone), what
 * is switched on and the newest stores; Learn, Help & Support and Pro follow. One request, to
 * multivendorx/v1/admin-dashboard.
 */
const Insights: React.FC<InsightsProps> = ({
	days,
	onStage,
	modules,
	pro,
	help,
	team,
}) => {
	const [data, setData] = useState<DashboardData | null>(null);
	const [failed, setFailed] = useState(false);
	// The reporting period, from the range switch. Changing it keeps the figures on screen (dimmed) until the new
	// ones arrive, so the layout doesn't jump.
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [chartMetric, setChartMetric] = useState<'sales' | 'orders'>('sales');

	// The welcome block above the tabs words its line and picks its main button from this.
	useEffect(() => {
		if (!data || !onStage) {
			return;
		}
		const stageSteps = buildSetupSteps(data);
		const done = stageSteps.filter((step) => step.done).length;
		onStage({
			setupComplete: done === stageSteps.length,
			doneSteps: done,
			totalSteps: stageSteps.length,
			nextStepTitle: stageSteps.find((step) => !step.done)?.title,
		});
	}, [data, onStage]);

	// Links to Help & Support (`&view=help-support`) scroll to the card once it is drawn.
	useEffect(() => {
		if (
			data &&
			'help-support' ===
				new URLSearchParams(window.location.hash.substring(1)).get(
					'view'
				)
		) {
			document
				.getElementById('multivendorx-help-support')
				?.scrollIntoView({ block: 'start' });
		}
	}, [data]);

	useEffect(() => {
		let cancelled = false;

		setIsRefreshing(true);
		axios
			.get(getApiLink(multivendorxAppLocalizer, 'admin-dashboard'), {
				headers: { 'X-WP-Nonce': multivendorxAppLocalizer.nonce },
				params: { days },
			})
			.then((response) => !cancelled && setData(response.data))
			.catch(() => !cancelled && setFailed(true))
			.finally(() => !cancelled && setIsRefreshing(false));

		return () => {
			cancelled = true;
		};
	}, [days]);

	if (failed) {
		return (
			<div className="mvx-insights">
				<div className="mvx-insights-failed" role="alert">
					<i className="adminfont-error" aria-hidden="true" />
					{__(
						'The dashboard figures could not be loaded. Reload the page, or check Settings → Status & Tools.',
						'dc-woocommerce-multi-vendor'
					)}
				</div>
				{team}
				{modules}
				<SupportRows pro={pro} help={help} />
			</div>
		);
	}

	if (!data) {
		return (
			<div
				className="mvx-insights"
				aria-busy="true"
				aria-label={__(
					'Loading dashboard',
					'dc-woocommerce-multi-vendor'
				)}
			>
				<ContainerComponent className="mvx-insights-grid">
					<ColumnComponent grid={6} className="mvx-col-60">
						<CardComponent isLoading />
					</ColumnComponent>
					<ColumnComponent grid={6} className="mvx-col-40">
						{team}
					</ColumnComponent>
				</ContainerComponent>
			</div>
		);
	}

	const { sales } = data;
	const periodDays = data.period_days;
	const steps = buildSetupSteps(data);
	const doneSteps = steps.filter((step) => step.done).length;
	const setupComplete = doneSteps === steps.length;
	const insights = buildInsights(data);
	// The figures start with the first sale. Before it every tile and chart would be zero, and the setup card already
	// says what to do next, so it is the whole dashboard (with anything already waiting in the queue).
	const hasData = data.totals.orders > 0;
	const isPro = !!multivendorxAppLocalizer.is_data_populated;
	const currency = data.currency ?? 'USD';
	const money = (amount: number) => formatMoney(amount, currency);
	const topMax = Math.max(1, ...data.top_stores.map((store) => store.sales));
	const daysBefore = (value: string) =>
		sprintf(
			/* translators: 1: a number or amount, 2: number of days. */
			__('%1$s the %2$s days before', 'dc-woocommerce-multi-vendor'),
			value,
			periodDays
		);
	// Every tile gets its daily line, a flat one when the period had none, so the four tiles keep one shape.
	const sparklineOf = (key: 'sales' | 'orders' | 'earnings' | 'new_stores') =>
		data.daily.map((day) => ({ value: day[key] ?? 0 }));
	const moduleNames: Record<string, string> = Object.fromEntries(
		(getModuleData()?.modules ?? [])
			.filter(
				(module: { id?: string; name?: string; type?: string }) =>
					'separator' !== module.type
			)
			.map((module: { id: string; name: string }) => [
				module.id,
				module.name,
			])
	);
	const activeModules = data.modules.filter((id) => moduleNames[id]);

	// Something waiting gets a card with the most urgent items first. Nothing waiting (once set up) is one quiet line,
	// not a card that only says so.
	const attentionCard =
		insights.length > 0 ? (
			<CardComponent
				title={__(
					'Needs your attention',
					'dc-woocommerce-multi-vendor'
				)}
				desc={sprintf(
					/* translators: %s: number of items. */
					_n(
						'%s thing to look at',
						'%s things to look at',
						insights.length,
						'dc-woocommerce-multi-vendor'
					),
					numberFormat.format(insights.length)
				)}
			>
				<>
					<AttentionListComponent
						severityLabels={SEVERITY_LABEL}
						items={insights}
						limit={INSIGHTS_SHOWN}
						toggleLabels={{
							showFewer: __(
								'Show fewer',
								'dc-woocommerce-multi-vendor'
							),
							showAll: (count) =>
								sprintf(
									/* translators: %s: number of items. */
									__(
										'Show all %s',
										'dc-woocommerce-multi-vendor'
									),
									count
								),
						}}
					/>
				</>
			</CardComponent>
		) : (
			setupComplete && (
				<EmptyStateComponent
					inline
					boxed
					icon="check"
					tone="success"
					title={__('All clear.', 'dc-woocommerce-multi-vendor')}
				>
					{__(
						'No store, product or payout is waiting for you.',
						'dc-woocommerce-multi-vendor'
					)}
				</EmptyStateComponent>
			)
		);

	const setupCard = setupComplete ? null : (
		<CardComponent
			title={__(
				'Get your marketplace selling',
				'dc-woocommerce-multi-vendor'
			)}
			desc={sprintf(
				/* translators: 1: steps done, 2: total steps. */
				__(
					'%1$s of %2$s steps done. Each one unlocks the next.',
					'dc-woocommerce-multi-vendor'
				),
				doneSteps,
				steps.length
			)}
			action={
				<SetupProgressComponent
					value={doneSteps}
					max={steps.length}
					label={__('Setup progress', 'dc-woocommerce-multi-vendor')}
				/>
			}
		>
			<SetupStepsComponent
				doneLabel={__('(done)', 'dc-woocommerce-multi-vendor')}
				steps={steps.map((step) => ({
					...step,
					actions: (
						<>
							<a
								className="admin-btn btn-primary"
								href={step.link}
							>
								{step.cta}
							</a>
							<a
								className="mvx-insights-more"
								href={DOCS_URL}
								target="_blank"
								rel="noopener noreferrer"
							>
								{__(
									'Read the guide',
									'dc-woocommerce-multi-vendor'
								)}
								<i
									className="adminfont-external"
									aria-hidden="true"
								/>
								<span className="screen-reader-text">
									{__(
										'(opens in a new tab)',
										'dc-woocommerce-multi-vendor'
									)}
								</span>
							</a>
						</>
					),
				}))}
			/>
		</CardComponent>
	);

	if (!hasData) {
		return (
			<div className="mvx-insights">
				<ContainerComponent className="mvx-insights-grid">
					<ColumnComponent grid={6} className="mvx-col-60">
						{setupCard}
						{insights.length > 0 && attentionCard}
						{modules}
					</ColumnComponent>
					<ColumnComponent grid={6} className="mvx-col-40">
						{team}
					</ColumnComponent>
				</ContainerComponent>
				<SupportRows pro={pro} help={help} />
			</div>
		);
	}

	return (
		<div className="mvx-insights">
			<div className={isRefreshing ? 'mvx-insights-refreshing' : ''}>
				<TrendStatComponent
					cols={4}
					items={[
						{
							icon: 'sales',
							label: __('Sales', 'dc-woocommerce-multi-vendor'),
							value: money(sales.sales.current),
							caption: daysBefore(money(sales.sales.previous)),
							badge: changeBadge(sales.sales),
							chartData: sparklineOf('sales'),
							chartDataKey: 'value',
						},
						{
							icon: 'commission',
							label: __(
								'Marketplace earnings',
								'dc-woocommerce-multi-vendor'
							),
							value: money(sales.earnings.current),
							caption: daysBefore(money(sales.earnings.previous)),
							badge: changeBadge(sales.earnings),
							chartData: sparklineOf('earnings'),
							chartDataKey: 'value',
						},
						{
							icon: 'order',
							label: __('Orders', 'dc-woocommerce-multi-vendor'),
							value: numberFormat.format(sales.orders.current),
							caption: daysBefore(
								numberFormat.format(sales.orders.previous)
							),
							badge: changeBadge(sales.orders),
							chartData: sparklineOf('orders'),
							chartDataKey: 'value',
						},
						{
							icon: 'storefront',
							label: __(
								'New stores',
								'dc-woocommerce-multi-vendor'
							),
							value: numberFormat.format(data.new_stores.current),
							caption: daysBefore(
								numberFormat.format(data.new_stores.previous)
							),
							badge: changeBadge(data.new_stores),
							chartData: sparklineOf('new_stores'),
							chartDataKey: 'value',
						},
					]}
				/>
			</div>

			<ContainerComponent className="mvx-insights-grid">
				<ColumnComponent grid={8}>
					{attentionCard}

					<CardComponent
						title={
							'orders' === chartMetric
								? __(
										'Orders per day',
										'dc-woocommerce-multi-vendor'
									)
								: __(
										'Sales per day',
										'dc-woocommerce-multi-vendor'
									)
						}
						desc={sprintf(
							/* translators: 1: total sales or number of orders, 2: number of days. */
							__(
								'%1$s in the last %2$s days',
								'dc-woocommerce-multi-vendor'
							),
							'orders' === chartMetric
								? numberFormat.format(sales.orders.current)
								: money(sales.sales.current),
							periodDays
						)}
						action={
							<ToggleInput
								variant="outline"
								ariaLabel={__(
									'Chart',
									'dc-woocommerce-multi-vendor'
								)}
								value={chartMetric}
								onChange={(next) =>
									setChartMetric(next as typeof chartMetric)
								}
								options={[
									{
										value: 'sales',
										label: __(
											'Sales',
											'dc-woocommerce-multi-vendor'
										),
									},
									{
										value: 'orders',
										label: __(
											'Orders',
											'dc-woocommerce-multi-vendor'
										),
									},
								]}
							/>
						}
					>
						<div
							className={
								isRefreshing ? 'mvx-insights-refreshing' : ''
							}
						>
							{'orders' === chartMetric ? (
								<DailyTrend
									daily={data.daily}
									valueOf={(day) => day.orders}
									formatValue={(value) =>
										sprintf(
											/* translators: %s: number of orders. */
											_n(
												'%s order',
												'%s orders',
												value,
												'dc-woocommerce-multi-vendor'
											),
											numberFormat.format(value)
										)
									}
									formatAxis={(value) =>
										numberFormat.format(value)
									}
									caption={{
										title: __(
											'Orders per day',
											'dc-woocommerce-multi-vendor'
										),
										column: __(
											'Orders',
											'dc-woocommerce-multi-vendor'
										),
									}}
									emptyText={__(
										'No orders in this period yet. Each order a store receives shows up here.',
										'dc-woocommerce-multi-vendor'
									)}
								/>
							) : (
								<DailyTrend
									daily={data.daily}
									valueOf={(day) => day.sales}
									formatValue={(value) =>
										formatMoney(value, currency, true)
									}
									formatAxis={money}
									caption={{
										title: __(
											'Sales per day',
											'dc-woocommerce-multi-vendor'
										),
										column: __(
											'Sales',
											'dc-woocommerce-multi-vendor'
										),
									}}
									emptyText={__(
										'No sales in this period yet. Each order a store receives shows up here.',
										'dc-woocommerce-multi-vendor'
									)}
								/>
							)}
						</div>
					</CardComponent>

					<CardComponent
						title={__('Top stores', 'dc-woocommerce-multi-vendor')}
						desc={sprintf(
							/* translators: %s: number of days. */
							__(
								'By sales, last %s days',
								'dc-woocommerce-multi-vendor'
							),
							periodDays
						)}
					>
						{data.top_stores.length > 0 ? (
							<table className="mvx-insights-table">
								<thead>
									<tr>
										<th scope="col">
											{__(
												'Store',
												'dc-woocommerce-multi-vendor'
											)}
										</th>
										<th scope="col">
											{__(
												'Sales',
												'dc-woocommerce-multi-vendor'
											)}
										</th>
										<th scope="col" className="is-number">
											{__(
												'Orders',
												'dc-woocommerce-multi-vendor'
											)}
										</th>
										<th scope="col">
											<span className="screen-reader-text">
												{__(
													'View',
													'dc-woocommerce-multi-vendor'
												)}
											</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{data.top_stores.map((store) => (
										<tr key={store.id}>
											<td className="mvx-insights-table-title">
												{store.name ||
													__(
														'Deleted store',
														'dc-woocommerce-multi-vendor'
													)}
											</td>
											<td>
												<StatComponent
													variant="meter"
													value={store.sales}
													max={topMax}
													label={money(store.sales)}
												/>
											</td>
											<td className="is-number">
												{numberFormat.format(
													store.orders
												)}
											</td>
											<td className="mvx-insights-table-action">
												{store.name && (
													<a
														href={TAB.store(
															store.id
														)}
													>
														{__(
															'View store',
															'dc-woocommerce-multi-vendor'
														)}
													</a>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						) : (
							<EmptyStateComponent inline>
								{__(
									'Stores that sell in this period are ranked here.',
									'dc-woocommerce-multi-vendor'
								)}
							</EmptyStateComponent>
						)}
					</CardComponent>

					{modules}
				</ColumnComponent>

				<ColumnComponent grid={4}>
					{setupCard}
					<CardComponent
						title={__(
							'Newest stores',
							'dc-woocommerce-multi-vendor'
						)}
						desc={__(
							'Most recent first',
							'dc-woocommerce-multi-vendor'
						)}
					>
						{data.newest_stores.length > 0 ? (
							<ActivityListComponent
								variant="rows"
								items={data.newest_stores.map((store) => ({
									id: String(store.id),
									media: (
										<AvatarComponent
											name={store.name || '?'}
										/>
									),
									title: (
										<a href={TAB.store(store.id)}>
											{store.name}
										</a>
									),
									badge: (
										<BadgeComponent
											variant="dot"
											color={
												STORE_STATUS_COLOR[store.status]
											}
											text={
												STORE_STATUS_LABEL[
													store.status
												] ?? store.status
											}
										/>
									),
									timestamp: (
										<time dateTime={store.date}>
											{formatAgo(store.date)}
										</time>
									),
								}))}
							/>
						) : (
							<EmptyStateComponent inline>
								{__(
									'No stores yet.',
									'dc-woocommerce-multi-vendor'
								)}
							</EmptyStateComponent>
						)}
					</CardComponent>
					<CardComponent
						title={__(
							'What is switched on',
							'dc-woocommerce-multi-vendor'
						)}
						desc={sprintf(
							/* translators: 1: "MultiVendorX Pro" or "MultiVendorX Free", 2: number of modules. */
							_n(
								'%1$s · %2$s module on',
								'%1$s · %2$s modules on',
								activeModules.length,
								'dc-woocommerce-multi-vendor'
							),
							isPro ? 'MultiVendorX Pro' : 'MultiVendorX Free',
							numberFormat.format(activeModules.length)
						)}
						link={{
							label: __('Modules', 'dc-woocommerce-multi-vendor'),
							href: TAB.modules,
						}}
					>
						{activeModules.length > 0 ? (
							<dl className="mvx-insights-pulse">
								{activeModules
									.slice(0, MODULES_SHOWN)
									.map((id) => (
										<div key={id}>
											<dt>{moduleNames[id]}</dt>
											<dd>
												<BadgeComponent
													variant="dot"
													color="green"
												>
													{__(
														'On',
														'dc-woocommerce-multi-vendor'
													)}
												</BadgeComponent>
											</dd>
										</div>
									))}
								{activeModules.length > MODULES_SHOWN && (
									<div>
										<dt>
											{sprintf(
												/* translators: %s: number of modules. */
												__(
													'+%s more',
													'dc-woocommerce-multi-vendor'
												),
												activeModules.length -
													MODULES_SHOWN
											)}
										</dt>
										<dd />
									</div>
								)}
							</dl>
						) : (
							<EmptyStateComponent inline>
								{__(
									'No modules are on yet.',
									'dc-woocommerce-multi-vendor'
								)}
							</EmptyStateComponent>
						)}
					</CardComponent>

					{team}
				</ColumnComponent>
			</ContainerComponent>

			<SupportRows pro={pro} help={help} />
		</div>
	);
};

export default Insights;
