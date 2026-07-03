import type { RowData } from '@/components/game-container/GameContainer';
import GuessRow from '@/components/game-container/GuessRow';
import { DatasetContext } from '@/context/DatasetContext';
import { getDataset } from '@/data/datasets';

// Force an OWCS dataset for this example so the age cell (OWCS-only) is always shown, regardless of the season the user currently has selected.
const dataset = getDataset('owcs-s3');
const player = dataset?.playerData.find((p) => p.name === 'Simple');
const data: RowData = {
	// biome-ignore lint/style/noNonNullAssertion: player is a static, known-good lookup
	player: player!,
	guessResult: {
		isNameCorrect: false,
		isCountryCorrect: true,
		isRegionCorrect: false,
		isRoleCorrect: true,
		isTeamCorrect: false,
		roleMatch: 'partial',
		ageComparison: 'higher',
	},
};

export default function HelpExample() {
	return (
		<div className="flex flex-col gap-2 mt-2">
			<p className="text-base tracking-normal">The first row could look like this after making your first guess:</p>
			<div className="w-full md:w-[80%] opacity-90">
				{dataset && (
					<DatasetContext.Provider value={[dataset, () => {}]}>
						<GuessRow data={data} />
					</DatasetContext.Provider>
				)}
			</div>
			{/* <p className="text-base tracking-normal">
				This means the player you guessed (Simple) is from the same country (Korea) as the answer, and plays the same main role (Support) but a different
				sub-role, shown by the orange role cell. The orange age cell with an up arrow means the answer is older than Simple, but not the exact same age. You can
				now use this information when making your next guess and slowly get closer to the answer.
			</p> */}
		</div>
	);
}
