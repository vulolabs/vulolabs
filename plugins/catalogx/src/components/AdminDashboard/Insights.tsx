/* global catalogxAppLocalizer */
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

/** GET catalogx/v1/dashboard (classes/RestAPI/Controllers/Dashboard.php). */
interface DashboardData {
	period_days: number;
	/** The periods the range switch offers, e.g. [7, 30, 90]. */
	period_choices?: number[];
	/** The store's currency code, for quote values. */
	currency?: string;
	is_pro?: boolean;
	features: {
		/** Ids of the modules that are on (catalog, enquiry, quote, wholesale, rules…). */
		modules: string[];
		/** Whether the request-a-quote page exists and is published. */
		quote_page: boolean;
	};
	enquiries: {
		total: number;
		new: PeriodCount;
		/** Enquiries no one has replied to in the inbox (CatalogX Pro only; null without it). */
		unanswered: number | null;
	};
	quotes: {
		/** Whether the Quote module is on; every other quote figure is 0 when it is off. */
		enabled: boolean;
		total: number;
		by_status: Record<string, number>;
		new: PeriodCount;
		/** Order totals of the quote requests made in each period. */
		value: PeriodCount;
		/** This period's quote requests that have been accepted. */
		accepted: number;
	};
	daily: Array<{ date: string; enquiries: number; quotes: number }>;
	top_products: Array<{
		product_id: number;
		name: string;
		enquiries: number;
		quotes: number;
		edit_url: string;
	}>;
	recent: Array<{
		type: 'enquiry' | 'quote';
		customer: string;
		item: string;
		status: string;
		date: string;
	}>;
	links: { quotes: string };
	/** Added by CatalogX Pro (`catalogx_dashboard_data`) while its Wholesale module is on. */
	wholesale?: { pending: number };
}

interface PeriodCount {
	current: number;
	previous: number;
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
	engagement: '#&tab=settings&subtab=customer-engagement',
	pages: '#&tab=settings&subtab=pages-shortcodes',
	enquiries: '#&tab=enquiry-messages',
	quoteRequests: '#&tab=quote-requests',
	wholesale: '#&tab=wholesale-users',
};

const SEVERITY_LABEL: Record<Severity, string> = {
	critical: __('Critical', 'woocommerce-catalog-enquiry'),
	warning: __('Warning', 'woocommerce-catalog-enquiry'),
	info: __('Info', 'woocommerce-catalog-enquiry'),
};

const SEVERITY_ORDER: Record<Severity, number> = {
	critical: 0,
	warning: 1,
	info: 2,
};

const STATUS_LABEL: Record<string, string> = {
	enquiry: __('Enquiry', 'woocommerce-catalog-enquiry'),
	'quote-new': __('New quote', 'woocommerce-catalog-enquiry'),
	'quote-pending': __('Quote sent', 'woocommerce-catalog-enquiry'),
	'quote-accepted': __('Accepted', 'woocommerce-catalog-enquiry'),
	'quote-rejected': __('Rejected', 'woocommerce-catalog-enquiry'),
	'quote-expired': __('Expired', 'woocommerce-catalog-enquiry'),
};

/** Each status's badge colour. */
const STATUS_COLOR: Record<string, string> = {
	enquiry: 'purple',
	'quote-new': 'yellow',
	'quote-pending': 'blue',
	'quote-accepted': 'green',
	'quote-rejected': 'red',
	'quote-expired': 'gray',
};

const numberFormat = new Intl.NumberFormat();

/** How many "needs your attention" items show before "Show all". */
const INSIGHTS_SHOWN = 3;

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

	return __('just now', 'woocommerce-catalog-enquiry');
};

/** Where a quote request is handled: CatalogX Pro's Quotation Requests screen, or WooCommerce's orders screen. */
const quotesLink = (data: DashboardData): string =>
	catalogxAppLocalizer.is_data_populated
		? TAB.quoteRequests
		: data.links.quotes;

/**
 * Turns the dashboard numbers into what needs doing, most urgent first. Switching a module on and the first request
 * aren't listed: the setup checklist covers them.
 */
const buildInsights = (data: DashboardData): Insight[] => {
	const { enquiries, quotes, features, period_days: periodDays } = data;
	const insights: Insight[] = [];
	const waiting = quotes.by_status['quote-new'] ?? 0;
	const sent = quotes.by_status['quote-pending'] ?? 0;
	const pendingWholesale = data.wholesale?.pending ?? 0;

	if (quotes.enabled && !features.quote_page) {
		insights.push({
			id: 'quote-page',
			severity: 'critical',
			title: __(
				'The request-a-quote page is missing',
				'woocommerce-catalog-enquiry'
			),
			detail: __(
				'Customers who add products to a quote have nowhere to send it. Choose or create the page under Pages & Shortcodes.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('Choose the page', 'woocommerce-catalog-enquiry'),
			link: TAB.pages,
		});
	}

	if (waiting > 0) {
		insights.push({
			id: 'quotes-waiting',
			severity: 'critical',
			title: sprintf(
				/* translators: %s: number of quote requests. */
				_n(
					'%s quote request is waiting for your price',
					'%s quote requests are waiting for your price',
					waiting,
					'woocommerce-catalog-enquiry'
				),
				numberFormat.format(waiting)
			),
			detail: __(
				'The customer asked for a price and hasn’t heard back. Send a quote while they are still deciding.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('Review quotes', 'woocommerce-catalog-enquiry'),
			link: quotesLink(data),
		});
	}

	if (null !== enquiries.unanswered && enquiries.unanswered > 0) {
		insights.push({
			id: 'enquiries-unanswered',
			severity: 'warning',
			title: sprintf(
				/* translators: %s: number of enquiries. */
				_n(
					'%s enquiry has no reply yet',
					'%s enquiries have no reply yet',
					enquiries.unanswered,
					'woocommerce-catalog-enquiry'
				),
				numberFormat.format(enquiries.unanswered)
			),
			detail: __(
				'No one has answered them in the enquiry inbox. A quick reply is often what turns a question into an order.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('Open the inbox', 'woocommerce-catalog-enquiry'),
			link: TAB.enquiries,
		});
	}

	if (pendingWholesale > 0) {
		insights.push({
			id: 'wholesale-pending',
			severity: 'warning',
			title: sprintf(
				/* translators: %s: number of applications. */
				_n(
					'%s wholesale application is waiting for approval',
					'%s wholesale applications are waiting for approval',
					pendingWholesale,
					'woocommerce-catalog-enquiry'
				),
				numberFormat.format(pendingWholesale)
			),
			detail: __(
				'Until you approve them, these buyers see retail prices.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('Review applications', 'woocommerce-catalog-enquiry'),
			link: TAB.wholesale,
		});
	}

	const enquiryChange = percentChange(enquiries.new);

	if (
		null !== enquiryChange &&
		enquiryChange <= -25 &&
		enquiries.new.previous >= 5
	) {
		insights.push({
			id: 'enquiries-down',
			severity: 'warning',
			title: sprintf(
				/* translators: 1: percentage drop, 2: number of days. */
				__(
					'New enquiries are down %1$s%% on the previous %2$s days',
					'woocommerce-catalog-enquiry'
				),
				Math.abs(enquiryChange),
				periodDays
			),
			detail: sprintf(
				/* translators: 1: enquiries this period, 2: enquiries in the previous period. */
				__(
					'%1$s this period against %2$s before it. Check that the enquiry button still shows where customers expect it.',
					'woocommerce-catalog-enquiry'
				),
				numberFormat.format(enquiries.new.current),
				numberFormat.format(enquiries.new.previous)
			),
			cta: __('Review button settings', 'woocommerce-catalog-enquiry'),
			link: TAB.engagement,
		});
	}

	if (sent > 0) {
		insights.push({
			id: 'quotes-sent',
			severity: 'info',
			title: sprintf(
				/* translators: %s: number of quotes. */
				_n(
					'%s quote is waiting on the customer',
					'%s quotes are waiting on the customer',
					sent,
					'woocommerce-catalog-enquiry'
				),
				numberFormat.format(sent)
			),
			detail: __(
				'You sent a price and they haven’t accepted or declined it. A short follow-up can close the sale.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('See quotes', 'woocommerce-catalog-enquiry'),
			link: quotesLink(data),
		});
	}

	return insights.sort(
		(a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
	);
};

/**
 * The steps from a fresh install to the first request: switch on enquiries or quotes, give quotes a page (only while
 * quotes are on), and receive the first request. If a step comes undone later (a module switched off, the page
 * deleted), it is the step to do again.
 */
const buildSetupSteps = (data: DashboardData) => {
	const modules = data.features.modules;
	const requests = data.enquiries.total + data.quotes.total;

	return [
		{
			id: 'modules',
			done: modules.includes('enquiry') || modules.includes('quote'),
			title: __(
				'Switch on enquiries or quotes',
				'woocommerce-catalog-enquiry'
			),
			doneTitle: __(
				'Enquiries or quotes switched on',
				'woocommerce-catalog-enquiry'
			),
			detail: __(
				'Turn on the Enquiry module, the Quotation module, or both. Their buttons show on your product pages once they are on.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('Open modules', 'woocommerce-catalog-enquiry'),
			link: TAB.modules,
		},
		...(data.quotes.enabled
			? [
					{
						id: 'quote-page',
						done: data.features.quote_page,
						title: __(
							'Set the request-a-quote page',
							'woocommerce-catalog-enquiry'
						),
						doneTitle: __(
							'Request-a-quote page ready',
							'woocommerce-catalog-enquiry'
						),
						detail: __(
							'Customers review and send their quote on this page. Pick an existing page or let CatalogX create one.',
							'woocommerce-catalog-enquiry'
						),
						cta: __(
							'Choose the page',
							'woocommerce-catalog-enquiry'
						),
						link: TAB.pages,
					},
				]
			: []),
		{
			id: 'first-request',
			done: requests > 0,
			title: __('Get your first request', 'woocommerce-catalog-enquiry'),
			doneTitle: __(
				'First request received',
				'woocommerce-catalog-enquiry'
			),
			detail: __(
				'Decide who sees the buttons and where. When a customer sends an enquiry or asks for a quote, it shows here.',
				'woocommerce-catalog-enquiry'
			),
			cta: __('Review button settings', 'woocommerce-catalog-enquiry'),
			link: TAB.engagement,
		},
	];
};

/**
 * A tile's change badge, "+25%" against the previous period: green when it moved the good way, red when not, grey when
 * there is nothing to compare with. `higherIsBetter` picks which way is good.
 */
const changeBadge = (
	period: PeriodCount,
	higherIsBetter: boolean
): { text: string; color: string } | undefined => {
	const change = percentChange(period);

	if (null === change) {
		return period.current > 0
			? { text: __('New', 'woocommerce-catalog-enquiry'), color: 'gray' }
			: undefined;
	}

	if (0 === change) {
		return { text: '0%', color: 'gray' };
	}

	return {
		text: `${change > 0 ? '+' : '−'}${Math.abs(change)}%`,
		color: change > 0 === higherIsBetter ? 'green' : 'red',
	};
};

/**
 * One daily series (new enquiries or quote requests): thin bars, a hover tooltip, and the same figures as a table for
 * screen readers.
 */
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
	/** The tooltip's and table's figure ("3 enquiries"). */
	formatValue: (value: number) => string;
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
			today: __('Today', 'woocommerce-catalog-enquiry'),
			date: __('Date', 'woocommerce-catalog-enquiry'),
		}}
	/>
);

interface InsightsProps {
	/** The "Do more with CatalogX Pro" card; null with Pro active. */
	pro: React.ReactNode;
	/** Learn CatalogX: docs, the setup wizard, the community. */
	learn: React.ReactNode;
	/** Help & Support: troubleshooting and the ways to reach the team. */
	help: React.ReactNode;
	/** More from the CatalogX team. */
	team: React.ReactNode;
}

/**
 * The cards under the setup row or the figures: Learn CatalogX beside Help & Support, then Pro. (The team's plugins
 * sit at the top right instead: beside the setup card, or at the head of the figures' side column.)
 */
const SupportRows = ({ pro, learn, help }: Omit<InsightsProps, 'team'>) => (
	<>
		<ContainerComponent className="cx-insights-grid is-equal">
			<ColumnComponent grid={4}>{learn}</ColumnComponent>
			<ColumnComponent grid={8}>{help}</ColumnComponent>
		</ContainerComponent>
		{pro}
	</>
);

/**
 * The whole Overview tab. Until the first enquiry or quote request it is a setup page: the setup card beside the
 * team's plugins, then Learn CatalogX beside Help & Support, then Pro. After it, the period's figures lead: tiles, what
 * needs attention, the daily trend and the most requested products, with a side column of the team's plugins, the
 * setup card (if a step comes undone), what is switched on and the latest requests; Learn, Help & Support and Pro
 * follow. One request, to catalogx/v1/dashboard.
 */
const Insights: React.FC<InsightsProps> = ({ pro, learn, help, team }) => {
	const [data, setData] = useState<DashboardData | null>(null);
	const [failed, setFailed] = useState(false);
	// The reporting period, from the range switch. Changing it keeps the figures on screen (dimmed) until the new
	// ones arrive, so the layout doesn't jump.
	const [days, setDays] = useState(30);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [chartMetric, setChartMetric] = useState<'enquiries' | 'quotes'>(
		'enquiries'
	);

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
				.getElementById('catalogx-help-support')
				?.scrollIntoView({ block: 'start' });
		}
	}, [data]);

	useEffect(() => {
		let cancelled = false;

		setIsRefreshing(true);
		axios
			.get(getApiLink(catalogxAppLocalizer, 'dashboard'), {
				headers: { 'X-WP-Nonce': catalogxAppLocalizer.nonce },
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
			<div className="cx-insights">
				<div className="cx-insights-failed" role="alert">
					<i className="adminfont-error" aria-hidden="true" />
					{__(
						'The dashboard figures could not be loaded. Reload the page, or check Settings → System.',
						'woocommerce-catalog-enquiry'
					)}
				</div>
				{team}
				<SupportRows pro={pro} learn={learn} help={help} />
			</div>
		);
	}

	if (!data) {
		return (
			<div
				className="cx-insights"
				aria-busy="true"
				aria-label={__(
					'Loading dashboard',
					'woocommerce-catalog-enquiry'
				)}
			>
				<ContainerComponent className="cx-insights-grid">
					<ColumnComponent grid={6} className="cx-col-60">
						<CardComponent isLoading />
					</ColumnComponent>
					<ColumnComponent grid={6} className="cx-col-40">
						{team}
					</ColumnComponent>
				</ContainerComponent>
			</div>
		);
	}

	const { enquiries, quotes, features } = data;
	const periodDays = data.period_days;
	const steps = buildSetupSteps(data);
	const doneSteps = steps.filter((step) => step.done).length;
	const setupComplete = doneSteps === steps.length;
	const insights = buildInsights(data);
	// The figures start with the first request. Before it, every tile and chart would be zero, and the setup card
	// already says what to do next, so it is the whole dashboard.
	const hasData = enquiries.total + quotes.total > 0;
	const isPro = !!catalogxAppLocalizer.is_data_populated;
	const topMax = Math.max(
		1,
		...data.top_products.map(
			(product) => product.enquiries + product.quotes
		)
	);
	const daysBefore = (value: string) =>
		sprintf(
			/* translators: 1: a number or amount, 2: number of days. */
			__('%1$s the %2$s days before', 'woocommerce-catalog-enquiry'),
			value,
			periodDays
		);
	const sparklineOf = (key: 'enquiries' | 'quotes') =>
		data.daily.some((day) => day[key] > 0)
			? data.daily.map((day) => ({ value: day[key] }))
			: undefined;
	const currency = data.currency ?? 'USD';
	const money = (amount: number) => formatMoney(amount, currency);
	const quotesOff = __(
		'Quotation module is off',
		'woocommerce-catalog-enquiry'
	);
	const acceptedShare =
		quotes.new.current > 0
			? Math.round((quotes.accepted / quotes.new.current) * 100)
			: null;
	const periodChoices = data.period_choices ?? [7, 30, 90];
	const metric = quotes.enabled ? chartMetric : 'enquiries';
	const isOn = (module: string) => features.modules.includes(module);

	const setupCard = setupComplete ? null : (
		<CardComponent
			title={__('Get CatalogX ready', 'woocommerce-catalog-enquiry')}
			desc={sprintf(
				/* translators: 1: steps done, 2: total steps. */
				__(
					'%1$s of %2$s steps done. Each one unlocks the next.',
					'woocommerce-catalog-enquiry'
				),
				doneSteps,
				steps.length
			)}
			action={
				<SetupProgressComponent
					value={doneSteps}
					max={steps.length}
					label={__('Setup progress', 'woocommerce-catalog-enquiry')}
				/>
			}
		>
			<SetupStepsComponent
				doneLabel={__('(done)', 'woocommerce-catalog-enquiry')}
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
								className="cx-insights-more"
								href={DOCS_URL}
								target="_blank"
								rel="noopener noreferrer"
							>
								{__(
									'Read the guide',
									'woocommerce-catalog-enquiry'
								)}
								<i
									className="adminfont-external"
									aria-hidden="true"
								/>
								<span className="screen-reader-text">
									{__(
										'(opens in a new tab)',
										'woocommerce-catalog-enquiry'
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
			<div className="cx-insights">
				<ContainerComponent className="cx-insights-grid is-equal">
					<ColumnComponent grid={6} className="cx-col-60">
						{setupCard}
					</ColumnComponent>
					<ColumnComponent grid={6} className="cx-col-40">
						{team}
					</ColumnComponent>
				</ContainerComponent>
				<SupportRows pro={pro} learn={learn} help={help} />
			</div>
		);
	}

	const featureRows: Array<[string, boolean]> = [
		[__('Catalog mode', 'woocommerce-catalog-enquiry'), isOn('catalog')],
		[__('Enquiries', 'woocommerce-catalog-enquiry'), isOn('enquiry')],
		[__('Quotations', 'woocommerce-catalog-enquiry'), isOn('quote')],
		...(isPro
			? ([
					[
						__('Wholesale', 'woocommerce-catalog-enquiry'),
						isOn('wholesale'),
					],
					[
						__('Pricing rules', 'woocommerce-catalog-enquiry'),
						isOn('rules'),
					],
				] as Array<[string, boolean]>)
			: []),
	];

	return (
		<div className="cx-insights">
			<div className="cx-insights-toolbar">
				<p>
					<span>
						{sprintf(
							/* translators: %1$s: number of days (used twice). */
							__(
								'Last %1$s days, compared with the %1$s days before',
								'woocommerce-catalog-enquiry'
							),
							periodDays
						)}
					</span>
				</p>
				<ToggleInput
					variant="outline"
					ariaLabel={__(
						'Reporting period',
						'woocommerce-catalog-enquiry'
					)}
					value={String(periodDays)}
					disabled={isRefreshing}
					onChange={(next) => setDays(Number(next))}
					options={periodChoices.map((choice) => ({
						value: String(choice),
						label: sprintf(
							/* translators: %s: number of days; "30d" means 30 days. */
							__('%sd', 'woocommerce-catalog-enquiry'),
							choice
						),
					}))}
				/>
			</div>

			<div className={isRefreshing ? 'cx-insights-refreshing' : ''}>
				<TrendStatComponent
					cols={4}
					items={[
						{
							icon: 'enquiry',
							label: __(
								'New enquiries',
								'woocommerce-catalog-enquiry'
							),
							value: numberFormat.format(enquiries.new.current),
							caption: daysBefore(
								numberFormat.format(enquiries.new.previous)
							),
							badge: changeBadge(enquiries.new, true),
							chartData: sparklineOf('enquiries'),
							chartDataKey: 'value',
						},
						{
							icon: 'quote',
							label: __(
								'Quote requests',
								'woocommerce-catalog-enquiry'
							),
							value: numberFormat.format(quotes.new.current),
							caption: quotes.enabled
								? daysBefore(
										numberFormat.format(quotes.new.previous)
									)
								: quotesOff,
							badge: changeBadge(quotes.new, true),
							chartData: sparklineOf('quotes'),
							chartDataKey: 'value',
						},
						{
							icon: 'revenue',
							label: __(
								'Quote value',
								'woocommerce-catalog-enquiry'
							),
							value: money(quotes.value.current),
							caption: quotes.enabled
								? daysBefore(money(quotes.value.previous))
								: quotesOff,
							badge: changeBadge(quotes.value, true),
						},
						{
							icon: 'check',
							label: __(
								'Accepted quotes',
								'woocommerce-catalog-enquiry'
							),
							value: numberFormat.format(quotes.accepted),
							caption: !quotes.enabled
								? quotesOff
								: null === acceptedShare
									? __(
											'No quote requests in this period',
											'woocommerce-catalog-enquiry'
										)
									: sprintf(
											/* translators: %s: percentage. */
											__(
												'%s%% of this period’s requests',
												'woocommerce-catalog-enquiry'
											),
											acceptedShare
										),
						},
					]}
				/>
			</div>

			<ContainerComponent className="cx-insights-grid">
				<ColumnComponent grid={8}>
					{(insights.length > 0 || setupComplete) && (
						<CardComponent
							title={__(
								'Needs your attention',
								'woocommerce-catalog-enquiry'
							)}
							desc={
								insights.length > 0
									? sprintf(
											/* translators: %s: number of items. */
											_n(
												'%s thing to look at',
												'%s things to look at',
												insights.length,
												'woocommerce-catalog-enquiry'
											),
											numberFormat.format(insights.length)
										)
									: __(
											'Nothing waiting on you',
											'woocommerce-catalog-enquiry'
										)
							}
						>
							{insights.length > 0 ? (
								<>
									<AttentionListComponent
										severityLabels={SEVERITY_LABEL}
										items={insights}
										limit={INSIGHTS_SHOWN}
										toggleLabels={{
											showFewer: __(
												'Show fewer',
												'woocommerce-catalog-enquiry'
											),
											showAll: (count) =>
												sprintf(
													/* translators: %s: number of items. */
													__(
														'Show all %s',
														'woocommerce-catalog-enquiry'
													),
													count
												),
										}}
									/>
								</>
							) : (
								<EmptyStateComponent
									inline
									icon="check"
									tone="success"
								>
									{__(
										'Every request has an answer. Nothing is waiting on you.',
										'woocommerce-catalog-enquiry'
									)}
								</EmptyStateComponent>
							)}
						</CardComponent>
					)}

					<CardComponent
						title={
							'quotes' === metric
								? __(
										'Quote requests per day',
										'woocommerce-catalog-enquiry'
									)
								: __(
										'New enquiries per day',
										'woocommerce-catalog-enquiry'
									)
						}
						desc={sprintf(
							/* translators: 1: number of requests, 2: number of days. */
							__(
								'%1$s in the last %2$s days',
								'woocommerce-catalog-enquiry'
							),
							numberFormat.format(
								'quotes' === metric
									? quotes.new.current
									: enquiries.new.current
							),
							periodDays
						)}
						action={
							quotes.enabled ? (
								<ToggleInput
									variant="outline"
									ariaLabel={__(
										'Chart',
										'woocommerce-catalog-enquiry'
									)}
									value={metric}
									onChange={(next) =>
										setChartMetric(next as typeof metric)
									}
									options={[
										{
											value: 'enquiries',
											label: __(
												'Enquiries',
												'woocommerce-catalog-enquiry'
											),
										},
										{
											value: 'quotes',
											label: __(
												'Quotes',
												'woocommerce-catalog-enquiry'
											),
										},
									]}
								/>
							) : undefined
						}
					>
						<div
							className={
								isRefreshing ? 'cx-insights-refreshing' : ''
							}
						>
							{'quotes' === metric ? (
								<DailyTrend
									daily={data.daily}
									valueOf={(day) => day.quotes}
									formatValue={(value) =>
										sprintf(
											/* translators: %s: number of quote requests. */
											_n(
												'%s quote request',
												'%s quote requests',
												value,
												'woocommerce-catalog-enquiry'
											),
											numberFormat.format(value)
										)
									}
									caption={{
										title: __(
											'Quote requests per day',
											'woocommerce-catalog-enquiry'
										),
										column: __(
											'Quote requests',
											'woocommerce-catalog-enquiry'
										),
									}}
									emptyText={__(
										'No quote requests in this period yet. Each quote a customer sends shows up here.',
										'woocommerce-catalog-enquiry'
									)}
								/>
							) : (
								<DailyTrend
									daily={data.daily}
									valueOf={(day) => day.enquiries}
									formatValue={(value) =>
										sprintf(
											/* translators: %s: number of enquiries. */
											_n(
												'%s enquiry',
												'%s enquiries',
												value,
												'woocommerce-catalog-enquiry'
											),
											numberFormat.format(value)
										)
									}
									caption={{
										title: __(
											'New enquiries per day',
											'woocommerce-catalog-enquiry'
										),
										column: __(
											'Enquiries',
											'woocommerce-catalog-enquiry'
										),
									}}
									emptyText={__(
										'No enquiries in this period yet. Each enquiry a customer sends shows up here.',
										'woocommerce-catalog-enquiry'
									)}
								/>
							)}
						</div>
					</CardComponent>

					<CardComponent
						title={__(
							'Most requested products',
							'woocommerce-catalog-enquiry'
						)}
						desc={sprintf(
							/* translators: %s: number of days. */
							__(
								'By enquiries and quote requests, last %s days',
								'woocommerce-catalog-enquiry'
							),
							periodDays
						)}
					>
						{data.top_products.length > 0 ? (
							<table className="cx-insights-table">
								<thead>
									<tr>
										<th scope="col">
											{__(
												'Product',
												'woocommerce-catalog-enquiry'
											)}
										</th>
										<th scope="col">
											{__(
												'Enquiries',
												'woocommerce-catalog-enquiry'
											)}
										</th>
										<th scope="col" className="is-number">
											{__(
												'Quotes',
												'woocommerce-catalog-enquiry'
											)}
										</th>
										<th scope="col">
											<span className="screen-reader-text">
												{__(
													'Edit',
													'woocommerce-catalog-enquiry'
												)}
											</span>
										</th>
									</tr>
								</thead>
								<tbody>
									{data.top_products.map((product) => (
										<tr key={product.product_id}>
											<td className="cx-insights-table-title">
												{product.name ||
													__(
														'Deleted product',
														'woocommerce-catalog-enquiry'
													)}
											</td>
											<td>
												<StatComponent
													variant="meter"
													value={
														product.enquiries +
														product.quotes
													}
													max={topMax}
													label={numberFormat.format(
														product.enquiries
													)}
												/>
											</td>
											<td className="is-number">
												{numberFormat.format(
													product.quotes
												)}
											</td>
											<td className="cx-insights-table-action">
												{product.edit_url && (
													<a href={product.edit_url}>
														{__(
															'Edit product',
															'woocommerce-catalog-enquiry'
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
									'Products customers ask about in this period are ranked here.',
									'woocommerce-catalog-enquiry'
								)}
							</EmptyStateComponent>
						)}
					</CardComponent>
				</ColumnComponent>

				<ColumnComponent grid={4}>
					{team}
					{setupCard}
					<CardComponent
						title={__(
							'What is switched on',
							'woocommerce-catalog-enquiry'
						)}
						desc={
							isPro
								? __(
										'CatalogX Pro is active',
										'woocommerce-catalog-enquiry'
									)
								: __(
										'CatalogX Free',
										'woocommerce-catalog-enquiry'
									)
						}
						link={{
							label: __('Modules', 'woocommerce-catalog-enquiry'),
							href: TAB.modules,
						}}
					>
						<dl className="cx-insights-pulse">
							{featureRows.map(([label, on]) => (
								<div key={label}>
									<dt>{label}</dt>
									<dd>
										<BadgeComponent
											variant="dot"
											color={on ? 'green' : 'gray'}
										>
											{on
												? __(
														'On',
														'woocommerce-catalog-enquiry'
													)
												: __(
														'Off',
														'woocommerce-catalog-enquiry'
													)}
										</BadgeComponent>
									</dd>
								</div>
							))}
						</dl>
					</CardComponent>

					<CardComponent
						title={__(
							'Latest requests',
							'woocommerce-catalog-enquiry'
						)}
						desc={__(
							'Most recent first',
							'woocommerce-catalog-enquiry'
						)}
					>
						{data.recent.length > 0 ? (
							<ActivityListComponent
								variant="rows"
								items={data.recent.map((request, index) => ({
									id: `${request.date}-${index}`,
									media: (
										<AvatarComponent
											name={request.customer || '?'}
										/>
									),
									title:
										request.customer ||
										__(
											'Guest',
											'woocommerce-catalog-enquiry'
										),
									desc:
										request.item ||
										__(
											'Deleted product',
											'woocommerce-catalog-enquiry'
										),
									badge: (
										<BadgeComponent
											variant="dot"
											color={STATUS_COLOR[request.status]}
											text={
												STATUS_LABEL[request.status] ??
												request.status
											}
										/>
									),
									timestamp: (
										<time dateTime={request.date}>
											{formatAgo(request.date)}
										</time>
									),
								}))}
							/>
						) : (
							<EmptyStateComponent inline>
								{__(
									'No requests yet.',
									'woocommerce-catalog-enquiry'
								)}
							</EmptyStateComponent>
						)}
					</CardComponent>
				</ColumnComponent>
			</ContainerComponent>

			<SupportRows pro={pro} learn={learn} help={help} />
		</div>
	);
};

export default Insights;
