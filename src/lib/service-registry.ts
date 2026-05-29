import { getUserApiKey, getUserServiceCredential } from "./key-storage.js";

export type FitnessServiceId =
	| "hevy"
	| "strava"
	| "cronometer"
	| "intervals_icu";

export interface FitnessServiceStatus {
	id: FitnessServiceId;
	label: string;
	configured: boolean;
	auth: "api_key" | "oauth" | "username_password" | "local_adapter";
	source: "user_kv" | "worker_secret" | "missing";
	notes: string;
}

export interface FitnessServiceEnv {
	OAUTH_KV: KVNamespace;
	COOKIE_ENCRYPTION_KEY: string;
	HEVY_API_KEY?: string;
	STRAVA_ACCESS_TOKEN?: string;
	STRAVA_REFRESH_TOKEN?: string;
	STRAVA_CLIENT_ID?: string;
	STRAVA_CLIENT_SECRET?: string;
	CRONOMETER_USERNAME?: string;
	CRONOMETER_PASSWORD?: string;
	INTERVALS_ICU_API_KEY?: string;
	INTERVALS_ICU_ATHLETE_ID?: string;
}

export async function getFitnessServiceStatuses(
	env: FitnessServiceEnv,
	username: string,
): Promise<FitnessServiceStatus[]> {
	const [hevyKey, stravaToken, cronometerPassword, intervalsApiKey] =
		await Promise.all([
			getUserApiKey(env.OAUTH_KV, env.COOKIE_ENCRYPTION_KEY, username),
			getUserServiceCredential(
				env.OAUTH_KV,
				env.COOKIE_ENCRYPTION_KEY,
				username,
				"strava",
			),
			getUserServiceCredential(
				env.OAUTH_KV,
				env.COOKIE_ENCRYPTION_KEY,
				username,
				"cronometer",
			),
			getUserServiceCredential(
				env.OAUTH_KV,
				env.COOKIE_ENCRYPTION_KEY,
				username,
				"intervals_icu",
			),
		]);

	return [
		{
			id: "hevy",
			label: "Hevy",
			configured: Boolean(hevyKey || env.HEVY_API_KEY),
			auth: "api_key",
			source: hevyKey ? "user_kv" : env.HEVY_API_KEY ? "worker_secret" : "missing",
			notes: "Remote Hevy API integration is active in this base server.",
		},
		{
			id: "strava",
			label: "Strava",
			configured: Boolean(
				stravaToken ||
					(env.STRAVA_ACCESS_TOKEN &&
						env.STRAVA_REFRESH_TOKEN &&
						env.STRAVA_CLIENT_ID &&
						env.STRAVA_CLIENT_SECRET),
			),
			auth: "oauth",
			source: stravaToken
				? "user_kv"
				: env.STRAVA_ACCESS_TOKEN
					? "worker_secret"
					: "missing",
			notes:
				"Remote read-only Strava profile and recent activity tools are active.",
		},
		{
			id: "cronometer",
			label: "Cronometer",
			configured: Boolean(
				cronometerPassword ||
					(env.CRONOMETER_USERNAME && env.CRONOMETER_PASSWORD),
			),
			auth: "username_password",
			source: cronometerPassword
				? "user_kv"
				: env.CRONOMETER_PASSWORD
					? "worker_secret"
					: "missing",
			notes:
				"Remote read-only Cronometer diary and daily nutrition tools are active.",
		},
		{
			id: "intervals_icu",
			label: "Intervals.icu",
			configured: Boolean(
				intervalsApiKey ||
					(env.INTERVALS_ICU_API_KEY && env.INTERVALS_ICU_ATHLETE_ID),
			),
			auth: "api_key",
			source: intervalsApiKey
				? "user_kv"
				: env.INTERVALS_ICU_API_KEY
					? "worker_secret"
					: "missing",
			notes:
				"Remote read-only Intervals.icu athlete, activity, and wellness tools are active.",
		},
	];
}
