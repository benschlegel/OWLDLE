import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SheetLinkButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	text: string;
	href?: string;
	isExternal?: boolean;
	active?: boolean;
	isNew?: boolean;
}

export function SheetLinkButton({ text, href, isExternal, active, isNew, className, onClick, ...props }: SheetLinkButtonProps) {
	const inner = (
		<>
			<span className={cn('flex-1 flex items-center text-left group-hover:text-primary-foreground', active && 'text-primary-foreground')}>
				{text}
				{isNew && <span className="ml-2 opacity-80 sm:text-[11px] text-[10px] font-bold text-primary-foreground leading-none tracking-normal">New</span>}
			</span>
			<ChevronRight className={cn('size-5 text-foreground group-hover:text-primary-foreground', active && 'text-primary-foreground')} />
		</>
	);

	const buttonClass = cn('justify-start group hover:bg-inherit *:transition-colors sm:py-3 py-1.5  h-auto', className);

	if (href) {
		return (
			<Button asChild variant={'ghost'} className={buttonClass} onClick={onClick}>
				{isExternal ? (
					<a href={href} target="_blank" rel="noopener noreferrer">
						{inner}
					</a>
				) : (
					<Link href={href}>{inner}</Link>
				)}
			</Button>
		);
	}

	return (
		<Button variant={'ghost'} className={buttonClass} onClick={onClick} {...props}>
			{inner}
		</Button>
	);
}
