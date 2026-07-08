'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FLIP_OUT_DURATION, ROW_DISMISS_STAGGER, type RowData } from '@/components/game-container/GameContainer';
import GuessRow from '@/components/game-container/GuessRow';
import { Card, CardContent } from '@/components/ui/card';
import { DatasetContext } from '@/context/DatasetContext';
import { type Dataset, DEFAULT_DATASET, getDataset, isOwcsDataset } from '@/data/datasets';
import { getCountryImg, getRegionImg } from '@/data/players/formattedPlayers';
import { GAME_CONFIG } from '@/lib/config';
import type { CountryCode } from '@/types/countries';
import type { HistoryRandomGame } from '@/types/history';

/** Brief pause between the clear (bottom-to-top) and fill (top-to-bottom) phases. */
const PHASE_GAP_MS = 260;

/** Duration of the layout morph (card widen + age column in/out) slotted between clear and fill. */
const LAYOUT_MORPH_MS = 300;

/** Shorter pause after a layout morph */
const POST_MORPH_GAP_MS = 120;

/** Strip `-stageN` suffix to get the base dataset key. */
function baseDataset(key: string): string {
	return key.replace(/-stage\d+$/, '');
}

/**
 * Whether a game shows the age column: an OWCS dataset AND at least one guessed player with a known
 * birth date.
 */
function gameHasAge(game: HistoryRandomGame): boolean {
	return isOwcsDataset(baseDataset(game.datasetKey) as Dataset) && game.guesses.some((g) => !!g.player.dateBorn);
}

/** Build renderable rows from a game's already-resolved guesses (+ derived images). */
function toRows(game: HistoryRandomGame): RowData[] {
	return game.guesses.map((g) => ({
		guessResult: g.guessResult,
		player: {
			...g.player,
			id: 0,
			countryImg: g.player.country ? getCountryImg(g.player.country as CountryCode) : '',
			regionImg: getRegionImg(g.player.region),
			// biome-ignore lint/suspicious/noExplicitAny: synthetic player
		} as any,
	}));
}

type Props = {
	/** The game to display, or null before the first game has loaded (empty board). */
	game: HistoryRandomGame | null;
	onLayoutChange?: (isOwcs: boolean) => void;
};

/**
 * Renders a logged game's playthrough in the main game grid. When a new game arrives while one is
 * shown, the board clears bottom-to-top (filled → empty), pauses, then fills top-to-bottom
 * (empty → filled). The first game just fills top-to-bottom from an empty board.
 *
 * The currently displayed game (rows AND its dataset context) is kept until the clear animation
 * finishes to never see the wrong data.
 */
export default function GameLogGrid({ game, onLayoutChange }: Props) {
	// `content` drives the actual rows, `layout` drives the dataset context (column set + card width).
	// They are split so the layout can morph to the new game while the board is still empty
	const [content, setContent] = useState<HistoryRandomGame | null>(null);
	const [layout, setLayout] = useState<HistoryRandomGame | null>(null);
	const [isDismissing, setIsDismissing] = useState(false);
	const prefersReducedMotion = useReducedMotion();

	const processedRef = useRef<HistoryRandomGame | null>(null);
	const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
	const onLayoutChangeRef = useRef(onLayoutChange);
	onLayoutChangeRef.current = onLayoutChange;

	useEffect(() => {
		// Ignore null (no game yet) and already-processed games.
		if (game == null || game === processedRef.current) return;
		processedRef.current = game;

		// clear any in-flight phase timers
		for (const t of timersRef.current) clearTimeout(t);
		timersRef.current = [];

		const hasCurrent = content != null && content.guesses.length > 0;
		if (!hasCurrent || prefersReducedMotion) {
			// First load (or reduced motion): show directly. Filled rows flip in top-to-bottom.
			setIsDismissing(false);
			setLayout(game);
			setContent(game);
			onLayoutChangeRef.current?.(gameHasAge(game));
			return;
		}

		// Does the column set change (age column added/removed)?
		const layoutChanged = layout != null && gameHasAge(layout) !== gameHasAge(game);

		// Step 1: clear the old game bottom-to-top (keeps the old layout).
		setIsDismissing(true);
		const visibleRows = Math.min(content.guesses.length, GAME_CONFIG.maxGuesses);
		const clearDuration = (visibleRows - 1) * ROW_DISMISS_STAGGER * 1000 + FLIP_OUT_DURATION;

		const t1 = setTimeout(() => {
			// Empty the board, then morph to the new layout while it's empty (card widens/narrows and
			// the age column animates in/out). Rows fill after
			setIsDismissing(false);
			setContent(null);
			setLayout(game);
			onLayoutChangeRef.current?.(gameHasAge(game));
			// Step 3 (after the morph or usual gap if the layout didnt change): flip top-to-bottom.
			const fillDelay = layoutChanged ? LAYOUT_MORPH_MS + POST_MORPH_GAP_MS : PHASE_GAP_MS;
			const t2 = setTimeout(() => setContent(game), fillDelay);
			timersRef.current.push(t2);
		}, clearDuration);
		timersRef.current.push(t1);
	}, [game, content, layout, prefersReducedMotion]);

	useEffect(() => () => timersRef.current.forEach(clearTimeout), []);

	// Dataset context follows the layout game (already morphed to the incoming game during the gap).
	const meta = useMemo(() => (layout ? (getDataset(baseDataset(layout.datasetKey) as Dataset) ?? DEFAULT_DATASET) : DEFAULT_DATASET), [layout]);
	const guesses = useMemo(() => (content ? toRows(content) : []), [content]);
	// Age column visibility follows the layout game too, collapses/expands in step with the morph.
	const showAge = useMemo(() => (layout ? gameHasAge(layout) : false), [layout]);

	// Old logs may have more guesses than the current maxGuesses; cap to the grid's row count.
	const shown = guesses.slice(0, GAME_CONFIG.maxGuesses);
	const filledCount = shown.length;
	const rows = shown.concat(new Array(Math.max(0, GAME_CONFIG.maxGuesses - filledCount)).fill(undefined));

	return (
		<DatasetContext.Provider value={[meta, () => {}]}>
			<Card className="w-full transition-colors">
				{/* --age-w / --age-ml drive age column width + gap for every row. */}
				<CardContent
					className={`flex flex-col sm:gap-2 gap-1 sm:p-4 p-2 transition-[--age-w,--age-ml,color,background-color,border-color] duration-300 ease-out ${
						showAge ? '[--age-w:44px] sm:[--age-w:3.7rem] [--age-ml:0px]' : '[--age-w:0px] [--age-ml:-0.25rem] sm:[--age-ml:-0.5rem]'
					}`}>
					{rows.map((guess, index) => {
						// Clear: bottom-to-top (bottom row first). Fill: top-to-bottom (top row first).
						const dismissDelay = guess ? (filledCount - 1 - index) * ROW_DISMISS_STAGGER : 0;
						const flipInDelay = index * ROW_DISMISS_STAGGER;
						return (
							<GuessRow
								data={guess}
								isDismissing={isDismissing}
								dismissDelay={dismissDelay}
								flipInDelay={flipInDelay}
								animateLayout
								showAge={showAge}
								key={`${
									// biome-ignore lint/suspicious/noArrayIndexKey: rows may be undefined, index helps
									index
								}`}
							/>
						);
					})}
				</CardContent>
			</Card>
		</DatasetContext.Provider>
	);
}
