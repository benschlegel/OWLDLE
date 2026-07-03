'use client';
import { CircleHelpIcon, Clapperboard, Dices, Gamepad, LightbulbIcon } from 'lucide-react';
import type React from 'react';
import { useCallback, useContext } from 'react';
import Countdown, { type CountdownRenderProps, zeroPad } from 'react-countdown';
import HelpExample from '@/components/game-container/dialogs/HelpExample';
import TeamLogo from '@/components/game-container/TeamLogo';
import LinkButton from '@/components/LinkButton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import CustomCell from '@/components/ui/CustomCell';
import { DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DatasetContext } from '@/context/DatasetContext';
import { type CombinedDatasetMetadata, isOwcsDataset } from '@/data/datasets';
import { getDisabledTeams } from '@/data/disabledTeams';
import { atlanticPacificTeams, getAtlantic, getCn, getEmea, getKr, getNa, getPacific } from '@/data/teams/teams';
import { useAnswerQuery } from '@/hooks/use-answer-query';
import { useDialogParams } from '@/hooks/use-dialog-param';
import { useHelpDialogStore } from '@/store/help-dialog-store';
import { useSettings } from '@/store/settings-store';

type Props = {
	setOpen: (value: boolean) => void;
};

export type DemoCell = {
	isLarge?: boolean;
	bgColor: string;
	color?: string;
	description: string;
	text: string;
	detailText: string;
};

const demoCells: DemoCell[] = [
	{ isLarge: true, bgColor: '#ed8796', color: '#fff', description: 'Player name', text: 'Player name', detailText: '' },
	{ bgColor: '#f5a97f', color: '#3b3b44', description: 'Country', text: '1', detailText: 'Nationality (represented by flag)' },
	{ bgColor: '#eed49f', color: '#3b3b44', description: 'Role', text: '2', detailText: 'Role (Main/Flex Support, Hitscan/FlexDPS or Tank)' },
	{
		bgColor: '#a6da95',
		color: '#fff',
		description: 'Age',
		text: '3',
		detailText: 'Age of the guessed player, with an arrow showing if the answer is older (↑) or younger (↓)',
	},
	{ bgColor: '#8aadf4', color: '#3b3b44', description: 'Region', text: '4', detailText: 'Region (Atlantic or Pacific Division)' },
	{ bgColor: '#74c7ec', color: '#3b3b44', description: 'Team', text: '5', detailText: 'Team (represented by logo)' },
];

const hotkeys = [
	{ keys: 'ctrl + x', description: 'Jump to search input' },
	{ keys: 'ctrl + k', description: 'Open search in popup dialog' },
	{ keys: 'ctrl + e', description: 'Open/close help dialog' },
];

function countdownRenderer({ hours, minutes, seconds, completed }: CountdownRenderProps) {
	if (completed) {
		return <p>Soon</p>;
	}
	return (
		<p className="gap-2 font-mono font-bold">
			<span>{zeroPad(hours)}</span>:<span>{zeroPad(minutes)}</span>:<span>{zeroPad(seconds)}</span>
		</p>
	);
}

function InlineCode({ children }: { children: React.ReactNode }) {
	return <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold">{children}</code>;
}

function TeamGroup({ title, teams, disabledTeams = [] }: { title: string; teams: string[]; disabledTeams?: readonly string[] }) {
	const sortedTeams = disabledTeams.length > 0 ? [...teams].sort((a, b) => Number(disabledTeams.includes(a)) - Number(disabledTeams.includes(b))) : teams;
	return (
		<div className="flex flex-col">
			<h3 className="flex gap-2 items-center scroll-m-20 pb-2 text-xl font-semibold tracking-tight font-owl opacity-90">{title}</h3>
			<div className="flex w-full gap-0 sm:gap-1 flex-wrap">
				{sortedTeams.map((team) => (
					<div className="w-14 sm:w-18 h-14 sm:h-18" key={team}>
						<TeamLogo teamName={team} useTabIndex className="shadow-[0_8px_30px_rgb(0,0,0,0.12)]" dailyDisabled={disabledTeams.includes(team)} />
					</div>
				))}
			</div>
		</div>
	);
}

export default function HelpContent({ setOpen }: Props) {
	const [dataset] = useContext(DatasetContext);
	const { data: validatedData, isSuccess } = useAnswerQuery(dataset.dataset);
	const [_dialog, setDialog] = useDialogParams();
	const { tutorialOpen, setTutorialOpen } = useHelpDialogStore();
	const setPreferTeams = useSettings((s) => s.setPreferTeamsDialog);

	const handleClose = useCallback(() => {
		setOpen(false);
	}, [setOpen]);

	const handleOnlyShowTeams = useCallback(() => {
		setPreferTeams(true);
		setDialog('teams');
	}, [setPreferTeams, setDialog]);

	return (
		<DialogContent className="sm:max-w-3xl max-h-full py-6 px-3 md:px-7" aria-describedby="Tutorial on how to play the game">
			<DialogHeader>
				<DialogTitle className="flex flex-row gap-2 items-center text-left font-owl">
					<CircleHelpIcon className="h-[1.3rem] w-[1.3rem] transition-all" />
					Help
				</DialogTitle>
				{/* <DialogDescription className="mt-2 text-left mb-0">Tutorial</DialogDescription> */}
			</DialogHeader>
			<ScrollArea type="scroll" className="h-128">
				<main className="h-full w-full flex flex-col gap-6 px-2 pb-2 text-wrap wrap-break-word ">
					{/* Description section */}
					<Accordion type="single" collapsible value={tutorialOpen ? 'tutorial' : ''} onValueChange={(v) => setTutorialOpen(v === 'tutorial')}>
						<AccordionItem value="tutorial" className="border-none">
							<AccordionTrigger className="mt-1 focus-visible:outline-none rounded focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 px-2 py-1 font-owl">
								How to play
							</AccordionTrigger>
							<AccordionContent>
								<HeaderText isOwcs={isOwcsDataset(dataset.dataset)} />
							</AccordionContent>
						</AccordionItem>
					</Accordion>
					<div className="flex flex-col gap-5">
						{/* Teams section */}
						<div className="flex gap-2 items-center first:mt-0 scroll-m-20 border-b pb-2 text-2xl font-semibold tracking-tight">
							<Gamepad className="opacity-80" />
							<h2 className="font-owl">Teams</h2>
						</div>
						{!isOwcsDataset(dataset.dataset) ? <OWLTeams dataset={dataset} /> : <OWCSTeams dataset={dataset} />}
						<blockquote className="leading-7 tracking-wide opacity-90 border-primary-foreground border-l-[3px] pl-4 mt-1">
							Check back here when switching to a different season to see updated teams. You can switch seasons using the dropdown next to the help icon.
						</blockquote>
					</div>
					<div>
						{/* Guesses section */}
						<div className="flex gap-2 items-center first:mt-0 scroll-m-20 border-b pb-2 text-2xl font-semibold tracking-tight">
							<Dices className="opacity-80" />
							<h2 className="font-owl">Guesses</h2>
						</div>
						<p className="scroll-m-20 text-base tracking-normal mb-3 mt-5">This is what a row looks like after you made a guess:</p>
						<div className="flex flex-row sm:gap-2 gap-1 w-full md:w-[80%]">
							{demoCells.map((cell) => (
								<CustomCell cellData={cell} key={cell.text} />
							))}
						</div>
					</div>
					<div className="grid grid-cols-2 gap-3 mt-2">
						{demoCells.slice(1).map((cell) => (
							<div key={cell.text} className="flex gap-4 items-center sm:col-span-1 col-span-2">
								<CustomCell id={`detail-${cell.text}`} cellData={cell} ignoreTabIndex isSmall />
								<Label htmlFor={`detail-${cell.text}`}>{cell.detailText}</Label>
							</div>
						))}
					</div>

					<Accordion type="single" collapsible>
						<AccordionItem value="item-1">
							<AccordionTrigger className="focus-visible:outline-none rounded focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 px-2">
								Full example
							</AccordionTrigger>
							<AccordionContent>
								<HelpExample />
							</AccordionContent>
						</AccordionItem>
					</Accordion>
					<p className="scroll-m-20 text-base tracking-normal">
						A correct guess will mark the field as green while a wrong one marks it red. Orange means a partial match: for the role cell this means the main
						role is correct but the sub-role isn't, and for the age cell it means the guessed player isn't the exact same age as the answer, with the arrow
						showing whether the answer is older (↑) or younger (↓). Use this information when making your next guess.
					</p>
					{/* Tips section */}
					<div>
						<div className="flex gap-2 items-center first:mt-0 scroll-m-20 border-b pb-2 text-2xl font-semibold tracking-tight">
							<LightbulbIcon className="opacity-80" />
							<h2 className="font-owl">Tips</h2>
						</div>
						<div className="flex flex-col gap-2">
							<p className="scroll-m-20 text-base tracking-normal mt-4">
								Most elements on this website have tooltips, so when you need more info, try hovering it (or pressing on mobile). The website also has some
								hotkeys:
							</p>
							{hotkeys.map(({ keys, description }) => (
								<div key={keys} className="flex items-center gap-6 mt-1">
									<kbd className="pointer-events-none inline-flex h-5 select-none items-center rounded border bg-muted px-1.5 py-2 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
										<span className="text-xs">{keys}</span>
									</kbd>
									<p className="opacity-90 tracking-tight">{description}</p>
								</div>
							))}
						</div>
						<div className="flex flex-col gap-2 mt-4">
							<p className="scroll-m-20 text-base tracking-normal">The correct answer for this game resets every day.</p>
							<div className="w-full gap-2 flex flex-row">
								<p className="scroll-m-20 text-base tracking-tight">Start of next game:</p>
								{isSuccess && validatedData ? (
									<Countdown key="countdown" date={validatedData.nextReset} renderer={countdownRenderer} autoStart />
								) : (
									<p className="text-muted-foreground">loading...</p>
								)}
							</div>
						</div>
					</div>
					<div>
						<div className="flex gap-2 items-center first:mt-0 scroll-m-20 border-b pb-2 text-2xl font-semibold tracking-tight">
							<Clapperboard className="opacity-80" />
							<h2 className="font-owl">Credits</h2>
						</div>
						<div className="flex flex-col gap-2">
							<p className="text-base tracking-normal mt-4">
								All player data was sourced through <LinkButton href={'https://liquipedia.net/overwatch/Overwatch_League'}>Liquipedia</LinkButton>. Not
								affiliated with Blizzard Entertainment.
							</p>
							<div>
								<p className="scroll-m-20 text-base leading-7">
									If you like this project, you can{' '}
									<LinkButton type="button" href="" onClick={() => setDialog('feedback')}>
										send feedback/suggestions
									</LinkButton>
									, <LinkButton href={'https://ko-fi.com/scorer5'}>buy me a coffee</LinkButton> or check out the source code for this project on{' '}
									<LinkButton href={'https://github.com/benschlegel/OWLDLE'}>Github</LinkButton>.
								</p>
							</div>
						</div>
					</div>
				</main>
			</ScrollArea>
			<DialogFooter className="gap-2 flex-row justify-end">
				<Button variant="outline" onClick={handleOnlyShowTeams}>
					Only show teams
				</Button>
				<Button type="submit" variant="outline" autoFocus onClick={handleClose}>
					Close
				</Button>
			</DialogFooter>
		</DialogContent>
	);
}

function OWLTeams({ dataset }: { dataset: CombinedDatasetMetadata }) {
	const atlanticTeams = getAtlantic(dataset.dataset);
	const pacificTeams = getPacific(dataset.dataset);
	const disabledTeams = getDisabledTeams(dataset.dataset);

	const atlanticText = atlanticPacificTeams.includes(dataset.dataset) ? 'Atlantic Division (Eastern)' : 'Eastern';
	const pacificText = atlanticPacificTeams.includes(dataset.dataset) ? 'Pacific Division (Western)' : 'Western';

	const trimmedAtlantic = atlanticPacificTeams.includes(dataset.dataset) ? atlanticText.slice(0, -10) : 'Eastern';
	const trimmedPacific = atlanticPacificTeams.includes(dataset.dataset) ? pacificText.slice(0, -10) : 'Western';
	return (
		<>
			<p className="scroll-m-20 text-base tracking-normal">
				Teams are divided into <InlineCode>{trimmedAtlantic}</InlineCode> and <InlineCode>{trimmedPacific}</InlineCode>.{' '}
				<span className="text-primary-foreground">{dataset.name}</span> had the following teams:
			</p>
			<div className="flex flex-col gap-3">
				<TeamGroup title={atlanticText} teams={atlanticTeams ?? []} disabledTeams={disabledTeams} />
				<TeamGroup title={pacificText} teams={pacificTeams ?? []} disabledTeams={disabledTeams} />
			</div>
		</>
	);
}

function OWCSTeams({ dataset }: { dataset: CombinedDatasetMetadata }) {
	const emeaTeams = getEmea(dataset.dataset);
	const naTeams = getNa(dataset.dataset);
	const koreaTeams = getKr(dataset.dataset);
	const cnTeams = getCn(dataset.dataset);
	const hasCn = cnTeams && cnTeams.length > 0;
	const disabledTeams = getDisabledTeams(dataset.dataset);

	return (
		<>
			<p className="scroll-m-20 text-base tracking-normal">
				Teams are divided into <InlineCode>EMEA</InlineCode>, <InlineCode>North America</InlineCode>, <InlineCode>Korea</InlineCode>
				{hasCn && (
					<>
						{' '}
						and <InlineCode>China</InlineCode>
					</>
				)}
				. <span className="text-primary-foreground">{dataset.name}</span> has the following teams:
			</p>
			<div className="flex flex-col gap-3">
				<TeamGroup title="EMEA" teams={emeaTeams ?? []} disabledTeams={disabledTeams} />
				<TeamGroup title="North America" teams={naTeams ?? []} disabledTeams={disabledTeams} />
				<TeamGroup title="Korea" teams={koreaTeams ?? []} disabledTeams={disabledTeams} />
				{hasCn && <TeamGroup title="China" teams={cnTeams} disabledTeams={disabledTeams} />}
			</div>
		</>
	);
}

function HeaderText({ isOwcs }: { isOwcs: boolean }) {
	return (
		<blockquote className="sm:leading-7 tracking-wide opacity-90 border-l-[3px] pl-4 mt-1">
			Guess the correct{' '}
			{isOwcs ? (
				<>
					<LinkButton href={'https://esports.overwatch.com/'}>Overwatch Champion Series</LinkButton> (OWCS)
				</>
			) : (
				'Overwatch League'
			)}{' '}
			player within 8 attempts to win (inspired by wordle). After each guess, you will receive hints based on attributes like the player's role, team, region
			and nationality to help you get closer to the right answer.
		</blockquote>
	);
}
