/** Which welcome video a vault has seen. Bump it when a new trailer should be shown once more. */
export const INTRO_VIDEO_ID = "5.1-trailer";

export interface IntroState {
	/** The welcome video already shown (`settings.introVideoSeen`). */
	seen?: string;
	/** `settings.showIntroVideo`: false turns the welcome video off. */
	showVideo?: boolean;
	/** `settings.showWhatsNew`: someone who turned off windows after updates gets no video after one either. */
	showWhatsNew?: boolean;
	/** The version seen before this start (`lastSeenVersion` before it is updated); empty on a first install. */
	before?: string;
}

/** Shown once per trailer: on a first install, and after an update unless What's new is off. */
export function shouldShowIntro(s: IntroState): boolean {
	if (s.showVideo === false || s.seen === INTRO_VIDEO_ID) return false;
	return !s.before || s.showWhatsNew !== false;
}
