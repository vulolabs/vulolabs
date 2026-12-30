import React from 'react';
import { __, _n, sprintf } from '@wordpress/i18n';
import { ButtonInput } from '@zyra/inputs';
import { StatusRowListComponent, SkeletonComponent, ScoreRingComponent, scoreTone } from '@zyra/components';
import type { StatusRowTone } from '@zyra/components';
import { getAreaScores, getRating, getRatingSummary } from './scoring';
import type { DashboardSummary } from '../../dashboard-widgets/types';

const AREA_TONE: Record<string, StatusRowTone> = { green: 'good', blue: 'info', amber: 'warn', red: 'bad' };

export interface HeroAction {
	label: string;
	icon: string;
	onClick: () => void;
}

/**
 * The dashboard's opening answer to "how is my site doing, and what should I do about it?": the score with its
 * meaning, the week's biggest change, and the one action that matters most right now. Area scores on the right
 * each open the page that improves them.
 */
const HealthHero: React.FC<{
	summary: DashboardSummary;
	isLoading: boolean;
	primary: HeroAction | null;
}> = ({ summary, isLoading, primary }) => {

	if (isLoading) {
		return (
			<section className="vp-hero is-loading" aria-busy="true">
				<SkeletonComponent variant="rectangular" height={5.5} />
				<SkeletonComponent variant="rectangular" height={7} />
			</section>
		);
	}

	const areas = getAreaScores(summary);
	const worst = areas.reduce((a, b) => (b.delta < a.delta ? b : a));
	const best = areas.reduce((a, b) => (b.delta > a.delta ? b : a));

	let trend: React.ReactNode = __('Your scores held steady this week.', 'vulopilot');
	let trendTone = 'is-flat';

	if (worst.delta < 0) {
		trendTone = 'is-down';
		trend = (
			<>
				{sprintf(
					/* translators: 1: area name such as "Health", 2: points lost. */
					_n('%1$s dropped %2$d point this week.', '%1$s dropped %2$d points this week.', Math.abs(worst.delta), 'vulopilot'),
					worst.label,
					Math.abs(worst.delta)
				)}{' '}
				<a href={worst.href}>{__('See why', 'vulopilot')}</a>
			</>
		);
	} else if (best.delta > 0) {
		trendTone = 'is-up';
		trend = sprintf(
			/* translators: 1: area name such as "Performance", 2: points gained. */
			_n('%1$s improved %2$d point this week.', '%1$s improved %2$d points this week.', best.delta, 'vulopilot'),
			best.label,
			best.delta
		);
	}

	return (
		<section className="vp-hero" aria-label={__('Site health', 'vulopilot')}>
			<div className="vp-hero-main">
				<ScoreRingComponent variant="banded" score={summary.overall_score} label={__('of 100', 'vulopilot')} />
				<div className="vp-hero-copy">
					<span className={`vp-hero-eyebrow is-${scoreTone(summary.overall_score)}`}>
						{sprintf(
							/* translators: %s: rating such as "Excellent". */
							__('Site health · %s', 'vulopilot'),
							getRating(summary.overall_score)
						)}
					</span>
					<h2>{getRatingSummary(summary.overall_score)}</h2>
					<p className={`vp-hero-trend ${trendTone}`}>
						<i className={`adminfont-arrow-${'is-down' === trendTone ? 'down' : 'up'}`} aria-hidden="true" />
						<span>{trend}</span>
					</p>
					<ul className="vp-hero-facts">
						<li>
							<strong>{summary.fixed_findings_this_week}</strong> {__('fixed this week', 'vulopilot')}
						</li>
						<li>
							<strong>{summary.new_findings_this_week}</strong> {__('new this week', 'vulopilot')}
						</li>
					</ul>
					{primary && (
						<div className="vp-hero-cta">
							<ButtonInput
								buttons={[
									{
										text: primary.label,
										icon: primary.icon,
										color: 'primary',
										onClick: primary.onClick,
									},
								]}
							/>
						</div>
					)}
				</div>
			</div>

			<StatusRowListComponent
				panel
				title={__('Scores by area', 'vulopilot')}
				items={areas.map((area) => ({
					id: area.key,
					icon: area.icon,
					label: area.label,
					score: area.score,
					delta: area.delta,
					href: area.href,
					tone: AREA_TONE[scoreTone(area.score)],
				}))}
			/>
		</section>
	);
};

export default HealthHero;
