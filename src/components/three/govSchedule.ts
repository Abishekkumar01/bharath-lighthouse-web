/* Timing shared by the governance 3D (CoreWorld) and its on-screen text (Home.tsx), so the words
   and the machine always describe the same moment. Kept free of three.js so the page can import it. */

/** six layers explained one by one (bottom-up); each lights at LAYER_AT0 + i * LAYER_STEP of the chapter */
export const LAYER_AT0 = 0.25, LAYER_STEP = 0.058;

/** the governed path runs from PATH_R0 to PATH_R1 of the chapter */
export const PATH_R0 = 0.67, PATH_R1 = 0.96;
/** start of each of the six steps, as a fraction of the path: asks · access · records · draft · officer decides · recorded */
export const PATH_AT = [0, 0.15, 0.3, 0.45, 0.6, 0.86];
/** the same, as chapter progress */
export const pathStepR = (i: number) => +(PATH_R0 + (PATH_R1 - PATH_R0) * PATH_AT[i]).toFixed(4);
