import type { ReactNode } from 'react';
import { __ } from '@wordpress/i18n';
import { CardComponent } from '@zyra/components';
import AiCopilotGuard from '../AiCopilotGuard';
import ChatMessage from './ChatMessage';
import './ChatComposerCard.scss';

export interface ChatComposerCardProps<TTurn = unknown> {
	/** Passed straight through to CardComponent. */
	cardTitle?: ReactNode;
	cardTitleIcon?: string;
	/** Passed straight through to CardComponent's own `desc`. */
	cardDesc?: ReactNode;
	cardAction?: ReactNode;
	/** Wraps the body in AiCopilotGuard (the shared "AI Copilot is turned off" fallback). */
	guarded?: boolean;
	/** A custom header rendered above everything else, for cards whose title isn't a plain CardComponent `title`. */
	header?: ReactNode;
	/** A static first turn (e.g. a greeting), rendered before `turns`. */
	welcome?: ReactNode;
	/** A centered "nothing sent yet" placeholder, rendered on its own instead of a `ChatMessage` bubble. */
	emptyState?: ReactNode;
	turns?: TTurn[];
	 
	// eslint-disable-next-line no-unused-vars
	renderTurn?: (turn: TTurn, index: number) => ReactNode;
	isSending?: boolean;
	sendingLabel?: string;
	sendingAvatarIcon?: string;
	sendingSpinnerClassName?: string;
	/** The fully-built `ChatInput` element. */
	composer: ReactNode;
	/** Whether `composer` renders before or after the welcome/turns block. */
	composerPosition?: 'before-turns' | 'after-turns';
	/** Extra content rendered right before the composer. */
	beforeComposer?: ReactNode;
	/** The fully-built prompt-pills element. */
	prompts?: ReactNode;
	note?: ReactNode;
}

const ChatComposerCard = <TTurn,>({
	cardTitle,
	cardTitleIcon,
	cardDesc,
	cardAction,
	guarded = false,
	header,
	welcome,
	emptyState,
	turns = [],
	renderTurn,
	isSending = false,
	sendingLabel = __('Thinking…', 'vulopilot'),
	sendingAvatarIcon,
	sendingSpinnerClassName = 'chat-thinking-spinner',
	composer,
	composerPosition = 'after-turns',
	beforeComposer,
	prompts,
	note,
}: ChatComposerCardProps<TTurn>) => {
	const turnsBlock =
		emptyState && 0 === turns.length && !isSending ? (
			emptyState
		) : (
			<div className='chat-turns'>
				{welcome && (
					<ChatMessage
						sender="ai"
						{...(sendingAvatarIcon
							? { avatarIcon: sendingAvatarIcon }
							: {})}
					>
						{welcome}
					</ChatMessage>
				)}

				{turns.map((turn, index) =>
					renderTurn ? (
						renderTurn(turn, index)
					) : (
						<ChatMessage key={index}>{turn as ReactNode}</ChatMessage>
					)
				)}

				{isSending && (
					<ChatMessage
						sender="ai"
						{...(sendingAvatarIcon
							? { avatarIcon: sendingAvatarIcon }
							: {})}
					>
						<i
							className={`adminfont-refresh ${sendingSpinnerClassName}`}
						/>{' '}
						{sendingLabel}
					</ChatMessage>
				)}
			</div>
		);

	// Every real composer here is a `ChatInput` whose own textarea handles Enter-to-send.
	const wrappedComposer = (
		// pure event-propagation guard, not an interactive element.
		<div onKeyDown={(e) => e.stopPropagation()}>{composer}</div>
	);

	const body = (
		<>
			{header}
			{'before-turns' === composerPosition && wrappedComposer}
			{turnsBlock}
			{beforeComposer}
			{'after-turns' === composerPosition && wrappedComposer}
			{prompts}
			{note}
		</>
	);

	return (
		<CardComponent
			className="ai-card-wrapper"
			title={cardTitle}
			titleIcon={cardTitleIcon}
			desc={cardDesc}
			action={cardAction}
		>
			<div className='chat-composer-body'>
				{guarded ? <AiCopilotGuard>{body}</AiCopilotGuard> : body}
			</div>
		</CardComponent>
	);
};

export default ChatComposerCard;
