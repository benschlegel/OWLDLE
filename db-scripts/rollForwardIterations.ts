import { exit } from 'node:process';
import { DATASETS } from '@/data/datasets';
import { GAME_CONFIG } from '@/lib/config';
import { dbName, goNextIteration } from '@/lib/databaseAccess';

// ! SAFETY: Set to true to allow this script to run. Reset to false after use.
const I_KNOW_WHAT_I_AM_DOING = false;
if (!I_KNOW_WHAT_I_AM_DOING) {
	console.error('Safety guard is enabled. Set I_KNOW_WHAT_I_AM_DOING to true to run this script.');
	exit(1);
}
if (dbName.includes('dev')) {
	console.error(`This script is meant to roll forward the production database, but is currently pointed at "${dbName}".`);
	exit(1);
}

// * Does exactly what app/api/cron/route.ts does per dataset
// * for manually recovering from a missed cron run (e.g. after DB downtime).
console.time('rollForward');
for (const dataset of DATASETS) {
	try {
		await goNextIteration(GAME_CONFIG.nextResetHours, dataset, GAME_CONFIG.backlogMaxSize);
		console.log(`OK: rolled forward "${dataset}"`);
	} catch (e) {
		console.error(`FAILED to roll forward "${dataset}":`, e);
	}
}
console.timeEnd('rollForward');
console.log('Finished. Note: /api/validate cache is not warmed by this script, visit the site or wait for the next request to refresh it (or restart server).');
exit(0);
