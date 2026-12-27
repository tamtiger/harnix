/** The comments that mark a deliberate secret-shaped value; the finish advisory and `harnix tool precommit` read the same ones. */
const LINE_WAIVER = /(?:harnix-ignore-secret|harnix-secret-ignore|allow-secret|pragma:\s*allow-secret)/iu;
const FILE_WAIVER = /harnix-secret-waiver:/iu;

export const isWaivedLine = (line: string): boolean => LINE_WAIVER.test(line);

export const isWaivedFile = (text: string): boolean => FILE_WAIVER.test(text);
